// Souffleur de réunion — v0.9
// Micro du téléphone -> Deepgram en streaming (nova-3, anglais + français
// mélangés) avec reconnaissance des intervenants (diarisation).
// Écoute continue : les silences ne coupent rien. Chaque phrase est
// sauvegardée tout de suite, avec la personne qui l'a dite.

import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:audioplayers/audioplayers.dart';
import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_mlkit_translation/google_mlkit_translation.dart';
import 'package:http/http.dart' as http;
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:share_plus/share_plus.dart';
import 'package:wakelock_plus/wakelock_plus.dart';
import 'package:web_socket_channel/io.dart';

// Thème clair/sombre/système, persisté et modifiable depuis le menu de
// l'écran principal (couvre toute l'app, y compris les écrans secondaires).
final ValueNotifier<ThemeMode> themeModeNotifier =
    ValueNotifier(ThemeMode.system);

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  themeModeNotifier.value = await Store.themeMode();
  runApp(const SouffleurApp());
}

const _sampleRate = 16000;

const _speakerColors = [
  Color(0xFF3949AB), // indigo
  Color(0xFF00897B), // teal
  Color(0xFFD84315), // orange
  Color(0xFF8E24AA), // violet
  Color(0xFF2E7D32), // vert
  Color(0xFFC2185B), // rose
];

Color speakerColor(int s) => _speakerColors[s % _speakerColors.length];

// Service Android natif (foreground, type microphone) qui garde le process
// prioritaire pendant l'écoute, pour que l'enregistrement/la transcription
// ne s'interrompent pas quand l'app passe en arrière-plan (écran éteint,
// autre appli au premier plan). N'a aucun effet sur iOS/desktop.
const _recordingServiceChannel =
    MethodChannel('com.ayadi.souffleur/recording_service');

Future<void> _startBackgroundRecordingService() async {
  if (!Platform.isAndroid) return;
  try {
    await _recordingServiceChannel.invokeMethod('start');
  } catch (_) {
    // Pas bloquant : la capture audio Flutter continue de son côté même si
    // le service natif n'a pas pu démarrer.
  }
}

Future<void> _stopBackgroundRecordingService() async {
  if (!Platform.isAndroid) return;
  try {
    await _recordingServiceChannel.invokeMethod('stop');
  } catch (_) {}
}

// Met à jour le texte de la notification persistante (visible sur l'écran
// verrouillé) avec le dernier passage transcrit — comme une notif de
// musique qui affiche le titre en cours. Limité à une mise à jour toutes
// les ~2s : pas la peine de renvoyer une notif à chaque petit bout de mot.
DateTime _lastNotifUpdate = DateTime.fromMillisecondsSinceEpoch(0);

Future<void> _updateRecordingNotification(String text) async {
  if (!Platform.isAndroid) return;
  final now = DateTime.now();
  if (now.difference(_lastNotifUpdate) < const Duration(seconds: 2)) return;
  _lastNotifUpdate = now;
  final snippet = text.length > 140 ? text.substring(text.length - 140) : text;
  try {
    await _recordingServiceChannel
        .invokeMethod('updateNotification', {'text': snippet});
  } catch (_) {}
}

// Affiche (ou non) l'app par-dessus l'écran verrouillé, réglage utilisateur
// (voir Store.lockScreenUiEnabled) — ne déverrouille jamais le téléphone,
// ça dessine juste par-dessus, comme un écran d'appel entrant.
Future<void> _setShowOnLockScreen(bool enabled) async {
  if (!Platform.isAndroid) return;
  try {
    await _recordingServiceChannel
        .invokeMethod('setShowOnLockScreen', {'enabled': enabled});
  } catch (_) {}
}

// ---------- Enregistrement audio complet (local uniquement) ----------
//
// L'audio brut (PCM 16 bits mono, même format que celui envoyé à Deepgram)
// est écrit au fil de l'eau dans un fichier .wav local, jamais envoyé au
// Drive. On garde juste un en-tête WAV minimal, patché à la fin avec la
// taille réelle une fois l'enregistrement terminé.

List<int> _u32le(int v) =>
    [v & 0xFF, (v >> 8) & 0xFF, (v >> 16) & 0xFF, (v >> 24) & 0xFF];
List<int> _u16le(int v) => [v & 0xFF, (v >> 8) & 0xFF];

List<int> wavHeader(
  int dataLength, {
  int sampleRate = _sampleRate,
  int numChannels = 1,
  int bitsPerSample = 16,
}) {
  final byteRate = sampleRate * numChannels * bitsPerSample ~/ 8;
  final blockAlign = numChannels * bitsPerSample ~/ 8;
  return [
    ...'RIFF'.codeUnits,
    ..._u32le(36 + dataLength),
    ...'WAVE'.codeUnits,
    ...'fmt '.codeUnits,
    ..._u32le(16),
    ..._u16le(1), // PCM
    ..._u16le(numChannels),
    ..._u32le(sampleRate),
    ..._u32le(byteRate),
    ..._u16le(blockAlign),
    ..._u16le(bitsPerSample),
    ...'data'.codeUnits,
    ..._u32le(dataLength),
  ];
}

const _wavHeaderLen = 44;
const _bytesPerSec = _sampleRate * 2; // mono, 16 bits

// ---------- Estimation de la hauteur de voix (pitch, en Hz) ----------
//
// Sert à l'entraînement ("Entraîner ma voix") et, en direct, à confirmer
// qu'une voix détectée comme "Moi" a bien le même timbre que celle
// enregistrée à l'entraînement — un complément au débit de parole, qui lui
// seul ne distingue pas deux personnes qui parlent à la même vitesse.
// Méthode : autocorrélation par petites fenêtres (30 ms), médiane des
// fenêtres jugées suffisamment périodiques (voisées). Volontairement
// simple — ce n'est pas une vraie biométrie vocale, juste un indice de plus.

double? _framePitchHz(Float64List frame, int sampleRate) {
  final n = frame.length;
  double energy = 0;
  for (final s in frame) {
    energy += s * s;
  }
  if (energy / n < 1e-5) return null; // silence / trop faible
  final minLag = sampleRate ~/ 350; // voix la plus aiguë qu'on cherche
  final maxLag = sampleRate ~/ 70; // voix la plus grave qu'on cherche
  if (maxLag >= n) return null;
  double bestCorr = 0;
  int bestLag = -1;
  for (var lag = minLag; lag <= maxLag; lag++) {
    double corr = 0;
    for (var i = 0; i < n - lag; i++) {
      corr += frame[i] * frame[i + lag];
    }
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  if (bestLag <= 0) return null;
  double norm = 0;
  for (var i = 0; i < n - bestLag; i++) {
    norm += frame[i] * frame[i];
  }
  if (norm <= 0 || bestCorr / norm < 0.3) return null; // pas assez périodique
  return sampleRate / bestLag;
}

// Estime la hauteur moyenne de voix (Hz) sur un buffer PCM16 mono brut
// (le même format que celui envoyé à Deepgram). Renvoie null si le passage
// est trop silencieux/bruyant pour être exploité.
double? estimateVoicePitchHz(List<int> pcm16Bytes, {int sampleRate = _sampleRate}) {
  final bytes = Uint8List.fromList(pcm16Bytes);
  final n = bytes.length ~/ 2;
  if (n < sampleRate ~/ 10) return null; // < 100 ms : pas assez de signal
  final bd = ByteData.sublistView(bytes);
  final samples = Float64List(n);
  for (var i = 0; i < n; i++) {
    samples[i] = bd.getInt16(i * 2, Endian.little) / 32768.0;
  }
  const frameMs = 30;
  final frameLen = (sampleRate * frameMs / 1000).round();
  final hop = frameLen ~/ 2;
  final pitches = <double>[];
  for (var start = 0; start + frameLen <= n; start += hop) {
    final f = _framePitchHz(samples.sublist(start, start + frameLen), sampleRate);
    if (f != null) pitches.add(f);
  }
  if (pitches.length < 3) return null; // trop peu de voisé, pas fiable
  pitches.sort();
  return pitches[pitches.length ~/ 2]; // médiane
}

// ---------- Entraînement de voix ("Entraîner ma voix") ----------
//
// Dialogue qui enregistre 3 courtes prises de la voix de l'utilisateur hors
// réunion, en estime la hauteur (pitch) moyenne via [estimateVoicePitchHz],
// et renvoie la médiane des prises exploitables (ou null si aucune prise
// n'a donné de résultat fiable — pièce trop bruyante, micro coupé, etc.).
// Ce n'est pas une vraie empreinte biométrique : juste un indice de timbre
// en plus du débit de parole, pour mieux départager deux voix proches.

enum _TrainPhase { intro, recording, between, done, error }

class _VoiceTrainingDialog extends StatefulWidget {
  const _VoiceTrainingDialog({required this.recorder});
  final AudioRecorder recorder;

  @override
  State<_VoiceTrainingDialog> createState() => _VoiceTrainingDialogState();
}

class _VoiceTrainingDialogState extends State<_VoiceTrainingDialog> {
  static const _takeSeconds = 4;
  static const _totalTakes = 3;
  static const _prompts = [
    'Dis par exemple : « Bonjour, je m\'appelle Mohamed, et aujourd\'hui… »',
    'Continue à parler normalement, n\'importe quel sujet te va.',
    'Encore quelques mots, comme dans une vraie réunion.',
  ];

  _TrainPhase _phase = _TrainPhase.intro;
  int _take = 0;
  int _secondsLeft = _takeSeconds;
  final List<double> _pitches = [];
  StreamSubscription<List<int>>? _sub;
  bool _cancelled = false;

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  Future<void> _start() async {
    for (_take = 0; _take < _totalTakes; _take++) {
      if (!mounted || _cancelled) return;
      await _recordOneTake();
    }
    if (!mounted || _cancelled) return;
    if (_pitches.isEmpty) {
      setState(() => _phase = _TrainPhase.error);
      await Future.delayed(const Duration(seconds: 2));
      if (mounted) Navigator.of(context).pop(null);
      return;
    }
    _pitches.sort();
    final median = _pitches[_pitches.length ~/ 2];
    setState(() => _phase = _TrainPhase.done);
    await Future.delayed(const Duration(milliseconds: 900));
    if (mounted) Navigator.of(context).pop(median);
  }

  Future<void> _recordOneTake() async {
    setState(() {
      _phase = _TrainPhase.recording;
      _secondsLeft = _takeSeconds;
    });
    final bytes = <int>[];
    final stream = await widget.recorder.startStream(
      const RecordConfig(
        encoder: AudioEncoder.pcm16bits,
        sampleRate: _sampleRate,
        numChannels: 1,
        echoCancel: false,
        noiseSuppress: false,
        autoGain: false,
      ),
    );
    _sub = stream.listen(bytes.addAll);
    for (var i = 0; i < _takeSeconds; i++) {
      await Future.delayed(const Duration(seconds: 1));
      if (!mounted || _cancelled) break;
      setState(() => _secondsLeft--);
    }
    await _sub?.cancel();
    _sub = null;
    await widget.recorder.stop();
    if (_cancelled) return;
    final pitch = estimateVoicePitchHz(bytes);
    if (pitch != null) _pitches.add(pitch);
    if (_take < _totalTakes - 1 && mounted) {
      setState(() => _phase = _TrainPhase.between);
      await Future.delayed(const Duration(milliseconds: 900));
    }
  }

  void _cancel() {
    _cancelled = true;
    _sub?.cancel();
    widget.recorder.stop();
    Navigator.of(context).pop(null);
  }

  @override
  Widget build(BuildContext context) {
    Widget body;
    switch (_phase) {
      case _TrainPhase.intro:
        body = const Text(
          'Je vais t\'enregistrer 3 fois, 4 secondes à chaque fois, pour '
          'apprendre le timbre de ta voix. Parle normalement, comme dans '
          'une vraie réunion.',
        );
      case _TrainPhase.recording:
        body = Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Prise ${_take + 1}/$_totalTakes — parle maintenant',
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 8),
            Text(_prompts[_take % _prompts.length]),
            const SizedBox(height: 12),
            Row(
              children: [
                const Icon(Icons.mic, color: Colors.red),
                const SizedBox(width: 8),
                Text('$_secondsLeft s'),
              ],
            ),
          ],
        );
      case _TrainPhase.between:
        body = Text('✓ Prise ${_take + 1} enregistrée.');
      case _TrainPhase.done:
        body = const Text('✓ Entraînement terminé.');
      case _TrainPhase.error:
        body = const Text(
          'Pas assez de voix claire détectée dans ces prises. Réessaie dans '
          'un endroit plus calme, en parlant normalement.',
        );
    }
    final showActions = _phase == _TrainPhase.intro;
    return PopScope(
      canPop: false,
      child: AlertDialog(
        title: const Text('Entraîner ma voix'),
        content: body,
        actions: showActions
            ? [
                TextButton(onPressed: _cancel, child: const Text('Annuler')),
                FilledButton(onPressed: _start, child: const Text('Commencer')),
              ]
            : null,
      ),
    );
  }
}

// L'heure d'une bulle (« HH:mm:ss », sans date) replacée sur le jour d'une
// date donnée — utile pour retrouver un instant précis dans l'enregistrement
// même en consultant une réunion plusieurs jours après.
DateTime? parseTimeOnDate(DateTime date, String hms) {
  final parts = hms.split(':');
  if (parts.length != 3) return null;
  return DateTime(
    date.year,
    date.month,
    date.day,
    int.tryParse(parts[0]) ?? 0,
    int.tryParse(parts[1]) ?? 0,
    int.tryParse(parts[2]) ?? 0,
  );
}

// Joue l'enregistrement de la réunion à partir de quelques secondes avant
// une bulle donnée, pour vérifier ce qui a vraiment été dit (utile dans les
// écrans de correction, qui n'ont pas accès à l'état de l'écran principal).
Future<void> playMeetingSnippet(
    BuildContext context, Meeting meeting, Entry e) async {
  final path = meeting.recordingPath;
  final startedRaw = meeting.recordingStartedAt;
  if (path == null || startedRaw == null) {
    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Aucun enregistrement audio pour cette réunion.')));
    return;
  }
  if (!await File(path).exists()) {
    if (context.mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Fichier audio introuvable (peut-être supprimé).')));
    }
    return;
  }
  final started = DateTime.parse(startedRaw);
  final entryTime = parseTimeOnDate(started, e.time);
  if (entryTime == null) return;
  var offset = entryTime.difference(started).inSeconds - 2; // marge avant
  if (offset < 0) offset = 0;
  try {
    final player = AudioPlayer();
    await player.play(DeviceFileSource(path));
    await player.seek(Duration(seconds: offset));
  } catch (err) {
    if (context.mounted) {
      ScaffoldMessenger.of(context)
          .showSnackBar(SnackBar(content: Text('Lecture impossible : $err')));
    }
  }
}

// Deuxième passe de reconnaissance, en différé : on renvoie uniquement le
// passage audio concerné (avec un peu de marge) au mode « fichier » de
// Deepgram, qui peut analyser dans les deux sens et se trompe donc souvent
// moins qu'en direct. Si Deepgram n'a pas de clé ou échoue, on teste Whisper
// de Groq (gratuit) sur le même passage. Retourne null si rien n'a marché —
// l'appelant garde alors la version d'origine.
Future<String?> reTranscribeSegment(Meeting meeting, Entry e) async {
  final path = meeting.recordingPath;
  final startedRaw = meeting.recordingStartedAt;
  if (path == null || startedRaw == null) return null;
  final file = File(path);
  if (!await file.exists()) return null;
  final started = DateTime.parse(startedRaw);
  final entryTime = parseTimeOnDate(started, e.time);
  if (entryTime == null) return null;
  final centerSec = entryTime.difference(started).inSeconds;
  final startSec = (centerSec - 3) < 0 ? 0 : centerSec - 3;
  final endSec = centerSec + 8;
  final bytes = await file.readAsBytes();
  final startByte = _wavHeaderLen + startSec * _bytesPerSec;
  var endByte = _wavHeaderLen + endSec * _bytesPerSec;
  if (endByte > bytes.length) endByte = bytes.length;
  if (startByte >= endByte || startByte >= bytes.length) return null;
  final pcm = bytes.sublist(startByte, endByte);
  final wav = [...wavHeader(pcm.length), ...pcm];

  final key = await Store.key();
  if (key.isNotEmpty) {
    try {
      final res = await http
          .post(
            Uri.parse('https://api.deepgram.com/v1/listen'
                '?model=nova-3&language=multi&punctuate=true&smart_format=true'),
            headers: {
              'Authorization': 'Token $key',
              'Content-Type': 'audio/wav',
            },
            body: wav,
          )
          .timeout(const Duration(seconds: 20));
      if (res.statusCode == 200) {
        final data =
            jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
        final channels = ((data['results'] as Map?)?['channels'] as List?);
        if (channels != null && channels.isNotEmpty) {
          final alt = ((channels.first as Map)['alternatives'] as List).first
              as Map;
          final transcript = (alt['transcript'] as String? ?? '').trim();
          if (transcript.isNotEmpty) return transcript;
        }
      }
      // échec (ex. 429 limite atteinte) : on tente Whisper de Groq ci-dessous.
    } on TimeoutException {
      // idem
    }
  }

  return _tryGroqWhisper(wav);
}

// Repli gratuit pour la deuxième passe : Whisper de Groq (modèle
// whisper-large-v3-turbo, ~20 requêtes/min et 8h d'audio/jour en gratuit).
// Ne lève jamais d'exception : renvoie null si ça échoue ou si aucune clé
// Groq n'est disponible, et l'appelant garde alors la version d'origine.
Future<String?> _tryGroqWhisper(List<int> wav) async {
  for (final key in await groqKeys()) {
    try {
      final req = http.MultipartRequest(
        'POST',
        Uri.parse('https://api.groq.com/openai/v1/audio/transcriptions'),
      )
        ..headers['Authorization'] = 'Bearer $key'
        ..fields['model'] = 'whisper-large-v3-turbo'
        ..files.add(
          http.MultipartFile.fromBytes('file', wav, filename: 'segment.wav'),
        );
      final streamed = await req.send().timeout(const Duration(seconds: 20));
      final res = await http.Response.fromStream(streamed);
      if (res.statusCode == 200) {
        final data =
            jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
        final text = (data['text'] as String? ?? '').trim();
        if (text.isNotEmpty) return text;
      }
      // 429 = limite atteinte : clé suivante s'il y en a une.
    } on TimeoutException {
      // clé suivante
    } catch (_) {
      // réponse inattendue ou souci réseau : clé suivante
    }
  }
  return null;
}

class SouffleurApp extends StatelessWidget {
  const SouffleurApp({super.key});

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<ThemeMode>(
    valueListenable: themeModeNotifier,
    builder: (context, mode, _) => MaterialApp(
      title: 'Souffleur',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(colorSchemeSeed: Colors.indigo, useMaterial3: true),
      darkTheme: ThemeData(
        colorSchemeSeed: Colors.indigo,
        brightness: Brightness.dark,
        useMaterial3: true,
      ),
      themeMode: mode,
      home: const HomeScreen(),
    ),
  );
}

// ---------- Écran d'accueil ----------
//
// Tableau de bord : bannière avec le logo, bouton « Nouvelle réunion »,
// quelques statistiques et les réunions récentes. Évite d'ouvrir l'app
// directement sur un écran de réunion vide.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  List<Meeting>? _meetings;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  Future<void> _reload() async {
    final m = await Store.load();
    if (mounted) setState(() => _meetings = m);
  }

  Future<void> _newMeeting() async {
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => const MeetingScreen()));
    _reload();
  }

  void _copy(String text) {
    Clipboard.setData(ClipboardData(text: text));
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Transcript copié')));
  }

  Future<void> _openHistory() async {
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => HistoryScreen(onCopy: _copy)));
    _reload();
  }

  Future<void> _openRecordings() async {
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => const RecordingsScreen()));
  }

  Future<void> _openSettings() async {
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Wrap(
          children: [
            ListTile(
              leading: Icon(
                themeModeNotifier.value == ThemeMode.dark
                    ? Icons.dark_mode
                    : themeModeNotifier.value == ThemeMode.light
                        ? Icons.light_mode
                        : Icons.brightness_auto,
              ),
              title: const Text('Thème'),
              subtitle: Text(themeModeLabel(themeModeNotifier.value)),
              onTap: () async {
                Navigator.pop(ctx);
                final next = switch (themeModeNotifier.value) {
                  ThemeMode.system => ThemeMode.light,
                  ThemeMode.light => ThemeMode.dark,
                  ThemeMode.dark => ThemeMode.system,
                };
                themeModeNotifier.value = next;
                await Store.setThemeMode(next);
              },
            ),
            ListTile(
              leading: const Icon(Icons.key),
              title: const Text('Clé Deepgram'),
              onTap: () async {
                Navigator.pop(ctx);
                await _askKeyDialog(Store.deepgramKey, 'Clé Deepgram');
              },
            ),
            ListTile(
              leading: const Icon(Icons.auto_awesome),
              title: const Text('Clés Gemini'),
              onTap: () async {
                Navigator.pop(ctx);
                await _askKeyDialog(Store.geminiKey, 'Clés Gemini');
              },
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _askKeyDialog(String name, String label) async {
    final ctrl = TextEditingController(text: await Store.key(name));
    if (!mounted) return;
    final v = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(label),
        content: TextField(controller: ctrl, autofocus: true),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text),
              child: const Text('OK')),
        ],
      ),
    );
    if (v != null) await Store.setKey(v, name);
  }

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final meetings = _meetings;
    final totalMeetings = meetings?.length ?? 0;
    final totalQuestions =
        meetings?.fold<int>(0, (a, m) => a + m.exchanges.length) ?? 0;
    final totalActions = meetings?.fold<int>(
            0, (a, m) => a + m.actions.length + m.decisions.length) ??
        0;
    final recents = (meetings ?? const <Meeting>[]).take(4).toList();

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: RefreshIndicator(
          onRefresh: _reload,
          child: ListView(
            padding: EdgeInsets.zero,
            children: [
              // Bannière avec dégradé, logo et bouton flottant.
              Stack(
                clipBehavior: Clip.none,
                children: [
                  Container(
                    padding: const EdgeInsets.fromLTRB(20, 18, 20, 40),
                    decoration: BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [
                          cs.primary,
                          Color.lerp(cs.primary, Colors.black, 0.45)!,
                        ],
                      ),
                      borderRadius: const BorderRadius.only(
                        bottomLeft: Radius.circular(28),
                        bottomRight: Radius.circular(28),
                      ),
                    ),
                    child: Column(
                      children: [
                        Row(
                          children: [
                            CircleAvatar(
                              radius: 20,
                              backgroundColor: Colors.white,
                              child: ClipOval(
                                child: Image.asset(
                                  'assets/branding/logo.png',
                                  width: 26,
                                  height: 26,
                                ),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: const [
                                Text(
                                  'Souffleur',
                                  style: TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.w700,
                                    fontSize: 18,
                                  ),
                                ),
                                Text(
                                  'Bonjour, Mohamed',
                                  style: TextStyle(
                                    color: Colors.white70,
                                    fontSize: 12,
                                  ),
                                ),
                              ],
                            ),
                            const Spacer(),
                            IconButton(
                              tooltip: 'Réglages',
                              onPressed: _openSettings,
                              icon: const Icon(Icons.settings_outlined,
                                  color: Colors.white),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  Positioned(
                    left: 24,
                    right: 24,
                    bottom: -22,
                    child: Material(
                      elevation: 4,
                      borderRadius: BorderRadius.circular(28),
                      color: Colors.white,
                      child: InkWell(
                        borderRadius: BorderRadius.circular(28),
                        onTap: _newMeeting,
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 14),
                          child: Row(
                            mainAxisAlignment: MainAxisAlignment.center,
                            children: [
                              Icon(Icons.add_circle, color: cs.primary),
                              const SizedBox(width: 8),
                              Text(
                                'Nouvelle réunion',
                                style: TextStyle(
                                  color: cs.primary,
                                  fontWeight: FontWeight.w700,
                                  fontSize: 15,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 36),
              // Statistiques.
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: meetings == null
                    ? const Center(child: CircularProgressIndicator())
                    : Row(
                        children: [
                          _StatTile(
                              icon: Icons.event_note,
                              value: '$totalMeetings',
                              label: 'réunions'),
                          const SizedBox(width: 12),
                          _StatTile(
                              icon: Icons.chat_bubble_outline,
                              value: '$totalQuestions',
                              label: 'questions'),
                          const SizedBox(width: 12),
                          _StatTile(
                              icon: Icons.checklist,
                              value: '$totalActions',
                              label: 'actions'),
                        ],
                      ),
              ),
              const SizedBox(height: 24),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 20),
                child: Row(
                  children: [
                    const Text('Récentes',
                        style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                    const Spacer(),
                    if ((meetings?.length ?? 0) > 4)
                      TextButton(
                        onPressed: _openHistory,
                        child: const Text('Voir tout'),
                      ),
                  ],
                ),
              ),
              if (meetings != null && recents.isEmpty)
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 8),
                  child: Text(
                    'Aucune réunion pour l\'instant. Lance-toi avec « Nouvelle réunion ».',
                    style: TextStyle(color: Colors.grey.shade600),
                  ),
                ),
              for (final m in recents)
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 0, 20, 10),
                  child: _RecentMeetingCard(
                    meeting: m,
                    onTap: () async {
                      await Navigator.of(context).push(MaterialPageRoute(
                          builder: (_) => MeetingDetailScreen(meeting: m, onCopy: _copy)));
                      _reload();
                    },
                  ),
                ),
              const SizedBox(height: 12),
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
                child: Row(
                  children: [
                    Expanded(
                      child: _QuickAction(
                        icon: Icons.history,
                        label: 'Historique',
                        onTap: _openHistory,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _QuickAction(
                        icon: Icons.graphic_eq,
                        label: 'Audio',
                        onTap: _openRecordings,
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: _QuickAction(
                        icon: Icons.settings_outlined,
                        label: 'Réglages',
                        onTap: _openSettings,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({required this.icon, required this.value, required this.label});
  final IconData icon;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 14),
        decoration: BoxDecoration(
          color: Theme.of(context).cardColor,
          borderRadius: BorderRadius.circular(16),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withValues(alpha: 0.06),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Column(
          children: [
            Icon(icon, color: cs.primary, size: 20),
            const SizedBox(height: 6),
            Text(value,
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            Text(label,
                style: TextStyle(fontSize: 11, color: Colors.grey.shade600)),
          ],
        ),
      ),
    );
  }
}

class _RecentMeetingCard extends StatelessWidget {
  const _RecentMeetingCard({required this.meeting, required this.onTap});
  final Meeting meeting;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final accent = meeting.daijour ? cs.primary : Colors.grey.shade400;
    return Material(
      color: Theme.of(context).cardColor,
      borderRadius: BorderRadius.circular(16),
      elevation: 1,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border(left: BorderSide(color: accent, width: 4)),
          ),
          padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
          child: Row(
            children: [
              CircleAvatar(
                radius: 18,
                backgroundColor: accent.withValues(alpha: 0.15),
                child: Icon(Icons.chat_bubble_outline, color: accent, size: 18),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(meeting.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: const TextStyle(fontWeight: FontWeight.w600)),
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            '${meeting.dateLabel} · ${meeting.entries.length} interventions',
                            style: TextStyle(fontSize: 11, color: Colors.grey.shade600),
                          ),
                        ),
                        if (meeting.entries.isNotEmpty)
                          Icon(
                            meeting.corrected
                                ? Icons.check_circle
                                : Icons.warning_amber_rounded,
                            size: 13,
                            color: meeting.corrected
                                ? Colors.green
                                : Colors.orange.shade700,
                          ),
                        if (meeting.entries.isNotEmpty) const SizedBox(width: 3),
                        if (meeting.entries.isNotEmpty)
                          Text(
                            meeting.corrected ? 'Corrigée' : 'Brute',
                            style: TextStyle(
                              fontSize: 10,
                              fontWeight: FontWeight.w600,
                              color: meeting.corrected
                                  ? Colors.green
                                  : Colors.orange.shade700,
                            ),
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 8),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: accent.withValues(alpha: 0.15),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  meeting.daijour ? 'Daijour' : 'Standard',
                  style: TextStyle(
                      fontSize: 10, fontWeight: FontWeight.w700, color: accent),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickAction extends StatelessWidget {
  const _QuickAction({required this.icon, required this.label, required this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    return Material(
      color: Theme.of(context).cardColor,
      borderRadius: BorderRadius.circular(16),
      elevation: 1,
      child: InkWell(
        borderRadius: BorderRadius.circular(16),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 14),
          child: Column(
            children: [
              Icon(icon, color: cs.primary),
              const SizedBox(height: 6),
              Text(label, style: const TextStyle(fontSize: 11)),
            ],
          ),
        ),
      ),
    );
  }
}

// Écran de consultation (lecture seule) d'une réunion passée, ouvert depuis
// l'accueil. Reprend les mêmes actions que dans l'historique.
class MeetingDetailScreen extends StatelessWidget {
  const MeetingDetailScreen({super.key, required this.meeting, required this.onCopy});
  final Meeting meeting;
  final void Function(String) onCopy;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(meeting.title),
        actions: [
          IconButton(
            tooltip: 'Copier',
            icon: const Icon(Icons.copy),
            onPressed: () => onCopy(meeting.asMarkdown()),
          ),
          if (meeting.summary != null)
            IconButton(
              tooltip: 'Résumé',
              icon: const Icon(Icons.summarize),
              onPressed: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => SummaryScreen(meeting: meeting))),
            ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          for (final e in meeting.entries)
            EntryBubble(entry: e, name: meeting.nameOf(e.speaker)),
          if (meeting.entries.isEmpty)
            Padding(
              padding: const EdgeInsets.all(24),
              child: Text('Aucune intervention enregistrée.',
                  style: TextStyle(color: Colors.grey.shade600)),
            ),
        ],
      ),
    );
  }
}

String themeModeLabel(ThemeMode m) => switch (m) {
      ThemeMode.light => 'Clair',
      ThemeMode.dark => 'Sombre',
      ThemeMode.system => 'Système',
    };

ThemeMode nextThemeMode(ThemeMode m) => switch (m) {
      ThemeMode.light => ThemeMode.dark,
      ThemeMode.dark => ThemeMode.system,
      ThemeMode.system => ThemeMode.light,
    };

// ---------- Données ----------

// En dessous de ce score de confiance Deepgram (0 à 1), un mot est considéré
// incertain (accent, bruit, sigle rare...) et signalé à la relecture.
const double _lowConfidenceThreshold = 0.55;

class Entry {
  Entry(this.speaker, this.time, this.text, {this.lang = '', this.tr});
  final int speaker;
  final String time;
  String text;
  String lang; // langue détectée : 'en', 'fr'...
  String? tr; // traduction
  bool flagged = false; // contient un mot-clé surveillé
  bool lowConfidence = false; // un mot au moins a une confiance Deepgram basse

  Map<String, dynamic> toJson() => {
    's': speaker,
    't': time,
    'x': text,
    'l': lang,
    'r': tr,
    'lc': lowConfidence,
  };
  static Entry fromJson(Map<String, dynamic> j) => Entry(
    j['s'] as int,
    j['t'] as String,
    j['x'] as String,
    lang: (j['l'] as String?) ?? '',
    tr: j['r'] as String?,
  )..lowConfidence = j['lc'] == true;
}

class ActionItem {
  ActionItem(this.text, {this.done = false});
  final String text;
  bool done;
  Map<String, dynamic> toJson() => {'t': text, 'd': done};
  static ActionItem fromJson(Map<String, dynamic> j) =>
      ActionItem(j['t'] as String, done: j['d'] == true);
}

// Une question posée au souffleur et sa réponse courte, gardée pour pouvoir
// repérer plus tard une question similaire dans une autre réunion.
class SouffleurExchange {
  SouffleurExchange(this.question, this.answer, this.date);
  final String question;
  final String answer;
  final String date; // dateLabel de la réunion au moment de la question
  Map<String, dynamic> toJson() => {'q': question, 'a': answer, 'd': date};
  static SouffleurExchange fromJson(Map<String, dynamic> j) =>
      SouffleurExchange(j['q'] as String, j['a'] as String, j['d'] as String);
}

// Une question soufflée pendant la réunion en cours, en attente d'être
// effectivement répondue à l'oral (la discussion a pu repartir ailleurs
// avant que l'utilisateur ait eu le temps de la traiter). Vit seulement en
// mémoire le temps de la réunion, pas besoin d'être persistée.
class PendingQuestion {
  PendingQuestion(this.question, this.answerShort, this.answerLong)
      : askedAt = DateTime.now();
  final String question;
  final String answerShort;
  final String answerLong;
  final DateTime askedAt;
  bool answered = false;
  bool reminded = false;
}

class Meeting {
  Meeting(this.id, this.entries, this.names);
  final String id; // date de début, ISO 8601
  final List<Entry> entries;
  final Map<int, String> names; // numéro d'intervenant -> nom choisi
  String? customTitle; // nom donné par l'utilisateur
  // Sujet principal choisi en début de réunion parmi ceux de la base
  // Daijour (null si « non précisé » ou si la réunion n'est pas Daijour) :
  // sert à prioriser la base de connaissances sans l'exclure du reste.
  String? topic;
  String? summary; // résumé, points ouverts (hors décisions et actions)
  List<String> decisions = [];
  List<ActionItem> actions = [];
  List<SouffleurExchange> exchanges = [];
  String? recordingPath; // fichier audio complet de la réunion, en local
  String? recordingStartedAt; // ISO 8601 : début réel de l'enregistrement
  // Réunion liée au projet Daijour (utilise alors sa base de connaissances
  // pour le Souffleur, la préparation et le résumé) ou réunion standard
  // (aucune base de connaissances Daijour utilisée, pour ne pas fausser les
  // réponses sur un sujet qui n'a rien à voir).
  bool daijour = true;
  // Passée par le parcours de fin de réunion (renommage des intervenants +
  // relecture des passages incertains), ou marquée manuellement : affichée
  // comme badge dans la liste des réunions pour repérer d'un coup d'œil ce
  // qui reste à nettoyer.
  bool corrected = false;

  String nameOf(int s) => names[s] ?? 'Personne ${s + 1}';

  String get dateLabel {
    final d = DateTime.parse(id);
    String two(int n) => n.toString().padLeft(2, '0');
    return '${two(d.day)}/${two(d.month)} à ${two(d.hour)}h${two(d.minute)}';
  }

  String get title => (customTitle != null && customTitle!.trim().isNotEmpty)
      ? customTitle!
      : 'Réunion du $dateLabel';

  String get fileName {
    final d = DateTime.parse(id);
    String two(int n) => n.toString().padLeft(2, '0');
    final t = (customTitle ?? 'Réunion').trim();
    return '${d.year}-${two(d.month)}-${two(d.day)} ${two(d.hour)}h${two(d.minute)} - $t.md';
  }

  String asText() => entries
      .map((e) => '[${e.time}] ${nameOf(e.speaker)} : ${e.text}')
      .join('\n');

  // Compte rendu complet en Markdown (envoyé dans le Drive).
  String asMarkdown() {
    final people = entries.map((e) => nameOf(e.speaker)).toSet().join(', ');
    final b = StringBuffer()
      ..writeln('# $title')
      ..writeln()
      ..writeln('- Date : $dateLabel')
      ..writeln('- Participants : $people')
      ..writeln();
    if (summary != null && summary!.trim().isNotEmpty) {
      b
        ..writeln('## Résumé')
        ..writeln(summary)
        ..writeln();
    }
    if (decisions.isNotEmpty) {
      b.writeln('## Décisions');
      for (final d in decisions) {
        b.writeln('- $d');
      }
      b.writeln();
    }
    if (actions.isNotEmpty) {
      b.writeln('## Actions');
      for (final a in actions) {
        b.writeln('- [${a.done ? 'x' : ' '}] ${a.text}');
      }
      b.writeln();
    }
    b
      ..writeln('## Transcription')
      ..writeln(asText());
    return b.toString();
  }

  Map<String, dynamic> toJson() => {
    'id': id,
    'entries': entries.map((e) => e.toJson()).toList(),
    'names': names.map((k, v) => MapEntry(k.toString(), v)),
    'ct': customTitle,
    'tp': topic,
    'sum': summary,
    'dec': decisions,
    'act': actions.map((a) => a.toJson()).toList(),
    'qa': exchanges.map((x) => x.toJson()).toList(),
    'rec': recordingPath,
    'recAt': recordingStartedAt,
    'dj': daijour,
    'cor': corrected,
  };

  static Meeting fromJson(Map<String, dynamic> j) {
    final m = Meeting(
      j['id'] as String,
      (j['entries'] as List? ?? [])
          .map((e) => Entry.fromJson(e as Map<String, dynamic>))
          .toList(),
      ((j['names'] as Map?) ?? {}).map(
        (k, v) => MapEntry(int.parse(k as String), v as String),
      ),
    );
    m.customTitle = j['ct'] as String?;
    m.topic = j['tp'] as String?;
    m.summary = j['sum'] as String?;
    m.decisions = (j['dec'] as List? ?? []).map((d) => d as String).toList();
    m.actions = (j['act'] as List? ?? [])
        .map((a) => ActionItem.fromJson(a as Map<String, dynamic>))
        .toList();
    m.exchanges = (j['qa'] as List? ?? [])
        .map((x) => SouffleurExchange.fromJson(x as Map<String, dynamic>))
        .toList();
    m.recordingPath = j['rec'] as String?;
    m.recordingStartedAt = j['recAt'] as String?;
    // Absent dans les réunions enregistrées avant cette fonctionnalité :
    // elles restent liées à Daijour par défaut (comportement inchangé).
    m.daijour = j['dj'] as bool? ?? true;
    m.corrected = j['cor'] as bool? ?? false;
    return m;
  }
}

class Store {
  static const _key = 'meetings_v3';
  static const deepgramKey = 'deepgram_key';
  static const geminiKey = 'gemini_key';
  static const groqKey = 'groq_key';
  static const _themeModeKey = 'theme_mode'; // 'light' | 'dark' | 'system'

  static Future<ThemeMode> themeMode() async {
    final raw = (await SharedPreferences.getInstance()).getString(_themeModeKey);
    switch (raw) {
      case 'light':
        return ThemeMode.light;
      case 'dark':
        return ThemeMode.dark;
      default:
        return ThemeMode.system;
    }
  }

  static Future<void> setThemeMode(ThemeMode m) async {
    final s = switch (m) {
      ThemeMode.light => 'light',
      ThemeMode.dark => 'dark',
      ThemeMode.system => 'system',
    };
    await (await SharedPreferences.getInstance()).setString(_themeModeKey, s);
  }

  static Future<List<Meeting>> load() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_key);
    if (raw == null) return [];
    return (jsonDecode(raw) as List)
        .map((e) => Meeting.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  static Future<void> _write(List<Meeting> all) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(
      _key,
      jsonEncode(all.map((m) => m.toJson()).toList()),
    );
  }

  static Future<void> save(Meeting m) async {
    final all = await load();
    all.removeWhere((x) => x.id == m.id);
    if (m.entries.isNotEmpty) all.insert(0, m);
    await _write(all);
  }

  static Future<void> delete(String id) async =>
      _write((await load())..removeWhere((x) => x.id == id));

  static Future<String> key([String name = deepgramKey]) async {
    final saved = (await SharedPreferences.getInstance()).getString(name);
    if (saved != null && saved.isNotEmpty) return saved;
    return name == deepgramKey
        ? const String.fromEnvironment('DEEPGRAM_API_KEY')
        : '';
  }

  static Future<void> setKey(String k, [String name = deepgramKey]) async =>
      (await SharedPreferences.getInstance()).setString(name, k.trim());

  // Profil vocal entraîné (hauteur moyenne de la voix, en Hz) : un
  // entraînement explicite une fois pour toutes, valable pour toutes les
  // réunions (contrairement à l'empreinte de débit, propre à chaque réunion).
  static const _voicePitchKey = 'voice_pitch_hz';

  static Future<double?> voicePitchHz() async =>
      (await SharedPreferences.getInstance()).getDouble(_voicePitchKey);

  static Future<void> setVoicePitchHz(double hz) async =>
      (await SharedPreferences.getInstance()).setDouble(_voicePitchKey, hz);

  static Future<void> clearVoicePitchHz() async =>
      (await SharedPreferences.getInstance()).remove(_voicePitchKey);

  // Base de connaissances : celle importée par l'utilisateur, sinon celle
  // livrée avec l'app (assets/kb.md).
  static const _kbKey = 'kb_custom';
  static const driveUrlKey = 'drive_url';
  static const keywordsKey = 'keywords';
  // Mots-clés "déclencheurs" : distincts des mots-clés de surveillance
  // ci-dessus (qui ne font que surligner une bulle) — ceux-ci déclenchent
  // directement une suggestion Souffleur, même sans question explicite.
  static const triggerKeywordsKey = 'trigger_keywords';
  // Affichage de l'app par-dessus l'écran verrouillé pendant l'enregistrement
  // (en plus de la notification). Désactivé par défaut : c'est sensible
  // (contenu de réunion visible sans déverrouiller), l'utilisateur doit
  // l'activer explicitement.
  static const _lockScreenUiKey = 'lock_screen_ui';

  static Future<bool> lockScreenUiEnabled() async =>
      (await SharedPreferences.getInstance()).getBool(_lockScreenUiKey) ?? false;

  static Future<void> setLockScreenUiEnabled(bool v) async =>
      (await SharedPreferences.getInstance()).setBool(_lockScreenUiKey, v);
  static const customDictKey = 'custom_dict'; // mots corrigés manuellement

  static Future<List<String>> customDict() async {
    final raw = await key(customDictKey);
    return raw
        .split(',')
        .map((w) => w.trim())
        .where((w) => w.isNotEmpty)
        .toList();
  }

  // Ajoute un mot corrigé (sigle, nom propre...) au dictionnaire personnel,
  // utilisé pour mieux guider Deepgram lors des prochains enregistrements.
  // Renvoie true si le dictionnaire a changé (donc à renvoyer vers le Drive).
  static Future<bool> addToCustomDict(String word) async {
    final w = word.trim();
    if (w.isEmpty) return false;
    final list = await customDict();
    if (!list.any((e) => e.toLowerCase() == w.toLowerCase())) {
      list.add(w);
      if (list.length > 50) list.removeAt(0);
      await setKey(list.join(','), customDictKey);
      return true;
    }
    return false;
  }

  // Fusionne des mots venus du Drive (autre appareil, réinstallation) avec
  // le dictionnaire local, sans rien écraser.
  static Future<void> mergeCustomDict(Iterable<String> words) async {
    final list = await customDict();
    var changed = false;
    for (final raw in words) {
      final w = raw.trim();
      if (w.isEmpty) continue;
      if (!list.any((e) => e.toLowerCase() == w.toLowerCase())) {
        list.add(w);
        changed = true;
      }
    }
    if (changed) {
      if (list.length > 50) {
        list.removeRange(0, list.length - 50);
      }
      await setKey(list.join(','), customDictKey);
    }
  }

  // Glossaire personnel (sigles/termes définis manuellement après coup) :
  // { terme: définition }, stocké en texte Markdown (voir glossaryToText).
  static const glossaryKey = 'glossary';

  static Future<Map<String, String>> glossary() async {
    final raw = await key(glossaryKey);
    return glossaryFromText(raw);
  }

  static Future<bool> addToGlossary(String term, String def) async {
    final t = term.trim();
    if (t.isEmpty) return false;
    final map = await glossary();
    map[t] = def.trim();
    await setKey(glossaryToText(map), glossaryKey);
    return true;
  }

  // Fusionne des définitions venues du Drive sans écraser les locales.
  static Future<void> mergeGlossary(Map<String, String> incoming) async {
    if (incoming.isEmpty) return;
    final map = await glossary();
    var changed = false;
    incoming.forEach((k, v) {
      if (!map.containsKey(k) && v.trim().isNotEmpty) {
        map[k] = v;
        changed = true;
      }
    });
    if (changed) await setKey(glossaryToText(map), glossaryKey);
  }

  static const _kbDriveKey = 'kb_drive';
  static Future<String?> driveKb() async =>
      (await SharedPreferences.getInstance()).getString(_kbDriveKey);
  static Future<void> setDriveKb(String kb) async =>
      (await SharedPreferences.getInstance()).setString(_kbDriveKey, kb);
  static Future<String?> customKb() async =>
      (await SharedPreferences.getInstance()).getString(_kbKey);
  static Future<void> setCustomKb(String? kb) async {
    final prefs = await SharedPreferences.getInstance();
    if (kb == null) {
      await prefs.remove(_kbKey);
    } else {
      await prefs.setString(_kbKey, kb);
    }
  }
}

// ---------- Traduction sur le téléphone (gratuite, hors ligne) ----------

class Translator {
  final _enFr = OnDeviceTranslator(
    sourceLanguage: TranslateLanguage.english,
    targetLanguage: TranslateLanguage.french,
  );
  final _frEn = OnDeviceTranslator(
    sourceLanguage: TranslateLanguage.french,
    targetLanguage: TranslateLanguage.english,
  );
  Future<void>? _ready;

  Future<void> _download() async {
    final mm = OnDeviceTranslatorModelManager();
    for (final l in [TranslateLanguage.english, TranslateLanguage.french]) {
      if (!await mm.isModelDownloaded(l.bcpCode)) {
        await mm.downloadModel(l.bcpCode, isWifiRequired: false);
      }
    }
  }

  // Le français est traduit en anglais, tout le reste en français.
  // 1) en ligne (rapide, détecte la langue tout seul) ;
  // 2) sinon hors ligne avec les modèles du téléphone.
  Future<String> translate(String text, String lang) async {
    try {
      return await _online(text, lang);
    } catch (_) {
      return _offline(text, lang);
    }
  }

  Future<String> _online(String text, String lang) async {
    Future<List> call(String target) async {
      final uri = Uri.https('translate.googleapis.com', '/translate_a/single', {
        'client': 'gtx',
        'sl': 'auto',
        'tl': target,
        'dt': 't',
        'q': text,
      });
      final r = await http.get(uri).timeout(const Duration(seconds: 8));
      if (r.statusCode != 200) throw Exception('HTTP ${r.statusCode}');
      return jsonDecode(utf8.decode(r.bodyBytes)) as List;
    }

    String join(List data) =>
        (data[0] as List).map((p) => (p as List)[0] as String).join();

    var data = await call(lang.startsWith('fr') ? 'en' : 'fr');
    final detected = data.length > 2 ? '${data[2]}' : '';
    if (!lang.startsWith('fr') && detected.startsWith('fr')) {
      data = await call('en'); // c'était du français : on traduit en anglais
    }
    return join(data);
  }

  Future<String> _offline(String text, String lang) async {
    _ready ??= _download();
    try {
      await _ready;
    } catch (e) {
      _ready = null; // on réessaiera le téléchargement la prochaine fois
      rethrow;
    }
    return lang.startsWith('fr')
        ? _frEn.translateText(text)
        : _enFr.translateText(text);
  }

  void close() {
    _enFr.close();
    _frEn.close();
  }
}

// ---------- Gemini (offre gratuite) ----------

// Les noms de modèles changent souvent : on essaie le plus récent, puis le
// modèle léger, qui reste disponible quand le principal est saturé.
const _geminiModels = ['gemini-flash-lite-latest', 'gemini-3.8-flash'];

// Clés livrées avec l'app (--dart-define=GEMINI_KEYS=cle1,cle2).
const _builtinGeminiKeys = String.fromEnvironment('GEMINI_KEYS');

Future<List<String>> geminiKeys() async {
  final keys = <String>[];
  final own = await Store.key(Store.geminiKey);
  if (own.isNotEmpty) keys.add(own);
  for (final k in _builtinGeminiKeys.split(',')) {
    final t = k.trim();
    if (t.isNotEmpty && !keys.contains(t)) keys.add(t);
  }
  return keys;
}

// Clé Groq livrée avec l'app (--dart-define=GROQ_API_KEY=...), ou saisie par
// Mohamed (compte gratuit sur console.groq.com/keys, sans carte bancaire).
// Zero Data Retention (pour les infos clients/confidentielles) est un
// réglage du COMPTE Groq, pas un paramètre d'appel : à activer une fois
// pour toutes sur console.groq.com/settings/data-controls — l'app ne peut
// pas l'activer elle-même depuis ses appels.
const _builtinGroqKey = String.fromEnvironment('GROQ_API_KEY');
const _groqModel = 'openai/gpt-oss-120b';

Future<List<String>> groqKeys() async {
  final keys = <String>[];
  final own = await Store.key(Store.groqKey);
  if (own.isNotEmpty) keys.add(own);
  if (_builtinGroqKey.isNotEmpty && !keys.contains(_builtinGroqKey)) {
    keys.add(_builtinGroqKey);
  }
  return keys;
}

// Essaie Groq (gratuit, modèle gpt-oss-120b) avec chaque clé disponible.
// Ne lève jamais d'exception : renvoie simplement null si aucune clé ne
// fonctionne (limite atteinte, saturation, pas de clé), pour que
// l'appelant bascule sur Gemini sans interrompre la réponse.
Future<String?> _tryGroq(String prompt) async {
  for (final key in await groqKeys()) {
    try {
      final res = await http
          .post(
            Uri.parse('https://api.groq.com/openai/v1/chat/completions'),
            headers: {
              'Authorization': 'Bearer $key',
              'content-type': 'application/json',
            },
            body: jsonEncode({
              'model': _groqModel,
              'messages': [
                {'role': 'user', 'content': prompt},
              ],
              'temperature': 0.3,
            }),
          )
          .timeout(const Duration(seconds: 25));
      if (res.statusCode == 200) {
        final data =
            jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
        final msg = ((data['choices'] as List).first as Map)['message'] as Map;
        final text = (msg['content'] as String?)?.trim() ?? '';
        if (text.isNotEmpty) return text;
      }
      // 429 = limite gratuite atteinte, autre code = erreur passagère :
      // dans les deux cas on essaie la clé suivante, puis Gemini.
    } on TimeoutException {
      // clé suivante
    } catch (_) {
      // réponse inattendue ou souci réseau : clé suivante
    }
  }
  return null;
}

// Essaie Gemini (gratuit) : chaque modèle, chaque clé, jusqu'à une réponse.
// Ne lève jamais d'exception : renvoie null si rien ne fonctionne.
Future<String?> _tryGemini(String prompt) async {
  final keys = await geminiKeys();
  for (final model in _geminiModels) {
    for (final key in keys) {
      try {
        final res = await http
            .post(
              Uri.parse(
                'https://generativelanguage.googleapis.com/v1beta/models/'
                '$model:generateContent',
              ),
              headers: {
                'x-goog-api-key': key,
                'content-type': 'application/json',
              },
              body: jsonEncode({
                'contents': [
                  {
                    'parts': [
                      {'text': prompt},
                    ],
                  },
                ],
                'generationConfig': {'temperature': 0.3},
              }),
            )
            .timeout(const Duration(seconds: 25));
        if (res.statusCode == 200) {
          final data =
              jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
          final parts =
              (((data['candidates'] as List).first as Map)['content']
                      as Map)['parts']
                  as List;
          final text = parts.map((p) => (p as Map)['text'] ?? '').join().trim();
          if (text.isNotEmpty) return text;
        }
        // 429/503/500/404 : clé ou modèle suivant.
      } on TimeoutException {
        // clé suivante
      } catch (_) {
        // clé suivante
      }
    }
  }
  return null;
}

// Point d'entrée unique pour toutes les réponses du souffleur et les
// résumés : comme tout ce qui passe ici vient d'une réunion de travail
// (donc potentiellement des infos clients/confidentielles), on interroge
// Groq en premier (gratuit). Si Groq a atteint sa limite gratuite (30
// requêtes/min, 1 000/jour, 200 000 tokens/jour) ou est indisponible,
// Gemini (gratuit lui aussi) prend automatiquement le relais, sans
// interrompre la réponse. Si les deux échouent, une courte pause puis un
// second essai complet avant d'abandonner.
Future<String> gemini(String prompt) async {
  for (var pass = 0; pass < 2; pass++) {
    final groq = await _tryGroq(prompt);
    if (groq != null) return groq;
    final gem = await _tryGemini(prompt);
    if (gem != null) return gem;
    if (pass == 0) await Future.delayed(const Duration(seconds: 3));
  }
  throw Exception('Aucun fournisseur IA disponible (Groq et Gemini)');
}

// ---------- Synchronisation Google Drive ----------

// Code secret de la passerelle Apps Script (--dart-define=DRIVE_TOKEN=...).
const _driveToken = String.fromEnvironment('DRIVE_TOKEN');
const _builtinDriveUrl = String.fromEnvironment('DRIVE_URL');

Future<String> driveUrl() async {
  final saved = await Store.key(Store.driveUrlKey);
  return saved.isNotEmpty ? saved : _builtinDriveUrl;
}

class DriveSync {
  DriveSync(this.text, this.baseFiles, this.freshFiles, this.baseUpdated,
      [this.dictText, this.glossaryText]);
  final String text;
  final int baseFiles;
  final int freshFiles;
  final String? baseUpdated;
  final String? dictText; // contenu du dictionnaire personnel, si présent
  final String? glossaryText; // contenu du glossaire personnel, si présent
}

// Télécharge la base du soir + les nouveautés depuis, et les assemble.
Future<DriveSync> fetchDriveKb(String url, String fallbackBase) async {
  final sep = url.contains('?') ? '&' : '?';
  final res = await http
      .get(Uri.parse('$url${sep}token=${Uri.encodeQueryComponent(_driveToken)}'))
      .timeout(const Duration(seconds: 40));
  if (res.statusCode != 200) throw Exception('Drive : erreur ${res.statusCode}');
  final data = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
  if (data['error'] != null) throw Exception('Drive : ${data['error']}');
  final base = (data['base'] as List? ?? []).cast<Map>();
  final allFresh = (data['fresh'] as List? ?? []).cast<Map>();
  // Le dictionnaire personnel est stocké comme un fichier parmi d'autres sur
  // le Drive, mais il ne doit pas polluer la base de connaissances envoyée
  // à Gemini : on l'en extrait à part.
  String? dictText;
  String? glossaryText;
  final fresh = <Map>[];
  for (final f in allFresh) {
    final path = (f['path'] as String? ?? '');
    final base = path.split('/').last;
    if (base == _dictDriveFileName) {
      dictText = (f['text'] as String?) ?? '';
    } else if (base == _glossaryDriveFileName) {
      glossaryText = (f['text'] as String?) ?? '';
    } else {
      fresh.add(f);
    }
  }
  final out = StringBuffer();
  if (base.isEmpty) {
    out.writeln(fallbackBase);
  } else {
    for (final f in base) {
      out.writeln(f['text'] ?? '');
    }
  }
  final freshText =
      fresh.where((f) => ((f['text'] as String?) ?? '').trim().isNotEmpty);
  if (freshText.isNotEmpty) {
    out.writeln(
        '\n\n# Nouveautés depuis la dernière base (les plus récentes font foi)\n');
    for (final f in freshText) {
      out.writeln('## ${f['path']} (modifié le ${f['modified']})');
      out.writeln(f['text']);
      out.writeln();
    }
  }
  return DriveSync(out.toString(), base.length, freshText.length,
      data['baseUpdated'] as String?, dictText, glossaryText);
}

// Dépose le compte rendu d'une réunion dans Daijour/Réunions (via le script).
Future<void> uploadMeeting(String url, Meeting m) =>
    uploadTextToDrive(url, m.fileName, m.asMarkdown());

// Nom du fichier qui porte le dictionnaire personnel sur le Drive (mots
// corrigés manuellement : sigles, noms propres...).
const _dictDriveFileName = 'dictionnaire-personnel-souffleur.md';

// Nom du fichier qui porte le glossaire personnel (sigles/termes définis
// manuellement après une réunion) sur le Drive.
const _glossaryDriveFileName = 'glossaire-souffleur.md';

// Sérialisation du glossaire en texte lisible (et relu depuis le Drive).
String glossaryToText(Map<String, String> g) =>
    g.entries.map((e) => '- **${e.key}** : ${e.value}').join('\n');

final _glossaryLineRe = RegExp(r'^-\s*\*\*(.+?)\*\*\s*:\s*(.*)$', multiLine: true);

Map<String, String> glossaryFromText(String text) {
  final out = <String, String>{};
  for (final m in _glossaryLineRe.allMatches(text)) {
    final k = m.group(1)!.trim();
    final v = (m.group(2) ?? '').trim();
    if (k.isNotEmpty) out[k] = v;
  }
  return out;
}

// Google bloque les requêtes POST sur ce type de lien par une page de
// vérification JavaScript infranchissable pour un client non-navigateur.
// Le GET, lui, passe toujours (utilisé aussi pour la synchronisation) : on
// envoie donc le texte en GET, découpé en morceaux pour rester sous la
// limite de longueur d'URL (~16 Ko observée), chaque morceau complétant le
// précédent côté script (part=0 écrase, part>0 ajoute à la suite).
const _driveChunkSize = 1800;

Future<void> uploadTextToDrive(String url, String name, String text) async {
  final chunks = <String>[];
  for (var i = 0; i < text.length; i += _driveChunkSize) {
    final end = (i + _driveChunkSize < text.length) ? i + _driveChunkSize : text.length;
    chunks.add(text.substring(i, end));
  }
  if (chunks.isEmpty) chunks.add('');
  final sep = url.contains('?') ? '&' : '?';
  for (var i = 0; i < chunks.length; i++) {
    final q = '${sep}token=${Uri.encodeQueryComponent(_driveToken)}'
        '&mode=write'
        '&name=${Uri.encodeQueryComponent(name)}'
        '&part=$i&total=${chunks.length}'
        '&text=${Uri.encodeQueryComponent(chunks[i])}';
    // Une tranche sur un wifi de salle de réunion peut échouer une fois
    // sans que tout l'envoi doive être abandonné : 3 essais avec un petit
    // délai avant de renoncer (et de faire échouer tout l'upload).
    Object? lastError;
    var ok = false;
    for (var attempt = 0; attempt < 3 && !ok; attempt++) {
      if (attempt > 0) {
        await Future.delayed(Duration(seconds: attempt * 2));
      }
      try {
        final res = await http.get(Uri.parse('$url$q')).timeout(const Duration(seconds: 40));
        if (res.statusCode != 200) throw Exception('erreur ${res.statusCode}');
        final data = jsonDecode(utf8.decode(res.bodyBytes)) as Map<String, dynamic>;
        if (data['ok'] != true) throw Exception('${data['error'] ?? res.statusCode}');
        ok = true;
      } catch (e) {
        lastError = e;
      }
    }
    if (!ok) {
      throw Exception('tranche ${i + 1}/${chunks.length} : $lastError');
    }
  }
}

// Lignes à puce (« - » ou « • ») d'une section, en sautant sa ligne de titre.
List<String> _parseBullets(String section) {
  final out = <String>[];
  for (final line in section.split('\n').skip(1)) {
    final t = line.trim();
    if (t.startsWith('-') || t.startsWith('•')) {
      final v = t.substring(1).trim();
      if (v.isNotEmpty && !v.toLowerCase().startsWith('aucune')) out.add(v);
    }
  }
  return out;
}

// Résumé, décisions, actions, points ouverts (sans mail). Les décisions sont
// gardées à part des actions : ce ne sont pas des tâches à faire.
Future<(String, List<String>, List<ActionItem>)> summarizeMeeting(
    Meeting m, String kb) async {
  final topicLine = (m.topic != null && m.topic!.trim().isNotEmpty)
      ? 'Sujet principal annoncé en début de réunion : « ${m.topic} ». '
          'Donne-lui la priorité pour comprendre le contexte, sans ignorer '
          'le reste si la réunion en parle aussi.\n\n'
      : '';
  final raw = await gemini(
      'Voici la transcription d\'une réunion de travail (anglais et/ou français, '
      'intervenants identifiés). Je suis Mohamed (« Moi »).\n\n${m.asText()}\n\n'
      '$topicLine'
      'Contexte de mes projets (pour comprendre les sigles et les noms) :\n'
      '${relevantKnowledge(kb, m.asText(), maxChars: 40000, topic: m.topic)}\n\n'
      'Rédige en français, en texte simple sans markdown, exactement avec ces titres :\n'
      'RÉSUMÉ : 5 lignes maximum.\n'
      'DÉCISIONS : une par ligne, commençant par « - ». Ce qui a été tranché, '
      'pas une tâche à faire.\n'
      'POINTS OUVERTS : un par ligne, commençant par « - ».\n'
      'ACTIONS : une par ligne, commençant par « - », au format « Qui : quoi (échéance si dite) ».\n'
      'N\'invente rien qui ne soit pas dans la transcription. Si une rubrique est vide, écris « - aucune ».');
  final upper = raw.toUpperCase();
  final markers = <String, int>{
    'RÉSUMÉ': 0,
    'DÉCISIONS': upper.indexOf('DÉCISIONS'),
    'POINTS OUVERTS': upper.indexOf('POINTS OUVERTS'),
    'ACTIONS': upper.indexOf('ACTIONS'),
  };
  final found = markers.entries.where((e) => e.value >= 0).toList()
    ..sort((a, b) => a.value.compareTo(b.value));
  String section(String label) {
    final i = found.indexWhere((e) => e.key == label);
    if (i < 0) return '';
    final start = found[i].value;
    final end = i + 1 < found.length ? found[i + 1].value : raw.length;
    return raw.substring(start, end).trim();
  }

  if (found.isEmpty) return (raw.trim(), <String>[], <ActionItem>[]);
  final body = [section('RÉSUMÉ'), section('POINTS OUVERTS')]
      .where((s) => s.isNotEmpty)
      .join('\n\n');
  final decisions = _parseBullets(section('DÉCISIONS'));
  final actions =
      _parseBullets(section('ACTIONS')).map((a) => ActionItem(a)).toList();
  return (body, decisions, actions);
}

// Fiche de préparation avant une réunion.
Future<String> prepareMeeting(String topic, String kb) => gemini(
    'Je suis Mohamed Ayadi, data architect sur le train DAIJOUR (Orange Business). '
    'Je prépare cette réunion : « $topic ».\n\n'
    'Ma base de connaissances :\n${relevantKnowledge(kb, topic)}\n\n'
    'Prépare-moi une fiche courte, en français, texte simple sans markdown, avec ces titres :\n'
    'CONTEXTE : 3 à 5 lignes.\n'
    'FAITS CLÉS : chiffres, dates, décisions, une par ligne.\n'
    'POINTS OUVERTS : une par ligne.\n'
    'QUESTIONS PROBABLES ET MES RÉPONSES : 4 à 6 questions qu\'on pourrait me poser, '
    'chacune avec une réponse courte prête à dire (en anglais si la réunion est en anglais).\n'
    'MES QUESTIONS À POSER : 2 à 4.\n'
    'N\'invente rien : si une information manque, dis-le.');

// ---------- Souffleur ----------

// Mots qui montrent que la phrase s'adresse à moi.
const _myNames = [
  'mohamed',
  'mohammed',
  'mohamad',
  'mohammad',
  'muhammad',
  'momo',
  'mo,',
];
const _toMe = [
  'what do you think',
  'do you know',
  'do you have',
  'can you',
  'could you',
  'would you',
  'are you',
  'did you',
  'have you',
  'will you',
  'your view',
  'your opinion',
  'your team',
  'tell us',
  'any idea',
  'qu\'en penses-tu',
  'qu\'en pensez-vous',
  'tu peux',
  'peux-tu',
  'pouvez-vous',
  'vous pouvez',
  'est-ce que tu',
  'est-ce que vous',
  'tu as',
  'vous avez',
  'tu sais',
  'vous savez',
  'ton avis',
  'votre avis',
  'tu en penses',
];
const _questionWords = [
  'what',
  'why',
  'how',
  'when',
  'where',
  'who',
  'which',
  'is it',
  'is there',
  'are there',
  'do we',
  'does',
  'can we',
  'should we',
  'quoi',
  'pourquoi',
  'comment',
  'quand',
  'où',
  'qui',
  'quel',
  'quelle',
  'combien',
  'est-ce',
  'c\'est quoi',
  'on peut',
  'faut-il',
];

bool looksLikeQuestion(String t) {
  final x = t.toLowerCase();
  if (x.contains('?')) return true;
  return _questionWords.any((w) => x.startsWith(w) || x.contains(' $w '));
}

bool addressedToMe(String t) {
  final x = ' ${t.toLowerCase()} ';
  if (_myNames.any((n) => x.contains(n))) return true;
  return _toMe.any((p) => x.contains(p));
}

// Base de connaissances + glossaire personnel fusionnés. Réutilisable par
// l'écran principal (avec la base déjà connue) et par SummaryScreen (qui
// recharge tout lui-même, pour la détection des termes à clarifier).
Future<String> loadKbWithGlossary({String? custom, String? drive}) async {
  var kb = custom ?? drive ?? await rootBundle.loadString('assets/kb.md');
  final gloss = await Store.glossary();
  if (gloss.isNotEmpty) {
    kb = '$kb\n\n## Glossaire personnel\n\n${glossaryToText(gloss)}';
  }
  return kb;
}

// Mots courants à ignorer lors de la détection de sigles/termes inconnus
// (sinon trop de faux positifs sur les débuts de phrase, pronoms, etc.).
const _glossaryStopwords = {
  'bonjour', 'merci', 'donc', 'alors', 'voilà', 'comme', 'parce', 'quand',
  'parfait', 'exactement', 'effectivement', 'plutôt', 'ensuite', 'cependant',
  'the', 'and', 'that', 'this', 'with', 'from', 'have', 'what', 'okay',
  'yes', 'well', 'also', 'just', 'like', 'because', 'about', 'there',
};

// Repère les sigles (tout en majuscules) ou mots capitalisés qui reviennent
// au moins deux fois dans la réunion, et qui ne sont ni dans la base de
// connaissances ni déjà dans le glossaire personnel — candidats à définir.
List<String> detectUnknownTerms(Meeting m, String kb, Map<String, String> glossary) {
  final counts = <String, int>{};
  final re = RegExp(r"[A-Za-zÀ-ÖØ-öø-ÿ][A-Za-zÀ-ÖØ-öø-ÿ'-]{2,}");
  for (final e in m.entries) {
    for (final match in re.allMatches(e.text)) {
      final w = match.group(0)!;
      if (_glossaryStopwords.contains(w.toLowerCase())) continue;
      final isAcronym = w.length >= 2 && w.length <= 6 && w == w.toUpperCase();
      final isCapitalized =
          w.length > 3 && w[0] == w[0].toUpperCase() && w != w.toUpperCase();
      if (!isAcronym && !isCapitalized) continue;
      counts[w] = (counts[w] ?? 0) + 1;
    }
  }
  final kbLower = kb.toLowerCase();
  final out = counts.keys.where((term) {
    if (counts[term]! < 2) return false;
    if (glossary.containsKey(term)) return false;
    if (kbLower.contains(term.toLowerCase())) return false;
    return true;
  }).toList();
  out.sort((a, b) => counts[b]!.compareTo(counts[a]!));
  return out.take(8).toList();
}

Set<String> _significantWords(String s) => s
    .toLowerCase()
    .split(RegExp(r'[^a-zà-ÿ0-9]+'))
    .where((w) => w.length > 3)
    .toSet();

// Cherche, dans les réunions passées, une question déjà posée au souffleur
// très proche de celle-ci (recouvrement de mots significatifs), pour éviter
// de régénérer une réponse sans savoir qu'on y a déjà répondu.
SouffleurExchange? findSimilarPastQuestion(
    String question, List<Meeting> allMeetings, String currentMeetingId) {
  final words = _significantWords(question);
  if (words.isEmpty) return null;
  SouffleurExchange? best;
  var bestScore = 1; // il faut au moins 2 mots significatifs en commun
  for (final meeting in allMeetings) {
    if (meeting.id == currentMeetingId) continue;
    for (final x in meeting.exchanges) {
      final score = words.intersection(_significantWords(x.question)).length;
      if (score > bestScore) {
        bestScore = score;
        best = x;
      }
    }
  }
  return best;
}

// Les fichiers de la base sur le Drive écrivent parfois leurs titres en
// Markdown échappé (« \#\# Titre » au lieu de « ## Titre »). On reconnaît
// les deux formes, mais seulement au niveau 2 (pas les sous-titres « ### »
// ou « \#\#\# »), pour découper la base par grand sujet.
final _sectionSplitRe = RegExp(r'\n(?=## |\\#\\# )');

String _cleanSectionTitle(String titleLine) =>
    titleLine.replaceFirst(RegExp(r'^(?:\\#|#)+\s*'), '').trim();

// Ne garde que les passages de la base liés à la question si elle est très
// grosse ; sinon on envoie tout (Gemini lit de longs textes sans problème).
// Si un sujet de réunion a été choisi au départ, les sections qui s'y
// rapportent sont favorisées, sans exclure le reste de la base.
String relevantKnowledge(String kb, String question,
    {int maxChars = 120000, String? topic}) {
  if (kb.length <= maxChars) return kb;
  final sections = kb.split(_sectionSplitRe);
  final words = question
      .toLowerCase()
      .split(RegExp(r'[^a-zà-ÿ0-9]+'))
      .where((w) => w.length > 3)
      .toSet();
  final topicWords = (topic ?? '')
      .toLowerCase()
      .split(RegExp(r'[^a-zà-ÿ0-9]+'))
      .where((w) => w.length > 3)
      .toSet();
  int score(String sec) {
    final l = sec.toLowerCase();
    var s = words.where(l.contains).length;
    if (topicWords.isNotEmpty) s += 3 * topicWords.where(l.contains).length;
    return s;
  }

  sections.sort((a, b) => score(b).compareTo(score(a)));
  final out = StringBuffer();
  for (final sec in sections) {
    final remaining = maxChars - out.length;
    if (remaining <= 0) break;
    if (sec.length <= remaining) {
      out.writeln(sec);
    } else {
      // Dernière section retenue trop longue : on la tronque plutôt que de
      // l'écarter entièrement (sinon la base envoyée à Gemini peut finir
      // vide si aucune coupure de section n'a été trouvée).
      out.write(sec.substring(0, remaining));
      break;
    }
  }
  return out.toString();
}

// Titres (lignes « ## ») des sections de la base qui ont le plus de mots en
// commun avec la question : affichés comme sources sous la réponse du
// souffleur, pour pouvoir assumer d'où vient l'information à l'oral.
List<String> relevantSectionTitles(String kb, String question, {int max = 3}) {
  final words = question
      .toLowerCase()
      .split(RegExp(r'[^a-zà-ÿ0-9]+'))
      .where((w) => w.length > 3)
      .toSet();
  if (words.isEmpty) return [];
  final sections = kb.split(_sectionSplitRe);
  final scored = <MapEntry<String, int>>[];
  for (final sec in sections) {
    final l = sec.toLowerCase();
    final score = words.where(l.contains).length;
    if (score <= 0) continue;
    final titleLine = sec.trimLeft().split('\n').first;
    final title = _cleanSectionTitle(titleLine);
    if (title.isEmpty) continue;
    scored.add(MapEntry(title, score));
  }
  scored.sort((a, b) => b.value.compareTo(a.value));
  final out = <String>[];
  for (final e in scored) {
    if (out.contains(e.key)) continue;
    out.add(e.key);
    if (out.length >= max) break;
  }
  return out;
}

// Texte complet d'une section de la base à partir de son titre, pour le
// bouton « voir la source complète » du souffleur.
String? sectionFullText(String kb, String title) {
  final sections = kb.split(_sectionSplitRe);
  for (final sec in sections) {
    final titleLine = sec.trimLeft().split('\n').first;
    final t = _cleanSectionTitle(titleLine);
    if (t == title) return sec.trim();
  }
  return null;
}

// Liste de repli si la base n'est pas encore synchronisée depuis le Drive
// (les 12 sujets suivis au 28/11/2026, hors app Souffleur elle-même ;
// se corrige tout seul dès que le fichier maître en ajoute ou en retire).
const _fallbackDaijourTopics = [
  'Audit d\'architecture du train',
  'Fabric (programme, calendrier, onboarding)',
  'Power BI Cloud ↔ Bleu (blocage DMZ / gateway)',
  'DB on Blue (Black Panther, GPS/CSU Workforce)',
  'TTM / Enterprise Agreement Lifecycle',
  'BIDA / Sales Analytics (PSTGR-662)',
  'Train review et vision d\'architecture 2027',
  'Usages BI et catalogue Data & AI',
  'IA appliquée à la BI et cohérence des chatbots',
  'Automatisation et IA du processus PO',
  'Internal Performance dashboard',
  'NewCo / Mosaïque',
];

// Extrait la liste des sujets suivis depuis la base de connaissances
// (section « Sujets suivis », régénérée chaque vendredi dans
// base-souffleur.md) : proposée au choix en début de réunion. Se rabat sur
// la liste ci-dessus si la base n'a pas encore cette section.
List<String> extractDaijourTopics(String kb) {
  final idx = kb.toLowerCase().indexOf('sujets suivis');
  if (idx < 0) return _fallbackDaijourTopics;
  final itemRe = RegExp(r'^\d+\.\s*(.+?)\s*$');
  final out = <String>[];
  for (final raw in kb.substring(idx).split('\n').skip(1)) {
    final line = raw.trim();
    final m = itemRe.firstMatch(line);
    if (m != null) {
      out.add(m.group(1)!.trim());
    } else if (line.isEmpty) {
      continue;
    } else if (out.isNotEmpty) {
      break; // fin de la liste numérotée, section suivante atteinte
    }
  }
  return out.length >= 3 ? out : _fallbackDaijourTopics;
}

// Deux formulations prêtes à dire à l'oral : une courte (une phrase, pour
// répondre vite) et une plus détaillée (2 à 3 phrases, avec plus de contexte).
Future<(String, String, List<String>)> suggestAnswer({
  required String kb,
  required String question,
  required String context,
  String? topic,
}) async {
  final topicLine = (topic != null && topic.trim().isNotEmpty)
      ? 'Sujet principal annoncé en début de réunion : « $topic ». '
          'Priorité à ce sujet dans la base de connaissances ci-dessous, '
          'sans exclure le reste si la question part ailleurs.\n\n'
      : '';
  final prompt =
      'Tu es le souffleur de Mohamed Ayadi, data architect sur le '
      'train DAIJOUR chez Orange Business, pendant une réunion en direct.\n'
      'On vient de lui poser cette question :\n« $question »\n\n'
      'Fin de la conversation (pour le contexte) :\n$context\n\n'
      '$topicLine'
      'Sa base de connaissances :\n${relevantKnowledge(kb, question, topic: topic)}\n\n'
      'Consignes :\n'
      '- Réponds dans la langue de la question (anglais ou français).\n'
      '- Donne deux versions, prêtes à être dites à l\'oral, à la première personne.\n'
      '- Appuie-toi sur la base de connaissances : faits, chiffres, dates, noms.\n'
      '- Si l\'information n\'y est pas, dis-le et propose une réponse prudente '
      '(par exemple : je vérifie et je reviens vers vous).\n'
      '- Pas de markdown, pas d\'introduction.\n\n'
      'Réponds exactement avec ces deux titres :\n'
      'COURTE : une seule phrase, l\'essentiel.\n'
      'DÉTAILLÉE : 2 à 3 phrases, avec un peu plus de contexte ou de nuance.';
  final raw = await gemini(prompt);
  final sources = relevantSectionTitles(kb, question);
  final upper = raw.toUpperCase();
  final idxShort = upper.indexOf('COURTE');
  final idxLong = upper.indexOf('DÉTAILLÉE');
  if (idxShort < 0 || idxLong < 0) {
    // Le modèle n'a pas suivi le format : on garde tout comme réponse courte.
    return (raw.trim(), raw.trim(), sources);
  }
  String clean(String s) =>
      s.replaceFirst(RegExp(r'^[^:]*:\s*'), '').trim();
  final short = idxLong > idxShort
      ? raw.substring(idxShort, idxLong).trim()
      : raw.substring(idxShort).trim();
  final long = idxLong > idxShort
      ? raw.substring(idxLong).trim()
      : raw.substring(idxShort, idxLong).trim();
  return (clean(short), clean(long), sources);
}

// ---------- Écran principal ----------

class MeetingScreen extends StatefulWidget {
  const MeetingScreen({super.key});

  @override
  State<MeetingScreen> createState() => _MeetingScreenState();
}

class _MeetingScreenState extends State<MeetingScreen>
    with WidgetsBindingObserver {
  final _recorder = AudioRecorder();
  final _scroll = ScrollController();
  Meeting _meeting = Meeting(DateTime.now().toIso8601String(), [], {});
  IOWebSocketChannel? _channel;
  StreamSubscription<List<int>>? _audioSub;
  final _translator = Translator();
  final _dirty = <Entry>{};
  Timer? _trTimer;
  String _interim = '';
  int? _interimSpeaker;
  bool _active = false;
  bool _showTr = true;
  bool _summarizing = false;
  String? _status;

  // Indicateur en direct (durée + nombre de mots) au-dessus de la
  // transcription pendant une réunion active.
  DateTime? _recStartedAt;
  Timer? _tickTimer;
  String get _elapsedLabel {
    final start = _recStartedAt;
    if (start == null) return '00:00';
    final d = DateTime.now().difference(start);
    String two(int n) => n.toString().padLeft(2, '0');
    final h = d.inHours;
    final m = d.inMinutes.remainder(60);
    final s = d.inSeconds.remainder(60);
    return h > 0 ? '${two(h)}:${two(m)}:${two(s)}' : '${two(m)}:${two(s)}';
  }

  // Souffleur
  String _kb = '';
  bool _kbCustom = false;
  bool _sheetShown = false; // la feuille Souffleur est-elle ouverte ?
  final ValueNotifier<int> _sVersion = ValueNotifier(0);
  String? _sQuestion;
  String? _sAnswerShort;
  String? _sAnswerLong;
  bool _sLoading = false;
  SouffleurExchange? _sSimilarPast; // question similaire déjà posée avant
  List<String> _sSources = []; // titres des sections de la base utilisées
  bool _sUncertain = false; // l'IA n'est pas sûre d'avoir capté une question
  bool _sMinimized = false; // plein écran réduit en pastille, réponse gardée
  DateTime _lastAuto = DateTime.fromMillisecondsSinceEpoch(0);
  bool _calibrating = false; // on attend ta phrase pour reconnaître ta voix
  bool _calibrationPending = false; // une boîte de confirmation est à l'écran
  final Set<int> _rejectedSpeakers = {}; // voix déjà écartées ("c'est pas moi")
  // Empreinte très simple de ton débit de parole (mots/seconde), mise à jour
  // en continu tant qu'on sait qui est "Moi". Sert, après une reconnexion
  // (qui change la numérotation des locuteurs), à retrouver automatiquement
  // ta voix sans redemander confirmation — approximatif mais sans coût.
  double? _meWordsPerSec;
  // Hauteur de voix entraînée (Hz), chargée au démarrage de l'écoute ; null
  // si l'utilisateur n'a jamais fait "Entraîner ma voix".
  double? _enrolledPitchHz;
  // Copie pour affichage dans le menu (chargée dès l'ouverture de l'écran,
  // pas seulement au démarrage d'une écoute).
  double? _trainedPitchHz;
  // Affiche l'app par-dessus l'écran verrouillé pendant l'enregistrement
  // (réglage utilisateur, off par défaut — voir Store.lockScreenUiEnabled).
  bool _lockScreenUi = false;
  // Bouton "Je parle" : fenêtre de quelques secondes pendant laquelle tout
  // ce qui est capté est explicitement rattaché à "Moi", quoi que dise la
  // diarisation. Utile quand elle se trompe en cours de réunion.
  DateTime? _pushToTalkUntil;
  String _lastAutoText = '';

  // Questions soufflées en attente d'être traitées à l'oral + reformulation
  // vocale (bouton « reformuler » : on réécoute quelques secondes).
  final List<PendingQuestion> _pending = [];
  bool _awaitingReformulation = false;
  String _reformBuffer = '';
  Timer? _reformTimer;
  Timer? _pendingReminderTimer;

  // Pause de transcription : rien n'est transcrit ni noté dans les bulles
  // tant que c'est actif (utile pour un passage qu'on ne veut pas voir écrit
  // noir sur blanc) — mais l'enregistrement audio complet, lui, continue
  // toujours en arrière-plan, comme filet de sécurité.
  bool _paused = false;
  DateTime? _pauseStarted;
  bool _pauseReminded = false;

  // Enregistrement audio complet de la réunion (local uniquement).
  IOSink? _recordingSink;
  int _recordingBytes = 0;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    _loadKb().then((_) => _syncDrive(silent: true));
    _loadKeywords();
    _loadTriggerKeywords();
    _applyRecurringDefaults();
    Store.voicePitchHz().then((v) {
      if (mounted) setState(() => _trainedPitchHz = v);
    });
    Store.lockScreenUiEnabled().then((v) {
      if (mounted) setState(() => _lockScreenUi = v);
    });
    _pendingReminderTimer = Timer.periodic(const Duration(minutes: 1), (_) {
      _checkPendingReminders();
      _checkPauseReminder();
    });
    // Au lancement de l'app, la réunion est encore vide (nouvelle session) :
    // on enchaîne tout de suite le parcours de A à Z (type → sujet →
    // check-list de préparation → démarrage), avant le premier mot.
    if (_meeting.entries.isEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _runNewMeetingWizard());
    }
  }

  // Si une réunion a déjà eu lieu le même jour de la semaine à une heure
  // proche (ex. "réunion archi du jeudi"), reprend son titre et les noms
  // des intervenants habituels. Approximation sans empreinte vocale réelle,
  // mais qui couvre le cas courant des réunions récurrentes.
  Meeting? _findRecurringMatch(List<Meeting> all, DateTime now) {
    Meeting? best;
    DateTime? bestDate;
    for (final cand in all) {
      if (cand.customTitle == null || cand.customTitle!.trim().isEmpty) {
        continue;
      }
      DateTime d;
      try {
        d = DateTime.parse(cand.id);
      } catch (_) {
        continue;
      }
      if (d.weekday != now.weekday) continue;
      final diffMinutes =
          (d.hour * 60 + d.minute) - (now.hour * 60 + now.minute);
      if (diffMinutes.abs() > 90) continue;
      if (bestDate == null || d.isAfter(bestDate)) {
        best = cand;
        bestDate = d;
      }
    }
    return best;
  }

  Future<void> _applyRecurringDefaults() async {
    if (_meeting.entries.isNotEmpty) return; // réunion déjà en cours
    final all = await Store.load();
    final match = _findRecurringMatch(all, DateTime.now());
    if (match == null || !mounted) return;
    setState(() {
      _meeting.customTitle = match.customTitle;
      _meeting.names.addAll(match.names);
    });
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content:
          Text('Réunion récurrente : titre et noms repris de « ${match.customTitle} ».'),
      action: SnackBarAction(
        label: 'Annuler',
        onPressed: () => setState(() {
          _meeting.customTitle = null;
          _meeting.names.clear();
        }),
      ),
    ));
  }

  String _kbSource = 'base livrée avec l\'app';
  bool _syncing = false;
  bool _synced = false; // lampe verte/rouge en haut à gauche

  // À chaque retour dans l'app : on récupère les nouveautés du Drive.
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && !_active) {
      _syncDrive(silent: true);
    }
  }

  // Priorité : base importée à la main > base du Drive > base livrée.
  Future<void> _loadKb() async {
    final custom = await Store.customKb();
    final drive = await Store.driveKb();
    final kb = await loadKbWithGlossary(custom: custom, drive: drive);
    if (mounted) {
      setState(() {
        _kb = kb;
        _kbCustom = custom != null;
        _kbSource = custom != null
            ? 'base importée'
            : drive != null
                ? 'Google Drive'
                : 'base livrée avec l\'app';
      });
    }
  }

  Future<String> _driveUrl() => driveUrl();

  Future<void> _syncDrive({bool silent = false}) async {
    if (_syncing) return;
    final url = await _driveUrl();
    if (url.isEmpty) {
      if (!silent) await _askDriveUrl();
      return;
    }
    setState(() => _syncing = true);
    try {
      final fallback = await rootBundle.loadString('assets/kb.md');
      final r = await fetchDriveKb(url, fallback);
      await Store.setDriveKb(r.text);
      if (_kbCustom) await Store.setCustomKb(null); // le Drive devient la source
      await _loadKb();
      // Dictionnaire personnel : on récupère les mots ajoutés depuis un
      // autre appareil ou une réinstallation, sans rien écraser localement.
      if (r.dictText != null && r.dictText!.trim().isNotEmpty) {
        await Store.mergeCustomDict(r.dictText!.split(','));
      }
      if (r.glossaryText != null && r.glossaryText!.trim().isNotEmpty) {
        await Store.mergeGlossary(glossaryFromText(r.glossaryText!));
        await _loadKb(); // pour que le glossaire fusionné soit pris en compte
      }
      if (mounted) setState(() => _synced = true);
      if (mounted && !silent) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
            content: Text('Drive synchronisé : '
                '${r.baseFiles > 0 ? 'base du soir' : 'base pas encore créée'}, '
                '${r.freshFiles} nouveauté(s).')));
      }
    } catch (e) {
      if (mounted) setState(() => _synced = false);
      if (mounted && !silent) {
        setState(() => _status = 'Synchronisation Drive impossible : $e');
      }
    } finally {
      if (mounted) setState(() => _syncing = false);
    }
  }

  Future<void> _askDriveUrl() async {
    final url = await _askAnyKey(
        Store.driveUrlKey,
        'Lien Google Drive',
        'Colle ici le lien de déploiement de ton script Google '
            '(il se termine par /exec).');
    if (url != null && url.isNotEmpty) _syncDrive();
  }

  String _recentContext() {
    final last = _meeting.entries.length > 12
        ? _meeting.entries.sublist(_meeting.entries.length - 12)
        : _meeting.entries;
    return last
        .map((e) => '${_meeting.nameOf(e.speaker)} : ${e.text}')
        .join('\n');
  }

  // Est-ce que cette personne, c'est moi ? (renommée « Moi » ou « Mohamed »)
  bool _isMe(int speaker) {
    final n = (_meeting.names[speaker] ?? '').toLowerCase();
    return n == 'moi' || n == 'me' || n.startsWith('moham');
  }

  // Le speaker-ID déjà reconnu comme "Moi" dans cette réunion, s'il y en a un.
  int? _meSpeakerId() {
    for (final entry in _meeting.names.entries) {
      if (_isMe(entry.key)) return entry.key;
    }
    return null;
  }

  // Locuteur majoritaire (en nombre de mots) d'un paquet Deepgram.
  int? _dominantSpeaker(List<Map> words) {
    if (words.isEmpty) return null;
    final counts = <int, int>{};
    for (final w in words) {
      final sp = (w['speaker'] as int?) ?? 0;
      counts[sp] = (counts[sp] ?? 0) + 1;
    }
    return counts.entries.reduce((a, b) => a.value >= b.value ? a : b).key;
  }

  // Débit (mots/seconde) d'un paquet de mots Deepgram, à partir de leurs
  // horodatages ; null si l'info manque ou le paquet est trop court pour
  // être fiable.
  double? _chunkPace(List<Map> words) {
    if (words.length < 3) return null;
    final start = (words.first['start'] as num?)?.toDouble();
    final end = (words.last['end'] as num?)?.toDouble();
    if (start == null || end == null) return null;
    final dur = end - start;
    if (dur < 0.5) return null;
    return words.length / dur;
  }

  // Lance le dialogue d'entraînement de voix (3 courtes prises) et
  // enregistre le résultat pour toutes les prochaines réunions.
  Future<void> _trainVoice() async {
    if (_active) return;
    if (!await _recorder.hasPermission()) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Autorise le micro dans les réglages du téléphone.'),
        ));
      }
      return;
    }
    if (!mounted) return;
    final pitch = await showDialog<double?>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => _VoiceTrainingDialog(recorder: _recorder),
    );
    if (pitch == null) return;
    await Store.setVoicePitchHz(pitch);
    if (mounted) {
      setState(() => _trainedPitchHz = pitch);
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text(
          'Voix entraînée : je la reconnaîtrai plus facilement en réunion.',
        ),
      ));
    }
  }

  void _setMe(int speaker) {
    setState(() {
      _meeting.names.removeWhere(
        (k, v) => k != speaker && v.toLowerCase() == 'moi',
      );
      _meeting.names[speaker] = 'Moi';
    });
    Store.save(_meeting);
  }

  // Appui sur "Je parle" : les quelques prochaines secondes de transcription
  // sont rattachées à toi de force, quoi qu'en dise la diarisation —
  // pratique si elle confond ta voix avec celle d'un collègue en cours de
  // réunion.
  void _startPushToTalk() {
    HapticFeedback.mediumImpact();
    setState(() {
      _pushToTalkUntil = DateTime.now().add(const Duration(seconds: 6));
    });
  }

  Widget _buildPushToTalkButton() {
    final active = _pushToTalkUntil != null &&
        DateTime.now().isBefore(_pushToTalkUntil!);
    final remaining = active
        ? _pushToTalkUntil!.difference(DateTime.now()).inSeconds + 1
        : 0;
    return InkWell(
      onTap: _startPushToTalk,
      borderRadius: BorderRadius.circular(20),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(
          color: active ? Colors.indigo : Colors.indigo.shade50,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.record_voice_over,
                size: 15, color: active ? Colors.white : Colors.indigo),
            const SizedBox(width: 4),
            Text(
              active ? 'Je parle ($remaining s)' : 'Je parle',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: active ? Colors.white : Colors.indigo,
              ),
            ),
          ],
        ),
      ),
    );
  }

  // Demande confirmation avant de verrouiller la voix détectée comme étant
  // la tienne : si on se trompe ici, le souffleur ignore ensuite toutes tes
  // vraies questions (il croit que c'est toi qui les poses) et personne ne
  // voit jamais de suggestion. Si la réponse est non, on réessaie sur la
  // prochaine voix distincte.
  Future<void> _confirmCalibration(int speaker, {String? pitchHint}) async {
    if (!mounted) return;
    final ok = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        title: const Text('C\'est bien toi ?'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'La première voix captée va être retenue comme la tienne : le '
              'souffleur ignorera cette voix et répondra aux questions des '
              'autres. Est-ce bien toi qui viens de parler ?',
            ),
            if (pitchHint != null) ...[
              const SizedBox(height: 10),
              Text(
                pitchHint,
                style: TextStyle(
                  fontSize: 13,
                  fontStyle: FontStyle.italic,
                  color: Colors.grey.shade700,
                ),
              ),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Non, c\'est quelqu\'un d\'autre'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Oui, c\'est moi'),
          ),
        ],
      ),
    );
    if (!mounted) return;
    setState(() {
      _calibrationPending = false;
      if (ok == true) {
        _calibrating = false;
        _status = null;
      }
      // Si "Non", le message d'invite reste affiché : on attend encore
      // d'entendre la vraie voix de l'utilisateur.
    });
    if (ok == true) {
      _setMe(speaker);
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Voix reconnue : c\'est toi (« Moi »). '
            'Appui long sur une bulle pour corriger.',
          ),
        ),
      );
    } else {
      _rejectedSpeakers.add(speaker);
      // _calibrating reste true : on retentera sur la prochaine voix
      // distincte entendue.
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('D\'accord, j\'attends d\'entendre ta voix.'),
      ));
    }
  }

  Future<void> _bubbleMenu(Entry e) async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.person),
              title: const Text('C\'est moi'),
              subtitle: const Text(
                'Le souffleur ignorera les questions de cette voix',
              ),
              onTap: () => Navigator.pop(ctx, 'me'),
            ),
            ListTile(
              leading: const Icon(Icons.edit),
              title: const Text('Renommer'),
              onTap: () => Navigator.pop(ctx, 'rename'),
            ),
            ListTile(
              leading: const Icon(Icons.lightbulb_outline),
              title: const Text('Souffler sur cette phrase'),
              onTap: () => Navigator.pop(ctx, 'souffle'),
            ),
            ListTile(
              leading: const Icon(Icons.spellcheck),
              title: const Text('Corriger un mot'),
              subtitle: const Text(
                'Ajoute-le à ton dictionnaire personnel (sigles, noms propres)',
              ),
              onTap: () => Navigator.pop(ctx, 'correct'),
            ),
          ],
        ),
      ),
    );
    if (choice == 'me') _setMe(e.speaker);
    if (choice == 'rename') _rename(e.speaker);
    if (choice == 'souffle') {
      _souffle(
        e.text.length > 400 ? e.text.substring(e.text.length - 400) : e.text,
      );
    }
    if (choice == 'correct') _correctWord(e);
  }

  // Corrige un mot mal transcrit dans la bulle et l'ajoute au dictionnaire
  // personnel pour que Deepgram le reconnaisse mieux la prochaine fois.
  Future<void> _correctWord(Entry e) async {
    final wrongCtrl = TextEditingController();
    final rightCtrl = TextEditingController();
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Corriger un mot'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Utile pour les sigles DAIJOUR ou les noms propres mal entendus.',
            ),
            if (_meeting.recordingPath != null)
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: () => playMeetingSnippet(context, _meeting, e),
                  icon: const Icon(Icons.volume_up, size: 18),
                  label: const Text('Écouter ce passage'),
                ),
              ),
            const SizedBox(height: 12),
            TextField(
              controller: wrongCtrl,
              decoration: const InputDecoration(
                labelText: 'Mot mal transcrit',
                border: OutlineInputBorder(),
                hintText: 'Ex. : cat women',
              ),
            ),
            const SizedBox(height: 8),
            TextField(
              controller: rightCtrl,
              autofocus: true,
              decoration: const InputDecoration(
                labelText: 'Mot correct',
                border: OutlineInputBorder(),
                hintText: 'Ex. : Catwoman',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Enregistrer')),
        ],
      ),
    );
    if (ok != true) return;
    final wrong = wrongCtrl.text.trim();
    final right = rightCtrl.text.trim();
    if (right.isEmpty) return;
    if (wrong.isNotEmpty) {
      final pattern = RegExp(RegExp.escape(wrong), caseSensitive: false);
      if (pattern.hasMatch(e.text)) {
        // La bulle est maintenant vérifiée à la main : elle n'a plus besoin
        // d'être signalée comme incertaine.
        setState(() {
          e.text = e.text.replaceAll(pattern, right);
          e.lowConfidence = false;
        });
        Store.save(_meeting);
      }
    }
    final changed = await Store.addToCustomDict(right);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('« $right » ajouté à ton dictionnaire personnel.')));
    }
    if (changed) _uploadDictToDrive(); // en tâche de fond, pas bloquant
  }

  // Envoie le dictionnaire personnel sur le Drive pour qu'il suive sur tous
  // les appareils, même après une réinstallation.
  Future<void> _uploadDictToDrive() async {
    final url = await _driveUrl();
    if (url.isEmpty) return;
    try {
      final words = await Store.customDict();
      await uploadTextToDrive(url, _dictDriveFileName, words.join(','));
    } catch (_) {
      // Pas grave : le dictionnaire reste utile localement, on réessaiera
      // à la prochaine correction ou synchronisation.
    }
  }

  // Détection automatique : une question qui m'est adressée, dite par un autre.
  void _maybeAutoSouffle(Entry e) {
    if (_isMe(e.speaker) || _sLoading) return;
    final tail = e.text.length > 400
        ? e.text.substring(e.text.length - 400)
        : e.text;
    // Dans une réunion à plusieurs, la plupart des questions ne te sont
    // pas destinées : on ne déclenche que si elle semble t'être adressée
    // (ton prénom, ou un tour comme "toi", "tu penses").
    if (!looksLikeQuestion(tail) || !addressedToMe(tail)) return;
    if (tail == _lastAutoText) return;
    if (DateTime.now().difference(_lastAuto) < const Duration(seconds: 8))
      return;
    _lastAuto = DateTime.now();
    _lastAutoText = tail;
    _souffle(tail);
  }


  Future<void> _souffle(String question, {bool uncertain = false}) async {
    HapticFeedback.mediumImpact();
    setState(() {
      _sQuestion = question;
      _sAnswerShort = null;
      _sAnswerLong = null;
      _sLoading = true;
      _sSimilarPast = null;
      _sSources = [];
      _sUncertain = uncertain;
    });
    _sVersion.value++;
    _openSouffleurSheet();
    // Une question très proche a-t-elle déjà été posée dans une autre
    // réunion ? On le signale sans bloquer la génération d'une réponse.
    Store.load().then((all) {
      final match = findSimilarPastQuestion(question, all, _meeting.id);
      if (mounted && match != null) {
        setState(() => _sSimilarPast = match);
        _sVersion.value++;
      }
    });
    try {
      final (short, long, sources) = await suggestAnswer(
        kb: _meeting.daijour ? _kb : '',
        question: question,
        context: _recentContext(),
        topic: _meeting.daijour ? _meeting.topic : null,
      );
      if (mounted) {
        setState(() {
          _sAnswerShort = short;
          _sAnswerLong = long;
          _sSources = sources;
        });
        _sVersion.value++;
        HapticFeedback.vibrate();
        Future.delayed(const Duration(milliseconds: 250), HapticFeedback.vibrate);
        _meeting.exchanges.add(SouffleurExchange(question, short, _meeting.dateLabel));
        Store.save(_meeting);
        _pending.insert(0, PendingQuestion(question, short, long));
      }
    } catch (e) {
      if (mounted) {
        setState(() => _sAnswerShort = 'Pas de réponse : $e');
        _sVersion.value++;
      }
    } finally {
      if (mounted) {
        setState(() => _sLoading = false);
        _sVersion.value++;
      }
    }
  }

  // Ouvre le Souffleur dans une feuille qui remonte depuis le bas (par-dessus
  // l'écran de réunion), au lieu d'une carte fixe qui prenait de la place
  // dans la transcription. Le contenu se met à jour en direct via
  // _sVersion pendant que la réponse arrive, sans fermer/rouvrir la feuille.
  void _closeSouffleur() {
    setState(() {
      _sQuestion = null;
      _sAnswerShort = null;
      _sAnswerLong = null;
      _sSimilarPast = null;
      _sSources = [];
      _sUncertain = false;
    });
    _sVersion.value++;
  }

  // Plein écran (police moyenne, réponse courte + longue affichées
  // ensemble) : ne se ferme jamais tout seul. Deux sorties possibles :
  // le bouton 👍 (ferme définitivement, _closeSouffleur) ou le bouton
  // réduire (garde la réponse, affichée en pastille via _sMinimized).
  // Empêche un double-tap rapide sur 👍 (ou 👍 + réduire quasi simultanés)
  // de déclencher deux Navigator.pop() : le second retirerait alors l'écran
  // de la réunion lui-même, pas seulement l'écran du souffleur.
  bool _poppingSouffleur = false;

  Future<void> _openSouffleurSheet() async {
    if (_sheetShown) return;
    _sheetShown = true;
    _poppingSouffleur = false;
    if (_sMinimized) setState(() => _sMinimized = false);
    await Navigator.of(context).push(
      MaterialPageRoute(
        fullscreenDialog: true,
        builder: (ctx) => AnimatedBuilder(
          animation: _sVersion,
          builder: (ctx, _) {
            if (_sQuestion == null) {
              // Fermé entre-temps (fermé définitivement ailleurs) : on se
              // referme nous-mêmes au prochain frame.
              WidgetsBinding.instance.addPostFrameCallback((_) {
                if (!_poppingSouffleur && Navigator.of(ctx).canPop()) {
                  _poppingSouffleur = true;
                  Navigator.of(ctx).pop();
                }
              });
              return const SizedBox.shrink();
            }
            return SouffleurFullScreen(
              question: _sQuestion!,
              answerShort: _sAnswerShort,
              answerLong: _sAnswerLong,
              loading: _sLoading,
              similarPast: _sSimilarPast,
              sources: _sSources,
              uncertain: _sUncertain,
              onViewSource: (title) {
                final text = sectionFullText(_kb, title);
                showDialog(
                  context: ctx,
                  builder: (dctx) => AlertDialog(
                    title: Text(title),
                    content: SingleChildScrollView(
                      child: Text(text ?? 'Source introuvable.'),
                    ),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.pop(dctx),
                        child: const Text('Fermer'),
                      ),
                    ],
                  ),
                );
              },
              onRetry: _sLoading ? null : () => _souffle(_sQuestion!),
              onCopy: () {
                final text = _sAnswerLong ?? _sAnswerShort ?? '';
                if (text.isEmpty) return;
                Clipboard.setData(ClipboardData(text: text));
                ScaffoldMessenger.of(ctx)
                    .showSnackBar(const SnackBar(content: Text('Réponse copiée')));
              },
              onReformulate: (_sLoading || _awaitingReformulation)
                  ? null
                  : () {
                      Navigator.pop(ctx);
                      _startReformulation();
                    },
              onDismiss: () {
                if (_poppingSouffleur) return;
                _poppingSouffleur = true;
                Navigator.of(ctx).pop();
              },
              onMinimize: () {
                if (_poppingSouffleur) return;
                _poppingSouffleur = true;
                setState(() => _sMinimized = true);
                Navigator.of(ctx).pop();
              },
            );
          },
        ),
      ),
    );
    _sheetShown = false;
    // On ne vide l'état que si ce n'est pas une simple réduction : la
    // pastille (_buildMinimizedPill) a besoin de garder la réponse.
    if (!_sMinimized) _closeSouffleur();
  }

  Future<void> _importKb() async {
    final files = await FilePicker.pickFiles(
      dialogTitle: 'Choisis ta base de connaissances (.md ou .txt)',
      type: FileType.any,
    );
    if (files.isEmpty) return;
    final parts = <String>[];
    for (final f in files) {
      parts.add(utf8.decode(await f.readAsBytes(), allowMalformed: true));
    }
    final kb = parts.join('\n\n');
    await Store.setCustomKb(kb);
    await _loadKb();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'Base importée : ${files.length} fichier(s), '
            '${(kb.length / 1000).round()} k caractères.',
          ),
        ),
      );
    }
  }

  Future<void> _resetKb() async {
    await Store.setCustomKb(null);
    await _loadKb();
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Base importée retirée.')),
      );
    }
  }

  // Traduit les bulles qui ont changé, 0,7 s après le dernier mot.
  void _scheduleTranslation(Entry e) {
    _dirty.add(e);
    _trTimer?.cancel();
    _trTimer = Timer(const Duration(milliseconds: 700), () async {
      final batch = _dirty.toList();
      _dirty.clear();
      for (final x in batch) {
        try {
          final t = await _translator.translate(x.text, x.lang);
          if (!mounted) return;
          setState(() {
            x.tr = t;
            if (_status?.startsWith('Traduction') ?? false) _status = null;
          });
        } catch (e) {
          if (mounted) {
            setState(
              () => _status =
                  'Traduction indisponible : vérifie ta connexion Internet.',
            );
          }
        }
      }
      Store.save(_meeting);
    });
  }

  String _now() {
    final t = DateTime.now();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${two(t.hour)}:${two(t.minute)}:${two(t.second)}';
  }

  void _scrollDown() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
    });
  }

  // ----- Connexion Deepgram -----

  Future<void> _start() async {
    var key = await Store.key();
    if (key.isEmpty) {
      key = await _askKey() ?? '';
      if (key.isEmpty) return;
    }
    if (!await _recorder.hasPermission()) {
      setState(
        () => _status = 'Autorise le micro dans les réglages du téléphone.',
      );
      return;
    }
    setState(() {
      _active = true;
      // Calibration : seulement si on ne sait pas encore qui tu es.
      _calibrating = !_meeting.names.values.any(
        (v) => v.toLowerCase() == 'moi',
      );
      // Pour que la toute première voix captée soit bien la tienne (et pas
      // celle d'un collègue qui parlait déjà), on t'invite à dire quelque
      // chose dès l'ouverture du micro, avant que la discussion reprenne.
      _status = _calibrating
          ? 'Dis quelques mots maintenant pour que je reconnaisse ta voix…'
          : null;
      _calibrationPending = false;
      _rejectedSpeakers.clear();
      _meWordsPerSec = null;
      _pushToTalkUntil = null;
      _rollingPcm.clear();
    });
    _enrolledPitchHz = await Store.voicePitchHz();
    await _startBackgroundRecordingService();
    if (_lockScreenUi) await _setShowOnLockScreen(true);
    WakelockPlus.enable(); // l'écran reste allumé pendant l'écoute
    _recStartedAt = DateTime.now();
    _tickTimer?.cancel();
    var tickCount = 0;
    _tickTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
      // Toutes les ~5 s, on remet à jour l'en-tête WAV avec la taille
      // réelle déjà écrite : si l'app est tuée de façon inattendue (le
      // système, une batterie à plat...), le fichier reste lisible jusqu'à
      // quelques secondes près, au lieu d'un en-tête à 0 octet qui rend
      // tout l'audio illisible.
      if (++tickCount % 5 == 0) _patchRecordingHeader();
    });
    await _connect(key);
    await _startRecordingFile();
    final audio = await _recorder.startStream(
      const RecordConfig(
        encoder: AudioEncoder.pcm16bits,
        sampleRate: _sampleRate,
        numChannels: 1,
        // Aucun filtre : on veut tout entendre, y compris le son qui sort du
        // téléphone (vidéo, appel sur haut-parleur) et les voix éloignées.
        echoCancel: false,
        noiseSuppress: false,
        autoGain: false,
        // Ne pas prendre le « focus audio » : sinon Android met YouTube (ou
        // toute autre app qui joue du son) en pause dès que l'écoute démarre.
        audioInterruption: AudioInterruptionMode.none,
        androidConfig: AndroidRecordConfig(
          audioSource: AndroidAudioSource.mic,
          audioManagerMode: AudioManagerMode.modeNormal,
          manageBluetooth: false,
          muteAudio: false,
        ),
      ),
    );
    _audioSub = audio.listen(_sendOrBuffer);
  }

  // Mémoire tampon hors-ligne : si Deepgram est injoignable (reconnexion en
  // cours, coupure réseau), on garde l'audio au lieu de le perdre, et on
  // l'envoie dès que la connexion revient. Bornée à ~2 min pour la mémoire.
  final List<List<int>> _audioBuffer = [];
  int _bufferedBytes = 0;
  static const _maxBufferedBytes = 4 * 1024 * 1024; // ~2 min à 16 kHz mono
  bool _channelReady = false;

  void _sendOrBuffer(List<int> chunk) {
    // L'enregistrement audio complet continue TOUJOURS, même en pause de
    // transcription : c'est la sauvegarde de secours si la transcription
    // s'est trompée. Seule la transcription (Deepgram) s'arrête pendant
    // une pause.
    _writeToRecording(chunk);
    if (_paused) return;
    _pushRollingPcm(chunk);
    if (_channelReady && _channel != null) {
      _channel!.sink.add(chunk);
      return;
    }
    _audioBuffer.add(chunk);
    _bufferedBytes += chunk.length;
    while (_bufferedBytes > _maxBufferedBytes && _audioBuffer.isNotEmpty) {
      _bufferedBytes -= _audioBuffer.removeAt(0).length;
    }
  }

  // Fenêtre glissante des ~3 dernières secondes d'audio brut capté, pour
  // estimer la hauteur de voix (pitch) de qui vient de parler au moment où
  // on décide si c'est "Moi" ou non (voir estimateVoicePitchHz).
  final List<int> _rollingPcm = [];
  static const _rollingPcmMaxBytes = 3 * _bytesPerSec;

  void _pushRollingPcm(List<int> chunk) {
    _rollingPcm.addAll(chunk);
    final excess = _rollingPcm.length - _rollingPcmMaxBytes;
    if (excess > 0) _rollingPcm.removeRange(0, excess);
  }

  void _flushAudioBuffer() {
    if (_audioBuffer.isEmpty || _channel == null) return;
    for (final chunk in _audioBuffer) {
      _channel!.sink.add(chunk);
    }
    _audioBuffer.clear();
    _bufferedBytes = 0;
  }

  Future<void> _connect(String key) async {
    // Dictionnaire personnel (sigles, noms propres corrigés manuellement) :
    // on le passe à Deepgram pour qu'il les reconnaisse mieux la prochaine fois.
    final dict = await Store.customDict();
    final keyterms = dict
        .map((w) => '&keyterm=${Uri.encodeQueryComponent(w)}')
        .join();
    final uri = Uri.parse(
      'wss://api.deepgram.com/v1/listen'
      '?model=nova-3&language=multi&diarize=true'
      '&encoding=linear16&sample_rate=$_sampleRate&channels=1'
      '&punctuate=true&smart_format=true&interim_results=true'
      '&endpointing=300$keyterms',
    );
    final channel = IOWebSocketChannel.connect(
      uri,
      headers: {'Authorization': 'Token $key'},
      pingInterval: const Duration(seconds: 10),
    );
    _channel = channel;
    _channelReady = false;
    try {
      await channel.ready;
    } catch (e) {
      setState(
        () => _status = 'Connexion impossible : vérifie ta clé et Internet.',
      );
      await _stop();
      return;
    }
    _channelReady = true;
    _flushAudioBuffer();
    channel.stream.listen(
      _onMessage,
      onError: (_) => _reconnect(key),
      onDone: () => _reconnect(key),
      cancelOnError: true,
    );
  }

  // Si le réseau coupe, on se reconnecte sans arrêter la réunion. L'audio
  // capté pendant la coupure reste dans la mémoire tampon (_audioBuffer).
  Future<void> _reconnect(String key) async {
    _channelReady = false;
    if (!_active) return;
    setState(() => _status = 'Reconnexion…');
    await Future.delayed(const Duration(seconds: 1));
    if (!_active) return;
    await _connect(key);
    if (!_active) return;
    // Une reconnexion ouvre une toute nouvelle session Deepgram, qui
    // recommence sa numérotation des locuteurs à zéro : le "locuteur n°0"
    // d'avant la coupure n'est plus forcément la même personne après.
    // L'ancienne correspondance (qui est "Moi", qui est qui) est donc
    // devenue fausse — on l'efface et on redemande qui parle.
    setState(() {
      _status = null;
      // On ne réinitialise que « Moi » (c'est la seule correspondance
      // essentielle au souffleur) : les noms donnés aux collègues sont
      // gardés tels quels pour éviter d'avoir à tout renommer à chaque
      // coupure réseau, même si un nom peut occasionnellement se retrouver
      // sur la mauvaise bulle après une reconnexion.
      _meeting.names.removeWhere((_, v) => v.toLowerCase() == 'moi');
      _calibrating = true;
      _calibrationPending = false;
      _rejectedSpeakers.clear();
    });
    Store.save(_meeting);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text(
          'Reconnecté : je dois réapprendre qui parle, dis quelque chose.',
        ),
        duration: Duration(seconds: 5),
      ));
    }
  }

  void _onMessage(dynamic msg) {
    final data = jsonDecode(msg as String) as Map<String, dynamic>;
    if (data['type'] != 'Results') return;
    final alt = (data['channel']['alternatives'] as List).first as Map;
    final words = (alt['words'] as List? ?? []).cast<Map>();
    final isFinal = data['is_final'] == true;

    if (!isFinal) {
      setState(() {
        _interim = (alt['transcript'] as String? ?? '').trim();
        _interimSpeaker = words.isEmpty ? null : words.first['speaker'] as int?;
      });
      _scrollDown();
      return;
    }

    // Bouton "Je parle" actif ? On rattache alors tout ce paquet à "Moi",
    // quoi qu'en dise la diarisation — soit en réutilisant ton speaker-ID
    // déjà connu, soit (si on ne te connaît pas encore) en verrouillant
    // directement le locuteur dominant de ce paquet comme étant toi, sans
    // passer par le dialogue de confirmation : l'appui sur le bouton est
    // déjà une confirmation explicite.
    final pushToTalk =
        _pushToTalkUntil != null && DateTime.now().isBefore(_pushToTalkUntil!);
    int? forcedSpeaker;
    if (pushToTalk && words.isNotEmpty) {
      final known = _meSpeakerId();
      if (known != null) {
        forcedSpeaker = known;
      } else {
        final counts = <int, int>{};
        for (final w in words) {
          final sp = (w['speaker'] as int?) ?? 0;
          counts[sp] = (counts[sp] ?? 0) + 1;
        }
        final dominant =
            counts.entries.reduce((a, b) => a.value >= b.value ? a : b).key;
        _setMe(dominant);
        _calibrating = false;
        _calibrationPending = false;
        forcedSpeaker = dominant;
      }
    }

    // Calibration : on suppose que la première voix entendue après le
    // démarrage, c'est toi — mais si quelqu'un d'autre parlait déjà quand
    // tu as lancé l'écoute (réunion en cours, quelqu'un qui te salue en
    // premier...), cette hypothèse est fausse et TOUTES tes propres
    // questions seraient alors ignorées par le souffleur (il croit que
    // c'est toi qui parles). On demande donc confirmation avant de verrouiller.
    if (forcedSpeaker == null &&
        _calibrating &&
        !_calibrationPending &&
        words.isNotEmpty) {
      final counts = <int, int>{};
      for (final w in words) {
        final sp = (w['speaker'] as int?) ?? 0;
        counts[sp] = (counts[sp] ?? 0) + 1;
      }
      final me = counts.entries
          .reduce((a, b) => a.value >= b.value ? a : b)
          .key;
      if (!_rejectedSpeakers.contains(me)) {
        // Priorité au timbre entraîné ("Entraîner ma voix", voir plus bas) :
        // plus fiable que le débit pour distinguer deux personnes qui
        // parlent à la même vitesse. À défaut d'entraînement, on retombe
        // sur le débit mémorisé (utile surtout après une reconnexion).
        final pitch = estimateVoicePitchHz(_rollingPcm);
        final enrolled = _enrolledPitchHz;
        final pitchMatches = enrolled != null &&
            pitch != null &&
            (pitch - enrolled).abs() / enrolled < 0.12;
        final pace = _chunkPace(words);
        final fp = _meWordsPerSec;
        final paceMatches =
            fp != null && pace != null && (pace - fp).abs() / fp < 0.35;
        if (pitchMatches || (enrolled == null && paceMatches)) {
          _setMe(me);
          setState(() {
            _calibrating = false;
            _calibrationPending = false;
          });
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(SnackBar(
              content: Text(
                pitchMatches
                    ? 'Voix reconnue automatiquement (timbre entraîné).'
                    : 'Voix reconnue automatiquement (même débit qu\'avant la coupure).',
              ),
              duration: const Duration(seconds: 3),
            ));
          }
        } else {
          _calibrationPending = true;
          _confirmCalibration(
            me,
            pitchHint: enrolled == null
                ? null
                : (pitch == null
                    ? null
                    : (pitchMatches
                        ? 'Le timbre ressemble à ta voix entraînée.'
                        : 'Le timbre est différent de ta voix entraînée — '
                            'vérifie bien avant de confirmer.')),
          );
        }
      }
    }

    // Résultat définitif : on découpe par intervenant et on ajoute.
    setState(() {
      _interim = '';
      _interimSpeaker = null;
      if (forcedSpeaker == null && _isMe(_dominantSpeaker(words) ?? -1)) {
        final pace = _chunkPace(words);
        if (pace != null) {
          _meWordsPerSec =
              _meWordsPerSec == null ? pace : (_meWordsPerSec! * 0.7 + pace * 0.3);
        }
      }
      for (final w in words) {
        final s = forcedSpeaker ?? (w['speaker'] as int?) ?? 0;
        final text = (w['punctuated_word'] ?? w['word']) as String;
        final lang = (w['language'] as String?) ?? '';
        final conf = (w['confidence'] as num?)?.toDouble() ?? 1.0;
        final last = _meeting.entries.isEmpty ? null : _meeting.entries.last;
        // Une longue intervention est découpée en plusieurs bulles, à la fin
        // d'une phrase, pour lire la traduction au fur et à mesure.
        final longDone = last != null &&
            last.text.length > 220 &&
            RegExp(r'[.!?…]$').hasMatch(last.text);
        if (last != null && last.speaker == s && !longDone) {
          last.text = '${last.text} $text';
          if (last.lang.isEmpty) last.lang = lang;
          if (conf < _lowConfidenceThreshold) last.lowConfidence = true;
        } else {
          final e = Entry(s, _now(), text, lang: lang);
          if (conf < _lowConfidenceThreshold) e.lowConfidence = true;
          _meeting.entries.add(e);
        }
        _scheduleTranslation(_meeting.entries.last);
      }
    });
    if (words.isNotEmpty) {
      Store.save(_meeting);
      _checkKeywords(words);
      _maybeAutoSouffle(_meeting.entries.last);
      _checkTriggerKeywords(_meeting.entries.last);
      _updateRecordingNotification(_meeting.entries.last.text);
    }
    if (_awaitingReformulation) {
      final finalText = (alt['transcript'] as String? ?? '').trim();
      if (finalText.isNotEmpty) {
        _reformBuffer = '$_reformBuffer $finalText'.trim();
      }
    }
    _scrollDown();
  }

  Future<void> _stop() async {
    final wasActive = _active;
    setState(() {
      _active = false;
      _calibrating = false;
      _paused = false;
      _pauseStarted = null;
    });
    WakelockPlus.disable();
    await _stopBackgroundRecordingService();
    await _setShowOnLockScreen(false);
    _tickTimer?.cancel();
    _tickTimer = null;
    _recStartedAt = null;
    await _audioSub?.cancel();
    _audioSub = null;
    await _recorder.stop();
    await _finishRecordingFile();
    if (wasActive) {
      try {
        _channel?.sink.add(jsonEncode({'type': 'CloseStream'}));
      } catch (_) {}
    }
    await Future.delayed(const Duration(milliseconds: 800)); // derniers mots
    await _channel?.sink.close();
    _channel = null;
    _channelReady = false;
    _audioBuffer.clear();
    _bufferedBytes = 0;
    setState(() {
      _interim = '';
      _interimSpeaker = null;
    });
    Store.save(_meeting);
    _uploadToDrive(silent: true);
  }

  // Bouton principal "Arrêter" pendant l'écoute : termine ET enchaîne tout
  // de suite le parcours de fin de réunion puis le résumé, pour ne pas
  // avoir à aller chercher l'icône résumé en plus.
  Future<void> _endMeeting() async {
    await _stop();
    if (!mounted || _meeting.entries.isEmpty) return;
    await _summarize();
  }

  // ----- Actions -----

  // Envoie le compte rendu de la réunion dans Daijour/Réunions.
  Future<void> _uploadToDrive({bool silent = false}) async {
    if (_meeting.entries.isEmpty) return;
    final url = await _driveUrl();
    if (url.isEmpty) return;
    try {
      await uploadMeeting(url, _meeting);
      if (mounted && !silent) {
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
            content: Text('Compte rendu envoyé dans le Drive (Daijour/Réunions).')));
      }
    } catch (e) {
      // Un échec d'envoi n'est plus jamais silencieux, même pour les appels
      // automatiques (fin de réunion, résumé) : sinon le Drive peut rester
      // avec une version tronquée sans que tu le saches jamais.
      if (mounted) {
        setState(() => _status = 'Envoi au Drive impossible : $e');
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(
          content: Text('Échec de l\'envoi du compte rendu au Drive : $e'),
          duration: const Duration(seconds: 8),
          action: SnackBarAction(
            label: 'Réessayer',
            onPressed: () => _uploadToDrive(),
          ),
        ));
      }
    }
  }

  // Mots-clés surveillés : le texte est simplement mis en gras/souligné,
  // sans vibration ni alerte.
  List<String> _keywords = [];

  Future<void> _loadKeywords() async {
    final raw = await Store.key(Store.keywordsKey);
    _keywords = raw
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .where((k) => k.isNotEmpty)
        .toList();
  }

  void _checkKeywords(List<Map> words) {
    if (_keywords.isEmpty) return;
    final said = words
        .map((w) => ((w['punctuated_word'] ?? w['word']) as String).toLowerCase())
        .join(' ');
    final hit = _keywords.where((k) => said.contains(k)).toList();
    if (hit.isEmpty) return;
    setState(() => _meeting.entries.last.flagged = true);
  }

  // Mots-clés déclencheurs : contrairement aux mots-clés de surveillance
  // ci-dessus (simple surlignage), ceux-ci ouvrent directement une
  // suggestion Souffleur — utile pour un nom de projet, un client, ou ton
  // prénom suivi d'un silence, même quand la phrase n'a pas la forme d'une
  // question. Exemples utiles : ton prénom, le nom d'un projet/client
  // récurrent ("Bleu", "Fabric"...), "budget", "deadline", "ton avis".
  List<String> _triggerKeywords = [];
  DateTime _lastTrigger = DateTime.fromMillisecondsSinceEpoch(0);

  Future<void> _loadTriggerKeywords() async {
    final raw = await Store.key(Store.triggerKeywordsKey);
    _triggerKeywords = raw
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .where((k) => k.isNotEmpty)
        .toList();
  }

  void _checkTriggerKeywords(Entry e) {
    if (_triggerKeywords.isEmpty || _isMe(e.speaker) || _sLoading) return;
    final x = ' ${e.text.toLowerCase()} ';
    final hit = _triggerKeywords.firstWhere(
      (k) => x.contains(' $k ') || x.contains(k),
      orElse: () => '',
    );
    if (hit.isEmpty) return;
    // Anti-rafale : un même mot répété plusieurs fois dans un flux continu
    // ne doit pas rouvrir le Souffleur à chaque mot.
    if (DateTime.now().difference(_lastTrigger) < const Duration(seconds: 15)) {
      return;
    }
    _lastTrigger = DateTime.now();
    final tail =
        e.text.length > 400 ? e.text.substring(e.text.length - 400) : e.text;
    _souffle(tail);
  }

  Future<void> _editKeywords() async {
    await _askAnyKey(
        Store.keywordsKey,
        'Mots-clés à surveiller',
        'Sépare-les par des virgules. Exemple : deadline, budget, Bleu, '
            'Fabric, Mohamed, ton équipe.');
    await _loadKeywords();
  }

  Future<void> _editTriggerKeywords() async {
    await _askAnyKey(
        Store.triggerKeywordsKey,
        'Mots-clés déclencheurs',
        'Dès que quelqu\'un d\'autre que toi dit un de ces mots, le Souffleur '
            's\'ouvre tout seul — même sans question. Sépare-les par des '
            'virgules.\n\nExemples utiles : ton prénom (Mohamed), le nom '
            'd\'un projet ou client récurrent (Bleu, Fabric, Sucden, '
            'Hutchinson, SNCF), budget, deadline, planning, risque, ton '
            'avis, ton équipe, disponibilité, validation.');
    await _loadTriggerKeywords();
  }

  Future<void> _renameMeeting(Meeting m, {VoidCallback? after}) async {
    final ctrl = TextEditingController(text: m.customTitle ?? '');
    final t = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Nom de la réunion'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          decoration: const InputDecoration(hintText: 'Ex. : Point DB on Blue avec Peter'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
              child: const Text('OK')),
        ],
      ),
    );
    if (t == null) return;
    setState(() => m.customTitle = t.isEmpty ? null : t);
    await Store.save(m);
    after?.call();
  }

  Future<void> _prepare() async {
    final ctrl = TextEditingController();
    final topic = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Préparer une réunion'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          maxLines: 3,
          decoration: const InputDecoration(
              hintText: 'Sujet, participants… Ex. : point Fabric avec Steve et Alexandre'),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
              child: const Text('Préparer')),
        ],
      ),
    );
    if (topic == null || topic.isEmpty || !mounted) return;
    await Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => TextScreen(
            title: 'Fiche de préparation',
            future: prepareMeeting(topic, _meeting.daijour ? _kb : ''))));
  }

  Future<String?> _askKey() => _askAnyKey(
    Store.deepgramKey,
    'Clé Deepgram',
    'Crée un compte gratuit sur deepgram.com, '
        'puis colle ta clé API ici. Elle reste sur ton téléphone.',
  );

  Future<String?> _askClaudeKey() => _askAnyKey(
    Store.geminiKey,
    'Clé Gemini (gratuite)',
    'Facultatif : tes deux clés sont déjà dans l\'app. Une clé ajoutée ici '
        'passe en premier.',
  );

  Future<String?> _askGroqKey() => _askAnyKey(
    Store.groqKey,
    'Clé Groq (gratuite)',
    'Facultatif : la clé livrée avec l\'app est déjà utilisée en premier '
        'pour chaque réponse. Crée ta propre clé gratuite sur '
        'console.groq.com/keys si tu veux la tienne, et pense à activer '
        '« Zero Data Retention » une fois dans console.groq.com/settings/'
        'data-controls (réglage du compte, pas modifiable depuis l\'app).',
  );

  Future<String?> _askAnyKey(String name, String title, String help) async {
    final ctrl = TextEditingController(text: await Store.key(name));
    if (!mounted) return null;
    final key = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(help),
            const SizedBox(height: 12),
            TextField(
              controller: ctrl,
              decoration: const InputDecoration(
                border: OutlineInputBorder(),
                hintText: 'Clé API',
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
            child: const Text('Enregistrer'),
          ),
        ],
      ),
    );
    if (key != null && key.isNotEmpty) await Store.setKey(key, name);
    return key;
  }

  Future<void> _summarize() async {
    if (_active) await _stop();
    if (!mounted || _meeting.entries.isEmpty) return;
    // Parcours de fin de réunion (renommer les intervenants, relire les
    // passages incertains) avant de générer le résumé — chaque étape est
    // passable, jamais bloquante.
    if (!_meeting.corrected) {
      await Navigator.of(context).push(MaterialPageRoute(
          builder: (_) => MeetingFinalizeScreen(meeting: _meeting)));
      if (!mounted) return;
    }
    setState(() => _summarizing = true);
    try {
      final (text, decisions, actions) = await summarizeMeeting(
          _meeting, _meeting.daijour ? _kb : '');
      _meeting.summary = text;
      _meeting.decisions = decisions;
      _meeting.actions = actions;
      await Store.save(_meeting);
      _uploadToDrive(silent: true);
      if (!mounted) return;
      await Navigator.of(context).push(MaterialPageRoute(
          builder: (_) => SummaryScreen(meeting: _meeting)));
      setState(() {});
    } catch (e) {
      if (mounted) setState(() => _status = 'Résumé impossible : $e');
    } finally {
      if (mounted) setState(() => _summarizing = false);
    }
  }

  Future<void> _rename(int speaker) async {
    final ctrl = TextEditingController(text: _meeting.names[speaker] ?? '');
    final name = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Nom de ${_meeting.nameOf(speaker)}'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          decoration: const InputDecoration(
            hintText: 'Ex. : Paul, Moi, Client',
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Annuler'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
            child: const Text('OK'),
          ),
        ],
      ),
    );
    if (name == null) return;
    setState(() {
      if (name.isEmpty) {
        _meeting.names.remove(speaker);
      } else {
        _meeting.names[speaker] = name;
      }
    });
    Store.save(_meeting);
    // Sans ça, un renommage fait après la fin de l'écoute n'était jamais
    // renvoyé au Drive (l'envoi automatique n'a lieu qu'à l'arrêt et au
    // résumé) : le fichier Drive gardait les noms génériques.
    _uploadToDrive(silent: true);
  }

  // Choix du sujet principal parmi ceux suivis par le projet Daijour (liste
  // extraite de la base, mise à jour chaque vendredi), pour que le
  // souffleur et le résumé privilégient ce sujet sans exclure le reste.
  Future<String?> _askTopic() async {
    final topics = extractDaijourTopics(_kb);
    return showDialog<String?>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => SimpleDialog(
        title: const Text('Sujet principal de la réunion'),
        children: [
          for (final t in topics)
            SimpleDialogOption(
              onPressed: () => Navigator.pop(ctx, t),
              child: Text(t),
            ),
          const Divider(),
          SimpleDialogOption(
            onPressed: () => Navigator.pop(ctx, null),
            child: const Text('Non précisé (plusieurs sujets ou autre)'),
          ),
        ],
      ),
    );
  }

  // ---------- Parcours « nouvelle réunion » de A à Z ----------
  // Remplace l'enchaînement de popups par des écrans pleins, étape par
  // étape : 1) type de réunion, 2) sujet (si Daijour), 3) check-list de
  // préparation qui rassemble tout ce qui est aujourd'hui caché dans le
  // menu "⋮ Plus" (voix entraînée, mots-clés, écran verrouillé...). La
  // dernière étape démarre directement l'écoute.

  Future<bool> _askDaijourScreen() async {
    final r = await Navigator.of(context).push<bool>(MaterialPageRoute(
      builder: (ctx) => Scaffold(
        appBar: AppBar(title: const Text('1. Type de réunion')),
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text('Cette réunion est-elle liée au projet Daijour ?',
                    style: Theme.of(ctx).textTheme.headlineSmall),
                const SizedBox(height: 8),
                const Text(
                    'Le Souffleur n\'utilisera la base de connaissances '
                    'Daijour que si c\'est le cas — sinon, ses suggestions '
                    'resteront générales pour ne pas te répondre à côté.'),
                const SizedBox(height: 24),
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.hub),
                    title: const Text('Réunion Daijour'),
                    subtitle: const Text('Projet, base de connaissances'),
                    onTap: () => Navigator.pop(ctx, true),
                  ),
                ),
                const SizedBox(height: 8),
                Card(
                  child: ListTile(
                    leading: const Icon(Icons.meeting_room),
                    title: const Text('Réunion standard'),
                    subtitle: const Text('Aucune base de connaissances utilisée'),
                    onTap: () => Navigator.pop(ctx, false),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    ));
    return r ?? true;
  }

  Future<String?> _askTopicScreen() async {
    final topics = extractDaijourTopics(_kb);
    return Navigator.of(context).push<String?>(MaterialPageRoute(
      builder: (ctx) => Scaffold(
        appBar: AppBar(title: const Text('2. Sujet principal')),
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              const Text(
                  'Choisis le sujet suivi par le projet Daijour pour que le '
                  'Souffleur et le résumé le privilégient.'),
              const SizedBox(height: 16),
              for (final t in topics)
                Card(
                  child: ListTile(
                    title: Text(t),
                    onTap: () => Navigator.pop(ctx, t),
                  ),
                ),
              const SizedBox(height: 8),
              OutlinedButton(
                onPressed: () => Navigator.pop(ctx, null),
                child: const Text('Non précisé (plusieurs sujets ou autre)'),
              ),
            ],
          ),
        ),
      ),
    ));
  }

  // 3. Check-list de préparation : rassemble les réglages déjà construits
  // (entraînement voix, mots-clés, écran verrouillé) sur un seul écran
  // avant de démarrer, pour qu'ils ne soient plus seulement enfouis dans
  // le menu "⋮ Plus". Se termine par le démarrage effectif de l'écoute.
  Future<void> _showPreparationChecklist() async {
    final glossary = await Store.glossary();
    if (!mounted) return;
    await Navigator.of(context).push(MaterialPageRoute(
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => Scaffold(
          appBar: AppBar(title: const Text('3. Avant de commencer')),
          body: SafeArea(
            child: ListView(
              children: [
                const Padding(
                  padding: EdgeInsets.fromLTRB(16, 16, 16, 8),
                  child: Text(
                      'Dernière vérification : tout ce qui aide le Souffleur '
                      'à bien suivre la réunion.'),
                ),
                ListTile(
                  leading: Icon(_trainedPitchHz != null
                      ? Icons.check_circle
                      : Icons.graphic_eq),
                  title: Text(_trainedPitchHz != null
                      ? 'Voix entraînée'
                      : 'Voix non entraînée'),
                  subtitle: const Text(
                      'Aide à te reconnaître automatiquement en réunion.'),
                  trailing: TextButton(
                    onPressed: () async {
                      await _trainVoice();
                      setLocal(() {});
                    },
                    child: Text(_trainedPitchHz != null ? 'Refaire' : 'Entraîner'),
                  ),
                ),
                ListTile(
                  leading: const Icon(Icons.notifications_active_outlined),
                  title: Text('Mots-clés à surveiller (${_keywords.length})'),
                  subtitle: const Text('Surlignés automatiquement s\'ils sont dits.'),
                  trailing: TextButton(
                    onPressed: () async {
                      await _editKeywords();
                      setLocal(() {});
                    },
                    child: const Text('Modifier'),
                  ),
                ),
                ListTile(
                  leading: const Icon(Icons.flash_on_outlined),
                  title: Text(
                      'Mots-clés déclencheurs (${_triggerKeywords.length})'),
                  subtitle: const Text('Ouvrent le Souffleur tout seuls.'),
                  trailing: TextButton(
                    onPressed: () async {
                      await _editTriggerKeywords();
                      setLocal(() {});
                    },
                    child: const Text('Modifier'),
                  ),
                ),
                ListTile(
                  leading: Icon(
                      _lockScreenUi ? Icons.lock_open_outlined : Icons.lock_outline),
                  title: const Text('Afficher sur l\'écran verrouillé'),
                  subtitle: const Text(
                      'Sinon, seule une notification discrète reste visible.'),
                  trailing: Switch(
                    value: _lockScreenUi,
                    onChanged: (v) async {
                      await Store.setLockScreenUiEnabled(v);
                      if (mounted) setState(() => _lockScreenUi = v);
                      setLocal(() {});
                    },
                  ),
                ),
                ListTile(
                  leading: const Icon(Icons.menu_book_outlined),
                  title: Text('Glossaire personnel (${glossary.length} terme(s))'),
                  subtitle: const Text('Modifiable depuis le résumé de réunion.'),
                ),
              ],
            ),
          ),
          bottomNavigationBar: SafeArea(
            minimum: const EdgeInsets.all(16),
            child: FilledButton.icon(
              icon: const Icon(Icons.mic),
              label: const Text('Démarrer l\'écoute'),
              onPressed: () => Navigator.of(ctx).pop(),
            ),
          ),
        ),
      ),
    ));
  }

  // Enchaîne les 3 écrans puis démarre l'écoute — utilisé aussi bien au tout
  // premier lancement (initState) que pour "Nouvelle réunion" en cours de
  // route (menu "⋮ Plus").
  Future<void> _runNewMeetingWizard() async {
    final daijour = await _askDaijourScreen();
    if (!mounted) return;
    if (daijour && _kb.isEmpty) await _loadKb();
    if (!mounted) return;
    final topic = daijour ? await _askTopicScreen() : null;
    if (!mounted) return;
    setState(() {
      _meeting.daijour = daijour;
      _meeting.topic = topic;
    });
    await _showPreparationChecklist();
    if (!mounted) return;
    _start();
  }

  Future<void> _newMeeting() async {
    if (_active) await _stop();
    setState(
      () => _meeting = Meeting(DateTime.now().toIso8601String(), [], {}),
    );
    await _applyRecurringDefaults();
    if (!mounted) return;
    await _runNewMeetingWizard();
  }

  void _copy(String text) {
    Clipboard.setData(ClipboardData(text: text));
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Transcript copié')));
  }

  Future<void> _openHistory() async {
    if (_active) await _stop();
    if (!mounted) return;
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => HistoryScreen(onCopy: _copy)));
    setState(() {});
  }

  Future<void> _openRecordings() async {
    if (_active) await _stop();
    if (!mounted) return;
    await Navigator.of(context)
        .push(MaterialPageRoute(builder: (_) => const RecordingsScreen()));
    setState(() {});
  }

  // Menu « Plus d'options » : remplace l'ancien menu ⋮ fourre-tout par un
  // tiroir organisé en sections, pour ne plus avoir une longue liste plate.
  Future<void> _openMoreSheet(List<Entry> entries) async {
    Widget header(String label) => Padding(
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
          child: Text(
            label,
            style: Theme.of(context).textTheme.labelMedium?.copyWith(
                  color: Theme.of(context).colorScheme.primary,
                  fontWeight: FontWeight.bold,
                ),
          ),
        );
    Widget tile({
      required IconData icon,
      required String label,
      bool enabled = true,
      required VoidCallback onTap,
    }) =>
        ListTile(
          dense: true,
          enabled: enabled,
          leading: Icon(icon),
          title: Text(label),
          onTap: () {
            Navigator.pop(context);
            onTap();
          },
        );

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => SafeArea(
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              header('Réunion'),
              tile(
                icon: Icons.edit_note,
                label: '📝 Préparer une réunion',
                onTap: _prepare,
              ),
              tile(
                icon: Icons.drive_file_rename_outline,
                label: 'Renommer cette réunion',
                onTap: () => _renameMeeting(_meeting),
              ),
              tile(
                icon: _meeting.daijour ? Icons.hub : Icons.meeting_room,
                label: _meeting.daijour
                    ? '✅ Liée à Daijour (toucher pour passer en standard)'
                    : '◻️ Réunion standard (toucher pour lier à Daijour)',
                onTap: () {
                  setState(() => _meeting.daijour = !_meeting.daijour);
                  Store.save(_meeting);
                },
              ),
              if (_meeting.daijour)
                tile(
                  icon: Icons.topic_outlined,
                  label: _meeting.topic != null
                      ? 'Sujet : ${_meeting.topic}'
                      : 'Sujet : non précisé (toucher pour choisir)',
                  onTap: () async {
                    final topic = await _askTopic();
                    if (mounted) {
                      setState(() => _meeting.topic = topic);
                      Store.save(_meeting);
                    }
                  },
                ),
              tile(
                icon: Icons.add_circle_outline,
                label: 'Nouvelle réunion',
                enabled: entries.isNotEmpty,
                onTap: _newMeeting,
              ),
              const Divider(height: 1),
              header('Historique & export'),
              tile(
                icon: Icons.history,
                label: 'Historique des réunions',
                onTap: _openHistory,
              ),
              tile(
                icon: Icons.graphic_eq,
                label: 'Enregistrements audio',
                onTap: _openRecordings,
              ),
              tile(
                icon: Icons.copy,
                label: 'Copier la transcription',
                enabled: entries.isNotEmpty,
                onTap: () => _copy(_meeting.asText()),
              ),
              tile(
                icon: Icons.cloud_upload,
                label: 'Envoyer le compte rendu au Drive',
                enabled: entries.isNotEmpty,
                onTap: _uploadToDrive,
              ),
              if (_meeting.recordingPath != null)
                tile(
                  icon: Icons.delete_outline,
                  label: 'Supprimer l\'enregistrement audio',
                  onTap: _deleteRecording,
                ),
              const Divider(height: 1),
              header('Base de connaissances'),
              tile(
                icon: Icons.notifications_active_outlined,
                label: '🔔 Mots-clés à surveiller',
                onTap: _editKeywords,
              ),
              tile(
                icon: Icons.flash_on_outlined,
                label: '⚡ Mots-clés déclencheurs (ouvrent le Souffleur)',
                onTap: _editTriggerKeywords,
              ),
              tile(
                icon: _syncing
                    ? Icons.sync
                    : (_synced ? Icons.cloud_done : Icons.cloud_off),
                label: _syncing
                    ? 'Synchronisation…'
                    : _synced
                        ? 'Drive synchronisé (base : $_kbSource)'
                        : 'Pas encore synchronisé (toucher pour réessayer)',
                onTap: _syncDrive,
              ),
              tile(
                icon: Icons.link,
                label: 'Lien Google Drive',
                onTap: _askDriveUrl,
              ),
              tile(
                icon: Icons.file_upload_outlined,
                label: 'Importer une base de connaissances',
                onTap: _importKb,
              ),
              if (_kbCustom)
                tile(
                  icon: Icons.restore,
                  label: 'Retirer la base importée',
                  onTap: _resetKb,
                ),
              const Divider(height: 1),
              header('Réglages'),
              tile(
                icon: Icons.key,
                label: 'Clé Deepgram',
                enabled: !_active,
                onTap: _askKey,
              ),
              tile(
                icon: Icons.key_outlined,
                label: 'Clé Gemini',
                onTap: _askClaudeKey,
              ),
              tile(
                icon: Icons.key_outlined,
                label: 'Clé Groq (répond en premier)',
                onTap: _askGroqKey,
              ),
              tile(
                icon: Icons.brightness_6,
                label: 'Thème : ${themeModeLabel(themeModeNotifier.value)}',
                onTap: () {
                  final next = nextThemeMode(themeModeNotifier.value);
                  themeModeNotifier.value = next;
                  Store.setThemeMode(next);
                },
              ),
              const Divider(height: 1),
              header('Reconnaissance de ta voix'),
              tile(
                icon: Icons.graphic_eq,
                label: _trainedPitchHz != null
                    ? '✅ Voix entraînée (toucher pour recommencer)'
                    : '🎙️ Entraîner ma voix (recommandé)',
                enabled: !_active,
                onTap: _trainVoice,
              ),
              if (_trainedPitchHz != null)
                tile(
                  icon: Icons.delete_outline,
                  label: 'Oublier l\'entraînement de voix',
                  enabled: !_active,
                  onTap: () async {
                    await Store.clearVoicePitchHz();
                    if (mounted) setState(() => _trainedPitchHz = null);
                  },
                ),
              const Divider(height: 1),
              header('Écran verrouillé'),
              tile(
                icon: _lockScreenUi
                    ? Icons.lock_open_outlined
                    : Icons.lock_outline,
                label: _lockScreenUi
                    ? '✅ Afficher le Souffleur sur l\'écran verrouillé'
                    : 'Afficher le Souffleur sur l\'écran verrouillé',
                onTap: () async {
                  final next = !_lockScreenUi;
                  await Store.setLockScreenUiEnabled(next);
                  if (mounted) setState(() => _lockScreenUi = next);
                  if (_active) await _setShowOnLockScreen(next);
                  if (next && mounted) {
                    ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                        content: Text(
                            'Activé : pendant l\'enregistrement, l\'écran '
                            'et les suggestions seront visibles sans '
                            'déverrouiller le téléphone. Réversible ici '
                            'à tout moment.')));
                  }
                },
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
                child: Text(
                  'Sans ce réglage, seule une notification discrète (dernière '
                  'phrase transcrite) reste visible sur l\'écran verrouillé.',
                  style: Theme.of(context).textTheme.bodySmall?.copyWith(
                      color: Theme.of(context)
                          .colorScheme
                          .onSurfaceVariant),
                ),
              ),
              const SizedBox(height: 8),
            ],
          ),
        ),
      ),
    );
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    _active = false;
    WidgetsBinding.instance.removeObserver(this);
    WakelockPlus.disable();
    _trTimer?.cancel();
    _tickTimer?.cancel();
    _translator.close();
    _audioSub?.cancel();
    _recorder.dispose();
    _recordingSink?.close();
    _channel?.sink.close();
    _scroll.dispose();
    _reformTimer?.cancel();
    _pendingReminderTimer?.cancel();
    _sVersion.dispose();
    super.dispose();
  }

  // Rappelle discrètement, une seule fois par question, si une question
  // soufflée reste en attente de réponse plus de 3 minutes.
  void _checkPendingReminders() {
    if (!mounted) return;
    final stale = _pending.where((p) =>
        !p.answered &&
        !p.reminded &&
        DateTime.now().difference(p.askedAt) > const Duration(minutes: 3));
    if (stale.isEmpty) return;
    for (final p in stale) {
      p.reminded = true;
    }
    final count = _pending.where((p) => !p.answered).length;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(count == 1
          ? 'Une question du souffleur attend toujours une réponse.'
          : '$count questions du souffleur attendent toujours une réponse.'),
      action: SnackBarAction(label: 'Voir', onPressed: _openPendingSheet),
    ));
  }

  // Met en pause/reprend la transcription : pendant la pause, rien n'est
  // ajouté aux bulles, rien n'est sauvegardé, et rien n'est écrit dans
  // l'enregistrement audio complet (voir _sendOrBuffer).
  void _togglePause() {
    setState(() {
      _paused = !_paused;
      if (_paused) {
        _pauseStarted = DateTime.now();
        _pauseReminded = false;
      } else {
        _pauseStarted = null;
      }
    });
    if (_paused) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content:
              Text('⏸️ Transcription en pause — l\'audio continue d\'enregistrer.')));
    }
  }

  // Rappelle une seule fois si la pause traîne plus de 5 minutes, pour ne
  // pas rester en pause (donc sans transcription) sans s'en rendre compte.
  void _checkPauseReminder() {
    if (!mounted || !_paused || _pauseReminded) return;
    final started = _pauseStarted;
    if (started == null) return;
    if (DateTime.now().difference(started) < const Duration(minutes: 5)) return;
    _pauseReminded = true;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: const Text('Tu es toujours en pause, on reprend la transcription ?'),
      action: SnackBarAction(label: 'Reprendre', onPressed: _togglePause),
    ));
  }

  // Supprime juste le fichier audio d'une réunion (le compte rendu et la
  // transcription restent intacts), pour ne pas remplir le téléphone.
  Future<void> _deleteRecording() async {
    final path = _meeting.recordingPath;
    if (path == null) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Supprimer l\'enregistrement audio ?'),
        content: const Text(
            'Le compte rendu et la transcription restent intacts ; seul le fichier audio est supprimé.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Supprimer')),
        ],
      ),
    );
    if (ok != true) return;
    try {
      final f = File(path);
      if (await f.exists()) await f.delete();
    } catch (_) {}
    setState(() {
      _meeting.recordingPath = null;
      _meeting.recordingStartedAt = null;
    });
    await Store.save(_meeting);
  }

  // Ouvre (ou crée) le fichier audio de la réunion en cours, en local
  // uniquement — jamais envoyé au Drive. Un en-tête WAV minimal est écrit
  // tout de suite et patché avec la taille réelle à l'arrêt.
  Future<void> _startRecordingFile() async {
    try {
      final dir = await getApplicationDocumentsDirectory();
      final recDir = Directory('${dir.path}/recordings');
      if (!await recDir.exists()) await recDir.create(recursive: true);
      final safeId = _meeting.id.replaceAll(RegExp(r'[^0-9A-Za-z]'), '_');
      final path = _meeting.recordingPath ?? '${recDir.path}/$safeId.wav';
      final file = File(path);
      final isNew = !await file.exists();
      _recordingSink = file.openWrite(mode: FileMode.append);
      if (isNew) {
        _recordingSink!.add(wavHeader(0));
        _recordingBytes = 0;
        _meeting.recordingStartedAt = DateTime.now().toIso8601String();
      } else {
        final len = await file.length();
        _recordingBytes = (len - _wavHeaderLen).clamp(0, 1 << 62);
      }
      _meeting.recordingPath = path;
      Store.save(_meeting);
    } catch (_) {
      // Pas grave : l'enregistrement audio est un bonus, jamais bloquant
      // pour la réunion elle-même.
      _recordingSink = null;
    }
  }

  void _writeToRecording(List<int> chunk) {
    final sink = _recordingSink;
    if (sink == null) return;
    sink.add(chunk);
    _recordingBytes += chunk.length;
  }

  // Met à jour l'en-tête WAV avec la taille déjà écrite, SANS fermer le
  // flux d'écriture (l'enregistrement continue juste après) — filet de
  // sécurité périodique, voir l'appel dans le Timer de _start().
  Future<void> _patchRecordingHeader() async {
    final sink = _recordingSink;
    final path = _meeting.recordingPath;
    if (sink == null || path == null) return;
    try {
      await sink.flush();
      final raf = await File(path).open(mode: FileMode.append);
      await raf.setPosition(4);
      await raf.writeFrom(_u32le(36 + _recordingBytes));
      await raf.setPosition(40);
      await raf.writeFrom(_u32le(_recordingBytes));
      await raf.close();
    } catch (_) {
      // Pas grave : juste une mise à jour ratée, on retentera dans 5 s.
    }
  }

  Future<void> _finishRecordingFile() async {
    final sink = _recordingSink;
    final path = _meeting.recordingPath;
    _recordingSink = null;
    if (sink == null || path == null) return;
    try {
      await sink.flush();
      await sink.close();
      final raf = await File(path).open(mode: FileMode.append);
      await raf.setPosition(4);
      await raf.writeFrom(_u32le(36 + _recordingBytes));
      await raf.setPosition(40);
      await raf.writeFrom(_u32le(_recordingBytes));
      await raf.close();
    } catch (_) {
      // L'en-tête ne sera pas à jour si on rouvre, mais l'audio capté
      // jusqu'ici reste sur le disque.
    }
  }

  void _openPendingSheet() {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setSheetState) => DraggableScrollableSheet(
          initialChildSize: 0.5,
          minChildSize: 0.3,
          maxChildSize: 0.9,
          expand: false,
          builder: (ctx, scrollCtrl) => _pending.isEmpty
              ? const Center(child: Text('Aucune question soufflée pour l\'instant.'))
              : ListView.separated(
                  controller: scrollCtrl,
                  padding: const EdgeInsets.all(12),
                  itemCount: _pending.length,
                  separatorBuilder: (_, _) => const Divider(height: 1),
                  itemBuilder: (_, i) {
                    final p = _pending[i];
                    final mins = DateTime.now().difference(p.askedAt).inMinutes;
                    return ListTile(
                      leading: Icon(
                        p.answered ? Icons.check_circle : Icons.circle,
                        size: 14,
                        color: p.answered ? Colors.green : Colors.orange,
                      ),
                      title: Text(p.question,
                          maxLines: 2, overflow: TextOverflow.ellipsis),
                      subtitle: Text(p.answered
                          ? 'Répondue'
                          : (mins <= 0 ? 'À l\'instant' : 'En attente depuis $mins min')),
                      trailing: TextButton(
                        onPressed: () => setSheetState(
                            () => setState(() => p.answered = !p.answered)),
                        child: Text(p.answered ? 'Ré-ouvrir' : 'Marquer répondue'),
                      ),
                      onTap: () => _souffle(p.question),
                    );
                  },
                ),
        ),
      ),
    );
  }

  // Reprend les interventions des X dernières secondes (pas seulement la
  // dernière bulle), pour ne pas perdre une question noyée dans un long
  // paragraphe. Déclenché par le bouton « Souffler ».
  DateTime? _parseTimeToday(String hms) {
    final parts = hms.split(':');
    if (parts.length != 3) return null;
    final now = DateTime.now();
    return DateTime(now.year, now.month, now.day, int.tryParse(parts[0]) ?? 0,
        int.tryParse(parts[1]) ?? 0, int.tryParse(parts[2]) ?? 0);
  }

  List<Entry> _entriesWithinWindow(Duration window) {
    final cutoff = DateTime.now().subtract(window);
    final result = <Entry>[];
    for (final e in _meeting.entries.reversed) {
      final t = _parseTimeToday(e.time);
      if (t != null && t.isBefore(cutoff)) break;
      result.insert(0, e);
    }
    return result;
  }

  void _souffleWindow() {
    final win = _entriesWithinWindow(const Duration(seconds: 45));
    final others = win.where((e) => !_isMe(e.speaker)).toList();
    final pool = others.isEmpty ? win : others;
    if (pool.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Aucune parole captée récemment.')),
      );
      return;
    }
    final text = pool.map((e) => e.text).join(' ').trim();
    final t = text.length > 800 ? text.substring(text.length - 800) : text;
    _souffle(t, uncertain: !looksLikeQuestion(t));
  }

  // Bouton de secours : on ignore ce qui a été capté juste avant et on
  // écoute quelques secondes pendant que l'utilisateur reformule à l'oral.
  void _startReformulation() {
    if (!_active) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Démarre l\'écoute (micro) avant de reformuler.')));
      return;
    }
    HapticFeedback.mediumImpact();
    _reformTimer?.cancel();
    setState(() {
      _awaitingReformulation = true;
      _reformBuffer = '';
    });
    _reformTimer = Timer(const Duration(seconds: 10), _finishReformulation);
  }

  void _finishReformulation() {
    if (!mounted) return;
    final text = _reformBuffer.trim();
    setState(() => _awaitingReformulation = false);
    if (text.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Rien entendu, réessaie.')),
      );
      return;
    }
    _souffle(text);
  }

  // ----- Affichage -----

  @override
  Widget build(BuildContext context) {
    final entries = _meeting.entries;
    // Pendant l'écoute, le bouton "retour" système ne doit jamais fermer
    // l'app (ce qui tuerait le moteur Flutter et donc l'enregistrement en
    // cours) : on envoie l'app en arrière-plan à la place, exactement comme
    // un enregistreur vocal classique — seul le bouton Pause/Stop arrête
    // vraiment l'écoute.
    return PopScope(
      canPop: !_active,
      onPopInvokedWithResult: (didPop, _) {
        if (!didPop && _active) _moveAppToBackground();
      },
      child: Scaffold(
      // Une seule ligne : le badge Daijour/Standard est retiré (déjà
      // disponible dans « Plus d'options »), ce qui laisse la place pour
      // tout remettre — synchro, titre et icônes d'action — sans
      // chevauchement.
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Tooltip(
              message: _synced
                  ? 'Base synchronisée avec le Drive (toucher pour re-synchroniser)'
                  : 'Pas encore synchronisé avec le Drive (toucher pour réessayer)',
              child: InkWell(
                borderRadius: BorderRadius.circular(20),
                onTap: () => _syncDrive(),
                child: Padding(
                  padding: const EdgeInsets.all(4),
                  child: Container(
                    width: 9,
                    height: 9,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: _synced ? Colors.green : Colors.red,
                    ),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.only(right: 6),
              child: Image.asset('assets/branding/logo.png', height: 24),
            ),
            if (_meeting.customTitle != null)
              Flexible(
                child: Text(_meeting.customTitle!,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(fontSize: 16)),
              ),
          ],
        ),
        actions: [
          if (_pending.isNotEmpty)
            IconButton(
              tooltip: 'Questions du souffleur en attente',
              icon: Badge(
                label: Text(
                    '${_pending.where((p) => !p.answered).length}'),
                isLabelVisible:
                    _pending.any((p) => !p.answered),
                child: const Icon(Icons.pending_actions),
              ),
              onPressed: _openPendingSheet,
            ),
          if (_active)
            IconButton(
              tooltip: _paused ? 'Reprendre la transcription' : 'Mettre en pause',
              icon: Icon(
                _paused ? Icons.play_circle : Icons.pause_circle,
                color: _paused ? Colors.orange : null,
              ),
              onPressed: _togglePause,
            ),
          IconButton(
            tooltip: 'Traduction',
            icon: Icon(
              _showTr ? Icons.translate : Icons.translate_outlined,
              color: _showTr ? Theme.of(context).colorScheme.primary : null,
            ),
            onPressed: () => setState(() => _showTr = !_showTr),
          ),
          IconButton(
            tooltip: 'Résumé',
            icon: _summarizing
                ? const SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Icon(Icons.summarize),
            onPressed: entries.isEmpty || _summarizing ? null : _summarize,
          ),
          IconButton(
            tooltip: 'Plus d\'options',
            icon: const Icon(Icons.more_vert),
            onPressed: () => _openMoreSheet(entries),
          ),
        ],
      ),
      body: Stack(
        children: [
          Column(
            children: [
          if (_awaitingReformulation)
            Container(
              width: double.infinity,
              color: Colors.teal.shade50,
              padding: const EdgeInsets.all(12),
              child: DefaultTextStyle.merge(
                style: const TextStyle(color: Colors.black87),
                child: const Row(
                  children: [
                    SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    ),
                    SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        '🎙️ Je t\'écoute… redis la question maintenant.',
                        style: TextStyle(fontSize: 15),
                      ),
                    ),
                  ],
                ),
              ),
            ),
          if (_paused)
            Container(
              width: double.infinity,
              color: Colors.orange.shade100,
              padding: const EdgeInsets.all(12),
              child: DefaultTextStyle.merge(
                style: const TextStyle(color: Colors.black87),
                child: Row(
                  children: [
                    Icon(Icons.pause_circle, color: Colors.orange.shade800),
                    const SizedBox(width: 10),
                    const Expanded(
                      child: Text(
                        '⏸️ Transcription en pause — l\'audio continue d\'enregistrer.',
                        style: TextStyle(fontSize: 15),
                      ),
                    ),
                    TextButton(
                      onPressed: _togglePause,
                      child: const Text('Reprendre'),
                    ),
                  ],
                ),
              ),
            ),
          if (_calibrating)
            Container(
              width: double.infinity,
              color: Colors.indigo.shade50,
              padding: const EdgeInsets.all(12),
              child: const Text(
                '🎙️ Dis une phrase pour que je reconnaisse ta voix,\n'
                'par exemple : « Bonjour, c\'est Mohamed ».',
                style: TextStyle(fontSize: 16, color: Colors.black87),
              ),
            ),
          if (_status != null)
            Container(
              width: double.infinity,
              color: Colors.amber.shade100,
              padding: const EdgeInsets.all(10),
              child: Text(_status!, style: const TextStyle(color: Colors.black87)),
            ),
          if (_active)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 6, 16, 2),
              child: Row(
                children: [
                  Container(
                    width: 9,
                    height: 9,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: _paused ? Colors.grey : Colors.red,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Text(
                    '${_paused ? 'En pause' : 'En cours'} · $_elapsedLabel',
                    style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                  ),
                  const Spacer(),
                  if (!_paused) _buildPushToTalkButton(),
                  const SizedBox(width: 8),
                  Text(
                    '${entries.fold<int>(0, (a, e) => a + e.text.trim().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).length)} mots',
                    style: TextStyle(fontSize: 12, color: Colors.grey.shade600),
                  ),
                ],
              ),
            ),
          Expanded(
            child: ListView(
              controller: _scroll,
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
              children: [
                for (final e in entries)
                  EntryBubble(
                    entry: e,
                    name: _meeting.nameOf(e.speaker),
                    showTr: _showTr,
                    onTapName: () => _rename(e.speaker),
                    onLongPress: () => _bubbleMenu(e),
                    // Un tap sur l'avatar = correction instantanée "c'est moi",
                    // sans dialogue, pour corriger vite pendant que ça parle.
                    onMarkMe: () {
                      HapticFeedback.selectionClick();
                      _setMe(e.speaker);
                      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                        content: Text('Marqué comme toi.'),
                        duration: Duration(seconds: 2),
                      ));
                    },
                  ),
                if (_interim.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(left: 48, top: 4),
                    child: Text(
                      _interim,
                      style: TextStyle(
                        fontSize: 16,
                        fontStyle: FontStyle.italic,
                        color: _interimSpeaker == null
                            ? Colors.grey
                            : speakerColor(_interimSpeaker!)
                                  .withValues(alpha: 0.6),
                      ),
                    ),
                  ),
                if (entries.isEmpty && _interim.isEmpty)
                  Padding(
                    padding: const EdgeInsets.all(24),
                    child: Text(
                      _active
                          ? 'J\'écoute… (anglais et français)'
                          : 'Pose le téléphone au milieu de la table et appuie sur le micro.\n\n'
                                'Astuce : touche le nom d\'une personne pour la renommer.',
                      textAlign: TextAlign.center,
                      style: const TextStyle(color: Colors.grey),
                    ),
                  ),
              ],
            ),
          ),
          // Barre d'actions fixe (et non flottante par-dessus la
          // transcription) : elle prend sa propre place en bas de l'écran,
          // ce qui garantit qu'elle ne cache jamais le texte, quelle que
          // soit la position du défilement.
          SafeArea(
            top: false,
            child: Container(
              padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
              decoration: BoxDecoration(
                color: Theme.of(context).scaffoldBackgroundColor,
                border: Border(
                  top: BorderSide(color: Theme.of(context).dividerColor),
                ),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  FloatingActionButton.small(
                    heroTag: 'mic',
                    tooltip: _active ? 'Terminer la réunion' : 'Démarrer l\'écoute',
                    onPressed: _active ? _endMeeting : _start,
                    backgroundColor: _active ? Colors.red.shade100 : null,
                    foregroundColor: _active ? Colors.black87 : null,
                    child: Icon(_active ? Icons.stop : Icons.mic),
                  ),
                  const SizedBox(width: 14),
                  FloatingActionButton.small(
                    heroTag: 'souffle',
                    tooltip: 'Souffler',
                    onPressed: _sLoading ? null : _souffleWindow,
                    backgroundColor: Colors.amber.shade200,
                    foregroundColor: Colors.black87,
                    child: const Icon(Icons.lightbulb_outline),
                  ),
                  const SizedBox(width: 14),
                  FloatingActionButton.small(
                    heroTag: 'reformuler',
                    tooltip: 'Je reformule à voix haute',
                    backgroundColor: Colors.teal.shade100,
                    foregroundColor: Colors.black87,
                    onPressed: (_sLoading || _awaitingReformulation)
                        ? null
                        : _startReformulation,
                    child: const Icon(Icons.record_voice_over),
                  ),
                ],
              ),
            ),
          ),
            ],
          ),
          if (_sMinimized && _sQuestion != null) _buildMinimizedPill(),
        ],
      ),
      ),
    );
  }

  // Envoie l'app en arrière-plan sans tuer son process (donc sans tuer le
  // moteur Flutter ni l'enregistrement en cours) — équivalent du bouton
  // "accueil", pas du bouton "retour" par défaut.
  Future<void> _moveAppToBackground() async {
    try {
      await _recordingServiceChannel.invokeMethod('moveToBack');
    } catch (_) {
      // Rien de catastrophique si ça échoue : au pire le comportement
      // système par défaut reprend la main (l'app pourrait se fermer).
    }
  }

  // Pastille repliée : affichée quand on a réduit le plein écran du
  // souffleur au lieu de le fermer. Un tap la rouvre telle quelle.
  Widget _buildMinimizedPill() {
    final preview = (_sAnswerShort ?? (_sLoading ? 'Je prépare ta réponse…' : ''));
    return Positioned(
      right: 16,
      bottom: 96,
      child: GestureDetector(
        onTap: () {
          setState(() => _sMinimized = false);
          _openSouffleurSheet();
        },
        child: Container(
          constraints: const BoxConstraints(maxWidth: 230),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          decoration: BoxDecoration(
            color: Colors.amber.shade50,
            border: Border.all(color: Colors.amber.shade300),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withValues(alpha: 0.15),
                blurRadius: 10,
                offset: const Offset(0, 4),
              ),
            ],
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.lightbulb, color: Colors.amber, size: 18),
              const SizedBox(width: 8),
              Flexible(
                child: Text(
                  preview,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: const TextStyle(fontSize: 12, color: Colors.black87),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// Plein écran, police moyenne : réponse courte ET longue affichées
// ensemble (pas de bascule). Se ferme uniquement sur une action explicite —
// le bouton 👍 (ferme définitivement) ou le bouton réduire (garde la
// réponse disponible dans une pastille, voir _buildMinimizedPill) —
// jamais toute seule.
class SouffleurFullScreen extends StatelessWidget {
  const SouffleurFullScreen({
    super.key,
    required this.question,
    required this.answerShort,
    required this.answerLong,
    required this.loading,
    this.onRetry,
    this.onCopy,
    this.onReformulate,
    this.onDismiss,
    this.onMinimize,
    this.similarPast,
    this.sources = const [],
    this.uncertain = false,
    this.onViewSource,
  });
  final String question;
  final String? answerShort;
  final String? answerLong;
  final bool loading;
  final VoidCallback? onRetry;
  final VoidCallback? onCopy;
  final VoidCallback? onReformulate;
  final VoidCallback? onDismiss;
  final VoidCallback? onMinimize;
  final SouffleurExchange? similarPast;
  final List<String> sources;
  final bool uncertain;
  final void Function(String title)? onViewSource;

  @override
  Widget build(BuildContext context) {
    final hasLong = answerLong != null &&
        answerLong!.isNotEmpty &&
        answerLong != answerShort;
    return Scaffold(
      backgroundColor: Colors.amber.shade50,
      body: SafeArea(
        // Le fond de cet écran est clair (amber.shade50) quelle que soit
        // le thème choisi dans l'app ; sans ce DefaultTextStyle, un texte
        // sans couleur explicite hérite du thème sombre (texte quasi
        // blanc) et devient invisible sur ce fond clair.
        child: DefaultTextStyle.merge(
          style: const TextStyle(color: Colors.black87),
          child: Padding(
          padding: const EdgeInsets.fromLTRB(22, 10, 22, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  const Icon(Icons.lightbulb, color: Colors.amber, size: 26),
                  const SizedBox(width: 10),
                  const Expanded(
                    child: Text('Souffleur',
                        style:
                            TextStyle(fontWeight: FontWeight.w700, fontSize: 18)),
                  ),
                  if (onMinimize != null)
                    IconButton(
                      tooltip: 'Réduire (garder la réponse de côté)',
                      icon: const Icon(Icons.unfold_less),
                      onPressed: onMinimize,
                    ),
                ],
              ),
              const SizedBox(height: 4),
              Text(
                '« $question »',
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(
                    fontSize: 13,
                    fontStyle: FontStyle.italic,
                    color: Colors.brown.shade600),
              ),
              if (uncertain)
                Padding(
                  padding: const EdgeInsets.only(top: 6),
                  child: Row(
                    children: [
                      Icon(Icons.warning_amber_rounded,
                          size: 14, color: Colors.orange.shade800),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          'Pas sûr d\'avoir capté une vraie question.',
                          style: TextStyle(
                              fontSize: 11, color: Colors.orange.shade800),
                        ),
                      ),
                    ],
                  ),
                ),
              const SizedBox(height: 14),
              Expanded(
                child: loading
                    ? const Center(
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            CircularProgressIndicator(),
                            SizedBox(height: 14),
                            Text('Je prépare ta réponse…'),
                          ],
                        ),
                      )
                    : SingleChildScrollView(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            SelectableText(
                              answerShort ?? '',
                              style: const TextStyle(
                                  fontSize: 20,
                                  height: 1.35,
                                  fontWeight: FontWeight.w600),
                            ),
                            if (hasLong) ...[
                              const SizedBox(height: 14),
                              Divider(color: Colors.amber.shade200),
                              const SizedBox(height: 10),
                              SelectableText(
                                answerLong!,
                                style: const TextStyle(fontSize: 17, height: 1.4),
                              ),
                            ],
                            if (similarPast != null)
                              Padding(
                                padding: const EdgeInsets.only(top: 14),
                                child: Text(
                                  '📌 Question similaire déjà posée '
                                  '(${similarPast!.date}) : '
                                  '« ${similarPast!.answer} »',
                                  style: TextStyle(
                                      fontSize: 12,
                                      fontStyle: FontStyle.italic,
                                      color: Colors.brown.shade500),
                                ),
                              ),
                            if (sources.isNotEmpty)
                              Padding(
                                padding: const EdgeInsets.only(top: 10),
                                child: Wrap(
                                  spacing: 6,
                                  runSpacing: 4,
                                  children: sources
                                      .map((s) => ActionChip(
                                            avatar: const Icon(Icons.menu_book,
                                                size: 14),
                                            label: Text(s,
                                                style:
                                                    const TextStyle(fontSize: 11)),
                                            visualDensity: VisualDensity.compact,
                                            onPressed: onViewSource == null
                                                ? null
                                                : () => onViewSource!(s),
                                          ))
                                      .toList(),
                                ),
                              ),
                          ],
                        ),
                      ),
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Expanded(
                    child: _SheetAction(
                      icon: Icons.copy,
                      label: 'Copier',
                      onTap: ((answerShort ?? '').isEmpty || loading)
                          ? null
                          : onCopy,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _SheetAction(
                      icon: Icons.refresh,
                      label: 'Régénérer',
                      onTap: loading ? null : onRetry,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _SheetAction(
                      icon: Icons.record_voice_over,
                      label: 'Je reformule',
                      onTap: onReformulate,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              // Bouton 👍 : fermeture manuelle si l'auto-détection ne
              // s'est pas déclenchée (ex. réponse donnée très brièvement).
              SizedBox(
                width: double.infinity,
                child: FilledButton.icon(
                  onPressed: onDismiss,
                  style: FilledButton.styleFrom(
                    backgroundColor: Colors.amber.shade700,
                    padding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                  icon: const Text('👍', style: TextStyle(fontSize: 18)),
                  label: const Text('J\'ai répondu'),
                ),
              ),
            ],
          ),
        ),
        ),
      ),
    );
  }
}

class _SheetAction extends StatelessWidget {
  const _SheetAction({required this.icon, required this.label, this.onTap});
  final IconData icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final cs = Theme.of(context).colorScheme;
    final enabled = onTap != null;
    return Material(
      color: Theme.of(context).cardColor,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: Theme.of(context).dividerColor),
          ),
          child: Column(
            children: [
              Icon(icon, size: 20, color: enabled ? cs.primary : Colors.grey),
              const SizedBox(height: 4),
              Text(label,
                  style: TextStyle(
                      fontSize: 11, color: enabled ? null : Colors.grey)),
            ],
          ),
        ),
      ),
    );
  }
}

class SouffleurCard extends StatelessWidget {
  const SouffleurCard({
    super.key,
    required this.question,
    required this.answerShort,
    required this.answerLong,
    required this.showLong,
    required this.loading,
    required this.onClose,
    this.onToggle,
    this.onRetry,
    this.similarPast,
    this.sources = const [],
    this.uncertain = false,
    this.onViewSource,
  });
  final String question;
  final String? answerShort;
  final String? answerLong;
  final bool showLong;
  final bool loading;
  final VoidCallback onClose;
  final VoidCallback? onToggle; // null si une seule version a un sens
  final VoidCallback? onRetry;
  final SouffleurExchange? similarPast; // question similaire déjà posée
  final List<String> sources; // sections de la base utilisées
  final bool uncertain; // l'IA n'est pas sûre d'avoir capté une vraie question
  final void Function(String title)? onViewSource;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.fromLTRB(10, 8, 10, 0),
      padding: const EdgeInsets.fromLTRB(14, 10, 6, 12),
      decoration: BoxDecoration(
        color: Colors.amber.shade50,
        border: Border.all(
          color: uncertain ? Colors.orange.shade700 : Colors.amber.shade400,
          width: uncertain ? 2 : 1,
        ),
        borderRadius: BorderRadius.circular(14),
      ),
      child: DefaultTextStyle.merge(
      style: const TextStyle(color: Colors.black87),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(Icons.lightbulb, color: Colors.amber),
              const SizedBox(width: 6),
              const Expanded(
                child: Text(
                  'Souffleur',
                  style: TextStyle(fontWeight: FontWeight.w700, fontSize: 15),
                ),
              ),
              if (onRetry != null)
                IconButton(
                  tooltip: 'Régénérer',
                  icon: const Icon(Icons.refresh, size: 20),
                  onPressed: onRetry,
                ),
              IconButton(
                tooltip: 'Fermer',
                icon: const Icon(Icons.close, size: 20),
                onPressed: onClose,
              ),
            ],
          ),
          Text(
            '« $question »',
            maxLines: 3,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              fontSize: 13,
              fontStyle: FontStyle.italic,
              color: Colors.grey.shade700,
            ),
          ),
          if (uncertain)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Row(
                children: [
                  Icon(Icons.warning_amber_rounded,
                      size: 14, color: Colors.orange.shade800),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Text(
                      'Pas sûr d\'avoir capté une vraie question — voici ce que j\'ai entendu.',
                      style: TextStyle(
                          fontSize: 12, color: Colors.orange.shade800),
                    ),
                  ),
                ],
              ),
            ),
          if (similarPast != null)
            Padding(
              padding: const EdgeInsets.only(top: 4),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('📌 ', style: TextStyle(fontSize: 12)),
                  Expanded(
                    child: Text(
                      'Question similaire déjà posée (${similarPast!.date}) : « ${similarPast!.answer} »',
                      style: TextStyle(
                          fontSize: 12,
                          fontStyle: FontStyle.italic,
                          color: Colors.brown.shade600),
                    ),
                  ),
                ],
              ),
            ),
          const SizedBox(height: 8),
          if (loading)
            const Row(
              children: [
                SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
                SizedBox(width: 10),
                Text('Je prépare ta réponse…'),
              ],
            )
          else ...[
            ConstrainedBox(
              constraints: const BoxConstraints(maxHeight: 220),
              child: SingleChildScrollView(
                child: AnimatedSwitcher(
                  duration: const Duration(milliseconds: 220),
                  transitionBuilder: (child, anim) => SizeTransition(
                    sizeFactor: anim,
                    alignment: Alignment.topCenter,
                    child: FadeTransition(opacity: anim, child: child),
                  ),
                  child: SelectableText(
                    (showLong ? answerLong : answerShort) ?? '',
                    key: ValueKey(showLong),
                    style: const TextStyle(fontSize: 18, height: 1.4),
                  ),
                ),
              ),
            ),
            if (onToggle != null)
              Padding(
                padding: const EdgeInsets.only(top: 6),
                child: GestureDetector(
                  onTap: onToggle,
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(
                          showLong
                              ? Icons.short_text
                              : Icons.notes,
                          size: 16,
                          color: Colors.amber.shade800),
                      const SizedBox(width: 4),
                      Text(
                        showLong ? 'Voir la version courte' : 'Voir plus de détails',
                        style: TextStyle(
                            fontSize: 13,
                            color: Colors.amber.shade800,
                            fontWeight: FontWeight.w600),
                      ),
                    ],
                  ),
                ),
              ),
            if (sources.isNotEmpty)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: Wrap(
                  spacing: 6,
                  runSpacing: 4,
                  children: sources
                      .map((s) => ActionChip(
                            avatar: const Icon(Icons.menu_book, size: 14),
                            label: Text(s, style: const TextStyle(fontSize: 11)),
                            visualDensity: VisualDensity.compact,
                            onPressed: onViewSource == null
                                ? null
                                : () => onViewSource!(s),
                          ))
                      .toList(),
                ),
              ),
          ],
        ],
      ),
      ),
    );
  }
}

class EntryBubble extends StatelessWidget {
  const EntryBubble({
    super.key,
    required this.entry,
    required this.name,
    this.showTr = true,
    this.onTapName,
    this.onLongPress,
    this.onMarkMe,
  });
  final Entry entry;
  final String name;
  final bool showTr;
  final VoidCallback? onTapName;
  final VoidCallback? onLongPress;
  // Raccourci rapide (un seul tap sur l'avatar, sans dialogue) pour corriger
  // une mauvaise reconnaissance de voix pendant que la réunion continue.
  final VoidCallback? onMarkMe;

  @override
  Widget build(BuildContext context) {
    final c = speakerColor(entry.speaker);
    final initial = name.isEmpty ? '?' : name.characters.first.toUpperCase();
    return GestureDetector(
      onLongPress: onLongPress,
      child: Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            GestureDetector(
              onTap: onMarkMe,
              onLongPress: onTapName,
              child: CircleAvatar(
                radius: 18,
                backgroundColor: c,
                child: Text(
                  initial,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ),
            const SizedBox(width: 10),
            Expanded(
              child: Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: c.withValues(alpha: 0.08),
                  border: Border.all(color: c.withValues(alpha: 0.3)),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    GestureDetector(
                      onTap: onTapName,
                      child: Text(
                        '$name · ${entry.time}',
                        style: TextStyle(
                          color: c,
                          fontWeight: FontWeight.w600,
                          fontSize: 13,
                        ),
                      ),
                    ),
                    const SizedBox(height: 4),
                    Text(
                      entry.text,
                      style: TextStyle(
                        fontSize: 16,
                        fontWeight:
                            entry.flagged ? FontWeight.bold : FontWeight.normal,
                        color: entry.flagged ? Colors.amber.shade900 : null,
                        decoration: entry.flagged
                            ? TextDecoration.underline
                            : entry.lowConfidence
                                ? TextDecoration.underline
                                : TextDecoration.none,
                        decorationStyle: entry.flagged
                            ? TextDecorationStyle.solid
                            : TextDecorationStyle.dotted,
                        decorationColor: entry.flagged
                            ? Colors.amber.shade900
                            : Colors.deepOrange.shade300,
                      ),
                    ),
                    if (showTr &&
                        entry.tr != null &&
                        entry.tr!.trim().isNotEmpty)
                      Padding(
                        padding: const EdgeInsets.only(top: 6),
                        child: Text(
                          entry.tr!,
                          style: TextStyle(
                            fontSize: 15,
                            fontStyle: FontStyle.italic,
                            color: Colors.grey.shade700,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ---------- Historique ----------

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key, required this.onCopy});
  final void Function(String) onCopy;

  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  List<Meeting>? _meetings;
  String _q = '';

  @override
  void initState() {
    super.initState();
    _reload();
  }

  Future<void> _reload() async {
    final m = await Store.load();
    setState(() => _meetings = m);
  }

  Future<void> _rename(Meeting m) async {
    final ctrl = TextEditingController(text: m.customTitle ?? '');
    final t = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Nom de la réunion'),
        content: TextField(controller: ctrl, autofocus: true),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
              child: const Text('OK')),
        ],
      ),
    );
    if (t == null) return;
    m.customTitle = t.isEmpty ? null : t;
    await Store.save(m);
    _reload();
  }

  Future<void> _delete(Meeting m) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Supprimer « ${m.title} » ?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Annuler')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Supprimer')),
        ],
      ),
    );
    if (ok != true) return;
    await Store.delete(m.id);
    _reload();
  }

  bool _match(Meeting m) {
    if (_q.isEmpty) return true;
    final q = _q.toLowerCase();
    return m.title.toLowerCase().contains(q) ||
        (m.summary ?? '').toLowerCase().contains(q) ||
        m.entries.any((e) =>
            e.text.toLowerCase().contains(q) ||
            m.nameOf(e.speaker).toLowerCase().contains(q));
  }

  @override
  Widget build(BuildContext context) {
    final all = _meetings;
    final meetings = all?.where(_match).toList();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Historique'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(60),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
            child: TextField(
              onChanged: (v) => setState(() => _q = v.trim()),
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                hintText: 'Rechercher (mot, personne, sujet…)',
                border: OutlineInputBorder(),
                isDense: true,
              ),
            ),
          ),
        ),
      ),
      body: meetings == null
          ? const Center(child: CircularProgressIndicator())
          : meetings.isEmpty
          ? Center(child: Text(_q.isEmpty ? 'Aucune réunion enregistrée.' : 'Aucun résultat.'))
          : ListView.builder(
              itemCount: meetings.length,
              itemBuilder: (_, i) {
                final m = meetings[i];
                final speakers = m.entries.map((e) => e.speaker).toSet();
                final shown = _q.isEmpty
                    ? m.entries
                    : m.entries
                        .where((e) => e.text.toLowerCase().contains(_q.toLowerCase()))
                        .toList();
                final open = m.actions.where((a) => !a.done).length;
                return ExpansionTile(
                  title: Text(m.title),
                  subtitle: Text(
                    '${m.dateLabel} · ${speakers.length} personne(s) · '
                    '${m.entries.length} interventions'
                    '${m.actions.isEmpty ? '' : ' · $open action(s) à faire'}',
                  ),
                  trailing: m.entries.isEmpty
                      ? null
                      : Icon(
                          m.corrected
                              ? Icons.check_circle
                              : Icons.warning_amber_rounded,
                          size: 18,
                          color: m.corrected ? Colors.green : Colors.orange.shade700,
                        ),
                  children: [
                    Wrap(
                      spacing: 4,
                      children: [
                        TextButton.icon(
                          icon: const Icon(Icons.edit),
                          label: const Text('Renommer'),
                          onPressed: () => _rename(m),
                        ),
                        if (m.summary != null)
                          TextButton.icon(
                            icon: const Icon(Icons.summarize),
                            label: const Text('Résumé'),
                            onPressed: () async {
                              await Navigator.of(context).push(MaterialPageRoute(
                                  builder: (_) => SummaryScreen(meeting: m)));
                              _reload();
                            },
                          ),
                        TextButton.icon(
                          icon: const Icon(Icons.copy),
                          label: const Text('Copier'),
                          onPressed: () => widget.onCopy(m.asMarkdown()),
                        ),
                        TextButton.icon(
                          icon: const Icon(Icons.delete_outline),
                          label: const Text('Supprimer'),
                          onPressed: () => _delete(m),
                        ),
                      ],
                    ),
                    Padding(
                      padding: const EdgeInsets.symmetric(horizontal: 12),
                      child: Column(
                        children: [
                          for (final e in shown)
                            EntryBubble(entry: e, name: m.nameOf(e.speaker)),
                        ],
                      ),
                    ),
                  ],
                );
              },
            ),
    );
  }
}

// ---------- Écran liste des enregistrements audio ----------

class RecordingsScreen extends StatefulWidget {
  const RecordingsScreen({super.key});

  @override
  State<RecordingsScreen> createState() => _RecordingsScreenState();
}

class _RecordingsScreenState extends State<RecordingsScreen> {
  List<Meeting>? _recordings;
  AudioPlayer? _player;
  String? _playingId;
  bool _playing = false;
  StreamSubscription<PlayerState>? _playerStateSub;
  StreamSubscription<void>? _playerCompleteSub;

  @override
  void initState() {
    super.initState();
    _reload();
  }

  @override
  void dispose() {
    _playerStateSub?.cancel();
    _playerCompleteSub?.cancel();
    _player?.dispose();
    super.dispose();
  }

  Future<void> _reload() async {
    final all = await Store.load();
    final withAudio = all.where((m) => m.recordingPath != null).toList();
    // Ne garde que les fichiers encore présents (au cas où supprimés à la main).
    final existing = <Meeting>[];
    for (final m in withAudio) {
      if (await File(m.recordingPath!).exists()) existing.add(m);
    }
    if (mounted) setState(() => _recordings = existing);
  }

  Future<void> _toggle(Meeting m) async {
    _player ??= AudioPlayer();
    _playerStateSub ??= _player!.onPlayerStateChanged.listen((s) {
      if (mounted) setState(() => _playing = s == PlayerState.playing);
    });
    _playerCompleteSub ??= _player!.onPlayerComplete.listen((_) {
      if (mounted) {
        setState(() {
          _playing = false;
          _playingId = null;
        });
      }
    });
    try {
      if (_playingId == m.id && _playing) {
        await _player!.pause();
        return;
      }
      if (_playingId == m.id && _player!.state == PlayerState.paused) {
        await _player!.resume();
        return;
      }
      await _player!.play(DeviceFileSource(m.recordingPath!));
      if (mounted) setState(() => _playingId = m.id);
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Lecture impossible : $err')));
      }
    }
  }

  Future<void> _stop() async {
    try {
      await _player?.stop();
    } catch (_) {}
    if (mounted) {
      setState(() {
        _playing = false;
        _playingId = null;
      });
    }
  }

  Future<void> _delete(Meeting m) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Supprimer l\'enregistrement audio ?'),
        content: const Text(
            'Le compte rendu et la transcription restent intacts ; seul le fichier audio est supprimé.'),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx, false),
              child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, true),
              child: const Text('Supprimer')),
        ],
      ),
    );
    if (ok != true) return;
    if (_playingId == m.id) await _stop();
    try {
      final f = File(m.recordingPath!);
      if (await f.exists()) await f.delete();
    } catch (_) {}
    m.recordingPath = null;
    m.recordingStartedAt = null;
    await Store.save(m);
    _reload();
  }

  @override
  Widget build(BuildContext context) {
    final recordings = _recordings;
    return Scaffold(
      appBar: AppBar(title: const Text('Enregistrements audio')),
      body: recordings == null
          ? const Center(child: CircularProgressIndicator())
          : recordings.isEmpty
          ? const Center(child: Text('Aucun enregistrement audio gardé.'))
          : ListView.builder(
              itemCount: recordings.length,
              itemBuilder: (_, i) {
                final m = recordings[i];
                final isCurrent = _playingId == m.id;
                return ListTile(
                  leading: Icon(
                      isCurrent && _playing ? Icons.graphic_eq : Icons.audiotrack),
                  title: Text(m.title, overflow: TextOverflow.ellipsis),
                  subtitle: Text(m.dateLabel),
                  onTap: () async {
                    await Navigator.of(context).push(MaterialPageRoute(
                        builder: (_) => SummaryScreen(meeting: m)));
                    _reload();
                  },
                  trailing: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      IconButton(
                        tooltip: isCurrent && _playing ? 'Pause' : 'Écouter',
                        icon: Icon(
                            isCurrent && _playing ? Icons.pause : Icons.play_arrow),
                        onPressed: () => _toggle(m),
                      ),
                      if (isCurrent)
                        IconButton(
                          tooltip: 'Arrêter',
                          icon: const Icon(Icons.stop),
                          onPressed: _stop,
                        ),
                      IconButton(
                        tooltip: 'Supprimer l\'enregistrement',
                        icon: const Icon(Icons.delete_outline),
                        onPressed: () => _delete(m),
                      ),
                    ],
                  ),
                );
              },
            ),
    );
  }
}

// ---------- Parcours de fin de réunion (renommer + relire) ----------
//
// Étape du parcours de A à Z : déclenché avant la génération du résumé
// (voir _summarize()), enchaîne deux étapes « passables » (jamais
// bloquantes) avant de rendre la main pour la suite — confirmer/corriger
// les noms des intervenants, puis relire les passages incertains (réutilise
// LowConfidenceReviewScreen tel quel). Marque la réunion « corrigée » à la
// fin, pour le badge affiché dans la liste des réunions.
class MeetingFinalizeScreen extends StatefulWidget {
  const MeetingFinalizeScreen({super.key, required this.meeting});
  final Meeting meeting;

  @override
  State<MeetingFinalizeScreen> createState() => _MeetingFinalizeScreenState();
}

class _MeetingFinalizeScreenState extends State<MeetingFinalizeScreen> {
  int _step = 0;
  late final Map<int, TextEditingController> _nameCtrls;
  late final List<int> _speakers;

  Meeting get m => widget.meeting;

  @override
  void initState() {
    super.initState();
    _speakers = m.entries.map((e) => e.speaker).toSet().toList()..sort();
    _nameCtrls = {
      for (final s in _speakers)
        s: TextEditingController(text: m.names[s] ?? ''),
    };
  }

  @override
  void dispose() {
    for (final c in _nameCtrls.values) {
      c.dispose();
    }
    super.dispose();
  }

  void _saveNames() {
    for (final s in _speakers) {
      final name = _nameCtrls[s]!.text.trim();
      if (name.isEmpty) {
        m.names.remove(s);
      } else {
        m.names[s] = name;
      }
    }
    Store.save(m);
  }

  Future<void> _finish() async {
    m.corrected = true;
    await Store.save(m);
    if (mounted) Navigator.of(context).pop();
  }

  @override
  Widget build(BuildContext context) {
    final lowConf = m.entries.where((e) => e.lowConfidence).toList();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Finaliser la réunion'),
        automaticallyImplyLeading: false,
        actions: [
          TextButton(
            onPressed: _finish,
            child: const Text('Terminer sans corriger'),
          ),
        ],
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              LinearProgressIndicator(value: (_step + 1) / 3),
              const SizedBox(height: 16),
              Expanded(
                child: _step == 0
                    ? _buildRenameStep()
                    : _step == 1
                        ? _buildLowConfidenceStep(lowConf)
                        : _buildDoneStep(),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildRenameStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Qui est qui ?', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 4),
        const Text(
            'Confirme ou corrige le nom de chaque intervenant détecté pendant '
            'la réunion.'),
        const SizedBox(height: 16),
        Expanded(
          child: ListView(
            children: [
              for (final s in _speakers)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: TextField(
                    controller: _nameCtrls[s],
                    decoration: InputDecoration(
                      labelText: 'Personne ${s + 1}',
                      hintText: 'Ex. : Paul, Moi, Client',
                      border: const OutlineInputBorder(),
                    ),
                  ),
                ),
            ],
          ),
        ),
        Row(
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            FilledButton(
              onPressed: () {
                _saveNames();
                setState(() => _step = 1);
              },
              child: const Text('Suivant'),
            ),
          ],
        ),
      ],
    );
  }

  Widget _buildLowConfidenceStep(List<Entry> lowConf) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('Passages incertains', style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 4),
        Text(lowConf.isEmpty
            ? 'Aucun passage à faible confiance détecté — rien à relire.'
            : '${lowConf.length} passage(s) ont été transcrits avec une '
                'confiance faible (micro coupé, voix superposées...). Les '
                'relire évite de garder une erreur dans le compte rendu.'),
        const Spacer(),
        Row(
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            if (lowConf.isNotEmpty) ...[
              TextButton(
                onPressed: () => setState(() => _step = 2),
                child: const Text('Passer'),
              ),
              const SizedBox(width: 8),
              FilledButton.icon(
                icon: const Icon(Icons.spellcheck),
                label: const Text('Relire maintenant'),
                onPressed: () async {
                  await Navigator.of(context).push(MaterialPageRoute(
                      builder: (_) => LowConfidenceReviewScreen(meeting: m)));
                  if (mounted) setState(() => _step = 2);
                },
              ),
            ] else
              FilledButton(
                onPressed: () => setState(() => _step = 2),
                child: const Text('Suivant'),
              ),
          ],
        ),
      ],
    );
  }

  Widget _buildDoneStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        const Icon(Icons.check_circle_outline, size: 48),
        const SizedBox(height: 12),
        Text('Prêt à générer le résumé',
            style: Theme.of(context).textTheme.headlineSmall),
        const SizedBox(height: 4),
        const Text(
            'Les noms sont à jour et les passages incertains ont été traités. '
            'Le résumé, les décisions et les actions vont être générés.'),
        const SizedBox(height: 24),
        FilledButton(
          onPressed: _finish,
          child: const Text('Générer le résumé'),
        ),
      ],
    );
  }
}

// ---------- Écran résumé + actions ----------

class SummaryScreen extends StatefulWidget {
  const SummaryScreen({super.key, required this.meeting});
  final Meeting meeting;

  @override
  State<SummaryScreen> createState() => _SummaryScreenState();
}

class _SummaryScreenState extends State<SummaryScreen> {
  Meeting get m => widget.meeting;
  List<String> _unknownTerms = [];

  // Lecture de l'enregistrement audio (play/pause/stop/vitesse).
  AudioPlayer? _player;
  bool _playing = false;
  double _playbackRate = 1.0;
  static const _playbackRates = [1.0, 1.5, 2.0];
  StreamSubscription<PlayerState>? _playerStateSub;
  StreamSubscription<void>? _playerCompleteSub;

  @override
  void initState() {
    super.initState();
    _loadUnknownTerms();
  }

  @override
  void dispose() {
    _playerStateSub?.cancel();
    _playerCompleteSub?.cancel();
    _player?.dispose();
    super.dispose();
  }

  Future<void> _togglePlay() async {
    if (m.recordingPath == null) return;
    _player ??= AudioPlayer();
    _playerStateSub ??= _player!.onPlayerStateChanged.listen((s) {
      if (mounted) setState(() => _playing = s == PlayerState.playing);
    });
    _playerCompleteSub ??= _player!.onPlayerComplete.listen((_) {
      if (mounted) setState(() => _playing = false);
    });
    try {
      if (_playing) {
        await _player!.pause();
      } else if (_player!.state == PlayerState.paused) {
        await _player!.resume();
      } else {
        await _player!.play(DeviceFileSource(m.recordingPath!));
        await _player!.setPlaybackRate(_playbackRate);
      }
    } catch (err) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('Lecture impossible : $err')));
      }
    }
  }

  Future<void> _stopPlay() async {
    try {
      await _player?.stop();
    } catch (_) {}
    if (mounted) setState(() => _playing = false);
  }

  Future<void> _cyclePlaybackRate() async {
    final i = _playbackRates.indexOf(_playbackRate);
    final next = _playbackRates[(i + 1) % _playbackRates.length];
    try {
      await _player?.setPlaybackRate(next);
    } catch (_) {
      // Pas grave si le lecteur n'est pas encore initialisé : la vitesse
      // sera quand même appliquée au prochain _togglePlay.
    }
    if (mounted) setState(() => _playbackRate = next);
  }

  // Affiche l'emplacement exact du fichier audio, avec de quoi le copier ou
  // l'ouvrir dans une autre application (pas de "lien vers le fichier" tel
  // quel sous Android, mais c'est l'équivalent pratique).
  Future<void> _showRecordingLocation() async {
    final path = m.recordingPath;
    if (path == null) return;
    final size = await File(path).exists()
        ? await File(path).length()
        : null;
    if (!mounted) return;
    await showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Fichier audio'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            SelectableText(path, style: const TextStyle(fontSize: 13)),
            if (size != null) ...[
              const SizedBox(height: 8),
              Text('${(size / (1024 * 1024)).toStringAsFixed(1)} Mo'),
            ],
          ],
        ),
        actions: [
          TextButton(
            onPressed: () {
              Clipboard.setData(ClipboardData(text: path));
              ScaffoldMessenger.of(ctx).showSnackBar(
                  const SnackBar(content: Text('Chemin copié.')));
            },
            child: const Text('Copier le chemin'),
          ),
          TextButton(
            onPressed: () async {
              Navigator.pop(ctx);
              try {
                await _recordingServiceChannel
                    .invokeMethod('openFile', {'path': path});
              } catch (err) {
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                      SnackBar(content: Text('Ouverture impossible : $err')));
                }
              }
            },
            child: const Text('Ouvrir le fichier'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              SharePlus.instance.share(ShareParams(
                files: [XFile(path)],
                subject: m.title,
              ));
            },
            child: const Text('Partager'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Fermer'),
          ),
        ],
      ),
    );
  }

  Future<void> _loadUnknownTerms() async {
    final kb = m.daijour
        ? await loadKbWithGlossary(
            custom: await Store.customKb(), drive: await Store.driveKb())
        : '';
    final gloss = await Store.glossary();
    if (!mounted) return;
    setState(() => _unknownTerms = detectUnknownTerms(m, kb, gloss));
  }

  Future<void> _defineTerm(String term) async {
    final ctrl = TextEditingController();
    final def = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Définir « $term »'),
        content: TextField(
          controller: ctrl,
          autofocus: true,
          decoration:
              const InputDecoration(hintText: 'Courte définition (1 ligne)'),
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Ignorer')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
              child: const Text('Ajouter')),
        ],
      ),
    );
    if (def == null || def.isEmpty) return;
    await Store.addToGlossary(term, def);
    if (mounted) setState(() => _unknownTerms.remove(term));
    final url = await driveUrl();
    if (url.isEmpty) return;
    try {
      final map = await Store.glossary();
      await uploadTextToDrive(url, _glossaryDriveFileName, glossaryToText(map));
    } catch (_) {
      // Pas grave : repart au prochain correctif ou sync.
    }
  }

  String _claudeText() =>
      'Voici le compte rendu d\'une réunion enregistrée par mon app Souffleur. '
      'Intègre ces informations à ce projet et dis-moi ce qui change.\n\n'
      '${m.asMarkdown()}';

  @override
  Widget build(BuildContext context) {
    final lowConf = m.entries.where((e) => e.lowConfidence).toList();
    return Scaffold(
      appBar: AppBar(
        title: Text(m.title, overflow: TextOverflow.ellipsis),
        actions: [
          if (lowConf.isNotEmpty)
            IconButton(
              tooltip: 'Relire les mots incertains (${lowConf.length})',
              icon: const Icon(Icons.spellcheck),
              onPressed: () async {
                await Navigator.of(context).push(MaterialPageRoute(
                    builder: (_) => LowConfidenceReviewScreen(meeting: m)));
                setState(() {});
              },
            ),
          IconButton(
            tooltip: 'Copier pour Claude',
            icon: const Icon(Icons.copy),
            onPressed: () {
              Clipboard.setData(ClipboardData(text: _claudeText()));
              ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                  content: Text('Copié : colle-le dans ton projet Claude.')));
            },
          ),
          IconButton(
            tooltip: 'Partager',
            icon: const Icon(Icons.share),
            onPressed: () => SharePlus.instance
                .share(ShareParams(text: _claudeText(), subject: m.title)),
          ),
          if (m.recordingPath != null) ...[
            IconButton(
              tooltip: _playing ? 'Mettre en pause' : 'Écouter l\'enregistrement',
              icon: Icon(_playing ? Icons.pause : Icons.play_arrow),
              onPressed: _togglePlay,
            ),
            IconButton(
              tooltip: 'Arrêter la lecture',
              icon: const Icon(Icons.stop),
              onPressed: _stopPlay,
            ),
            IconButton(
              tooltip: 'Vitesse de lecture : ${_playbackRate}x (toucher pour changer)',
              icon: Text(
                '${_playbackRate}x',
                style: const TextStyle(fontWeight: FontWeight.bold),
              ),
              onPressed: _cyclePlaybackRate,
            ),
            IconButton(
              tooltip: 'Où se trouve le fichier audio',
              icon: const Icon(Icons.folder_open),
              onPressed: _showRecordingLocation,
            ),
            IconButton(
              tooltip: 'Supprimer l\'enregistrement audio',
              icon: const Icon(Icons.delete_outline),
              onPressed: () async {
                final ok = await showDialog<bool>(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    title: const Text('Supprimer l\'enregistrement audio ?'),
                    content: const Text(
                        'Le compte rendu et la transcription restent intacts ; seul le fichier audio est supprimé.'),
                    actions: [
                      TextButton(
                          onPressed: () => Navigator.pop(ctx, false),
                          child: const Text('Annuler')),
                      FilledButton(
                          onPressed: () => Navigator.pop(ctx, true),
                          child: const Text('Supprimer')),
                    ],
                  ),
                );
                if (ok != true) return;
                await _stopPlay();
                try {
                  final f = File(m.recordingPath!);
                  if (await f.exists()) await f.delete();
                } catch (_) {}
                setState(() {
                  m.recordingPath = null;
                  m.recordingStartedAt = null;
                });
                await Store.save(m);
              },
            ),
          ],
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SelectableText(m.summary ?? '',
              style: const TextStyle(fontSize: 16, height: 1.5)),
          if (_unknownTerms.isNotEmpty) ...[
            const SizedBox(height: 16),
            const Text('TERMES À CLARIFIER',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 4,
              children: [
                for (final t in _unknownTerms)
                  ActionChip(
                    avatar: const Icon(Icons.help_outline, size: 16),
                    label: Text(t),
                    onPressed: () => _defineTerm(t),
                  ),
              ],
            ),
          ],
          if (m.decisions.isNotEmpty) ...[
            const SizedBox(height: 16),
            const Text('DÉCISIONS',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            for (final d in m.decisions)
              Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('✓ ', style: TextStyle(color: Colors.green)),
                    Expanded(
                        child: Text(d, style: const TextStyle(fontSize: 15))),
                  ],
                ),
              ),
          ],
          const SizedBox(height: 16),
          const Text('ACTIONS',
              style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
          if (m.actions.isEmpty) const Text('Aucune action détectée.'),
          for (final a in m.actions)
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              controlAffinity: ListTileControlAffinity.leading,
              value: a.done,
              title: Text(a.text,
                  style: TextStyle(
                      decoration: a.done ? TextDecoration.lineThrough : null)),
              onChanged: (v) async {
                setState(() => a.done = v ?? false);
                await Store.save(m);
              },
            ),
          if (m.entries.isNotEmpty) ...[
            const SizedBox(height: 24),
            const Divider(),
            const SizedBox(height: 8),
            const Text('TRANSCRIPTION',
                style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
            const SizedBox(height: 8),
            for (final e in m.entries)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: RichText(
                  text: TextSpan(
                    style: DefaultTextStyle.of(context).style.copyWith(
                        fontSize: 14,
                        color: e.lowConfidence ? Colors.orange.shade800 : null),
                    children: [
                      TextSpan(
                        text: '${m.nameOf(e.speaker)} · ',
                        style: const TextStyle(fontWeight: FontWeight.w700),
                      ),
                      TextSpan(text: e.text),
                    ],
                  ),
                ),
              ),
          ],
        ],
      ),
    );
  }
}

// Relecture groupée des passages signalés comme incertains (confiance
// Deepgram faible), pour les corriger en lot en fin de réunion plutôt
// qu'un par un pendant que ça parle.
class LowConfidenceReviewScreen extends StatefulWidget {
  const LowConfidenceReviewScreen({super.key, required this.meeting});
  final Meeting meeting;

  @override
  State<LowConfidenceReviewScreen> createState() =>
      _LowConfidenceReviewScreenState();
}

class _LowConfidenceReviewScreenState extends State<LowConfidenceReviewScreen> {
  Meeting get m => widget.meeting;
  late List<Entry> _entries;
  final Map<Entry, String> _suggestions = {};
  bool _batchRunning = false;
  int _batchDone = 0;

  @override
  void initState() {
    super.initState();
    _entries = m.entries.where((e) => e.lowConfidence).toList();
  }

  Future<void> _applyText(Entry e, String newText) async {
    // Les mots nouveaux de la correction nourrissent le dictionnaire
    // personnel, comme une correction au fil de l'eau.
    final oldWords = e.text.toLowerCase().split(RegExp(r'\W+')).toSet();
    var dictChanged = false;
    for (final w in newText.split(RegExp(r'\s+'))) {
      final clean = w.trim();
      if (clean.length > 2 && !oldWords.contains(clean.toLowerCase())) {
        if (await Store.addToCustomDict(clean)) dictChanged = true;
      }
    }
    setState(() {
      e.text = newText;
      e.lowConfidence = false;
      _entries.remove(e);
      _suggestions.remove(e);
    });
    await Store.save(m);
    final url = await driveUrl();
    if (url.isNotEmpty) {
      // Sans ça, une correction faite après la fin de l'écoute (ce qui est
      // le cas typique ici) ne repartait jamais vers le Drive : le fichier
      // là-bas gardait l'ancien texte mal transcrit, même si la copie
      // locale, elle, était corrigée.
      try {
        await uploadMeeting(url, m);
      } catch (_) {
        // Pas bloquant : la correction reste appliquée localement, on
        // réessaiera au prochain envoi (résumé, renommage...).
      }
      if (dictChanged) {
        try {
          final words = await Store.customDict();
          await uploadTextToDrive(url, _dictDriveFileName, words.join(','));
        } catch (_) {}
      }
    }
  }

  Future<void> _edit(Entry e) async {
    final ctrl = TextEditingController(text: e.text);
    final newText = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(m.nameOf(e.speaker)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (m.recordingPath != null)
              Align(
                alignment: Alignment.centerLeft,
                child: TextButton.icon(
                  onPressed: () => playMeetingSnippet(ctx, m, e),
                  icon: const Icon(Icons.volume_up, size: 18),
                  label: const Text('Écouter ce passage'),
                ),
              ),
            TextField(controller: ctrl, autofocus: true, maxLines: null),
          ],
        ),
        actions: [
          TextButton(
              onPressed: () => Navigator.pop(ctx), child: const Text('Annuler')),
          FilledButton(
              onPressed: () => Navigator.pop(ctx, ctrl.text.trim()),
              child: const Text('Valider')),
        ],
      ),
    );
    if (newText == null || newText.isEmpty || newText == e.text) return;
    await _applyText(e, newText);
  }

  // Renvoie chaque passage incertain au mode « fichier » de Deepgram (plus
  // précis qu'en direct), et propose la correction pour validation.
  Future<void> _runSecondPass() async {
    if (m.recordingPath == null) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
          content: Text('Pas d\'enregistrement audio pour cette réunion.')));
      return;
    }
    setState(() {
      _batchRunning = true;
      _batchDone = 0;
    });
    for (final e in List<Entry>.from(_entries)) {
      try {
        final suggestion = await reTranscribeSegment(m, e);
        if (suggestion != null &&
            suggestion.trim().toLowerCase() != e.text.trim().toLowerCase()) {
          if (mounted) setState(() => _suggestions[e] = suggestion);
        }
      } catch (_) {
        // On continue avec les autres passages même si celui-ci échoue.
      }
      if (mounted) setState(() => _batchDone++);
    }
    if (mounted) setState(() => _batchRunning = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Mots incertains à relire'),
        actions: [
          if (_entries.isNotEmpty)
            IconButton(
              tooltip: 'Relancer la reconnaissance en différé',
              icon: _batchRunning
                  ? const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.auto_fix_high),
              onPressed:
                  (_batchRunning || m.recordingPath == null) ? null : _runSecondPass,
            ),
        ],
      ),
      body: Column(
        children: [
          if (_batchRunning)
            Padding(
              padding: const EdgeInsets.all(8),
              child: Text('Analyse $_batchDone/${_entries.length}…'),
            ),
          Expanded(
            child: _entries.isEmpty
                ? const Center(child: Text('Tout est relu !'))
                : ListView.separated(
                    padding: const EdgeInsets.all(12),
                    itemCount: _entries.length,
                    separatorBuilder: (_, _) => const Divider(height: 1),
                    itemBuilder: (_, i) {
                      final e = _entries[i];
                      final suggestion = _suggestions[e];
                      return ListTile(
                        title: Text(e.text),
                        subtitle: suggestion == null
                            ? Text(m.nameOf(e.speaker))
                            : Text(
                                '${m.nameOf(e.speaker)} · suggestion : « $suggestion »',
                                style: TextStyle(
                                    color: Colors.teal.shade700,
                                    fontWeight: FontWeight.w600),
                              ),
                        trailing: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            if (m.recordingPath != null)
                              IconButton(
                                tooltip: 'Écouter',
                                icon: const Icon(Icons.volume_up),
                                onPressed: () =>
                                    playMeetingSnippet(context, m, e),
                              ),
                            if (suggestion != null)
                              IconButton(
                                tooltip: 'Appliquer la suggestion',
                                icon: const Icon(Icons.check_circle,
                                    color: Colors.teal),
                                onPressed: () => _applyText(e, suggestion),
                              ),
                            IconButton(
                                icon: const Icon(Icons.edit),
                                onPressed: () => _edit(e)),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}

// ---------- Écran texte (fiche de préparation) ----------

class TextScreen extends StatelessWidget {
  const TextScreen({super.key, required this.title, required this.future});
  final String title;
  final Future<String> future;

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<String>(
      future: future,
      builder: (context, snap) {
        final text = snap.data ?? '';
        return Scaffold(
          appBar: AppBar(
            title: Text(title),
            actions: [
              if (snap.hasData)
                IconButton(
                  tooltip: 'Copier',
                  icon: const Icon(Icons.copy),
                  onPressed: () {
                    Clipboard.setData(ClipboardData(text: text));
                    ScaffoldMessenger.of(context)
                        .showSnackBar(const SnackBar(content: Text('Copié')));
                  },
                ),
            ],
          ),
          body: snap.connectionState != ConnectionState.done
              ? const Center(
                  child: Column(mainAxisSize: MainAxisSize.min, children: [
                  CircularProgressIndicator(),
                  SizedBox(height: 12),
                  Text('Je prépare ta fiche…'),
                ]))
              : snap.hasError
                  ? Padding(
                      padding: const EdgeInsets.all(16),
                      child: Text('Impossible de préparer la fiche : ${snap.error}'))
                  : SingleChildScrollView(
                      padding: const EdgeInsets.all(16),
                      child: SelectableText(text,
                          style: const TextStyle(fontSize: 16, height: 1.5)),
                    ),
        );
      },
    );
  }
}

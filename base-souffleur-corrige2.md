\# Base de connaissances — Souffleur de réunion  
\# Mohamed Ayadi — Train DAIJOUR (Orange Business)  
  
Version du 27/11/2026.  
Partie 1 sur 6 : qui je suis, sujets, personnes, lexique.  
Les rapports d'audit v4 complets sont dans base-souffleur-2.md (Catwoman), base-souffleur-3.md (Captain Britain), base-souffleur-4.md (Dr Strange), base-souffleur-5.md (Ghost Rider), base-souffleur-6.md (Black Panther).  
Sources : fiches du dossier Daijour/Discussions, rapports du dossier Daijour/Audits, Daijour/Documents/etat-audit-daijour.md, mémoire du projet Daijour.  
Les dates sont celles connues au 27/11/2026 : vérifier avant d'affirmer une échéance.  
  
\---  
  
\#\# Qui je suis et mon rôle  
  
\- Je suis Mohamed Ayadi, Data Architect et Technical Lead chez Orange Business depuis septembre 2022.  
\- Ingénieur informatique (Esprit, 2012), plus de 15 ans d'expérience en Data, BI et architecture décisionnelle, certifié DP-600 (Microsoft Fabric Analytics Engineer, 2026).  
\- Sur le train DAIJOUR (SAFe, portefeuille Data & AI), je suis architecte système data (System Architect).  
\- J'ai 3 missions : (1) audit d'architecture du train, (2) vision d'architecture 2027 (Bleu, Fabric, data products, IA), (3) cadre de mesure de l'usage et de la valeur avec le catalogue Data & AI.  
\- Autres sujets : TTM / Enterprise Agreement Lifecycle, DB on Blue (Black Panther), cohérence des solutions IA pour la BI, PO Automation, Internal Performance dashboard, FinOps AI en appui.  
\- Frédéric Treussard est mon manager de mission et décide. Mon manager direct est Sébastien (mémoire). Je fais un hebdo avec Mohssine Amhachi (manager, lien hiérarchique à confirmer).  
\- Je travaille surtout avec Nicoleta Popa (co-auditrice), Steve et Alexandre Saclé (Fabric), Ronan (réunion d'architecture du jeudi).  
\- Mes règles d'écriture : pas de point-virgule, une phrase par ligne, versions FR et EN quand le destinataire n'est pas francophone, ne pas déduire ce qui n'est pas confirmé.  
\- Ce qui m'attend : point avec Frédéric le 27/11/2026 à 10h (DB on Blue, usages BI), dont l'issue n'est pas connue dans les sources au 27/11 soir. Retour de Nicoleta pour relire 4 rapports d'audit, réunion Catwoman à fixer.  
  
English: I am Mohamed Ayadi, data architect and technical lead at Orange Business, system architect of the DAIJOUR train. I lead the architecture audit, the 2027 architecture vision with the Fabric migration, and the usage and value measurement framework. Frédéric Treussard is my mission manager and the decision maker.  
  
\#\# Repères transverses (depuis etat-projet-daijour.md et index-discussions-daijour.md)  
  
\#\#\# Sujets suivis (pour relier une réunion à son thème)  
1. Audit d'architecture du train  
2. Fabric (programme, calendrier, onboarding)  
3. Power BI Cloud ↔ Bleu (blocage DMZ / gateway)  
4. DB on Blue (Black Panther, GPS/CSU Workforce)  
5. TTM / Enterprise Agreement Lifecycle  
6. BIDA / Sales Analytics (PSTGR-662)  
7. Train review et vision d'architecture 2027  
8. Usages BI et catalogue Data & AI  
9. IA appliquée à la BI et cohérence des chatbots  
10. Automatisation et IA du processus PO  
11. Internal Performance dashboard  
12. NewCo / Mosaïque  
  
\#\#\# Participants et rôles (en complément de « Qui je suis »)  
\- Nicoleta Popa : co-auditrice, désormais managée par Mohssine Amhachi (depuis le 05/11).  
\- Steve / Steeve Chandi : équipe Fabric. Alexandre Saclé : Business Owner Fabric / Power BI Cloud. Lydie : équipe Fabric (onboarding).  
\- PO des 5 équipes auditées : Aurélien Magras (Catwoman), Kanika Hans (Captain Britain), Ankit Bhatnagar (Dr Strange), Aicha Boukerma (Ghost Rider), Pierre Loreille (Black Panther).  
\- Ronan anime la réunion d'architecture du jeudi. Ashish Khatri : architecte TTM. Peter Hart : Black Panther, demandeur DB on Blue.  
  
\#\#\# Contradictions actives à signaler, pas à trancher  
\- Date de Fabric sur Bleu : encore incertaine, dernière mention orale « Q2-Q3 2027 » non confirmée — ne jamais donner une date ferme.  
\- Serveur WFM Reporting : la fiche du 26/11 (France, Val-de-Reuil, support en Roumanie) prime sur une fiche antérieure (Roumanie).  
\- FTE / nombre d'utilisateurs par équipe : plusieurs chiffres selon la source (audit vs revue d'octobre) — toujours préciser la source si on cite un chiffre.  
\- Dossier Daijour/Réunions : l'id correct est 1KJhtzIeXzb1iMPwRLh6NmJvUsJotaFSV (un ancien id a été remplacé).  
  
\#\#\# Consigne  
\- Pour situer une réunion, la rattacher à l'un des 12 sujets ci-dessus.  
\- Pour le détail à jour d'un sujet ou retrouver la fiche source d'un fait, s'appuyer sur etat-projet-daijour.md et index-discussions-daijour.md quand ils apparaissent dans les « Nouveautés » de la synchro.  
\- En cas d'info contradictoire, le dire explicitement avec les dates des deux sources plutôt que choisir seul.  
  
\---  
  
\#\# Sujet : Audit d'architecture du train DAIJOUR  
  
\#\#\# Statut le plus récent (26/11/2026)  
\- Rapport consolidé du train en v2.0 (26/11/2026), FR et EN, 24 pages chacun. Source : fiche « Rapport train DAIJOUR v2 », Audit Train DAIJOUR v2 FR.  
\- Statut proposé : consolidation préliminaire, train opérationnel et adopté, quatre chantiers transverses à sécuriser.  
\- Les 4 chantiers : calendrier consolidé des migrations, responsabilité technique, conformité des données sensibles, contrats de données entre équipes.  
\- Les 10 rapports d'équipe v4 (5 équipes, FR et EN) sont faits. Catwoman et Captain Britain v4 datés du 2/11, Black Panther et Ghost Rider du 3/11, Dr Strange du 9/11. Source : etat-audit-daijour.md.  
\- Nicoleta revient la semaine du 30/11 (à confirmer). 4 rapports sur 5 restent à relire par elle. Je fixe la réunion Catwoman après son retour. Source : fiche « Hebdo Mohssine / Mohamed » (26/11).  
\- Catwoman v4 corrigée après la relecture de Nicoleta : « porte » remplacé par « étape ». Il reste 3 « porte » dans la v4 FR corrigée (titre B du plan 6.x, intro du tableau des actions, colonne « Porte (proposée) »), en attente de ma décision. Source : fiche « Rapport train DAIJOUR v2 ».  
\- Prochaines étapes : mettre à jour en 9.1 les statuts Dr Strange, Ghost Rider, Black Panther (inchangés depuis v1), intégrer Captain America et les réponses complémentaires pour l'avis définitif.  
\- Frédéric m'a demandé un lien vers les résultats de l'audit pour Vincent Ponnen (Internal Performance dashboard). Diffusion des constats sensibles à confirmer. Source : fiche « Internal Performance dashboard ».  
  
\#\#\# Cadre  
\- Mission 1 de mes 3 missions : audit d'architecture du train (organisation, fonctionnel, technique, gouvernance). Livrables : Architecture Assessment Report et Architecture Map. Source : fiche « Audit et vision architecture DAIJOUR 2027 ».  
\- Auditeurs : moi (Mohamed Ayadi) et Nicoleta Popa.  
\- Questionnaire bilingue FR/EN identique pour toutes les équipes, une ou deux réunions par équipe, inventaire DAIJOUR (xlsx) rempli par chaque PO.  
\- Réunions d'audit : Catwoman 03/08/2026, Captain Britain 06 et 18/08, Ghost Rider 14/08, Black Panther 12 et 17/08 (dates à confirmer), Dr Strange 12/10/2026.  
\- Inventaires reçus : Catwoman 24/08, Black Panther 16/10, Ghost Rider 20/10, Dr Strange 22/10 (partiel), Captain Britain.  
\- Audit mis en pause pendant les PIP, repris la semaine du 12/10/2026.  
\- Captain America (IOPS Perf Analytics) : non auditée, refuse de collaborer, infos seulement via le PIP. REC-14 prévoit de l'intégrer.  
\- BIDA n'est pas une équipe : c'est une plateforme Power BI Report Server (bida.equant.com).  
  
\#\#\# Règles de rédaction (mes consignes)  
\- Modèle en 9 blocs validé le 28/10/2026 (Catwoman v3) : 1 Synthèse décisionnelle, 2 Contexte/périmètre/organisation, 3 AS-IS, 4 Sécurité/conformité/gouvernance, 5 Constats par domaine, 6 Trajectoire et cible, 7 Plan d'actions, 8 Avis final, 9 Annexes.  
\- Une phrase par ligne, aucun point-virgule, réponses reçues intégrées dans chaque section et en gras, éléments manquants en rouge.  
\- Schémas = AS-IS et TO-BE réels de l'équipe, avant/après en 6.3, pas de matrice des risques.  
\- v4 = ajout de 5.3 dette technique priorisée, 6.5 conception cible, 6.6 trois ADR.  
\- Formule de dette : Priorité = (Impact + Risque) × (6 − Effort), chaque critère de 1 à 5.  
\- « Étape » remplace « porte » partout.  
  
\#\#\# Chiffres clés du train (rapport v2)  
\- 5 équipes auditées, 18 applications (audit), 14 applications (revue d'octobre).  
\- 32,9 FTE programme inclus (29,9 pour les 5 équipes + 3 programme). Total revue d'octobre 42,2 FTE avec Captain America (9,3).  
\- FTE revue d'octobre : Catwoman 4,5, Captain Britain 4,4, Dr Strange 9, Ghost Rider 6, Black Panther 6. FTE inventaires : 4, 3,9, non renseigné, 5, 4,55.  
\- 59 constats (1 critique, 21 élevés, 31 moyens, 3 faibles, 3 résolus). Seul critique : EDH v3 sans plan de retour arrière chez Catwoman (DA-03).  
\- 65 actions de clôture (Catwoman 16, Captain Britain 13, Dr Strange 12, Ghost Rider 12, Black Panther 12).  
\- 14 recommandations REC-01 à REC-14 (2 critiques, 6 élevées, 6 moyennes), sans échéance.  
\- 4 patterns de traitement : Spark/Kubernetes/PostgreSQL (Catwoman), Dataiku (Captain Britain), MSBI SSIS + cubes SSAS (Ghost Rider, Black Panther), chaînes spécifiques (Dr Strange).  
\- 3 outils de restitution : Power BI Cloud, Power BI Report Server, QlikView.  
\- 45 dettes (9 par équipe), total des priorités 1211.  
\- Dette par thème : documentation et connaissance 224, piles anciennes et sources manuelles 217, responsabilité technique 198, Data Quality et contrats 185, calendrier et bascules 159, données sensibles 128, run et alerting 100.  
\- Dettes à 40 : Catwoman double run EDH sans retour arrière, Captain Britain masquage PII, Dr Strange deux chaînes de KPI, Black Panther cockpits hors processus, Black Panther continuité GPS Workforce. À 36 : Ghost Rider connaissance de l'existant, Black Panther aucun run.  
\- 15 ADR au statut Proposé (3 par équipe). Trois constantes : pas de bascule sans double run et retour arrière, pas de décommissionnement avant couverture démontrée, contrats de données avant l'engagement Fabric.  
  
\#\#\# 3 risques majeurs et 3 décisions attendues (v2)  
\- Risque 1 : migrations sans calendrier consolidé (Flexible Engine vers le 20/11/2026, EDH v3 fin 2026, Fabric Bleu pas avant T1-T2 2027, Power BI Cloud ↔ Bleu sans porteur).  
\- Risque 2 : responsabilité technique non portée (seul Captain Britain a un Tech Lead complet).  
\- Risque 3 : conformité inégale (cockpits Black Panther hors processus, PII contradictoire Captain Britain, SensiS absente chez Dr Strange, Ghost Rider, Black Panther).  
\- Décision 1 : calendrier consolidé et porteur Power BI Cloud / Bleu (REC-01, REC-02).  
\- Décision 2 : un Tech Lead par équipe qui n'en a pas (REC-03).  
\- Décision 3 : analyses de sensibilité et retour des cockpits dans les processus Orange (REC-05).  
\- Ne décider aucun décommissionnement avant la cartographie complète et l'audit de Captain America.  
  
\#\#\# Statut par équipe  
\- Catwoman (Channel Analytics) : clôturable sous réserve. 10 constats, 16 actions. Point bloquant : EDH v3 sans retour arrière, trois migrations, pas de Tech Lead.  
\- Captain Britain (Smart Inventory) : clôture conditionnelle, 3 points résiduels (masquage PII, sources manuelles, confirmation CCRA). 10 constats, 13 actions.  
\- Dr Strange (CSO, OTW) : audit en cours, préliminaire. 14 constats, 12 actions. Deux chaînes des mêmes KPI, dépendance Capgemini, pas de Tech Lead.  
\- Ghost Rider (FBO Analytics Portal) : audit en cours. 13 constats, 12 actions. Schémas et volumétrie manquants, pile ancienne, SODATA V2 sans calendrier.  
\- Black Panther (cockpits, GPS, Service Pack, 807) : audit en cours. 12 constats, 12 actions. Cockpits hors processus Orange, aucun run, continuité GPS Workforce.  
  
\#\#\# Présentation à la réunion d'architecture du 12/11/2026  
\- Deck « Audit d'architecture du train DAIJOUR », 11 slides, présenté par moi et Nicoleta, demandé par Ronan. Source : présentation réunion 12 nov 2026, fiche « Réunion d'équipe architecture hebdomadaire ».  
\- Retirés du deck : équipe Atom (EDH), Captain America (sauf échanges), BIDA, Power Pivot.  
\- Messages : pas une architecture mais plusieurs, schéma de référence en 4 niveaux adapté par équipe, cible Fabric/OneLake Bronze-Silver-Gold, Fabric ne remplace pas l'EDH, Fabric sur Bleu attendu T2 2027.  
\- Dépendances : cube DFE de Ghost Rider ≈ 80 % du programme 807 (sens à confirmer), Black Panther ↔ Captain America dans les deux sens, Catwoman envoie ses KPI à Black Panther, Captain America et DEF. Aucun flux n'a de contrat de données (phrase ajoutée au pitch, absente de la slide).  
\- Seule Catwoman est sur Power BI Cloud, donc seule exposée au blocage Power BI Cloud / Bleu.  
\- Risques 2027 : NEWCO élevé, migration Fabric « faible » (jugé trop bas).  
\- Décisions demandées : un Tech Lead par équipe, analyses de sensibilité avant Fabric. Suite : compléter les audits, partager les rapports, lien avec la plateforme d'intégration.  
\- Slide 2 affiche encore « 32,9 FTE pour ces équipes » alors que le pitch dit « programme inclus » (à corriger).  
  
\#\#\# Historique  
\- 03/08 au 12/10/2026 : réunions d'audit des 5 équipes.  
\- 22/10/2026 : rapports mis à jour avec les inventaires, manques en rouge.  
\- 23/10/2026 : « Contexte business » rédigé pour 4 équipes.  
\- 24/10/2026 : création du document vivant etat-audit-daijour.md.  
\- 28/10/2026 : Catwoman v3 validé (9 blocs), 10 rapports v3 FR/EN retouchés par moi = référence. Rapport train v1.0 FR (20 pages, 22 schémas, 14 tableaux).  
\- 29/10/2026 : rapport train v1.0 EN, Captain America remise comme non auditée (REC-14).  
\- 02/11 au 09/11/2026 : rapports v4 FR et EN des 5 équipes.  
\- 03/11/2026 : train review DAIJOUR (Data & AI Portfolio), slides 29-30 patterns d'architecture.  
\- 10/11/2026 : relecture de Nicoleta sur Catwoman (5 suggestions), Catwoman v4.1 FR.  
\- 12/11/2026 : présentation à la réunion d'architecture.  
\- 26/11/2026 : rapport train v2.0 FR et EN.  
  
English: I lead the DAIJOUR train architecture audit with Nicoleta Popa: five teams audited, ten v4 team reports (FR/EN) and a consolidated train report v2.0 dated 26 November 2026. The train is operational and adopted, but four cross-team topics must be secured: a consolidated migration calendar, technical ownership (only Captain Britain has a full Tech Lead), sensitive data compliance and data contracts. Captain America declined the audit. Next steps are Nicoleta's review of four reports and the Catwoman meeting.  
  
\---  
  
\#\# Sujet : Blocage Power BI Cloud (Orange0) ↔ Bleu  
  
\#\#\# Statut le plus récent (novembre 2026)  
\- Toujours aucun porteur pour la DMZ et la gateway entre fin novembre 2026 et l'arrivée de Fabric sur Bleu. Source : fiche « Réunion d'équipe architecture hebdomadaire », rapport train v2 (REC-02, critique).  
\- Flexible Engine s'arrête vers le 20/11/2026 (date à revérifier). Les données passent sur l'EDH sur Bleu.  
\- Catwoman est la seule équipe du train sur Power BI Cloud, donc la seule exposée. Source : présentation du 12/11/2026.  
\- 06/10/2026 : dérogation accordée à Channel Analytics, la base PostgreSQL sur Bleu est exposée en DMZ, accessible depuis Orange Zero et Report Server. Validation de la data gouv sur le contenu de la base encore attendue. Pas un pattern recommandé (28 applications dans ce cas). Source : fiche « Fabric et migration Power BI Cloud ».  
\- Fil « FYI Aurélien » : dérogation ORA FR (Ab Initio sur Bleu) accordée 6 mois, renouvelable une fois. Solution actuelle : déplacer le private endpoint de la base dans une DMZ ANOB. Limites : réexposition depuis la bureautique, IP rares, data gateway sur Flexible Engine décommissionnée avant fin d'année. Piste définitive à confirmer : Managed Private Endpoint d'un workspace Fabric. Source : fiche « Réunion d'équipe architecture hebdomadaire ».  
\- Mon analyse : c'est une décision de gouvernance, pas un problème technique. Il manque un porteur, une VM et un budget.  
  
\#\#\# Contexte (équipe d'Aurélien Magras, Catwoman)  
\- 2 espaces Power BI Premium (exploration, production) obtenus par dérogation, une pipeline, 2 applications.  
\- L'appli de production tourne tous les jours, référencée dans l'offre Orange et dans MyDesk.  
\- Aujourd'hui : Power BI Cloud (tenant Orange0) relié par gateway aux données sur Flexible Engine. Ça marche.  
\- Couche Gold sans données sensibles (SIREN, noms de clients) pour être éligible à Power BI Cloud.  
\- L'équipe envoie des données à Black Panther, Captain America et d'autres trains.  
  
\#\#\# Le problème  
\- Bleu est un coffre-fort : les données entrent, rien ne sort.  
\- Aucune connexion entre Power BI Cloud (Orange0) et Bleu, même via DMZ, faute de gateway (réponse d'Aurélien).  
\- Risque remonté par Aurélien : aucune alimentation des rapports Power BI de production entre fin novembre 2026 et mars 2027.  
\- DMZ pas créée. Il faut des IP dédiées par DMZ. 13 applications concernées.  
\- Alexandre Saclé : pas d'équipe, pas de VM, pas de budget pour la gateway.  
\- Plan de secours de l'équipe : rafraîchir le cube à la main chaque lundi et publier en prod. Confidentiel, à ne pas mettre en avant.  
  
\#\#\# Deux migrations qui se télescopent (Nicoleta)  
\- Flexible Engine vers Bleu : bloquant.  
\- Power BI Premium vers capacité Fabric sur Azure public fin 2026 : quasi transparent, mais recréer environnements, pipelines, gateways, et le lien de l'appli change. Porté par l'équipe d'Alexandre Saclé.  
\- Echéance « Power BI Cloud Exit » en janvier, imposée par le changement de licensing Microsoft. Source : fiche « Fabric et migration Power BI Cloud ».  
  
\#\#\# Ce que Steve a dit (réunion archi du 24/09/2026)  
\- Le problème multi-tenant Azure public / Bleu est connu, solution trouvée avec l'équipe de François Pradier, à implémenter.  
\- Les connexions live Power BI vers l'EDH sur Bleu doivent fonctionner sans gateway (à tester).  
\- Pour les cubes : plus d'ODBC/JDBC, transfert de fichiers depuis l'EDH puis traitement projet.  
\- Ces réponses ne couvrent pas le cas Power BI Cloud Orange0 + gateway DMZ.  
  
\#\#\# Options étudiées pour nov. 2026 à mars 2027 (analyse, pas de décision)  
\- Gateway sur VM (porteur, VM, budget, validation sécurité).  
\- Modèle push par fichiers vers un stockage du tenant Orange0 (données non sensibles seulement).  
\- Attendre Fabric sur Azure public (ne couvre sans doute pas la période).  
\- À vérifier avec Steve ou Alexandre : Power BI annoncé T4 2026 sur Bleu (slide REF-FABRIC-12) supprime-t-il le besoin de gateway ?  
  
\#\#\# Impact plus large  
\- Le train d'Antoine (de Rey, à confirmer) a le même problème pour ses use cases Power BI sur Azure.  
\- Black Panther consomme les données d'Aurélien par fichier, sans double run.  
\- Les équipes Power BI Cloud n'ont pas été incluses dans la migration. Inventaire des sources pas terminé.  
\- Aurélien a escaladé jusque sous Miguel. Sponsor portefeuille : Vincent Garnier.  
\- Peter Hart (Black Panther) a demandé ce que veut dire « Power BI vers Bleu sans porteur ». Source : fiche « Feasibility check DB on Blue ».  
  
\#\#\# Historique  
\- 24/09/2026 : réunion archi, j'ai posé à Steve toutes les questions d'Aurélien.  
\- Fin septembre 2026 : mail à Aurélien relayant Steve. Aurélien répond qu'il y a confusion.  
\- Réunion avec Aurélien, Frédéric, Nicoleta : escalade à Frédéric pour trouver le porteur, je dois organiser un point avec les architectes systèmes.  
\- Mail final court à Aurélien : nécessaire fait, merci à Steve, point restant = porteur DMZ + gateway, demande de la liste des applications et du nombre d'utilisateurs, Frédéric en copie.  
\- 06/10/2026 : réunion Alexandre / Steve / Nicoleta / moi, dérogation DMZ pour Channel Analytics.  
  
English: When Flexible Engine shuts down around 20 November 2026, Power BI Cloud on the Orange0 tenant cannot reach data on Bleu, which is designed as a vault. A DMZ with a gateway would work, but nobody owns, hosts or funds it, so it is a governance decision rather than a technical issue. Channel Analytics got a DMZ exception for its PostgreSQL database, still pending data governance validation. Catwoman is the only DAIJOUR team exposed.  
  
\---  
  
\#\# Sujet : Microsoft Fabric (programme de migration, calendrier, onboarding, référentiel, formation)  
  
\#\#\# Statut le plus récent (fin novembre 2026)  
\- Aucune date officielle pour Fabric sur Orange0, Fabric sur Bleu, le bac à sable ni la communication du calendrier. Source : fiche « Hebdo Mohssine / Mohamed ».  
\- La communication des vagues de migration était promise fin septembre, puis fin octobre (annulée après un workshop), puis novembre, puis fin novembre / décembre. Elle est prête depuis 2 mois mais bloquée (Lydie, 12/11).  
\- Seul Alexandre Saclé peut donner les dates. Steve renvoie vers lui (12/11).  
\- Cible Fabric : Bleu dans tous les cas. Toutes les données B2B iront sur Bleu, sensibles ou non. Orange0 seulement pour se faire la main / PoC. Source : Steve 29/10 et 05/11.  
\- Fabric sur Bleu : pas avant début 2027, plutôt T2 2027 selon Steve (29/10), de plus en plus pessimiste. Alexandre estime plutôt T2 2027 (05/11).  
\- Fabric sur Orange0 : souscriptions créées côté Innov, déploiement des capacités bloqué par les policies sécurité (05/11). Microsoft a mis plus de 5 jours pour fournir les souscriptions.  
\- BI Data Visualization Directory (Mohssine) fait partie des premières applications du MVP de bout en bout sur Bleu. Prérequis : équipe formée ou certifiée.  
\- Data Platform OBS cible (toutes les données Orange Business) : fin 2027 ou début 2028, voire plus tard. Source : réunion 30 min sur la Data Platform OBS.  
  
\#\#\# Dates Fabric selon les sources (écarts à garder en tête)  
\- Younes (sept. 2026) : Fabric Azure vers janvier 2027, Fabric Bleu vers mai 2027.  
\- Réunion du 06/10/2026 : premières capacités Orange Zero d'ici décembre 2026 (capacité Premium en mode Fabric, limitée), Fabric Bleu pas avant fin T1 ou T2 2027.  
\- Slide PI corrigée : Fabric Azure public entre Q3-26 et Q4-26, Fabric Bleu H1-27, migration Power BI on-prem fin H2-27, timeline jusqu'à fin 2027.  
\- Mohsen (PIP) : migration officielle des serveurs Power BI vers Fabric Q1/Q2 2027.  
\- Slide REF-FABRIC-12 (« Orange Business Focus Azure & MS Fabric 240926 ») : T4 2026 OneLake, Lakehouse, Warehouse, Data Factory, Power BI, Spark, Eventstream, Monitor sur Bleu. T1 2027 Purview.  
\- Équipe Fabric (train review) : Fabric sur Bleu pas avant mars 2027.  
\- Internal Performance dashboard (12/11) : Q2-Q3 2027 cité à l'oral, non confirmé.  
\- Présentation du 12/11 : Fabric sur Bleu attendu T2 2027.  
\- Peter Hart : retard probable d'environ un an.  
  
\#\#\# Priorités et prérequis (Steve)  
\- D'abord les plateformes data existantes, puis les nouveaux use cases à forte valeur. Use cases dont les données sont dans l'EDH privilégiés.  
\- 70 à 80 % des données du train viennent de l'EDH (moi).  
\- Environ 20 use cases identifiés par Steve dans le train, les 3 à 5 premiers embarqués en premier.  
\- Steve a un agent IA qui score chaque plateforme auditée (effort, confiance, impact), environ trente plateformes scorées.  
\- Prérequis : code application dans Orange Carto, qualification de la sensibilité des données.  
\- Un nouvel usage a peu de chances d'être prioritaire sans appui fort du management.  
  
\#\#\# Onboarding d'un projet  
\- Processus en 6 étapes (Lydie, 12/11) : expression des besoins, qualification des données (non négociable), design avec architectes, comité d'architecture, déploiement, amélioration continue.  
\- Version 06/10 : projet dans une epic avec budget, formulaire avec scoring (BO, technical owner, objectif, timeline, sources, population, rapport de scoring, exemples de données), la data gouv décide Bleu / Orange Zero / les deux, conception avec l'équipe plateforme. Conseil d'Alexandre : lancer tôt.  
\- Deck « Data Project Journey & Governance » : Onboard → Govern → Design → Validate → Build → Certify → Operate → Evolve → Re-Onboard. Gates G0 (Data Project Owner), G1 (Data Governance : SenSis, NuBOS, Dawiso), G2 (System Architect Team, SAT), G3 (Build sur Fabric), G4 (certification). Issues : GO, CONDITIONAL GO, NO-GO, rework. Tout changement majeur = re-onboarding.  
\- Points ouverts du deck : owners G0 à G4, critères SAT non formalisés, porteurs de SenSis, NuBOS, Dawiso, template HLD non publié.  
\- Ancien processus (24/09) : document de design → Architecture Board → ticket de workspace → étude par l'équipe Fabric. Le processus a changé sans communication.  
  
\#\#\# Organisation et structuration  
\- Deux Fabric : Orange Zero (Azure public) pour le non sensible, Bleu pour le sensible (06/10). Puis : tout le B2B sur Bleu (Steve).  
\- Structuration proposée par organisation (fragile en cas de réorg). Ronan propose une structuration fonctionnelle (use cases / données) et pose la question du billing.  
\- Alexandre défend Bronze/Silver/Gold par projet. Crainte d'un mélange de Bronze et de conventions différentes.  
\- Data Platform OBS : un nouveau projet demande ses données à un guichet de gouvernance, pointe vers le Gold s'il existe, sinon l'équipe plateforme le construit. Pas d'usage du Bronze de la plateforme.  
\- Critiques : modèle très centralisé, dépendance à l'équipe d'ingestion qui complique SAFe, on part trop vite sur la technique.  
\- Data mesh prévu mais pas de modèle de données ni d'équipes par domaine. Rôles de data steward à créer.  
\- Fabric ne remplace pas l'EDH (équipe EDH). Mais la Data Platform OBS pourrait remplacer l'EDH côté Fabric (incertain).  
\- Migration EDH vers Fabric : beaucoup de rebuild, conception en cours.  
\- Choix de Fabric validé officiellement le 16/01/2026 (pas de MDM commun, ouverture de la donnée aux clients externes). Source : fiche « PIP Slide ».  
\- Microsoft a arrêté de vendre Power BI seul. Le groupe peut acheter des capacités Power BI jusqu'à la fin de son contrat Microsoft le 31/12/2026. Source : webinar Fabric 17/07/2026.  
  
\#\#\# Référentiel d'architecture Fabric (Orange)  
\- Documents : High Level Presentation (FR, EN), MS Fabric Data Engineering (23/06/2025), MS Fabric Data Integration with Git (07/07/2025), Manage – Fabric Foundations, documentation d'architecture Fabric (captures du portail communautaire). Blocs REF-FABRIC-01 à 13.  
\- OneLake = un data lake logique par tenant, Delta/Parquet, « One Copy ». Lakehouse par défaut, Warehouse, Eventhouse, SQL Database, Mirroring, Semantic Model (Direct Lake à privilégier).  
\- CI/CD : Git natif avec Azure DevOps et GitHub seulement, GitLab via REST APIs. Stratégie à choisir (ADR à rédiger).  
\- Plateformes au 01/04/2026 : AZR-ORA (fédérée, ex. EDH), Orange0 (socle BI historique), BLEU (souveraine SecNumCloud).  
\- Foundations : groupes CS-AZ-\<ENTITY\>-\<SCOPE\>-PBI-\<BU\>-\<n\>-Admin/Contributor/Member/Viewer, un Key Vault privé par workspace, runbooks RB-01 à RB-04.  
\- Portail communautaire : Product Owner Circles par entité et BU, rôles PO, Proxy PO, Data Factory, Data Office, Workspace Admin, Capacity Administrator, CISO, DPO. Gouvernance propre à France, Sofrecom, Europe, MEA, Orange Business.  
\- Droits sur la seconde partie de la doc : à demander à Alexandre Saclé.  
\- Trou de gouvernance : pas de Purview sur Bleu avant T1 2027, donc ni classification ni sensitivity labels.  
\- Services absents de la liste Bleu, à confirmer : Eventhouse/KQL, Activator, Mirroring, Shortcuts, SQL Database, Data Agent, Copilot, Git, Deployment Pipelines, Managed Private Endpoints, gateways.  
  
\#\#\# Fabric sur Bleu (point hebdo avec Bleu, novembre 2026)  
\- Private preview, priorité à Orange France. Ouverture plus large vers décembre 2026 ou janvier 2027.  
\- Mises à jour en retard de quelques jours à semaines sur Microsoft, sans les fonctions en preview.  
\- Copilot pas avant S2 2027.  
\- Régions France Centre et France Sud, une seule zone de disponibilité chacune jusqu'en 2028 environ.  
\- Support niveau 3 par Bleu, escalade Microsoft.  
\- SecNumCloud : dossier ANSSI déposé, qualification espérée vers Noël ou T1 2027, couvre les services Azure de base, pas encore Fabric ni M365.  
\- Coûts : calculateur Microsoft France Centre plus environ 15 %.  
\- Identité : une seule identité côté Bleu, sans comptes invités (à confirmer).  
\- Ontologie (Fabric IQ) sur Bleu pas avant 2028 (à confirmer).  
  
\#\#\# Formation et bac à sable  
\- Pas de sandbox sur le tenant groupe, Fabric non activable sur les comptes pro, essai gratuit Microsoft de 14 jours avec un compte personnel.  
\- Nicoleta cherche un accès depuis des mois. Une seule option DP-700 et 3 places DP-600.  
\- Formation officielle sur Orange Learning (lien d'Alexandre), en anglais, par profil.  
\- Proposition : projet « training » par ticket GSM, plus long que l'essai Microsoft. Frédéric propose un tenant « training » dédié et son sponsoring.  
\- Capacité type S64 avec bac à sable envisagée par Steve, sans date.  
\- Mohssine veut que je porte formation / bac à sable en réunion d'architectes avec Nicoleta.  
\- Mohssine encourage des sessions de partage Fabric dans le train (DVS ou Alexandre invités). Zakaria a présenté Fabric et Mosaïque.  
\- Équipe Fabric réduite à presque une personne (Alexandre), à présenter comme risque.  
  
\#\#\# Historique  
\- 17/07/2026 : webinar Microsoft Fabric (Fabien, équipe Innov), démo Vélib en 20 minutes sans code.  
\- 24/09/2026 : réunion archi, Fabric Azure bloqué en attente de 14 souscriptions.  
\- 12-14/10/2026 : séminaire avec Alexandre Saclé et le futur Epic Owner Data Layer.  
\- 06/10/2026 : réunion Alexandre / Steve / Nicoleta / moi (onboarding, calendrier, dérogation DMZ, Report Server à attendre OneLake, VITAM).  
\- 29/10/2026 : point avec Steve, communication de fin octobre annulée.  
\- 05/11/2026 : réunion archi, services Fabric déployés sur Bleu par Microsoft, modèle opérationnel à définir.  
\- 12/11/2026 : réunion « \[Fabric\] Échange migration » avec Steve, Lydie, Mohssine, Nicoleta.  
  
English: Fabric is Orange's target data platform. All B2B data will go to Fabric on Bleu, with Orange0 (public Azure) only for trials. No official date exists yet: Fabric on Bleu is expected around Q2 2027 at best, and only Alexandre Saclé can give dates. Onboarding needs an Orange Carto code and a data sensitivity score, then goes through governance gates G0 to G4. Training and sandbox access remain the main blockers for teams.  
  
\---  
  
\#\# Sujet : Software Play TTM / Enterprise Agreement Lifecycle (Orange Card 37625)  
  
\#\#\# Statut le plus récent (17-25/11/2026)  
\- Go de Frédéric pour construire Software Play TTM. Source : fiche « TTM design strategy ».  
\- Appel Frédéric / Ashish du 17/11/2026 (mémo vocal 22 min) : design retenu = le design initial Python + PostgreSQL + Power BI. La discussion sur un nouveau design Fabric/Azure est écartée.  
\- Fabric = trajectoire cible, à ouvrir quand Azure public sera disponible.  
\- ELK et Peter Hart ne concernent pas le portfolio (POC, pas un prérequis). L'accès externe sur Elastic est une question de configuration. L'accès client avec Power BI est une question de processus, pas un blocage.  
\- Revue de portfolio le mercredi 25/11/2026 : cas d'usage, valeur, financier, design du MVP. C'est Ashish qui présente.  
\- Mon rôle : assister à la revue du 25/11 avec Ashish et Sandeep pour écouter et comprendre, obtenir l'architecture d'Ashish. Frédéric n'a pas demandé de synthèse d'architecture.  
\- Tableau d'actions de Frédéric : MVP = uniquement les capacités Enterprise Agreement (Agreed). ServiceNow DONE (pas d'intégration possible à court/moyen terme). Alignement SAM DONE (programme mené par « A LIENARD », pas de fonctions similaires). Intégration de Mohamed DONE. Continuité architecture DONE. Revue Data & AI (Rohan) et poursuite de l'implémentation : vides.  
\- Démo Cisco Live à Londres en février 2027 : avec le MVP s'il est prêt, sinon sur le POC Elastic, maintenu aussi longtemps que nécessaire.  
\- Alerte portfolio (Youssra Essabar, via Frédéric) : Sandeep peinait à obtenir l'approbation technique de l'Enterprise Architect.  
  
\#\#\# Le projet  
\- Software Play TTM renommé « Enterprise Agreement Lifecycle » (Orange Card ID 37625) après fusion avec ERS (Enterprise Resale). 80 à 85 % de données communes.  
\- Jira Epic LPMOBSDAI-122, Enterprise Epic LPMOBSLPME-248.  
\- Besoin : dashboard client de visibilité et de réconciliation des Enterprise Agreements Cisco (droits et consommation quotidiens via APIs Cisco, True Forward, surconsommation, entités autorisées). Public : clients, account teams, Software Success Managers. Source Flexi (Orange) : lie le PO Cisco à la commande Orange.  
\- Reporting séparé : Software Play TTM (ERS) pour utilisateurs externes (Azure AD B2B, invités), Software Asset Management (Managed Services) pour utilisateurs internes (Azure AD, RBAC).  
\- Architecture initiale : Elastic + Kibana sur une VM Cloud Avenue, POC pour le client Haleon (transcrit « Helion »), utilisé en interne par Raphaelle Dubost et Yusuf.  
\- Architecture actuelle (Ashish) : Python Orchestration Engine sur VM Cloud Avenue, APIs Cisco CCW (checkOrderStatus, getItemInfo, trueForward, smartAccount, eaPartnerDetails, productInstance, flexiAPIs) et EDH, cluster PostgreSQL (ERS/MS RAW puis vues Clean), Power BI sur Orange0 avec gateway, workspaces ERS et MS séparés.  
\- Structure proche du médaillon pour un lift-and-shift vers Fabric.  
\- Ashish dément avoir proposé Talend ou Dataiku. Mais son document médaillon et son Excel citent DataIKU (incohérence).  
  
\#\#\# Chiffres  
\- Epic (PPT du 26/06/2026) : POC 560 h, MVP 440 h (340 dev/DevOps + 100 architecte), 10-12 semaines, industrialisation 520 h par client, 8 à 12 clients visés. MVP = réplication pour un 2e client (PMI).  
\- Migration Fabric estimée par Ashish : 70-80 % réutilisable (oral), 34 à 54 jours-homme (6 à 9 semaines) dans sa synthèse, non inclus dans l'Epic.  
\- SensiS du 24/11/2025 : sensibilité 5, RGPD 4 (contredit le « pas de sensibilité » du mail initial).  
\- Plan médaillon : 28 semaines, plus de 1 000 API, 11 tables de configuration pour 7 API Cisco.  
  
\#\#\# Points ouverts  
\- SRA (Security Risk Assessment) pour le partage externe : pas de porteur ni de date. Ashish dit l'initier si exigé. Minimiser les colonnes sensibles (ex. BAN).  
\- Architecture unique à jour demandée à Ashish : orchestrateur (DataIKU vs Python), stockage, secrets, volume, Import/DirectQuery, isolation par client (pas de customer\_id), droit license:write sur l'API Flexi.  
\- Checklist Open IT Architecture intitulée « Smart Inventory Management » (autre projet), champs vides, SRA non fait.  
\- Coûts non budgétés : migration Fabric, migration ELK.  
\- Approbation Data & AI de Rohan Pawar en attente.  
\- Dossier d'onboarding Fabric non ouvert (code Carto 37625, LPMOBSDAI-122, design doc, ticket).  
\- Nom du lead SAM : Sameer Madhekar ou « A LIENARD » (non résolu).  
\- Pour Steve (24/09), TTM est un nouvel usage et non une migration, donc peu prioritaire sans appui du management.  
  
\#\#\# Historique  
\- Septembre 2026 : mail initial (comparer build-puis-migrer vs attendre Fabric).  
\- 24/09/2026 : réunion archi, Steve ne trouve pas TTM dans Orange Carto.  
\- 25/09/2026 : réunion Ashish / Nicoleta / moi (36 min). Ashish promet une synthèse de 3 scénarios (Elastic, Python+PG+PBI, Fabric).  
\- 30/10/2026 : pas de synthèse, relance.  
\- 04/11/2026 : CR « Mom by COPILOT » de Frédéric. MVP minimal voulu par Abdellatif Trimech (\~80 % de la valeur). Architectes DAIJOUR : Ashish + moi. Rohan garde la revue.  
\- Mi-novembre : synthèse comparative d'Ashish (Architecture-Approach-Comparison.docx), Epic envoyée par Sandeep, 3 documents techniques d'Ashish.  
\- 16/11/2026 : tableau d'actions mis à jour par Raphaelle.  
\- 17/11/2026 : appel Frédéric / Ashish, go confirmé.  
\- 25/11/2026 : revue de portfolio.  
  
English: TTM, now called Enterprise Agreement Lifecycle (Orange Card 37625), is a Cisco Enterprise Agreement dashboard for customers. On 17 November 2026 Frédéric confirmed the go and kept Ashish's design (Python, PostgreSQL, Power BI), with Fabric as the later target. Ashish presented at the portfolio review on 25 November. Open points are the security review for external sharing, a single consistent architecture document, and Rohan Pawar's approval.  
  
\---  
  
\#\# Sujet : DB on Blue — base intermédiaire sur Bleu pour GPS / CSU Workforce (Black Panther)  
  
\#\#\# Statut le plus récent (26/11/2026)  
\- Correction de Mohssine (hebdo du 26/11) : le serveur WFM-Reporting est physiquement en France (Val-de-Reuil). Seule l'équipe support (Christian Ricaudeau, Digital Technology) est en Roumanie. Mohssine gère lui-même ce serveur.  
\- Le réseau est passé en octobre 2026 de RSC à OIN (conformité cloud souveraineté).  
\- Le matin du 26/11 j'ai répondu à Peter : Bleu n'autorise pas l'accès direct JDBC/ODBC (ticket DASSUP-9199 de Tejinder), seulement API ou fichiers.  
\- Je réoriente l'analyse vers une base proche du serveur ou une API. Mail à envoyer à Peter (Mohssine, Nicoleta, Frédéric, OD en CCI).  
\- Point prévu le 27/11/2026 10h-10h30 avec Frédéric. Mohssine peut être ajouté. Mohssine suggère une réunion créée depuis le fil Teams.  
\- Frédéric : « people are over complicating the portfolio usage ». Le use case est géré dans le train DAIJOUR, prime code « SMALL BUSINESS IMPROVEMENT », petit et tactique. Orange Carto ne bloque pas la revue.  
  
\#\#\# La demande  
\- Peter Hart (Project Owner Data Solutions and Observability, OBS/GDO, Black Panther) veut une base sur Bleu pour GPS Workforce et CSU Workforce car la techno actuelle aurait atteint sa capacité.  
\- Ticket DASSUP-9199 créé par Axelle Gautier (data analyste GPS et CSU Workforce) le 28/09/2026. Contraintes : RGPD, SQL Server ou PostgreSQL, GitLab OSPC, rétention configurable, données RH sensibles, portable vers Fabric.  
\- Évaluation de Tejinder Bedi (OBS/DIGITAL) le 12/11/2026 : pas prêt pour l'implémentation, ne pas traiter le provisioning comme prochain jalon. Pas de JDBC/ODBC, API pour le temps réel, fichiers pour le batch. Risques élevés : connectivité vers Bleu, accès à la base, ingestion Excel non définie, approche Power BI non définie, données sensibles. Validation des coûts de refacturation requise. Aucun PSTGR déclaré.  
  
\#\#\# Réponses de Peter (25/11/2026)  
\- Pourquoi : Power Query limité, besoin d'une couche intermédiaire, Excel manuels et ingestion EDH, hébergement sécurisé des données RH.  
\- Sources : PIMS, SharePoint, Planning Analytics, EDH via eFiles et SharePoint.  
\- Volumétrie : 60 à 100 Mo. Fréquence : mensuelle.  
\- Serveur : WFM-Reporting, administré par Calina Nistor, nommé « BI Data Visualization Directory » dans Orange Carto.  
\- Sécurité : pas de SensiS. Refsam OK pour GPS (PRA et SRA). Refsam CSU en cours.  
\- Échéance : dès que possible. Attendre Fabric (retard probable d'environ un an) est trop long.  
\- L'Orange Carto du train n'est pas à jour, mail envoyé pour que le RTE ajoute les applications.  
  
\#\#\# Mon avis (analyse validée pour les mails, pas une décision)  
\- Le sujet est la logique de traitement, la sécurité et la capacité du serveur, pas la taille (100 Mo par mois).  
\- Ne pas valider une base sur Bleu comme prochaine étape (cohérent avec Tejinder).  
\- Option A (recommandée, à valider) : Python dans GitLab CI/CD, fichiers finaux livrés au serveur Power BI via e-files.  
\- Option B (secours) : base à côté du serveur actuel hors Bleu.  
\- Option C (non recommandée) : base sur Bleu avec couche API.  
\- Option D (cible) : Fabric, pas avant T1/T2 2027.  
\- Contacts : Alexandre Saclé (gateway DMZ, Power BI Cloud / Bleu), Steve (trajectoire EDH/Fabric).  
  
\#\#\# Points ouverts  
\- Quel composant a atteint sa capacité (serveur, SharePoint, cube) ?  
\- Analyse de sensibilité des données RH, date du Refsam CSU.  
\- Qui prend la demande côté demand management.  
\- À vérifier : j'ai évoqué l'EDH et un double traitement, alors que l'audit cite SharePoint, Planning Analytics et PIMS pour GPS.  
  
\#\#\# Historique  
\- 28/09/2026 : ticket DASSUP-9199.  
\- 12/10/2026 : CR de Peter (serveur Power BI, JDBC/ODBC interdit sur Bleu, piste e-file).  
\- 12/11/2026 : évaluation de Tejinder.  
\- 23/11/2026 : échange avec Peter puis mail de questions (FR et EN).  
\- 25/11/2026 : réponses de Peter.  
\- 26/11/2026 : correction de Mohssine sur la localisation du serveur, réponse à Peter.  
  
English: Black Panther (Peter Hart) wants an intermediate database on Bleu for the GPS and CSU Workforce dashboards (60 to 100 MB, monthly). Bleu forbids direct JDBC/ODBC access, so I recommend not provisioning a Bleu database now and prefer a lighter option near the existing WFM-Reporting server, which is in fact hosted in France (Val-de-Reuil). Frédéric sees it as a small, tactical DAIJOUR use case. Meeting with Frédéric on 27 November 2026.  
  
\---  
  
\#\# Sujet : Mission 3 — mesure de l'usage des use cases BI et catalogue Data & AI  
  
\#\#\# Statut le plus récent (26/11/2026)  
\- Voie « API côté marketing » jugée trop lente (sprints, plusieurs mois). Plan en parallèle : solution fichier manuelle. Source : fiche « Hebdo Mohssine / Mohamed » (20/11 et 26/11).  
\- Mohssine fait extraire par Michael un export brut de la table de stats d'usage de BI Data Visualization Directory. Mohssine prépare un exemple d'export généralisable.  
\- Je définis avec cet extract un modèle (colonnes : projet, nombre d'utilisateurs, usage mensuel) et une documentation pour les PO.  
\- Qui intègre dans le catalogue : à confirmer avec Arch (gère le rôle super admin).  
\- Mohssine n'a que les droits contributeur malgré la confirmation de Sakshi. Il demande le rôle super admin pour lui et moi, vérifie le 27/11 et relance.  
\- Le point à 3 (moi, Mohssine, Frédéric) du mardi a été annulé par Frédéric. Je vois Frédéric le 27/11 au matin pour valider la démarche (automatisation côté marketing au backlog).  
\- Mail récap pour Frédéric rédigé : « Récap – Remontée des usages BI dans le catalogue Data & AI ». Pas de réponse à Hajar pour l'instant.  
\- Hajar (18/11) : template en révision, la liste des dashboards est déjà dans le catalogue, « super role » possible pour saisir ses entrées, monitoring adoption/usage repoussé à de prochains sprints. Jonathan n'a plus la propriété du backoffice, l'équipe dev est côté Sakshi.  
  
\#\#\# La mission  
\- Mission 3 de mes 3 missions : « Usage & Value Metrology Framework + UC catalog », livrable « DAIJOUR Usage Measurement Framework ». Demandée par Frédéric, avec Mohssine.  
\- Aujourd'hui le train mesure features livrées, PI objectives, vélocité, pas l'usage.  
\- Métriques techniques visées : active users, monthly users, weekly users, sessions, exécutions de rapports, usage des fonctions.  
\- Métriques business : heures gagnées, taux d'automatisation, tâches manuelles supprimées, incidents évités, revenus protégés, coûts évités.  
\- Consigne de Frédéric : solution la plus simple, sans gros développement. Catalogue exact et métriques crédibles avec les mécanismes existants.  
\- Si l'automatisation est lourde : la documenter et la garder « sur étagère », les PO remontent leurs usages à la main. Mon livrable : un document de constat (options, charge, décision).  
  
\#\#\# Décisions et orientations  
\- Pilote = BI DATAVISUALIZATION DIRECTORY (Power BI Report Server de Mohssine, Orange Carto id 35331), puis MSBI Portal.  
\- Quick win = fichier d'usage rempli par les PO. Cible = automatisation avec Fabric.  
\- Je prends l'ajout de Software TTM au catalogue. ORAGE et HIGHLIGHTER relèvent de Nicolas Quentin. PO de Smart Inventory inconnu.  
  
\#\#\# Ce qu'on sait du catalogue  
\- Le catalogue Data & AI est une cartographie déclarative des use cases IA et BI. Le business owner qui le maintenait est parti, non remplacé.  
\- Pour l'IA : Metrics SDK Python (app\_id + api\_key par appli, envoi toutes les 60 s, calcul horaire lifetime/MAU/WAU) ou API POST quotidienne /api/metrics/ingest. Gérés par Sakshi Garg.  
\- Sakshi (03/11) : pas d'accès direct à l'ingest API pour les apps IA, rien pour la BI, Hajar a l'ownership des BI Dashboards.  
\- Les métriques d'usage BI sont déjà dans des tables sur les serveurs Power BI.  
\- REX de Mohssine : en 2024 il a décommissionné 46 % de 476 rapports non utilisés grâce aux tables SQL d'usage.  
\- Mohssine a environ 34 à 36 dashboards à déclarer.  
\- Widget IA vu : Lifetime users 2 317, MAU 55, WAU 16, dernière remontée le 16/09.  
\- Smart Inventory et Software TTM absents en BI. HIGHLIGHTER et ORAGE non mis à jour.  
\- Sécurité : le guide du Metrics SDK contient un token GitLab en clair, à signaler à Sakshi et Aman Bubna.  
  
\#\#\# Points ouverts  
\- Définitions MAU/WAU, format JSON de l'API, arrêt de la remontée IA depuis le 16/09.  
\- Plateforme du MSBI Portal à confirmer. Comment obtenir le super role. Point de contact usage chez Sakshi.  
\- Accès en lecture aux tables d'usage de Mohssine. Je ne suis admin d'aucun serveur.  
\- Calendrier de migration Fabric de Steve.  
  
\#\#\# Historique  
\- 30/09/2026 : réunion « DATA BI use cases catalogue synch » (Mohssine, Harsh, Frédéric, Badawy, Nicolas Quentin). Le catalogue devient un référentiel.  
\- 20/10/2026 : réunion avec Mohssine, deux options (déclaratif ou automatique).  
\- 23/10/2026 : réunion avec Harsh et Mohssine.  
\- 26/10/2026 : mail à Sakshi et Mohssine pour un test d'envoi.  
\- 29/10/2026 : Mohssine propose BI DATAVISUALIZATION DIRECTORY comme plateforme de test.  
\- 03/11/2026 : réponse de Sakshi.  
\- 05/11/2026 : hebdo Mohssine, je porte la solution BI. Mail à Sakshi et Hajar (Younès et Mohssine en copie).  
\- 10/11/2026 : réponse n°1 de Hajar, renvoi vers Jonathan Fiuza (FKF, serveur Power BI international Brésil/Égypte).  
\- 12/11/2026 : hebdo Mohssine, relance de Jonathan prévue.  
\- 18/11/2026 : réponse n°2 de Hajar.  
\- 20/11/2026 : hebdo Mohssine, plan fichier manuel.  
\- 26/11/2026 : hebdo Mohssine, export généralisable et accès manager.  
  
\#\#\# Lien avec d'autres sujets  
\- Internal Performance dashboard : Vincent Ponnen doit identifier utilisateurs, usages et valeur. Mohssine veut chiffrer la business value.  
\- Rapport d'audit : REC-12 standardiser la mesure d'usage et la remonter dans le catalogue.  
  
English: Mission 3 is about measuring the usage of DAIJOUR BI use cases and reporting it in the Data & AI catalogue. The catalogue API only supports AI apps, so with Mohssine we are going for a simple manual file filled by POs, piloted on the BI Data Visualization Directory server, while automation waits for Fabric. Mohssine is extracting the usage table, I define the template and the PO guide, and I validate the approach with Frédéric on 27 November.  
  
\---  
  
\#\# Sujet : Cohérence des solutions IA pour la BI (chatbots BI, Talk2Data, MAESTRO)  
  
\#\#\# Statut le plus récent (19/11/2026)  
\- J'ai rencontré Thomas Brossé le 19/11/2026. Mail de récap à Frédéric, Thomas en copie, objet « Mon échange avec Thomas Brossé sur les solutions IA / BI ». Structure : 1) ta demande, 2) ce que Thomas m'a dit, 3) ma première idée de préconisation (à confirmer), 4) prochaine étape. Source : fiche « Réunion hebdomadaire avec Frédéric ».  
\- Le récap ne couvre pas encore le coût des LLM ni le positionnement par cas (Channel Analytics, Black Panther, équipe avec agent).  
\- La VM qui génère la documentation GenAI a disparu. La version de prod date du 30/09/2025, Thomas la déconseille. Il essaiera de la générer en local et de l'envoyer en PDF.  
\- Prochaines étapes : relancer Thomas, demander le contact du lead Talk2Data, échange de 30 minutes à fixer, finaliser la préconisation après réception de la doc.  
  
\#\#\# La demande de Frédéric (17/11/2026)  
\- Mohamad Albilani a quitté l'équipe. Thomas Brossé le remplace en attendant, à un niveau moindre. Frédéric cherche quelqu'un du même niveau.  
\- Plusieurs équipes font leur solution IA / chatbot BI : Channel Analytics (Catwoman) l'a fait, Black Panther (Pierre) veut faire pareil, une équipe a commencé un agent.  
\- Mon rôle : assurer la cohérence et dire quand conseiller une solution plutôt qu'une autre. Enjeu : l'usage des LLM sera facturé.  
\- Consigne : échanger avec Thomas sur tout sujet de chatbot IA dans le train.  
  
\#\#\# Les solutions  
\- MAESTRO : socle agentique transverse d'Orange Business (widget front, back agentique avec LLM Proxy, connecteurs FIND, SharePoint, Jira, ServiceNow, console, cadre sécurité). Premier use case : Knowly dans My Services / VIBE.  
\- AI First incube, MAESTRO industrialise, Dinootoo = point d'accès des collaborateurs internes.  
\- Talk2Data (enabler de l'AI CoE) : langage naturel sur des données gouvernées, lecture seule avec les droits de l'utilisateur, via Web UI, Dinootoo ou custom visual Power BI. En « MVP » dans « AI for BI » selon le deck AI CoE (à confirmer, l'intranet parle de POC).  
\- Sources Talk2Data selon la doc : Postgres, MySQL, SQL Server, CSV, Power BI. Selon Thomas : cubes Microsoft uniquement. Contradiction à clarifier.  
\- Seuls LangSmith et le LLM Proxy sont mutualisés. Pas de marketplace MCP / agents.  
\- Principe de l'AI CoE : « intégrer, ne pas multiplier », pas de POC sans validation du Business Owner.  
\- Coût LLM : prévision 2026 de 510 k$ (\~455 k€), dont 141 k$ au T4, répartis entre entités dont GDO.  
  
\#\#\# Ce que Thomas m'a dit (19/11)  
\- Il accompagne, ne développe pas. Les équipes doivent le voir tôt.  
\- Pas de décideur unique. Une revue d'architecture technique regroupe l'IA, Digital Tech et d'autres architectes. Le cadre IA global n'est pas défini.  
\- Talk2Data clairement recommandé (générique, plusieurs mois d'avance).  
\- Données sensibles : solutions selon la criticité (modèles externes ou Live Intelligence chez Orange Business), équipe de gouvernance IA.  
\- Base centralisée : oui à un point central, mais pas l'EDH pour la restitution (trop lent). À terme Fabric et le standard de Steve.  
\- Agent unique ou par équipe : dépend de la souveraineté (Live Intelligence tourne sur GCP) et du public. MAESTRO pour les portails.  
  
\#\#\# Ma première préconisation (à confirmer)  
\- Langage naturel sur un Power BI existant → Talk2Data.  
\- Assistant à exposer dans un portail ou un parcours → MAESTRO.  
\- Données sensibles → voie Orange Business / Cloud Avenue (LLM Proxy LI, LI Studio en bêta).  
\- Sans contrainte de souveraineté → voie Innovation / GCP (LLM Proxy INNOV en prod).  
\- Pas de POC sans accord du Business Owner ni inscription au catalogue.  
\- Channel Analytics : documenter puis comparer à Talk2Data. Black Panther : ne pas démarrer en propre avant vérification.  
  
\#\#\# Points ouverts  
\- Compatibilité Talk2Data avec les cubes SSAS et les bases relationnelles.  
\- Maturité de Cloud Avenue (bêta), conditions d'onboarding MAESTRO.  
\- Présence des chatbots de Channel Analytics et Black Panther dans le catalogue Data & AI.  
\- Coût LLM par équipe. Forme et date du livrable attendu par Frédéric.  
\- Noms à confirmer : lead Talk2Data (transcrit « Carli Musama »), contact « Abdel… ».  
\- Ritesh Mahajan et Ashish Khatri pensent que Talk2Data apporterait de la valeur aux Power BI existants (GDO Sourcing).  
  
English: Frédéric asked me to keep the AI-for-BI solutions consistent across DAIJOUR teams and to say when to recommend which one, since LLM usage will be charged back. After meeting Thomas Brossé on 19 November 2026, my first draft is: Talk2Data for natural language on existing Power BI, MAESTRO for assistants exposed in portals, and the platform chosen by data sensitivity. It stays a draft until Thomas sends the up-to-date GenAI documentation.  
  
\---  
  
\#\# Sujet : PO Automation — validation des PO / PR entre Orange Business et Orange Cyberdefense  
  
\#\#\# Statut le plus récent (fin novembre 2026)  
\- Point Fred / Ines / moi (\~17 min, après le 17/11). La Finance (Ines) a dépriorisé son cas, n'a rien développé (maquette seulement), leur PO quitte le projet dans 2-3 semaines. Source : fiche « Automatisation & IA du processus PO ».  
\- Ines : logique simple, POC sur fichier plat = 2 semaines de dev max. Le coût est dans la connexion à 3 applications et dans Fusion qui refuse l'accès.  
\- Fusion bloque l'API pour tous. Reste le RPA (robot qui simule un utilisateur), outil transverse sous licence.  
\- Décision de Fred : démarche côté RPA avec son collègue Bertrand, et pitch à une PO « workflow service(s) » (WaaS).  
\- Dernier mail : Fred à Mélanie, « Use case : validation des PO - avis pour WaaS », moi en copie : « Ça me semble adapté à WaaS ». Demandeur : Florian Kung (GDO/GPS/CSU).  
\- Ticket : GDAIUCPS-783 « \[RP\] - Dinootoo Agent needs to validate Purchase Request from Orange Business to Orange Cyberdefense ».  
\- Fred tient Mohamed au courant. Le sujet traîne depuis juin et Florian relance.  
  
\#\#\# Le besoin  
\- OCD fournit les services cyber, Orange Business les vend, GDO/CSU porte les ressources OB qui travaillent pour OCD. Beaucoup de PO/POR internes entre OB et OCD.  
\- Processus : cotation OCD en PDF libre par mail, ressaisie manuelle dans Quoto/COTO par 2 ETP en Inde, génération d'un Gold Order, validation de la PR/PO dans Fusion ou MFPS (migration vers Fusion), tout passe par Guillaume puis Florian selon la « PR approval guideline » (guidelline\_for\_PO\_approval\_20260506).  
\- Florian veut un agent (Dinootoo) qui analyse la PR face à la guideline et remonte les écarts avant validation humaine.  
\- Prototype de Florian (Dinootoo, Claude Sonnet 4.6, « SOS Management 2.1 ») : 4 contrôles conformes sur 5, le Gold Order à valeur zéro remonté. Ce n'est pas l'architecture cible.  
  
\#\#\# Contrôles de la guideline  
\- Valeur PR = valeur de la cotation OCD (montant et devise).  
\- Produit FPC dans S79, S77, F35, F19, S60 (S79 sans matériel).  
\- OTC/MRC cohérent avec la durée (12 mois = 12 lignes MRC).  
\- Entité fournisseur = entité OCD (GS5/0819 Suisse, GNK/0811 Pays-Bas, GPI/0822 Portugal, GGM/0872 Royaume-Uni).  
\- Management codes DPS09, DPS10 (build), DPS13 (run), DPS22/23.  
\- Zero Gold Order : jusqu'à 5 Gold Orders = captures 1+N, au-delà pré-approbation par mail à Guillaume, Florian et Vadisha.  
\- S27 bucket, S25/S16/S01/S89 = erreur probable, purchase on behalf, réception et clôture.  
\- Cas PMI : Requisition 819-1000000029, cotation Q-54934-1, OTC 86 400 EUR (120 jours de conseil Akamai), Orange Cyberdefense Switzerland, Gold Order 10-1745371 à 0,00 EUR.  
  
\#\#\# Approche retenue (design)  
\- Pré-contrôle avant validation humaine, trois niveaux : règles déterministes en configuration, LLM limité à l'extraction documentaire (PDF, mails, captures du Gold Order, sortie JSON), escalade humaine.  
\- L'agent recommande et alerte, il n'approuve jamais.  
\- Choix du modèle selon la sensibilité des données. Changer de modèle = configuration.  
\- Pilote proposé : branche A FPC standard + Zero Gold Order, autres branches détectées et escaladées.  
\- Avis de Mohamad (expert IA de l'équipe architecture) : avis favorable (pas « validé »). Tout agentique déconseillé (hallucination, coût). Données sensibles = modèles internes (Mistral, GPT-OSS, Qwen) et Bleu. Python/LangGraph, PG Vector, Redis, LangSmith. Vrai risque = adoption métier. Commencer par formaliser le workflow en arbre de décision validé par Guillaume et Florian.  
  
\#\#\# Alignement avec la Finance (Yahya Bouzoubaa, Frédéric Gallay)  
\- Réunion d'alignement \~34 min (14/10/2026, date à confirmer) : pas de développement commun, partage d'expérience.  
\- Finance : qualité analytique, sources Fusion / X-tracker / Excel, petit modèle ML pour prédire le CC3, POC avec data India.  
\- Fusion : pas d'API, le responsable refuse l'accès (refonte vers un processus unique). Valdea = RPA de l'équipe automatisation groupe, sans IA.  
\- Ines Yacoubi (29/10) : workflows similaires, deux processus distincts PO et PR, grand potentiel de réutilisation.  
\- Options d'organisation de Fred (17/11) : stream FINANCE seul, mixte (architectes alignés, développeurs de chaque côté), autres.  
  
\#\#\# Chiffres  
\- Environ 100 PO par mois, \~80 % sous 100 k€, coût manuel estimé 400 à 500 k€ par an (à consolider). Source : mail de Fred à Mélanie.  
\- « Plus de 100 PO par an » dans le mail de Florian du 09/06 : incohérence par an / par mois jamais tranchée.  
\- 2 ETP de ressaisie en Inde.  
  
\#\#\# Points ouverts  
\- Workflow de contrôle non validé par Florian et Guillaume.  
\- PO vs PR : même objet ou non.  
\- Accès à Fusion, périmètre et gouvernance RPA / WaaS.  
\- Scoring de sensibilité non fait. Hébergement de Dinootoo.  
\- Fichier audio de la réunion téléversé sur transcribe.so (non transcrit) : à supprimer depuis le compte.  
  
\#\#\# Personnes  
\- Florian Kung (demandeur, OBS/GDO/CSU), Guillaume (valide les PO), Vadisha, Sylvain Courteille (co-porteur), Frédéric Treussard (décide), Mohamad (expert IA), Yahya Bouzoubaa (Finance/DT), Frédéric Gallay (Finance), Ines Yacoubi (AiCOe), Mélanie (PO WaaS), Bertrand (RPA).  
  
\#\#\# Historique  
\- 09/06/2026 : mail de Florian.  
\- Réunion Treussard + Florian, puis réunion Sylvain + Florian pendant mon absence.  
\- Réunion d'architecture du jeudi : go de Mohamad, puis go de Frédéric pour un point à trois.  
\- 14/10/2026 : alignement avec Yahya et Gallay.  
\- 15/10/2026 : Fred propose d'attendre la réponse d'Ines.  
\- 29/10/2026 : réponse d'Ines.  
\- 17/11/2026 : mail de Fred à Ines (options d'organisation).  
\- Fin novembre : point Fred / Ines / moi, puis mail de Fred à Mélanie (WaaS).  
  
English: PO Automation is an AI-assisted pre-check of purchase requests between Orange Business and Orange Cyberdefense, requested by Florian Kung. The agreed design is deterministic rules plus an LLM only for document extraction, with a human always approving. Finance deprioritised its similar case and Fusion has no API, so Frédéric is now exploring RPA and the WaaS team. I am copied and support on architecture.  
  
\---  
  
\#\# Sujet : FinOps AI (suivi des coûts LLM à l'échelle d'Orange Business)  
  
\#\#\# Statut le plus récent  
\- Epic FinOps AI : suivi des coûts LLM à l'échelle d'Orange Business. Source : mémoire (/areas/finops-ai).  
\- En octobre 2026 j'ai décliné un staffing à 100 % faute de disponibilité.  
\- Je prends une vue globale du sujet avec Nicoleta et je l'aide à démarrer avec une première analyse.  
  
\#\#\# Éléments liés  
\- Coût LLM groupe : prévision 2026 de 510 k$ (\~455 k€), dont 141 k$ au T4, répartis entre entités dont GDO. Le chiffre S1 « 261 621 k$ » est incohérent, ne pas le citer. Source : fiche « Réunion hebdomadaire avec Frédéric ».  
\- Frédéric rappelle que l'usage des LLM sera facturé aux équipes : c'est un critère de la préconisation IA BI.  
\- Référentiel Fabric : le FinOps de capacité est peu outillé (pas de règles de dimensionnement F-SKU, seuils de throttling, pause/reprise). Source : fiche « Documentation d'architecture Fabric ».  
\- Étape « Operate » du Data Project Journey : FinOps (consommation, coûts).  
  
English: FinOps AI is an Orange Business epic to track LLM costs. In October 2026 I declined a full-time role but I support Nicoleta with an overall view and a first analysis. The 2026 LLM cost forecast is about 510 k USD, which matters for my AI-for-BI recommendation.  
  
\---  
  
\#\# Sujet : Réunion d'architecture du jeudi  
  
\#\#\# Statut le plus récent  
\- Réunion hebdomadaire de l'équipe architecture, le jeudi, animée par Ronan. Steve, Mohammad, Thomas Brossé y participent.  
\- 12/11/2026 : j'y ai présenté l'audit du train avec Nicoleta (voir sujet Audit). Source : présentation réunion 12 nov 2026.  
\- Mohssine veut que j'y porte le sujet formation / bac à sable Fabric avec Nicoleta.  
\- Réunion de 30 min sur la Data Platform OBS (date non indiquée, Steve et Alexandre) : migration EDH vers Fabric = beaucoup de rebuild, Data Platform OBS cible fin 2027 / début 2028, guichet de gouvernance des données, Bronze/Silver/Gold par projet défendu par Alexandre, data mesh sans modèle ni équipes par domaine, modèle jugé très centralisé. Steve doit envoyer sa présentation. Source : fiche « Réunion d'équipe architecture hebdomadaire ».  
  
\#\#\# Réunion du 05/11/2026 (transcription très bruitée)  
\- Fabric sur Orange0 : souscriptions créées côté Innov, capacités bloquées par les policies sécurité.  
\- Fabric sur Bleu : services déployés par Microsoft, modèle opérationnel à définir, plutôt T2 2027 selon Alexandre. Ontologie (Fabric IQ) sur Bleu pas avant 2028 (à confirmer).  
\- Consolidation des plateformes data (Steve) : Digital et billing traités, inventaire des plateformes DSF via Ronan, design de la plateforme cible (transfert EDH vers Fabric, capacités, data contracts). Ronan demande le lien avec la plateforme d'intégration (IPS).  
\- BIDA veut héberger un portail web sur Bleu, sensibilité probablement 4 ou 5. Cible de tous les projets BI = Fabric sur Bleu, Orange0 seulement pour PoC.  
\- Le top management ne communique pas assez. Miguel a mandat pour converger les plateformes data.  
\- Mes actions : présenter l'audit le jeudi suivant, partager le document de principes des métriques d'usage BI (à valider avec Steve), suivre BIDA.  
  
\#\#\# Réunion du 24/09/2026  
\- Migration EDH vers Bleu : copie difficile, lien dédié plafonné à \~1,5 Gb/s, kits et bastions en place, Kafka en DMZ Bleu en construction, cluster dédié demandé.  
\- Sortie de Cloudera : études de reprise EDH vers Fabric, alternative temporaire en attendant Fabric sur Bleu. Roadmap Bleu par Jean-Laurent. Outil de data catalog « Takama » testé (nom à confirmer).  
\- Data Layer (Steve) : recrutement d'un Epic Owner, communication prévue vers les plateformes auditées, Fabric Azure bloqué en attente de 14 souscriptions (Alexandre), connectivité Orange Zero testée par Marie.  
\- Structuration Fabric : par organisation (fragile), Ronan propose fonctionnelle (use cases / données), question du billing. Séminaire 12, 13, 14/10/2026.  
\- Mohammad : motivation = souveraineté des données, la fin de Flexible Engine change les échanges de fichiers, tester les flux.  
\- Risque Power BI remonté par Aurélien (voir sujet Power BI / Bleu). Projet TTM absent d'Orange Carto (voir sujet TTM).  
\- Actions : Ronan envoie à Steve le doc de structuration fonctionnelle, Steve partage le lien Confluence Fabric, je demande à Alexandre les droits sur la doc Fabric.  
  
English: Every Thursday I attend the architecture team meeting led by Ronan, with Steve. Key topics this autumn were the EDH move to Bleu, the Fabric programme and its delays, the Power BI Cloud and Bleu issue, and BIDA. I presented the DAIJOUR audit there on 12 November 2026.  
  
\---  
  
\#\# Sujet : NewCo, Mosaïque et Fabric  
  
\#\#\# Statut le plus récent (novembre 2026)  
\- Risque 2027 « Démarrage NEWCO » classé ÉLEVÉ : des choix d'architecture de reporting non tranchés retardent les études et l'ingestion. Il faut trancher vite la cible de reporting. Source : présentation du 12/11/2026.  
\- L'étude d'ingestion NewCo pour le reporting est bloquée par une décision d'architecture : temps réel dans l'outil ou dashboards analytiques chez DAIJOUR. Source : fiche « DAIJOUR train review préparation ».  
\- NEWCO : chantiers Obligation management, CPQ, CLM, en phase « Analyzing ». Source : fiche « Réunion d'équipe architecture hebdomadaire ».  
  
\#\#\# Contexte (septembre 2026)  
\- NewCo : grand programme de modernisation du business Orange porté par Digitale Technologie. Outils ServiceNow, Splunk, Conga/CLM. En phase d'étude.  
\- SM 2.0 adossé à NewCo : observabilité (Splunk), incidents/changements (ServiceNow / Unified Desk), reporting client porté par Mosaïque.  
\- Mosaïque : reporting contractuel pour clients externes, premier programme entièrement sur Fabric, ressources dédiées. Zakaria a la seule licence Fabric via Mosaïque.  
\- Senso : nouveau projet du train CPUC aussi sur Fabric.  
\- Ma mission (fixée par Frédéric) : auditer les activités de l'équipe NewCo, évaluer l'impact de Fabric, étudier le lien avec l'équipe d'Ankit. Restitution au PI de septembre.  
\- Frédéric : le sujet Fabric/NewCo était prioritaire, à clarifier avant le PI de septembre.  
  
\#\#\# Faits  
\- Fabric tourne sur le tenant Orange0 (« Tenant 0 », « Customer 0 »), maintenu par Orange Innovation.  
\- Accès à Orange0 conditionné à un score de sensibilité sous un seuil validé par un board, sinon dérogation.  
\- Listes : verte (clients non sensibles) et blanche (sensibles). Les premiers cas NewCo démarrent avec des données de test puis des clients liste verte.  
\- Calendrier donné par Younes : Fabric sur Azure vers janvier 2027, Fabric sur Bleu vers mai 2027.  
\- Deux sujets distincts : nouveau projet NewCo directement sur Fabric, migration des applications existantes (Steve).  
\- Pas de couche BI dédiée dans la réflexion Fabric.  
\- Groupe de travail Fabric entre architectes des 3 trains (CPUC, Mosaïque, DAIJOUR), commencé sans formalisation.  
  
\#\#\# Points ouverts  
\- Délai de la connectivité Tenant 0 ↔ Bleu.  
\- Répartition Mosaïque / Senso entre Younes et Chafik (contradictoire).  
\- Lien avec MOSAÏQUE pour le reporting interne (voir sujet Internal Performance dashboard).  
  
\#\#\# Personnes  
\- Younes (architecte système, Senso), Chafik (Mosaïque ou Senso), Martin (chef de projet infra Mosaic), Kevin (BA Mosaic), Ankit (cas d'usage réglementaire/contrat), Ronan (connectivité), Franco (infra). Noms issus de transcriptions, à confirmer.  
  
English: NewCo is Orange's large business modernisation programme (ServiceNow, Splunk, Conga/CLM), with Mosaïque as the first customer reporting programme built fully on Fabric. In September Frédéric asked me to assess NewCo's architecture and Fabric impact. By November, the undecided reporting target for NewCo was flagged as a high 2027 risk.  
  
\---  
  
\#\# Sujet : BIDA Datahub (PSTGR-662) et revue Sales Analytics / IOPS Perf Analytics  
  
\#\#\# Statut le plus récent (novembre 2026)  
\- Sujet clos pour DAIJOUR. Frédéric : « on arrête tout et on ne sollicite pas l'équipe de Deneen ». Source : fiche « Architecture review request for Sales Analytics ».  
\- Miguel Alvarez : une seule revue, d'alignement plateforme, sous Jean-Laurent et T\&A (solution existante).  
\- J'ai informé Ronan : BIDA est une plateforme existante, transverse, sur Cloud Avenue, pas une solution DAIJOUR. La partie BI est traitée avec Steeve dans la convergence Fabric. Renvoi vers Steeve et le data architecture circle.  
\- Une éventuelle dépendance d'une équipe DAIJOUR à BIDA est à signaler dans l'audit, sans reprendre le sujet.  
\- Réunion archi du 05/11 : BIDA veut héberger un portail web sur Bleu, sensibilité probablement 4 ou 5.  
  
\#\#\# Ce qu'est BIDA  
\- Plateforme Power BI Report Server (bida.equant.com, datahub.bida.equant.com), pas une équipe.  
\- Héberge les cockpits de Black Panther, hors processus Orange (pas de Refsam ni de RLS).  
\- MSBI Portal = Power BI Report Server officiel géré par Digital Technologies. BIDA = un autre Report Server.  
\- Court terme : BIDA peut absorber des besoins urgents de reporting interne (Internal Performance dashboard, 12/11).  
  
\#\#\# Chronologie  
\- Mail de Youness Atki : revue demandée pour « IOPS Perf Analytics » (code Carto 0N3 = Sales Analytics), rationalisation de Sales Analytics dans le train CPUC (LPMOBSDAI-126).  
\- Abdellatif Trimech : la demande est pour moi et Frédéric.  
\- Kishan Bhalala : la partie BI (SQL Server, Power BI, cubes SSAS, \~35 bases) est déjà discutée avec l'équipe de Miguel pour Fabric (Bleu). Il demande un environnement Bleu (Kubernetes + PostgreSQL) pour la partie web, afin de libérer ses VM Cloud Avenue.  
\- Funnel Committee (Frédéric) : pas d'urgence, comprendre l'existant, préparer le design sans démarrer. Pooja Sharma : occasion de poser la gouvernance.  
\- Deneen Goddard conteste la double revue (BIDA transverse, premier pas pour décommissionner Cloud Avenue).  
\- IOPS Perf Analytics = solution de Captain America selon un PIP (non confirmé). Confusion possible avec IOPS Analytics (Dr Strange).  
  
\#\#\# Points ouverts  
\- Frédéric veut-il une vision de ce qui est planifié avec Steeve pour la partie BI de BIDA ?  
\- « Azure » dans le fil = tenant Bleu ? À confirmer par Kishan.  
\- Propriétaire de la plateforme BIDA non identifié (à demander à Pierre Loreille).  
  
English: BIDA is a cross-team Power BI Report Server platform on Cloud Avenue that hosts Black Panther's cockpits, not a DAIJOUR team. Kishan asked to host its web part on Bleu (ticket PSTGR-662). Miguel Alvarez decided on a single platform alignment review outside DAIJOUR, and Frédéric closed the topic on our side.  
  
\---  
  
\#\# Sujet : Internal Performance dashboard (reporting de performance interne ITSM)  
  
\#\#\# Statut le plus récent (fin novembre 2026)  
\- Vincent Ponnen (écrit aussi « Vincent Poney ») pilote en transverse. Je n'ai pas encore d'invitation, je dois relancer. Source : fiche « Hebdo Mohssine / Mohamed » (20/11).  
\- Mail préparé pour Vincent « Internal reporting : suite au CR » : présentation d'audit jointe, proposition de la présenter et d'appuyer côté architecture, demande de 30 min avant le point de la semaine suivante, Frédéric en copie.  
\- Réponse à Frédéric préparée avec le lien SharePoint de l'audit (\[LIEN SHAREPOINT\] à remplacer).  
\- Mon rôle (à faire préciser par Frédéric) : architecte système DAIJOUR en appui de Vincent, pas chef de projet. Frédéric m'a conseillé de passer de « celui qui demande du travail » à « celui qui aide ».  
  
\#\#\# Réunion du 12/11/2026 (CR reçu de Frédéric)  
\- Objectif : cadrer un futur reporting de performance interne (ITSM : incidents et changes).  
\- Beaucoup de solutions BI réparties : BIDA, SO Data et SO Data V2, CIDRE, CDH/Elastic, BI Dataviz. Pour le reporting client, MOSAÏQUE donne une trajectoire. Pour l'interne : ni gouvernance ni trajectoire.  
\- Principe : pas de migration technique des dashboards DAS, pas de dashboard de plus. Réutiliser sources, Data Products et future librairie de KPI de MOSAÏQUE.  
\- Décisions : Epic officielle et gouvernance transverse mises de côté, cadrage du périmètre DAS d'abord, Vincent pilote, DAIJOUR portera le delivery plus tard, BIDA absorbe les besoins urgents au cas par cas.  
\- Travail de Vincent : partir de l'inventaire de Jean-Baptiste Foulquier (Mohssine récupère la dernière version), zoomer sur CIDRE, CDH/Elastic, BI Dataviz, rencontrer les utilisateurs, exploiter l'audit de Mohamed et Nicoleta.  
\- Calendrier : dépend de OSM/ServiceNow, Fabric sur Bleu, MOSAÏQUE. Q2-Q3 2027 cité à l'oral, non confirmé.  
\- Besoins connexes : Cockpit 360 (Xavier Lecamu), BU Trust (Olivier Martel).  
\- Mes actions : partager le lien de l'audit, avec Nicoleta exploiter l'audit pour Vincent et définir l'architecture cible OSM/Fabric/MOSAÏQUE, participer au point suivant.  
  
\#\#\# Les 2 slides « Base discussion dashboards performance opérationnelle »  
\- Trois familles : opérations temps réel (ServiceNow/OSM), client/CSM/RSC (MOSAÏQUE, Fabric, EDH, OSM), dashboards spécialisés (GPS, FOPS/Ghost Rider, GCS, IOPS/BIDA).  
\- Slide 2 : « une seule capacité de reporting ITSM interne GDO » avec Epic officielle (que la réunion a reportée).  
  
\#\#\# Inventaire de Jean-Baptiste Foulquier  
\- Classeur « GDO Reportings et outils Analytics », 11 onglets, onglet Tools 66 lignes. SO Data Analytics environ 1 300 connexions mensuelles.  
\- Deck « GDO Performance V1.3 » (octobre 2024) : plus de 600 analytics sur 5 serveurs MSBI.  
  
\#\#\# Historique  
\- 10/11/2026 : point avec Frédéric, nouveau sujet plateformes BI hors DAS (CIDRE, CDH/Elastic, SoData, Calypso) gouvernées en silo.  
\- 12/11/2026 : réunion « Internal Performance dashboard ».  
\- 20/11/2026 : Vincent nommé sur la performance, pas encore d'invitation pour moi.  
  
\#\#\# Points ouverts  
\- Rôle exact, diffusion autorisée de l'audit (constats sensibles), qui couvre CIDRE / CDH / SoData côté architecture, date réelle de Fabric sur Bleu, orthographe Kevin Buisson / BUSSON (MOSAÏQUE).  
  
English: Frédéric wants to frame a single internal ITSM performance reporting capability instead of many siloed BI tools. Vincent Ponnen leads the discovery, DAIJOUR will deliver later, and the target will reuse MOSAÏQUE data products and Fabric. I support with the audit results and target architecture, but I still need an invitation and a clear role.  
  
\---  
  
\#\# Sujet : Train review DAIJOUR, Functional View & WoW, PI Planning  
  
\#\#\# Statut le plus récent  
\- Train review DAIJOUR (Data & AI Portfolio) présentée le 03/11/2026, 10h-11h. PDF « DAIJOUR\_Review-Data-AI-Portfolio-Oct\_2026\_1 ». Mon pitch des slides 29-30 (patterns d'architecture) passé presque mot pour mot, sans question. Source : fiche « DAIJOUR train review préparation ».  
\- Réunion « Delivery & Value » (Abdellatif) : première pour le train, trajectoire, roadmap, valeur, blocages. Source : fiche « Hebdo Mohssine / Mohamed » (29/10).  
\- Groupe de travail Fabric entre architectes des 3 trains (CPUC, Mosaïque, DAIJOUR), sans formalisation, point régulier.  
  
\#\#\# Train review (DAIJOUR statement)  
\- Train review sur le modèle de CPUC, partie technique attribuée à moi par Frédéric.  
\- Demande : vue haut niveau de plusieurs patterns d'architecture, pas un schéma unique. Ne pas mettre en avant « Vida/Bida ». Ajouter Captain America.  
\- Patterns présentés : (1) Spark sur Bleu → Power BI Cloud (Catwoman), (2) DataIKU → Power BI Report Server (Captain Britain, Black Panther), (3) traitement dans l'EDH → Power BI et Qlik (Ghost Rider). À qualifier : Captain America, Dr Strange. Cible Fabric/OneLake depuis l'EDH sur Bleu.  
\- Retours de Frédéric : retirer EDH de la colonne source de Catwoman (c'est du stockage), nommer le service connu chez OB avec la techno entre parenthèses (ex. « BIDA (Power BI Report Server) »), placer les interactions sous la cible.  
\- Slide portfolio (29/10, Mohssine) : Black Panther = BI Data Visualization Directory (Power BI), Ghost Rider = OBS/OBF MSBI Portal (Power BI), Bouygues ClickView Portal (Qlik) seul serveur Qlik, Captain Britain = Power BI côté OBS MKT, Dr Strange = CSO et OTW, Captain America absente.  
\- Deck final : Squads Roles (RTE, PM, System Architect, 42,2 FTE), Solution assessment 14 applications, BI Roadmap, 5 risques dont « Fabric migration ».  
\- Fred juge le risque Fabric faible : les équipes ne savent pas encore si ni comment la migration les touchera.  
\- Incohérences relevées dans le deck : Business Value « ?k€ », « 0 in Run », jalon Lead time \#3, risque Fabric LOW.  
\- Données d'adoption : Dr Strange CSO 10-15 utilisateurs, OTW 1500+ (estimation), Catwoman 53 actifs sur 102 (gain annoncé 393 600 €/an, 357 000 € de coûts évités), 807 : 260 actifs pour 511 accès REFSAM, GPS Workforce 25 actifs sur 53 inscrits, CSU Workforce MVP 5 utilisateurs, Ghost Rider taux d'erreur \< 20 %.  
  
\#\#\# Groupe DAIJOUR Functional View & WoW  
\- Formé après la rétrospective I\&A et la présentation PIP. Kickoff le 28/09/2026. Premier draft fin octobre, proposition consolidée mi-novembre.  
\- Trois axes : WoW actuel et futur, ce sur quoi travaille le train, vision d'architecture.  
\- J'étais pressenti pour présenter la vision d'architecture (« subject to confirmation »).  
\- Sujets du groupe : 1 Work Organisation (je co-porte), 2 DAIJOUR Vision (Pooja, Frédéric, Oodaye, Prachi), 3 Management View (les PO), 4 Team Org (Prachi, Nathalie), 5 ART Interlocks (Oodaye). Ordre : 1 et 2, puis 3 et 4, puis 5.  
\- La propriété des data products entre CPUC et DAIJOUR est une décision de gouvernance, pas d'architecture.  
  
\#\#\# PI Planning (PIP)  
\- Je suis arrivé comme architecte système data du train (System Architect Data depuis juillet 2026, à confirmer), présenté par Frédéric.  
\- Frédéric note de la démotivation dans le train (attention tournée vers la GenAI plus que la BI) et compte sur moi pour structurer Fabric dans les 6 mois.  
\- PI \#6, vue des 7 équipes : Captain Britain SIM (risque FLIP API refusé, ISTrack sans API), Black Panther Cockpits & 807 (dépendance GPS/CSU Workforce au train CPUC), Catwoman Channel Analytics (lien Power BI ↔ Bleu), Captain America IOPS Perf Analytics (dépendance Partner Office Initiative), Dr Strange IOPS Analytics (datasets CLM), Ghost Rider FOPS Analytics (données UnifyDesk manquantes, High/High), The Atom EDH (migration EDH v3, équipe pivot).  
\- Rétrospective PI \#6 : confiance 4,3/5. Mon item : « Stop doing — raising governance blockers at the last minute ».  
\- Consolidation Roadmap en 5 phases : Inventory (mars-juillet 2026), Kick Off (juin 2026), Design Platforms (juin-sept 2026), Build Platforms (oct-déc 2026).  
  
English: I prepared and presented the technical part of the DAIJOUR train review on 3 November 2026, showing the train's architecture patterns and the Fabric target. I also co-lead the Work Organisation topic of the DAIJOUR Functional View and Ways of Working group. At PI Planning I was introduced as the train's system architect, expected to bring structure to the Fabric migration.  
  
\---  
  
\#\# Sujet : App Souffleur et suivi des réunions  
  
\#\#\# Statut le plus récent (27/11/2026)  
\- J'enregistre mes réunions DAIJOUR avec mon app Souffleur. Les comptes rendus arrivent dans le dossier Google Drive Daijour/Réunions. Source : mémoire projet Daijour (app-souffleur-reunion), fiche « Réunion App » (27/11).  
\- Le dossier Réunions qui reçoit les comptes rendus a été créé le 27/11/2026. Un autre dossier Réunions, vide, existe aussi dans le Drive. Source : fiche « Réunion App ».  
\- Un fichier test-autorisation.md (2 octets) est présent dans Réunions.  
\- Le dossier Daijour/Réunions n'existait pas au 26/11 matin. La fiche indique que je l'ai créé le 26/11, puis que les comptes rendus arrivent dans un dossier créé le 27/11 (à clarifier).  
\- La discussion « Réunion App » du projet Daijour suit ces réunions : date, participants, résumé, décisions, actions (qui, quoi, quand), points ouverts, lien avec les sujets (audit, Fabric, Power BI / Bleu, TTM, DB on Blue) et changements.  
\- Le fichier base-souffleur.md (dossier Daijour/Base) est la base de connaissances lue par l'app.  
  
\#\#\# Réunions enregistrées par l'app  
\- 27/11/2026 à 11h19 : architecture globale à l'échelle de l'entreprise.  
\- Participants : moi, Personne 2 et Personne 3 (non identifiés par l'app).  
\- Sujet : faisabilité d'une architecture globale à l'échelle de l'entreprise pour des projets communs.  
\- Organisation envisagée : contributeurs par projet et sous-contributeurs alimentant un projet commun unique.  
\- Difficulté principale : gouvernance et validation des évolutions faites sur une partie du schéma.  
\- Décision : architecture à l'échelle de l'entreprise envisagée via une organisation par projet commun.  
\- Action : Personne 3 présente l'utilisation et le fonctionnement de son outil (pas de date).  
\- Point ouvert : qui valide qu'une évolution sur une partie du schéma est conforme pour l'ensemble du projet.  
\- Transcription courte (environ 1 min 30), réunion probablement non enregistrée en entier.  
\- Lien possible avec la vision d'architecture, le groupe Functional View & WoW et la gouvernance d'architecture du train (à confirmer).  
  
English: I record my DAIJOUR meetings with my Souffleur app. Minutes arrive in the Daijour/Réunions Drive folder. The first minute seen, dated 27 November 2026 at 11:19, covers the feasibility of an enterprise-wide architecture organised around shared projects. The open point is who validates that a change to one part of the schema is compliant for the whole project. The recording is short and probably incomplete.  
  
\---  
  
\#\# Sujet : Hebdos avec Mohssine Amhachi  
  
\#\#\# Statut le plus récent : hebdo du 26/11/2026 (17 min)  
\- Black Panther / DB on Blue : le serveur WFM Reporting est en France (Val-de-Reuil), support en Roumanie (Christian Ricaudeau). Je réoriente vers une base proche du serveur ou une API. Point le 27/11 10h-10h30 avec Frédéric.  
\- Usages BI : le point à 3 du mardi a été annulé par Frédéric. Je vois Frédéric le 27/11 au matin. Mohssine prépare un export généralisable et vérifie son accès manager le 27/11.  
\- Audit : Nicoleta revient la semaine suivante (à confirmer lundi). 4 rapports sur 5 restent à relire. Je fixe la réunion Catwoman après son retour.  
\- Mes actions : réorienter l'analyse Black Panther et envoyer le mail (Mohssine, Nicoleta, Frédéric, OD en CCI), parler usages BI avec Frédéric, fixer la réunion Catwoman.  
  
\#\#\# Hebdo du 20/11/2026 (14 min)  
\- Usages BI : Jonathan n'est plus lead, Hajar renvoie vers Sakshi. Plan fichier manuel : export de la table de stats par Michael, modèle et documentation par moi, rôle super admin à demander à Arch. Mail récap pour Frédéric rédigé.  
\- Fabric : pas d'avancée. Nicoleta absente cette semaine et la suivante. Vincent Poney nommé sur la performance, je dois relancer pour une invitation.  
  
\#\#\# Hebdo du 12/11/2026 (22 min)  
\- Usages BI : Hajar oriente vers Jonathan Fouisa (FKF, serveur Power BI international Brésil/Égypte). Relance mardi avec Ilias en sponsor. Frédéric veut la solution la plus simple. Document de constat sur deux solutions (fichier ou automatisation).  
\- Fabric : insister auprès de Steve sur le calendrier à 14h30.  
\- Partage de connaissance : proposer des sessions Fabric dans le train.  
  
\#\#\# Réunion « \[Fabric\] Échange migration » du 12/11/2026 (29 min)  
\- Steve, Lydie, Mohssine, moi, Nicoleta. Périmètre limité à BI Data Visualization Directory (une trentaine de rapports, SQL Server, jobs Talend, réseau compatible Fabric).  
\- Onboarding en 6 étapes (Lydie). BI Data Visualization Directory parmi les premières applications du MVP sur Bleu. Aucune date. Steve renvoie vers Alexandre Saclé.  
  
\#\#\# Hebdo du 05/11/2026 (32 min)  
\- Usages BI : rien côté API pour la BI, je porte la solution BI. Périmètre : MSBI Portal, BI Data Visualization Directory, FKF.  
\- Fabric : communication attendue fin novembre voire décembre.  
\- Formation : réunion mensuelle des BO Fabric (Alexandre, Jean-Laurent Costeux), pas de bac à sable, piste de projets « formation » par ticket. Je porte le sujet en réunion d'architectes.  
\- Mohssine devient officiellement le manager de Nicoleta. Elle travaille avec moi sur l'audit, TTM, formation / bac à sable.  
  
\#\#\# Point avec Steve du 29/10/2026  
\- Communication des vagues reportée à novembre. Cible Fabric : Bleu dans tous les cas. Toutes les données B2B sur Bleu. Bleu pas avant début 2027, plutôt Q2 2027.  
  
\#\#\# Hebdo du 29/10/2026 (28 min)  
\- Slide portfolio pour Frédéric (nom officiel Orange Carto puis techno entre parenthèses). Vision par pattern validée.  
\- Réunion « Delivery & Value » (Abdellatif) le mercredi suivant 16h-17h.  
\- Catalogue : Mohssine relance Sakshi pour App ID, API key et URL.  
  
English: Mohssine Amhachi (OBS/GDO) is the manager I meet weekly. Our recent hebdos covered BI usage metrics for the catalogue, the Fabric migration calendar (still no dates), training and sandbox, the Black Panther database request and the audit review with Nicoleta. Next: meeting Frédéric on 27 November 2026.  
  
\---  
  
\#\# Personnes  
  
\#\#\# Management et train  
\- Frédéric Treussard (« Fred », OBS/GDO) : responsable DAS / Data & AI Skill Centers, mon manager de mission, manager et PO du train. Demandeur des Missions 1 à 3, de la cohérence IA BI, de PO Automation, de l'Internal Performance dashboard. Décide. Attendu : arbitrages, escalades (porteur DMZ / gateway), validation de mes démarches. Point avec lui le 27/11/2026.  
\- Sébastien : mon manager direct (mémoire projet).  
\- Mohssine Amhachi (OBS/GDO) : manager (hebdo chaque semaine), owner de BI DATAVISUALIZATION DIRECTORY, SPOC GDO sur la migration Fabric, pilote de la Mission 3, manager officiel de Nicoleta depuis le 05/11. Attendu : export d'usage, accès super admin catalogue. Lien hiérarchique avec moi à confirmer (Sébastien selon la mémoire).  
\- Nicoleta Popa (GDO) : architecte du train, co-auditrice, relit les rapports, travaille aussi sur Black Panther, Talend (VITAM), TTM, formation / bac à sable, FinOps AI. Absente jusqu'à fin novembre (retour à confirmer).  
\- Oodaye Peerahoo : RTE DAIJOUR, gouvernance d'architecture, présent aux audits Captain Britain et Black Panther.  
\- Prachi : groupe Functional View & WoW (mail de lancement, Team Org).  
\- Pooja Sharma : DAIJOUR Vision, a soulevé la gouvernance au Funnel Committee.  
\- Nathalie Rebeyrotte : Team Org, travaille avec Axelle sur GPS / CSU Workforce.  
\- Abdellatif Trimech (« Abdel ») : Data AI Portfolio, sponsor du MVP TTM, réunion « Delivery & Value ».  
\- Miguel Alvarez : Chief Data and AI Officer Orange Business, mandat de converger les plateformes data.  
\- Vincent Garnier : top Business Owner, sponsor du portefeuille (sous Miguel).  
  
\#\#\# Architecture et plateformes  
\- Ronan (Leboudec, à confirmer) : anime la réunion d'architecture du jeudi, a demandé la présentation de l'audit, propose une structuration Fabric fonctionnelle.  
\- Steve / Steeve Chandy (OBS/DIGITAL) : consolidation des plateformes data, Data Layer, programme Fabric, priorisation des use cases. Attendu : calendrier des vagues Fabric.  
\- Alexandre Saclé (ou Saker, Azure & Bleu Cloud Architect) : Business Owner Fabric / Power BI Cloud, seul à pouvoir donner les dates Fabric, droits sur la doc Fabric, gateway DMZ.  
\- Lydie : équipe Fabric, processus d'onboarding en 6 étapes, deck Data Project Journey.  
\- François Pradier : architecte d'entreprise, connectivité multi-tenant Azure public / Bleu.  
\- Mohammad : architecte, documentation des flux, souveraineté des données.  
\- Mohamad Albilani : ancien expert IA de l'équipe architecture, parti. Remplacé provisoirement par Thomas Brossé.  
\- Mohamad (expert IA) : avis favorable sur l'approche PO Automation (à distinguer de Mohamed).  
\- Thomas Brossé : accompagnement IA (bonnes pratiques, criticité des données), recommande Talk2Data, doit m'envoyer la doc GenAI.  
\- Jean-Laurent (Costeux) : roadmap Bleu, revue d'alignement plateforme (avec T\&A), réunion mensuelle des BO Fabric.  
\- Zakaria (Nouioura) : référence terrain Fabric, licence via Mosaïque, a présenté Fabric et Mosaïque.  
\- Younes / Youness Atki (OBS/MKT) : architecte système (Senso), a transmis la demande IOPS Perf Analytics.  
\- Chafik : architecte Mosaïque ou Senso (à confirmer).  
\- Rohan Pawar : Portfolio Architect, revue Data & AI de TTM.  
\- Marie : architecte, test de connectivité Orange Zero.  
\- Tejinder Bedi (OBS/DIGITAL) : évaluation d'industrialisation applicative (DASSUP-9199).  
  
\#\#\# Équipes du train (POs et contacts)  
\- Aurélien Magras : PO Catwoman (Channel Analytics), porte la responsabilité technique, profil technique, porteur du blocage Power BI Cloud / Bleu.  
\- Vlad Farcas : Epic Owner Catwoman. Business Owners Catwoman : Anne-Sophie Merimee, Philippe Ribeiro, Olivier Baillau Veillard. Équipe : Pauline Sauvage, Romain Dubois, Manale El Gaamouss, Karen Da Zoclanclounon.  
\- Kanika Hans : PO Captain Britain (Smart Inventory). Harsh Purohit : Tech Lead (aussi point d'entrée catalogue). Ashish Khatri : Solution Architect. Sandeep Nalawade : Epic Owner (aussi TTM).  
\- Ankit Bhatnagar : PO Dr Strange (CSO, OTW). Preeti Bisayati : Scrum Master. BO : Thibault Kerrand, Chandan Sharma.  
\- Aicha Boukerma : PO Ghost Rider (FBO Analytics Portal). Lead Techs : Yann Theodin (SODATA), Pierre Philouze (360ST, DFE), Ismail Akaaboune (360SC), Frédéric Villemin (THEMIS), Sarah Miloux (CBOABOS).  
\- Pierre Loreille : PO Black Panther (non technique). Alessandra Ferreira : Epic Owner (orthographe à confirmer).  
\- Peter Hart : Black Panther, Project Owner Data Solutions and Observability (Scrum Master selon Axelle), demandeur de DB on Blue.  
\- Axelle Gautier : data analyste GPS et CSU Workforce, ticket DASSUP-9199.  
\- Calina Nistor : administre le serveur WFM-Reporting. Christian Ricaudeau : équipe support en Roumanie.  
\- Captain America : équipe IOPS Perf Analytics, non auditée, refuse de collaborer.  
  
\#\#\# TTM  
\- Ashish Khatri : IT Architect de TTM, présente au portfolio, doit fournir une architecture unique à jour.  
\- Raphaelle Dubost : Business Owner TTM. Yusuf : équipe business. Arpita Bamane : PO. Vikas Kathuria : IT Portfolio Owner.  
\- Youssra Essabar (OBS/DIGITAL) : alerte portfolio. Sameer Madhekar ou « A LIENARD » : lead Software Asset Management (non tranché).  
  
\#\#\# Catalogue Data & AI (Mission 3)  
\- Sakshi Garg (AI Factory India) et Aman Bubna (OBS/MKT) : équipe du catalogue, Metrics SDK, app\_id / api\_key.  
\- Hajar Abbaoui (OBS/MKT) : Business Owner du train CPUC, manager de BI Factory, ownership des BI Dashboards.  
\- Jonathan Fiuza / Fouisa : ancien backend FKF, n'a plus la propriété du backoffice.  
\- Arch : gère le rôle super admin du catalogue.  
\- Michael : extrait la table de stats d'usage. Nicolas Quentin : ORAGE, HIGHLIGHTER, AI First I Get. Mohammed Badawy : métrologie Power BI.  
\- Ilias, Younès, Youssef, Ankit : équipe BI Factory.  
  
\#\#\# PO Automation  
\- Florian Kung (OBS/GDO/CSU) : demandeur. Guillaume : valide les PO. Vadisha : pré-approbations au-delà de 5 Gold Orders.  
\- Sylvain Courteille (OBS/GDO) : co-porteur avec moi.  
\- Yahya Bouzoubaa (OBS/DIGITAL) : cas Finance. Frédéric Gallay (OBS/FIN) : référent Finance.  
\- Ines Yacoubi (OBS/MKT) : product manager AiCOe, use cases finance.  
\- Mélanie : PO WaaS. Bertrand : RPA.  
  
\#\#\# Internal Performance dashboard  
\- Vincent Ponnen (ou Poney) : pilote transverse. Jean-Baptiste Foulquier : auteur de l'inventaire BI. Kevin Buisson : MOSAÏQUE. Thibaut : roadmap OSM. Xavier Lecamu : Cockpit 360. Olivier Martel : BU Trust.  
  
\#\#\# BIDA / PSTGR-662  
\- Kishan Bhalala (OBS/GDO) : demandeur. Deneen Goddard (OBS/GDO) : a contesté la double revue. Anindya Mukherjee (OBS/DIGITAL). Ilyass.  
  
\#\#\# Réunion enregistrée du 27/11/2026  
\- Personne 2 et Personne 3 : participants non identifiés par l'app Souffleur. Personne 3 doit présenter son outil (à identifier).  
  
English: Key people are Frédéric Treussard (mission manager and decision maker), Mohssine Amhachi (weekly manager, Mission 3), Nicoleta Popa (co-auditor), Steve and Alexandre Saclé (Fabric programme), Ronan (architecture meeting), the five team POs, Ashish Khatri (TTM) and Peter Hart (DB on Blue).  
  
\---  
  
\#\# Lexique  
  
\- ADR : Architecture Decision Record, décision d'architecture documentée (15 proposées dans l'audit).  
\- AI CoE : centre d'excellence IA d'Orange Business (Talk2Data).  
\- Architecture Board : instance de validation des designs.  
\- ART : Agile Release Train (SAFe).  
\- BIDA : plateforme Power BI Report Server (bida.equant.com), pas une équipe.  
\- BI Data Visualization Directory : serveur Power BI de Mohssine (Orange Carto id 35331), aussi appelé WFM-Reporting, hébergé à Val-de-Reuil.  
\- Bleu : cloud de confiance souverain d'Orange et Capgemini, basé sur Azure, conçu comme un coffre-fort.  
\- BO : Business Owner.  
\- CCRA : programme groupe prioritaire, dont dépend la trajectoire Fabric de Captain Britain.  
\- CDH : plateforme Elastic (dashboards).  
\- CIDRE, SO Data, Calypso : autres plateformes BI hors DAS.  
\- CPUC : autre train du portefeuille Data & AI (modèle de train review).  
\- CSO : Customer Service Operations (Dr Strange), cycle order to billing.  
\- DASSUP-9199 : ticket de la demande de base GPS/CSU Workforce.  
\- Data Project Journey : parcours d'onboarding Fabric avec les gates G0 à G4.  
\- Dawiso : catalogue de données utilisé au gate G1.  
\- DFE : application et cube de Ghost Rider (déploiement fibre entreprise), environ 80 % des données du 807.  
\- Dinootoo : point d'accès IA des collaborateurs internes.  
\- DMZ : zone tampon réseau entre Bleu et l'extérieur.  
\- DT : Digital Technology(ies).  
\- EDH : Enterprise Data Hub, plateforme de données commune, migre vers Bleu (EDH v3).  
\- eFILES : système d'échange de fichiers (stockage S3), distinct de l'EDH.  
\- FKF : serveur Power BI international (Brésil, Égypte).  
\- Flexible Engine : ancien cloud, arrêt vers le 20/11/2026.  
\- FPC : code produit dans la guideline PR approval (S79, S77, F35, F19, S60).  
\- FTE : temps réellement affecté, pas le nombre de personnes.  
\- Fusion : outil de validation des achats (pas d'API).  
\- GDO : Global Delivery Operations.  
\- Gold Order : commande générée dans Quoto.  
\- LLM Proxy : proxy mutualisé d'accès aux LLM.  
\- MAESTRO : socle agentique transverse d'Orange Business.  
\- Médaillon : architecture Bronze (brut), Silver (nettoyé), Gold (data products).  
\- Mosaïque / MOSAÏQUE : programme de reporting client sur Fabric.  
\- MSBI Portal : Power BI Report Server officiel géré par Digital Technologies.  
\- NewCo : programme de modernisation du business Orange.  
\- NuBOS : analyse cloud public au gate G1.  
\- OCD : Orange Cyberdefense.  
\- OneLake : stockage unique de Fabric (Delta/Parquet).  
\- Orange0 / Orange Zero : tenant Azure public d'Orange pour Power BI Cloud et Fabric non sensible.  
\- Orange Carto : cartographie applicative, code obligatoire pour l'onboarding Fabric.  
\- OSM : ServiceNow pour les opérations.  
\- OTW : Order Tracking (Dr Strange).  
\- PIP / PI Planning : planification de l'incrément SAFe.  
\- PO / PR : Purchase Order / Purchase Request.  
\- Purview : gouvernance Microsoft (classification, lineage), pas sur Bleu avant T1 2027.  
\- Refsam : processus Orange de gestion des accès.  
\- RLS : sécurité au niveau ligne.  
\- RPA : automatisation robotisée (robot qui simule un utilisateur).  
\- RTE : Release Train Engineer.  
\- SAT : System Architect Team (gate G2).  
\- SecNumCloud : qualification de sécurité de l'ANSSI.  
\- SensiS / SenSis : score de sensibilité des données.  
\- Souffleur : mon app d'assistance de réunion, qui enregistre mes réunions et dépose les comptes rendus dans Daijour/Réunions.  
\- SRA : Security Risk Assessment, revue sécurité.  
\- SSAS / SSIS : cubes et ETL Microsoft (socle MSBI).  
\- Talk2Data : interface IA en langage naturel sur les données gouvernées.  
\- Talk2MyData : chatbot GenAI de Captain Britain.  
\- Train DAIJOUR : groupe d'équipes agiles SAFe du portefeuille Data & AI.  
\- TTM : Software Play TTM, devenu Enterprise Agreement Lifecycle.  
\- WaaS : Workflow as a Service.  
\- WoW : Ways of Working.  
\- 807 : programme de déploiement fibre en 7 semaines (cockpit Black Panther).  
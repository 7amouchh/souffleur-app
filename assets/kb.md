# Base de connaissances — Souffleur de réunion
# Mohamed Ayadi — Train DAIJOUR (Orange Business)

Version 2 — 26/11/2026.
Sources : mémoire du projet Claude « Daijour », discussions hors projet, et les rapports d'audit v4 (Catwoman, Captain Britain, Dr Strange, Ghost Rider, Black Panther) + synthèse transverse v2.
Chaque section `##` est un sujet indépendant, pour que l'app retrouve le bon passage.
Les dates sont celles connues au moment de la rédaction : vérifier avant d'affirmer une échéance.

---

## Qui je suis et mon rôle

- Je suis Mohamed Ayadi, Data Architect et Technical Lead chez Orange Business depuis septembre 2022.
- Ingénieur informatique (Esprit, 2012), plus de 15 ans d'expérience en Data, BI et architecture décisionnelle, certifié DP-600 (Microsoft Fabric Analytics Engineer).
- Sur le train DAIJOUR (méthode SAFe), je suis architecte système / data architect.
- Mes sujets principaux : l'audit d'architecture du train, la vision architecture 2027 (migration Fabric), le cadre de mesure de l'usage et de la valeur, la cohérence des solutions IA pour la BI.
- Mon manager direct est Sébastien. Frédéric (Frédéric Treussard) est mon manager de mission.
- Je travaille surtout avec Nicoleta Popa et Mohssine (architectes / data sur le train), et avec Steve côté équipe Fabric.

English: I am the system and data architect of the DAIJOUR train. I lead the architecture audit, the 2027 architecture vision (Fabric migration) and the usage and value measurement framework.

---

## Audit d'architecture du train DAIJOUR

- Audit mené par moi avec Nicoleta, mis en pause pendant les PIP, repris à partir de la semaine du 12/10/2026.
- Questionnaire bilingue FR/EN identique pour toutes les équipes.
- 5 équipes auditées : Catwoman, Captain Britain, Dr Strange, Ghost Rider, Black Panther.
- Captain America (IOPS Perf Analytics) : pas d'audit, l'équipe refuse de collaborer, je n'ai de visibilité que via le PIP.
- BIDA n'est pas une équipe : c'est une plateforme (Power BI Report Server).
- Inventaires reçus : Ghost Rider le 20/10, Black Panther le 16/10, Dr Strange le 22/10 (partiel), plus Catwoman et Captain Britain. Rapports mis à jour avec ces inventaires le 22/10/2026.
- Modèle de rapport validé le 28/10/2026 (Catwoman v3), en 9 blocs : 1 Synthèse décisionnelle, 2 Contexte / périmètre / organisation, 3 AS-IS, 4 Sécurité / conformité / gouvernance, 5 Constats par domaine, 6 Trajectoire et cible, 7 Plan d'actions, 8 Avis final, 9 Annexes. 11 schémas, version FR puis EN.
- Chaque rapport commence par un « Contexte business ».
- Les schémas reprennent l'architecture AS-IS et TO-BE réelle de chaque équipe, avec un avant / après en section 6.3.
- Les 10 rapports v3 (5 équipes, FR et EN) ont été finalisés le 28/10/2026 : ce sont la référence de l'audit.
- L'audit alimente les slides techniques du DAIJOUR statement (revue du train pour le portefeuille Data & AI, sur le modèle CPUC, fin octobre / début novembre 2026) et mon pitch sur la vision architecture pour le groupe DAIJOUR Functional View & WoW.

English: Five teams audited, one report per team in French and English, nine-block template validated on 28 October 2026. Captain America declined the audit.

---

## Audit Catwoman — Channel Analytics (rapport v4, 2/11/2026)

- Produit Power BI stratégique groupe, équipe de 6 personnes (4 FTE), PO Aurélien Magras, pas de Tech Lead (le PO l'exerce en plus).
- Chaîne : EDH / GCP / Excel / API → Spark SQL (~85 %) → Kubernetes/PostgreSQL/Python (shadow ETL, historisation 3 ans) → Power BI Cloud → eFILES vers Black Panther, Captain America, DEF.
- Statut : AUDIT CLÔTURABLE SOUS RÉSERVE DE SUIVI DES ACTIONS CRITIQUES.
- 3 risques majeurs : (1) bascule EDH v3 en double run sans plan de rollback, calendrier décalé à fin 2026 ; (2) trois migrations qui se télescopent (Move to Cloud, EDH v3, Fabric Azure) sur une équipe de 4 FTE sans Tech Lead ; (3) protocole d'échange Bleu ↔ Power BI Cloud non tranché.
- 3 décisions attendues : plan de contingence et critères Go/No-Go EDH v3 (A1) ; architecture Fabric Azure/Bleu validée (A2) ; désigner un Tech Lead.
- 16 actions au total (A1 à A16), dette technique priorisée : double run sans retour arrière en tête.
- Sensibilité SensiS 5/5, RGPD 4/5 (identifiants B2B SIREN/IC01) : revue RGPD dédiée recommandée (A4).

English: Channel Analytics audit — closable with reserves, pending the critical actions (EDH v3 rollback plan, Fabric/Bleu architecture, naming a Tech Lead).

---

## Audit Captain Britain — Smart Inventory Management (rapport v4)

- Plateforme de pilotage de l'inventaire Supply Chain (France/IOPS), équipe de 10 personnes (3,9 FTE), Tech Lead identifié : Harsh Purohit.
- MVP en production, 15-20 utilisateurs/mois (≈60 attendus), 6 KPI sur 7 validés avec le métier.
- Chaîne : EDH + sources complémentaires (CISCO, FAR, Accenture, SharePoint, API ZBus) → Dataiku (Python) → SQL Server/PostgreSQL → Power BI on-premise + chatbot Talk2MyData.
- Statut : clôture conditionnelle (le meilleur niveau de maturité des 5 équipes auditées).
- 3 risques majeurs : (1) masquage PII avec trois versions contradictoires (AES-256 documenté mais non implémenté selon l'équipe, non requis selon l'inventaire) ; (2) trajectoire Fabric chiffrée (rework 20-30 %) mais sans date ferme, dépendante du programme CCRA ; (3) 2 sources encore manuelles (SharePoint bloqué par un certificat) et aucun plan de contingence.
- 3 décisions attendues : trancher le masquage PII avant tout engagement Fabric (A7) ; faire valider le chiffrage du rework et le calendrier CCRA (A1, A10) ; valider ou arrêter Talk2MyData (A3).

English: Smart Inventory Management audit — conditional closure. Main residual points: contradictory PII masking, no firm Fabric date (depends on the CCRA program), two manual sources.

---

## Audit Dr Strange — CSO et OTW (rapport v4, préliminaire)

- Deux solutions de pilotage des commandes B2B antérieures au train : CSO (Customer Service Operations, alimente la Business Review mensuelle du comité exécutif) et OTW (Order Tracking). Équipe de 11 personnes, 2 Business Owners, pas de Tech Lead.
- Chaîne CSO : entrepôt Oracle IWEIS (Capgemini) → datamart SQL Server → cubes SSAS → Power Pivot/QlikView. Chaîne OTW : EDH (FAST, Spark, Hive) → cube SSAS → Power BI.
- Statut : AUDIT EN COURS, préliminaire — clôture sous réserve des réponses complémentaires et des actions A1 à A4.
- 3 risques majeurs : (1) CSO et OTW publient des KPI de mêmes noms (NS2, NS3, ITDD, IS3) sans comparaison des règles de calcul ; (2) dépendance forte à Capgemini (ressource unique, traçabilité détenue par le prestataire) et absence de Tech Lead ; (3) aucune trajectoire Fabric annoncée, OTW en test sur Bleu sans calendrier.
- Recommandation : ne prendre aucune décision de fusion, migration ou décommissionnement avant la comparaison des règles KPI (A1) et la clarification du calendrier Bleu d'OTW (A4).

English: Dr Strange audit (CSO/OTW) — preliminary, in progress. Two parallel KPI chains with identical names need reconciling; no Tech Lead; no Fabric roadmap yet.

---

## Audit Ghost Rider — FBO Analytics Portal (rapport v4, préliminaire)

- Portail de 9 applications (SODATA, THEMIS, 360ST, 360SC, 360 Équipements, DFE, Contrôle Commentaire, Commande Mobile, E-COMMANDES), PO Aicha Boukerma, 695 utilisateurs/mois, 5 FTE. SODATA est l'application de référence du SAV (revue mensuelle de performance GTR avec la direction).
- Chaîne : EDH (alimenté par Océane, Marine, Danube...) → suite MSBI (SSIS, un cube SSAS par appli) → QlikView, Power BI, exports Excel.
- Statut : AUDIT EN COURS, préliminaire — clôture sous réserve des schémas, de la volumétrie et des actions A1 à A4.
- 3 risques majeurs : (1) connaissance limitée de l'existant (un seul schéma d'architecture, inventaire sans volumétrie, 3 applications sans Lead Tech) ; (2) pile ancienne (MSBI, QlikView, AB Initio) avec lenteurs récentes, SODATA V2 (Unified Desk) sans calendrier ; (3) aucun plan Fabric alors que l'EDH migre vers Bleu.

English: Ghost Rider audit (FBO Analytics Portal) — preliminary. Main gaps: missing architecture diagrams/volumetry, an aging tech stack, no Fabric plan yet.

---

## Audit Black Panther — cockpits GDO/CJF, GPS Workforce, Service Pack, 807 (rapport v4, préliminaire)

- PO Pierre Loreille (profil non technique). 4 sujets audités (cockpits GDO/CJF, GPS Workforce RH, Service Pack AIOps/FOPS, Programme/cockpit 807), plus CSU Workforce.
- Les cockpits sont hébergés sur la plateforme BIDA, hors processus Orange (pas de Refsam ni de RLS), avec des indicateurs RH, de diversité et financiers.
- Statut : AUDIT EN COURS, préliminaire — clôture conditionnée aux actions A1 à A6 et à la réception des schémas/documentation.
- 3 risques majeurs : (1) cockpits hors processus Orange sans analyse de sensibilité ; (2) aucun run ni alerting, connaissance technique détenue par l'équipe brésilienne ; (3) continuité de GPS Workforce menacée (une seule développeuse, départ prévu en octobre 2026).
- Action prioritaire : assurer la continuité de GPS Workforce avant le départ de la développeuse (A6).

English: Black Panther audit — preliminary. Cockpits run outside Orange's official process on the BIDA platform; GPS Workforce continuity is at risk (sole developer leaving).

---

## Synthèse transverse de l'audit du train DAIJOUR (rapport global v2, présenté le 12/11/2026)

- Périmètre : 5 équipes auditées (Catwoman, Captain Britain, Dr Strange, Ghost Rider, Black Panther), 32,9 FTE au total, 4 patterns de traitement différents (Spark/PostgreSQL, Dataiku, MSBI/SSIS, chaînes spécifiques Dr Strange) et 3 outils de restitution qui coexistent (Power BI Cloud, Power BI Report Server, QlikView).
- Présenté en réunion d'architecture le 12 novembre 2026, par moi et Nicoleta Popa.
- Statut global : AVIS PRÉLIMINAIRE — train opérationnel et adopté, trajectoire à sécuriser sur 4 chantiers transverses.
- 3 risques majeurs transverses : (1) migrations sans calendrier consolidé (Flexible Engine ~20/11/2026, EDH v3 décalée fin 2026, Fabric Bleu pas avant T1-T2 2027, connexion Power BI Cloud ↔ Bleu sans porteur) ; (2) responsabilité technique non portée (seul Captain Britain a un Tech Lead complet) ; (3) conformité et sensibilité inégales (cockpits Black Panther hors processus, masquage PII contradictoire chez Captain Britain, SensiS non présentée chez 3 équipes).
- 3 décisions attendues : calendrier consolidé + porteur de la connexion Power BI Cloud/Bleu (REC-01, REC-02) ; un Tech Lead par équipe qui n'en a pas (REC-03) ; lancer les analyses de sensibilité et remettre les cockpits dans les processus Orange (REC-05).
- Recommandation : ne décider aucun décommissionnement avant la cartographie complète et l'audit de Captain America (qui refuse toujours de collaborer).

English: Cross-team DAIJOUR audit synthesis, presented 12 Nov 2026 with Nicoleta Popa. Train is operational but needs a consolidated migration calendar, a named Tech Lead per team, and even compliance across teams.

---

## Blocage Power BI Cloud (Orange0) et Bleu

**Le contexte (équipe d'Aurélien Magras)**
- 2 espaces Power BI Premium (exploration + production, obtenus par dérogation), une pipeline, 2 applications.
- L'application de production tourne tous les jours, est référencée dans l'offre Orange et dans MyDesk.
- Aujourd'hui : Power BI Cloud (Azure public, tenant Orange0) connecté par gateway aux données sur Flexible Engine. Ça fonctionne.
- Une couche Gold retire les données sensibles (SIREN, noms de clients) pour être éligible à Power BI Cloud.
- L'équipe envoie aussi des données à d'autres équipes (Black Panther, Captain America, d'autres trains).

**Le problème**
- Flexible Engine s'arrête vers le 20 novembre 2026, les données passent sur l'EDH sur Bleu.
- Bleu est conçu comme un coffre-fort : les données entrent, rien ne sort. Aucune connexion entre Power BI Cloud (Orange0) et Bleu.
- Fabric sur Bleu : au mieux mars 2027 selon Alexandre Saclé (annonce officielle janvier-février 2027).
- Solution provisoire évoquée : une DMZ sur Bleu qui reçoit les données non sensibles de l'EDH, avec Power BI connecté dessus. Mais le rafraîchissement automatique demande une gateway.
- Alexandre Saclé : pas d'équipe, pas de VM, pas de budget pour cette gateway. Personne ne construit ni ne maintient la DMZ.
- La DMZ n'est pas créée. Il faut des adresses IP dédiées par DMZ. 13 applications concernées.
- Mon analyse : c'est une décision de gouvernance, pas un problème technique. Il manque un porteur pour la DMZ et la gateway.
- Plan de secours de l'équipe : rafraîchir le cube manuellement chaque lundi et publier en production (à ne pas mettre en avant).

**Deux migrations qui se télescopent (analyse de Nicoleta)**
- Fin de Flexible Engine vers Bleu : bloquant.
- Power BI Premium vers capacité Fabric sur Azure public en fin d'année : quasi transparent, mais il faut recréer environnements, pipelines et gateways, et le lien de l'application change. Porté par l'équipe d'Alexandre Saclé.

**Réponses de Steve (réunion archi du 24/09/2026)**
- Le problème de connectivité multi-tenant Azure public / Bleu est connu, une solution a été trouvée avec l'équipe de François Pradier, à implémenter.
- Les connexions live Power BI vers l'EDH sur Bleu doivent fonctionner sans gateway (à tester).
- Pour les cubes : plus d'ODBC/JDBC, transfert de fichiers depuis l'EDH puis traitement projet.
- Ces réponses ne couvrent pas le cas Power BI Cloud Orange0 + gateway DMZ (Aurélien l'a confirmé).

**Impact plus large**
- Le train d'Antoine a le même problème pour ses use cases Power BI sur Azure.
- Black Panther consomme les données d'Aurélien par fichier, sans double run.
- L'inventaire des sources n'est pas terminé, les équipes Power BI Cloud n'ont pas été incluses dans la migration.
- Sponsor portefeuille : Vincent Garnier (sous Miguel).

**Où on en est**
- J'ai relayé les réponses de Steve à Aurélien. Prochaine étape : trouver le porteur DMZ + gateway (escalade via Frédéric), organiser un point avec les architectes systèmes, obtenir la liste des applications et le nombre d'utilisateurs.

English: After Flexible Engine shuts down around 20 November 2026, Power BI Cloud on the Orange0 tenant cannot reach the data on Bleu. A DMZ with a gateway would work, but nobody owns or funds it. It is a governance decision, not a technical issue.

---

## Programme de migration Fabric (Orange)

- Fabric sur Azure public arrivera avant Fabric sur Bleu. Un projet sans données sensibles peut démarrer plus tôt sur Azure public.
- Priorités (Steve) : d'abord les plateformes data existantes, puis les nouveaux use cases à très forte valeur business. Les use cases dont les données sont dans l'EDH sont privilégiés. Un nouvel usage a peu de chances d'être prioritaire sans appui fort du management.
- Steve a identifié une vingtaine de use cases dans le train. Les 3 à 5 premiers seront embarqués en premier.
- Prérequis d'un projet : un code application dans Orange Carto (sinon rien ne peut avancer), et une qualification de la sensibilité des données (analyse de classification).
- Processus : document de design, passage en Architecture Board, ticket de demande de workspace Fabric, étude par l'équipe Fabric. Le processus d'onboarding a changé sans communication générale.
- Fabric sur Azure était bloqué en attente de 14 souscriptions demandées par Alexandre Saclé (sans date, au 24/09/2026).
- Proposition de Nicoleta : migrer en deux temps, d'abord les sources, puis les traitements (Talend) si besoin.
- Manque de documentation officielle et de visibilité pour chiffrer l'impact sur les équipes (budgets 2027).
- Structuration Fabric : la proposition actuelle est par organisation (fragile en cas de réorganisation). Ronan propose une structuration fonctionnelle (use cases / données) et pose la question du billing.

English: Fabric on public Azure comes first, Fabric on Bleu later. To be onboarded, a project needs an Orange Carto code, a data classification, a design document reviewed by the Architecture Board, then a workspace ticket.

---

## Fabric sur Bleu (point hebdomadaire avec Bleu, novembre 2026)

- Fabric sur Bleu est en private preview, priorité donnée à Orange France. Ouverture plus large attendue vers décembre 2026 ou janvier 2027.
- Les mises à jour arrivent avec quelques jours à quelques semaines de retard sur Microsoft, sans les fonctions en preview.
- Les fonctions IA (Copilot) ne sont pas attendues avant le second semestre 2027.
- Deux régions, France Centre et France Sud, avec une seule zone de disponibilité chacune jusqu'en 2028 environ.
- Support de niveau 3 assuré par Bleu, avec escalade vers Microsoft.
- SecNumCloud : dossier déposé à l'ANSSI, qualification espérée vers Noël ou au premier trimestre 2027. Elle couvre les services Azure de base, pas encore Fabric ni le SaaS / M365.
- Estimation des coûts : calculateur Microsoft pour la région France Centre, plus environ 15 %.
- Identité : une seule identité gérée côté Bleu, sans comptes invités (point à confirmer, transcription bruitée).

English: Fabric on Bleu is in private preview. Wider availability is expected around December 2026 or January 2027. Copilot is not expected before H2 2027. Cost estimate: Microsoft calculator for France Central plus about 15 percent.

---

## Référentiel d'architecture Fabric chez Orange

- Documents : High Level Presentation (FR et EN), MS Fabric Data Engineering, MS Fabric Data Integration with Git, Manage – Fabric Foundations, et la documentation d'architecture Fabric (captures du portail communautaire).
- Portail communautaire Fabric Orange :
  - Onboarding : plateforme unifiée Data & IA, Data Mesh, hybride multi-cloud, conformité RGPD / NIS2 / EU AI Act, réduction des coûts avec OneLake.
  - Gouvernance : Product Owner Circles par entité et business unit. Rôles : Product Owner, Proxy Product Owner, Data Factory, Data Office, Workspace Admin, Capacity Administrator, CISO, DPO.
  - Sécurité : Fabric Security Golden Rules, Group Security Policies.
  - Learn : Patterns & Practices, guides, FAQ.
- La gouvernance Fabric est propre à chaque entité : France, Sofrecom, Europe, MEA et Orange Business ont chacune leurs guidelines.
- Les droits sur la seconde partie de la documentation se demandent à Alexandre Saclé (Business Owner).

---

## Projet TTM / Enterprise Agreement Lifecycle (Orange Card 37625)

- Software Play TTM a été renommé « Enterprise Agreement Lifecycle » (Orange Card ID 37625) après fusion avec ERS (Enterprise Resale). Les deux partagent 80 à 85 % des mêmes données.
- Le reporting reste séparé : Software Play TTM (ERS) est ouvert aux utilisateurs externes (Azure AD B2B, invités). Software Asset Management (Managed Services) reste interne (Azure AD, RBAC).
- Architecture initiale : Elastic + Kibana. MVP non publié en externe, sur une VM Cloud Avenue, utilisé en interne par l'équipe business (Raphaelle Dobus, Yusuf) pour le client Helion.
- Ashish Khatri a repris le projet et remplacé Elastic par Python + PostgreSQL + Power BI (données structurées de faible volume, pas des logs).
- Ashish n'a pas proposé Talend ni Dataiku (confusion venant d'un mail). Il évite Dataiku car Fabric ne le supporte pas, et préfère Python, facile à convertir en PySpark.
- Architecture actuelle (CAAS CNP, cloud interne Orange) :
  - Ingestion : Python Orchestration Engine sur VM Cloud Avenue, qui appelle les APIs Cisco CCW (checkOrderStatus, getItemInfo, trueForward, smartAccount, eaPartnerDetails, productInstance, flexiAPIs) et la plateforme EDH.
  - Stockage : cluster PostgreSQL, schémas ERS RAW / MS RAW puis vues ERS / MS Clean.
  - Reporting (tenant OB Orange0) : gateway Power BI et workspaces Power BI séparés ERS et MS, en DirectQuery / Import.
- Structure proche d'un modèle médaillon (bronze / silver / gold) pour faciliter un lift-and-shift vers Fabric.
- Migration Fabric estimée par Ashish : 70 à 80 % réutilisable. Convertir Python en PySpark, migrer PostgreSQL vers des tables Delta dans OneLake. Rapports Power BI quasi identiques (changement de tenant, réimport du PBIX).
- Blocage indépendant de l'architecture : le partage du dashboard hors réseau Orange demande une validation sécurité (SRA), toujours en attente. Recommandation : exposer le moins de colonnes sensibles possible (ex. colonne BAN).
- Pas de date confirmée pour Fabric (janvier 2027 cité seulement comme exemple).
- Ashish propose un resource group / une souscription Azure de test à quota limité pour expérimenter Fabric.
- Ashish prépare une synthèse de 3 scénarios : Elastic actuel, Power BI + Python actuel, Fabric.
- Epic Owner : Sandeep Nalawade.
- Pour Steve, TTM est un nouvel usage et non une migration, donc peu prioritaire sans appui du management. Il ne trouvait pas l'application sous le nom TTM dans Orange Carto.

English: TTM became Enterprise Agreement Lifecycle after merging with ERS. Current stack: Python ingestion calling Cisco CCW APIs, PostgreSQL in a medallion-like structure, Power BI on Orange0. Ashish estimates 70 to 80 percent reuse when moving to Fabric. External sharing is blocked by a pending security review.

---

## DB on Blue — base intermédiaire sur Bleu (Black Panther)

- Demande de Peter Hart (Black Panther) : revue de faisabilité d'une base intermédiaire sur Bleu pour GPS Workforce et CSU Workforce. Ashish Khatri en destinataire, Pierre Loreille et Frédéric en copie.
- Point avec Peter le 23/11/2026, puis mail FR et EN avec mes questions : besoin, sources, volumétrie, serveur Power BI, SensiS / Refsam, échéance.
- J'ai demandé de compléter la Vue Métier dans Orange Carto et de rattacher les projets au portefeuille Data & AI du train DAIJOUR.
- En attente des réponses de Peter et de son équipe technique avant de me prononcer.

English: Feasibility review of an intermediate database on Bleu for GPS and CSU Workforce. I sent my questions on 23 November 2026 and I am waiting for answers.

---

## Mission 3 — mesure de l'usage des use cases et catalogue Data & AI

- Mission demandée par Frédéric : mesurer l'usage des use cases DAIJOUR et les intégrer au catalogue Data & AI (Usage Measurement Framework).
- En lien avec Mohssine. Un pilote est prévu sur ses applications BI.

---

## Cohérence des solutions IA pour la BI

- Frédéric m'a demandé de garder une cohérence entre les solutions IA appliquées à la BI dans les équipes du train (chatbots BI, Talk2Data, MAESTRO), et de dire quand conseiller une solution plutôt qu'une autre.
- Échange avec Thomas Brossé le 19/11/2026. Récap à envoyer à Frédéric, Thomas en copie.

---

## PO Automation — contrôle des PO Orange Business / OCD

- Cas d'usage IA / automatisation du contrôle des PO entre Orange Business et OCD, à la demande de Frédéric Treussard, avec Sylvain.
- Go de Frédéric pour une réunion avec Sylvain et Mohamad (expert IA de l'équipe architecture).
- Synchro avec Yahya Bouzoubaa, qui a un cas similaire côté Finance.

---

## FinOps AI

- Epic de suivi des coûts LLM à l'échelle d'Orange Business.
- J'ai décliné un staffing à 100 % (octobre 2026) faute de disponibilité. Je prends une vue globale du sujet avec Nicoleta et je l'aide à démarrer avec une première analyse.

---

## Réunion d'architecture du jeudi

- Réunion hebdomadaire de l'équipe architecture, animée par Ronan, avec Steve.
- Réunion du 24/09/2026 :
  - Migration EDH vers Bleu : copie de données difficile, lien dédié plafonné à environ 1,5 Gb/s. Kafka en DMZ Bleu encore en construction.
  - Sortie de Cloudera : études de reprise EDH vers Fabric, alternative temporaire en attendant Fabric sur Bleu.
  - Data Layer : recrutement d'un Epic Owner en cours.
  - Séminaire les 12, 13 et 14 octobre 2026 avec Alexandre Saclé et le futur Epic Owner.
  - Mohammad rappelle que la motivation du programme est la souveraineté des données. La fin de Flexible Engine change l'architecture des échanges de fichiers, il faut tester les flux.

---

## Personnes clés

- **Frédéric Treussard** : mon manager de mission. Demandeur de la Mission 3, de la cohérence IA BI et de PO Automation.
- **Sébastien** : mon manager direct.
- **Nicoleta Popa** : collègue architecte / data, sur Black Panther et un projet Talend. Co-mène l'audit avec moi. En formation Fabric.
- **Mohssine** : collègue data, pilote de la Mission 3 sur ses applications BI.
- **Steve** : équipe Fabric / Data Layer. A audité les applications du train et priorise les use cases Fabric.
- **Alexandre Saclé** : Business Owner Fabric, équipe Power BI Cloud / Fabric. Droits sur la doc Fabric, souscriptions Azure.
- **Aurélien Magras** : PO d'une équipe du train, porteur du blocage Power BI Cloud / Bleu. Veut un modèle commun Fabric (EDH, dataflow, OneLake, Power BI).
- **Ashish Khatri** : lead technique du projet TTM / Enterprise Agreement Lifecycle.
- **Sandeep Nalawade** : Epic Owner du projet TTM.
- **Peter Hart** : Black Panther, demandeur de la revue DB on Blue.
- **Ronan** : anime la réunion d'architecture du jeudi.
- **François Pradier** : équipe qui a trouvé la solution de connectivité Azure public / Bleu.
- **Vincent Garnier** : sponsor portefeuille (sous Miguel).
- **Thomas Brossé** : interlocuteur sur la cohérence IA BI.
- **Sylvain** : PO Automation. **Mohamad** : expert IA de l'équipe architecture. **Yahya Bouzoubaa** : cas similaire côté Finance.

---

## Lexique

- **Train DAIJOUR** : regroupement d'équipes agiles (SAFe) du portefeuille Data & AI.
- **PIP** : PI Planning (planification de l'incrément SAFe).
- **Bleu** : cloud de confiance (souverain) d'Orange et Capgemini, basé sur Azure.
- **EDH** : Enterprise Data Hub, la plateforme de données.
- **Orange0** : tenant Azure public d'Orange utilisé par Power BI Cloud.
- **Flexible Engine** : ancien cloud, arrêt vers le 20/11/2026.
- **Orange Carto** : cartographie applicative. Le code Carto est obligatoire pour l'onboarding Fabric.
- **Architecture Board** : instance de validation des designs.
- **SRA** : revue de sécurité nécessaire pour exposer un dashboard à l'extérieur.
- **DMZ** : zone tampon réseau entre Bleu et l'extérieur.

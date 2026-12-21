// ============================================================
// donnees_test.cypher - PlagiatDetect (Neo4j / Cypher)
// Usage : ouvrir dans Neo4j Browser et executer le script.
// Cree les noeuds et relations de test.
// Correspond au jeu de donnees de donnees_test.js (MongoDB).
// ============================================================

// 1) Utiliser une base de test vide.

// 2) Contraintes d'unicite
CREATE CONSTRAINT utilisateur_id IF NOT EXISTS
FOR (n:Utilisateur) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT devoir_id IF NOT EXISTS
FOR (n:Devoir) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT rapport_id IF NOT EXISTS
FOR (n:Rapport) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT source_id IF NOT EXISTS
FOR (n:Source) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT analyse_id IF NOT EXISTS
FOR (n:Analyse) REQUIRE n.id IS UNIQUE;
CREATE CONSTRAINT passage_id IF NOT EXISTS
FOR (n:Passage) REQUIRE n.id IS UNIQUE;

// 3) Utilisateurs
UNWIND [
  {id:'U01', nom:'Demo 1', email:'user1@example.org', role:'etudiant', filiere:'IIR'},
  {id:'U02', nom:'Demo 2', email:'user2@example.org', role:'etudiant', filiere:'IIR'},
  {id:'U03', nom:'Demo 3', email:'user3@example.org', role:'etudiant', filiere:'IIR'},
  {id:'U04', nom:'Demo 4', email:'user4@example.org', role:'etudiant', filiere:'IIR'},
  {id:'U05', nom:'Demo 5', email:'user5@example.org', role:'etudiant', filiere:'IIR'},
  {id:'E01', nom:'Demo 6', email:'user6@example.org', role:'enseignant'},
  {id:'E02', nom:'Demo 7', email:'user7@example.org', role:'enseignant'}
] AS row
CREATE (u:Utilisateur {id:row.id, nom:row.nom, email:row.email, role:row.role, filiere:row.filiere});

// 4) Devoirs et enseignants responsables
UNWIND [
  {id:'D01', intitule:'Rapport - Bases de donnees NoSQL', matiere:'NoSQL', dateLimite:datetime('2026-12-10T23:59:00Z'), enseignantId:'E01'},
  {id:'D02', intitule:'Rapport - Securite des reseaux', matiere:'Reseaux', dateLimite:datetime('2026-12-12T23:59:00Z'), enseignantId:'E02'}
] AS row
MATCH (e:Utilisateur {id:row.enseignantId})
CREATE (d:Devoir {id:row.id, intitule:row.intitule, matiere:row.matiere, dateLimite:row.dateLimite})
CREATE (d)-[:ENCADRE_PAR]->(e);

// 5) Sources externes
UNWIND [
  {id:'S01', titre:'Documentation officielle MongoDB', type:'web', url:'https://www.mongodb.com/docs/'},
  {id:'S02', titre:'Cours Securite des reseaux - support en ligne', type:'web', url:'https://example.org/securite-reseaux'},
  {id:'S03', titre:'Article : Pare-feu et segmentation reseau', type:'article', url:'https://example.org/pare-feu'}
] AS row
CREATE (:Source {id:row.id, titre:row.titre, type:row.type, url:row.url});

// 6) Rapports R01 a R08
UNWIND [
  {id:'R01', titre:'Architecture d\'une base de donnees orientee documents', devoirId:'D01', etudiantId:'U01', dateDepot:datetime('2026-12-01T10:00:00Z'), nbMots:3200, statut:'corrige', scorePlagiat:12, note:15, commentaire:'Travail personnel et bien structure.'},
  {id:'R02', titre:'Modelisation documentaire et imbrication', devoirId:'D01', etudiantId:'U02', dateDepot:datetime('2026-12-02T10:00:00Z'), nbMots:2900, statut:'corrige', scorePlagiat:61, note:8, commentaire:'Similarite elevee avec un autre rapport : note reduite.'},
  {id:'R03', titre:'Index et performances dans MongoDB', devoirId:'D01', etudiantId:'U03', dateDepot:datetime('2026-12-03T10:00:00Z'), nbMots:3100, statut:'analyse', scorePlagiat:64, note:null, commentaire:null},
  {id:'R04', titre:'Comparaison des familles de bases NoSQL', devoirId:'D01', etudiantId:'U04', dateDepot:datetime('2026-12-04T10:00:00Z'), nbMots:3500, statut:'corrige', scorePlagiat:8, note:16, commentaire:'Tres bon travail de synthese.'},
  {id:'R05', titre:'Pare-feu et filtrage reseau', devoirId:'D02', etudiantId:'U05', dateDepot:datetime('2026-12-05T10:00:00Z'), nbMots:2700, statut:'analyse', scorePlagiat:15, note:null, commentaire:null},
  {id:'R06', titre:'Segmentation et securite d\'un reseau d\'entreprise', devoirId:'D02', etudiantId:'U01', dateDepot:datetime('2026-12-06T10:00:00Z'), nbMots:3000, statut:'analyse', scorePlagiat:47, note:null, commentaire:null},
  {id:'R07', titre:'Supervision et detection d\'intrusions', devoirId:'D02', etudiantId:'U02', dateDepot:datetime('2026-12-07T10:00:00Z'), nbMots:2800, statut:'corrige', scorePlagiat:22, note:14, commentaire:'Bonne analyse, sources bien citees.'},
  {id:'R08', titre:'Defense en profondeur d\'un reseau', devoirId:'D02', etudiantId:'U03', dateDepot:datetime('2026-12-08T10:00:00Z'), nbMots:3300, statut:'analyse', scorePlagiat:49, note:null, commentaire:null}
] AS row
MATCH (u:Utilisateur {id:row.etudiantId})
MATCH (d:Devoir {id:row.devoirId})
CREATE (r:Rapport {id:row.id, titre:row.titre, dateDepot:row.dateDepot, nbMots:row.nbMots, statut:row.statut, scorePlagiat:row.scorePlagiat, note:row.note, commentaire:row.commentaire})
CREATE (u)-[:DEPOSE]->(r)
CREATE (r)-[:CONCERNE]->(d);

// 7) Analyses et passages. Chaque passage pointe vers son rapport ou sa source de reference.
UNWIND [
  {analyseId:'A01', rapportId:'R01', dateAnalyse:datetime('2026-12-01T12:00:00Z'), scoreGlobal:12,
   passages:[{id:'P01', refType:'source', refId:'S01', extrait:'Une base orientee documents stocke des documents JSON.', similarite:12}]},
  {analyseId:'A02', rapportId:'R02', dateAnalyse:datetime('2026-12-02T12:00:00Z'), scoreGlobal:61,
   passages:[{id:'P02', refType:'rapport', refId:'R01', extrait:'Le modele documentaire permet d\'imbriquer des donnees liees.', similarite:61}]},
  {analyseId:'A03', rapportId:'R03', dateAnalyse:datetime('2026-12-03T12:00:00Z'), scoreGlobal:64,
   passages:[{id:'P03', refType:'rapport', refId:'R02', extrait:'Les index accelerent les recherches sur les champs frequemment filtres.', similarite:64},
             {id:'P04', refType:'rapport', refId:'R01', extrait:'Le modele documentaire permet d\'imbriquer des donnees liees.', similarite:55}]},
  {analyseId:'A04', rapportId:'R04', dateAnalyse:datetime('2026-12-04T12:00:00Z'), scoreGlobal:8,
   passages:[{id:'P05', refType:'source', refId:'S01', extrait:'Une base cle-valeur associe une cle unique a une valeur.', similarite:8}]},
  {analyseId:'A05', rapportId:'R05', dateAnalyse:datetime('2026-12-05T12:00:00Z'), scoreGlobal:15,
   passages:[{id:'P06', refType:'source', refId:'S03', extrait:'Le filtrage de paquets s\'appuie sur des regles d\'acces.', similarite:15}]},
  {analyseId:'A06', rapportId:'R06', dateAnalyse:datetime('2026-12-06T12:00:00Z'), scoreGlobal:47,
   passages:[{id:'P07', refType:'source', refId:'S02', extrait:'La segmentation reseau limite la propagation d\'une attaque.', similarite:47}]},
  {analyseId:'A07', rapportId:'R07', dateAnalyse:datetime('2026-12-07T12:00:00Z'), scoreGlobal:22,
   passages:[{id:'P08', refType:'source', refId:'S02', extrait:'Un systeme de detection d\'intrusions analyse le trafic reseau.', similarite:22}]},
  {analyseId:'A08', rapportId:'R08', dateAnalyse:datetime('2026-12-08T12:00:00Z'), scoreGlobal:49,
   passages:[{id:'P09', refType:'rapport', refId:'R06', extrait:'La segmentation reseau limite la propagation d\'une attaque.', similarite:49},
             {id:'P10', refType:'source', refId:'S02', extrait:'Un pare-feu filtre le trafic selon des regles predefinies.', similarite:38}]}
] AS row
MATCH (r:Rapport {id:row.rapportId})
CREATE (a:Analyse {id:row.analyseId, dateAnalyse:row.dateAnalyse, scoreGlobal:row.scoreGlobal})
CREATE (r)-[:POSSEDE_ANALYSE]->(a)
WITH a, row
UNWIND row.passages AS passage
CREATE (p:Passage {id:passage.id, refType:passage.refType, extrait:passage.extrait, similarite:passage.similarite})
CREATE (a)-[:CONTIENT]->(p)
WITH p, passage
MATCH (ref {id:passage.refId})
WHERE (passage.refType = 'rapport' AND ref:Rapport)
   OR (passage.refType = 'source' AND ref:Source)
CREATE (p)-[:REFERENCE_A]->(ref);

// 8) Verification rapide : nombres de noeuds par type
MATCH (n)
RETURN labels(n) AS type, count(*) AS nombre
ORDER BY type;

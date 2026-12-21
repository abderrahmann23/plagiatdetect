// ============================================================
// requetes_metier.js - PlagiatDetect (MongoDB, mongosh)
// Usage : mongosh --file donnees_test.js
//         mongosh --file requetes_metier.js
// Les lectures sont exécutées d'abord ; les écritures (BM1, BM10) en fin de script.
// ============================================================
const bd = db.getSiblingDB("plagiatdetect_demo");
const SEUIL = 40; // % de similarité à partir duquel un rapport est suspect

function titre(t) { print("\n=== " + t + " ==="); }
function estEnseignant(id) {
  const u = bd.utilisateurs.findOne({ _id: id });
  return !!u && u.role === "enseignant";
}
function devoirsDe(idProf) { return bd.devoirs.distinct("_id", { enseignantId: idProf }); }

// >>> BM2
// BM2 (étudiant) : consulter uniquement ses propres rapports
function mesRapports(idEtudiant) {
  const u = bd.utilisateurs.findOne({ _id: idEtudiant });
  if (!u || u.role !== "etudiant") { print("Accès refusé : réservé aux étudiants"); return []; }
  return bd.rapports.find(
    { etudiantId: idEtudiant },
    { titre: 1, dateDepot: 1, statut: 1, scorePlagiat: 1, note: 1, commentaire: 1 }
  ).sort({ dateDepot: -1 }).toArray();
}
// <<< BM2

// >>> BM3
// BM3 (étudiant) : voir l'analyse de son rapport, sans l'identité des autres rapports
function monAnalyse(idEtudiant, idRapport) {
  const r = bd.rapports.findOne({ _id: idRapport, etudiantId: idEtudiant });
  if (!r) { print("Accès refusé : ce rapport n'est pas le vôtre"); return null; }
  return bd.analyses.findOne(
    { rapportId: idRapport },
    { _id: 0, scoreGlobal: 1, "passages.refType": 1, "passages.extrait": 1, "passages.similarite": 1 }
  );
}
// <<< BM3

// >>> BM4
// BM4 (enseignant) : rapports d'un devoir, classés par score de plagiat décroissant
function rapportsDuDevoir(idProf, idDevoir) {
  if (!bd.devoirs.findOne({ _id: idDevoir, enseignantId: idProf })) {
    print("Accès refusé : ce devoir n'appartient pas à cet enseignant"); return [];
  }
  return bd.rapports.aggregate([
    { $match: { devoirId: idDevoir } },
    { $lookup: { from: "utilisateurs", localField: "etudiantId", foreignField: "_id", as: "auteur" } },
    { $unwind: "$auteur" },
    { $project: { _id: 1, titre: 1, etudiant: "$auteur.nom", scorePlagiat: 1, statut: 1 } },
    { $sort: { scorePlagiat: -1 } }
  ]).toArray();
}
// <<< BM4

// >>> BM5
// BM5 (enseignant) : rapports suspects (score >= seuil) de ses devoirs
function rapportsSuspects(idProf, seuil) {
  if (!estEnseignant(idProf)) { print("Accès refusé : réservé aux enseignants"); return []; }
  return bd.rapports.aggregate([
    { $match: { devoirId: { $in: devoirsDe(idProf) }, scorePlagiat: { $gte: seuil } } },
    { $lookup: { from: "utilisateurs", localField: "etudiantId", foreignField: "_id", as: "auteur" } },
    { $unwind: "$auteur" },
    { $project: { _id: 1, devoirId: 1, etudiant: "$auteur.nom", scorePlagiat: 1 } },
    { $sort: { scorePlagiat: -1 } }
  ]).toArray();
}
// <<< BM5

// >>> BM6
// BM6 (enseignant) : passages similaires d'un rapport, avec le titre de la source ou du rapport d'origine
function passagesSimilaires(idProf, idRapport) {
  const r = bd.rapports.findOne({ _id: idRapport });
  if (!r || !bd.devoirs.findOne({ _id: r.devoirId, enseignantId: idProf })) {
    print("Accès refusé : ce rapport n'appartient pas à vos devoirs"); return [];
  }
  return bd.analyses.aggregate([
    { $match: { rapportId: idRapport } },
    { $unwind: "$passages" },
    { $lookup: { from: "sources", localField: "passages.refId", foreignField: "_id", as: "src" } },
    { $lookup: { from: "rapports", localField: "passages.refId", foreignField: "_id", as: "rap" } },
    { $project: {
        _id: 0, type: "$passages.refType", reference: "$passages.refId",
        titreReference: { $ifNull: [{ $arrayElemAt: ["$src.titre", 0] }, { $arrayElemAt: ["$rap.titre", 0] }] },
        extrait: "$passages.extrait", similarite: "$passages.similarite" } },
    { $sort: { similarite: -1 } }
  ]).toArray();
}
// <<< BM6

// >>> BM7
// BM7 (enseignant) : statistiques de plagiat par devoir
function statistiquesParDevoir(idProf) {
  if (!estEnseignant(idProf)) { print("Accès refusé : réservé aux enseignants"); return []; }
  return bd.rapports.aggregate([
    { $match: { devoirId: { $in: devoirsDe(idProf) } } },
    { $group: { _id: "$devoirId", nbRapports: { $sum: 1 }, scoreMoyen: { $avg: "$scorePlagiat" },
                scoreMax: { $max: "$scorePlagiat" },
                nbSuspects: { $sum: { $cond: [{ $gte: ["$scorePlagiat", SEUIL] }, 1, 0] } } } },
    { $lookup: { from: "devoirs", localField: "_id", foreignField: "_id", as: "d" } },
    { $unwind: "$d" },
    { $project: { _id: 0, devoir: "$d.intitule", nbRapports: 1, scoreMoyen: { $round: ["$scoreMoyen", 0] },
                  scoreMax: 1, nbSuspects: 1 } },
    { $sort: { devoir: 1 } }
  ]).toArray();
}
// <<< BM7

// >>> BM8
// BM8 (enseignant) : étudiants récidivistes (au moins 2 rapports suspects, tous devoirs confondus)
function etudiantsRecidivistes(idProf) {
  if (!estEnseignant(idProf)) { print("Accès refusé : réservé aux enseignants"); return []; }
  return bd.rapports.aggregate([
    { $match: { scorePlagiat: { $gte: SEUIL } } },
    { $sort: { dateDepot: 1 } },
    { $group: { _id: "$etudiantId", nbRapportsSuspects: { $sum: 1 }, scores: { $push: "$scorePlagiat" } } },
    { $match: { nbRapportsSuspects: { $gte: 2 } } },
    { $lookup: { from: "utilisateurs", localField: "_id", foreignField: "_id", as: "u" } },
    { $unwind: "$u" },
    { $project: { _id: 0, etudiant: "$u.nom", nbRapportsSuspects: 1, scores: 1 } }
  ]).toArray();
}
// <<< BM8

// >>> BM9
// BM9 (enseignant) : rapports restant à corriger, du plus ancien au plus récent
function rapportsACorriger(idProf) {
  if (!estEnseignant(idProf)) { print("Accès refusé : réservé aux enseignants"); return []; }
  return bd.rapports.find(
    { devoirId: { $in: devoirsDe(idProf) }, statut: { $ne: "corrige" } },
    { titre: 1, devoirId: 1, dateDepot: 1, scorePlagiat: 1 }
  ).sort({ dateDepot: 1 }).toArray();
}
// <<< BM9

// >>> BM1
// BM1 (étudiant) : déposer un rapport (idempotent grâce à l'upsert sur _id)
function deposerRapport(idEtudiant, idDevoir, idRapport, titreRapport, nbMots) {
  const u = bd.utilisateurs.findOne({ _id: idEtudiant });
  if (!u || u.role !== "etudiant") { print("Accès refusé : seuls les étudiants déposent un rapport"); return null; }
  if (!bd.devoirs.findOne({ _id: idDevoir })) { print("Devoir introuvable"); return null; }
  return bd.rapports.updateOne(
    { _id: idRapport },
    { $setOnInsert: { titre: titreRapport, devoirId: idDevoir, etudiantId: idEtudiant, dateDepot: new Date(),
                      nbMots: nbMots, statut: "depose", scorePlagiat: null, note: null } },
    { upsert: true });
}
// <<< BM1

// >>> BM10
// BM10 (enseignant) : corriger un rapport de l'un de ses devoirs
function corrigerRapport(idProf, idRapport, note, commentaire) {
  const r = bd.rapports.findOne({ _id: idRapport });
  if (!r || !bd.devoirs.findOne({ _id: r.devoirId, enseignantId: idProf })) {
    print("Accès refusé : ce rapport n'appartient pas à vos devoirs"); return null;
  }
  return bd.rapports.updateOne({ _id: idRapport }, { $set: { note: note, commentaire: commentaire, statut: "corrige" } });
}
// <<< BM10

// ------------------------- Démonstration -------------------------
titre("BM2 - Rapports de l'étudiant U02");
printjson(mesRapports("U02"));
titre("BM2 - Un enseignant (E01) tente d'utiliser la fonction étudiant");
mesRapports("E01");

titre("BM3 - Analyse du rapport R02 vue par son auteur U02");
printjson(monAnalyse("U02", "R02"));
titre("BM3 - U01 tente de voir l'analyse de R02");
monAnalyse("U01", "R02");

titre("BM4 - Rapports du devoir D01 (enseignant E01)");
printjson(rapportsDuDevoir("E01", "D01"));
titre("BM4 - E02 tente de consulter le devoir D01");
rapportsDuDevoir("E02", "D01");

titre("BM5 - Rapports suspects (>= " + SEUIL + " %) de l'enseignant E01");
printjson(rapportsSuspects("E01", SEUIL));
titre("BM6 - Passages similaires du rapport R03 (enseignant E01)");
printjson(passagesSimilaires("E01", "R03"));
titre("BM7 - Statistiques par devoir (enseignant E02)");
printjson(statistiquesParDevoir("E02"));
titre("BM8 - Étudiants récidivistes");
printjson(etudiantsRecidivistes("E01"));
titre("BM9 - Rapports à corriger (enseignant E02)");
printjson(rapportsACorriger("E02"));

titre("BM1 - Dépôt du rapport R09 par U04 (devoir D02)");
printjson(deposerRapport("U04", "D02", "R09", "Pare-feu applicatif et WAF", 2600));
titre("BM10 - Correction de R03 par E01");
printjson(corrigerRapport("E01", "R03", 5, "Rapport très similaire à ceux d'autres étudiants."));
titre("BM10 - E02 tente de corriger R03");
corrigerRapport("E02", "R03", 20, "Tentative non autorisée");

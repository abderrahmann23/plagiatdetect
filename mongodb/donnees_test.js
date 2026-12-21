// ============================================================
// donnees_test.js - PlagiatDetect (MongoDB, mongosh)
// Usage : mongosh --file donnees_test.js
// Crée le schéma et insère le jeu de test.
// ============================================================
const bd = db.getSiblingDB("plagiatdetect_demo");
if (bd.getCollectionNames().length) throw new Error("Utilisez une base de démonstration vide.");

// Validation du schéma de la collection principale
bd.createCollection("rapports", { validator: { $jsonSchema: {
  bsonType: "object",
  required: ["_id", "titre", "devoirId", "etudiantId", "dateDepot", "statut"],
  properties: {
    statut: { enum: ["depose", "analyse", "corrige"] },
    nbMots: { bsonType: "number", minimum: 1 },
    scorePlagiat: { bsonType: ["number", "null"], minimum: 0, maximum: 100 },
    note: { bsonType: ["number", "null"], minimum: 0, maximum: 20 }
  }
} } });

bd.utilisateurs.insertMany([
  {
    "_id": "U01",
    "nom": "Demo 1",
    "email": "user1@example.org",
    "role": "etudiant",
    "filiere": "IIR"
  },
  {
    "_id": "U02",
    "nom": "Demo 2",
    "email": "user2@example.org",
    "role": "etudiant",
    "filiere": "IIR"
  },
  {
    "_id": "U03",
    "nom": "Demo 3",
    "email": "user3@example.org",
    "role": "etudiant",
    "filiere": "IIR"
  },
  {
    "_id": "U04",
    "nom": "Demo 4",
    "email": "user4@example.org",
    "role": "etudiant",
    "filiere": "IIR"
  },
  {
    "_id": "U05",
    "nom": "Demo 5",
    "email": "user5@example.org",
    "role": "etudiant",
    "filiere": "IIR"
  },
  {
    "_id": "E01",
    "nom": "Demo 6",
    "email": "user6@example.org",
    "role": "enseignant"
  },
  {
    "_id": "E02",
    "nom": "Demo 7",
    "email": "user7@example.org",
    "role": "enseignant"
  }
]);

bd.devoirs.insertMany([
  {
    "_id": "D01",
    "intitule": "Rapport - Bases de données NoSQL",
    "matiere": "NoSQL",
    "enseignantId": "E01",
    "dateLimite": ISODate("2026-12-10T23:59:00Z")
  },
  {
    "_id": "D02",
    "intitule": "Rapport - Sécurité des réseaux",
    "matiere": "Réseaux",
    "enseignantId": "E02",
    "dateLimite": ISODate("2026-12-12T23:59:00Z")
  }
]);

bd.sources.insertMany([
  {
    "_id": "S01",
    "titre": "Documentation officielle MongoDB",
    "type": "web",
    "url": "https://www.mongodb.com/docs/"
  },
  {
    "_id": "S02",
    "titre": "Cours Sécurité des réseaux - support en ligne",
    "type": "web",
    "url": "https://example.org/securite-reseaux"
  },
  {
    "_id": "S03",
    "titre": "Article : Pare-feu et segmentation réseau",
    "type": "article",
    "url": "https://example.org/pare-feu"
  }
]);

bd.rapports.insertMany([
  {
    "_id": "R01",
    "titre": "Architecture d'une base de données orientée documents",
    "devoirId": "D01",
    "etudiantId": "U01",
    "dateDepot": ISODate("2026-12-01T10:00:00Z"),
    "nbMots": 3200,
    "statut": "corrige",
    "scorePlagiat": 12,
    "note": 15,
    "commentaire": "Travail personnel et bien structuré."
  },
  {
    "_id": "R02",
    "titre": "Modélisation documentaire et imbrication",
    "devoirId": "D01",
    "etudiantId": "U02",
    "dateDepot": ISODate("2026-12-02T10:00:00Z"),
    "nbMots": 2900,
    "statut": "corrige",
    "scorePlagiat": 61,
    "note": 8,
    "commentaire": "Similarité élevée avec un autre rapport : note réduite."
  },
  {
    "_id": "R03",
    "titre": "Index et performances dans MongoDB",
    "devoirId": "D01",
    "etudiantId": "U03",
    "dateDepot": ISODate("2026-12-03T10:00:00Z"),
    "nbMots": 3100,
    "statut": "analyse",
    "scorePlagiat": 64,
    "note": null,
    "commentaire": null
  },
  {
    "_id": "R04",
    "titre": "Comparaison des familles de bases NoSQL",
    "devoirId": "D01",
    "etudiantId": "U04",
    "dateDepot": ISODate("2026-12-04T10:00:00Z"),
    "nbMots": 3500,
    "statut": "corrige",
    "scorePlagiat": 8,
    "note": 16,
    "commentaire": "Très bon travail de synthèse."
  },
  {
    "_id": "R05",
    "titre": "Pare-feu et filtrage réseau",
    "devoirId": "D02",
    "etudiantId": "U05",
    "dateDepot": ISODate("2026-12-05T10:00:00Z"),
    "nbMots": 2700,
    "statut": "analyse",
    "scorePlagiat": 15,
    "note": null,
    "commentaire": null
  },
  {
    "_id": "R06",
    "titre": "Segmentation et sécurité d'un réseau d'entreprise",
    "devoirId": "D02",
    "etudiantId": "U01",
    "dateDepot": ISODate("2026-12-06T10:00:00Z"),
    "nbMots": 3000,
    "statut": "analyse",
    "scorePlagiat": 47,
    "note": null,
    "commentaire": null
  },
  {
    "_id": "R07",
    "titre": "Supervision et détection d'intrusions",
    "devoirId": "D02",
    "etudiantId": "U02",
    "dateDepot": ISODate("2026-12-07T10:00:00Z"),
    "nbMots": 2800,
    "statut": "corrige",
    "scorePlagiat": 22,
    "note": 14,
    "commentaire": "Bonne analyse, sources bien citées."
  },
  {
    "_id": "R08",
    "titre": "Défense en profondeur d'un réseau",
    "devoirId": "D02",
    "etudiantId": "U03",
    "dateDepot": ISODate("2026-12-08T10:00:00Z"),
    "nbMots": 3300,
    "statut": "analyse",
    "scorePlagiat": 49,
    "note": null,
    "commentaire": null
  }
]);

bd.analyses.insertMany([
  {
    "_id": "A01",
    "rapportId": "R01",
    "dateAnalyse": ISODate("2026-12-01T12:00:00Z"),
    "scoreGlobal": 12,
    "passages": [
      {
        "refType": "source",
        "refId": "S01",
        "extrait": "Une base orientée documents stocke des documents JSON.",
        "similarite": 12
      }
    ]
  },
  {
    "_id": "A02",
    "rapportId": "R02",
    "dateAnalyse": ISODate("2026-12-02T12:00:00Z"),
    "scoreGlobal": 61,
    "passages": [
      {
        "refType": "rapport",
        "refId": "R01",
        "extrait": "Le modèle documentaire permet d'imbriquer des données liées.",
        "similarite": 61
      }
    ]
  },
  {
    "_id": "A03",
    "rapportId": "R03",
    "dateAnalyse": ISODate("2026-12-03T12:00:00Z"),
    "scoreGlobal": 64,
    "passages": [
      {
        "refType": "rapport",
        "refId": "R02",
        "extrait": "Les index accélèrent les recherches sur les champs fréquemment filtrés.",
        "similarite": 64
      },
      {
        "refType": "rapport",
        "refId": "R01",
        "extrait": "Le modèle documentaire permet d'imbriquer des données liées.",
        "similarite": 55
      }
    ]
  },
  {
    "_id": "A04",
    "rapportId": "R04",
    "dateAnalyse": ISODate("2026-12-04T12:00:00Z"),
    "scoreGlobal": 8,
    "passages": [
      {
        "refType": "source",
        "refId": "S01",
        "extrait": "Une base clé-valeur associe une clé unique à une valeur.",
        "similarite": 8
      }
    ]
  },
  {
    "_id": "A05",
    "rapportId": "R05",
    "dateAnalyse": ISODate("2026-12-05T12:00:00Z"),
    "scoreGlobal": 15,
    "passages": [
      {
        "refType": "source",
        "refId": "S03",
        "extrait": "Le filtrage de paquets s'appuie sur des règles d'accès.",
        "similarite": 15
      }
    ]
  },
  {
    "_id": "A06",
    "rapportId": "R06",
    "dateAnalyse": ISODate("2026-12-06T12:00:00Z"),
    "scoreGlobal": 47,
    "passages": [
      {
        "refType": "source",
        "refId": "S02",
        "extrait": "La segmentation réseau limite la propagation d'une attaque.",
        "similarite": 47
      }
    ]
  },
  {
    "_id": "A07",
    "rapportId": "R07",
    "dateAnalyse": ISODate("2026-12-07T12:00:00Z"),
    "scoreGlobal": 22,
    "passages": [
      {
        "refType": "source",
        "refId": "S02",
        "extrait": "Un système de détection d'intrusions analyse le trafic réseau.",
        "similarite": 22
      }
    ]
  },
  {
    "_id": "A08",
    "rapportId": "R08",
    "dateAnalyse": ISODate("2026-12-08T12:00:00Z"),
    "scoreGlobal": 49,
    "passages": [
      {
        "refType": "rapport",
        "refId": "R06",
        "extrait": "La segmentation réseau limite la propagation d'une attaque.",
        "similarite": 49
      },
      {
        "refType": "source",
        "refId": "S02",
        "extrait": "Un pare-feu filtre le trafic selon des règles prédéfinies.",
        "similarite": 38
      }
    ]
  }
]);

// Index
bd.utilisateurs.createIndex({ email: 1 }, { unique: true });
bd.rapports.createIndex({ etudiantId: 1, dateDepot: -1 });
bd.rapports.createIndex({ devoirId: 1, scorePlagiat: -1 });
bd.analyses.createIndex({ rapportId: 1 }, { unique: true });

print("Jeu de test chargé : " + bd.rapports.countDocuments() + " rapports, " +
      bd.analyses.countDocuments() + " analyses.");

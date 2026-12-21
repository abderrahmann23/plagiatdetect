// ============================================================
// requetes_metier.cypher - PlagiatDetect (Neo4j / Cypher)
// Usage : executer les blocs BM2 a BM10 dans Neo4j Browser.
// Les controles de role/propriete reproduisent les regles metier
// du script MongoDB. Ils ne remplacent pas la securite serveur Neo4j.
// Les lectures sont avant les ecritures BM1 et BM10.
// ============================================================

// Seuil metier commun : 40 %

// >>> BM2 : un etudiant consulte uniquement ses propres rapports
MATCH (u:Utilisateur {id:'U02'})
WHERE u.role = 'etudiant'
MATCH (u)-[:DEPOSE]->(r:Rapport)
RETURN r.id AS _id, r.titre AS titre, r.dateDepot AS dateDepot,
       r.statut AS statut, r.scorePlagiat AS scorePlagiat,
       r.note AS note, r.commentaire AS commentaire
ORDER BY r.dateDepot DESC;

// BM2 : un enseignant tente d'utiliser la fonction etudiant (refus attendu)
MATCH (u:Utilisateur {id:'E01'})
RETURN CASE WHEN u.role = 'etudiant'
            THEN 'Autorise' ELSE 'Acces refuse : reserve aux etudiants' END AS resultat;

// >>> BM3 : l'auteur U02 consulte l'analyse de son rapport R02
MATCH (u:Utilisateur {id:'U02'})
OPTIONAL MATCH (u)-[:DEPOSE]->(r:Rapport {id:'R02'})-[:POSSEDE_ANALYSE]->(a:Analyse)
OPTIONAL MATCH (a)-[:CONTIENT]->(p:Passage)
RETURN CASE WHEN u.role <> 'etudiant' OR r IS NULL
            THEN 'Acces refuse : ce rapport n\'est pas le votre' ELSE null END AS acces,
       a.scoreGlobal AS scoreGlobal,
       collect(CASE WHEN p IS NULL THEN null ELSE {
         refType:p.refType, extrait:p.extrait, similarite:p.similarite
       } END) AS passages;

// BM3 : U01 tente de voir l'analyse de R02 (refus attendu)
MATCH (u:Utilisateur {id:'U01'})
OPTIONAL MATCH (u)-[:DEPOSE]->(r:Rapport {id:'R02'})
RETURN CASE WHEN r IS NULL
            THEN 'Acces refuse : ce rapport n\'est pas le votre'
            ELSE 'Autorise' END AS resultat;

// >>> BM4 : rapports du devoir D01 pour son enseignant E01
MATCH (e:Utilisateur {id:'E01'})
OPTIONAL MATCH (d:Devoir {id:'D01'})-[:ENCADRE_PAR]->(e)
OPTIONAL MATCH (r:Rapport)-[:CONCERNE]->(d)
OPTIONAL MATCH (u:Utilisateur)-[:DEPOSE]->(r)
RETURN CASE WHEN e.role <> 'enseignant' OR d IS NULL
            THEN 'Acces refuse : ce devoir n\'appartient pas a cet enseignant'
            ELSE 'Autorise' END AS acces,
       r.id AS _id, r.titre AS titre, u.nom AS etudiant,
       r.scorePlagiat AS scorePlagiat, r.statut AS statut
ORDER BY scorePlagiat DESC;

// BM4 : E02 tente de consulter D01 (refus attendu)
MATCH (e:Utilisateur {id:'E02'})
OPTIONAL MATCH (d:Devoir {id:'D01'})-[:ENCADRE_PAR]->(e)
RETURN CASE WHEN d IS NULL
            THEN 'Acces refuse : ce devoir n\'appartient pas a cet enseignant'
            ELSE 'Autorise' END AS resultat;

// >>> BM5 : rapports suspects des devoirs de E01 (score >= 40 %)
MATCH (e:Utilisateur {id:'E01'})
WHERE e.role = 'enseignant'
MATCH (d:Devoir)-[:ENCADRE_PAR]->(e)
MATCH (r:Rapport)-[:CONCERNE]->(d)
MATCH (u:Utilisateur)-[:DEPOSE]->(r)
WHERE r.scorePlagiat >= 40
RETURN r.id AS _id, d.id AS devoirId, u.nom AS etudiant,
       r.scorePlagiat AS scorePlagiat
ORDER BY scorePlagiat DESC;

// >>> BM6 : passages similaires du rapport R03, visibles par E01
MATCH (e:Utilisateur {id:'E01'})
OPTIONAL MATCH (r:Rapport {id:'R03'})-[:CONCERNE]->(d:Devoir)-[:ENCADRE_PAR]->(e)
OPTIONAL MATCH (r)-[:POSSEDE_ANALYSE]->(:Analyse)-[:CONTIENT]->(p:Passage)-[:REFERENCE_A]->(ref)
RETURN CASE WHEN e.role <> 'enseignant' OR r IS NULL
            THEN 'Acces refuse : ce rapport n\'appartient pas a vos devoirs'
            ELSE null END AS acces,
       p.refType AS type, ref.id AS reference, ref.titre AS titreReference,
       p.extrait AS extrait, p.similarite AS similarite
ORDER BY similarite DESC;

// >>> BM7 : statistiques par devoir de E02
MATCH (e:Utilisateur {id:'E02'})
WHERE e.role = 'enseignant'
MATCH (d:Devoir)-[:ENCADRE_PAR]->(e)
OPTIONAL MATCH (r:Rapport)-[:CONCERNE]->(d)
RETURN d.intitule AS devoir,
       count(r) AS nbRapports,
       round(avg(r.scorePlagiat)) AS scoreMoyen,
       max(r.scorePlagiat) AS scoreMax,
       sum(CASE WHEN r.scorePlagiat >= 40 THEN 1 ELSE 0 END) AS nbSuspects
ORDER BY devoir;

// >>> BM8 : etudiants recidivistes (au moins 2 rapports suspects, tous devoirs confondus)
MATCH (e:Utilisateur {id:'E01'})
WHERE e.role = 'enseignant'
MATCH (u:Utilisateur)-[:DEPOSE]->(r:Rapport)
WHERE r.scorePlagiat >= 40
WITH u, collect(r) AS suspects
WHERE size(suspects) >= 2
RETURN u.nom AS etudiant, size(suspects) AS nbRapportsSuspects,
       [r IN suspects | r.scorePlagiat] AS scores;

// >>> BM9 : rapports restant a corriger pour E02, du plus ancien au plus recent
MATCH (e:Utilisateur {id:'E02'})
WHERE e.role = 'enseignant'
MATCH (d:Devoir)-[:ENCADRE_PAR]->(e)
MATCH (r:Rapport)-[:CONCERNE]->(d)
WHERE r.statut <> 'corrige'
RETURN r.id AS _id, r.titre AS titre, d.id AS devoirId,
       r.dateDepot AS dateDepot, r.scorePlagiat AS scorePlagiat
ORDER BY dateDepot ASC;

// >>> BM1 : depot idempotent du rapport R09 par U04 pour D02
MATCH (u:Utilisateur {id:'U04'})
MATCH (d:Devoir {id:'D02'})
WHERE u.role = 'etudiant'
MERGE (r:Rapport {id:'R09'})
ON CREATE SET r.titre = 'Pare-feu applicatif et WAF',
              r.dateDepot = datetime(),
              r.nbMots = 2600,
              r.statut = 'depose',
              r.scorePlagiat = null,
              r.note = null,
              r.commentaire = null
MERGE (u)-[:DEPOSE]->(r)
MERGE (r)-[:CONCERNE]->(d)
RETURN r.id AS insertedId, r.titre AS titre, r.statut AS statut,
       r.dateDepot AS dateDepot, 'Depot traite (MERGE idempotent)' AS resultat;

// >>> BM10 : correction de R03 par E01
MATCH (e:Utilisateur {id:'E01'})
MATCH (r:Rapport {id:'R03'})-[:CONCERNE]->(d:Devoir)-[:ENCADRE_PAR]->(e)
WHERE e.role = 'enseignant'
SET r.note = 5,
    r.commentaire = 'Rapport tres similaire a ceux d\'autres etudiants.',
    r.statut = 'corrige'
RETURN r.id AS rapport, r.note AS note, r.statut AS statut,
       'Correction effectuee' AS resultat;

// BM10 : E02 tente de corriger R03 (refus attendu, aucune modification)
MATCH (e:Utilisateur {id:'E02'})
OPTIONAL MATCH (r:Rapport {id:'R03'})-[:CONCERNE]->(d:Devoir)-[:ENCADRE_PAR]->(e)
RETURN CASE WHEN r IS NULL
            THEN 'Acces refuse : ce rapport n\'appartient pas a vos devoirs'
            ELSE 'Autorise' END AS resultat;

// Verification finale : R03 corrige et R09 depose
MATCH (r:Rapport)
WHERE r.id IN ['R03', 'R09']
RETURN r.id AS rapport, r.titre AS titre, r.statut AS statut,
       r.scorePlagiat AS scorePlagiat, r.note AS note
ORDER BY rapport;

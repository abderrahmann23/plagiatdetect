# PlagiatDetect

Comment retrouver les passages similaires entre deux rapports sans dévoiler à un étudiant le travail de ses camarades ? Ce projet pédagogique compare deux façons de traiter cette question avec MongoDB et Neo4j.

Les scripts utilisent des scores de similarité prédéfinis. Ils permettent de consulter les résultats, de remonter aux sources et de tester des règles d’accès. Ils ne calculent pas la similarité de nouveaux textes. Un score élevé invite à une relecture humaine.

## Essayer le projet

Chaque version fonctionne indépendamment. Utilisez une **base de démonstration vide** pour chaque essai. Les scripts ajoutent des données et modifient des rapports de test. Les contrôles de rôle illustrent les règles métier et ne remplacent pas les permissions du serveur.

### MongoDB

Avec MongoDB en local et `mongosh` installé, lancez ces deux commandes depuis la racine du dépôt.

```sh
mongosh --file mongodb/donnees_test.js
mongosh --file mongodb/requetes_metier.js
```

La première commande prépare la base `plagiatdetect_demo` et refuse de continuer si elle contient déjà des collections. La seconde exécute les exemples et affiche les résultats.

### Neo4j

Dans Neo4j Browser, sélectionnez une base de test vide compatible avec Neo4j 5. Exécutez les instructions de [donnees_test.cypher](neo4j/donnees_test.cypher) dans l’ordre, puis les blocs de [requetes_metier.cypher](neo4j/requetes_metier.cypher), une instruction à la fois. Les contraintes d’unicité nécessitent les droits de création de schéma.

## Vérifier les résultats

Au départ, les deux versions contiennent 7 utilisateurs fictifs, 2 devoirs, 8 rapports, 8 analyses, 10 passages et 3 sources. MongoDB intègre les passages aux analyses. Neo4j les représente par des nœuds reliés aux documents.

- **BM3** montre pourquoi U02 peut consulter l’analyse du rapport R02 et U01 ne le peut pas.
- **BM5** signale les rapports dont le score atteint 40 %. Pour le devoir D01, R03 et R02 dépassent ce seuil.
- **BM6** retrouve les deux passages de R03 et leurs références.
- **BM1 et BM10**, exécutés en dernier, ajoutent R09 et corrigent R03. On obtient alors 9 rapports pour 8 analyses.

Pour visualiser les références de R03 dans Neo4j, exécutez cette requête.

```cypher
MATCH chemin = (:Rapport {id:'R03'})-[:POSSEDE_ANALYSE]->(:Analyse)
               -[:CONTIENT]->(:Passage)-[:REFERENCE_A]->(ref)
RETURN chemin
```

Les chemins attendus aboutissent aux rapports R02 et R01.

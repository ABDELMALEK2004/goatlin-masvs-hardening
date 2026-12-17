# Goatlin — Sécurisation selon OWASP MASVS

Mini-projet **Sécurité mobile (S5)** — ENSIASD Taroudant
Équipe : Abdelmalek Elmansouri, Mohamed Ait Lakhdar, Mostafa Akouaou · Encadrante : Pr. Hasnae L'amrani

Goatlin est une application Android (Kotlin) volontairement vulnérable, accompagnée d'une API Node.js. Ce dépôt contient :
- **`api/`** : l'API réécrite et durcie (bcrypt, JWT courts, anti-IDOR, rate limiting, validation), avec tests ;
- **`android-hardening/`** : les fichiers de configuration et classes Kotlin à intégrer dans le client (stockage chiffré, épinglage TLS, biométrie, FLAG_SECURE, R8, contrôles d'intégrité) ;
- **`docs/masvs-checklist.md`** : la correspondance constat → contrôle MASVS → correction.

## Lancer l'API
```bash
export JWT_SECRET=$(openssl rand -hex 32)
docker compose up --build                 # API sur http://localhost:8080
cd api && npm ci && npm test              # tests de sécurité
```

## Analyse statique de l'APK
```bash
docker compose --profile mobsf up -d mobsf   # http://localhost:8000, importer l'APK
```

## Intégration côté Android
Copier le contenu de `android-hardening/app/` dans le module `app/` du projet Goatlin, puis :
1. remplacer `api.goatlin.example` et les empreintes `AAAA…/BBBB…` par celles du serveur réel ;
2. utiliser `SecureStorage` à la place des `SharedPreferences` / requêtes SQLite en clair ;
3. appeler `enableScreenProtection()` dans `onCreate` des écrans sensibles.

## Licence
MIT (code ajouté). Goatlin d'origine : voir le dépôt de ses auteurs.

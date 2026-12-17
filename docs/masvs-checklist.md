# Correspondance vulnérabilités → corrections → OWASP MASVS v2

> Goatlin est volontairement vulnérable. Ce tableau recense les faiblesses typiques identifiées
> et la correction livrée dans ce dépôt. **Adaptez la colonne « Constat » à vos propres résultats d'analyse.**

| # | Constat (application d'origine) | Contrôle MASVS | Correction | Fichier |
|---|---|---|---|---|
| 1 | Identifiants / jeton stockés en clair (SharedPreferences, SQLite) | STORAGE-1 | EncryptedSharedPreferences + clé Keystore ; base SQLCipher | `SecureStorage.kt`, `DatabaseKeyProvider.kt` |
| 2 | Sauvegarde ADB / cloud autorisée | STORAGE-2 | `allowBackup=false`, règles d'extraction vides | `AndroidManifest.xml`, `data_extraction_rules.xml` |
| 3 | Secrets / URL codés en dur | CRYPTO-2, CODE | Injection au build, aucune clé dans l'APK | `build.gradle.kts` |
| 4 | Clé de chiffrement statique ou algorithme faible | CRYPTO-1 | AES-256-GCM, aléa `SecureRandom`, Keystore | `SecureStorage.kt` |
| 5 | Trafic HTTP en clair | NETWORK-1 | `cleartextTrafficPermitted=false`, TLS 1.2+ | `network_security_config.xml`, `PinnedHttpClient.kt` |
| 6 | Absence d'épinglage de certificat | NETWORK-2 | Pin-set SPKI + `CertificatePinner` avec clé de secours | idem |
| 7 | Mots de passe en clair côté API | AUTH-1 (API) | bcrypt coût 12, comparaison à temps constant | `api/src/app.js` |
| 8 | Session sans expiration / jeton prévisible | AUTH-1 | JWT HS256 15 min, `aud`/`iss` vérifiés, `alg` imposé | `api/src/app.js` |
| 9 | Accès aux données d'autres utilisateurs (IDOR) | AUTH-1 (API) | Vérification du propriétaire de chaque objet | `api/src/app.js` + test |
| 10 | Énumération de comptes / brute-force | AUTH-1 | Messages génériques, rate limiting 10/15 min | `api/src/app.js` |
| 11 | Composants exportés sans protection | PLATFORM-1 | `exported=false` sauf lanceur, FileProvider non exporté | `AndroidManifest.xml` |
| 12 | Données sensibles visibles dans les captures / tâches récentes | PLATFORM-3 | `FLAG_SECURE` | `ScreenProtection.kt` |
| 13 | Pas d'authentification locale | AUTH-2 | BiometricPrompt (BIOMETRIC_STRONG) | `BiometricGate.kt` |
| 14 | Application débogable, logs verbeux | RESILIENCE-1, CODE | `debuggable=false`, suppression des `Log` par R8 | `proguard-rules.pro` |
| 15 | Code facilement rétro-ingénierable | RESILIENCE-3 | R8 minify + repackage | `build.gradle.kts` |
| 16 | Aucune détection d'environnement compromis | RESILIENCE-1/4 | Signaux root / émulateur / debug + Play Integrity | `IntegrityChecks.kt` |
| 17 | Dépendances vulnérables | CODE-3 | Scans `npm audit`, Trivy, mobsfscan en CI | `.github/workflows/ci.yml` |

## Méthodologie de vérification
1. **Statique** : MobSF (`docker compose --profile mobsf up`) sur l'APK avant/après ; `mobsfscan` sur le code source (CI).
2. **API** : tests automatisés `api/test/api.test.js` (mot de passe faible, IDOR, `alg=none`, non-exposition du hash).
3. **Dynamique** (sur appareil de test) : vérifier qu'aucune donnée sensible n'apparaît en clair dans `/data/data/<package>/`, que le trafic est refusé via un proxy non épinglé, et que les captures d'écran sont bloquées.

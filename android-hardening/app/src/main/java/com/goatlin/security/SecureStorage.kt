package com.goatlin.security

import android.content.Context
import android.content.SharedPreferences
import androidx.security.crypto.EncryptedSharedPreferences
import androidx.security.crypto.MasterKey

/**
 * MASVS-STORAGE-1 / MASVS-CRYPTO-2
 * Remplace le stockage en clair (SharedPreferences / SQLite) du jeton et des infos de session.
 * La clé maître AES-256-GCM est générée et conservée dans l'Android Keystore (matériel si disponible).
 */
class SecureStorage(context: Context) {

    private val masterKey = MasterKey.Builder(context)
        .setKeyScheme(MasterKey.KeyScheme.AES256_GCM)
        .setRequestStrongBoxBacked(true)
        .build()

    private val prefs: SharedPreferences = EncryptedSharedPreferences.create(
        context,
        "goatlin_secure_prefs",
        masterKey,
        EncryptedSharedPreferences.PrefKeyEncryptionScheme.AES256_SIV,
        EncryptedSharedPreferences.PrefValueEncryptionScheme.AES256_GCM
    )

    fun saveToken(token: String) = prefs.edit().putString(KEY_TOKEN, token).apply()
    fun token(): String? = prefs.getString(KEY_TOKEN, null)
    fun clear() = prefs.edit().clear().apply()

    private companion object { const val KEY_TOKEN = "session_token" }
}

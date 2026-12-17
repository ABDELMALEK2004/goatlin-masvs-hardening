package com.goatlin.security

import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import java.security.SecureRandom

/**
 * MASVS-STORAGE-1 / MASVS-CRYPTO-1
 * Fournit la phrase de passe SQLCipher : aléatoire (256 bits), générée une seule fois,
 * conservée chiffrée via SecureStorage — jamais codée en dur dans l'APK.
 */
class DatabaseKeyProvider(private val storage: EncryptedValueStore) {

    fun passphrase(): ByteArray {
        storage.get(KEY)?.let { return Base64.decode(it, Base64.NO_WRAP) }
        val bytes = ByteArray(32).also { SecureRandom().nextBytes(it) }
        storage.put(KEY, Base64.encodeToString(bytes, Base64.NO_WRAP))
        return bytes
    }

    interface EncryptedValueStore {
        fun get(key: String): String?
        fun put(key: String, value: String)
    }

    private companion object { const val KEY = "db_passphrase" }
}

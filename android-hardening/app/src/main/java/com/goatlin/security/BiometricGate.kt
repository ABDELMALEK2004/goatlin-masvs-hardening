package com.goatlin.security

import androidx.biometric.BiometricManager.Authenticators.BIOMETRIC_STRONG
import androidx.biometric.BiometricManager.Authenticators.DEVICE_CREDENTIAL
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity

/** MASVS-AUTH-2 : ré-authentification locale avant l'accès aux données sensibles. */
object BiometricGate {
    fun prompt(activity: FragmentActivity, onSuccess: () -> Unit, onFail: (CharSequence) -> Unit) {
        val info = BiometricPrompt.PromptInfo.Builder()
            .setTitle("Déverrouiller Goatlin")
            .setAllowedAuthenticators(BIOMETRIC_STRONG or DEVICE_CREDENTIAL)
            .build()
        BiometricPrompt(activity, ContextCompat.getMainExecutor(activity),
            object : BiometricPrompt.AuthenticationCallback() {
                override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) = onSuccess()
                override fun onAuthenticationError(code: Int, msg: CharSequence) = onFail(msg)
            }).authenticate(info)
    }
}

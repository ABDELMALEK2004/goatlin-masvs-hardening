package com.goatlin.security

import android.content.Context
import android.content.pm.ApplicationInfo
import android.os.Build
import java.io.File

/**
 * MASVS-RESILIENCE-1/4 : signaux d'environnement compromis.
 * Ces contrôles locaux sont contournables : les combiner avec Play Integrity API côté serveur.
 */
object IntegrityChecks {
    fun isDebuggable(ctx: Context) = (ctx.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0

    fun hasSuBinary(): Boolean =
        listOf("/system/bin/su", "/system/xbin/su", "/sbin/su", "/system/app/Superuser.apk")
            .any { File(it).exists() }

    fun isEmulator(): Boolean =
        Build.FINGERPRINT.startsWith("generic") || Build.MODEL.contains("Emulator") ||
            Build.HARDWARE.contains("ranchu") || Build.PRODUCT.contains("sdk")

    fun riskSignals(ctx: Context): List<String> = buildList {
        if (isDebuggable(ctx)) add("debuggable")
        if (hasSuBinary()) add("root")
        if (isEmulator()) add("emulator")
    }
}

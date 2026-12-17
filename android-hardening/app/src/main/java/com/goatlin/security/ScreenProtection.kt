package com.goatlin.security

import android.app.Activity
import android.view.WindowManager

/** MASVS-PLATFORM-3 : empêche captures d'écran et aperçu dans les tâches récentes. */
fun Activity.enableScreenProtection() {
    window.setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE)
}

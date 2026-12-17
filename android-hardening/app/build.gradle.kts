// Extrait de configuration de sécurité à fusionner dans app/build.gradle.kts
android {
    compileSdk = 35
    defaultConfig {
        minSdk = 26
        targetSdk = 35
        // MASVS-STORAGE/CODE : aucune URL ni secret en dur ; injectés par l'environnement de build
        buildConfigField("String", "API_BASE_URL", "\"${System.getenv("GOATLIN_API_URL") ?: "https://api.goatlin.example"}\"")
    }
    buildTypes {
        release {
            isMinifyEnabled = true          // MASVS-RESILIENCE-3 : obfuscation R8
            isShrinkResources = true
            isDebuggable = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    buildFeatures { buildConfig = true }
}

dependencies {
    implementation("androidx.security:security-crypto:1.1.0-alpha06")
    implementation("androidx.biometric:biometric:1.2.0-alpha05")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("androidx.sqlite:sqlite-ktx:2.4.0")
    implementation("net.zetetic:sqlcipher-android:4.6.1")   // base locale chiffrée
}

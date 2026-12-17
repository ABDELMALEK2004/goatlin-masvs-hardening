# MASVS-RESILIENCE-3 / MASVS-CODE : obfuscation et suppression des logs en release
-repackageclasses ''
-allowaccessmodification
-assumenosideeffects class android.util.Log {
    public static *** d(...);
    public static *** v(...);
    public static *** i(...);
}
-keep class net.zetetic.database.** { *; }

package com.goatlin.security

import okhttp3.CertificatePinner
import okhttp3.ConnectionSpec
import okhttp3.OkHttpClient
import okhttp3.TlsVersion
import java.util.concurrent.TimeUnit

/**
 * MASVS-NETWORK-1/2 : TLS 1.2+ uniquement et épinglage de clé publique (en complément
 * de network_security_config.xml). Remplacer les empreintes par celles du serveur réel :
 *   openssl s_client -connect api.goatlin.example:443 | openssl x509 -pubkey -noout |
 *   openssl pkey -pubin -outform der | openssl dgst -sha256 -binary | base64
 */
object PinnedHttpClient {
    private const val HOST = "api.goatlin.example"

    val instance: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectionSpecs(listOf(
                ConnectionSpec.Builder(ConnectionSpec.RESTRICTED_TLS)
                    .tlsVersions(TlsVersion.TLS_1_3, TlsVersion.TLS_1_2)
                    .build()
            ))
            .certificatePinner(
                CertificatePinner.Builder()
                    .add(HOST, "sha256/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=")
                    .add(HOST, "sha256/BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB=")
                    .build()
            )
            .connectTimeout(10, TimeUnit.SECONDS)
            .readTimeout(15, TimeUnit.SECONDS)
            .build()
    }
}

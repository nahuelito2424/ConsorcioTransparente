package com.consorciotransparente.app

import android.app.Application
import com.google.firebase.auth.FirebaseAuth
import com.google.firebase.firestore.FirebaseFirestore
import com.google.firebase.firestore.firestoreSettings
import com.google.firebase.firestore.persistentCacheSettings
import com.google.firebase.functions.FirebaseFunctions
import com.google.firebase.storage.FirebaseStorage

/**
 * Application class: habilita la caché offline de Firestore (RNF-07 y HU-07 "próximamente"
 * dependen de que las lecturas de sólo lectura sobrevivan sin conexión). En el flavor
 * "mock" no hay ningún Repository que llegue a tocar Firestore (ver RepositoryProvider),
 * así que ni siquiera vale la pena inicializarlo.
 *
 * En el flavor "emulator" además apunta Auth/Firestore/Storage/Functions al Firebase Local
 * Emulator Suite de la PC (10.0.2.2 es el localhost de la PC visto desde el emulador de
 * Android; mismos puertos que firebase.json). Tiene que pasar acá, antes de que cualquier
 * Repository use esas instancias: el SDK no deja cambiar de host después del primer uso.
 */
class ConsorcioApp : Application() {
    override fun onCreate() {
        super.onCreate()
        if (!BuildConfig.USE_MOCK_DATA) {
            FirebaseFirestore.getInstance().firestoreSettings = firestoreSettings {
                setLocalCacheSettings(persistentCacheSettings {})
            }
        }
        if (BuildConfig.USE_FIREBASE_EMULATOR) {
            FirebaseAuth.getInstance().useEmulator(EMULATOR_HOST, 9099)
            FirebaseFirestore.getInstance().useEmulator(EMULATOR_HOST, 8080)
            FirebaseStorage.getInstance().useEmulator(EMULATOR_HOST, 9199)
            FirebaseFunctions.getInstance().useEmulator(EMULATOR_HOST, 5001)
        }
    }

    private companion object {
        const val EMULATOR_HOST = "10.0.2.2"
    }
}

plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.google.services)
}

android {
    namespace = "com.consorciotransparente.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.consorciotransparente.app"
        minSdk = 24
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    // Flavor "mock": permite probar toda la app sin un proyecto Firebase real (ver
    // RepositoryProvider y data/repository/mock/). "prod" es el comportamiento de
    // siempre, contra Firebase real. "emulator" usa los mismos repositorios Firebase que
    // "prod", pero contra el Firebase Local Emulator Suite de la PC (proyecto
    // demo-consorcio-transparente, el mismo que usa la web con `npm run seed`): sirve para
    // demos y pruebas con datos de prueba sin tocar el proyecto real (ver ConsorcioApp).
    // Términos y condiciones y política de privacidad: un único texto fuente, el mismo
    // que muestra la web (/terminos, /privacidad) y que usa el entregable de la tesis.
    // Se empaqueta como asset y lo muestra LegalActivity.
    sourceSets["main"].assets.srcDir("../web/src/legal")

    flavorDimensions += "environment"
    productFlavors {
        create("mock") {
            dimension = "environment"
            buildConfigField("boolean", "USE_MOCK_DATA", "true")
            buildConfigField("boolean", "USE_FIREBASE_EMULATOR", "false")
        }
        create("prod") {
            dimension = "environment"
            buildConfigField("boolean", "USE_MOCK_DATA", "false")
            buildConfigField("boolean", "USE_FIREBASE_EMULATOR", "false")
        }
        create("emulator") {
            dimension = "environment"
            // Se instala al lado de la app de prod, con su propio google-services.json
            // (src/emulator/) que apunta al proyecto demo del emulador.
            applicationIdSuffix = ".emulator"
            versionNameSuffix = "-emulador"
            buildConfigField("boolean", "USE_MOCK_DATA", "false")
            buildConfigField("boolean", "USE_FIREBASE_EMULATOR", "true")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
    kotlinOptions {
        jvmTarget = "11"
    }
    buildFeatures {
        viewBinding = true
        buildConfig = true
    }
}

dependencies {
    implementation(libs.appcompat)
    implementation(libs.material)
    implementation(libs.activity.ktx)
    implementation(libs.constraintlayout)
    implementation(libs.recyclerview)
    implementation(libs.swiperefreshlayout)

    implementation(libs.lifecycle.viewmodel.ktx)
    implementation(libs.lifecycle.livedata.ktx)
    implementation(libs.lifecycle.runtime.ktx)

    implementation(libs.navigation.fragment.ktx)
    implementation(libs.navigation.ui.ktx)

    implementation(platform(libs.firebase.bom))
    implementation(libs.firebase.auth.ktx)
    implementation(libs.firebase.firestore.ktx)
    implementation(libs.firebase.storage.ktx)
    implementation(libs.firebase.messaging.ktx)
    implementation(libs.firebase.functions.ktx)
    implementation(libs.kotlinx.coroutines.play.services)
    implementation(libs.glide)
    implementation(libs.androidx.browser)

    testImplementation(libs.junit)
    androidTestImplementation(libs.ext.junit)
    androidTestImplementation(libs.espresso.core)
}

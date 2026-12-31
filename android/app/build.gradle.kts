plugins {
    id("com.android.application")
}
android {
    namespace = "com.lumora.pilot"
    compileSdk = 36
    defaultConfig {
        applicationId = "com.lumora.pilot.stable"
        minSdk = 26
        targetSdk = 36
        versionCode = 3
        versionName = "0.2.1-pilot"
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint {
        abortOnError = true
        checkReleaseBuilds = true
    }
}
dependencies {
    implementation("androidx.activity:activity:1.10.1")
    testImplementation("junit:junit:4.13.2")
}

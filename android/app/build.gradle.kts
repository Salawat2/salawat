plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// رقم الإصدار يزيد مع كل بناء على GitHub، فيُثبَّت التحديث فوق القديم
val build = (System.getenv("GITHUB_RUN_NUMBER") ?: "1").toInt()

android {
    namespace = "com.salawat.habib"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.salawat.habib"
        minSdk = 24
        targetSdk = 34
        versionCode = build
        versionName = "1.0.$build"
    }

    // مفتاح توقيع ثابت حتى تُثبَّت التحديثات فوق النسخة السابقة دون حذفها
    signingConfigs {
        create("release") {
            // المفتاح الجديد يُفكّ في البناء بكلمة سر محفوظة في أسرار المستودع (SIGN_PASS)، وإلا فالمفتاح القديم مؤقتًا
            val pass = System.getenv("SIGN_PASS")
            val fresh = rootProject.file("keystore/salawat2.jks")
            if (!pass.isNullOrBlank() && fresh.exists()) {
                storeFile = fresh; storePassword = pass; keyAlias = "salawat"; keyPassword = pass
            } else {
                storeFile = rootProject.file("keystore/salawat.jks")
                storePassword = "salawat-habib"
                keyAlias = "salawat"
                keyPassword = "salawat-habib"
            }
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
        debug { signingConfig = signingConfigs.getByName("release") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("generated/web"))
}

// ملفات الموقع نفسها (من جذر المستودع) تُنسخ داخل التطبيق: مصدر واحد للويب وأندرويد
val copyWeb by tasks.registering(Sync::class) {
    from(rootProject.file("..")) {
        include("index.html", "app.js", "data.js", "sira.js", "icons/**", "fonts/**", "audio/**", "subs/**", "fx/**")
    }
    into(layout.buildDirectory.dir("generated/web/www"))
}
tasks.matching { it.name == "preBuild" }.configureEach { dependsOn(copyWeb) }

dependencies {
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("androidx.core:core:1.13.1")
}

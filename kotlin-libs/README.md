# kotlin-libs

Every `.jar` placed in this folder is added to the classpath of the local Kotlin
runner (both at compile time and at run time).

To run the coroutine / Flow examples, add `kotlinx-coroutines-core-jvm`:

1. Download `kotlinx-coroutines-core-jvm-<version>.jar` from Maven Central
   (https://repo1.maven.org/maven2/org/jetbrains/kotlinx/kotlinx-coroutines-core-jvm/).
2. Drop it here and restart `npm run dev`.

Jars here are git-ignored.

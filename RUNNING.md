# Cómo usar / How to run

Hay dos formas de usar la app. / There are two ways to use the app.

## 1. Online (GitHub Pages), sin instalar nada

👉 **https://dgosalazar.github.io/android-senior-engineering-academy/**

- Puedes ver todo: lecciones, flashcards, preguntas de entrevista, retos, system design lab y analytics.
- Tu progreso se guarda **en tu navegador** (IndexedDB). No hay cuentas ni servidor.
- ⚠️ **No ejecuta Kotlin.** GitHub Pages es un hosting estático; el runner de Kotlin necesita tu máquina. Para correr código y tests, usa la opción 2.

## 2. Local (todo, incluido ejecutar Kotlin)

### Requisitos

| Herramienta | Versión | Para qué |
|---|---|---|
| [Node.js](https://nodejs.org) | 20.19+ o 22.12+ | Obligatorio |
| JDK | 17+ | Solo para ejecutar Kotlin |
| [kotlinc](https://github.com/JetBrains/kotlin/releases) | 2.x | Solo para ejecutar Kotlin |

### Pasos

```bash
# Clonar (o descargar el ZIP desde GitHub: Code → Download ZIP y descomprimir)
git clone https://github.com/DGOSalazar/android-senior-engineering-academy.git
cd android-senior-engineering-academy

npm install
npm run dev
```

Abre **http://localhost:5173**.

### Habilitar la ejecución de Kotlin (opcional)

1. Instala un JDK 17+ y verifica con `java -version`.
2. Descarga `kotlin-compiler-*.zip` de las [releases de Kotlin](https://github.com/JetBrains/kotlin/releases), descomprímelo y agrega su carpeta `bin` al `PATH` (o define `KOTLINC` / `KOTLIN_HOME`). Verifica con `kotlinc -version`.
3. Para los ejemplos con coroutines, descarga `kotlinx-coroutines-core-jvm-1.10.2.jar` desde [Maven Central](https://repo1.maven.org/maven2/org/jetbrains/kotlinx/kotlinx-coroutines-core-jvm/1.10.2/) y ponlo en `kotlin-libs/` (ver `kotlin-libs/README.md`).
4. Reinicia `npm run dev` y en la app pulsa **Settings → Kotlin runner → Re-check**.

### Otros comandos

```bash
npm test               # tests unitarios y de contenido
npm run build          # build de producción en dist/
npm run preview        # sirve el build en http://localhost:4173 (el runner de Kotlin también funciona)
npm run verify:kotlin  # compila y ejecuta todo el Kotlin del contenido (requiere kotlinc)
```

### Problemas comunes

- **"Could not reach the local runner"**: el servidor no está corriendo. Ejecuta `npm run dev` y recarga la página.
- **"Kotlin compiler not found"**: `kotlinc` no está en el `PATH`. Revisa el paso 2 y reinicia la terminal.
- **La primera ejecución tarda 5–20 s**: es normal, `kotlinc` arranca la JVM en cada compilación.

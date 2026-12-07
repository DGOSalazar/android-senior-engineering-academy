# Android Senior Engineering Academy

A local-first, interactive study app for Senior Android Engineer interviews.
No accounts, no backend, no cloud: all progress lives in your browser (IndexedDB) and Kotlin code runs on your own machine.

**Live demo:** https://dgosalazar.github.io/android-senior-engineering-academy/ (read-only for Kotlin execution). See [RUNNING.md](RUNNING.md) to run it locally with the Kotlin runner.

## What's inside

| Area | Content |
|---|---|
| Learning path | 12 modules, 51 lessons (objectives → concept → diagrams → mistakes → senior notes → exercise → quiz) |
| Flashcards | 109 cards with simplified SM-2 spaced repetition, plus your own custom cards |
| Interview prep | 87 questions in 7 formats and 4 seniority levels, plus a timed simulation mode |
| Coding challenges | 39 problems (algorithms, Kotlin, coroutines, architecture, state) with auto-generated test harnesses |
| Visual cards | 19 concept / architecture / comparison / flow / debugging cards |
| System Design Lab | 6 reference designs and a workspace with a live Mermaid diagram editor |
| Analytics | Per-module mastery, readiness, streaks, retention, study time, recommendations. All of it comes from your own activity |

## Requirements

- **Node.js 20.19+ or 22.12+** (needed by Vite 8) and npm
- Optional, to **run Kotlin code**: JDK 17+ and the Kotlin command-line compiler (`kotlinc`)

## Install and run

```bash
npm install
npm run dev          # http://localhost:5173
```

Production build:

```bash
npm run build
npm run preview      # http://localhost:4173 (the Kotlin runner works here too)
```

Other scripts:

- `npm test` runs the fast unit and content-integrity tests.
- `npm run typecheck` runs the type checker.
- `npm run verify:kotlin` compiles and runs **all** Kotlin content with your local toolchain, which takes about a minute. It covers runnable lesson examples and exercise solutions, playground examples (output must match `expectedOutput`), every challenge solution inside its test harness (all tests must pass), and every challenge starter (must compile). It needs `kotlinc`, `java` and the coroutines jar. To check specific units only, set `ONLY`, for example `$env:ONLY="pg-flow,two-sum#solution"; npm run verify:kotlin` in PowerShell.

## Enabling Kotlin execution (optional)

The Playground and challenge tests send code to a small local endpoint (Vite middleware in `server/kotlinRunner.ts`). It compiles with your `kotlinc` and runs with your `java`, using timeouts and output limits, and it only accepts requests from localhost. If no compiler is found, the app says so: you can still edit, save and self-report, but **nothing is ever simulated**.

1. Install a JDK 17+ and make sure `java -version` works (or set `JAVA_HOME`).
2. Install `kotlinc` using one of these:
   - Windows: `winget install JetBrains.Kotlin.Compiler` or `scoop install kotlin`
   - macOS: `brew install kotlin`
   - Linux/macOS: `sdk install kotlin` (SDKMAN)
   - Manual: unzip a release from https://github.com/JetBrains/kotlin/releases and set `KOTLIN_HOME` (or `KOTLINC` to the full path of `kotlinc`/`kotlinc.bat`)
   - The runner also auto-detects unzipped releases in `%LOCALAPPDATA%\Programs\kotlinc` (Windows), `~/.local/kotlinc` and SDKMAN's `~/.sdkman/candidates/kotlin/current`, so no PATH change is needed there
3. For coroutine examples and challenges, drop `kotlinx-coroutines-core-jvm-<version>.jar` into `kotlin-libs/` (see `kotlin-libs/README.md`).
4. Restart `npm run dev`, then open **Settings → Kotlin runner → Re-check**.

The first compile takes 5–20 s because the JVM has to start up.

## Your data

- Changes save automatically to IndexedDB (falling back to localStorage).
- **Settings → Export JSON / Import JSON** for backups or moving between browsers.
- **Settings → Reset all progress** asks for confirmation before it deletes anything.

## Keyboard shortcuts

`Ctrl/⌘ K` or `/` opens search · `?` shows all shortcuts · `g` then `d/p/k/c/f/i/v/s/a/l` jumps to a section · in flashcards `Space` reveals and `1–4` grades · in editors `Ctrl Enter` runs · in lessons `Alt ←/→` goes to the previous/next lesson.

## Adding content

All content lives in typed data files under `src/content/` (`modules/`, `flashcards.ts`, `interview/`, `challenges/`, `visualCards.ts`, `systemDesign.ts`, `playgroundExamples.ts`). To add an item, append an object. `npm test` checks unique ids, cross-references, quiz answers and minimum coverage. If you add Kotlin code, also run `npm run verify:kotlin`.

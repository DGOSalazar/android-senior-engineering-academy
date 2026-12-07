import type { Module } from '../types'

export const performanceModule: Module = {
  id: 'performance',
  number: 8,
  title: 'Performance Engineering',
  short: 'Performance',
  description:
    'Measure first, then optimize: profilers and traces, memory and CPU analysis, jank and frame rendering, startup optimization with Baseline Profiles, Macrobenchmark, network and recomposition optimization.',
  difficulty: 'Expert',
  estimatedHours: 7,
  objectives: [
    'Use Android Studio profilers and Perfetto traces to find bottlenecks.',
    'Explain the frame pipeline and causes of jank.',
    'Generate Baseline Profiles and write Macrobenchmarks.',
    'Optimize memory, network and Compose recompositions.',
  ],
  syllabus: [
    'Android Profiler', 'CPU profiling', 'Memory profiling', 'Layout Inspector', 'Baseline Profiles', 'Macrobenchmark',
    'Jank', 'Frame rendering', 'Startup optimization', 'Memory optimization', 'Network optimization', 'Recomposition optimization',
  ],
  exercises: ['Generate a Baseline Profile for the startup + feed scroll journey and compare Macrobenchmark results.', 'Find the top 3 allocators during feed scroll with the memory profiler.'],
  lessons: [
    {
      id: 'performance-profiling-jank',
      moduleId: 'performance',
      title: 'Profiling, Frame Rendering & Jank',
      subtopics: ['Android Profiler', 'CPU profiling', 'Memory profiling', 'Layout Inspector', 'Jank', 'Frame rendering'],
      minutes: 35,
      depth: 'core',
      objectives: ['Read a system trace.', 'Explain the frame deadline and the UI/RenderThread split.', 'Pick the right profiler for a symptom.'],
      concept: `At 60 Hz each frame has **16.6 ms** (8.3 ms at 120 Hz). The **UI thread** runs input, animation, measure/layout and records drawing commands; the **RenderThread** issues GPU commands. If either misses the deadline (on \`Choreographer\`'s vsync schedule), the frame is dropped → **jank**.

Tools:
- **System trace (Perfetto / Studio CPU profiler "System Trace")**: thread states, frame timelines, \`trace("section") {}\` markers.
- **CPU profiler sampling/tracing**: method hot spots.
- **Memory profiler**: allocations and heap dumps (leaks, churn).
- **Layout Inspector**: view/compose hierarchy and recomposition counts.
- **JankStats** library: jank in production with UI state annotations.`,
      whyItMatters: `"Fix the slow scroll" without measurement is guessing. Senior engineers set up measurement and regression detection, not just one-off fixes.`,
      examples: [
        {
          title: 'Custom trace sections',
          runnable: false,
          code: `import androidx.tracing.trace

fun bindFeed(items: List<Item>) = trace("Feed.bind") {
    val uiModels = trace("Feed.map") { items.map(Item::toUi) }
    adapter.submitList(uiModels)
}`,
        },
      ],
      mistakes: ['Profiling debug builds.', 'Optimizing without a baseline measurement.', 'Allocation churn in onDraw/draw lambdas.'],
      bestPractices: ['Profile release-like builds (profileable).', 'Add trace sections around suspicious code.', 'Track jank in production with JankStats/Play vitals.'],
      seniorNotes: ['Use `<profileable android:shell="true"/>` to profile release builds with low overhead.', 'Frame timeline in Perfetto distinguishes app-caused from compositor-caused jank.'],
      interviewQA: [{ q: 'How would you investigate scroll jank?', a: 'Reproduce on a release/profileable build, capture a system trace, inspect long frames on UI/RenderThread, add trace sections, check recomposition counts/allocations, fix and verify with Macrobenchmark FrameTimingMetric.' }],
      summary: ['16 ms budget at 60 Hz split across UI and RenderThread.', 'Measure with traces before optimizing.'],
      quiz: [{ id: 'ppj-q1', prompt: 'Frame budget at 120 Hz?', options: ['16.6 ms', '8.3 ms', '33 ms', '4 ms'], correctIndex: 1, explanation: '1000 ms / 120 ≈ 8.3 ms.' }],
    },
    {
      id: 'performance-startup-baseline',
      moduleId: 'performance',
      title: 'Startup Optimization, Baseline Profiles & Macrobenchmark',
      subtopics: ['Baseline Profiles', 'Macrobenchmark', 'Startup optimization'],
      minutes: 35,
      depth: 'core',
      objectives: ['Explain how Baseline Profiles speed up execution.', 'Write a startup Macrobenchmark.', 'Apply startup optimizations.'],
      concept: `On install, ART initially **interprets/JITs** code; full AOT compilation happens later from usage profiles. **Baseline Profiles** ship a list of hot classes/methods so ART can **AOT-compile them at install** — typically ~20–30% faster startup and smoother first runs. Generate them with the Baseline Profile Gradle plugin + a Macrobenchmark-style generator that runs critical journeys.

**Macrobenchmark** measures real app behaviour from a separate test module: \`StartupTimingMetric\`, \`FrameTimingMetric\`, with \`CompilationMode\` (None, Partial with baseline profile, Full) to compare.

**Startup checklist:** lazy SDK init, avoid disk I/O on main, reduce Application.onCreate work, use App Startup, avoid heavy layout on first frame, splash screen API, \`reportFullyDrawn()\`.`,
      whyItMatters: `Startup time directly correlates with retention; Baseline Profiles are one of the highest-ROI optimizations available.`,
      examples: [
        {
          title: 'Startup Macrobenchmark + profile generator',
          runnable: false,
          code: `@RunWith(AndroidJUnit4::class)
class StartupBenchmark {
    @get:Rule val rule = MacrobenchmarkRule()

    @Test fun startupWithProfile() = rule.measureRepeated(
        packageName = "com.myapp",
        metrics = listOf(StartupTimingMetric()),
        compilationMode = CompilationMode.Partial(BaselineProfileMode.Require),
        startupMode = StartupMode.COLD,
        iterations = 10,
    ) { pressHome(); startActivityAndWait() }
}

@RunWith(AndroidJUnit4::class)
class BaselineProfileGenerator {
    @get:Rule val rule = BaselineProfileRule()
    @Test fun generate() = rule.collect("com.myapp") {
        startActivityAndWait()
        device.findObject(By.res("feed")).fling(Direction.DOWN)
    }
}`,
        },
      ],
      mistakes: ['Measuring startup once on an emulator.', 'Forgetting to regenerate profiles as code changes.'],
      bestPractices: ['Benchmark on physical, representative devices.', 'Automate profile generation in CI.', 'Compare CompilationMode.None vs Partial to quantify gains.'],
      seniorNotes: ['Startup Profiles (DEX layout optimization) complement Baseline Profiles by improving code locality.', 'Cloud profiles from Play also help, but only after enough installs — baseline profiles cover day one.'],
      interviewQA: [{ q: 'What is a Baseline Profile?', a: 'A list of classes/methods shipped with the app so ART AOT-compiles critical paths at install time, improving startup and first-run performance.' }],
      summary: ['Baseline Profiles = AOT for hot paths at install.', 'Macrobenchmark measures startup and frames.'],
      quiz: [{ id: 'psb-q1', prompt: 'Which metric measures startup in Macrobenchmark?', options: ['FrameTimingMetric', 'StartupTimingMetric', 'MemoryUsageMetric', 'PowerMetric'], correctIndex: 1, explanation: 'StartupTimingMetric captures TTID/TTFD.' }],
    },
    {
      id: 'performance-memory-network-recomposition',
      moduleId: 'performance',
      title: 'Memory, Network & Recomposition Optimization',
      subtopics: ['Memory optimization', 'Network optimization', 'Recomposition optimization'],
      minutes: 30,
      depth: 'core',
      objectives: ['Reduce memory footprint and churn.', 'Reduce network cost and latency.', 'Minimize unnecessary recompositions.'],
      concept: `**Memory:** downsample bitmaps to display size (Coil/Glide do this), use \`onTrimMemory\` to drop caches, avoid allocation churn in hot paths, use LruCache sized by available memory.

**Network:** batch requests, compress (gzip/brotli), paginate, use HTTP caching + ETags, avoid polling (use push/FCM), prefetch on Wi-Fi with WorkManager, choose efficient formats (protobuf for heavy payloads), and coalesce duplicate in-flight requests.

**Recomposition:** read state late, stable params, keys in lists, derivedStateOf for thresholds, avoid creating new lambdas/objects in parents unnecessarily (strong skipping helps), and check Layout Inspector counts.`,
      whyItMatters: `Low-end devices dominate many markets; memory and network efficiency directly impact crashes (OOM), battery and data costs.`,
      examples: [
        {
          title: 'Releasing caches on memory pressure',
          runnable: false,
          code: `class App : Application(), ComponentCallbacks2 {
    override fun onTrimMemory(level: Int) {
        super.onTrimMemory(level)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_UI_HIDDEN) imageCache.trimToSize(imageCache.size() / 2)
        if (level >= ComponentCallbacks2.TRIM_MEMORY_BACKGROUND) imageCache.evictAll()
    }
}`,
        },
      ],
      mistakes: ['Loading full-resolution images into thumbnails.', 'Polling every few seconds in the background.', 'Optimizing recomposition counts that do not affect frame time.'],
      bestPractices: ['Optimize based on measured impact (frame time, memory, data used).', 'Use image libraries with automatic downsampling.', 'Deduplicate in-flight requests.'],
      seniorNotes: ['Network Profiler / Network Inspector shows request timing; correlate with UI states.', 'Recomposition count alone is not a problem — time spent is.'],
      interviewQA: [{ q: 'How do you reduce memory usage of images?', a: 'Decode to target size (inSampleSize/library downsampling), use appropriate formats (WebP/AVIF, RGB_565 where acceptable), cache with bounded LruCache and trim on memory pressure.' }],
      summary: ['Downsample, cache wisely, trim on pressure.', 'Batch, cache, compress, avoid polling.', 'Optimize recomposition by measured frame impact.'],
      quiz: [{ id: 'pmn-q1', prompt: 'Best way to avoid frequent background polling?', options: ['Shorter intervals', 'Push messages (FCM) / server-driven updates', 'Foreground service', 'AlarmManager every minute'], correctIndex: 1, explanation: 'Push avoids waking the radio needlessly.' }],
    },
  ],
}

export const cicdModule: Module = {
  id: 'cicd',
  number: 9,
  title: 'CI/CD and Google Play',
  short: 'CI/CD',
  description:
    'From source to users: Gradle and the Kotlin DSL, build types, flavors and variants, signing, R8/ProGuard, CI pipelines on GitHub Actions and Jenkins, Fastlane, PR and code-review workflows, Play Console tracks, AAB, staged rollouts and crash monitoring.',
  difficulty: 'Intermediate',
  estimatedHours: 6,
  objectives: [
    'Configure variants, signing and shrinking safely.',
    'Design a CI pipeline with fast feedback and release automation.',
    'Manage releases with tracks, staged rollouts and monitoring.',
  ],
  syllabus: [
    'Gradle', 'Gradle Kotlin DSL', 'Build types', 'Product flavors', 'Build variants', 'Signing configurations', 'ProGuard',
    'R8', 'Jenkins', 'GitHub Actions', 'Fastlane', 'Automated testing pipelines', 'Pull requests', 'Code reviews',
    'Google Play Console', 'APK vs AAB', 'Release management', 'Crash monitoring',
  ],
  exercises: ['Write a GitHub Actions workflow running lint, unit tests and assembling a release AAB.', 'Plan a staged rollout with halt criteria.'],
  lessons: [
    {
      id: 'cicd-gradle-variants-r8',
      moduleId: 'cicd',
      title: 'Gradle KTS, Build Variants, Signing & R8',
      subtopics: ['Gradle', 'Gradle Kotlin DSL', 'Build types', 'Product flavors', 'Build variants', 'Signing configurations', 'ProGuard', 'R8'],
      minutes: 35,
      depth: 'core',
      objectives: ['Configure build types and flavors.', 'Keep signing secrets out of source control.', 'Configure R8 and keep rules.'],
      concept: `**Build variant = build type × product flavor(s)** (e.g. \`stagingDebug\`, \`prodRelease\`). Build types configure *how* (debuggable, minify), flavors configure *what* (endpoints, app ID suffix, features). **Gradle Kotlin DSL** gives type-safe, IDE-assisted build scripts.

**Signing:** release keys must never be committed; read from environment variables or CI secrets. With **Play App Signing**, you upload with an *upload key* and Google signs with the app signing key.

**R8** (replaces ProGuard) does **shrinking** (remove unused code), **optimization** (inlining, class merging), **obfuscation** (renaming) and resource shrinking. Reflection-based code (serialization, some DI) needs **keep rules**. Upload the **mapping file** to deobfuscate crash stack traces.`,
      whyItMatters: `Misconfigured R8 rules cause release-only crashes; leaked signing keys are a security incident.`,
      examples: [
        {
          title: 'Variants and signing (build.gradle.kts)',
          runnable: false,
          code: `android {
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("KEYSTORE_PATH") ?: "release.jks")
            storePassword = System.getenv("KEYSTORE_PASSWORD")
            keyAlias = System.getenv("KEY_ALIAS")
            keyPassword = System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.getByName("release")
        }
    }
    flavorDimensions += "env"
    productFlavors {
        create("staging") { dimension = "env"; applicationIdSuffix = ".staging"; buildConfigField("String", "API_URL", "\\"https://staging.api.example.com/\\"") }
        create("prod") { dimension = "env"; buildConfigField("String", "API_URL", "\\"https://api.example.com/\\"") }
    }
    buildFeatures { buildConfig = true }
}`,
        },
      ],
      mistakes: ['Committing keystores or passwords.', 'Disabling minify to "fix" a crash instead of adding a keep rule.', 'Not uploading mapping files.'],
      bestPractices: ['Run release builds (with R8) in CI and smoke-test them.', 'Prefer libraries with bundled consumer rules.', 'Use Play App Signing.'],
      seniorNotes: ['R8 full mode is default in AGP 8 — stricter assumptions about reflection.', 'Configuration cache and build cache dramatically speed CI — monitor with build scans.'],
      interviewQA: [{ q: 'What does R8 do?', a: 'Shrinks unused code/resources, optimizes bytecode and obfuscates names; requires keep rules for reflection and produces a mapping file for deobfuscation.' }],
      summary: ['Variant = build type × flavor.', 'Secrets via env/CI; Play App Signing.', 'R8 shrinks/optimizes/obfuscates; keep rules for reflection.'],
      quiz: [{ id: 'cgv-q1', prompt: 'Which file is needed to deobfuscate release crash traces?', options: ['AndroidManifest.xml', 'mapping.txt', 'proguard-rules.pro', 'R.txt'], correctIndex: 1, explanation: 'R8 writes mapping.txt; upload it to Play/Crashlytics.' }],
    },
    {
      id: 'cicd-pipelines-reviews',
      moduleId: 'cicd',
      title: 'CI Pipelines, Fastlane, PRs & Code Reviews',
      subtopics: ['Jenkins', 'GitHub Actions', 'Fastlane', 'Automated testing pipelines', 'Pull requests', 'Code reviews'],
      minutes: 30,
      depth: 'core',
      objectives: ['Design a staged pipeline.', 'Automate releases with Fastlane.', 'Run effective PR reviews.'],
      concept: `A good pipeline gives **fast feedback** first: PR → static analysis (lint, detekt/ktlint) → unit tests → assemble → (optional) instrumented/screenshot tests → artifacts. Main branch → release build → internal track upload. **GitHub Actions** (YAML workflows, hosted runners) and **Jenkins** (self-hosted, Groovy pipelines) are common. **Fastlane** scripts store releases: \`supply\` for Play uploads, screenshots, versioning.

**PRs:** small, focused, with a clear description, linked issue, screenshots for UI, and green CI. **Code reviews** focus on correctness, design, readability, tests and security — automated tools handle style.`,
      whyItMatters: `Seniors own delivery speed and quality; CI is the team's safety net.`,
      examples: [
        {
          title: 'GitHub Actions workflow',
          runnable: false,
          language: 'yaml',
          code: `name: android-ci
on:
  pull_request:
  push:
    branches: [main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with: { distribution: temurin, java-version: '17' }
      - uses: gradle/actions/setup-gradle@v4
      - run: ./gradlew lint detekt testDebugUnitTest --configuration-cache
      - run: ./gradlew bundleProdRelease
        if: github.ref == 'refs/heads/main'
        env:
          KEYSTORE_PASSWORD: \${{ secrets.KEYSTORE_PASSWORD }}`,
        },
      ],
      mistakes: ['Hour-long PR pipelines that people bypass.', 'Flaky tests left in the blocking path.', 'Huge PRs that cannot be reviewed meaningfully.'],
      bestPractices: ['Cache Gradle; parallelize jobs; run heavy suites nightly.', 'Require CI green + review before merge.', 'Automate version codes from CI build numbers.'],
      seniorNotes: ['Track DORA-style metrics (lead time, change failure rate) to justify pipeline investment.'],
      interviewQA: [{ q: 'What belongs in a PR pipeline vs nightly?', a: 'PR: fast checks (lint, unit tests, build). Nightly/main: slower instrumented, screenshot, benchmark and E2E suites.' }],
      summary: ['Fast PR feedback; heavier suites later.', 'Fastlane automates store tasks.', 'Small PRs, substantive reviews.'],
      quiz: [{ id: 'cpr-q1', prompt: 'Which Fastlane action uploads to Google Play?', options: ['gym', 'supply', 'match', 'scan'], correctIndex: 1, explanation: 'supply (upload_to_play_store) manages Play uploads and metadata.' }],
    },
    {
      id: 'cicd-play-release',
      moduleId: 'cicd',
      title: 'Google Play, AAB, Release Management & Crash Monitoring',
      subtopics: ['Google Play Console', 'APK vs AAB', 'Release management', 'Crash monitoring'],
      minutes: 30,
      depth: 'core',
      objectives: ['Explain AAB vs APK.', 'Use tracks and staged rollouts.', 'Monitor crashes and vitals.'],
      concept: `**AAB (Android App Bundle)** is a publishing format; Play generates optimized **split APKs** per device (ABI, density, language) → smaller downloads. AAB is required for new apps on Play. **APK** is the installable format (still used for sideloading/other stores).

**Tracks:** internal → closed → open → production. **Staged rollouts** release to a percentage of users; you can **halt** a rollout if crash/ANR rates regress. Monitor **Android vitals** (crash rate, ANR rate, startup, rendering) and a crash reporter (Firebase Crashlytics, Sentry) with mapping files uploaded.`,
      whyItMatters: `A bad release can reach millions of users in hours; staged rollouts and monitoring limit blast radius.`,
      examples: [
        {
          title: 'Rollout plan (example)',
          runnable: false,
          language: 'text',
          code: `Day 0: internal track (team), smoke tests on release build
Day 1: production 1% — watch crash-free users ≥ 99.5%, ANR rate < 0.3%
Day 2: 10% if metrics hold; check top new crash clusters
Day 4: 50%
Day 6: 100%
Halt criteria: new crash cluster > 0.1% users, ANR regression > 20%, key funnel drop`,
        },
      ],
      mistakes: ['100% rollouts on day one.', 'No feature flags to disable risky features remotely.', 'Ignoring vitals until users complain.'],
      bestPractices: ['Combine staged rollouts with remote config kill switches.', 'Alert on crash spikes per version.', 'Keep release notes and a rollback/hotfix playbook.'],
      seniorNotes: ['You cannot roll back a Play release to a lower versionCode; you ship a hotfix with a higher one — hence kill switches matter.'],
      interviewQA: [{ q: 'APK vs AAB?', a: 'AAB is a publishing format from which Play generates device-specific split APKs; APK is the installable package.' }],
      summary: ['AAB for Play, split APKs per device.', 'Tracks + staged rollouts + halt criteria.', 'Monitor vitals and crashes per release.'],
      quiz: [{ id: 'cpl-q1', prompt: 'How do you "roll back" a bad Play release?', options: ['Re-upload the old APK', 'Halt the rollout and ship a hotfix with a higher versionCode', 'Delete the release', 'Lower the versionCode'], correctIndex: 1, explanation: 'Version codes must increase; halt and hotfix (plus kill switches).' }],
    },
  ],
}

export const leadershipModule: Module = {
  id: 'leadership',
  number: 10,
  title: 'Senior Engineering and Leadership',
  short: 'Leadership',
  description:
    'The non-coding half of a senior role: technical decisions and architecture reviews, code review culture, mentoring and pairing, agile delivery and estimation, technical debt, conflict, cross-functional collaboration, documentation and engineering standards.',
  difficulty: 'Advanced',
  estimatedHours: 5,
  objectives: [
    'Lead technical decisions with clear trade-offs and documentation.',
    'Review code and mentor effectively.',
    'Manage technical debt and estimation pragmatically.',
    'Answer behavioural questions with structured, concrete stories (STAR).',
  ],
  syllabus: [
    'Technical decision making', 'Architecture reviews', 'Code review best practices', 'Mentoring', 'Pair programming',
    'Agile Scrum', 'Kanban', 'Story point estimation', 'Technical debt', 'Conflict resolution', 'Cross-functional collaboration',
    'Stakeholder communication', 'Technical documentation', 'Engineering standards', 'Team leadership',
  ],
  exercises: ['Write a one-page RFC for migrating a module to Compose.', 'Prepare 5 STAR stories: conflict, failure, influence without authority, mentoring, ambiguous project.'],
  lessons: [
    {
      id: 'leadership-decisions-reviews',
      moduleId: 'leadership',
      title: 'Technical Decisions, Architecture & Code Reviews',
      subtopics: ['Technical decision making', 'Architecture reviews', 'Code review best practices', 'Technical documentation', 'Engineering standards'],
      minutes: 30,
      depth: 'core',
      objectives: ['Drive decisions with RFCs/ADRs.', 'Run constructive architecture and code reviews.', 'Establish lightweight engineering standards.'],
      concept: `**Decision making:** separate one-way doors (hard to reverse: public API, data model, framework) from two-way doors (easy to reverse). Invest analysis proportionally. Use **RFCs** for proposals that need input and **ADRs** to record outcomes.

**Code reviews:** review for correctness, design, tests, readability, security, and consistency — in that rough priority. Be specific and kind, explain *why*, label severity (\`nit:\`, \`suggestion:\`, \`blocking:\`), and approve with minor comments to avoid ping-pong. Turn repeated comments into lint rules or docs.

**Standards:** codify via tooling (formatters, detekt, lint, templates, convention plugins) rather than wiki pages nobody reads.`,
      whyItMatters: `Senior interviews include behavioural rounds probing how you influence decisions and raise the bar without blocking the team.`,
      examples: [
        {
          title: 'Review comment examples',
          runnable: false,
          language: 'text',
          code: `blocking: This catches CancellationException via runCatching, so the coroutine
keeps running after the screen closes. Could we use suspendRunCatching or rethrow?

suggestion: Consider exposing StateFlow instead of MutableStateFlow so the UI can't write state.

nit: naming — "data2" → "cachedProfiles"?`,
        },
      ],
      mistakes: ['Bike-shedding style in reviews.', 'Making one-way-door decisions casually.', 'Writing documentation no one owns.'],
      bestPractices: ['Automate style; humans review design and behaviour.', 'Time-box decisions; disagree and commit.', 'Link ADRs from code.'],
      seniorNotes: ['Influence without authority: build consensus with data, prototypes and by addressing stakeholders\' concerns early.'],
      interviewQA: [{ q: 'How do you handle disagreement in a code review?', a: 'Move to a conversation, clarify goals and constraints, use data or a quick spike, find the decision owner if needed, record the outcome, and disagree-and-commit.' }],
      summary: ['Proportional rigor: one-way vs two-way doors.', 'Reviews: substance over style, explain why, label severity.'],
      quiz: [{ id: 'ldr-q1', prompt: 'Best way to enforce formatting standards?', options: ['Review comments', 'Automated formatters/linters in CI', 'A wiki page', 'Pair programming'], correctIndex: 1, explanation: 'Automate mechanical standards; save humans for design.' }],
    },
    {
      id: 'leadership-agile-debt-people',
      moduleId: 'leadership',
      title: 'Agile Delivery, Estimation, Tech Debt & Working with People',
      subtopics: ['Agile Scrum', 'Kanban', 'Story point estimation', 'Technical debt', 'Mentoring', 'Pair programming', 'Conflict resolution', 'Cross-functional collaboration', 'Stakeholder communication', 'Team leadership'],
      minutes: 35,
      depth: 'core',
      objectives: ['Compare Scrum and Kanban.', 'Estimate with uncertainty.', 'Manage tech debt visibly.', 'Mentor and resolve conflict.'],
      concept: `**Scrum**: time-boxed sprints, roles (PO, SM, team), ceremonies (planning, daily, review, retro). **Kanban**: continuous flow, WIP limits, cycle-time focus. **Story points** estimate relative complexity/uncertainty, not hours; use them for team forecasting, never for comparing people.

**Technical debt** is a conscious or accidental trade of future cost for present speed. Make it **visible** (debt register with impact), tie paydown to business outcomes (incidents, velocity, onboarding time), and allocate capacity continuously (e.g. 15–20%) or attach refactors to features touching the area.

**People:** mentoring = asking questions, pairing, giving stretch tasks with safety nets. **Conflict**: focus on interests, not positions; use data; escalate respectfully. **Stakeholders**: communicate in outcomes and risks, not implementation details.`,
      whyItMatters: `At senior level, impact is multiplied through others; behavioural interviews weigh this heavily.`,
      examples: [
        {
          title: 'STAR story skeleton',
          runnable: false,
          language: 'text',
          code: `Situation: Checkout crash rate spiked to 2% after a payments SDK update during peak season.
Task: As feature lead, restore stability without blocking the holiday release.
Action: Halted rollout at 5%, added a remote kill switch, reproduced with Crashlytics breadcrumbs,
        pinned SDK version, added a contract test, wrote a postmortem with 4 action items.
Result: Crash-free users back to 99.8% in 6 hours; release shipped on time; SDK upgrades now gated by contract tests.`,
        },
      ],
      mistakes: ['Treating story points as time commitments.', 'Hiding tech debt in "refactor" tickets with no impact statement.', 'Answering behavioural questions with "we" and no personal actions.'],
      bestPractices: ['Make work visible; limit WIP.', 'Quantify debt impact.', 'Prepare 6–8 STAR stories covering common themes.'],
      seniorNotes: ['Retros are only valuable if action items are owned and followed up.'],
      interviewQA: [{ q: 'How do you convince product to prioritize tech debt?', a: 'Translate it into business impact (incident rate, lead time, crash rate, onboarding time), propose incremental options with costs, and tie paydown to roadmap features.' }],
      summary: ['Scrum = sprints & roles; Kanban = flow & WIP limits.', 'Debt must be visible and tied to outcomes.', 'Use STAR with concrete personal actions and measurable results.'],
      quiz: [{ id: 'lad-q1', prompt: 'Story points primarily represent…', options: ['Hours', 'Relative effort/complexity/uncertainty', 'Developer seniority', 'Lines of code'], correctIndex: 1, explanation: 'They are relative sizing for forecasting.' }],
    },
  ],
}

export const wearablesAutoModule: Module = {
  id: 'wearables-auto',
  number: 11,
  title: 'Wearables and Automotive',
  short: 'Wear & Auto',
  description:
    'Android beyond the phone: Wear OS apps, the Wearable Data Layer, Tiles and Complications; Android Automotive OS vs Android Auto, the Car App Library templates, vehicle properties, connected services and driver-distraction restrictions.',
  difficulty: 'Advanced',
  estimatedHours: 4,
  objectives: [
    'Design Wear OS experiences for glanceability and battery.',
    'Sync data between phone and watch.',
    'Build car apps within template and driver-distraction constraints.',
  ],
  syllabus: [
    'Wear OS', 'Wearable Data Layer', 'Tiles', 'Complications', 'Android Automotive OS', 'Car App Library',
    'Vehicle properties', 'Connected vehicle services', 'Automotive UX restrictions',
  ],
  exercises: ['Design the data sync between a phone fitness app and its Wear OS companion.', 'Sketch a Car App Library navigation flow within template limits.'],
  lessons: [
    {
      id: 'wear-os-fundamentals',
      moduleId: 'wearables-auto',
      title: 'Wear OS, Data Layer, Tiles & Complications',
      subtopics: ['Wear OS', 'Wearable Data Layer', 'Tiles', 'Complications'],
      minutes: 30,
      depth: 'core',
      objectives: ['Explain Wear OS constraints.', 'Choose between DataClient, MessageClient and ChannelClient.', 'Know when to build a Tile or Complication.'],
      concept: `**Wear OS** apps are standalone-capable Android apps with small round screens, limited battery and interactions measured in seconds. UI uses **Compose for Wear OS** (ScalingLazyColumn, curved text, rotary input).

**Wearable Data Layer** (Google Play services) between phone and watch:
- **DataClient** — synced key-value DataItems (eventually consistent, persisted, small).
- **MessageClient** — fire-and-forget RPC-like messages (only when connected).
- **ChannelClient** — streaming large data/files.

**Tiles** are glanceable, swipeable surfaces built with ProtoLayout templates (not arbitrary Compose); **Complications** are small data snippets shown on watch faces via a ComplicationDataSourceService.`,
      whyItMatters: `Wearable roles appear in health, fitness and automotive companies; the Data Layer and battery constraints are standard questions.`,
      examples: [
        {
          title: 'Sending a DataItem',
          runnable: false,
          code: `suspend fun syncGoal(context: Context, steps: Int) {
    val request = PutDataMapRequest.create("/goal").apply {
        dataMap.putInt("steps", steps)
        dataMap.putLong("updatedAt", System.currentTimeMillis())
    }.asPutDataRequest().setUrgent()
    Wearable.getDataClient(context).putDataItem(request).await()
}`,
        },
      ],
      mistakes: ['Porting phone UIs to the watch.', 'Using MessageClient for state that must sync later.', 'Frequent wakeups that drain battery.'],
      bestPractices: ['Design for 5-second interactions.', 'Use Health Services for sensors and exercise tracking.', 'Batch data sync.'],
      seniorNotes: ['Tiles are rendered by the system — keep them fast and data-light; refresh via TileService.getUpdater requests.'],
      interviewQA: [{ q: 'DataClient vs MessageClient?', a: 'DataClient syncs persistent DataItems eventually across nodes; MessageClient sends transient messages to connected nodes only.' }],
      summary: ['Wear: glanceable, battery-first.', 'Data Layer: DataClient (state), MessageClient (commands), ChannelClient (streams).'],
      quiz: [{ id: 'wof-q1', prompt: 'Which API syncs state that should arrive even if the watch reconnects later?', options: ['MessageClient', 'DataClient', 'ChannelClient', 'Broadcast'], correctIndex: 1, explanation: 'DataItems are persisted and synced when nodes reconnect.' }],
    },
    {
      id: 'automotive-fundamentals',
      moduleId: 'wearables-auto',
      title: 'Android Automotive OS, Car App Library & Vehicle Data',
      subtopics: ['Android Automotive OS', 'Car App Library', 'Vehicle properties', 'Connected vehicle services', 'Automotive UX restrictions'],
      minutes: 30,
      depth: 'core',
      objectives: ['Distinguish Android Auto from Android Automotive OS.', 'Build with Car App Library templates.', 'Access vehicle properties with permissions.'],
      concept: `**Android Auto** projects apps from the phone onto the car display. **Android Automotive OS (AAOS)** is Android running natively on the head unit; apps are installed on the car.

The **Car App Library** provides **templates** (ListTemplate, GridTemplate, PaneTemplate, NavigationTemplate, MapWithContentTemplate) for navigation, POI, IoT and other categories — the host renders them, enforcing **driver-distraction limits** (list item caps, step limits, no arbitrary UI while driving). Media and messaging apps use MediaBrowserService/notifications instead.

**Vehicle properties** (speed, gear, fuel/EV battery level) are accessed via \`CarPropertyManager\` (AAOS) or the Car App Library \`CarHardwareManager\`, gated by car-specific permissions. **Connected vehicle services** (remote lock, climate, charging) typically go through OEM cloud APIs with strong auth.`,
      whyItMatters: `Automotive is a growing Android niche; knowing the template model and safety constraints is essential.`,
      examples: [
        {
          title: 'A Car App Library screen',
          runnable: false,
          code: `class ChargersScreen(carContext: CarContext, private val chargers: List<Charger>) : Screen(carContext) {
    override fun onGetTemplate(): Template {
        val list = ItemList.Builder().apply {
            chargers.take(6).forEach { c -> // hosts limit list length while driving
                addItem(Row.Builder().setTitle(c.name).addText("\${c.distanceKm} km · \${c.freePorts} free")
                    .setOnClickListener { screenManager.push(ChargerDetailScreen(carContext, c)) }.build())
            }
        }.build()
        return ListTemplate.Builder().setTitle("Nearby chargers").setSingleList(list).setHeaderAction(Action.APP_ICON).build()
    }
}`,
        },
      ],
      mistakes: ['Assuming custom UI is allowed in cars.', 'Ignoring parked vs driving states.', 'Not handling missing vehicle permissions/properties across OEMs.'],
      bestPractices: ['Design flows within template step limits.', 'Test on the Desktop Head Unit and AAOS emulators.', 'Treat vehicle data as sensitive (privacy).'],
      seniorNotes: ['OEM variability is the main engineering challenge — capability detection and graceful degradation are key.'],
      interviewQA: [{ q: 'Android Auto vs Android Automotive OS?', a: 'Auto projects phone apps onto the car screen; Automotive OS runs Android natively on the car with apps installed in the vehicle.' }],
      summary: ['Templates + host rendering enforce driver safety.', 'Vehicle data via permissioned APIs.'],
      quiz: [{ id: 'auf-q1', prompt: 'Why does the Car App Library use templates?', options: ['Performance only', 'To enforce driver-distraction guidelines consistently across cars', 'To support iOS', 'Because Compose is not available'], correctIndex: 1, explanation: 'Hosts render templates and enforce safety limits.' }],
    },
  ],
}

export const algorithmsModule: Module = {
  id: 'algorithms',
  number: 12,
  title: 'Algorithms and Data Structures',
  short: 'Algorithms',
  description:
    'Coding-interview fundamentals in idiomatic Kotlin: complexity analysis, arrays and hash maps, two pointers, sliding window, binary search, stacks and queues, linked lists, trees, recursion, sorting, graphs and dynamic programming basics.',
  difficulty: 'Intermediate',
  estimatedHours: 12,
  objectives: [
    'Analyse time and space complexity with Big O.',
    'Recognize core patterns (two pointers, sliding window, BFS/DFS, binary search).',
    'Implement solutions idiomatically in Kotlin.',
    'Communicate approach and trade-offs while coding.',
  ],
  syllabus: [
    'Big O notation', 'Arrays', 'HashMaps', 'Two Pointers', 'Sliding Window', 'Binary Search', 'Stacks', 'Queues',
    'Linked Lists', 'Trees', 'Recursion', 'Sorting', 'Graphs', 'Dynamic Programming fundamentals',
  ],
  exercises: ['Solve every challenge in the Challenge Center tagged with this module.', 'Explain the complexity of each solution aloud before coding.'],
  lessons: [
    {
      id: 'algo-bigo-arrays-hashmaps',
      moduleId: 'algorithms',
      title: 'Big O, Arrays & HashMaps',
      subtopics: ['Big O notation', 'Arrays', 'HashMaps'],
      minutes: 35,
      depth: 'core',
      objectives: ['Compute time/space complexity.', 'Know Kotlin collection operation costs.', 'Use hash maps to trade space for time.'],
      concept: `**Big O** describes how cost grows with input size \`n\`, dropping constants and lower-order terms: O(1) < O(log n) < O(n) < O(n log n) < O(n²) < O(2ⁿ).

Kotlin costs to know: \`ArrayList.get\` O(1), \`add\` amortized O(1), \`add(0, x)\`/\`removeAt(0)\` O(n), \`contains\` O(n); \`HashMap/HashSet\` get/put/contains average O(1); \`sorted()\` O(n log n); chained \`map/filter\` each O(n) with a new list.

**Hash maps** convert "search for a complement" problems from O(n²) to O(n): store what you've seen and look up what you need.`,
      whyItMatters: `Every coding interview asks for complexity; recognizing hash-map opportunities solves a large share of easy/medium problems.`,
      examples: [
        {
          title: 'Two Sum — O(n²) to O(n)',
          runnable: true,
          code: `fun twoSumBrute(nums: IntArray, target: Int): IntArray {
    for (i in nums.indices) for (j in i + 1 until nums.size) if (nums[i] + nums[j] == target) return intArrayOf(i, j)
    return intArrayOf()
}

fun twoSum(nums: IntArray, target: Int): IntArray {
    val seen = HashMap<Int, Int>() // value -> index
    nums.forEachIndexed { i, n ->
        seen[target - n]?.let { return intArrayOf(it, i) }
        seen[n] = i
    }
    return intArrayOf()
}

fun main() {
    println(twoSumBrute(intArrayOf(2, 7, 11, 15), 9).toList())
    println(twoSum(intArrayOf(3, 2, 4), 6).toList())
}`,
        },
      ],
      mistakes: ['Ignoring the cost of `list.contains` inside loops (hidden O(n²)).', 'Forgetting space complexity of auxiliary structures.', 'Using `removeAt(0)` on ArrayList as a queue.'],
      bestPractices: ['State brute force first, then optimize.', 'Name the pattern you are applying.', 'Use ArrayDeque for queues/stacks.'],
      seniorNotes: ['Average O(1) hash operations assume good hashCode; worst case degrades (Java 8+ HashMap trees buckets → O(log n)).'],
      interviewQA: [{ q: 'Complexity of sorting then binary searching vs using a HashSet for membership?', a: 'Sort O(n log n) + each lookup O(log n), O(1) extra space if in place; HashSet O(n) build + O(1) average lookups, O(n) space.' }],
      summary: ['Big O = growth rate.', 'Hash maps trade space for time.'],
      quiz: [{ id: 'aba-q1', prompt: 'Complexity of `list.contains(x)` on an ArrayList?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], correctIndex: 2, explanation: 'Linear scan.' }],
    },
    {
      id: 'algo-two-pointers-window-binary',
      moduleId: 'algorithms',
      title: 'Two Pointers, Sliding Window & Binary Search',
      subtopics: ['Two Pointers', 'Sliding Window', 'Binary Search'],
      minutes: 40,
      depth: 'core',
      objectives: ['Apply two pointers on sorted arrays/strings.', 'Use fixed and variable sliding windows.', 'Write bug-free binary search with invariants.'],
      concept: `**Two pointers:** move indices from both ends (palindromes, pair sums in sorted arrays) or fast/slow (cycle detection, removing duplicates in place).

**Sliding window:** maintain a window \`[left, right]\` over a sequence; expand right, shrink left while the window violates a condition. Converts O(n²) substring/subarray scans to O(n).

**Binary search:** on sorted data or a **monotonic predicate**, halve the search space: O(log n). Write it with explicit invariants: \`lo\` always valid / \`hi\` always invalid, loop \`while (lo < hi)\`, \`mid = lo + (hi - lo) / 2\` (avoids overflow).`,
      whyItMatters: `These three patterns cover a large fraction of array/string interview questions.`,
      examples: [
        {
          title: 'Longest substring without repeating characters (window)',
          runnable: true,
          code: `fun lengthOfLongestSubstring(s: String): Int {
    val lastIndex = HashMap<Char, Int>()
    var left = 0
    var best = 0
    for ((right, c) in s.withIndex()) {
        lastIndex[c]?.let { if (it >= left) left = it + 1 }
        lastIndex[c] = right
        best = maxOf(best, right - left + 1)
    }
    return best
}

fun lowerBound(sorted: IntArray, target: Int): Int { // first index with value >= target
    var lo = 0; var hi = sorted.size
    while (lo < hi) {
        val mid = lo + (hi - lo) / 2
        if (sorted[mid] < target) lo = mid + 1 else hi = mid
    }
    return lo
}

fun main() {
    println(lengthOfLongestSubstring("abcabcbb")) // 3
    println(lowerBound(intArrayOf(1, 3, 3, 5, 8), 4)) // 3
}`,
        },
      ],
      mistakes: ['Off-by-one errors in binary search (infinite loops with `lo = mid`).', 'Shrinking the window incorrectly (forgetting to update counts).', 'Using two pointers on unsorted data where order matters.'],
      bestPractices: ['Write the invariant as a comment.', 'Test with empty, single-element and all-equal inputs.'],
      seniorNotes: ['Binary search on the answer (e.g. minimum capacity) is a powerful generalization.'],
      interviewQA: [{ q: 'When does sliding window apply?', a: 'Contiguous subarray/substring problems where a window condition can be maintained incrementally as edges move.' }],
      summary: ['Two pointers: ends or fast/slow.', 'Sliding window: expand/shrink for O(n).', 'Binary search: invariants + monotonic predicate.'],
      quiz: [{ id: 'atp-q1', prompt: 'Why use `lo + (hi - lo) / 2`?', options: ['Faster', 'Avoids integer overflow', 'Rounds up', 'Required by Kotlin'], correctIndex: 1, explanation: '(lo + hi) can overflow for large ints.' }],
    },
    {
      id: 'algo-stacks-queues-lists',
      moduleId: 'algorithms',
      title: 'Stacks, Queues & Linked Lists',
      subtopics: ['Stacks', 'Queues', 'Linked Lists'],
      minutes: 30,
      depth: 'core',
      objectives: ['Use stacks for matching and monotonic problems.', 'Use queues for BFS and scheduling.', 'Manipulate linked lists with dummy nodes and fast/slow pointers.'],
      concept: `**Stack (LIFO):** bracket matching, undo, DFS, **monotonic stacks** (next greater element). In Kotlin use \`ArrayDeque\` (\`addLast/removeLast\`).

**Queue (FIFO):** BFS, task scheduling, sliding window maximum (deque). \`ArrayDeque\` (\`addLast/removeFirst\`) is O(1) amortized.

**Linked lists:** O(1) insert/remove at known nodes, O(n) access. Techniques: **dummy head** to simplify edge cases, **fast/slow pointers** (middle, cycle detection), in-place reversal with three pointers.`,
      whyItMatters: `Stack/queue problems test data-structure choice; linked lists test pointer discipline.`,
      examples: [
        {
          title: 'Reverse a linked list and detect a cycle',
          runnable: true,
          code: `class ListNode(var value: Int, var next: ListNode? = null)

fun reverse(head: ListNode?): ListNode? {
    var prev: ListNode? = null
    var cur = head
    while (cur != null) { val next = cur.next; cur.next = prev; prev = cur; cur = next }
    return prev
}

fun hasCycle(head: ListNode?): Boolean {
    var slow = head; var fast = head
    while (fast?.next != null) {
        slow = slow?.next; fast = fast.next?.next
        if (slow === fast) return true
    }
    return false
}

fun toList(h: ListNode?) = generateSequence(h) { it.next }.map { it.value }.toList()

fun main() {
    val list = ListNode(1, ListNode(2, ListNode(3)))
    println(toList(reverse(list))) // [3, 2, 1]
    val a = ListNode(1); val b = ListNode(2, a); a.next = b
    println(hasCycle(a)) // true
}`,
        },
      ],
      mistakes: ['Using java.util.Stack (synchronized, legacy).', 'Losing the rest of the list during reversal.', 'Comparing nodes with == instead of === when equals is overridden.'],
      bestPractices: ['ArrayDeque for both stacks and queues.', 'Draw pointers on paper before coding.'],
      seniorNotes: ['Android\'s MessageQueue is a linked list of Messages ordered by time — a nice real-world tie-in.'],
      interviewQA: [{ q: 'How do you detect a cycle in O(1) space?', a: 'Floyd\'s tortoise and hare: fast moves 2, slow moves 1; they meet iff there is a cycle.' }],
      summary: ['Stack = LIFO, Queue = FIFO, use ArrayDeque.', 'Linked lists: dummy head, fast/slow, careful reversal.'],
      quiz: [{ id: 'asq-q1', prompt: 'Which Kotlin type is the idiomatic stack/queue?', options: ['java.util.Stack', 'LinkedList', 'ArrayDeque', 'Array'], correctIndex: 2, explanation: 'kotlin.collections.ArrayDeque has O(1) amortized ops at both ends.' }],
    },
    {
      id: 'algo-trees-recursion-graphs-dp',
      moduleId: 'algorithms',
      title: 'Trees, Recursion, Sorting, Graphs & DP Fundamentals',
      subtopics: ['Trees', 'Recursion', 'Sorting', 'Graphs', 'Dynamic Programming fundamentals'],
      minutes: 45,
      depth: 'core',
      objectives: ['Traverse trees recursively and iteratively.', 'Write recursion with base cases and memoization.', 'Use BFS/DFS on graphs.', 'Recognize overlapping subproblems for DP.'],
      concept: `**Trees:** DFS (pre/in/post-order) via recursion; BFS level-order via a queue. In a **BST**, in-order traversal yields sorted values.

**Recursion:** base case + progress toward it + trust the recursive call. Stack depth is O(height) — beware deep recursion (use iteration or \`tailrec\` when tail-recursive).

**Sorting:** Kotlin's \`sort()\` on objects uses TimSort (stable, O(n log n)); primitives use dual-pivot quicksort. Know merge sort (stable, O(n) extra) vs quicksort (in place, O(n²) worst).

**Graphs:** adjacency lists; BFS for shortest path in unweighted graphs; DFS for connectivity/cycles; topological sort for dependencies (e.g. Gradle module order!).

**Dynamic programming:** optimal substructure + overlapping subproblems → memoize (top-down) or tabulate (bottom-up).`,
      whyItMatters: `Tree and graph questions are standard at senior level; DP fundamentals appear frequently.`,
      examples: [
        {
          title: 'Tree depth, BFS levels and memoized DP',
          runnable: true,
          code: `class TreeNode(val v: Int, val left: TreeNode? = null, val right: TreeNode? = null)

fun maxDepth(root: TreeNode?): Int = if (root == null) 0 else 1 + maxOf(maxDepth(root.left), maxDepth(root.right))

fun levels(root: TreeNode?): List<List<Int>> {
    if (root == null) return emptyList()
    val result = mutableListOf<List<Int>>()
    val queue = ArrayDeque(listOf(root))
    while (queue.isNotEmpty()) {
        result += List(queue.size) { queue.removeFirst().also { n -> n.left?.let(queue::addLast); n.right?.let(queue::addLast) }.v }
    }
    return result
}

fun climbStairs(n: Int, memo: HashMap<Int, Long> = HashMap()): Long =
    if (n <= 1) 1 else memo.getOrPut(n) { climbStairs(n - 1, memo) + climbStairs(n - 2, memo) }

fun main() {
    val tree = TreeNode(3, TreeNode(9), TreeNode(20, TreeNode(15), TreeNode(7)))
    println(maxDepth(tree))   // 3
    println(levels(tree))     // [[3], [9, 20], [15, 7]]
    println(climbStairs(50))  // 20365011074
}`,
        },
      ],
      diagram: {
        title: 'Topological order of Gradle modules',
        mermaid: `flowchart LR
  model[:core:model] --> network[:core:network]
  model --> database[:core:database]
  network --> data[:core:data]
  database --> data
  data --> feature[:feature:feed]
  feature --> app[:app]`,
      },
      mistakes: ['Missing base cases.', 'Recomputing subproblems (exponential time).', 'Using recursion for very deep structures without considering stack limits.'],
      bestPractices: ['Define state and transition before coding DP.', 'Use BFS for unweighted shortest paths.', 'Track visited sets in graphs.'],
      seniorNotes: ['Memoization keys must capture all state; a missing parameter in the key is a subtle bug.'],
      interviewQA: [{ q: 'BFS vs DFS?', a: 'BFS explores level by level (shortest path in unweighted graphs, uses a queue); DFS goes deep first (connectivity, cycle detection, topological sort, uses recursion/stack).' }],
      summary: ['Trees: DFS recursion / BFS queue.', 'Graphs: adjacency lists, BFS/DFS, topo sort.', 'DP: overlapping subproblems → memoize/tabulate.'],
      quiz: [{ id: 'atr2-q1', prompt: 'In-order traversal of a BST yields…', options: ['Random order', 'Sorted order', 'Level order', 'Reverse insertion order'], correctIndex: 1, explanation: 'Left, node, right visits values in ascending order.' }],
    },
  ],
}

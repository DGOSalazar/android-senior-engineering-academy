import type { InterviewQuestion } from '../types'

export const otherQuestions: InterviewQuestion[] = [
  // ── DI ──
  {
    id: 'iq-d-01', moduleId: 'di', type: 'multiple-choice', level: 'Mid-level', concept: 'Hilt bindings',
    question: 'You have `interface Analytics` and `class FirebaseAnalytics @Inject constructor(...) : Analytics`. How do you bind it most efficiently?',
    options: ['@Provides fun a(): Analytics = FirebaseAnalytics()', '@Binds abstract fun bind(impl: FirebaseAnalytics): Analytics', 'Field injection', '@EntryPoint'], correctIndex: 1,
    expectedAnswer: '@Binds in an abstract module.', explanation: '@Binds avoids generating a provider method body and reuses the @Inject constructor.',
    whyCorrect: 'Implementation already has an @Inject constructor.', commonMistakes: ['Manually constructing in @Provides (loses its dependencies).'],
    followUps: ['How do you swap it in tests?'], relatedTopics: ['Hilt'], lessonId: 'di-dagger-hilt',
  },
  {
    id: 'iq-d-02', moduleId: 'di', type: 'debugging', level: 'Senior', concept: 'Scopes & leaks',
    question: 'LeakCanary reports a leaked Activity retained by `ImageCache`. What happened?',
    code: `@Singleton
class ImageCache @Inject constructor(@ActivityContext private val context: Context)`,
    expectedAnswer: 'A @Singleton holds an Activity context (this would actually fail Hilt validation for @ActivityContext in SingletonComponent; in manual DI/Dagger setups it compiles and leaks). Use @ApplicationContext for singleton-scoped objects or scope the cache to the Activity.',
    explanation: 'Longer-lived objects must not hold shorter-lived ones.', whyCorrect: 'Scope mismatch causes leak.',
    commonMistakes: ['Calling context.applicationContext inside only sometimes.'], followUps: ['How does Hilt prevent some of these mistakes at compile time?'],
    relatedTopics: ['Scopes', 'Memory leaks'], lessonId: 'di-dagger-hilt',
  },
  {
    id: 'iq-d-03', moduleId: 'di', type: 'trade-off', level: 'Senior', concept: 'Framework choice',
    question: 'Starting a new KMP-based app shared with iOS: Hilt, Koin or manual DI?',
    expectedAnswer: 'Hilt is Android-only; for shared KMP modules choose Koin (runtime, multiplatform), kotlin-inject (compile-time KMP) or manual DI. Android app layer can still use Hilt if desired, but mixing adds complexity. Consider team familiarity, build times, compile-time safety needs; add graph verification tests if runtime DI.',
    explanation: 'Platform constraints dominate the decision.', whyCorrect: 'Considers KMP support and safety trade-offs.',
    commonMistakes: ['Choosing Hilt for shared KMP code.'], followUps: ['How would you verify a Koin graph in CI?'],
    relatedTopics: ['Koin', 'KMP'], lessonId: 'di-koin-modular',
  },
  {
    id: 'iq-d-04', moduleId: 'di', type: 'open-ended', level: 'Mid-level', concept: 'DI benefits',
    question: 'Why use dependency injection at all in an Android app?',
    expectedAnswer: 'Decouples construction from use; enables substituting fakes in tests; centralizes lifecycles/scoping (singletons, per-screen); makes dependencies explicit; supports multiple implementations per build variant; reduces boilerplate with frameworks.',
    explanation: 'DI enables testability and modularity.', whyCorrect: 'Comprehensive benefits.',
    commonMistakes: ['Equating DI with Dagger.'], followUps: ['What is the composition root?'], relatedTopics: ['DI'], lessonId: 'di-concepts-manual',
  },
  // ── Testing ──
  {
    id: 'iq-t-01', moduleId: 'testing', type: 'open-ended', level: 'Senior', concept: 'Test strategy',
    question: 'Describe the testing strategy you would set for a new feature team.',
    expectedAnswer: 'Pyramid: JVM unit tests for ViewModels/use cases/mappers with fakes (majority), integration tests for repositories with in-memory Room/MockWebServer, screenshot tests for UI components, a few instrumented E2E tests for critical journeys; CI gating on fast suites, nightly for slow; flaky-test quarantine; shared :core:testing fakes; coverage as gap indicator; accessibility checks.',
    explanation: 'Balance confidence, speed and maintenance.', whyCorrect: 'Concrete per layer.',
    commonMistakes: ['Relying mostly on Espresso tests.'], followUps: ['How do you deal with flaky tests?'],
    relatedTopics: ['Testing'], lessonId: 'testing-strategy-doubles',
  },
  {
    id: 'iq-t-02', moduleId: 'testing', type: 'multiple-choice', level: 'Mid-level', concept: 'Test doubles',
    question: 'You want to assert that an analytics event was sent exactly once. Which double?',
    options: ['Fake', 'Stub', 'Mock (verify)', 'Dummy'], correctIndex: 2,
    expectedAnswer: 'A mock with interaction verification (or a fake that records events).', explanation: 'The interaction itself is the behaviour.',
    whyCorrect: 'Verification of calls is the purpose of mocks.', commonMistakes: ['Using a stub, which cannot verify.'],
    followUps: ['How would a recording fake compare?'], relatedTopics: ['Mocks'], lessonId: 'testing-strategy-doubles',
  },
  {
    id: 'iq-t-03', moduleId: 'testing', type: 'debugging', level: 'Senior', concept: 'Flaky coroutine test',
    question: 'This test passes locally and fails randomly on CI. Why?',
    code: `@Test fun loadsData() = runBlocking {
    val vm = MyViewModel(FakeRepo()) // uses viewModelScope + Dispatchers.IO internally
    vm.load()
    Thread.sleep(500)
    assertEquals(Success, vm.state.value)
}`,
    expectedAnswer: 'Real dispatchers and real time: the load may take longer than 500 ms on slow CI. Also Dispatchers.Main is not set. Fix: inject dispatchers, set Main to a TestDispatcher, use runTest and advanceUntilIdle, remove sleeps.',
    explanation: 'Determinism requires controlled time and scheduling.', whyCorrect: 'Root cause is timing dependence.',
    commonMistakes: ['Increasing the sleep.'], followUps: ['Write the fixed version.'], relatedTopics: ['Coroutine testing'], lessonId: 'testing-viewmodel-flow',
  },
  {
    id: 'iq-t-04', moduleId: 'testing', type: 'multiple-choice', level: 'Junior', concept: 'Coverage',
    question: 'What does 90% line coverage guarantee?',
    options: ['90% of bugs are caught', '90% of lines were executed by tests', 'Tests have good assertions', 'The code is correct'], correctIndex: 1,
    expectedAnswer: 'Only that 90% of lines executed during tests.', explanation: 'Coverage measures execution, not verification.',
    whyCorrect: 'Definition of line coverage.', commonMistakes: ['Equating coverage with quality.'], followUps: ['What is mutation testing?'],
    relatedTopics: ['Coverage'], lessonId: 'testing-ui-coverage-a11y',
  },
  // ── Android system ──
  {
    id: 'iq-s-01', moduleId: 'android-system', type: 'open-ended', level: 'Senior', concept: 'Process death',
    question: 'What is process death and how do you design for it?',
    expectedAnswer: 'The OS kills a background app process to reclaim memory; on return it recreates the task with saved instance state but no in-memory objects (ViewModels, singletons). Design: SavedStateHandle/rememberSaveable for UI inputs, persistent storage for data, reload from repositories, avoid static state, test with adb am kill / Don\'t keep activities.',
    explanation: 'Often confused with configuration changes.', whyCorrect: 'Definition and mitigation.',
    commonMistakes: ['Saying ViewModels survive it.'], followUps: ['What about navigation back stack?'], relatedTopics: ['Lifecycle'], lessonId: 'system-lifecycle-process-death',
  },
  {
    id: 'iq-s-02', moduleId: 'android-system', type: 'debugging', level: 'Senior', concept: 'ANR',
    question: 'Play vitals show ANRs in `Application.onCreate`. What do you investigate?',
    expectedAnswer: 'ANR traces for main-thread stack: synchronous SDK init, disk I/O (SharedPreferences load, DB open), network, lock contention, ContentProviders initialization. Fix by deferring/lazy initialization, moving I/O off main, App Startup with lazy initializers, removing unused SDKs, StrictMode in debug, measure with Macrobenchmark startup.',
    explanation: 'Startup work blocks the main thread before the first frame.', whyCorrect: 'Systematic investigation.',
    commonMistakes: ['Moving everything to a background thread without considering ordering/dependencies.'], followUps: ['How do ContentProviders affect startup?'],
    relatedTopics: ['ANR', 'Startup'], lessonId: 'system-memory-anr-startup',
  },
  {
    id: 'iq-s-03', moduleId: 'android-system', type: 'multiple-choice', level: 'Mid-level', concept: 'Background work',
    question: 'Uploading user photos reliably, even if the app is closed, on unmetered network:',
    options: ['viewModelScope.launch', 'WorkManager with network constraint', 'Thread in Application', 'AlarmManager every minute'], correctIndex: 1,
    expectedAnswer: 'WorkManager with constraints.', explanation: 'Guaranteed, persisted, constraint-aware execution.',
    whyCorrect: 'Matches requirements exactly.', commonMistakes: ['Using a foreground service for deferrable work.'], followUps: ['How do you show progress?'],
    relatedTopics: ['WorkManager'], lessonId: 'system-background-work',
  },
  {
    id: 'iq-s-04', moduleId: 'android-system', type: 'system-design', level: 'Senior', concept: 'Networking stack',
    question: 'Design an authenticated networking layer with token refresh.',
    expectedAnswer: 'Single OkHttpClient: auth interceptor adds access token; Authenticator handles 401 by synchronously refreshing (mutex/synchronized), compares failed request token with current to avoid duplicate refreshes, retries once, logs out on refresh failure. Tokens in encrypted storage. Timeouts, retry policy for idempotent requests, certificate pinning with backup pins (if required), logging redacted in release. Retrofit suspend APIs mapped to domain errors in repositories.',
    explanation: 'Correctness under concurrency is key.', whyCorrect: 'Handles races and security.',
    commonMistakes: ['Refreshing token in each failing call concurrently.'], followUps: ['How do you test it? (MockWebServer)'],
    relatedTopics: ['OkHttp', 'Retrofit', 'Security'], lessonId: 'system-data-stack',
  },
  // ── Performance ──
  {
    id: 'iq-p-01', moduleId: 'performance', type: 'open-ended', level: 'Senior', concept: 'Startup',
    question: 'How would you reduce cold start time by 30%?',
    expectedAnswer: 'Measure (Macrobenchmark StartupTimingMetric, Perfetto) → identify critical path. Baseline Profiles (often biggest win), defer SDK init, lazy DI graph, remove ContentProvider auto-init, avoid I/O on main, simplify first screen (no heavy layouts/images), splash screen API, R8 full mode, reportFullyDrawn for TTFD; verify on low-end devices, guard in CI.',
    explanation: 'Measure-optimize-verify cycle.', whyCorrect: 'Prioritized, concrete actions.',
    commonMistakes: ['Optimizing without measuring.'], followUps: ['TTID vs TTFD?'], relatedTopics: ['Startup', 'Baseline Profiles'], lessonId: 'performance-startup-baseline',
  },
  {
    id: 'iq-p-02', moduleId: 'performance', type: 'multiple-choice', level: 'Mid-level', concept: 'Profiling',
    question: 'You suspect GC pauses during scrolling. Which tool first?',
    options: ['Layout Inspector', 'Memory profiler allocation tracking / system trace', 'Lint', 'Network inspector'], correctIndex: 1,
    expectedAnswer: 'Memory profiler allocation tracking plus a system trace showing GC events.', explanation: 'Allocation churn causes GC.',
    whyCorrect: 'Directly measures allocations.', commonMistakes: ['Guessing based on code reading.'], followUps: ['How to reduce allocations in onDraw?'],
    relatedTopics: ['Memory'], lessonId: 'performance-profiling-jank',
  },
  {
    id: 'iq-p-03', moduleId: 'performance', type: 'trade-off', level: 'Senior', concept: 'Caching',
    question: 'In-memory cache vs disk cache vs no cache for a product catalog?',
    expectedAnswer: 'Disk (Room) as SSOT for offline and fast startup; small in-memory LRU for hot items/images; HTTP cache/ETags for unchanged responses; TTL/invalidation by server version. Trade memory/disk use and staleness vs latency/data cost. Catalog prices may require freshness checks at checkout.',
    explanation: 'Cache layers serve different needs.', whyCorrect: 'Layered and business-aware.',
    commonMistakes: ['Unbounded in-memory caches.'], followUps: ['How do you invalidate?'], relatedTopics: ['Caching'], lessonId: 'performance-memory-network-recomposition',
  },
  // ── CI/CD ──
  {
    id: 'iq-ci-01', moduleId: 'cicd', type: 'debugging', level: 'Mid-level', concept: 'R8',
    question: 'The release build crashes with "Unable to create converter" for a JSON class, debug works. Cause?',
    expectedAnswer: 'R8 obfuscated/removed fields or classes used via reflection by the JSON library (e.g. Gson). Add keep rules or use codegen-based serialization (kotlinx.serialization/Moshi codegen) whose rules are bundled; test release builds in CI.',
    explanation: 'Reflection is invisible to R8\'s reachability analysis.', whyCorrect: 'Classic release-only crash.',
    commonMistakes: ['Disabling minification.'], followUps: ['How to read obfuscated stack traces?'], relatedTopics: ['R8'], lessonId: 'cicd-gradle-variants-r8',
  },
  {
    id: 'iq-ci-02', moduleId: 'cicd', type: 'system-design', level: 'Senior', concept: 'Pipeline',
    question: 'Design CI/CD for an Android app with 15 engineers releasing weekly.',
    expectedAnswer: 'PR: lint/detekt, unit tests, assemble, affected-module selection, build cache — target <15 min. Main: full tests, screenshot tests, release AAB build with R8, upload mapping, publish to internal track via Fastlane/Gradle Play Publisher. Nightly: instrumented tests on device farm, benchmarks. Release train: branch cut, QA on internal, staged rollout with vitals gates, feature flags, automated versioning and changelog.',
    explanation: 'Fast feedback + safe release.', whyCorrect: 'Covers PR, main, nightly and release.',
    commonMistakes: ['Running everything on every PR.'], followUps: ['How do you handle signing secrets?'], relatedTopics: ['CI', 'Release'], lessonId: 'cicd-pipelines-reviews',
  },
  {
    id: 'iq-ci-03', moduleId: 'cicd', type: 'multiple-choice', level: 'Junior', concept: 'AAB',
    question: 'What is the main advantage of publishing an AAB instead of a universal APK?',
    options: ['Faster builds', 'Smaller, device-optimized downloads via split APKs', 'No signing needed', 'Works on all stores'], correctIndex: 1,
    expectedAnswer: 'Device-specific split APKs → smaller downloads.', explanation: 'Play generates APKs per ABI/density/language.',
    whyCorrect: 'Core benefit of bundles.', commonMistakes: ['Thinking AAB is installable directly.'], followUps: ['What is Play App Signing?'], relatedTopics: ['AAB'], lessonId: 'cicd-play-release',
  },
  // ── Leadership ──
  {
    id: 'iq-l-01', moduleId: 'leadership', type: 'open-ended', level: 'Senior', concept: 'Conflict',
    question: 'Tell me about a time you disagreed with a technical decision. (How would you structure the answer?)',
    expectedAnswer: 'STAR: context and stakes; your position and the other party\'s interests; actions (gathered data, built a spike, proposed criteria, involved decision owner); outcome (decision, metrics), and what you learned — including disagree-and-commit if overruled.',
    explanation: 'Behavioural answers need personal actions and measurable results.', whyCorrect: 'Structured with reflection.',
    commonMistakes: ['Blaming others; vague "we".'], followUps: ['What would you do differently?'], relatedTopics: ['Behavioral'], lessonId: 'leadership-agile-debt-people',
  },
  {
    id: 'iq-l-02', moduleId: 'leadership', type: 'trade-off', level: 'Senior', concept: 'Tech debt',
    question: 'Product wants a feature in 3 weeks; the area is fragile legacy code. What do you do?',
    expectedAnswer: 'Assess risk; propose options with costs: (a) ship on legacy with tests around touched code + feature flag, (b) targeted refactor of the touched seam (+x days), (c) full rewrite (not now). Make debt visible with impact; agree on follow-up capacity; communicate risks to stakeholders.',
    explanation: 'Balance delivery and sustainability transparently.', whyCorrect: 'Options + communication.',
    commonMistakes: ['Refusing or silently cutting corners.'], followUps: ['How do you track the follow-up?'], relatedTopics: ['Tech debt'], lessonId: 'leadership-agile-debt-people',
  },
  {
    id: 'iq-l-03', moduleId: 'leadership', type: 'open-ended', level: 'Senior', concept: 'Mentoring',
    question: 'How do you mentor a mid-level engineer toward senior?',
    expectedAnswer: 'Agree on growth goals; give ownership of a scoped project with design review; pair on hard problems; coach through questions rather than answers; review their reviews; encourage writing (RFCs) and presenting; give timely specific feedback; create visibility for their work.',
    explanation: 'Mentoring is structured growth with safety.', whyCorrect: 'Concrete practices.',
    commonMistakes: ['Only giving tasks without context.'], followUps: ['How do you measure progress?'], relatedTopics: ['Mentoring'], lessonId: 'leadership-agile-debt-people',
  },
  // ── Wear & Auto ──
  {
    id: 'iq-w-01', moduleId: 'wearables-auto', type: 'system-design', level: 'Senior', concept: 'Wear sync',
    question: 'Design phone ↔ watch sync for a workout app.',
    expectedAnswer: 'Watch records workouts with Health Services (standalone-capable), stores locally; syncs summaries to phone via DataClient (persisted DataItems keyed by workout id) and large data (GPS tracks) via ChannelClient; MessageClient for live commands (start/stop) when connected; phone uploads to backend; idempotent IDs; battery-conscious batching.',
    explanation: 'Use the right Data Layer API for each data type.', whyCorrect: 'Correct API mapping and offline handling.',
    commonMistakes: ['Using MessageClient for persistent data.'], followUps: ['What if the phone is absent?'], relatedTopics: ['Wear OS', 'Data Layer'], lessonId: 'wear-os-fundamentals',
  },
  {
    id: 'iq-w-02', moduleId: 'wearables-auto', type: 'multiple-choice', level: 'Mid-level', concept: 'Automotive',
    question: 'Why can\'t a Car App Library app render a custom Compose screen while driving?',
    options: ['Compose is unsupported on Android', 'The host renders templates to enforce driver-distraction rules', 'Cars lack GPUs', 'Licensing'], correctIndex: 1,
    expectedAnswer: 'Templates rendered by the host enforce safety constraints.', explanation: 'Consistency and safety across vehicles.',
    whyCorrect: 'Design of the Car App Library.', commonMistakes: ['Thinking it is a technical limitation.'], followUps: ['Which templates exist for navigation apps?'], relatedTopics: ['Car App Library'], lessonId: 'automotive-fundamentals',
  },
  {
    id: 'iq-w-03', moduleId: 'wearables-auto', type: 'architecture', level: 'Senior', concept: 'Connected vehicle',
    question: 'Architect a "remote climate start" feature in a connected-car app.',
    expectedAnswer: 'App → authenticated backend → OEM telematics API → vehicle. Commands are async: create command with idempotency key, poll/push (FCM) status updates, timeout and user feedback; strong auth (step-up for sensitive actions), authorization per vehicle, audit logging, rate limiting; handle vehicle offline/asleep; cache last known vehicle state with timestamp; never trust client-side state for safety-critical operations.',
    explanation: 'Remote commands are distributed, unreliable and security-sensitive.', whyCorrect: 'Covers async status, security and failure.',
    commonMistakes: ['Assuming synchronous success.'], followUps: ['How do you show progress in the app?'], relatedTopics: ['Connected services', 'Security'], lessonId: 'automotive-fundamentals',
  },
  // ── Algorithms ──
  {
    id: 'iq-al-01', moduleId: 'algorithms', type: 'multiple-choice', level: 'Junior', concept: 'Complexity',
    question: 'Time complexity of checking for duplicates using a HashSet while iterating once?',
    options: ['O(n²)', 'O(n log n)', 'O(n) average', 'O(1)'], correctIndex: 2,
    expectedAnswer: 'O(n) average time, O(n) space.', explanation: 'Each add/contains is O(1) average.',
    whyCorrect: 'Single pass with constant-time operations.', commonMistakes: ['Forgetting O(n) space.'], followUps: ['Alternative with O(1) extra space?'], relatedTopics: ['HashMaps'], lessonId: 'algo-bigo-arrays-hashmaps',
  },
  {
    id: 'iq-al-02', moduleId: 'algorithms', type: 'code-analysis', level: 'Mid-level', concept: 'Binary search',
    question: 'This binary search can loop forever. Why?',
    code: `fun search(a: IntArray, t: Int): Int {
    var lo = 0; var hi = a.size - 1
    while (lo < hi) {
        val mid = (lo + hi) / 2
        if (a[mid] < t) lo = mid else hi = mid - 1
    }
    return lo
}`,
    expectedAnswer: 'When hi = lo + 1 and a[mid] < t, mid = lo and `lo = mid` makes no progress → infinite loop. Use lo = mid + 1 (or round mid up when assigning lo = mid). Also prefer lo + (hi - lo) / 2.',
    explanation: 'Every branch must shrink the interval.', whyCorrect: 'Identifies non-progress branch.',
    commonMistakes: ['Only pointing out overflow.'], followUps: ['Write lowerBound correctly.'], relatedTopics: ['Binary search'], lessonId: 'algo-two-pointers-window-binary',
  },
  {
    id: 'iq-al-03', moduleId: 'algorithms', type: 'open-ended', level: 'Mid-level', concept: 'Approach',
    question: 'How do you approach an unfamiliar coding problem in an interview?',
    expectedAnswer: 'Clarify inputs/outputs/constraints and edge cases; work an example; state brute force and its complexity; identify patterns (hashing, two pointers, window, BFS/DFS, DP); choose and explain the approach; code incrementally while talking; test with examples and edge cases; analyse complexity; discuss improvements.',
    explanation: 'Interviewers evaluate process and communication.', whyCorrect: 'Structured and communicative.',
    commonMistakes: ['Coding immediately in silence.'], followUps: ['What if you get stuck?'], relatedTopics: ['Problem solving'], lessonId: 'algo-bigo-arrays-hashmaps',
  },
]

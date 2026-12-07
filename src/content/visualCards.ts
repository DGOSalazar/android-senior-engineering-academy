import type { VisualCard } from './types'

export const visualCards: VisualCard[] = [
  // ── TYPE A: Concept ───────────────────────────────────────────────────────
  {
    id: 'vc-stateflow-sharedflow-concept', type: 'concept', moduleId: 'coroutines', title: 'StateFlow vs SharedFlow',
    subtitle: 'Hot streams for state and for events', related: ['vc-cold-hot-flow', 'vc-flow-collection', 'vc-launch-vs-async'], lessonId: 'coroutines-stateflow-sharedflow',
    definition: 'Both are hot flows that exist independently of collectors. StateFlow always holds exactly one current value; SharedFlow broadcasts emissions with configurable replay and buffering.',
    purpose: 'StateFlow represents observable state (UI state). SharedFlow broadcasts occurrences to all current subscribers.',
    keyPoints: [
      'StateFlow requires an initial value; `.value` is readable synchronously.',
      'StateFlow is conflated and skips values equal to the current one.',
      'SharedFlow has no current value; replay/extraBufferCapacity/onBufferOverflow are configurable.',
      'SharedFlow(replay = 0) drops emissions when nobody is collecting.',
      'StateFlow ≈ SharedFlow(replay = 1, DROP_OLDEST) + distinctUntilChanged + initial value.',
    ],
    whenToUse: [
      { label: 'StateFlow', text: 'Screen UI state, settings, anything with a "current value".' },
      { label: 'SharedFlow', text: 'Broadcasting events to multiple subscribers, ticks, cross-component notifications.' },
      { label: 'Neither', text: 'One-off UI events that must not be lost → state-based events or a Channel.' },
    ],
    code: `private val _state = MutableStateFlow(UiState())
val state: StateFlow<UiState> = _state.asStateFlow()

private val _events = MutableSharedFlow<Event>(extraBufferCapacity = 16)
val events: SharedFlow<Event> = _events.asSharedFlow()`,
    mistakes: ['Exposing MutableStateFlow publicly.', 'Mutating a list inside StateFlow.value in place.', 'Using SharedFlow(replay = 0) for navigation and losing events on rotation.'],
    detail: `**StateFlow** is ideal for state because a new collector (for example a recreated Activity) immediately receives the latest state. Its equality-based conflation also means redundant updates don\'t reach the UI.

**SharedFlow** is a lower-level primitive. With \`replay = 0\` it behaves like a broadcast radio: listeners only hear what is said while they are tuned in. With \`replay > 0\` late subscribers receive history — which is often wrong for events ("show snackbar" replayed after rotation).`,
  },
  {
    id: 'vc-cold-hot-flow', type: 'concept', moduleId: 'coroutines', title: 'Cold vs Hot Flow',
    subtitle: 'Who drives the work?', related: ['vc-stateflow-sharedflow-concept', 'vc-flow-collection'], lessonId: 'coroutines-flow-basics',
    definition: 'A cold flow runs its producer for each collector and only while collected. A hot flow produces independently of collectors and shares emissions.',
    purpose: 'Choosing cold vs hot decides whether work is duplicated, when it starts and when it stops.',
    keyPoints: ['`flow {}`, `flowOf`, Room/DataStore flows are cold.', 'StateFlow, SharedFlow, `stateIn`/`shareIn` results are hot.', 'Convert cold → hot with stateIn/shareIn to share one upstream.', 'Cancelling a cold collector cancels its producer.'],
    whenToUse: [
      { label: 'Cold', text: 'Data layer APIs: repositories expose cold flows; each consumer decides lifecycle.' },
      { label: 'Hot', text: 'ViewModel outputs shared by UI recreations, expensive upstreams that must not be duplicated.' },
    ],
    code: `val cold = flow { emit(api.fetch()) }          // fetch per collector
val hot = cold.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null) // one fetch shared`,
    mistakes: ['Collecting the same cold network flow from several composables.', 'Creating stateIn inside a function called repeatedly.'],
    detail: 'Think of a cold flow as a recipe and a hot flow as a live broadcast. Repositories should usually hand out recipes; ViewModels turn them into a broadcast for the UI.',
  },
  {
    id: 'vc-recomposition-concept', type: 'concept', moduleId: 'compose', title: 'Recomposition & Skipping',
    subtitle: 'What re-runs when state changes', related: ['vc-compose-recomposition-flow', 'vc-remember-saveable', 'vc-debug-unstable-list'], lessonId: 'compose-declarative-recomposition',
    definition: 'Recomposition re-executes composable functions whose read State changed or whose parameters changed; unchanged calls with equal, stable parameters are skipped.',
    purpose: 'Understanding it lets you keep frames cheap and avoid UI bugs from side effects in composition.',
    keyPoints: ['State reads are tracked per recompose scope.', 'Inline layouts (Column/Row/Box) share the parent scope.', 'Stable + equal params → skip; strong skipping compares unstable params with ===.', 'Reads in layout/draw lambdas skip composition.'],
    code: `@Composable fun Price(amount: Int) = Text("€ $amount") // skipped if amount unchanged
Box(Modifier.offset { IntOffset(0, scroll.value) })     // read in layout, no recomposition`,
    mistakes: ['Side effects in composable bodies.', 'Reading fast-changing state high in the tree.'],
    detail: 'Compose doesn\'t "re-render the screen". It re-invokes the smallest scopes that read changed state, then runs layout and drawing only where needed.',
  },
  // ── TYPE B: Architecture ──────────────────────────────────────────────────
  {
    id: 'vc-clean-architecture', type: 'architecture', moduleId: 'architecture', title: 'Clean Architecture on Android',
    subtitle: 'Layers, dependencies and data flow', related: ['vc-mvvm-vs-mvi', 'vc-di-graph-flow', 'vc-offline-first'], lessonId: 'architecture-clean-usecases',
    mermaid: `flowchart LR
  subgraph Presentation
    UI[Composable Screen] -->|events| VM[ViewModel]
    VM -->|UiState| UI
  end
  subgraph Domain
    UC[Use Case]
    RI[[Repository interface]]
    M[Domain models]
  end
  subgraph Data
    RImpl[RepositoryImpl] --> RDS[Remote DataSource<br/>Retrofit]
    RImpl --> LDS[Local DataSource<br/>Room]
  end
  VM --> UC --> RI
  RImpl -. implements .-> RI
  classDef dom fill:#7C83FF,color:#fff,stroke:#7C83FF
  class UC,RI,M dom`,
    nodes: [
      { id: 'ui', label: 'Presentation', detail: 'Composables render UiState and send events. ViewModels hold state, call use cases and map domain models to UI models. Depends on Domain only.' },
      { id: 'domain', label: 'Domain', detail: 'Pure Kotlin: entities, use cases and repository interfaces. No Android, no Retrofit, no Room. The most stable, most tested layer.' },
      { id: 'usecase', label: 'Use Cases', detail: 'One business action each (PlaceOrder, GetFeed). Combine repositories, enforce rules, inject Clock/dispatchers.' },
      { id: 'repo', label: 'Repository', detail: 'Interface in Domain, implementation in Data. Hides sources, owns caching policy, exposes Flow + suspend APIs.' },
      { id: 'data', label: 'Data', detail: 'DTOs, entities, DAOs, mappers, network and DB implementations. Depends on Domain (dependency inversion).' },
      { id: 'deps', label: 'Dependency rule', detail: 'Compile-time arrows point inward toward Domain. Runtime calls flow UI → Domain → Data; results flow back as Flow/suspend returns.' },
    ],
    keyPoints: ['Dependencies point inward.', 'Domain is framework-free.', 'Use cases are optional — add them for real business logic.'],
    detail: 'Clean Architecture is about protecting business rules from volatile details. On Android the practical payoff is fast JVM tests for domain logic, swap-ability of data sources and clear module boundaries.',
  },
  {
    id: 'vc-offline-first', type: 'architecture', moduleId: 'architecture', title: 'Offline-First Data Layer',
    subtitle: 'The database as single source of truth', related: ['vc-clean-architecture', 'vc-workmanager-vs-services'], lessonId: 'architecture-repository-data-layer',
    mermaid: `flowchart LR
  VM[ViewModel] -- observe --> Repo[Repository]
  Repo -- Flow --> VM
  Repo -- read --> DB[(Room — SSOT)]
  VM -- refresh / write --> Repo
  Repo -- upsert --> DB
  Repo -- fetch --> API[(Network)]
  Repo -- enqueue --> WM[WorkManager sync]
  WM -- push pending --> API
  WM -- pull deltas --> DB`,
    nodes: [
      { id: 'ssot', label: 'Room (SSOT)', detail: 'The only data the UI reads. Emits on every table change.' },
      { id: 'refresh', label: 'Refresh path', detail: 'Network results are written to the DB, never returned directly to the UI.' },
      { id: 'writes', label: 'Local writes', detail: 'Saved immediately with syncState=PENDING, then pushed by a WorkManager job.' },
      { id: 'conflicts', label: 'Conflicts', detail: 'Version numbers / timestamps + a policy: server wins, last-writer-wins or field merge.' },
    ],
    keyPoints: ['UI never waits for the network to show something.', 'Sync is retried with constraints and backoff.', 'Idempotent requests with client IDs.'],
    detail: 'Offline-first trades sync complexity for resilience and perceived performance. The core rule: one source of truth that the network feeds into.',
  },
  // ── TYPE C: Comparison ────────────────────────────────────────────────────
  {
    id: 'vc-launch-vs-async', type: 'comparison', moduleId: 'coroutines', title: 'launch vs async',
    subtitle: 'Side effects vs results', related: ['vc-coroutine-lifecycle', 'vc-debug-swallowed-cancellation'], lessonId: 'coroutines-structured-concurrency',
    columns: ['launch', 'async'],
    rows: [
      { aspect: 'Returns', values: ['Job', 'Deferred<T>'] },
      { aspect: 'Purpose', values: ['Fire-and-forget side effects', 'Concurrent computation of a value'] },
      { aspect: 'Exceptions', values: ['Propagate to parent immediately; root → handler/crash', 'Rethrown at await(); also propagate to non-supervisor parent'] },
      { aspect: 'CoroutineExceptionHandler', values: ['Works at root/supervisor children', 'Not used — handle at await'] },
      { aspect: 'Typical use', values: ['viewModelScope.launch { load() }', 'coroutineScope { val a = async {...}; val b = async {...} }'] },
    ],
    verdict: 'Use launch unless you need a value. Use async only for parallel decomposition inside coroutineScope/supervisorScope — and always await.',
    code: `viewModelScope.launch {
    val (user, feed) = coroutineScope {
        val u = async { repo.user() }
        val f = async { repo.feed() }
        u.await() to f.await()
    }
}`,
    detail: 'A common anti-pattern is `async { x() }.await()` immediately — that is sequential code with extra overhead.',
  },
  {
    id: 'vc-mvvm-vs-mvi', type: 'comparison', moduleId: 'architecture', title: 'MVVM vs MVI',
    subtitle: 'Two ways to do UDF', related: ['vc-clean-architecture'], lessonId: 'architecture-mvvm-mvi',
    columns: ['MVVM', 'MVI'],
    rows: [
      { aspect: 'Input', values: ['Public functions on ViewModel', 'Sealed Intent stream'] },
      { aspect: 'State', values: ['One or several observables', 'Exactly one immutable state'] },
      { aspect: 'Transitions', values: ['Anywhere in the ViewModel', 'Pure reducer (state, intent) → state'] },
      { aspect: 'Side effects', values: ['Ad hoc', 'Explicit Effect channel / state'] },
      { aspect: 'Boilerplate', values: ['Low', 'Higher'] },
      { aspect: 'Debuggability', values: ['Good', 'Excellent (log every intent/state)'] },
    ],
    verdict: 'Start with MVVM + single UiState; adopt a reducer for complex screens. Consistency across the codebase matters more than the label.',
    detail: 'Both are unidirectional. MVI formalizes the state machine; MVVM leaves more freedom (and more room for inconsistent state updates).',
  },
  {
    id: 'vc-remember-saveable', type: 'comparison', moduleId: 'compose', title: 'remember vs rememberSaveable',
    subtitle: 'How long does state live?', related: ['vc-recomposition-concept', 'vc-compose-recomposition-flow'], lessonId: 'compose-state-hoisting',
    columns: ['remember', 'rememberSaveable', 'ViewModel'],
    rows: [
      { aspect: 'Recomposition', values: ['✅', '✅', '✅'] },
      { aspect: 'Leaving composition', values: ['❌', '❌ (kept in back stack)', '✅ while scoped'] },
      { aspect: 'Configuration change', values: ['❌', '✅', '✅'] },
      { aspect: 'Process death', values: ['❌', '✅ (Bundle)', '❌ (use SavedStateHandle)'] },
      { aspect: 'Data size', values: ['Any', 'Small, Bundle-able / Saver', 'Any'] },
      { aspect: 'Good for', values: ['Derived objects, animations', 'UI element state (text, expanded)', 'Screen state & business logic'] },
    ],
    verdict: 'UI element state → rememberSaveable. Screen/business state → ViewModel (+ SavedStateHandle for inputs).',
    detail: 'Saving large objects into rememberSaveable risks TransactionTooLargeException — save IDs and reload instead.',
  },
  {
    id: 'vc-dagger-hilt-koin', type: 'comparison', moduleId: 'di', title: 'Dagger vs Hilt vs Koin',
    subtitle: 'Choosing a DI approach', related: ['vc-di-graph-flow'], lessonId: 'di-koin-modular',
    columns: ['Dagger', 'Hilt', 'Koin'],
    rows: [
      { aspect: 'Resolution', values: ['Compile-time codegen', 'Compile-time (Dagger)', 'Runtime DSL'] },
      { aspect: 'Errors found', values: ['At build', 'At build', 'At runtime (or verify test)'] },
      { aspect: 'Android integration', values: ['Manual components', 'Built-in components & scopes', 'Extensions (viewModel, androidContext)'] },
      { aspect: 'Build time impact', values: ['High', 'High (KSP helps)', 'Low'] },
      { aspect: 'KMP', values: ['No', 'No', 'Yes'] },
      { aspect: 'Learning curve', values: ['Steep', 'Moderate', 'Gentle'] },
    ],
    verdict: 'Android-only, large team → Hilt. KMP or small app wanting simplicity → Koin (with verification tests). Need full control → Dagger.',
    detail: 'There is no universally best choice; the decision is about build-time safety versus simplicity and platform reach.',
  },
  {
    id: 'vc-workmanager-vs-services', type: 'comparison', moduleId: 'android-system', title: 'WorkManager vs Services vs Coroutines',
    subtitle: 'Picking a background execution API', related: ['vc-offline-first', 'vc-activity-lifecycle'], lessonId: 'system-background-work',
    columns: ['Coroutines (viewModelScope)', 'WorkManager', 'Foreground Service'],
    rows: [
      { aspect: 'Survives screen exit', values: ['❌', '✅', '✅'] },
      { aspect: 'Survives process death/reboot', values: ['❌', '✅ (persisted)', '❌ (restart semantics vary)'] },
      { aspect: 'Timing', values: ['Immediate', 'Deferrable, constraint-based', 'Immediate, ongoing'] },
      { aspect: 'User visible', values: ['No', 'Optional (progress notifications)', 'Required notification + FGS type'] },
      { aspect: 'Examples', values: ['Load screen data', 'Sync, uploads, cleanup', 'Music, navigation, active workout'] },
    ],
    verdict: 'UI-bound → coroutines. Guaranteed deferrable → WorkManager. Ongoing user-visible → foreground service.',
    detail: 'Since Android 12, starting foreground services from the background is restricted; WorkManager\'s expedited jobs are often the right alternative.',
  },
  {
    id: 'vc-unit-vs-integration', type: 'comparison', moduleId: 'testing', title: 'Unit vs Integration vs UI Tests',
    subtitle: 'Shape of a healthy test suite', related: ['vc-debug-unstable-list'], lessonId: 'testing-strategy-doubles',
    columns: ['Unit', 'Integration', 'UI / E2E'],
    rows: [
      { aspect: 'Scope', values: ['One class/function', 'Several real components', 'Whole app flow'] },
      { aspect: 'Runs on', values: ['JVM', 'JVM (Robolectric) or device', 'Device/emulator'] },
      { aspect: 'Speed', values: ['ms', 'ms–s', 'seconds–minutes'] },
      { aspect: 'Doubles', values: ['Fakes/mocks for collaborators', 'In-memory DB, MockWebServer', 'Few or none'] },
      { aspect: 'Flakiness risk', values: ['Low', 'Medium', 'High'] },
      { aspect: 'Proportion', values: ['Most', 'Some', 'Few, critical journeys'] },
    ],
    verdict: 'Invest most in fast unit tests of ViewModels/use cases, back them with focused integration tests and protect critical journeys with a small UI suite.',
    detail: 'Screenshot tests on the JVM (Paparazzi/Roborazzi) are a cheap middle ground for UI regressions.',
  },
  // ── TYPE D: Execution flow ────────────────────────────────────────────────
  {
    id: 'vc-coroutine-lifecycle', type: 'flow', moduleId: 'coroutines', title: 'Coroutine Lifecycle',
    subtitle: 'From launch to completion or cancellation', related: ['vc-launch-vs-async', 'vc-debug-swallowed-cancellation'], lessonId: 'coroutines-cancellation-exceptions',
    mermaid: `stateDiagram-v2
  [*] --> Active: launch
  Active --> Completing: body done
  Completing --> Completed: children done
  Active --> Cancelling: cancel / failure
  Cancelling --> Cancelled: finally blocks + children done`,
    steps: [
      { title: 'launch', detail: 'A new coroutine with a child Job is created in the scope and dispatched (Active).', code: 'val job = viewModelScope.launch { load() }' },
      { title: 'Suspension', detail: 'At `delay`, `withContext` or network calls the coroutine suspends; the thread is released.' },
      { title: 'Resume', detail: 'The continuation resumes on the dispatcher\'s thread with the result.' },
      { title: 'Body finishes → Completing', detail: 'The parent waits for all children before completing (structured concurrency).' },
      { title: 'Cancellation', detail: '`job.cancel()` or scope cancellation moves it to Cancelling; the next suspension point throws CancellationException.', code: 'job.cancel() // e.g. onCleared()' },
      { title: 'Cleanup', detail: '`finally` blocks run; use `withContext(NonCancellable)` for suspending cleanup. Then Cancelled.' },
    ],
    detail: 'Every state change is cooperative: CPU-bound code must check `isActive`/`ensureActive()` to notice cancellation.',
  },
  {
    id: 'vc-compose-recomposition-flow', type: 'flow', moduleId: 'compose', title: 'Compose Recomposition, Step by Step',
    subtitle: 'From state write to pixels', related: ['vc-recomposition-concept', 'vc-remember-saveable'], lessonId: 'compose-declarative-recomposition',
    mermaid: `sequenceDiagram
  participant U as User
  participant S as Snapshot State
  participant R as Recomposer
  participant C as Composition
  participant L as Layout/Draw
  U->>S: onClick { count++ }
  S->>R: write recorded, scopes invalidated
  R->>C: next frame: recompose invalid scopes
  C->>C: skip unchanged children
  C->>L: measure/place changed nodes
  L->>U: draw frame`,
    steps: [
      { title: 'State write', detail: 'An event handler writes to a MutableState. The snapshot system records which scopes read that state.', code: 'Button(onClick = { count++ })' },
      { title: 'Invalidation', detail: 'Reading scopes are marked invalid; the Recomposer schedules work for the next frame (Choreographer).' },
      { title: 'Recompose', detail: 'Invalid scopes re-run. Child calls with equal stable params are skipped.' },
      { title: 'Apply changes', detail: 'Changes to the UI tree are applied (nodes added/removed/updated).' },
      { title: 'Layout & draw', detail: 'Only affected nodes are re-measured and redrawn. Reads in layout/draw lambdas only invalidate those phases.' },
    ],
    detail: 'Because composition can be skipped or restarted, composables must be side-effect free; effects belong in LaunchedEffect/DisposableEffect or the ViewModel.',
  },
  {
    id: 'vc-activity-lifecycle', type: 'flow', moduleId: 'android-system', title: 'Activity Lifecycle',
    subtitle: 'Callbacks, configuration change and process death', related: ['vc-workmanager-vs-services', 'vc-remember-saveable'], lessonId: 'system-lifecycle-process-death',
    mermaid: `flowchart LR
  C[onCreate] --> S[onStart] --> R[onResume]
  R --> P[onPause] --> ST[onStop]
  ST -->|back to app| RS[onRestart] --> S
  ST --> D[onDestroy]
  ST -. low memory .-> K((process killed))
  K -. user returns .-> C`,
    steps: [
      { title: 'onCreate', detail: 'Inflate UI / setContent, restore savedInstanceState, obtain ViewModel.' },
      { title: 'onStart', detail: 'Visible. Start lifecycle-aware collection (repeatOnLifecycle(STARTED)).' },
      { title: 'onResume', detail: 'Foreground and interactive (camera, sensors that need focus).' },
      { title: 'onPause / onStop', detail: 'Losing focus / no longer visible. Collection with repeatOnLifecycle stops at onStop.' },
      { title: 'Configuration change', detail: 'onPause → onStop → onDestroy → onCreate… ViewModel and saved state survive.' },
      { title: 'Process death', detail: 'In background the process can be killed without onDestroy. Returning recreates the Activity with saved Bundle only.' },
    ],
    detail: 'Design for the worst case: assume any background Activity may come back from process death with only its saved state.',
  },
  {
    id: 'vc-flow-collection', type: 'flow', moduleId: 'coroutines', title: 'Flow Collection Pipeline',
    subtitle: 'How values travel from repository to UI', related: ['vc-cold-hot-flow', 'vc-stateflow-sharedflow-concept'], lessonId: 'coroutines-flow-basics',
    mermaid: `flowchart LR
  DAO[Room DAO Flow] --> MAP[map toDomain<br/>flowOn IO] --> COMB{combine}
  PREF[DataStore Flow] --> COMB
  COMB --> STATE["stateIn(WhileSubscribed 5s)"]
  STATE --> UI["collectAsStateWithLifecycle()"]`,
    steps: [
      { title: 'Collector subscribes', detail: 'The UI starts collecting when STARTED; stateIn starts upstream on the first subscriber.' },
      { title: 'Upstream runs', detail: 'Room emits the current table contents; operators before flowOn run on IO.' },
      { title: 'Combine', detail: 'combine emits whenever either source emits, using the latest values.' },
      { title: 'State cached', detail: 'stateIn stores the latest value; new subscribers get it immediately.' },
      { title: 'UI stops', detail: 'Below STARTED the UI stops collecting; after 5 s without subscribers upstream stops.' },
    ],
    detail: 'Flow collection is sequential by default: each emission travels through operators to the collector before the next is produced (unless buffer/conflate are used).',
  },
  {
    id: 'vc-di-graph-flow', type: 'flow', moduleId: 'di', title: 'Dependency Injection Graph Resolution',
    subtitle: 'How Hilt builds a ViewModel', related: ['vc-dagger-hilt-koin', 'vc-clean-architecture'], lessonId: 'di-dagger-hilt',
    mermaid: `flowchart TB
  VM[OrdersViewModel] --> UC[GetOrdersUseCase]
  UC --> R[[OrdersRepository]]
  R -. @Binds .-> RI[OrdersRepositoryImpl]
  RI --> API[OrdersApi]
  RI --> DAO[OrderDao]
  API -. @Provides .-> RF[Retrofit @Singleton]
  RF --> OK[OkHttpClient @Singleton]
  DAO -. @Provides .-> DB[AppDatabase @Singleton]`,
    steps: [
      { title: 'Request', detail: '`hiltViewModel<OrdersViewModel>()` asks the ViewModelComponent for an instance.' },
      { title: 'Constructor injection', detail: 'Hilt reads the @Inject constructor and resolves each parameter.' },
      { title: '@Binds', detail: 'OrdersRepository (interface) maps to OrdersRepositoryImpl.' },
      { title: '@Provides', detail: 'Retrofit, OkHttp and Room are built in provider methods.' },
      { title: 'Scopes', detail: '@Singleton instances are created once in SingletonComponent and reused; unscoped bindings are created per request.' },
    ],
    detail: 'All of this is generated at compile time: a missing binding fails the build, not the app at runtime.',
  },
  // ── TYPE E: Debugging ─────────────────────────────────────────────────────
  {
    id: 'vc-debug-swallowed-cancellation', type: 'debugging', moduleId: 'coroutines', title: 'Zombie Coroutine: Swallowed Cancellation',
    subtitle: 'Work continues after the screen is gone', related: ['vc-coroutine-lifecycle', 'vc-launch-vs-async'], lessonId: 'coroutines-cancellation-exceptions',
    problem: 'Uploads keep running and logs keep appearing after the user leaves the screen.',
    symptom: 'Network traffic and "retrying" logs after onCleared(); occasional state writes into a dead ViewModel.',
    cause: '`runCatching {}` (or `catch (e: Exception)`) catches CancellationException, so the loop keeps going instead of unwinding.',
    badCode: `viewModelScope.launch {
    for (file in files) {
        runCatching { uploader.upload(file) }
            .onFailure { Log.w(TAG, "retry later", it) }
    }
}`,
    goodCode: `viewModelScope.launch {
    for (file in files) {
        try {
            uploader.upload(file)
        } catch (e: CancellationException) {
            throw e
        } catch (e: IOException) {
            Log.w(TAG, "retry later", e)
        }
    }
}`,
    mistakes: ['Using runCatching in suspend code.', 'Catching Throwable/Exception without rethrowing cancellation.'],
    detail: 'Better still: uploads that must finish belong in WorkManager, not in viewModelScope.',
  },
  {
    id: 'vc-debug-unstable-list', type: 'debugging', moduleId: 'compose', title: 'Every Row Recomposes',
    subtitle: 'New list instance each recomposition', related: ['vc-recomposition-concept', 'vc-compose-recomposition-flow'], lessonId: 'compose-stability-performance-testing',
    problem: 'Scrolling and typing in the search field cause all list rows to recompose (Layout Inspector counts climb).',
    symptom: 'Jank while typing; recomposition counts increase on rows that did not change.',
    cause: 'The parent filters the list inside composition, creating a new List instance on every recomposition, and rows have no keys.',
    badCode: `@Composable
fun Products(all: List<Product>, query: String) {
    val visible = all.filter { it.name.contains(query, true) } // new list every time
    LazyColumn { items(visible) { ProductRow(it) } }            // no keys
}`,
    goodCode: `// ViewModel prepares the list once per (data, query) change
val visible: StateFlow<ImmutableList<ProductUi>> = combine(products, query) { all, q ->
    all.filter { it.name.contains(q, true) }.map(Product::toUi).toImmutableList()
}.stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), persistentListOf())

@Composable
fun Products(visible: ImmutableList<ProductUi>) {
    LazyColumn { items(visible, key = { it.id }, contentType = { "product" }) { ProductRow(it) } }
}`,
    mistakes: ['Doing data transformation in composition.', 'Missing keys/contentType.'],
    detail: 'With strong skipping, unstable params are compared by identity — so the fix is to keep the same instance unless data actually changed, and to give rows stable identity.',
  },
  {
    id: 'vc-debug-lifecycle-collection', type: 'debugging', moduleId: 'android-system', title: 'Collecting in the Background',
    subtitle: 'Battery drain from lifecycleScope.launch', related: ['vc-activity-lifecycle', 'vc-flow-collection'], lessonId: 'system-lifecycle-process-death',
    problem: 'Location updates and network polling continue while the app is in the background.',
    symptom: 'Battery complaints, background network usage in Android vitals.',
    cause: '`lifecycleScope.launch { flow.collect {} }` collects until DESTROYED, keeping upstream active while STOPPED.',
    badCode: `lifecycleScope.launch {
    viewModel.locations.collect { render(it) }
}`,
    goodCode: `lifecycleScope.launch {
    repeatOnLifecycle(Lifecycle.State.STARTED) {
        viewModel.locations.collect { render(it) }
    }
}
// Compose: val loc by viewModel.locations.collectAsStateWithLifecycle()`,
    mistakes: ['Using launchWhenStarted (suspends collection but keeps upstream alive).'],
    detail: 'Pair lifecycle-aware collection with `SharingStarted.WhileSubscribed` so the upstream actually stops.',
  },
]

import type { CardDifficulty, Flashcard, ModuleId } from './types'

type Extra = { explanation?: string; code?: string; lessonId?: string; tags?: string[]; difficulty?: CardDifficulty }
const card = (id: string, moduleId: ModuleId, front: string, back: string, x: Extra = {}): Flashcard => ({
  id, moduleId, front, back, explanation: x.explanation, code: x.code, lessonId: x.lessonId,
  tags: x.tags ?? [], difficulty: x.difficulty ?? 'medium',
})

export const flashcards: Flashcard[] = [
  // ── Kotlin ────────────────────────────────────────────────────────────────
  card('fc-k-01', 'kotlin', 'What does `val` guarantee?', 'The reference cannot be reassigned. The referenced object may still be mutable.', { lessonId: 'kotlin-fundamentals-null-safety', tags: ['basics'], difficulty: 'easy', code: 'val list = mutableListOf(1)\nlist += 2 // allowed' }),
  card('fc-k-02', 'kotlin', 'What is a platform type (`String!`)?', 'A type from Java with unknown nullability. Kotlin lets you treat it as nullable or non-null; a wrong non-null assumption throws NPE at runtime.', { lessonId: 'kotlin-fundamentals-null-safety', tags: ['null-safety', 'interop'] }),
  card('fc-k-03', 'kotlin', 'Which properties take part in a data class\'s equals/hashCode/toString/copy?', 'Only properties declared in the primary constructor.', { lessonId: 'kotlin-classes-scope-functions', tags: ['data-class'] }),
  card('fc-k-04', 'kotlin', 'Is `copy()` deep or shallow?', 'Shallow — referenced objects (lists, nested objects) are shared between the original and the copy.', { lessonId: 'kotlin-classes-scope-functions', tags: ['data-class'] }),
  card('fc-k-05', 'kotlin', 'apply vs also vs let vs run vs with?', 'apply: this, returns receiver. also: it, returns receiver. let: it, returns result. run: this, returns result. with(x): this, returns result (not an extension).', { lessonId: 'kotlin-classes-scope-functions', tags: ['scope-functions'] }),
  card('fc-k-06', 'kotlin', 'How is an `object` declaration initialized?', 'Lazily on first access, thread-safely, via the JVM class initializer (static INSTANCE).', { lessonId: 'kotlin-classes-scope-functions', tags: ['object'] }),
  card('fc-k-07', 'kotlin', 'Why use sealed types with `when`?', 'The compiler knows all subtypes, so `when` is exhaustive without `else`; adding a subtype causes compile errors where it is not handled.', { lessonId: 'kotlin-sealed-classes', tags: ['sealed'], difficulty: 'easy' }),
  card('fc-k-08', 'kotlin', 'How are extension functions dispatched?', 'Statically, by the declared (compile-time) type of the receiver. They compile to static methods taking the receiver as first parameter.', { lessonId: 'kotlin-functions-lambdas-inline', tags: ['extensions'] }),
  card('fc-k-09', 'kotlin', 'What does `inline` do to lambda parameters?', 'Copies the function and lambda bodies into the call site: no lambda allocation, enables non-local returns and reified type parameters.', { lessonId: 'kotlin-functions-lambdas-inline', tags: ['inline'] }),
  card('fc-k-10', 'kotlin', 'noinline vs crossinline?', 'noinline: keep this lambda as an object (to store/pass it). crossinline: inline it but forbid non-local returns because it runs in another execution context.', { lessonId: 'kotlin-functions-lambdas-inline', tags: ['inline'], difficulty: 'hard' }),
  card('fc-k-11', 'kotlin', '`out T` vs `in T`?', 'out = covariant, T only produced (List<out E>). in = contravariant, T only consumed (Comparator<in T>). Producer-out, Consumer-in.', { lessonId: 'kotlin-generics-variance', tags: ['generics'] }),
  card('fc-k-12', 'kotlin', 'Why does `reified` require `inline`?', 'Generic types are erased at runtime; inlining substitutes the concrete type at each call site so `T::class` and `is T` work.', { lessonId: 'kotlin-generics-variance', tags: ['generics', 'reified'] }),
  card('fc-k-13', 'kotlin', 'Default thread-safety mode of `by lazy`?', 'LazyThreadSafetyMode.SYNCHRONIZED — the initializer runs at most once, guarded by a lock.', { lessonId: 'kotlin-delegation-collections', tags: ['delegation'], difficulty: 'easy' }),
  card('fc-k-14', 'kotlin', 'Collections vs Sequences?', 'Collections are eager (intermediate list per step); sequences are lazy, process element-by-element and can short-circuit. Use sequences for large data/long chains.', { lessonId: 'kotlin-delegation-collections', tags: ['collections'], code: '(1..1_000_000).asSequence().map { it * 2 }.first()' }),
  card('fc-k-15', 'kotlin', 'Dependency Inversion Principle in one sentence?', 'High-level policy depends on abstractions; low-level details implement those abstractions (both depend on abstractions).', { lessonId: 'kotlin-solid', tags: ['solid'], difficulty: 'easy' }),
  card('fc-k-16', 'kotlin', 'What does class delegation `class A(b: B) : B by b` generate?', 'Forwarding implementations of interface B to instance b; A may override selected members. Composition over inheritance.', { lessonId: 'kotlin-delegation-collections', tags: ['delegation'] }),

  // ── Coroutines ────────────────────────────────────────────────────────────
  card('fc-c-01', 'coroutines', 'Concurrency vs parallelism?', 'Concurrency: structuring multiple tasks that make progress interleaved. Parallelism: executing multiple tasks simultaneously on multiple cores.', { lessonId: 'coroutines-suspend-basics', tags: ['basics'], difficulty: 'easy' }),
  card('fc-c-02', 'coroutines', 'What does the compiler turn a suspend function into?', 'A function with an extra Continuation parameter whose body is a state machine; each suspension point is a label, and it can return COROUTINE_SUSPENDED.', { lessonId: 'coroutines-suspend-basics', tags: ['internals'], difficulty: 'hard' }),
  card('fc-c-03', 'coroutines', 'What is main-safety?', 'A suspend function is safe to call from the main thread; the function that does blocking work switches dispatcher itself (withContext).', { lessonId: 'coroutines-suspend-basics', tags: ['dispatchers'] }),
  card('fc-c-04', 'coroutines', 'What is viewModelScope made of?', 'SupervisorJob() + Dispatchers.Main.immediate; cancelled in onCleared().', { lessonId: 'coroutines-scope-context-dispatchers', tags: ['scope'], difficulty: 'easy' }),
  card('fc-c-05', 'coroutines', 'Dispatchers.Default vs IO?', 'Default: CPU-bound, sized to cores. IO: blocking I/O, elastic (64+ threads), shares threads with Default.', { lessonId: 'coroutines-scope-context-dispatchers', tags: ['dispatchers'] }),
  card('fc-c-06', 'coroutines', 'Job vs SupervisorJob?', 'With Job, a failing child cancels the parent and siblings. With SupervisorJob, direct children fail independently.', { lessonId: 'coroutines-scope-context-dispatchers', tags: ['job'] }),
  card('fc-c-07', 'coroutines', 'Why is `launch(SupervisorJob()) {}` inside a scope a bug?', 'The passed Job becomes the new coroutine\'s parent, detaching it from the scope — breaking structured concurrency and cancellation.', { lessonId: 'coroutines-scope-context-dispatchers', tags: ['job', 'pitfall'], difficulty: 'hard' }),
  card('fc-c-08', 'coroutines', 'launch vs async?', 'launch: Job, side effects, exceptions propagate immediately. async: Deferred<T>, value via await(); exceptions rethrown at await and also propagated to a non-supervisor parent.', { lessonId: 'coroutines-structured-concurrency', tags: ['builders'] }),
  card('fc-c-09', 'coroutines', 'coroutineScope vs supervisorScope?', 'Both suspend until children finish. coroutineScope fails and cancels all children if one fails; supervisorScope lets children fail independently.', { lessonId: 'coroutines-structured-concurrency', tags: ['structured-concurrency'] }),
  card('fc-c-10', 'coroutines', 'Why must CancellationException be rethrown?', 'Cancellation is implemented by throwing it; swallowing it keeps the coroutine running after cancellation.', { lessonId: 'coroutines-cancellation-exceptions', tags: ['cancellation'], code: 'catch (e: CancellationException) { throw e }' }),
  card('fc-c-11', 'coroutines', 'Where does CoroutineExceptionHandler work?', 'Only on root coroutines or direct children of a SupervisorJob/supervisorScope. Not for async (use await).', { lessonId: 'coroutines-cancellation-exceptions', tags: ['exceptions'], difficulty: 'hard' }),
  card('fc-c-12', 'coroutines', 'Cold vs hot flow?', 'Cold: runs per collector, only when collected (flow {}). Hot: active independently of collectors (StateFlow, SharedFlow).', { lessonId: 'coroutines-flow-basics', tags: ['flow'], difficulty: 'easy' }),
  card('fc-c-13', 'coroutines', 'What does flowOn affect?', 'The context of upstream operators only (those before it).', { lessonId: 'coroutines-flow-basics', tags: ['flow'] }),
  card('fc-c-14', 'coroutines', 'StateFlow key properties?', 'Requires initial value, always has current value, conflated, skips values equal to the current one.', { lessonId: 'coroutines-stateflow-sharedflow', tags: ['stateflow'] }),
  card('fc-c-15', 'coroutines', 'Why SharingStarted.WhileSubscribed(5000)?', 'Keeps upstream alive across configuration changes (<5 s) but stops it when the app stays in the background.', { lessonId: 'coroutines-stateflow-sharedflow', tags: ['stateIn'] }),
  card('fc-c-16', 'coroutines', 'Why flatMapLatest for search?', 'It cancels the previous inner flow (stale request) when a new query arrives.', { lessonId: 'coroutines-advanced-operators-testing', tags: ['operators'] }),
  card('fc-c-17', 'coroutines', 'buffer vs conflate vs collectLatest?', 'buffer: queue all values. conflate: keep only latest, skip intermediates. collectLatest: cancel the collector block when a new value arrives.', { lessonId: 'coroutines-advanced-operators-testing', tags: ['backpressure'], difficulty: 'hard' }),
  card('fc-c-18', 'coroutines', 'How do you test code using Dispatchers.Main?', 'Dispatchers.setMain(StandardTestDispatcher()) (JUnit rule), runTest with virtual time, resetMain after.', { lessonId: 'coroutines-advanced-operators-testing', tags: ['testing'] }),

  // ── Architecture ──────────────────────────────────────────────────────────
  card('fc-a-01', 'architecture', 'What is Unidirectional Data Flow?', 'State flows down from a single owner to the UI; events flow up to that owner, which produces new state.', { lessonId: 'architecture-layers-udf', tags: ['udf'], difficulty: 'easy' }),
  card('fc-a-02', 'architecture', 'Layers in Google\'s recommended architecture?', 'UI layer (UI + state holders), optional domain layer (use cases), data layer (repositories + data sources).', { lessonId: 'architecture-layers-udf', tags: ['layers'], difficulty: 'easy' }),
  card('fc-a-03', 'architecture', 'Why shouldn\'t Activities own data?', 'The OS controls their lifecycle (config change, process death); data would be lost and logic untestable.', { lessonId: 'architecture-layers-udf', tags: ['lifecycle'] }),
  card('fc-a-04', 'architecture', 'Single source of truth?', 'One owner of a data type, the only one allowed to modify it; others observe. In offline-first apps, usually the local DB.', { lessonId: 'architecture-repository-data-layer', tags: ['ssot'] }),
  card('fc-a-05', 'architecture', 'MVVM vs MVI in one line each?', 'MVVM: ViewModel exposes state + functions for actions. MVI: intents in, pure reducer, single immutable state out, explicit effects.', { lessonId: 'architecture-mvvm-mvi', tags: ['patterns'] }),
  card('fc-a-06', 'architecture', 'What property must an MVI reducer have?', 'Purity: (State, Intent) -> State with no side effects.', { lessonId: 'architecture-mvvm-mvi', tags: ['mvi'], difficulty: 'easy' }),
  card('fc-a-07', 'architecture', 'Clean Architecture dependency rule?', 'Source-code dependencies point inward; inner layers (domain) know nothing about outer layers (UI, frameworks, DB).', { lessonId: 'architecture-clean-usecases', tags: ['clean'] }),
  card('fc-a-08', 'architecture', 'Where does the repository interface live in strict Clean Architecture?', 'In the domain layer; the data layer implements it (dependency inversion).', { lessonId: 'architecture-clean-usecases', tags: ['clean', 'dip'] }),
  card('fc-a-09', 'architecture', 'When is a use case worth adding?', 'When logic is complex, reused across ViewModels, combines repositories, or needs isolation — not as a mandatory pass-through.', { lessonId: 'architecture-clean-usecases', tags: ['use-cases'] }),
  card('fc-a-10', 'architecture', 'Offline-first read path?', 'UI observes DB Flow; refresh fetches network and writes into DB; DB re-emits.', { lessonId: 'architecture-repository-data-layer', tags: ['offline'] }),
  card('fc-a-11', 'architecture', 'How to deduplicate concurrent refreshes?', 'Guard with a Mutex (and freshness check) or share an in-flight Deferred.', { lessonId: 'architecture-repository-data-layer', tags: ['concurrency'], difficulty: 'hard' }),
  card('fc-a-12', 'architecture', 'Should feature modules depend on each other?', 'No — use navigation contracts/API modules and shared core modules.', { lessonId: 'architecture-modularization', tags: ['modularization'], difficulty: 'easy' }),
  card('fc-a-13', 'architecture', 'Gradle `api` vs `implementation`?', 'api leaks the dependency to consumers (ABI); implementation keeps it internal, reducing recompilation.', { lessonId: 'architecture-modularization', tags: ['gradle'] }),
  card('fc-a-14', 'architecture', 'What are convention plugins?', 'Gradle plugins in build-logic that share build configuration across modules.', { lessonId: 'architecture-modularization', tags: ['gradle'] }),
  card('fc-a-15', 'architecture', 'Parts of an ADR?', 'Context, options, decision, consequences (and when to revisit).', { lessonId: 'architecture-tradeoffs', tags: ['decisions'], difficulty: 'easy' }),
  card('fc-a-16', 'architecture', 'One-off UI events: Google\'s recommended approach?', 'Model them as UI state consumed by the UI, which notifies the ViewModel after handling (e.g. userMessage + onMessageShown()).', { lessonId: 'architecture-mvvm-mvi', tags: ['events'], difficulty: 'hard' }),

  // ── Compose ───────────────────────────────────────────────────────────────
  card('fc-co-01', 'compose', 'What triggers recomposition?', 'A change in a snapshot State read within a recompose scope, or a parent passing changed parameters.', { lessonId: 'compose-declarative-recomposition', tags: ['recomposition'], difficulty: 'easy' }),
  card('fc-co-02', 'compose', 'Three phases of a Compose frame?', 'Composition (what), Layout (where), Drawing (how).', { lessonId: 'compose-declarative-recomposition', tags: ['phases'], difficulty: 'easy' }),
  card('fc-co-03', 'compose', 'How to avoid recomposition for scroll-driven offsets?', 'Read the state in a lambda modifier (offset { }, graphicsLayer { }) — layout/draw phase only.', { lessonId: 'compose-declarative-recomposition', tags: ['performance'], code: 'Modifier.offset { IntOffset(0, -scroll.value / 2) }' }),
  card('fc-co-04', 'compose', 'remember vs rememberSaveable?', 'remember survives recomposition; rememberSaveable also survives configuration changes and process death via the saved-state Bundle.', { lessonId: 'compose-state-hoisting', tags: ['state'], difficulty: 'easy' }),
  card('fc-co-05', 'compose', 'What is state hoisting?', 'Moving state to the caller: composable takes value + onValueChange, becoming stateless and reusable.', { lessonId: 'compose-state-hoisting', tags: ['hoisting'], difficulty: 'easy' }),
  card('fc-co-06', 'compose', 'Where to hoist state?', 'To the lowest common ancestor of all readers/writers; to the ViewModel for screen/business state.', { lessonId: 'compose-state-hoisting', tags: ['hoisting'] }),
  card('fc-co-07', 'compose', 'When is derivedStateOf useful?', 'When the derived output changes less often than the input state (e.g. index > 0 from scroll position).', { lessonId: 'compose-derived-state', tags: ['derivedStateOf'] }),
  card('fc-co-08', 'compose', 'LaunchedEffect key semantics?', 'Coroutine launched on enter; cancelled and relaunched when any key changes; cancelled on leave.', { lessonId: 'compose-side-effects', tags: ['effects'] }),
  card('fc-co-09', 'compose', 'DisposableEffect use case?', 'Register/unregister non-suspend resources (listeners, observers) with cleanup in onDispose.', { lessonId: 'compose-side-effects', tags: ['effects'], difficulty: 'easy' }),
  card('fc-co-10', 'compose', 'What does rememberUpdatedState solve?', 'Lets a long-running effect use the latest value of a parameter without restarting.', { lessonId: 'compose-side-effects', tags: ['effects'], difficulty: 'hard' }),
  card('fc-co-11', 'compose', 'rememberCoroutineScope is for…', 'Launching coroutines from event callbacks (onClick), bound to the composition lifecycle.', { lessonId: 'compose-side-effects', tags: ['effects'] }),
  card('fc-co-12', 'compose', 'Why provide keys in LazyColumn items?', 'Stable identity: item state and animations follow the right item when the list changes.', { lessonId: 'compose-lists-custom-material', tags: ['lists'], difficulty: 'easy' }),
  card('fc-co-13', 'compose', 'What makes a type stable?', 'Consistent equals, all public properties stable, public mutable state is snapshot-observable.', { lessonId: 'compose-stability-performance-testing', tags: ['stability'], difficulty: 'hard' }),
  card('fc-co-14', 'compose', 'Strong skipping mode?', 'Default since Kotlin 2.0.20: unstable params compared with ===, lambdas auto-remembered, so more composables skip.', { lessonId: 'compose-stability-performance-testing', tags: ['stability'], difficulty: 'hard' }),
  card('fc-co-15', 'compose', 'How do Compose tests find UI elements?', 'Via the semantics tree: onNodeWithText/Tag/ContentDescription, then perform actions and assert.', { lessonId: 'compose-stability-performance-testing', tags: ['testing'] }),
  card('fc-co-16', 'compose', 'What should you pass as navigation arguments?', 'IDs, not objects; the destination loads data from the single source of truth.', { lessonId: 'compose-navigation', tags: ['navigation'], difficulty: 'easy' }),

  // ── DI ────────────────────────────────────────────────────────────────────
  card('fc-d-01', 'di', '@Binds vs @Provides?', '@Binds: abstract mapping interface → @Inject implementation. @Provides: function that builds an instance (builders, third-party).', { lessonId: 'di-dagger-hilt', tags: ['hilt'] }),
  card('fc-d-02', 'di', 'Hilt component that survives configuration changes?', 'ActivityRetainedComponent (@ActivityRetainedScoped).', { lessonId: 'di-dagger-hilt', tags: ['hilt', 'scopes'] }),
  card('fc-d-03', 'di', 'Unscoped binding behaviour?', 'New instance for each injection (factory).', { lessonId: 'di-dagger-hilt', tags: ['scopes'], difficulty: 'easy' }),
  card('fc-d-04', 'di', 'Koin vs Hilt core trade-off?', 'Koin: runtime resolution, simple, KMP-friendly, errors at runtime. Hilt: compile-time validated graph, Android integration, slower builds.', { lessonId: 'di-koin-modular', tags: ['koin'] }),
  card('fc-d-05', 'di', 'How to break a circular dependency?', 'Redesign (extract a third abstraction) or defer with Provider<T>/Lazy<T>.', { lessonId: 'di-concepts-manual', tags: ['graph'], difficulty: 'hard' }),
  card('fc-d-06', 'di', 'Why prefer constructor injection?', 'Dependencies are explicit and immutable; objects are always fully initialized; easy to test.', { lessonId: 'di-concepts-manual', tags: ['basics'], difficulty: 'easy' }),

  // ── Testing ───────────────────────────────────────────────────────────────
  card('fc-t-01', 'testing', 'Mock vs Stub vs Fake vs Spy?', 'Stub: canned answers. Fake: working simplified implementation. Mock: verifies interactions. Spy: wraps a real object recording calls.', { lessonId: 'testing-strategy-doubles', tags: ['doubles'] }),
  card('fc-t-02', 'testing', 'MockK function for suspend stubbing?', 'coEvery { repo.load() } returns x; verify with coVerify.', { lessonId: 'testing-strategy-doubles', tags: ['mockk'], difficulty: 'easy' }),
  card('fc-t-03', 'testing', 'What does Turbine provide?', 'flow.test { awaitItem(); awaitComplete(); cancelAndIgnoreRemainingEvents() } — sequential assertions on emissions.', { lessonId: 'testing-viewmodel-flow', tags: ['turbine'] }),
  card('fc-t-04', 'testing', 'StandardTestDispatcher vs UnconfinedTestDispatcher?', 'Standard queues coroutines until the scheduler advances (realistic ordering); Unconfined runs them eagerly.', { lessonId: 'testing-viewmodel-flow', tags: ['coroutines'], difficulty: 'hard' }),
  card('fc-t-05', 'testing', 'How to enable accessibility checks in Espresso?', 'AccessibilityChecks.enable() — runs ATF checks on each view action.', { lessonId: 'testing-ui-coverage-a11y', tags: ['a11y'] }),
  card('fc-t-06', 'testing', 'Test pyramid for Android?', 'Many JVM unit tests, fewer integration tests, few device UI/E2E tests.', { lessonId: 'testing-strategy-doubles', tags: ['strategy'], difficulty: 'easy' }),

  // ── Android system ────────────────────────────────────────────────────────
  card('fc-s-01', 'android-system', 'Does a ViewModel survive process death?', 'No. Only saved instance state (SavedStateHandle/rememberSaveable) and disk survive.', { lessonId: 'system-lifecycle-process-death', tags: ['lifecycle'], difficulty: 'easy' }),
  card('fc-s-02', 'android-system', 'Why use viewLifecycleOwner in Fragments?', 'The Fragment outlives its view on the back stack; observing with the Fragment causes duplicate observers and leaks.', { lessonId: 'system-lifecycle-process-death', tags: ['fragments'] }),
  card('fc-s-03', 'android-system', 'Input ANR timeout?', '5 seconds without handling an input event.', { lessonId: 'system-memory-anr-startup', tags: ['anr'], difficulty: 'easy' }),
  card('fc-s-04', 'android-system', 'Cold vs warm vs hot start?', 'Cold: process created. Warm: process alive, Activity recreated. Hot: Activity brought to foreground.', { lessonId: 'system-memory-anr-startup', tags: ['startup'] }),
  card('fc-s-05', 'android-system', 'WorkManager vs foreground service?', 'WorkManager: deferrable guaranteed work with constraints. FGS: ongoing user-visible work running now.', { lessonId: 'system-background-work', tags: ['background'] }),
  card('fc-s-06', 'android-system', 'What does Paging\'s RemoteMediator do?', 'Loads network pages into the DB so the DB-backed PagingSource is the single source of truth.', { lessonId: 'system-data-stack', tags: ['paging'], difficulty: 'hard' }),

  // ── Performance ───────────────────────────────────────────────────────────
  card('fc-p-01', 'performance', 'What is a Baseline Profile?', 'A list of hot classes/methods shipped with the app so ART AOT-compiles them at install.', { lessonId: 'performance-startup-baseline', tags: ['startup'] }),
  card('fc-p-02', 'performance', 'Frame budget at 60 Hz?', '~16.6 ms per frame, shared between UI thread and RenderThread work.', { lessonId: 'performance-profiling-jank', tags: ['jank'], difficulty: 'easy' }),
  card('fc-p-03', 'performance', 'Why benchmark release builds?', 'Debug builds disable optimizations, add debug checks, and lack R8/AOT — results are not representative.', { lessonId: 'performance-profiling-jank', tags: ['profiling'] }),
  card('fc-p-04', 'performance', 'Macrobenchmark metric for scroll smoothness?', 'FrameTimingMetric (frame durations/overrun).', { lessonId: 'performance-startup-baseline', tags: ['benchmark'] }),
  card('fc-p-05', 'performance', 'What is onTrimMemory used for?', 'Releasing caches when the system signals memory pressure or the UI is hidden.', { lessonId: 'performance-memory-network-recomposition', tags: ['memory'] }),

  // ── CI/CD ─────────────────────────────────────────────────────────────────
  card('fc-ci-01', 'cicd', 'Build variant = ?', 'Build type × product flavor(s).', { lessonId: 'cicd-gradle-variants-r8', tags: ['gradle'], difficulty: 'easy' }),
  card('fc-ci-02', 'cicd', 'What does R8 do?', 'Shrinks, optimizes and obfuscates code and resources; needs keep rules for reflection; outputs mapping.txt.', { lessonId: 'cicd-gradle-variants-r8', tags: ['r8'] }),
  card('fc-ci-03', 'cicd', 'APK vs AAB?', 'AAB is a publishing format; Play generates device-specific split APKs from it. APK is the installable package.', { lessonId: 'cicd-play-release', tags: ['play'], difficulty: 'easy' }),
  card('fc-ci-04', 'cicd', 'How to roll back a bad Play release?', 'Halt the staged rollout and ship a hotfix with a higher versionCode; use remote kill switches.', { lessonId: 'cicd-play-release', tags: ['release'] }),
  card('fc-ci-05', 'cicd', 'Where should signing secrets live?', 'CI secrets / environment variables / secure keystore storage — never in the repository.', { lessonId: 'cicd-gradle-variants-r8', tags: ['security'], difficulty: 'easy' }),

  // ── Leadership ────────────────────────────────────────────────────────────
  card('fc-l-01', 'leadership', 'STAR stands for?', 'Situation, Task, Action, Result.', { lessonId: 'leadership-agile-debt-people', tags: ['behavioral'], difficulty: 'easy' }),
  card('fc-l-02', 'leadership', 'One-way vs two-way door decisions?', 'One-way: hard to reverse, deserve careful analysis. Two-way: reversible, decide quickly.', { lessonId: 'leadership-decisions-reviews', tags: ['decisions'] }),
  card('fc-l-03', 'leadership', 'Scrum vs Kanban?', 'Scrum: fixed sprints, roles, ceremonies. Kanban: continuous flow with WIP limits and cycle-time focus.', { lessonId: 'leadership-agile-debt-people', tags: ['agile'], difficulty: 'easy' }),
  card('fc-l-04', 'leadership', 'How to get tech debt prioritized?', 'Quantify business impact (incidents, lead time, crash rate), propose incremental options, tie to roadmap work.', { lessonId: 'leadership-agile-debt-people', tags: ['tech-debt'] }),
  card('fc-l-05', 'leadership', 'What should humans focus on in code review?', 'Correctness, design, tests, security, readability — automate style.', { lessonId: 'leadership-decisions-reviews', tags: ['code-review'], difficulty: 'easy' }),

  // ── Wear & Auto ───────────────────────────────────────────────────────────
  card('fc-w-01', 'wearables-auto', 'DataClient vs MessageClient?', 'DataClient: persisted, synced DataItems. MessageClient: transient messages to connected nodes.', { lessonId: 'wear-os-fundamentals', tags: ['wear'] }),
  card('fc-w-02', 'wearables-auto', 'Android Auto vs Automotive OS?', 'Auto projects phone apps to the car display; AAOS runs Android natively in the car.', { lessonId: 'automotive-fundamentals', tags: ['auto'], difficulty: 'easy' }),
  card('fc-w-03', 'wearables-auto', 'Why templates in the Car App Library?', 'The host renders them and enforces driver-distraction limits consistently.', { lessonId: 'automotive-fundamentals', tags: ['auto'] }),
  card('fc-w-04', 'wearables-auto', 'What are Tiles built with?', 'ProtoLayout templates rendered by the system (not arbitrary Compose UI).', { lessonId: 'wear-os-fundamentals', tags: ['wear'], difficulty: 'hard' }),

  // ── Algorithms ────────────────────────────────────────────────────────────
  card('fc-al-01', 'algorithms', 'Average complexity of HashMap get/put?', 'O(1) average; degrades with poor hashing (O(log n) with treeified buckets).', { lessonId: 'algo-bigo-arrays-hashmaps', tags: ['hashmap'], difficulty: 'easy' }),
  card('fc-al-02', 'algorithms', 'When does sliding window apply?', 'Contiguous subarray/substring problems where the window condition updates incrementally.', { lessonId: 'algo-two-pointers-window-binary', tags: ['patterns'] }),
  card('fc-al-03', 'algorithms', 'Binary search midpoint without overflow?', 'mid = lo + (hi - lo) / 2', { lessonId: 'algo-two-pointers-window-binary', tags: ['binary-search'], difficulty: 'easy' }),
  card('fc-al-04', 'algorithms', 'Detect a linked list cycle in O(1) space?', 'Floyd\'s fast/slow pointers — they meet iff a cycle exists.', { lessonId: 'algo-stacks-queues-lists', tags: ['linked-list'] }),
  card('fc-al-05', 'algorithms', 'BFS vs DFS use cases?', 'BFS: shortest path in unweighted graphs, level order. DFS: connectivity, cycle detection, topological sort.', { lessonId: 'algo-trees-recursion-graphs-dp', tags: ['graphs'] }),
  card('fc-al-06', 'algorithms', 'Two signals that a problem needs DP?', 'Optimal substructure and overlapping subproblems.', { lessonId: 'algo-trees-recursion-graphs-dp', tags: ['dp'] }),
]

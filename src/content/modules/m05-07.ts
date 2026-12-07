import type { Module } from '../types'

export const diModule: Module = {
  id: 'di',
  number: 5,
  title: 'Dependency Injection',
  short: 'DI',
  description:
    'Why and how to inject dependencies: constructor vs field injection, dependency graphs, Dagger and Hilt components and scopes, @Provides vs @Binds, Koin as a service-locator-style alternative, cycles, and DI across feature modules.',
  difficulty: 'Intermediate',
  estimatedHours: 6,
  objectives: [
    'Explain DI benefits: testability, decoupling, lifecycle management.',
    'Configure Hilt modules, components and scopes correctly.',
    'Compare Dagger/Hilt (compile-time) with Koin (runtime) honestly.',
    'Structure DI in multi-module apps.',
  ],
  syllabus: [
    'Dependency injection concepts', 'Constructor injection', 'Field injection', 'Dependency graphs', 'Dagger', 'Hilt',
    'Koin', 'Provides and Binds', 'Scopes', 'Singleton', 'Factory', 'Circular dependencies', 'DI in modular architectures',
  ],
  exercises: [
    'Hand-write a manual DI container for a 3-screen app, then migrate it to Hilt.',
    'Break a circular dependency between AuthRepository and ApiClient.',
  ],
  lessons: [
    {
      id: 'di-concepts-manual',
      moduleId: 'di',
      title: 'DI Concepts, Constructor vs Field Injection & Graphs',
      subtopics: ['Dependency injection concepts', 'Constructor injection', 'Field injection', 'Dependency graphs', 'Circular dependencies'],
      minutes: 30,
      depth: 'core',
      objectives: ['Define DI and service location.', 'Prefer constructor injection and know when field injection is needed.', 'Read a dependency graph and spot cycles.'],
      concept: `**Dependency injection** means a class receives its collaborators instead of creating them. The **composition root** (Application/DI framework) builds the **dependency graph**.

- **Constructor injection** — dependencies are explicit, immutable (\`val\`), and the object is always fully initialized. Preferred.
- **Field injection** — needed for classes instantiated by the framework (Activities, Fragments, Services) where you don't control the constructor. Fields are \`lateinit\`.
- **Service locator** — classes *ask* a registry for dependencies (\`get<Repo>()\`). Simpler, but dependencies become hidden and errors appear at runtime.

A **circular dependency** (A needs B, B needs A) usually signals a design problem; break it by extracting a third abstraction, or deferring with \`Provider<T>\`/\`Lazy<T>\`.`,
      whyItMatters: `DI is the mechanism that makes Dependency Inversion practical: you can pass fakes in tests and swap implementations per build type without touching business code.`,
      examples: [
        {
          title: 'Manual DI container (no framework)',
          runnable: true,
          code: `interface Api { fun fetch(): String }
class RealApi : Api { override fun fetch() = "data from network" }
class Repository(private val api: Api) { fun load() = api.fetch().uppercase() }
class Presenter(private val repo: Repository) { fun render() = "UI: \${repo.load()}" }

// Composition root
class AppContainer(api: Api = RealApi()) {
    private val repository by lazy { Repository(api) } // singleton within container
    fun presenter() = Presenter(repository)             // factory: new per call
}

fun main() {
    println(AppContainer().presenter().render())
    val testContainer = AppContainer(api = object : Api { override fun fetch() = "fake" })
    println(testContainer.presenter().render())
}`,
        },
      ],
      mistakes: ['Instantiating dependencies inside classes (`val api = RetrofitApi()`).', 'Passing the whole container around (becomes a service locator).', 'Solving cycles with lateinit setters instead of redesigning.'],
      bestPractices: ['Constructor injection everywhere you control construction.', 'Keep the composition root at the app edge.', 'Depend on interfaces at architectural boundaries.'],
      seniorNotes: ['Manual DI is perfectly viable for small apps and libraries; frameworks pay off with scoping and many modules.', 'A cycle often means one class has two responsibilities — split it.'],
      interviewQA: [{ q: 'Constructor vs field injection?', a: 'Constructor injection makes dependencies explicit and immutable; field injection is for framework-created classes like Activities where you cannot control the constructor.' }],
      summary: ['DI = receive collaborators; the composition root builds the graph.', 'Prefer constructor injection.', 'Cycles indicate design issues.'],
      quiz: [
        { id: 'dic-q1', prompt: 'Why is field injection used in Activities?', options: ['It is faster', 'The framework instantiates Activities, so you cannot use their constructor', 'Constructor injection is deprecated', 'To support Compose'], correctIndex: 1, explanation: 'Android creates Activities reflectively with a no-arg constructor.' },
      ],
    },
    {
      id: 'di-dagger-hilt',
      moduleId: 'di',
      title: 'Dagger & Hilt: Components, Scopes, @Provides vs @Binds',
      subtopics: ['Dagger', 'Hilt', 'Provides and Binds', 'Scopes', 'Singleton', 'Factory'],
      minutes: 40,
      depth: 'core',
      objectives: ['Map Hilt components to Android lifecycles.', 'Choose @Binds vs @Provides.', 'Use scopes deliberately and avoid scope creep.'],
      concept: `**Dagger** generates the dependency graph at **compile time** (annotation processing/KSP), so missing bindings are build errors and there's no reflection at runtime. **Hilt** is Dagger with predefined Android **components** and less boilerplate.

| Component | Scope | Lifetime |
|---|---|---|
| SingletonComponent | @Singleton | Application |
| ActivityRetainedComponent | @ActivityRetainedScoped | Across config changes |
| ViewModelComponent | @ViewModelScoped | ViewModel |
| ActivityComponent | @ActivityScoped | Activity |
| FragmentComponent | @FragmentScoped | Fragment |

- **@Binds** (abstract) maps an interface to an implementation that has an \`@Inject\` constructor — no generated factory method body, more efficient.
- **@Provides** (concrete function) builds instances you can't annotate: Retrofit, Room, OkHttp, third-party classes.
- **Unscoped** bindings behave like a **factory**: new instance per injection. A scope annotation caches one instance per component.`,
      whyItMatters: `Hilt is the default DI on modern Android. Scoping mistakes cause memory leaks (Activity in a Singleton) or subtle bugs (state shared unexpectedly).`,
      examples: [
        {
          title: 'Hilt setup with @Binds and @Provides',
          runnable: false,
          code: `@HiltAndroidApp class App : Application()

@Module @InstallIn(SingletonComponent::class)
object NetworkModule {
    @Provides @Singleton
    fun okHttp(): OkHttpClient = OkHttpClient.Builder().callTimeout(15, TimeUnit.SECONDS).build()

    @Provides @Singleton
    fun retrofit(client: OkHttpClient): Retrofit = Retrofit.Builder()
        .baseUrl("https://api.example.com/").client(client)
        .addConverterFactory(Json.asConverterFactory("application/json".toMediaType())).build()

    @Provides fun ordersApi(retrofit: Retrofit): OrdersApi = retrofit.create()
}

@Module @InstallIn(SingletonComponent::class)
abstract class DataModule {
    @Binds @Singleton abstract fun orders(impl: OrdersRepositoryImpl): OrdersRepository
}

@HiltViewModel
class OrdersViewModel @Inject constructor(private val repo: OrdersRepository) : ViewModel()

@AndroidEntryPoint
class MainActivity : ComponentActivity() { @Inject lateinit var analytics: Analytics }`,
        },
        {
          title: 'Qualifiers for multiple bindings of the same type',
          runnable: false,
          code: `@Qualifier @Retention(AnnotationRetention.BINARY) annotation class IoDispatcher
@Qualifier @Retention(AnnotationRetention.BINARY) annotation class DefaultDispatcher

@Module @InstallIn(SingletonComponent::class)
object DispatchersModule {
    @Provides @IoDispatcher fun io(): CoroutineDispatcher = Dispatchers.IO
    @Provides @DefaultDispatcher fun default(): CoroutineDispatcher = Dispatchers.Default
}`,
        },
      ],
      diagram: {
        title: 'Hilt component hierarchy',
        mermaid: `flowchart TB
  S[SingletonComponent] --> AR[ActivityRetainedComponent]
  AR --> VM[ViewModelComponent]
  AR --> A[ActivityComponent]
  A --> F[FragmentComponent]
  A --> V[ViewComponent]
  S --> SV[ServiceComponent]`,
      },
      mistakes: ['Marking everything @Singleton "for performance" — retains memory and shares state.', 'Injecting Activity context into singletons (leak) — use @ApplicationContext.', 'Using @Provides where @Binds suffices.'],
      bestPractices: ['Scope only what must be shared or is expensive to create.', 'Use qualifiers for dispatchers and base URLs.', 'Replace modules in tests with @TestInstallIn or @UninstallModules + @BindValue.'],
      seniorNotes: ['KSP support in Dagger reduces build time vs kapt — migrate when possible.', 'Assisted injection (@AssistedInject) handles runtime parameters like IDs; for ViewModels prefer SavedStateHandle or Hilt\'s assisted ViewModel factories.'],
      interviewQA: [
        { q: '@Binds vs @Provides?', a: '@Binds maps an interface to an @Inject-constructed implementation (abstract, more efficient); @Provides constructs instances you cannot annotate, like builders and third-party types.' },
        { q: 'What does an unscoped binding mean?', a: 'A new instance is created for each injection request (factory behaviour).' },
      ],
      summary: ['Dagger = compile-time graph; Hilt = Android components + less boilerplate.', '@Binds for interfaces, @Provides for constructed instances.', 'Scopes cache per component lifetime; use sparingly.'],
      quiz: [
        { id: 'dih-q1', prompt: 'Which Hilt component survives configuration changes?', options: ['ActivityComponent', 'ActivityRetainedComponent', 'FragmentComponent', 'ViewComponent'], correctIndex: 1, explanation: 'ActivityRetainedComponent lives across configuration changes (backed by a ViewModel).' },
        { id: 'dih-q2', prompt: 'Retrofit instance creation belongs in…', options: ['@Binds', '@Provides', '@Inject constructor', '@EntryPoint'], correctIndex: 1, explanation: 'Retrofit is built via a builder — use @Provides.' },
      ],
    },
    {
      id: 'di-koin-modular',
      moduleId: 'di',
      title: 'Koin vs Hilt & DI in Modular Architectures',
      subtopics: ['Koin', 'DI in modular architectures', 'Dagger vs Hilt vs Koin'],
      minutes: 25,
      depth: 'core',
      objectives: ['Compare Koin and Hilt trade-offs.', 'Organize DI modules per feature.', 'Handle DI across dynamic feature modules.'],
      concept: `**Koin** is a lightweight Kotlin DSL that resolves dependencies at **runtime** (service-locator style internally, but you can still use constructor injection). No code generation → faster builds, simpler setup, **KMP support**; but missing definitions surface at runtime (mitigate with \`verify()\`/\`checkModules\` tests).

In **multi-module** apps, each feature/data module declares its own DI module (Hilt \`@InstallIn\` modules are aggregated automatically when the app depends on the module). Implementations stay \`internal\`; only interfaces are public, bound in that module.

**Dynamic feature modules** can't be seen by the app at compile time — Hilt requires Dagger components + \`@EntryPoint\` to pull dependencies from the app graph.`,
      whyItMatters: `Choosing a DI framework is a long-lived architectural decision. Interviewers expect a nuanced comparison, not "Hilt is better".`,
      examples: [
        {
          title: 'Koin module',
          runnable: false,
          code: `val dataModule = module {
    single<OkHttpClient> { OkHttpClient() }
    single<OrdersApi> { buildRetrofit(get()).create() }
    singleOf(::OrdersRepositoryImpl) bind OrdersRepository::class
    viewModelOf(::OrdersViewModel)
}

class App : Application() {
    override fun onCreate() {
        super.onCreate()
        startKoin { androidContext(this@App); modules(dataModule) }
    }
}`,
        },
      ],
      mistakes: ['Choosing Koin and skipping module verification tests.', 'Making implementations public in feature modules, letting other modules bypass interfaces.'],
      bestPractices: ['Keep DI modules next to the code they bind.', 'Verify Koin graphs in unit tests.', 'Use @EntryPoint for dynamic features with Hilt.'],
      seniorNotes: ['Build time vs runtime safety is the core trade-off; large teams often value compile-time guarantees.', 'Kotlin Multiplatform pushes many teams toward Koin or manual DI (or kotlin-inject).'],
      interviewQA: [{ q: 'Dagger vs Hilt vs Koin?', a: 'Dagger: compile-time, powerful, verbose. Hilt: Dagger with Android conventions and less boilerplate. Koin: runtime DSL, simple, KMP-friendly, errors at runtime and small resolution overhead.' }],
      summary: ['Koin: runtime, simple, KMP; Hilt: compile-time safety, Android integration.', 'Per-module DI with internal implementations.'],
      quiz: [{ id: 'dik-q1', prompt: 'When does Koin detect a missing dependency by default?', options: ['At compile time', 'At runtime when resolved (or in a verification test)', 'Never', 'During R8'], correctIndex: 1, explanation: 'Koin resolves at runtime; use module verification tests to catch issues early.' }],
    },
  ],
}

export const testingModule: Module = {
  id: 'testing',
  number: 6,
  title: 'Testing and Code Quality',
  short: 'Testing',
  description:
    'A pragmatic testing strategy for Android: the test pyramid, test doubles, MockK and Mockito, ViewModel/Flow/coroutine tests with Turbine, Compose and Espresso UI tests, coverage and accessibility checks.',
  difficulty: 'Intermediate',
  estimatedHours: 7,
  objectives: [
    'Design a balanced test suite (unit, integration, UI).',
    'Choose the right test double and avoid over-mocking.',
    'Write deterministic coroutine and Flow tests.',
    'Write Compose/Espresso UI tests and accessibility checks.',
  ],
  syllabus: [
    'Unit testing', 'Integration testing', 'UI testing', 'JUnit', 'MockK', 'Mockito', 'Turbine', 'Test doubles',
    'Mock vs Stub vs Fake vs Spy', 'ViewModel testing', 'Flow testing', 'Coroutine testing', 'Compose testing',
    'Espresso', 'Test coverage', 'Accessibility testing',
  ],
  exercises: ['Write a fake repository and a ViewModel test asserting Loading → Success.', 'Add accessibility checks to an Espresso suite.'],
  lessons: [
    {
      id: 'testing-strategy-doubles',
      moduleId: 'testing',
      title: 'Test Strategy, JUnit & Test Doubles',
      subtopics: ['Unit testing', 'Integration testing', 'UI testing', 'JUnit', 'Test doubles', 'Mock vs Stub vs Fake vs Spy', 'MockK', 'Mockito'],
      minutes: 35,
      depth: 'core',
      objectives: ['Explain the test pyramid for Android.', 'Distinguish dummy, stub, fake, mock and spy.', 'Use MockK idiomatically and prefer fakes where possible.'],
      concept: `**Test pyramid:** many fast **unit tests** (JVM, ms each), fewer **integration tests** (e.g. repository + in-memory Room, Robolectric), few **UI/E2E tests** (device/emulator, slow, flaky-prone).

**Test doubles** (Gerard Meszaros):
- **Dummy** — passed but never used.
- **Stub** — returns canned answers.
- **Fake** — working lightweight implementation (in-memory repository).
- **Mock** — pre-programmed with expectations; you **verify interactions**.
- **Spy** — wraps a real object, records calls, can partially stub.

**Prefer fakes** for your own interfaces (behaviour-based, refactor-friendly); use **mocks** for verifying interactions with collaborators you don't own or where the interaction *is* the behaviour (e.g. analytics event sent).

**MockK** is Kotlin-first: supports final classes, coroutines (\`coEvery\`, \`coVerify\`), objects, extension functions. **Mockito** (with mockito-kotlin) is the Java standard; final classes need the inline mock maker (default since Mockito 5).`,
      whyItMatters: `Over-mocked tests are brittle — they break on every refactor while catching few bugs. Seniors set the testing strategy and review test quality.`,
      examples: [
        {
          title: 'Fake vs mock (MockK)',
          runnable: false,
          code: `class FakeUserRepository : UserRepository {
    val users = mutableMapOf<String, User>()
    var failNext = false
    override suspend fun get(id: String): User =
        if (failNext) throw IOException("offline") else users.getValue(id)
}

class GreetingUseCaseTest {
    @Test fun \`greets existing user\`() = runTest {
        val repo = FakeUserRepository().apply { users["1"] = User("1", "Ana") }
        assertEquals("Hello, Ana", GreetingUseCase(repo)("1"))
    }

    @Test fun \`logs analytics once on purchase\`() = runTest {
        val analytics = mockk<Analytics>(relaxed = true)
        PurchaseUseCase(FakeOrders(), analytics).invoke("sku-1")
        verify(exactly = 1) { analytics.log("purchase", match { it["sku"] == "sku-1" }) }
    }
}`,
        },
      ],
      mistakes: ['Mocking data classes and value objects.', 'Verifying every interaction (tests mirror implementation).', 'Mocking types you don\'t own instead of wrapping them.'],
      bestPractices: ['Test behaviour, not implementation.', 'One reason to fail per test; Arrange-Act-Assert.', 'Keep fakes in a shared :core:testing module.'],
      seniorNotes: ['Flaky UI tests erode trust faster than missing tests; quarantine and fix.', 'Google\'s guidance favours fakes over mocks for app-internal dependencies.'],
      interviewQA: [{ q: 'Mock vs Fake?', a: 'A fake is a working simplified implementation used for state-based testing; a mock records interactions and is used to verify calls were made.' }],
      summary: ['Pyramid: many unit, some integration, few UI tests.', 'Prefer fakes; mock for interaction verification.'],
      quiz: [
        { id: 'tsd-q1', prompt: 'An in-memory implementation of a repository used in tests is a…', options: ['Mock', 'Stub', 'Fake', 'Dummy'], correctIndex: 2, explanation: 'Fakes have working (simplified) behaviour.' },
        { id: 'tsd-q2', prompt: 'Which MockK function stubs a suspend function?', options: ['every', 'coEvery', 'given', 'whenever'], correctIndex: 1, explanation: 'coEvery / coVerify handle suspend functions.' },
      ],
    },
    {
      id: 'testing-viewmodel-flow',
      moduleId: 'testing',
      title: 'ViewModel, Flow & Coroutine Testing with Turbine',
      subtopics: ['ViewModel testing', 'Flow testing', 'Coroutine testing', 'Turbine'],
      minutes: 35,
      depth: 'core',
      objectives: ['Replace Dispatchers.Main in tests.', 'Assert StateFlow emissions with Turbine.', 'Control virtual time.'],
      concept: `ViewModel tests run on the JVM. Steps:
1. Replace \`Dispatchers.Main\` with a \`TestDispatcher\` via a JUnit rule (\`Dispatchers.setMain\`).
2. Inject fakes for repositories and test dispatchers for IO/Default.
3. Use \`runTest\` and assert state; with **Turbine**, \`flow.test { awaitItem() }\` asserts emissions in order and fails on unexpected/unconsumed events.

Note on \`stateIn(WhileSubscribed)\`: the upstream is only active while collected — collect in the test (Turbine or \`backgroundScope.launch { vm.state.collect {} }\`) before asserting.`,
      whyItMatters: `ViewModels contain most presentation logic; deterministic tests here have the best cost/benefit of any test layer.`,
      examples: [
        {
          title: 'ViewModel test with Turbine',
          runnable: false,
          code: `@OptIn(ExperimentalCoroutinesApi::class)
class OrdersViewModelTest {
    @get:Rule val main = MainDispatcherRule()
    private val repo = FakeOrdersRepository()

    @Test fun \`emits Loading then Success\`() = runTest {
        val vm = OrdersViewModel(repo)
        vm.state.test {
            assertEquals(OrdersUiState.Loading, awaitItem())
            repo.emit(listOf(order("1")))
            assertEquals(OrdersUiState.Success(listOf(order("1"))), awaitItem())
        }
    }

    @Test fun \`refresh failure shows message\`() = runTest {
        repo.failRefresh = true
        val vm = OrdersViewModel(repo)
        backgroundScope.launch(UnconfinedTestDispatcher(testScheduler)) { vm.state.collect() }
        vm.refresh()
        advanceUntilIdle()
        assertEquals("Couldn't refresh", vm.state.value.message)
    }
}`,
        },
      ],
      mistakes: ['Forgetting setMain → crash on viewModelScope.', 'Asserting on stateIn value without an active collector.', 'Using real delays/Thread.sleep in tests.'],
      bestPractices: ['Share one TestCoroutineScheduler across dispatchers in a test.', 'Use Turbine for sequences, `.value` for final state.', 'Name tests by behaviour.'],
      seniorNotes: ['StandardTestDispatcher reveals ordering bugs that Unconfined hides; use it by default.'],
      interviewQA: [{ q: 'How do you test a ViewModel that uses viewModelScope?', a: 'Set Dispatchers.Main to a TestDispatcher (JUnit rule), inject fakes, run in runTest, collect the state (Turbine) and control virtual time.' }],
      summary: ['setMain + runTest + injected dispatchers + Turbine.', 'Collect stateIn flows before asserting.'],
      quiz: [{ id: 'tvf-q1', prompt: 'What does `advanceUntilIdle()` do?', options: ['Sleeps the thread', 'Runs all pending coroutines, advancing virtual time', 'Cancels coroutines', 'Resets Main'], correctIndex: 1, explanation: 'It drains the scheduler including delayed tasks using virtual time.' }],
    },
    {
      id: 'testing-ui-coverage-a11y',
      moduleId: 'testing',
      title: 'Compose & Espresso UI Tests, Coverage & Accessibility',
      subtopics: ['Compose testing', 'Espresso', 'Test coverage', 'Accessibility testing'],
      minutes: 30,
      depth: 'core',
      objectives: ['Write Espresso and Compose UI tests.', 'Interpret coverage correctly.', 'Automate accessibility checks.'],
      concept: `**Espresso** (View system) synchronizes with the main looper and idling resources: \`onView(withId(R.id.login)).perform(click()).check(matches(isDisplayed()))\`. **Compose tests** use the semantics tree and synchronize with recomposition and animations automatically. They interoperate: \`createAndroidComposeRule<MainActivity>()\` supports both.

**Coverage** (JaCoCo/Kover) measures executed lines/branches — a *negative* indicator (untested code) more than a positive one. 100% coverage with weak assertions is worthless.

**Accessibility testing:** \`AccessibilityChecks.enable()\` in Espresso runs ATF checks (touch target size, contrast, labels) on every action; for Compose, verify \`contentDescription\`, roles and merged semantics; manually test with TalkBack and font scaling.`,
      whyItMatters: `UI tests protect critical user journeys (login, checkout); accessibility is a legal and quality requirement in many markets.`,
      examples: [
        {
          title: 'Espresso with accessibility checks',
          runnable: false,
          code: `@RunWith(AndroidJUnit4::class)
class LoginTest {
    @get:Rule val rule = ActivityScenarioRule(LoginActivity::class.java)
    init { AccessibilityChecks.enable().setRunChecksFromRootView(true) }

    @Test fun invalidEmailShowsError() {
        onView(withId(R.id.email)).perform(typeText("nope"), closeSoftKeyboard())
        onView(withId(R.id.submit)).perform(click())
        onView(withText(R.string.error_email)).check(matches(isDisplayed()))
    }
}`,
        },
      ],
      mistakes: ['Thread.sleep in UI tests instead of idling resources.', 'Chasing coverage percentages.', 'Testing UI details that change frequently (exact copy) instead of behaviour.'],
      bestPractices: ['Keep UI tests for critical journeys; run on CI with emulators or device farms.', 'Use test tags sparingly but consistently.', 'Gate PRs on coverage *delta* rather than absolute numbers.'],
      seniorNotes: ['Screenshot tests (Paparazzi, Roborazzi) catch visual regressions cheaply on the JVM.'],
      interviewQA: [{ q: 'Is 100% coverage a good goal?', a: 'No — coverage shows what code ran, not that behaviour was verified. Focus on meaningful assertions for critical logic; use coverage to find gaps.' }],
      summary: ['Espresso for Views, Compose rules for Compose — both sync automatically.', 'Coverage finds gaps, doesn\'t prove quality.', 'Automate accessibility checks.'],
      quiz: [{ id: 'tua-q1', prompt: 'What does Compose testing use to locate elements?', options: ['View IDs', 'The semantics tree', 'XPath', 'Pixel coordinates'], correctIndex: 1, explanation: 'Finders match semantics nodes (text, tags, content descriptions).' }],
    },
  ],
}

export const androidSystemModule: Module = {
  id: 'android-system',
  number: 7,
  title: 'Android System and Advanced Development',
  short: 'Android System',
  description:
    'The platform underneath your code: lifecycles, configuration changes and process death, memory and GC, leaks, ANRs, cold start, background work with WorkManager and services, broadcasts, and the data stack — Room, Retrofit/OkHttp, offline-first, caching and pagination.',
  difficulty: 'Advanced',
  estimatedHours: 10,
  objectives: [
    'Handle lifecycle, configuration changes and process death correctly.',
    'Diagnose memory leaks and ANRs.',
    'Choose the right background execution API.',
    'Build a robust networking and persistence stack with caching and paging.',
  ],
  syllabus: [
    'Activity lifecycle', 'Fragment lifecycle', 'Process death', 'Configuration changes', 'Memory management',
    'Garbage collection', 'Memory leaks', 'ANR', 'Cold start', 'Background processing', 'WorkManager', 'Services',
    'Broadcast receivers', 'Room', 'Retrofit', 'OkHttp', 'Offline-first architecture', 'Caching', 'Pagination',
  ],
  exercises: ['Reproduce process death with `adb shell am kill` and fix lost state.', 'Implement a periodic sync with WorkManager constraints and backoff.'],
  lessons: [
    {
      id: 'system-lifecycle-process-death',
      moduleId: 'android-system',
      title: 'Lifecycles, Configuration Changes & Process Death',
      subtopics: ['Activity lifecycle', 'Fragment lifecycle', 'Process death', 'Configuration changes'],
      minutes: 35,
      depth: 'core',
      objectives: ['Trace Activity/Fragment lifecycle callbacks.', 'Distinguish config change from process death.', 'Persist state with SavedStateHandle.'],
      concept: `**Activity lifecycle:** onCreate → onStart (visible) → onResume (foreground, interactive) → onPause → onStop (not visible) → onDestroy. **Fragments** add view lifecycle: onCreateView → onViewCreated → onDestroyView — the Fragment can outlive its view (back stack), so observe with \`viewLifecycleOwner\`.

**Configuration change** (rotation, locale, dark mode, window resize): the Activity is destroyed and recreated; **ViewModels survive**, saved instance state survives.

**Process death:** when the app is in the background, the OS may kill the process to reclaim memory. On return, Android recreates the Activity **with the saved Bundle**, but **ViewModels and in-memory singletons are gone**. Use \`SavedStateHandle\`/\`rememberSaveable\` for small UI state and persistent storage for data.

Test it: background the app, then \`adb shell am kill <package>\`, and return via recents.`,
      whyItMatters: `"User filled a long form, took a call, came back to an empty screen" — a process-death bug. Seniors are expected to design for it from day one.`,
      examples: [
        {
          title: 'SavedStateHandle in a ViewModel',
          runnable: false,
          code: `@HiltViewModel
class SearchViewModel @Inject constructor(private val handle: SavedStateHandle, repo: SearchRepository) : ViewModel() {
    val query: StateFlow<String> = handle.getStateFlow(KEY_QUERY, "")
    fun onQueryChange(q: String) { handle[KEY_QUERY] = q } // survives process death
    private companion object { const val KEY_QUERY = "query" }
}`,
        },
      ],
      diagram: {
        title: 'What survives what',
        mermaid: `flowchart LR
  CC[Config change] --> VM[ViewModel ✅]
  CC --> SS[Saved state Bundle ✅]
  PD[Process death] --> VM2[ViewModel ❌]
  PD --> SS2[Saved state Bundle ✅]
  PD --> DB[Disk: Room/DataStore ✅]`,
      },
      mistakes: ['Observing LiveData/Flow with the Fragment as owner instead of viewLifecycleOwner (duplicate observers, leaks).', 'Assuming singletons keep data after returning to the app.', 'Putting large data into the saved Bundle (TransactionTooLargeException ~1MB shared).'],
      bestPractices: ['Collect flows with repeatOnLifecycle(STARTED).', 'Save only identifiers/inputs in saved state; reload data from repositories.', 'Use "Don\'t keep activities" developer option and am kill in QA.'],
      seniorNotes: ['Since Android 10+ and multi-window, onResume ≠ "the only focused app"; use onTopResumedActivityChanged when exclusivity matters.', 'Handling config changes manually via `android:configChanges` is a last resort (e.g. video players).'],
      interviewQA: [{ q: 'Does a ViewModel survive process death?', a: 'No. It survives configuration changes only. Use SavedStateHandle for small state and persistent storage for data.' }],
      summary: ['Config change: ViewModel + saved state survive.', 'Process death: only saved state and disk survive.', 'Use viewLifecycleOwner for Fragment UI observation.'],
      quiz: [
        { id: 'slp-q1', prompt: 'Which callback means the Activity is visible but may not be interactive?', options: ['onCreate', 'onStart', 'onResume', 'onDestroy'], correctIndex: 1, explanation: 'onStart = visible; onResume = foreground & interactive.' },
        { id: 'slp-q2', prompt: 'How can you simulate process death?', options: ['Rotate the device', 'Background the app and run `adb shell am kill <package>`', 'Press back', 'Clear app data'], correctIndex: 1, explanation: 'am kill only kills background processes, mimicking low-memory kills.' },
      ],
    },
    {
      id: 'system-memory-anr-startup',
      moduleId: 'android-system',
      title: 'Memory, GC, Leaks, ANRs & Cold Start',
      subtopics: ['Memory management', 'Garbage collection', 'Memory leaks', 'ANR', 'Cold start'],
      minutes: 35,
      depth: 'core',
      objectives: ['Explain ART GC basics and common leak patterns.', 'Diagnose ANRs.', 'Understand cold/warm/hot start.'],
      concept: `**ART** uses a concurrent, generational, compacting garbage collector; objects reachable from **GC roots** (static fields, thread stacks, JNI refs) are kept. A **leak** is an object that's no longer needed but still reachable — classic examples: static references to Activity/View, long-lived listeners/callbacks, inner classes/lambdas capturing an Activity passed to a longer-lived object, coroutines in GlobalScope. Detect with **LeakCanary** and the Memory Profiler (heap dumps).

**ANR** (Application Not Responding): input event not handled within **5 s**, BroadcastReceiver not finished within ~10 s (foreground), service start timeouts, etc. Causes: disk/network on main thread, lock contention, long binder calls, heavy work in onCreate. Diagnose with ANR traces (\`/data/anr\`), Play Console vitals and StrictMode.

**Startup types:** **cold** (process created: Application.onCreate + first Activity), **warm** (process alive, Activity recreated), **hot** (Activity brought to front). Measure TTID (time to initial display) and TTFD (\`reportFullyDrawn()\`).`,
      whyItMatters: `Crash-free and ANR-free rates are Play Store vitals that affect ranking; the bad-behaviour threshold for user-perceived ANR rate is 0.47%.`,
      examples: [
        {
          title: 'A leak and its fix',
          runnable: false,
          code: `// ❌ Singleton holds an Activity forever
object LocationTracker { var listener: ((Location) -> Unit)? = null }
class MapActivity : AppCompatActivity() {
    override fun onStart() { super.onStart(); LocationTracker.listener = { updateMap(it) } } // captures Activity
}

// ✅ Register/unregister with lifecycle, or expose a Flow collected with repeatOnLifecycle
class MapActivity2 : AppCompatActivity() {
    override fun onStart() { super.onStart(); LocationTracker.listener = ::updateMap }
    override fun onStop() { LocationTracker.listener = null; super.onStop() }
    private fun updateMap(l: Location) { /* ... */ }
}`,
        },
        {
          title: 'StrictMode in debug builds',
          runnable: false,
          code: `if (BuildConfig.DEBUG) {
    StrictMode.setThreadPolicy(StrictMode.ThreadPolicy.Builder().detectDiskReads().detectDiskWrites().detectNetwork().penaltyLog().build())
    StrictMode.setVmPolicy(StrictMode.VmPolicy.Builder().detectLeakedClosableObjects().detectActivityLeaks().penaltyLog().build())
}`,
        },
      ],
      mistakes: ['Initializing many SDKs synchronously in Application.onCreate.', 'Using SharedPreferences.commit() on main thread.', 'Ignoring LeakCanary reports in debug.'],
      bestPractices: ['Lazy/async SDK initialization (App Startup, on-demand).', 'Baseline Profiles for startup.', 'StrictMode + LeakCanary in debug, vitals monitoring in production.'],
      seniorNotes: ['The ANR rate in Play vitals counts user-perceived ANRs; background ANRs matter less to ranking but still indicate problems.', 'Large heap (`largeHeap`) hides problems rather than fixing them.'],
      interviewQA: [{ q: 'What causes ANRs and how do you find them?', a: 'Blocking the main thread (I/O, locks, heavy computation, slow binder calls) beyond timeouts; diagnose with ANR traces, Play vitals, StrictMode and profiling.' }],
      summary: ['Leaks = unwanted reachability from GC roots.', 'ANR = main thread blocked past timeouts.', 'Optimize cold start: defer init, baseline profiles.'],
      quiz: [{ id: 'sma-q1', prompt: 'Input dispatch ANR timeout is…', options: ['1 s', '5 s', '30 s', '60 s'], correctIndex: 1, explanation: 'An input event not handled within 5 seconds triggers an ANR.' }],
    },
    {
      id: 'system-background-work',
      moduleId: 'android-system',
      title: 'Background Processing: WorkManager, Services & Broadcasts',
      subtopics: ['Background processing', 'WorkManager', 'Services', 'Broadcast receivers'],
      minutes: 35,
      depth: 'core',
      objectives: ['Choose between coroutines, WorkManager and foreground services.', 'Configure WorkManager constraints, backoff and chaining.', 'Know modern broadcast and service restrictions.'],
      concept: `Choose by **guarantee needed**:
- **Immediate, tied to UI** → coroutines in viewModelScope.
- **Deferrable, must complete even if the app exits/reboots** → **WorkManager** (persisted, respects Doze, constraints like network/charging, retries with backoff, chaining, unique work, expedited jobs).
- **User-visible ongoing task** (music, navigation, active workout, call) → **foreground service** with a notification and a declared \`foregroundServiceType\` (Android 14+).
- **Exact time** → AlarmManager (exact alarms need permission on Android 12+/13+).

**Broadcast receivers:** most implicit broadcasts can't be registered in the manifest since Android 8; register dynamically. Android 14 requires specifying \`RECEIVER_EXPORTED\`/\`NOT_EXPORTED\` for context-registered receivers.`,
      whyItMatters: `Background restrictions tightened in nearly every Android release; using the wrong API leads to crashes (ForegroundServiceStartNotAllowedException) or work silently never running.`,
      examples: [
        {
          title: 'Periodic sync with WorkManager',
          runnable: false,
          code: `@HiltWorker
class SyncWorker @AssistedInject constructor(
    @Assisted ctx: Context, @Assisted params: WorkerParameters,
    private val repo: SyncRepository,
) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result = try {
        repo.pushPendingChanges(); repo.pullUpdates(); Result.success()
    } catch (e: IOException) {
        if (runAttemptCount < 5) Result.retry() else Result.failure()
    }
}

val request = PeriodicWorkRequestBuilder<SyncWorker>(6, TimeUnit.HOURS)
    .setConstraints(Constraints(requiredNetworkType = NetworkType.UNMETERED, requiresBatteryNotLow = true))
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
    .build()
WorkManager.getInstance(context).enqueueUniquePeriodicWork("sync", ExistingPeriodicWorkPolicy.KEEP, request)`,
        },
      ],
      mistakes: ['Using WorkManager for work that must happen immediately while the user waits.', 'Starting foreground services from background on Android 12+ without an allowed exemption.', 'Non-unique enqueue causing duplicated periodic work.'],
      bestPractices: ['Make workers idempotent.', 'Use unique work names and KEEP/UPDATE policies.', 'Observe WorkInfo for UI progress.'],
      seniorNotes: ['Minimum periodic interval is 15 minutes; exact timing is not guaranteed.', 'Expedited work runs ASAP subject to quotas; on older APIs it uses a foreground service.'],
      interviewQA: [{ q: 'WorkManager vs foreground service?', a: 'WorkManager for deferrable, guaranteed work with constraints that may run later; foreground service for ongoing, user-visible work that must run now.' }],
      summary: ['Coroutines for UI-bound, WorkManager for guaranteed deferrable, FGS for user-visible ongoing work.', 'Respect modern background restrictions.'],
      quiz: [{ id: 'sbw-q1', prompt: 'Minimum interval for PeriodicWorkRequest?', options: ['1 minute', '5 minutes', '15 minutes', '1 hour'], correctIndex: 2, explanation: 'PeriodicWorkRequest has a 15-minute minimum interval.' }],
    },
    {
      id: 'system-data-stack',
      moduleId: 'android-system',
      title: 'Room, Retrofit, OkHttp, Caching, Offline-first & Pagination',
      subtopics: ['Room', 'Retrofit', 'OkHttp', 'Offline-first architecture', 'Caching', 'Pagination'],
      minutes: 40,
      depth: 'core',
      objectives: ['Build Room entities/DAOs with Flow and transactions.', 'Configure Retrofit/OkHttp with interceptors and caching.', 'Use Paging 3 with RemoteMediator for offline-first lists.'],
      concept: `**Room** wraps SQLite with compile-time verified queries, \`Flow\` observation, suspend DAOs, migrations and \`withTransaction\`. **Retrofit** turns HTTP APIs into Kotlin interfaces with suspend functions; **OkHttp** handles connection pooling, HTTP/2, interceptors (auth headers, logging), authenticators (token refresh on 401) and an HTTP **disk cache** honouring Cache-Control/ETag.

**Paging 3**: \`PagingSource\` loads pages; \`Pager\` produces \`Flow<PagingData<T>>\`; \`cachedIn(viewModelScope)\` survives config changes; \`RemoteMediator\` fetches from network into Room so the **DB is the single source** for paged lists (offline-first).`,
      whyItMatters: `Nearly every app's data stack is Room + Retrofit/OkHttp; correctness here (auth refresh races, caching, migrations) is what separates senior implementations.`,
      examples: [
        {
          title: 'Room DAO + OkHttp authenticator',
          runnable: false,
          code: `@Dao interface ArticleDao {
    @Query("SELECT * FROM articles ORDER BY publishedAt DESC") fun observeAll(): Flow<List<ArticleEntity>>
    @Upsert suspend fun upsertAll(items: List<ArticleEntity>)
    @Query("SELECT * FROM articles ORDER BY publishedAt DESC") fun pagingSource(): PagingSource<Int, ArticleEntity>
}

class TokenAuthenticator(private val tokens: TokenStore, private val authApi: AuthApi) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? = synchronized(this) {
        if (responseCount(response) >= 2) return null // give up
        val current = tokens.access
        val sentToken = response.request.header("Authorization")?.removePrefix("Bearer ")
        val fresh = if (sentToken != current) current else runBlocking { authApi.refresh(tokens.refresh) }.also { tokens.access = it }
        response.request.newBuilder().header("Authorization", "Bearer $fresh").build()
    }
    private fun responseCount(r: Response): Int = generateSequence(r) { it.priorResponse }.count()
}`,
          note: 'Authenticator runs on an OkHttp background thread, which is why runBlocking is acceptable there.',
        },
      ],
      mistakes: ['Destructive migrations in production (data loss).', 'Multiple concurrent token refreshes (no synchronization).', 'Logging full bodies with HttpLoggingInterceptor in release (PII leak).'],
      bestPractices: ['Export Room schemas and test migrations with MigrationTestHelper.', 'Single shared OkHttpClient.', 'Use RemoteMediator + Room for offline-first paging.'],
      seniorNotes: ['Certificate pinning increases security but requires a rotation plan (backup pins) to avoid bricking clients.', 'Use ETags/conditional requests to save bandwidth for large, rarely changing resources.'],
      interviewQA: [{ q: 'How do you avoid concurrent token refreshes?', a: 'Synchronize refresh in an OkHttp Authenticator (or a Mutex in a repository), compare the failed request\'s token with the current one, and only refresh if still stale.' }],
      summary: ['Room (SSOT) + Retrofit/OkHttp (network) + Paging 3 (RemoteMediator).', 'Synchronize auth refresh; test migrations.'],
      quiz: [{ id: 'sds-q1', prompt: 'What does `cachedIn(viewModelScope)` do for PagingData?', options: ['Saves to disk', 'Shares and caches loaded pages across collectors and config changes', 'Prefetches all pages', 'Enables RemoteMediator'], correctIndex: 1, explanation: 'It caches the PagingData stream in the scope so recollection does not reload.' }],
    },
  ],
}

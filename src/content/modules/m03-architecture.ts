import type { Module } from '../types'

export const architectureModule: Module = {
  id: 'architecture',
  number: 3,
  title: 'Android Architecture',
  short: 'Architecture',
  description:
    'How production Android apps are structured: layers and their responsibilities, unidirectional data flow, MVVM vs MVI, Clean Architecture with use cases and repositories, offline-first data layers, modularization strategies and — crucially for a senior — the trade-offs behind each choice.',
  difficulty: 'Advanced',
  estimatedHours: 10,
  objectives: [
    'Describe the UI, domain and data layers and what belongs in each.',
    'Implement unidirectional data flow with immutable UI state.',
    'Compare MVVM and MVI and choose based on screen complexity.',
    'Apply Clean Architecture without over-engineering.',
    'Design a repository with a single source of truth.',
    'Plan a feature-based multi-module structure with clear dependency rules.',
  ],
  syllabus: [
    'Android application architecture', 'MVVM', 'MVI', 'Clean Architecture', 'SOLID', 'Repository Pattern',
    'Use Cases', 'Dependency inversion', 'Separation of concerns', 'Unidirectional Data Flow', 'Modularization',
    'Feature-based architecture', 'Multi-module applications', 'Dependency management', 'Architecture trade-offs',
  ],
  exercises: [
    'Refactor a screen with booleans (isLoading/isError) to a single immutable UiState with UDF.',
    'Write an MVI reducer for a checkout screen and unit test it without Android dependencies.',
    'Draw a module graph for a 4-feature app and justify each dependency.',
  ],
  lessons: [
    {
      id: 'architecture-layers-udf',
      moduleId: 'architecture',
      title: 'App Architecture, Separation of Concerns & UDF',
      subtopics: ['Android application architecture', 'Separation of concerns', 'Unidirectional Data Flow'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Name the recommended layers and their responsibilities.',
        'Explain why Android components should not own data or business logic.',
        'Implement Unidirectional Data Flow: state down, events up.',
      ],
      concept: `Android app components (Activities, Fragments, Services) are **entry points managed by the OS** — they can be destroyed at any time (configuration change, process death, low memory). Therefore they must **not** be the owners of data or business logic.

The recommended architecture has:
- **UI layer** — UI elements (Compose/Views) + **state holders** (ViewModels) that expose UI state and process user events.
- **Domain layer (optional)** — use cases encapsulating reusable business logic.
- **Data layer** — repositories exposing data to the rest of the app, coordinating data sources (network, database, DataStore, sensors).

**Unidirectional Data Flow (UDF):** state flows **down** (ViewModel → UI), events flow **up** (UI → ViewModel). The UI is a function of state: \`UI = f(state)\`. The ViewModel is the single owner that mutates state.`,
      whyItMatters: `UDF and layering make behaviour predictable and testable: every UI change has a single traceable cause, the ViewModel can be unit tested on the JVM, and data survives configuration changes. It is the baseline expectation at any senior interview.`,
      breakdown: `**Principles**
1. *Separation of concerns* — UI classes contain only UI and OS-interaction logic.
2. *Drive UI from data models* — preferably persistent ones (survive process death, work offline).
3. *Single source of truth (SSOT)* — each data type has one owner that is allowed to modify it.
4. *UDF* — state down, events up.

**UI state production:** \`events → ViewModel → (repository/use case) → new immutable state → UI\`.`,
      examples: [
        {
          title: 'UDF in plain Kotlin (testable on the JVM)',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

data class TodoUiState(val items: List<String> = emptyList(), val input: String = "", val error: String? = null)

sealed interface TodoEvent {
    data class InputChanged(val text: String) : TodoEvent
    data object AddClicked : TodoEvent
}

class TodoStateHolder {
    private val _state = MutableStateFlow(TodoUiState())
    val state: StateFlow<TodoUiState> = _state.asStateFlow()

    fun onEvent(e: TodoEvent) = _state.update { s ->
        when (e) {
            is TodoEvent.InputChanged -> s.copy(input = e.text, error = null)
            TodoEvent.AddClicked ->
                if (s.input.isBlank()) s.copy(error = "Title required")
                else s.copy(items = s.items + s.input.trim(), input = "")
        }
    }
}

fun main() = runBlocking {
    val holder = TodoStateHolder()
    holder.onEvent(TodoEvent.AddClicked)
    println(holder.state.value)
    holder.onEvent(TodoEvent.InputChanged("Review PR"))
    holder.onEvent(TodoEvent.AddClicked)
    println(holder.state.value)
}`,
        },
        {
          title: 'The Compose side: render state, send events',
          runnable: false,
          code: `@Composable
fun TodoRoute(vm: TodoViewModel = hiltViewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()
    TodoScreen(state = state, onEvent = vm::onEvent) // stateless screen
}

@Composable
fun TodoScreen(state: TodoUiState, onEvent: (TodoEvent) -> Unit) {
    Column {
        OutlinedTextField(
            value = state.input,
            onValueChange = { onEvent(TodoEvent.InputChanged(it)) },
            isError = state.error != null,
            supportingText = { state.error?.let { Text(it) } },
        )
        Button(onClick = { onEvent(TodoEvent.AddClicked) }) { Text("Add") }
        LazyColumn { items(state.items) { Text(it) } }
    }
}`,
        },
      ],
      diagram: {
        title: 'Recommended layering with UDF',
        mermaid: `flowchart TB
  subgraph UI[UI layer]
    C[Composables / Views] -- events --> VM[ViewModel]
    VM -- UiState --> C
  end
  subgraph DOMAIN[Domain layer - optional]
    UC[Use cases]
  end
  subgraph DATA[Data layer]
    R[Repositories] --> L[(Local: Room / DataStore)]
    R --> N[Remote: Retrofit]
  end
  VM --> UC --> R
  VM -.-> R`,
      },
      realWorld: {
        description:
          'A typical production feature: `ArticleScreen` (stateless) ← `ArticleViewModel` (StateFlow<ArticleUiState>) ← `GetArticleWithAuthorUseCase` ← `ArticleRepository` + `AuthorRepository` ← Room + Retrofit. Only the repository knows the network exists.',
      },
      mistakes: [
        'Holding data in Activities/Fragments (lost on configuration change or process death).',
        'Passing Context/View references into ViewModels (leaks, untestable).',
        'Multiple sources mutating the same state (two-way bindings, UI writing to repositories directly).',
        'Exposing many separate LiveData/StateFlows that can become inconsistent instead of one UiState.',
      ],
      bestPractices: [
        'Expose one immutable UiState per screen (or a few cohesive ones), plus a single onEvent or explicit functions.',
        'Make screens stateless composables; hoist state to the ViewModel.',
        'Keep Android framework types out of ViewModels where possible (use resource IDs or UiText wrappers).',
      ],
      seniorNotes: [
        'The domain layer is optional — add use cases when logic is reused across ViewModels or is complex enough to deserve isolation, not by default.',
        'UDF is not MVI: MVVM with a single state + event functions is already UDF.',
        'Process death: ViewModels die too. Persist critical inputs via SavedStateHandle; drive UI from persistent sources.',
      ],
      interviewQA: [
        { q: 'What is Unidirectional Data Flow?', a: 'State flows down from a single owner to the UI, events flow up from the UI to that owner, which produces the next state. The UI never mutates state directly.' },
        { q: 'Why shouldn\'t an Activity hold app data?', a: 'The OS controls its lifecycle; it can be destroyed on configuration change or process death, and coupling data to it makes testing and reuse hard.' },
      ],
      exercise: {
        prompt: 'A screen has `var isLoading`, `var data: List<Item>?`, `var error: String?` updated from three callbacks. List the impossible states this allows and redesign it as a single immutable state with UDF.',
        solution: `// Impossible-but-representable: loading && error, data != null && error != null, nothing at all.
sealed interface ItemsUiState {
    data object Loading : ItemsUiState
    data class Success(val items: List<Item>, val isRefreshing: Boolean = false) : ItemsUiState
    data class Error(val message: String) : ItemsUiState
}
// ViewModel owns MutableStateFlow<ItemsUiState>; UI renders with an exhaustive when and sends events (Retry, Refresh).`,
      },
      summary: [
        'UI, (optional) domain and data layers with clear responsibilities.',
        'UDF: state down, events up, one owner of state.',
        'Android components are entry points, not data owners.',
      ],
      quiz: [
        {
          id: 'alu-q1',
          prompt: 'In UDF, who is allowed to modify UI state?',
          options: ['Any composable', 'The state holder (e.g. ViewModel)', 'The repository directly', 'The Activity'],
          correctIndex: 1,
          explanation: 'A single owner mutates state; the UI sends events.',
        },
        {
          id: 'alu-q2',
          prompt: 'Is the domain layer mandatory in Google\'s recommended architecture?',
          options: ['Yes, always', 'No, it is optional', 'Only with Hilt', 'Only for Compose apps'],
          correctIndex: 1,
          explanation: 'It is optional; introduce it for complex or reused business logic.',
        },
      ],
    },
    {
      id: 'architecture-mvvm-mvi',
      moduleId: 'architecture',
      title: 'MVVM vs MVI',
      subtopics: ['MVVM', 'MVI'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Implement MVVM with StateFlow and MVI with intents + reducer.',
        'Explain side effects / one-off events handling in each.',
        'Choose a pattern per screen complexity and team context.',
      ],
      concept: `**MVVM** (Model–View–ViewModel): the ViewModel exposes observable state and **public functions** for user actions (\`onRefresh()\`, \`onItemClick(id)\`). State can be one object or several streams.

**MVI** (Model–View–Intent): the View emits **intents** (a sealed type), a **reducer** — a pure function \`(State, Intent/Result) -> State\` — produces the next **single immutable state**. Side effects (navigation, toasts) are modelled explicitly as **effects**. MVI is strict UDF with a formal state machine.

In Android practice the line is blurry: "MVVM with a single UiState and a sealed \`onEvent\`" is very close to MVI. The real differences are **how strictly you centralize state transitions** and **whether reducers are pure**.`,
      whyItMatters: `"MVVM or MVI?" is one of the most common senior Android interview questions. Interviewers look for trade-off reasoning, not dogma: MVI gives predictability, time-travel debugging and trivial reducer tests; it costs boilerplate and can struggle with high-frequency inputs (e.g. text fields).`,
      breakdown: `| Aspect | MVVM | MVI |
|---|---|---|
| Input | Functions on VM | Sealed Intent stream |
| State | One or many streams | Exactly one immutable state |
| Transitions | Anywhere in VM | Pure reducer |
| Side effects | Ad hoc | Explicit Effect channel/state |
| Boilerplate | Lower | Higher |
| Testability | Good | Excellent (pure reducer) |
| Best for | Simple/medium screens | Complex, multi-input screens |`,
      examples: [
        {
          title: 'MVI reducer (pure) + store',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.flow.*

data class CheckoutState(val quantity: Int = 1, val unitPrice: Int = 1500, val promo: String? = null, val submitting: Boolean = false) {
    val total: Int get() = quantity * unitPrice * (if (promo == "SAVE10") 90 else 100) / 100
}
sealed interface CheckoutIntent {
    data object Increment : CheckoutIntent
    data object Decrement : CheckoutIntent
    data class ApplyPromo(val code: String) : CheckoutIntent
    data object Submit : CheckoutIntent
}
sealed interface CheckoutEffect { data class NavigateToReceipt(val total: Int) : CheckoutEffect }

fun reduce(s: CheckoutState, i: CheckoutIntent): CheckoutState = when (i) {
    CheckoutIntent.Increment -> s.copy(quantity = (s.quantity + 1).coerceAtMost(10))
    CheckoutIntent.Decrement -> s.copy(quantity = (s.quantity - 1).coerceAtLeast(1))
    is CheckoutIntent.ApplyPromo -> s.copy(promo = i.code.uppercase().takeIf { it == "SAVE10" })
    CheckoutIntent.Submit -> s.copy(submitting = true)
}

class CheckoutStore(private val scope: CoroutineScope) {
    private val _state = MutableStateFlow(CheckoutState())
    val state = _state.asStateFlow()
    private val _effects = Channel<CheckoutEffect>(Channel.BUFFERED)
    val effects = _effects.receiveAsFlow()

    fun dispatch(intent: CheckoutIntent) {
        _state.update { reduce(it, intent) }
        if (intent is CheckoutIntent.Submit) scope.launch {
            delay(100) // pretend to call the API
            _effects.send(CheckoutEffect.NavigateToReceipt(_state.value.total))
        }
    }
}

fun main() = runBlocking {
    val store = CheckoutStore(this)
    val effectJob = launch { store.effects.collect { println("EFFECT: $it") } }
    listOf(CheckoutIntent.Increment, CheckoutIntent.Increment, CheckoutIntent.ApplyPromo("save10"), CheckoutIntent.Submit)
        .forEach { store.dispatch(it); println(store.state.value.let { s -> "qty=\${s.quantity} total=\${s.total} submitting=\${s.submitting}" }) }
    delay(200); effectJob.cancel()
}`,
        },
        {
          title: 'The same screen in MVVM style',
          runnable: false,
          code: `class CheckoutViewModel(private val orders: OrderRepository) : ViewModel() {
    private val _state = MutableStateFlow(CheckoutState())
    val state = _state.asStateFlow()

    fun increment() = _state.update { it.copy(quantity = (it.quantity + 1).coerceAtMost(10)) }
    fun decrement() = _state.update { it.copy(quantity = (it.quantity - 1).coerceAtLeast(1)) }
    fun applyPromo(code: String) = _state.update { it.copy(promo = code.uppercase().takeIf { c -> c == "SAVE10" }) }
    fun submit() = viewModelScope.launch {
        _state.update { it.copy(submitting = true) }
        val receipt = orders.place(_state.value)
        _state.update { it.copy(submitting = false, receiptId = receipt.id) } // event-as-state
    }
}`,
        },
      ],
      diagram: {
        title: 'MVI loop',
        mermaid: `flowchart LR
  V[View] -- Intent --> S[Store]
  S --> R["reduce(state, intent)"]
  R -- new State --> V
  S -- async work --> D[Repository]
  D -- Result intent --> S
  S -- Effect --> V`,
      },
      realWorld: {
        description:
          'Teams frequently use a hybrid: MVVM with a single `UiState` data class and a sealed `UiAction` passed to `onAction()`. Complex flows (multi-step checkout, editors) adopt a full reducer; simple read-only screens stay lean.',
      },
      mistakes: [
        'Holding text-field state only in an MVI store and round-tripping each keystroke asynchronously — causes cursor jumps and lost input.',
        'Impure reducers that call repositories or read clocks — lose testability and determinism.',
        'Using SharedFlow(replay=0) for effects and losing them when no collector is active.',
        'Choosing MVI for the whole app because of hype, tripling boilerplate on trivial screens.',
      ],
      bestPractices: [
        'Keep reducers pure; do side effects in the store/ViewModel and feed results back as intents.',
        'Model one-off events as state when possible; otherwise use a Channel consumed with repeatOnLifecycle.',
        'Be consistent per codebase — a shared base contract helps onboarding.',
      ],
      seniorNotes: [
        'The real decision driver is state complexity and concurrency of inputs, not the pattern name.',
        'MVI makes logging every intent/state transition trivial — valuable for reproducing bugs.',
        'Libraries (Orbit, Mavericks, Circuit) encode these patterns; evaluate their lifecycle and testing story before adopting.',
      ],
      interviewQA: [
        { q: 'When would you choose MVI over MVVM?', a: 'For complex screens with many concurrent inputs and state transitions where a single state and pure reducer provide predictability and easy testing; for simple screens MVVM is usually enough.' },
        { q: 'How do you handle one-off events in MVI?', a: 'Either as part of state (consumed and cleared via an intent) or through an Effect channel collected with lifecycle awareness.' },
      ],
      exercise: {
        prompt: 'Write a pure reducer for a login form: intents EmailChanged, PasswordChanged, Submit, LoginFailed(msg), LoginSucceeded. Submit must be ignored when the form is invalid or already submitting.',
        solution: `data class LoginState(val email: String = "", val password: String = "", val submitting: Boolean = false, val error: String? = null, val loggedIn: Boolean = false) {
    val canSubmit get() = email.contains('@') && password.length >= 8 && !submitting
}
sealed interface LoginIntent {
    data class EmailChanged(val v: String) : LoginIntent
    data class PasswordChanged(val v: String) : LoginIntent
    data object Submit : LoginIntent
    data class LoginFailed(val msg: String) : LoginIntent
    data object LoginSucceeded : LoginIntent
}
fun reduce(s: LoginState, i: LoginIntent) = when (i) {
    is LoginIntent.EmailChanged -> s.copy(email = i.v, error = null)
    is LoginIntent.PasswordChanged -> s.copy(password = i.v, error = null)
    LoginIntent.Submit -> if (s.canSubmit) s.copy(submitting = true, error = null) else s
    is LoginIntent.LoginFailed -> s.copy(submitting = false, error = i.msg)
    LoginIntent.LoginSucceeded -> s.copy(submitting = false, loggedIn = true)
}`,
      },
      summary: [
        'MVVM: functions in, observable state out. MVI: intents in, pure reducer, single state out.',
        'MVI = stricter UDF with explicit effects; more boilerplate.',
        'Choose by screen complexity; hybrids are common.',
      ],
      quiz: [
        {
          id: 'amm-q1',
          prompt: 'What is the defining property of an MVI reducer?',
          options: ['It runs on the IO dispatcher', 'It is a pure function from (state, intent) to new state', 'It calls the repository', 'It lives in the Activity'],
          correctIndex: 1,
          explanation: 'Pure reducers make transitions deterministic and trivially testable.',
        },
        {
          id: 'amm-q2',
          prompt: 'Which is a known MVI pitfall?',
          options: ['Too little boilerplate', 'Text input lag when every keystroke goes through an async store', 'Cannot be tested', 'Requires XML layouts'],
          correctIndex: 1,
          explanation: 'Text field state should update synchronously; async round-trips cause lost characters.',
        },
      ],
    },
    {
      id: 'architecture-clean-usecases',
      moduleId: 'architecture',
      title: 'Clean Architecture, Use Cases & Dependency Inversion',
      subtopics: ['Clean Architecture', 'Use Cases', 'Dependency inversion', 'SOLID'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Explain the dependency rule and how it maps to Android layers.',
        'Write focused use cases and know when not to.',
        'Place interfaces correctly to invert dependencies between modules.',
      ],
      concept: `**Clean Architecture** (Robert C. Martin) organizes code in concentric layers with one rule: **source-code dependencies point inward**. Inner layers (entities, use cases) know nothing about outer layers (UI, frameworks, DB, network).

On Android this usually becomes:
- **Domain** (pure Kotlin): entities/models, use cases, **repository interfaces**.
- **Data**: repository implementations, DTOs, DAOs, mappers — depends on domain.
- **Presentation**: ViewModels, UI — depends on domain.

The key mechanism is **Dependency Inversion**: the domain *defines* \`interface OrderRepository\`; the data layer *implements* it. At runtime, control flows UI → domain → data, but at compile time data depends on domain, not vice versa.

A **use case** (interactor) encapsulates one business action: \`PlaceOrderUseCase\`, \`GetFeedUseCase\`. Convention: one public \`operator fun invoke\`.`,
      whyItMatters: `Domain logic that doesn't depend on Android or on specific libraries can be unit tested instantly, reused across platforms (Kotlin Multiplatform), and survives swapping Retrofit for Ktor or Room for SQLDelight.`,
      breakdown: `**Where should the repository interface live?**
- In a strict Clean setup: in **domain**, so domain has zero dependencies.
- In Google's pragmatic guide: repositories are in the **data** layer and the domain layer (use cases) depends on data — still inverted where it matters (UI doesn't know data sources).

**Use-case smell:** a "pass-through" use case that only calls \`repository.getX()\`. Some teams accept them for consistency; others let ViewModels call repositories directly for trivial reads. Both are defensible — be consistent and explain why.`,
      examples: [
        {
          title: 'Domain use case with inverted dependencies',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

// ── domain (pure Kotlin) ──
data class CartItem(val sku: String, val qty: Int, val priceCents: Long)
data class Order(val id: String, val totalCents: Long)

interface CartRepository { suspend fun items(): List<CartItem>; suspend fun clear() }
interface OrderRepository { suspend fun place(items: List<CartItem>, totalCents: Long): Order }
fun interface Clock { fun nowMillis(): Long }

class PlaceOrderUseCase(
    private val cart: CartRepository,
    private val orders: OrderRepository,
    private val clock: Clock,
) {
    suspend operator fun invoke(): Result<Order> {
        val items = cart.items()
        if (items.isEmpty()) return Result.failure(IllegalStateException("Cart is empty"))
        val subtotal = items.sumOf { it.qty * it.priceCents }
        val happyHour = (clock.nowMillis() / 3_600_000) % 24 == 17L
        val total = if (happyHour) subtotal * 9 / 10 else subtotal
        val order = orders.place(items, total)
        cart.clear()
        return Result.success(order)
    }
}

// ── data (implements domain interfaces) ──
class InMemoryCart : CartRepository {
    private val items = mutableListOf(CartItem("A", 2, 1000), CartItem("B", 1, 500))
    override suspend fun items() = items.toList()
    override suspend fun clear() = items.clear()
}
class FakeOrders : OrderRepository {
    override suspend fun place(items: List<CartItem>, totalCents: Long) = Order("ord-1", totalCents)
}

fun main() = runBlocking {
    val useCase = PlaceOrderUseCase(InMemoryCart(), FakeOrders(), Clock { 17L * 3_600_000 })
    println(useCase())
    println(useCase()) // cart now empty
}`,
        },
      ],
      diagram: {
        title: 'Dependency rule (compile-time arrows)',
        mermaid: `flowchart LR
  P[presentation<br/>ViewModels, UI] --> D[domain<br/>entities, use cases,<br/>repository interfaces]
  DA[data<br/>RepositoryImpl, DTOs, DAOs] --> D
  APP[app module<br/>DI wiring] --> P
  APP --> DA
  style D fill:#7C83FF,color:#fff`,
      },
      realWorld: {
        description:
          'In a multi-module app, `:feature:checkout:domain` holds `PlaceOrderUseCase` and `OrderRepository`; `:feature:checkout:data` provides `OrderRepositoryImpl` bound with Hilt `@Binds`; the `:app` module wires them. The checkout UI module never sees Retrofit.',
        code: {
          title: 'Binding the implementation (Hilt)',
          runnable: false,
          code: `@Module @InstallIn(SingletonComponent::class)
abstract class OrderDataModule {
    @Binds abstract fun bindOrderRepository(impl: OrderRepositoryImpl): OrderRepository
}

class OrderRepositoryImpl @Inject constructor(
    private val api: OrderApi,
    private val dao: OrderDao,
) : OrderRepository { /* ... */ }`,
        },
      },
      mistakes: [
        'Domain models annotated with `@Entity`/`@SerializedName` — leaks framework concerns inward.',
        'One use case per repository method by rule, creating dozens of pass-through classes.',
        'Use cases holding state or being scoped as singletons with mutable fields.',
        'Mapping models in every layer even when they are identical (DTO → Entity → Domain → UI) with no benefit.',
      ],
      bestPractices: [
        'Keep the domain module pure Kotlin/JVM (or KMP) — no Android dependencies.',
        'Inject Clock, dispatchers and ID generators into use cases for deterministic tests.',
        'Map at boundaries where representations actually differ.',
      ],
      seniorNotes: [
        'Architecture is about managing change; the more stable and reused a piece of logic is, the more value isolating it brings.',
        'Use cases are an excellent place to combine multiple repositories and to enforce invariants — not a mandatory wrapper.',
        'For a senior interview, state explicitly what you would *not* build for a small app and when you would introduce it.',
      ],
      interviewQA: [
        { q: 'What is the dependency rule?', a: 'Source code dependencies must point inward toward higher-level policy; inner layers know nothing about outer layers.' },
        { q: 'Is a use case that only forwards to a repository useful?', a: 'Rarely by itself; teams may keep them for consistency, but many allow ViewModels to call repositories for trivial cases. Explain the trade-off.' },
      ],
      exercise: {
        prompt: 'Write `GetDiscountedProductsUseCase` combining a `ProductRepository` (flow of products) and `UserRepository` (flow of membership tier) to emit products with tier-based prices. Keep it pure Kotlin.',
        solution: `class GetDiscountedProductsUseCase(
    private val products: ProductRepository,
    private val users: UserRepository,
) {
    operator fun invoke(): Flow<List<PricedProduct>> =
        combine(products.observeAll(), users.observeTier()) { list, tier ->
            val factor = when (tier) { Tier.GOLD -> 80; Tier.SILVER -> 90; Tier.NONE -> 100 }
            list.map { PricedProduct(it, it.priceCents * factor / 100) }
        }
}`,
      },
      summary: [
        'Dependencies point inward; domain is framework-free.',
        'Repository interfaces enable dependency inversion between domain and data.',
        'Use cases hold reusable business rules — add them when they earn their place.',
      ],
      quiz: [
        {
          id: 'acu-q1',
          prompt: 'In Clean Architecture, which module depends on which?',
          options: ['domain → data', 'data → domain', 'domain → presentation', 'domain → Retrofit'],
          correctIndex: 1,
          explanation: 'The data layer implements interfaces defined by the domain, so data depends on domain.',
        },
        {
          id: 'acu-q2',
          prompt: 'Why inject a Clock into a use case?',
          options: ['Performance', 'To make time-dependent logic deterministic in tests', 'Required by Hilt', 'To support Compose'],
          correctIndex: 1,
          explanation: 'Hidden calls to System.currentTimeMillis() make tests non-deterministic.',
        },
      ],
    },
    {
      id: 'architecture-repository-data-layer',
      moduleId: 'architecture',
      title: 'Repository Pattern & a Single Source of Truth',
      subtopics: ['Repository Pattern'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Design a repository that exposes data as Flow from a single source of truth.',
        'Implement network-bound refresh with caching and error handling.',
        'Handle threading and concurrency inside the data layer.',
      ],
      concept: `A **repository** is the data layer's public API for one type of data. It:
- hides data sources (network, database, cache, files),
- resolves conflicts between them,
- centralizes changes and business rules about data (e.g. caching policy),
- exposes data as **suspend functions** (one-shot) and **Flow** (observable).

In an **offline-first** design the **database is the single source of truth**. The UI observes the database; the network only **writes into** the database. This gives instant cached UI, offline support and a single consistent stream.`,
      whyItMatters: `Repositories are where most real bugs hide: stale caches, duplicated requests, race conditions between refresh and local edits, and threading violations. A clear SSOT strategy is a key senior signal in system-design rounds.`,
      breakdown: `**Read path (observe):** \`dao.observe()\` → map to domain → \`Flow\` to UI.

**Refresh path:** \`suspend fun refresh()\` → fetch network → upsert into DB → Room re-emits automatically.

**Write path (offline):** write locally with a \`syncState = PENDING\`, enqueue a WorkManager job to push to server, reconcile on success/conflict.

**Concurrency:** deduplicate concurrent refreshes with a \`Mutex\` or by sharing an in-flight \`Deferred\`.`,
      examples: [
        {
          title: 'SSOT repository with in-memory "DB" and dedup refresh',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

data class Article(val id: Int, val title: String)

class FakeDao {
    private val table = MutableStateFlow<Map<Int, Article>>(emptyMap())
    fun observeAll(): Flow<List<Article>> = table.map { it.values.sortedBy(Article::id) }
    fun upsert(items: List<Article>) = table.update { it + items.associateBy(Article::id) }
}
class FakeApi { var calls = 0; suspend fun fetch(): List<Article> { calls++; delay(200); return listOf(Article(1, "Flows"), Article(2, "Compose")) } }

class ArticleRepository(private val dao: FakeDao, private val api: FakeApi) {
    private val refreshMutex = Mutex()
    private var lastRefresh = 0L

    fun observeArticles(): Flow<List<Article>> = dao.observeAll() // UI reads ONLY from the DB

    suspend fun refresh(force: Boolean = false) = refreshMutex.withLock {
        val fresh = System.currentTimeMillis() - lastRefresh < 60_000
        if (fresh && !force) return@withLock
        dao.upsert(api.fetch())
        lastRefresh = System.currentTimeMillis()
    }
}

fun main() = runBlocking {
    val api = FakeApi()
    val repo = ArticleRepository(FakeDao(), api)
    val ui = launch { repo.observeArticles().collect { println("UI: \${it.map(Article::title)}") } }
    List(5) { launch { repo.refresh() } }.joinAll() // 5 concurrent refresh calls
    println("network calls = \${api.calls}") // 1
    ui.cancel()
}`,
        },
      ],
      diagram: {
        title: 'Offline-first repository',
        mermaid: `flowchart LR
  UI[ViewModel] -- observe --> R[Repository]
  R -- Flow --> UI
  R -- observe --> DB[(Room = SSOT)]
  UI -- refresh() --> R
  R -- fetch --> API[Network]
  API -- upsert --> DB
  DB -- re-emit --> R`,
      },
      realWorld: {
        description: 'Production repository with Room + Retrofit and a typed refresh result.',
        code: {
          title: 'Room + Retrofit repository',
          runnable: false,
          code: `class NewsRepository @Inject constructor(
    private val dao: NewsDao,
    private val api: NewsApi,
    @IoDispatcher private val io: CoroutineDispatcher,
) {
    fun observeNews(): Flow<List<News>> = dao.observeAll().map { it.map(NewsEntity::toDomain) }

    suspend fun refresh(): Result<Unit> = withContext(io) {
        try {
            val remote = api.latest()
            dao.withTransaction { dao.deleteStale(); dao.upsertAll(remote.map(NewsDto::toEntity)) }
            Result.success(Unit)
        } catch (e: CancellationException) { throw e }
          catch (e: IOException) { Result.failure(e) }
    }
}`,
        },
      },
      mistakes: [
        'Returning network data directly to the UI and separately caching it — two sources of truth.',
        'Repositories exposing DTOs or Room entities to the UI.',
        'Launching coroutines in repositories with their own scope for request-scoped work (lifecycle leaks).',
        'No deduplication: rotating the screen triggers parallel refreshes.',
      ],
      bestPractices: [
        'One repository per data type; repositories may depend on other repositories carefully (avoid cycles).',
        'Expose Flow for observable data and suspend functions for one-shot operations.',
        'Keep repositories main-safe and stateless except for caches/mutexes.',
      ],
      seniorNotes: [
        'Data sources are typically one per source/type (`NewsRemoteDataSource`, `NewsLocalDataSource`) — repositories compose them.',
        'Cache invalidation policy (TTL, ETag, push) is a product decision; make it explicit and testable.',
        'For write conflicts, prefer server-authoritative timestamps/versions and idempotent requests.',
      ],
      interviewQA: [
        { q: 'What is a single source of truth?', a: 'One owner of a data type that is the only place allowed to modify it; others observe it. In offline-first apps this is usually the local DB.' },
      ],
      exercise: {
        prompt: 'Extend the example: `refresh()` should return a sealed `RefreshResult` (Success, Skipped, Failed(cause)) and never let two refreshes hit the API at once.',
        solution: `sealed interface RefreshResult { data object Success : RefreshResult; data object Skipped : RefreshResult; data class Failed(val cause: Throwable) : RefreshResult }

suspend fun refresh(force: Boolean = false): RefreshResult = refreshMutex.withLock {
    if (!force && isFresh()) return@withLock RefreshResult.Skipped
    try { dao.upsert(api.fetch()); lastRefresh = now(); RefreshResult.Success }
    catch (e: CancellationException) { throw e }
    catch (e: Exception) { RefreshResult.Failed(e) }
}`,
      },
      summary: [
        'Repositories hide sources and expose Flow + suspend APIs.',
        'Offline-first: DB is the SSOT; network writes to DB.',
        'Deduplicate refreshes and keep repositories main-safe.',
      ],
      quiz: [
        {
          id: 'arp-q1',
          prompt: 'In an offline-first app, where should the UI read data from?',
          options: ['Directly from the network response', 'From the local database observed via Flow', 'From SharedPreferences', 'From the Activity'],
          correctIndex: 1,
          explanation: 'The DB is the single source of truth; the network only updates it.',
        },
      ],
    },
    {
      id: 'architecture-modularization',
      moduleId: 'architecture',
      title: 'Modularization, Feature Modules & Dependency Management',
      subtopics: ['Modularization', 'Feature-based architecture', 'Multi-module applications', 'Dependency management'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Explain the benefits and costs of modularization.',
        'Design a feature-based module graph with api/impl separation.',
        'Manage dependencies with version catalogs and convention plugins.',
      ],
      concept: `**Modularization** splits a codebase into loosely coupled Gradle modules. Benefits: **build speed** (incremental compilation, parallel builds, build cache), **ownership** (teams own modules), **encapsulation** (\`internal\` visibility), **reusability**, and enabling **dynamic delivery**.

Common module types:
- \`:app\` — entry point, DI graph wiring, navigation host.
- \`:feature:*\` — a screen or flow (UI + ViewModel). Features **must not depend on each other**.
- \`:core:*\` — shared code: \`:core:data\`, \`:core:database\`, \`:core:network\`, \`:core:designsystem\`, \`:core:model\`, \`:core:testing\`.
- Optionally \`:feature:x:api\` (navigation contract/interfaces) and \`:feature:x:impl\`.

**Feature-based** (vertical) modularization groups by business capability rather than by technical layer — changes to a feature touch one module.`,
      whyItMatters: `Large apps (50+ engineers) live or die by build times and team autonomy. Seniors are expected to propose module graphs, enforce dependency rules and avoid the "everything depends on :core:common" trap.`,
      breakdown: `**Dependency rules**
- feature → core ✅, feature → feature ❌ (navigate via routes/api modules).
- Use \`implementation\` over \`api\` to avoid leaking transitive dependencies (and recompilation cascades).
- Keep \`:core:model\` pure Kotlin.

**Dependency management**
- **Version catalog** (\`gradle/libs.versions.toml\`) — single place for versions and aliases.
- **Convention plugins** (in \`build-logic\`) — share build configuration (\`android-library\`, \`android-feature\`, \`compose\`) instead of copy-pasted \`build.gradle.kts\`.
- **BOMs** for aligned versions (Compose BOM, Firebase BOM, OkHttp BOM).`,
      examples: [
        {
          title: 'Version catalog',
          runnable: false,
          language: 'text',
          code: `# gradle/libs.versions.toml
[versions]
kotlin = "2.1.0"
coroutines = "1.9.0"
composeBom = "2024.12.01"
hilt = "2.53"

[libraries]
kotlinx-coroutines-android = { module = "org.jetbrains.kotlinx:kotlinx-coroutines-android", version.ref = "coroutines" }
compose-bom = { module = "androidx.compose:compose-bom", version.ref = "composeBom" }
compose-material3 = { module = "androidx.compose.material3:material3" }
hilt-android = { module = "com.google.dagger:hilt-android", version.ref = "hilt" }

[plugins]
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
hilt = { id = "com.google.dagger.hilt.android", version.ref = "hilt" }`,
          note: 'Versions are examples; use the current stable versions in your project.',
        },
        {
          title: 'Feature module build file using convention plugins',
          runnable: false,
          code: `// feature/checkout/build.gradle.kts
plugins {
    alias(libs.plugins.myapp.android.feature)   // convention plugin: library + compose + hilt + common deps
}
android { namespace = "com.myapp.feature.checkout" }

dependencies {
    implementation(projects.core.data)
    implementation(projects.core.designsystem)
    implementation(projects.feature.cart.api)   // only the API module of another feature
    testImplementation(projects.core.testing)
}`,
        },
      ],
      diagram: {
        title: 'Feature-based module graph',
        mermaid: `flowchart TB
  APP[":app"] --> FH[":feature:home"]
  APP --> FC[":feature:checkout"]
  APP --> FP[":feature:profile"]
  FC --> CAPI[":feature:cart:api"]
  FH --> CD[":core:data"]
  FC --> CD
  FP --> CD
  FH --> DS[":core:designsystem"]
  FC --> DS
  CD --> DB[":core:database"]
  CD --> NET[":core:network"]
  CD --> M[":core:model"]
  DB --> M
  NET --> M`,
      },
      realWorld: {
        description:
          'Now in Android (Google\'s reference app) uses :app, :feature:*, :core:* and :build-logic convention plugins with a version catalog — a good model to cite in interviews.',
      },
      mistakes: [
        'A giant `:core:common` that every module depends on — any change recompiles everything.',
        'Features depending on each other directly, creating cycles and coupling.',
        'Using `api` dependencies everywhere, leaking transitive dependencies.',
        'Modularizing too early in a tiny app, adding build complexity without benefit.',
      ],
      bestPractices: [
        'Start with a few coarse modules; split when build times or team boundaries demand.',
        'Enforce rules with tooling (dependency-analysis plugin, module graph assertions).',
        'Make navigation between features go through routes/API modules.',
      ],
      seniorNotes: [
        'Measure before and after: Gradle build scans show configuration time, cache hits and the critical path.',
        'Too many tiny modules increase configuration time; there is a sweet spot.',
        'api/impl splits let feature implementations compile in parallel and keep incremental builds small — at the cost of more modules.',
      ],
      interviewQA: [
        { q: 'Why shouldn\'t feature modules depend on each other?', a: 'It creates coupling and cycles, defeats parallel builds and independent ownership. Use navigation contracts or API modules.' },
        { q: 'implementation vs api?', a: '`api` exposes the dependency to consumers (transitive, ABI part); `implementation` hides it, reducing recompilation and leakage.' },
      ],
      exercise: {
        prompt: 'Design a module graph for an app with Home, Search, Product Details, Cart and Checkout. Product Details must open Cart; Checkout must read the cart. List modules, dependencies and how navigation works without feature-to-feature dependencies.',
        solution: `Modules: :app, :feature:home, :feature:search, :feature:product, :feature:cart, :feature:checkout,
:core:model, :core:data (ProductRepository, CartRepository), :core:network, :core:database, :core:designsystem, :core:navigation (route definitions).
- Product → Cart: product emits onAddToCart / navigates to CartRoute from :core:navigation; :app's NavHost maps routes.
- Checkout reads cart via CartRepository in :core:data (shared data, not a feature dependency).
No :feature:* depends on another :feature:*.`,
      },
      summary: [
        'Modularize for build speed, ownership and encapsulation.',
        'feature → core only; features communicate via navigation/API contracts.',
        'Version catalogs + convention plugins keep builds consistent.',
      ],
      quiz: [
        {
          id: 'amo-q1',
          prompt: 'Which Gradle configuration avoids leaking a library to modules that depend on yours?',
          options: ['api', 'implementation', 'compileOnly', 'runtimeOnly'],
          correctIndex: 1,
          explanation: 'implementation keeps the dependency internal to the module.',
        },
        {
          id: 'amo-q2',
          prompt: 'What are convention plugins used for?',
          options: ['Runtime DI', 'Sharing build configuration across modules', 'ProGuard rules', 'Navigation'],
          correctIndex: 1,
          explanation: 'They encapsulate repeated Gradle configuration in reusable plugins.',
        },
      ],
    },
    {
      id: 'architecture-tradeoffs',
      moduleId: 'architecture',
      title: 'Architecture Trade-offs & Decision Making',
      subtopics: ['Architecture trade-offs'],
      minutes: 30,
      depth: 'full',
      objectives: [
        'Evaluate architectural choices against explicit quality attributes.',
        'Document decisions with ADRs.',
        'Recognize over- and under-engineering.',
      ],
      concept: `Every architecture decision trades one quality attribute for another: **testability, build speed, simplicity, flexibility, performance, team autonomy, time-to-market**. There is no best architecture, only one that fits the current **constraints** (team size, app lifetime, release cadence, offline needs, regulatory requirements).

Good senior answers follow a structure: **context → options → criteria → decision → consequences**, and they include *when they'd revisit the decision*. This is exactly the format of an **Architecture Decision Record (ADR)**.`,
      whyItMatters: `Senior and staff interviews probe judgement more than knowledge. "Would you use Clean Architecture for a 2-screen MVP?" has no right answer — but a reasoned answer that weighs cost against expected change is what's evaluated.`,
      breakdown: `**Common trade-offs**

| Decision | Gains | Costs |
|---|---|---|
| Domain layer | Testable, reusable logic | More classes, indirection |
| Multi-module | Build speed, ownership | Build config complexity |
| MVI | Predictability | Boilerplate |
| Offline-first | UX, resilience | Sync & conflict complexity |
| KMP shared logic | One implementation | Tooling, iOS team buy-in |
| Hilt vs manual DI | Less boilerplate, scoping | Build time, annotation magic |`,
      examples: [
        {
          title: 'ADR template',
          runnable: false,
          language: 'text',
          code: `# ADR-012: Adopt offline-first sync for the Orders feature
Status: Accepted (2026-03-02)
Context: Field technicians lose connectivity for hours; current online-only flow loses work.
Options: (1) Retry queue in memory (2) Room as SSOT + WorkManager sync (3) Third-party sync SDK
Criteria: data safety, effort, battery, conflict handling, vendor lock-in
Decision: Option 2. Room is SSOT, writes marked PENDING, WorkManager with exponential backoff.
Consequences: + no data loss, instant UI  − conflict resolution needed (server version wins, user notified)
Revisit when: real-time collaboration is required.`,
        },
      ],
      realWorld: {
        description:
          'A startup MVP ships with a single module, MVVM and repositories but no use cases. After product-market fit, the team adds a domain layer for pricing rules shared by 4 screens and splits into feature modules when clean builds exceed 6 minutes. Each step is recorded in an ADR.',
      },
      mistakes: [
        'Copying a big-tech architecture into a small team context.',
        'Making irreversible decisions without spikes or measurements.',
        'Not documenting why — future engineers repeat the debate or undo good decisions.',
      ],
      bestPractices: [
        'State constraints and quality attributes before options.',
        'Prefer reversible decisions; spike risky ones.',
        'Keep ADRs short and linked from the code.',
      ],
      seniorNotes: [
        'Conway\'s law: module boundaries tend to mirror team boundaries — design both together.',
        '"It depends" is only a good answer when followed by "on X, Y, Z, and here is what I would do for each".',
      ],
      interviewQA: [
        { q: 'How do you decide whether to add a domain layer?', a: 'When business logic is complex, reused across ViewModels, or needs isolation for testing/KMP. Otherwise keep it out to reduce indirection, and revisit as the app grows.' },
      ],
      summary: [
        'Architecture is a set of trade-offs against explicit constraints.',
        'Use ADRs: context, options, decision, consequences, revisit triggers.',
        'Evolve architecture incrementally with measurements.',
      ],
      quiz: [
        {
          id: 'atr-q1',
          prompt: 'What should an ADR always include?',
          options: ['Only the final decision', 'Context, options considered, decision and consequences', 'Class diagrams of every module', 'Performance benchmarks'],
          correctIndex: 1,
          explanation: 'The value of an ADR is capturing the reasoning and consequences, not just the outcome.',
        },
      ],
    },
  ],
}

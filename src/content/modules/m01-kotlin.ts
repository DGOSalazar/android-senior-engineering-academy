import type { Module } from '../types'

export const kotlinModule: Module = {
  id: 'kotlin',
  number: 1,
  title: 'Advanced Kotlin',
  short: 'Kotlin',
  description:
    'The language features a Senior Android engineer is expected to use fluently and explain precisely: the type system, null safety, sealed hierarchies, generics and variance, inline/reified functions, delegation, collections vs sequences and how SOLID maps onto idiomatic Kotlin.',
  difficulty: 'Advanced',
  estimatedHours: 9,
  objectives: [
    'Explain how Kotlin null safety is enforced at compile time and where it leaks at runtime (platform types, lateinit, !!).',
    'Choose between data, sealed, value, object and enum classes for domain modelling.',
    'Use generics with correct variance (out / in / star projection) and justify the choice.',
    'Know what inline, noinline, crossinline and reified compile to and their costs.',
    'Use class and property delegation idiomatically.',
    'Pick between eager collections and lazy sequences based on data size and pipeline shape.',
    'Apply SOLID principles with Kotlin-specific tools (interfaces, sealed types, extension functions, delegation).',
  ],
  syllabus: [
    'Kotlin fundamentals', 'Null safety', 'Scope functions', 'Data classes', 'Sealed classes', 'Object declarations',
    'Companion objects', 'Extension functions', 'Higher-order functions', 'Lambdas', 'Generics',
    'Covariance and contravariance', 'Reified types', 'Inline functions', 'Delegation', 'Collections',
    'Functional programming', 'SOLID principles',
  ],
  exercises: [
    'Model a network result with a sealed interface and write an exhaustive `fold` extension.',
    'Implement a type-safe heterogeneous preference store using reified generics.',
    'Refactor a God-class ViewModel helper into SOLID-compliant collaborators.',
  ],
  lessons: [
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-fundamentals-null-safety',
      moduleId: 'kotlin',
      title: 'Kotlin Fundamentals & Null Safety',
      subtopics: ['Kotlin fundamentals', 'Null safety'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Distinguish val/var, expressions vs statements and smart casts.',
        'Explain nullable vs non-null types and the operators ?. ?: !! and as?.',
        'Identify where NPEs can still occur: platform types, lateinit, !!, initialization order.',
      ],
      concept: `Kotlin is a statically typed language where **almost everything is an expression** (\`if\`, \`when\`, \`try\`) and where **nullability is part of the type**. \`String\` and \`String?\` are different types: the compiler refuses to let you call members on a \`String?\` without first proving it is not null.

Key fundamentals:

- \`val\` is a read-only *reference*, not an immutable object. A \`val list: MutableList<Int>\` can still be mutated.
- **Smart casts**: after \`if (x != null)\` or \`if (x is Foo)\`, the compiler treats \`x\` as the narrower type — but only when it can prove the value cannot change in between (local \`val\`s, or \`val\` properties without custom getters in the same module).
- \`when\` used as an expression must be **exhaustive**, which becomes powerful with sealed types and enums.`,
      whyItMatters: `NullPointerExceptions were historically the #1 crash type on Android. Kotlin moves most of them to compile time, but Android code constantly crosses into Java (framework APIs, older SDKs, reflection-based libraries like Gson) where nullability information is lost. Senior engineers are expected to know exactly where the guarantees end.`,
      breakdown: `| Operator | Meaning | Notes |
|---|---|---|
| \`a?.b\` | Safe call | Returns \`null\` if \`a\` is null |
| \`a ?: b\` | Elvis | Use \`b\` when left side is null; \`b\` can be \`return\` or \`throw\` |
| \`a!!\` | Not-null assertion | Throws NPE. A code smell outside tests |
| \`a as? T\` | Safe cast | \`null\` instead of \`ClassCastException\` |
| \`lateinit var\` | Deferred init | Non-null, non-primitive \`var\`; throws \`UninitializedPropertyAccessException\` |

**Platform types** (\`String!\`) come from Java code without nullability annotations. The compiler lets you treat them as either nullable or non-null; if you pick non-null and Java returns \`null\`, you get an NPE at the assignment/usage site.`,
      examples: [
        {
          title: 'Null-safety operators in practice',
          runnable: true,
          code: `data class User(val name: String, val email: String?)

fun domainOf(user: User?): String =
    user?.email
        ?.substringAfter('@', missingDelimiterValue = "")
        ?.takeIf { it.isNotBlank() }
        ?: "unknown"

fun requireEmail(user: User): String =
    user.email ?: throw IllegalArgumentException("User \${user.name} has no email")

fun main() {
    println(domainOf(User("Ana", "ana@example.com"))) // example.com
    println(domainOf(User("Bo", null)))               // unknown
    println(domainOf(null))                            // unknown
    println(runCatching { requireEmail(User("Bo", null)) }.exceptionOrNull()?.message)
}`,
        },
        {
          title: 'Smart casts and when as an expression',
          runnable: true,
          code: `fun describe(x: Any?): String = when (x) {
    null -> "null"
    is Int -> "Int doubled = \${x * 2}"           // smart cast to Int
    is String -> "String of length \${x.length}" // smart cast to String
    is List<*> -> "List with \${x.size} items"
    else -> "Unknown: \${x::class.simpleName}"
}

fun main() {
    listOf(21, "kotlin", listOf(1, 2), 3.5, null).forEach { println(describe(it)) }
}`,
        },
      ],
      diagram: {
        title: 'Where nullability guarantees hold',
        mermaid: `flowchart LR
  K[Kotlin code<br/>String / String?] -->|compile-time checked| SAFE[Guaranteed]
  J[Java without annotations] -->|platform type String!| RISK[Unchecked: NPE possible]
  JA[Java with @Nullable/@NonNull] -->|mapped to Kotlin types| SAFE
  L[lateinit / !! / reflection] --> RISK`,
      },
      realWorld: {
        description:
          'Reading Intent extras and Bundle values: framework getters are annotated, so `getStringExtra` returns `String?`. Handle absence explicitly instead of using `!!`, and fail fast with a meaningful message when an argument is mandatory.',
        code: {
          title: 'Defensive argument handling (Android)',
          runnable: false,
          code: `class ProductActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val productId = intent.getStringExtra(EXTRA_PRODUCT_ID)
            ?: error("ProductActivity requires EXTRA_PRODUCT_ID")
        // productId is smart-cast to String from here on
    }
    companion object { const val EXTRA_PRODUCT_ID = "product_id" }
}`,
        },
      },
      mistakes: [
        'Using `!!` to silence the compiler instead of modelling absence (a sealed state or a default).',
        'Assuming a `val` property smart-casts when it has a custom getter or is declared in another module.',
        'Trusting Java/Gson-deserialized objects: Gson uses Unsafe allocation and can put `null` into non-null Kotlin fields.',
        'Overusing `lateinit` for values that could be constructor parameters or `by lazy`.',
      ],
      bestPractices: [
        'Prefer non-null types at boundaries; convert nullable inputs once, early (parse, don\'t validate).',
        'Use `?: return` / `?: error(...)` for early exits instead of nested `if (x != null)`.',
        'Annotate Java code you own with `@Nullable`/`@NonNull` (or JSpecify) so Kotlin sees real types.',
        'Use Kotlin-aware serializers (kotlinx.serialization, Moshi codegen) that respect nullability and defaults.',
      ],
      seniorNotes: [
        'Null safety is enforced by the compiler plus generated `Intrinsics.checkNotNullParameter` calls at public function entry points — these protect Kotlin code from Java callers passing null.',
        '`lateinit` exists mainly for DI/field-injection and test setup; prefer constructor injection which removes the need.',
        'Distinguish "absent" from "unknown" from "error": a `String?` can only express one of them; a sealed type can express all three.',
      ],
      interviewQA: [
        { q: 'What is a platform type?', a: 'A type coming from Java with unknown nullability, shown as `T!`. Kotlin lets you treat it as `T` or `T?`; choosing `T` wrongly causes an NPE at runtime.' },
        { q: 'When does a smart cast not work?', a: 'When the compiler cannot prove the value is stable: `var` properties, `val`s with custom getters, open properties, or properties from another module.' },
      ],
      exercise: {
        prompt: 'Write `fun parsePort(raw: String?): Int` that returns the port if it is a valid number in 1..65535 and 8080 otherwise, without using `!!` or `if` statements (use operators and `takeIf`).',
        starterCode: `fun parsePort(raw: String?): Int {
    TODO()
}

fun main() {
    println(parsePort("443"))   // 443
    println(parsePort("70000")) // 8080
    println(parsePort(null))    // 8080
    println(parsePort("abc"))   // 8080
}`,
        hints: ['`String.toIntOrNull()` returns `Int?`.', '`takeIf { it in 1..65535 }` turns invalid values into null.'],
        solution: `fun parsePort(raw: String?): Int =
    raw?.trim()?.toIntOrNull()?.takeIf { it in 1..65535 } ?: 8080`,
      },
      summary: [
        'Nullability is part of the type; the compiler forces you to handle `T?`.',
        'Guarantees end at platform types, `!!`, `lateinit` and reflection-based deserialization.',
        'Use `?.`, `?:`, `as?` and early returns to keep code flat and explicit.',
      ],
      quiz: [
        {
          id: 'kfn-q1',
          prompt: 'What does `val items: MutableList<Int> = mutableListOf()` guarantee?',
          options: ['The list contents can never change', 'The reference `items` cannot be reassigned', 'The list is thread-safe', 'Nothing — val is equivalent to var'],
          correctIndex: 1,
          explanation: '`val` makes the reference read-only. The object it points to may still be mutable.',
        },
        {
          id: 'kfn-q2',
          prompt: 'A Java method without annotations returns a `String` that may be null. You assign it to `val s: String = javaObj.name()`. What happens if it returns null?',
          options: ['Compile error', '`s` becomes the string "null"', 'An NPE is thrown at the assignment', '`s` is silently null'],
          correctIndex: 2,
          explanation: 'Platform types let you declare a non-null type; Kotlin inserts a null check at the assignment and throws an NPE.',
        },
        {
          id: 'kfn-q3',
          prompt: 'Which expression returns 0 when `s` is null or not a number?',
          options: ['s!!.toInt()', 's?.toInt() ?: 0', 's?.toIntOrNull() ?: 0', '(s as Int?) ?: 0'],
          correctIndex: 2,
          explanation: '`toInt()` throws on invalid numbers; `toIntOrNull()` returns null, which Elvis converts to 0.',
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-classes-scope-functions',
      moduleId: 'kotlin',
      title: 'Data Classes, Objects, Companions & Scope Functions',
      subtopics: ['Scope functions', 'Data classes', 'Object declarations', 'Companion objects'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Know exactly what a data class generates and its pitfalls.',
        'Use object declarations, companion objects and object expressions appropriately.',
        'Choose the right scope function (let, run, with, apply, also) by receiver and return value.',
      ],
      concept: `**Data classes** generate \`equals\`, \`hashCode\`, \`toString\`, \`componentN\` and \`copy\` — **only from properties declared in the primary constructor**. Properties declared in the body are ignored by all generated members.

**object declarations** are lazily initialized, thread-safe singletons (initialized on first access via the JVM class-initialization lock). A **companion object** is an object tied to a class, used for factory functions and constants; it is a real instance (\`Foo.Companion\`), not Java \`static\` — unless you add \`@JvmStatic\`/\`const\`.

**Scope functions** differ on two axes:

| Function | Receiver as | Returns | Typical use |
|---|---|---|---|
| \`let\` | \`it\` | lambda result | null-check + transform |
| \`run\` | \`this\` | lambda result | compute with an object's context |
| \`with(x)\` | \`this\` | lambda result | group calls on a non-null object |
| \`apply\` | \`this\` | the object | configure/builder |
| \`also\` | \`it\` | the object | side effects (logging, validation) |`,
      whyItMatters: `Data classes are the backbone of UI state (\`data class UiState(...)\`) — and \`equals\` is what StateFlow and Compose use to decide whether anything changed. Getting equality wrong causes either missed UI updates or wasted recompositions.`,
      breakdown: `**copy() is shallow.** \`state.copy(items = state.items)\` shares the same list instance; mutating it mutates both "copies".

**Equality and arrays:** a data class holding an \`Array\` or \`ByteArray\` compares by reference. Use \`List\` or override \`equals\`.

**Objects vs top-level functions:** stateless utilities are better as top-level or extension functions; an \`object\` is justified when you need an instance (implementing an interface, a DI-free singleton, a sealed subtype with no state).`,
      examples: [
        {
          title: 'Data class generated members — and what is excluded',
          runnable: true,
          code: `data class Product(val id: String, val price: Int) {
    var viewCount: Int = 0 // NOT part of equals/hashCode/toString/copy
}

fun main() {
    val a = Product("p1", 100).apply { viewCount = 5 }
    val b = Product("p1", 100)
    println(a == b)            // true — viewCount ignored
    println(a)                 // Product(id=p1, price=100)
    val discounted = a.copy(price = 80)
    println(discounted.viewCount) // 0 — body properties are not copied
    val (id, price) = discounted  // componentN destructuring
    println("$id -> $price")
}`,
        },
        {
          title: 'Choosing the right scope function',
          runnable: true,
          code: `class Request { var url = ""; var retries = 0; val headers = mutableMapOf<String, String>() }

fun main() {
    // apply: configure and return the object
    val request = Request().apply {
        url = "https://api.example.com/items"
        retries = 3
        headers["Accept"] = "application/json"
    }

    // also: side effect without changing the chain's value
    val ids = listOf(3, 1, 2).sorted().also { println("Sorted: $it") }

    // let: null-safe transformation
    val token: String? = System.getenv("TOKEN")
    val header = token?.let { "Bearer $it" } ?: "anonymous"

    // run: compute a value using the receiver's context
    val summary = request.run { "$url (retries=$retries, headers=\${headers.size})" }

    println(ids); println(header); println(summary)
}`,
        },
        {
          title: 'Companion factory with a private constructor',
          runnable: true,
          code: `class Email private constructor(val value: String) {
    companion object {
        private val REGEX = Regex("^[^@\\\\s]+@[^@\\\\s]+\\\\.[^@\\\\s]+$")
        fun parse(raw: String): Email? = raw.trim().takeIf { REGEX.matches(it) }?.let(::Email)
    }
    override fun toString() = value
}

fun main() {
    println(Email.parse(" dev@example.com "))
    println(Email.parse("not-an-email"))
}`,
        },
      ],
      realWorld: {
        description:
          'UI state as an immutable data class updated with `copy` inside `MutableStateFlow.update`, which retries atomically under contention.',
        code: {
          title: 'Immutable UI state updates',
          runnable: false,
          code: `data class CartUiState(
    val items: List<CartItem> = emptyList(),
    val isLoading: Boolean = false,
    val error: String? = null,
)

class CartViewModel(private val repo: CartRepository) : ViewModel() {
    private val _state = MutableStateFlow(CartUiState())
    val state: StateFlow<CartUiState> = _state.asStateFlow()

    fun remove(id: String) = _state.update { s -> s.copy(items = s.items.filterNot { it.id == id }) }
}`,
        },
      },
      mistakes: [
        'Putting mutable collections (MutableList) inside UI-state data classes and mutating them in place — StateFlow sees an equal object and never emits.',
        'Using `Array` properties in data classes and expecting structural equality.',
        'Nesting scope functions (`let` inside `apply` inside `run`) until `this`/`it` become ambiguous.',
        'Using a companion object purely as a namespace for utilities that should be top-level functions.',
      ],
      bestPractices: [
        'Keep data classes immutable: `val` properties and read-only `List`/`Map` types.',
        'Use `apply` for configuration, `also` for side effects, `let` for nullable transforms — keep chains short.',
        'Use `const val` in companion objects for compile-time constants (inlined, no getter).',
        'Use private constructors + companion factories to enforce invariants (smart constructors).',
      ],
      seniorNotes: [
        'Data class `hashCode` is computed every call; a deep immutable state tree can make equality checks in `distinctUntilChanged`/Compose non-trivial. Keep state granular.',
        'Adding a property to a public data class is a binary-incompatible change (constructor, componentN, copy signatures change). Libraries often avoid data classes in public API for this reason.',
        '`object` initialization happens on first access; heavy work there can cause jank on the main thread or deadlocks with cyclic initialization.',
      ],
      interviewQA: [
        { q: 'Which properties participate in data class equals?', a: 'Only properties declared in the primary constructor.' },
        { q: 'Difference between apply and also?', a: 'Both return the receiver. `apply` exposes it as `this` (configuration), `also` as `it` (side effects).' },
      ],
      exercise: {
        prompt: 'Create a `Money` class whose instances can only be created through `Money.of(amountCents: Long, currency: String)`, which rejects negative amounts and non-3-letter currencies by returning null. Two Money values with the same amount and currency must be equal.',
        starterCode: `// Implement Money here

fun main() {
    println(Money.of(1999, "EUR"))
    println(Money.of(-1, "EUR"))
    println(Money.of(100, "EURO"))
    println(Money.of(5, "USD") == Money.of(5, "USD"))
}`,
        hints: ['A data class with a private constructor still generates equals/hashCode.', 'Note: since Kotlin 2.0.20, `copy` follows the constructor visibility when opted in; mention it if asked.'],
        solution: `data class Money private constructor(val amountCents: Long, val currency: String) {
    companion object {
        fun of(amountCents: Long, currency: String): Money? =
            if (amountCents >= 0 && currency.length == 3 && currency.all { it.isUpperCase() })
                Money(amountCents, currency) else null
    }
}`,
      },
      summary: [
        'Data classes generate members only from primary-constructor properties; `copy` is shallow.',
        '`object` = lazy thread-safe singleton; companion = per-class object, not static by default.',
        'Pick scope functions by receiver (`this` vs `it`) and return value (result vs receiver).',
      ],
      quiz: [
        {
          id: 'kcl-q1',
          prompt: 'Which scope function returns the lambda result and exposes the receiver as `this`?',
          options: ['apply', 'also', 'run', 'let'],
          correctIndex: 2,
          explanation: '`run` (and `with`) use `this` and return the lambda result. `apply` returns the receiver.',
        },
        {
          id: 'kcl-q2',
          prompt: 'You call `state.copy(items = state.items)` and then mutate `items` through a MutableList cast. What happens?',
          options: ['Only the new copy changes', 'Both instances observe the change', 'copy() deep-clones lists', 'It throws ConcurrentModificationException'],
          correctIndex: 1,
          explanation: '`copy` is shallow — both instances reference the same list object.',
        },
        {
          id: 'kcl-q3',
          prompt: 'How is an `object` declaration initialized on the JVM?',
          options: ['Eagerly when the app starts', 'Lazily on first access, thread-safely', 'Every time it is referenced', 'Only after calling init()'],
          correctIndex: 1,
          explanation: 'It compiles to a class with a static INSTANCE initialized in the static initializer, which the JVM runs once on first access under a lock.',
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-sealed-classes',
      moduleId: 'kotlin',
      title: 'Sealed Classes & Interfaces for State Modelling',
      subtopics: ['Sealed classes'],
      minutes: 25,
      depth: 'full',
      objectives: [
        'Model closed hierarchies with sealed classes and sealed interfaces.',
        'Use exhaustive `when` to make illegal states unrepresentable.',
        'Choose between sealed types, enums and value classes.',
      ],
      concept: `A **sealed** class or interface restricts its direct subtypes to the same **package and module**, so the compiler knows the complete set of subtypes. That makes \`when\` exhaustive without an \`else\` branch — when you add a new subtype, every \`when\` that doesn't handle it becomes a **compile error**, not a runtime bug.

- Sealed **classes** can hold shared state in the base constructor.
- Sealed **interfaces** allow a type to belong to several hierarchies and let enums/objects implement them.
- \`data object\` (Kotlin 1.9+) gives singleton subtypes a readable \`toString\` and correct \`equals\`.`,
      whyItMatters: `Screens are naturally state machines: Loading → Content → Error, or a set of one-off events. Representing them with a sealed type instead of a bag of booleans (\`isLoading\`, \`error\`, \`data\`) eliminates contradictory states like "loading AND error AND data".`,
      breakdown: `**Enum vs sealed:** enums are a fixed set of *instances* (same shape); sealed types are a fixed set of *types* (each can carry different data).

**Generic sealed results** use variance so that \`Nothing\` subtypes fit everywhere:

\`\`\`kotlin
sealed interface Result<out T> {
    data class Success<T>(val value: T) : Result<T>
    data class Failure(val error: Throwable) : Result<Nothing>
}
\`\`\`

Because \`Result\` is covariant (\`out T\`) and \`Nothing\` is a subtype of every type, \`Failure\` is a valid \`Result<User>\`.`,
      examples: [
        {
          title: 'Exhaustive UI state rendering',
          runnable: true,
          code: `sealed interface UiState {
    data object Loading : UiState
    data class Content(val items: List<String>) : UiState
    data class Error(val message: String, val canRetry: Boolean) : UiState
}

fun render(state: UiState): String = when (state) { // no else needed
    UiState.Loading -> "⏳ loading"
    is UiState.Content -> if (state.items.isEmpty()) "∅ empty" else state.items.joinToString()
    is UiState.Error -> "⚠ \${state.message}" + if (state.canRetry) " [Retry]" else ""
}

fun main() {
    listOf(UiState.Loading, UiState.Content(listOf("a", "b")), UiState.Error("Offline", true))
        .forEach { println(render(it)) }
    println(UiState.Loading) // data object toString: Loading
}`,
        },
        {
          title: 'A covariant Result with fold',
          runnable: true,
          code: `sealed interface Outcome<out T> {
    data class Success<T>(val value: T) : Outcome<T>
    data class Failure(val error: Throwable) : Outcome<Nothing>
}

inline fun <T, R> Outcome<T>.fold(onSuccess: (T) -> R, onFailure: (Throwable) -> R): R = when (this) {
    is Outcome.Success -> onSuccess(value)
    is Outcome.Failure -> onFailure(error)
}

fun loadUser(id: Int): Outcome<String> =
    if (id > 0) Outcome.Success("user-$id") else Outcome.Failure(IllegalArgumentException("bad id $id"))

fun main() {
    println(loadUser(7).fold({ "Hello $it" }, { "Error: \${it.message}" }))
    println(loadUser(-1).fold({ "Hello $it" }, { "Error: \${it.message}" }))
}`,
        },
      ],
      diagram: {
        title: 'Screen state machine',
        mermaid: `stateDiagram-v2
  [*] --> Loading
  Loading --> Content: data loaded
  Loading --> Error: failure
  Error --> Loading: retry
  Content --> Loading: refresh`,
      },
      realWorld: {
        description: 'Modelling one-off navigation/feedback events separately from persistent state.',
        code: {
          title: 'Events as a sealed interface',
          runnable: false,
          code: `sealed interface CheckoutEvent {
    data class NavigateToReceipt(val orderId: String) : CheckoutEvent
    data class ShowSnackbar(@StringRes val message: Int) : CheckoutEvent
    data object PaymentSheetRequested : CheckoutEvent
}`,
        },
      },
      mistakes: [
        'Adding `else ->` to a `when` over a sealed type — it silently swallows new subtypes and defeats exhaustiveness.',
        'Using a sealed class where a simple enum would do (no per-case data).',
        'Modelling screen state as independent booleans that allow impossible combinations.',
      ],
      bestPractices: [
        'Prefer sealed interfaces for flexibility; use sealed classes when subtypes share constructor state.',
        'Use `data object` for stateless subtypes.',
        'Keep the hierarchy small and meaningful; nest related subtypes inside the sealed parent for discoverability.',
      ],
      seniorNotes: [
        'Sealed hierarchies are closed per module: a feature module cannot add subtypes to a core sealed type. Design public extension points as open interfaces instead.',
        'Not every screen fits a single sealed state: content + transient loading overlays often fit better as a data class with a sealed sub-property. Pragmatism beats purity.',
      ],
      interviewQA: [
        { q: 'Why avoid `else` in a when over a sealed type?', a: 'It disables the compile-time error you\'d get when a new subtype is added, turning a compile error into a silent runtime bug.' },
      ],
      exercise: {
        prompt: 'Model a payment method as a sealed interface with Card(last4), PayPal(email) and GooglePay. Write `fun label(m: PaymentMethod): String` using an exhaustive `when`.',
        starterCode: `sealed interface PaymentMethod

fun label(m: PaymentMethod): String = TODO()

fun main() {
    // print labels for each method
}`,
        solution: `sealed interface PaymentMethod {
    data class Card(val last4: String) : PaymentMethod
    data class PayPal(val email: String) : PaymentMethod
    data object GooglePay : PaymentMethod
}

fun label(m: PaymentMethod): String = when (m) {
    is PaymentMethod.Card -> "Card •••• \${m.last4}"
    is PaymentMethod.PayPal -> "PayPal (\${m.email})"
    PaymentMethod.GooglePay -> "Google Pay"
}`,
      },
      summary: [
        'Sealed types make the set of subtypes known to the compiler → exhaustive `when`.',
        'Use them to make illegal states unrepresentable.',
        'Combine with covariance and `Nothing` for ergonomic generic results.',
      ],
      quiz: [
        {
          id: 'ksl-q1',
          prompt: 'Where can direct subclasses of a sealed class be declared?',
          options: ['Anywhere', 'Only in the same file', 'In the same package and module', 'Only as nested classes'],
          correctIndex: 2,
          explanation: 'Since Kotlin 1.5, direct subtypes must be in the same package and module (not necessarily the same file).',
        },
        {
          id: 'ksl-q2',
          prompt: 'Why can `Failure : Result<Nothing>` be returned where `Result<User>` is expected?',
          options: ['Because of type erasure', 'Because Result is declared `out T` and Nothing is a subtype of every type', 'Because of smart casts', 'It cannot'],
          correctIndex: 1,
          explanation: 'Covariance means Result<Nothing> is a subtype of Result<User> since Nothing <: User.',
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-functions-lambdas-inline',
      moduleId: 'kotlin',
      title: 'Extensions, Higher-Order Functions, Lambdas & Inline',
      subtopics: ['Extension functions', 'Higher-order functions', 'Lambdas', 'Inline functions'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Explain how extension functions are dispatched (statically).',
        'Write higher-order functions and lambdas with receivers.',
        'Know what `inline`, `noinline` and `crossinline` do and when inlining hurts.',
      ],
      concept: `**Extension functions** compile to static methods taking the receiver as the first parameter. They are **resolved statically** by the declared type, not the runtime type — they don't override anything and can't access private members.

**Higher-order functions** take or return functions. Every non-inlined lambda becomes an object (a \`FunctionN\` instance); capturing lambdas allocate on each call.

**inline** copies the function body *and the lambda bodies* into the call site:
- no lambda allocation,
- **non-local returns**: \`return\` inside the lambda returns from the enclosing function,
- enables **reified** type parameters.

\`noinline\` keeps a specific lambda parameter as an object (so you can store or pass it). \`crossinline\` forbids non-local returns in a lambda that is invoked from another execution context (e.g. inside a nested object or another lambda).`,
      whyItMatters: `Kotlin's standard library (\`map\`, \`filter\`, \`let\`, \`use\`, \`synchronized\`) and Android KTX are built on these features. Understanding inlining explains why \`forEach { return }\` exits the outer function, and why \`Flow.collect\` and Compose lambdas behave as they do.`,
      breakdown: `**Lambda with receiver** — \`T.() -> Unit\` — is the foundation of Kotlin DSLs (Gradle KTS, Compose's \`Modifier\`, \`buildString\`, \`apply\`).

**Function references**: \`::isValid\`, \`String::length\`, \`::User\` (constructor), \`viewModel::onClick\` (bound reference).

**When not to inline:** large function bodies called from many places inflate bytecode; functions without lambda parameters gain nothing (the compiler warns).`,
      examples: [
        {
          title: 'Static dispatch of extensions',
          runnable: true,
          code: `open class Shape
class Circle : Shape()

fun Shape.name() = "Shape"
fun Circle.name() = "Circle"

fun printName(s: Shape) = println(s.name())

fun main() {
    printName(Circle()) // prints "Shape": resolved by declared type, not runtime type
    println(Circle().name()) // "Circle"
}`,
        },
        {
          title: 'Non-local return with inline functions',
          runnable: true,
          code: `fun firstNegative(numbers: List<Int>): Int? {
    numbers.forEach { if (it < 0) return it } // returns from firstNegative (forEach is inline)
    return null
}

fun main() {
    println(firstNegative(listOf(3, 5, -2, 7))) // -2
    listOf(1, 2, 3).forEach labeled@{
        if (it == 2) return@labeled // local return = 'continue'
        println(it)
    }
}`,
        },
        {
          title: 'A small DSL with lambdas with receivers',
          runnable: true,
          code: `class HtmlBuilder {
    private val sb = StringBuilder()
    fun h1(text: String) { sb.append("<h1>$text</h1>") }
    fun ul(block: ListBuilder.() -> Unit) { sb.append("<ul>").append(ListBuilder().apply(block).build()).append("</ul>") }
    fun build() = sb.toString()
}
class ListBuilder {
    private val items = mutableListOf<String>()
    fun li(text: String) { items += "<li>$text</li>" }
    fun build() = items.joinToString("")
}
fun html(block: HtmlBuilder.() -> Unit): String = HtmlBuilder().apply(block).build()

fun main() {
    println(html {
        h1("Senior topics")
        ul { li("Coroutines"); li("Compose") }
    })
}`,
        },
        {
          title: 'inline + noinline + crossinline',
          runnable: true,
          code: `inline fun measure(label: String, block: () -> Unit) {
    val start = System.nanoTime()
    block()
    println("$label took \${(System.nanoTime() - start) / 1_000}µs")
}

inline fun runLater(crossinline action: () -> Unit): Runnable =
    Runnable { action() } // called from another context → must be crossinline

inline fun register(onEvent: () -> Unit, noinline onError: (Throwable) -> Unit) {
    handlers += onError // stored → must be noinline
    onEvent()
}
val handlers = mutableListOf<(Throwable) -> Unit>()

fun main() {
    measure("sum") { (1..100_000).sum() }
    runLater { println("later") }.run()
    register({ println("event") }, { println("error: $it") })
    println("handlers=\${handlers.size}")
}`,
        },
      ],
      realWorld: {
        description:
          'Android KTX-style extensions keep call sites readable. Extensions on framework types should be small, discoverable and side-effect free where possible.',
        code: {
          title: 'Practical Android extensions',
          runnable: false,
          code: `fun Context.dpToPx(dp: Float): Float =
    TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, dp, resources.displayMetrics)

inline fun <reified T : Activity> Context.startActivity(block: Intent.() -> Unit = {}) {
    startActivity(Intent(this, T::class.java).apply(block))
}

// usage
context.startActivity<ProductActivity> { putExtra("id", productId) }`,
        },
      },
      mistakes: [
        'Expecting extensions to be polymorphic (they are statically dispatched).',
        'Defining extensions on `Any` or very generic types that pollute autocomplete everywhere.',
        'Marking large functions `inline` without lambda parameters, inflating bytecode with no benefit.',
        'Using `return` inside a non-inline lambda (compile error) or being surprised by non-local return in `forEach`.',
      ],
      bestPractices: [
        'Scope extensions narrowly: private/internal or inside the class that needs them.',
        'Inline small higher-order functions that are called in hot paths.',
        'Prefer function references (`::map`) when they improve readability.',
        'Use lambdas with receivers to build readable DSLs, annotated with `@DslMarker` to prevent scope leakage.',
      ],
      seniorNotes: [
        'Public inline functions can only access public API (or `@PublishedApi internal`), because their body is copied into client code — changing them requires clients to recompile.',
        '`@DslMarker` prevents implicitly calling outer receivers inside nested DSL blocks, a common source of subtle DSL bugs.',
        'Lambdas that capture nothing are compiled to singletons; capturing lambdas allocate per call — relevant in tight loops and in Compose (where `remember` can help).',
      ],
      interviewQA: [
        { q: 'Why can `forEach { return }` return from the outer function?', a: 'Because forEach is inline: the lambda body is copied into the caller, so `return` is a real return of the enclosing function.' },
        { q: 'What does crossinline mean?', a: 'The lambda is inlined but may be invoked from another execution context, so non-local returns are prohibited.' },
      ],
      exercise: {
        prompt: 'Write an inline higher-order function `retry(times: Int, block: () -> T): T` that retries the block on exception and rethrows the last exception after `times` failures.',
        starterCode: `// implement retry

fun main() {
    var calls = 0
    val result = retry(3) {
        calls++
        if (calls < 3) error("fail #$calls") else "ok after $calls"
    }
    println(result)
}`,
        hints: ['Loop `times - 1` attempts catching exceptions, then call `block()` once more outside the try.'],
        solution: `inline fun <T> retry(times: Int, block: () -> T): T {
    require(times > 0)
    repeat(times - 1) {
        try { return block() } catch (e: Exception) { /* retry */ }
    }
    return block()
}`,
      },
      summary: [
        'Extensions are static functions resolved by declared type.',
        'Lambdas are objects unless inlined; inline enables non-local returns and reified types.',
        'noinline = keep as object; crossinline = inline but no non-local return.',
      ],
      quiz: [
        {
          id: 'kfu-q1',
          prompt: 'How is an extension function `fun String.shout()` compiled for the JVM?',
          options: ['As a new method added to java.lang.String', 'As a static method taking the String as first parameter', 'Through reflection at runtime', 'As a default interface method'],
          correctIndex: 1,
          explanation: 'Extensions are syntactic sugar for static functions; the receiver becomes the first parameter.',
        },
        {
          id: 'kfu-q2',
          prompt: 'You store a lambda parameter of an inline function into a list. What modifier does it need?',
          options: ['crossinline', 'noinline', 'reified', 'none'],
          correctIndex: 1,
          explanation: 'An inlined lambda has no object to store; `noinline` keeps it as a function object.',
        },
        {
          id: 'kfu-q3',
          prompt: 'What does `T.() -> Unit` describe?',
          options: ['A suspend function', 'A function type with receiver T', 'An extension property', 'A generic constraint'],
          correctIndex: 1,
          explanation: 'Lambdas with receiver are the basis of DSLs and scope functions like apply.',
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-generics-variance',
      moduleId: 'kotlin',
      title: 'Generics, Variance & Reified Types',
      subtopics: ['Generics', 'Covariance and contravariance', 'Reified types'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Explain invariance, covariance (`out`) and contravariance (`in`) with examples.',
        'Use declaration-site vs use-site variance and star projections.',
        'Use `reified` to access type information at runtime and know its limits.',
      ],
      concept: `By default, generic types are **invariant**: \`MutableList<String>\` is *not* a \`MutableList<Any>\` — otherwise you could add an \`Int\` into a list of strings.

- **Covariance (\`out T\`)**: the type only *produces* \`T\`. \`List<out E>\` lets \`List<String>\` be used as \`List<Any>\`. *Producer = out.*
- **Contravariance (\`in T\`)**: the type only *consumes* \`T\`. \`Comparator<in T>\` lets a \`Comparator<Any>\` sort a list of strings. *Consumer = in.*
- **Declaration-site variance** (\`interface Source<out T>\`) is set once for the type; **use-site variance** (\`fun copy(from: Array<out Any>, to: Array<Any>)\`) applies to one usage (Java's \`? extends\` / \`? super\`).
- **Star projection** \`List<*>\` means "a list of some unknown type": you can read \`Any?\` but cannot write.

**Type erasure:** generic type arguments are erased at runtime on the JVM — \`list is List<String>\` cannot be checked. An **\`inline fun <reified T>\`** works around this because the body is inlined at each call site, where the concrete type is known.`,
      whyItMatters: `Variance shows up in everyday Android APIs: \`StateFlow<out T>\`, \`Flow<out T>\`, \`List<out E>\`, \`Comparator<in T>\`, \`(T) -> R\` (which is \`Function1<in T, out R>\`). Reified generics power \`viewModels<VM>()\`, \`hiltViewModel<VM>()\`, Retrofit's \`create<T>()\` extension and type-safe navigation.`,
      breakdown: `**Bounds:** \`fun <T : Comparable<T>> max(a: T, b: T)\` constrains T. Multiple bounds use \`where T : CharSequence, T : Comparable<T>\`.

**Why \`out\` positions matter:** in \`interface Producer<out T>\`, T may appear only as return types (out-position). The compiler enforces this; \`@UnsafeVariance\` overrides it (used inside \`List.contains(element: @UnsafeVariance E)\`).

**Reified limits:** only for inline functions; cannot be called from Java; and \`reified T\` resolves to the *static* type at the call site, so \`List<String>\` inside reified still erases its own argument unless you use \`typeOf<T>()\`.`,
      examples: [
        {
          title: 'Covariance and contravariance in action',
          runnable: true,
          code: `interface Producer<out T> { fun produce(): T }
interface Consumer<in T> { fun consume(item: T) }

open class Animal(val name: String)
class Cat(name: String) : Animal(name)

fun main() {
    val catProducer: Producer<Cat> = object : Producer<Cat> { override fun produce() = Cat("Tom") }
    val animalProducer: Producer<Animal> = catProducer // OK: out = covariant
    println(animalProducer.produce().name)

    val animalConsumer: Consumer<Animal> = object : Consumer<Animal> {
        override fun consume(item: Animal) = println("Feeding \${item.name}")
    }
    val catConsumer: Consumer<Cat> = animalConsumer // OK: in = contravariant
    catConsumer.consume(Cat("Kitty"))

    // Comparator<in T>: a comparator of Any can sort Strings
    val byHash = Comparator<Any> { a, b -> a.hashCode().compareTo(b.hashCode()) }
    println(listOf("b", "a", "c").sortedWith(byHash))
}`,
        },
        {
          title: 'Use-site variance (Java wildcards)',
          runnable: true,
          code: `fun copy(from: Array<out Any>, to: Array<in Any>) {
    for (i in from.indices) to[i] = from[i]
}

fun main() {
    val ints: Array<Int> = arrayOf(1, 2, 3)
    val any = arrayOfNulls<Any>(3)
    copy(ints, any) // Array<Any?> is accepted where Array<in Any> is expected
    println(any.toList())
}`,
        },
        {
          title: 'Reified type parameters',
          runnable: true,
          code: `inline fun <reified T> List<Any>.filterIsType(): List<T> = filter { it is T }.map { it as T }

inline fun <reified T : Enum<T>> enumValueOrNull(name: String): T? =
    enumValues<T>().firstOrNull { it.name.equals(name, ignoreCase = true) }

enum class Theme { LIGHT, DARK }

fun main() {
    val mixed: List<Any> = listOf(1, "two", 3.0, "four", 5)
    println(mixed.filterIsType<String>())   // [two, four]
    println(enumValueOrNull<Theme>("dark")) // DARK
    println(enumValueOrNull<Theme>("blue")) // null
}`,
        },
      ],
      diagram: {
        title: 'Variance cheat sheet',
        mermaid: `flowchart TB
  subgraph Covariant["out T — producer"]
    A1["List&lt;Cat&gt;"] -->|is a| A2["List&lt;Animal&gt;"]
  end
  subgraph Contravariant["in T — consumer"]
    B1["Comparator&lt;Animal&gt;"] -->|is a| B2["Comparator&lt;Cat&gt;"]
  end
  subgraph Invariant["T — both"]
    C1["MutableList&lt;Cat&gt;"] -.-x|not a| C2["MutableList&lt;Animal&gt;"]
  end`,
      },
      realWorld: {
        description:
          'A type-safe, generic preferences wrapper using reified types for DataStore-like keys, avoiding stringly-typed casts at call sites.',
        code: {
          title: 'Reified ViewModel factory helper (Android)',
          runnable: false,
          code: `inline fun <reified VM : ViewModel> viewModelFactory(crossinline create: () -> VM) =
    object : ViewModelProvider.Factory {
        @Suppress("UNCHECKED_CAST")
        override fun <T : ViewModel> create(modelClass: Class<T>): T {
            require(modelClass.isAssignableFrom(VM::class.java)) { "Unknown class $modelClass" }
            return create() as T
        }
    }`,
        },
      },
      mistakes: [
        'Exposing `MutableList<T>` where `List<T>` would allow covariant usage and prevent outside mutation.',
        'Trying `is List<String>` checks — erased at runtime; use `is List<*>` and check elements.',
        'Reaching for `@Suppress("UNCHECKED_CAST")` everywhere instead of designing variance correctly.',
      ],
      bestPractices: [
        'Remember PECS: Producer-Extends (out), Consumer-Super (in).',
        'Declare variance at declaration site when a type is naturally a producer or consumer.',
        'Expose read-only interfaces (`List`, `StateFlow`) from classes and keep mutable versions private.',
      ],
      seniorNotes: [
        'Function types are variant: `(Animal) -> Cat` is a subtype of `(Cat) -> Animal` — parameters contravariant, results covariant.',
        '`typeOf<T>()` (with reified T) preserves full generic information (e.g. `List<String>`) and is what kotlinx.serialization uses for `serializer<T>()`.',
        'Variance is a design tool: if your interface needs `@UnsafeVariance`, revisit the design.',
      ],
      interviewQA: [
        { q: 'Why is MutableList invariant but List covariant?', a: 'MutableList both reads and writes T; allowing List<Cat> as MutableList<Animal> would let you insert a Dog. List only produces T, so covariance is safe.' },
        { q: 'Why can reified only be used with inline functions?', a: 'The type argument is erased in normal calls; inlining copies the body into the call site where the concrete type is known and substituted.' },
      ],
      exercise: {
        prompt: 'Write a generic `fun <T : Comparable<T>> List<T>.isSorted(): Boolean` and a reified `inline fun <reified T> Map<String, Any>.getTyped(key: String): T?` that returns the value only when it has type T.',
        starterCode: `// implement isSorted and getTyped

fun main() {
    println(listOf(1, 2, 2, 5).isSorted())   // true
    println(listOf("b", "a").isSorted())     // false
    val prefs: Map<String, Any> = mapOf("count" to 3, "name" to "Ana")
    println(prefs.getTyped<Int>("count"))    // 3
    println(prefs.getTyped<Int>("name"))     // null
}`,
        solution: `fun <T : Comparable<T>> List<T>.isSorted(): Boolean = zipWithNext().all { (a, b) -> a <= b }

inline fun <reified T> Map<String, Any>.getTyped(key: String): T? = this[key] as? T`,
      },
      summary: [
        'Invariant by default; `out` = producer (covariant), `in` = consumer (contravariant).',
        'Star projection = unknown type, read-only as Any?.',
        'Generics are erased; `inline` + `reified` recovers the type at each call site.',
      ],
      quiz: [
        {
          id: 'kgv-q1',
          prompt: 'Which declaration allows `Box<Cat>` to be assigned to `Box<Animal>`?',
          options: ['class Box<T>', 'class Box<in T>', 'class Box<out T>', 'class Box<*>'],
          correctIndex: 2,
          explanation: 'Covariance (`out`) preserves the subtyping direction.',
        },
        {
          id: 'kgv-q2',
          prompt: 'What can you do with a `MutableList<*>`?',
          options: ['Add any element', 'Read elements as Any?', 'Nothing', 'Cast-free add of Any'],
          correctIndex: 1,
          explanation: 'Star projection is out-projected for reads (Any?) and in-projected to Nothing for writes.',
        },
        {
          id: 'kgv-q3',
          prompt: '`Comparator` is declared as `Comparator<in T>`. Which is valid?',
          options: ['Use Comparator<String> to sort List<Any>', 'Use Comparator<Any> to sort List<String>', 'Neither', 'Both'],
          correctIndex: 1,
          explanation: 'A comparator that can compare any objects can certainly compare strings (contravariance).',
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-delegation-collections',
      moduleId: 'kotlin',
      title: 'Delegation, Collections & Functional Programming',
      subtopics: ['Delegation', 'Collections', 'Functional programming'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Use class delegation (`by`) as an alternative to inheritance.',
        'Use property delegates: lazy, observable, vetoable, map-backed and custom.',
        'Choose between eager collection operations and lazy sequences.',
        'Apply functional techniques: immutability, pure functions, fold/reduce, groupBy/associate.',
      ],
      concept: `**Class delegation** — \`class Logging(private val inner: Repo) : Repo by inner\` — generates forwarding methods for the whole interface; you override only what you need. It implements the Decorator pattern without boilerplate and favours composition over inheritance.

**Property delegation** — \`val x by delegate\` — routes \`get\`/\`set\` through an object with \`getValue\`/\`setValue\` operators:
- \`by lazy { }\` — computed on first access; default mode \`SYNCHRONIZED\` (thread-safe, with a lock).
- \`Delegates.observable\` / \`vetoable\` — react to or reject changes.
- \`by map\` — read properties from a \`Map\`.
- Android: \`by viewModels()\`, \`by remember { mutableStateOf() }\`, \`by preferencesDataStore\`.

**Collections vs Sequences:** collection operations are **eager** — each step creates an intermediate list. \`Sequence\` operations are **lazy** and **vertical** — each element passes through the whole pipeline, and terminal operations like \`first\` can short-circuit.`,
      whyItMatters: `Delegation is used everywhere in modern Android (\`by viewModels()\`, Compose state \`by remember\`, \`by lazy\` DI fields). Collection pipelines are in every mapper and ViewModel; choosing poorly can allocate thousands of temporary lists on the main thread.`,
      breakdown: `**Eager vs lazy:**

\`\`\`text
list.map { }.filter { }.first()      // map ALL → filter ALL → take first
seq.map { }.filter { }.first()       // element 1: map→filter→found? stop
\`\`\`

Use sequences for: large inputs, long chains, short-circuiting terminal ops (\`first\`, \`take\`, \`any\`), or infinite generators (\`generateSequence\`). Use lists for small collections — sequence overhead (iterator objects, no size info) can be slower.

**Functional toolkit:** \`fold\`, \`reduce\`, \`groupBy\`, \`associateBy\`, \`partition\`, \`chunked\`, \`windowed\`, \`zip\`, \`flatMap\`, \`sumOf\`, \`buildList\`.`,
      examples: [
        {
          title: 'Class delegation as a decorator',
          runnable: true,
          code: `interface UserRepository {
    fun find(id: Int): String?
    fun all(): List<String>
}

class InMemoryUserRepository : UserRepository {
    private val users = mapOf(1 to "Ana", 2 to "Bo")
    override fun find(id: Int) = users[id]
    override fun all() = users.values.toList()
}

class CachingUserRepository(private val inner: UserRepository) : UserRepository by inner {
    private val cache = mutableMapOf<Int, String?>()
    override fun find(id: Int): String? = cache.getOrPut(id) {
        println("cache miss for $id")
        inner.find(id)
    }
    // all() is forwarded automatically
}

fun main() {
    val repo = CachingUserRepository(InMemoryUserRepository())
    println(repo.find(1)); println(repo.find(1)); println(repo.all())
}`,
        },
        {
          title: 'Property delegates',
          runnable: true,
          code: `import kotlin.properties.Delegates

class Settings(map: Map<String, Any?>) {
    val theme: String by map
    val fontSize: Int by map

    var volume: Int by Delegates.vetoable(5) { _, _, new -> new in 0..10 }
    var username: String by Delegates.observable("guest") { _, old, new -> println("username: $old → $new") }

    val expensive: String by lazy {
        println("computing once...")
        "computed"
    }
}

fun main() {
    val s = Settings(mapOf("theme" to "dark", "fontSize" to 14))
    println("\${s.theme} \${s.fontSize}")
    s.volume = 50; println(s.volume) // rejected → 5
    s.username = "ana"
    println(s.expensive); println(s.expensive)
}`,
        },
        {
          title: 'Eager collections vs lazy sequences',
          runnable: true,
          code: `fun main() {
    var ops = 0
    val eager = (1..1_000).map { ops++; it * 2 }.filter { ops++; it % 3 == 0 }.first()
    println("eager result=$eager ops=$ops")

    ops = 0
    val lazy = (1..1_000).asSequence().map { ops++; it * 2 }.filter { ops++; it % 3 == 0 }.first()
    println("lazy  result=$lazy ops=$ops")

    val fib = generateSequence(0 to 1) { (a, b) -> b to a + b }.map { it.first }
    println(fib.take(10).toList())
}`,
        },
        {
          title: 'Functional transformations',
          runnable: true,
          code: `data class Order(val customer: String, val total: Double, val status: String)

fun main() {
    val orders = listOf(
        Order("ana", 120.0, "PAID"), Order("bo", 40.0, "PENDING"),
        Order("ana", 60.0, "PAID"), Order("cy", 300.0, "REFUNDED"),
    )
    val revenueByCustomer = orders.filter { it.status == "PAID" }
        .groupBy({ it.customer }, { it.total })
        .mapValues { (_, totals) -> totals.sum() }
    println(revenueByCustomer)

    val (paid, other) = orders.partition { it.status == "PAID" }
    println("paid=\${paid.size} other=\${other.size}")

    val total = orders.fold(0.0) { acc, o -> acc + o.total }
    println("total=$total")
    println(orders.associateBy { it.customer }.keys) // last wins for duplicate keys
}`,
        },
      ],
      realWorld: {
        description:
          'Mapping a network DTO list into domain models inside a repository — pure functions, no shared mutable state, easy to unit test.',
        code: {
          title: 'Pure mapper functions',
          runnable: true,
          code: `data class ProductDto(val id: String?, val title: String?, val priceCents: Long?)
data class Product(val id: String, val title: String, val price: Double)

fun ProductDto.toDomainOrNull(): Product? {
    val id = id ?: return null
    val price = priceCents ?: return null
    return Product(id, title.orEmpty().ifBlank { "Untitled" }, price / 100.0)
}

fun main() {
    val dtos = listOf(ProductDto("1", "Shoes", 4999), ProductDto(null, "Broken", 1), ProductDto("3", "", 100))
    println(dtos.mapNotNull { it.toDomainOrNull() })
}`,
        },
      },
      mistakes: [
        'Using `by lazy` with default SYNCHRONIZED mode for main-thread-only values (use `LazyThreadSafetyMode.NONE` when single-threaded and hot).',
        'Converting everything to sequences: small lists are usually faster eagerly.',
        'Calling a terminal operation twice on a one-shot Sequence (e.g. from `Sequence { iterator }` / `constrainOnce`).',
        'Using `associateBy` when keys can repeat — earlier values are silently overwritten.',
      ],
      bestPractices: [
        'Favour composition via interface delegation over inheritance from concrete classes.',
        'Expose read-only collection types; build with `buildList {}` / `buildMap {}`.',
        'Keep mapping/transform logic in pure functions that are trivial to test.',
      ],
      seniorNotes: [
        'Class delegation forwards to the instance captured at construction time — it does not observe later reassignment, and calls inside the delegate do not dispatch back to your overrides (no "self" polymorphism).',
        'Kotlin\'s read-only `List` is not immutable: it may be a view over a MutableList. For true immutability across APIs, consider kotlinx.collections.immutable (also helps Compose stability).',
        '`by lazy` holds the initializer lambda until first access — capturing an Activity/Context there can leak.',
      ],
      interviewQA: [
        { q: 'When would you use a Sequence over a List?', a: 'Large inputs, multi-step pipelines, short-circuiting terminal ops or infinite generation. For small collections, lists are often faster.' },
        { q: 'What does `class A(b: B) : B by b` do?', a: 'Generates implementations of interface B that forward to b; A can override selected members — composition over inheritance.' },
      ],
      exercise: {
        prompt: 'Given a list of log lines `"LEVEL|tag|message"`, return a `Map<String, Int>` of error counts per tag, sorted by count descending, using only functional operations.',
        starterCode: `fun errorCountsByTag(lines: List<String>): Map<String, Int> = TODO()

fun main() {
    val logs = listOf("ERROR|net|timeout", "INFO|ui|click", "ERROR|db|lock", "ERROR|net|503", "WARN|net|slow")
    println(errorCountsByTag(logs)) // {net=2, db=1}
}`,
        solution: `fun errorCountsByTag(lines: List<String>): Map<String, Int> =
    lines.asSequence()
        .map { it.split('|') }
        .filter { it.size == 3 && it[0] == "ERROR" }
        .groupingBy { it[1] }
        .eachCount()
        .entries.sortedByDescending { it.value }
        .associate { it.key to it.value }`,
      },
      summary: [
        'Class delegation = generated forwarding; ideal for decorators.',
        'Property delegates encapsulate get/set behaviour (lazy, observable, vetoable, map).',
        'Collections are eager; sequences are lazy and element-by-element.',
      ],
      quiz: [
        {
          id: 'kdc-q1',
          prompt: 'What is the default thread-safety mode of `by lazy {}`?',
          options: ['NONE', 'PUBLICATION', 'SYNCHRONIZED', 'It is not thread-safe'],
          correctIndex: 2,
          explanation: 'SYNCHRONIZED uses a lock so the initializer runs at most once.',
        },
        {
          id: 'kdc-q2',
          prompt: '`(1..1_000_000).asSequence().map { it * 2 }.first()` — how many times does map run?',
          options: ['1', '1,000,000', '2', '0'],
          correctIndex: 0,
          explanation: 'Sequences are lazy; `first()` pulls just one element through the pipeline.',
        },
      ],
    },
    // ─────────────────────────────────────────────────────────────────────────
    {
      id: 'kotlin-solid',
      moduleId: 'kotlin',
      title: 'SOLID Principles in Idiomatic Kotlin',
      subtopics: ['SOLID principles'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Explain each SOLID principle with an Android-relevant example.',
        'Use Kotlin features (interfaces, sealed types, delegation, function types) to apply them.',
        'Recognise when strict SOLID adds needless indirection.',
      ],
      concept: `- **S — Single Responsibility:** a class should have one reason to change. A ViewModel that formats prices, calls the network and writes to the DB has three.
- **O — Open/Closed:** open for extension, closed for modification. Add a new payment method by adding a type, not by editing a giant \`when\` in five places. (Sealed types deliberately trade this off for exhaustiveness — choose consciously.)
- **L — Liskov Substitution:** subtypes must honour the contract of their base type. A \`ReadOnlyCache\` that throws in \`put()\` violates LSP for a \`Cache\` interface.
- **I — Interface Segregation:** clients shouldn't depend on methods they don't use. Split \`UserRepository\` into \`UserReader\`/\`UserWriter\` when consumers differ.
- **D — Dependency Inversion:** high-level policy depends on abstractions; details (Retrofit, Room) implement them. This is what makes ViewModels testable with fakes.`,
      whyItMatters: `SOLID is the vocabulary used in architecture reviews and interviews. More importantly, DIP and SRP are what make Android code testable without Robolectric and what enable modularization (feature modules depend on API modules, not implementations).`,
      breakdown: `Kotlin-specific tools:

| Principle | Kotlin tool |
|---|---|
| SRP | small classes, top-level/extension functions for pure helpers |
| OCP | interfaces + DI, strategy as function types \`(Order) -> Money\` |
| LSP | \`final\` by default; \`open\` is an explicit design decision |
| ISP | \`fun interface\`, small interfaces, interface delegation |
| DIP | constructor injection of interfaces, \`internal\` implementations |`,
      examples: [
        {
          title: 'OCP + DIP with strategies',
          runnable: true,
          code: `fun interface DiscountPolicy { fun apply(totalCents: Long): Long }

val noDiscount = DiscountPolicy { it }
val blackFriday = DiscountPolicy { it * 70 / 100 }
fun loyalty(years: Int) = DiscountPolicy { total -> total - minOf(years * 500L, total / 5) }

class CheckoutCalculator(private val policies: List<DiscountPolicy>) { // depends on abstraction
    fun finalTotal(totalCents: Long): Long = policies.fold(totalCents) { acc, p -> p.apply(acc) }
}

fun main() {
    // New policies are added without modifying CheckoutCalculator (OCP)
    val calc = CheckoutCalculator(listOf(blackFriday, loyalty(3)))
    println(calc.finalTotal(10_000)) // 10000 → 7000 → 5600
    println(CheckoutCalculator(listOf(noDiscount)).finalTotal(10_000))
}`,
        },
        {
          title: 'ISP: segregated interfaces + LSP-safe implementations',
          runnable: true,
          code: `interface Reader<K, V> { fun get(key: K): V? }
interface Writer<K, V> { fun put(key: K, value: V) }

class MemoryStore<K, V> : Reader<K, V>, Writer<K, V> {
    private val map = HashMap<K, V>()
    override fun get(key: K) = map[key]
    override fun put(key: K, value: V) { map[key] = value }
}

// A read-only consumer depends only on Reader — no throwing put() needed (LSP preserved)
class PriceFormatter(private val rates: Reader<String, Double>) {
    fun format(eur: Double, currency: String): String =
        rates.get(currency)?.let { "%.2f %s".format(eur * it, currency) } ?: "n/a"
}

fun main() {
    val store = MemoryStore<String, Double>().apply { put("USD", 1.1); put("GBP", 0.85) }
    val formatter = PriceFormatter(store)
    println(formatter.format(10.0, "USD"))
    println(formatter.format(10.0, "JPY"))
}`,
        },
      ],
      diagram: {
        title: 'Dependency inversion in an Android feature',
        mermaid: `flowchart LR
  VM[CheckoutViewModel] --> UC[PlaceOrderUseCase]
  UC --> RI[[OrderRepository interface]]
  IMPL[OrderRepositoryImpl] -.implements.-> RI
  IMPL --> API[Retrofit OrderApi]
  IMPL --> DAO[Room OrderDao]
  style RI fill:#7C83FF,color:#fff`,
      },
      realWorld: {
        description:
          'Splitting a 1,000-line "ProfileManager" into focused collaborators: `ProfileRepository` (data), `AvatarUploader` (I/O), `ProfileValidator` (pure rules) and a thin ViewModel that orchestrates them. Each is testable in isolation with fakes.',
      },
      mistakes: [
        'Creating an interface for every class "for SOLID" even when there is exactly one implementation and no test seam needed.',
        'Inheritance hierarchies (BaseActivity → BaseFeatureActivity → …) that violate LSP and SRP.',
        'Confusing Dependency Inversion (a design principle) with Dependency Injection (a technique).',
      ],
      bestPractices: [
        'Introduce abstractions at architectural boundaries (data sources, platform services, clocks, dispatchers).',
        'Use `fun interface` or function types for single-method strategies.',
        'Keep classes `final` (Kotlin default) unless designed for extension.',
      ],
      seniorNotes: [
        'SOLID is a set of heuristics, not laws. Senior engineers weigh indirection cost: every interface is another hop for readers.',
        'Inject time (`Clock`), randomness and dispatchers — hidden dependencies on these are the most common blockers to deterministic tests.',
        'Sealed hierarchies intentionally violate OCP in exchange for exhaustiveness; that is appropriate for closed domains (UI state) and wrong for plugin-style extension points.',
      ],
      interviewQA: [
        { q: 'Dependency Inversion vs Dependency Injection?', a: 'DIP: high-level modules depend on abstractions, not details. DI: a technique for supplying dependencies from outside. DI is one common way to achieve DIP.' },
      ],
      exercise: {
        prompt: 'A `NotificationService` has `sendEmail`, `sendSms` and `sendPush`, and a `when(channel)` inside `notify()`. Refactor it so adding a new channel does not modify existing code.',
        starterCode: `class NotificationService {
    fun notify(channel: String, msg: String) = when (channel) {
        "email" -> println("EMAIL: $msg")
        "sms" -> println("SMS: $msg")
        else -> error("unknown")
    }
}`,
        solution: `fun interface Notifier { fun send(msg: String) }

class NotificationService(private val notifiers: Map<String, Notifier>) {
    fun notify(channel: String, msg: String) =
        notifiers[channel]?.send(msg) ?: error("Unknown channel $channel")
}

fun main() {
    val service = NotificationService(mapOf(
        "email" to Notifier { println("EMAIL: $it") },
        "push" to Notifier { println("PUSH: $it") },
    ))
    service.notify("push", "Order shipped")
}`,
      },
      summary: [
        'SRP, OCP, LSP, ISP, DIP — each reduces the blast radius of change.',
        'Kotlin helps via final-by-default, fun interfaces, delegation and sealed types.',
        'Apply at boundaries; avoid ceremony where it buys nothing.',
      ],
      quiz: [
        {
          id: 'ksd-q1',
          prompt: 'A `ReadOnlyList` subclass of `MutableList` throws on `add()`. Which principle is violated?',
          options: ['SRP', 'OCP', 'LSP', 'DIP'],
          correctIndex: 2,
          explanation: 'Callers of MutableList expect add() to work; the subtype is not substitutable.',
        },
        {
          id: 'ksd-q2',
          prompt: 'Which change best applies Dependency Inversion to a ViewModel that creates `RetrofitApi()` internally?',
          options: ['Make the API a singleton object', 'Inject an interface (e.g. ProductRepository) through the constructor', 'Use lateinit', 'Move it into a companion object'],
          correctIndex: 1,
          explanation: 'The ViewModel should depend on an abstraction supplied from outside.',
        },
      ],
    },
  ],
}

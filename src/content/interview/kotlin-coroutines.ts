import type { InterviewQuestion } from '../types'

export const kotlinQuestions: InterviewQuestion[] = [
  {
    id: 'iq-k-01', moduleId: 'kotlin', type: 'multiple-choice', level: 'Mid-level', concept: 'Data classes',
    question: 'Given `data class User(val id: Int) { var name: String = "" }`, what does `User(1).apply { name = "A" } == User(1).apply { name = "B" }` evaluate to?',
    options: ['true', 'false', 'Compile error', 'Depends on hashCode'], correctIndex: 0,
    expectedAnswer: 'true — `name` is declared in the class body, so it is excluded from the generated equals().',
    explanation: 'Generated members (equals, hashCode, toString, copy, componentN) only consider primary-constructor properties.',
    whyCorrect: 'Both instances have id = 1, the only property used by equals.',
    commonMistakes: ['Assuming all properties participate in equality.', 'Thinking body properties are copied by copy().'],
    followUps: ['How would you include `name` in equality?', 'What happens to `name` after `copy()`?'],
    relatedTopics: ['Data classes', 'Equality'], lessonId: 'kotlin-classes-scope-functions',
  },
  {
    id: 'iq-k-02', moduleId: 'kotlin', type: 'open-ended', level: 'Senior', concept: 'Null safety',
    question: 'Kotlin is "null-safe", yet production Kotlin apps still crash with NullPointerException. Explain all the ways this can happen.',
    expectedAnswer: 'Platform types from un-annotated Java; explicit `!!`; `lateinit` accessed before init (UninitializedPropertyAccessException); reflection/Unsafe-based deserializers (Gson) writing null into non-null fields; leaking `this` from constructors / initialization order issues (reading a property before it is initialized); Java callers passing null to Kotlin (guarded by intrinsics checks which throw); JNI.',
    explanation: 'The compiler enforces nullability only within Kotlin\'s type system. At boundaries (Java, reflection, init order) the guarantees weaken.',
    whyCorrect: 'Each item is a known escape hatch from compile-time checks.',
    commonMistakes: ['Saying "only !! causes NPEs".', 'Forgetting Gson and initialization order.'],
    followUps: ['How do you make Gson respect Kotlin nullability?', 'How does Kotlin protect public functions from Java nulls?'],
    relatedTopics: ['Platform types', 'Interop', 'Serialization'], lessonId: 'kotlin-fundamentals-null-safety',
  },
  {
    id: 'iq-k-03', moduleId: 'kotlin', type: 'code-analysis', level: 'Mid-level', concept: 'Extension functions',
    question: 'What does this print and why?',
    code: `open class Base
class Derived : Base()
fun Base.who() = "Base"
fun Derived.who() = "Derived"
fun main() {
    val x: Base = Derived()
    println(x.who())
}`,
    expectedAnswer: '"Base" — extension functions are resolved statically using the declared type (Base).',
    explanation: 'Extensions compile to static methods; there is no virtual dispatch on the receiver type.',
    whyCorrect: 'x\'s static type is Base, so Base.who() is chosen at compile time.',
    commonMistakes: ['Answering "Derived" by analogy with member overriding.'],
    followUps: ['What if `who` were a member function overridden in Derived?', 'Can an extension shadow a member function?'],
    relatedTopics: ['Extensions', 'Dispatch'], lessonId: 'kotlin-functions-lambdas-inline',
  },
  {
    id: 'iq-k-04', moduleId: 'kotlin', type: 'multiple-choice', level: 'Senior', concept: 'Variance',
    question: 'Which declaration lets `Source<String>` be passed where `Source<Any>` is expected, while forbidding `fun put(item: T)` in the interface?',
    options: ['interface Source<T>', 'interface Source<in T>', 'interface Source<out T>', 'interface Source<T : Any>'], correctIndex: 2,
    expectedAnswer: '`interface Source<out T>` — covariance; T may only appear in out-positions.',
    explanation: 'Covariance preserves subtyping and restricts T to return positions, so `put(item: T)` would not compile.',
    whyCorrect: 'out makes Source<String> a subtype of Source<Any>.',
    commonMistakes: ['Choosing `in` (reverses the subtyping direction).'],
    followUps: ['Why is MutableList invariant?', 'Explain @UnsafeVariance in List.contains.'],
    relatedTopics: ['Generics', 'Variance'], lessonId: 'kotlin-generics-variance',
  },
  {
    id: 'iq-k-05', moduleId: 'kotlin', type: 'open-ended', level: 'Senior', concept: 'Inline functions',
    question: 'What are the costs and benefits of marking a function `inline`? When would you avoid it?',
    expectedAnswer: 'Benefits: no lambda object allocation, non-local returns, reified type parameters, small call overhead removed. Costs: bytecode growth at each call site, public inline functions can only use public API and become part of the ABI (clients must recompile on changes), no benefit for functions without lambda params, can\'t be recursive. Avoid for large bodies, functions without function-type parameters, and unstable public APIs.',
    explanation: 'Inlining is a compile-time copy, trading code size and API flexibility for runtime efficiency.',
    whyCorrect: 'It covers performance, semantics and binary-compatibility aspects.',
    commonMistakes: ['Saying inline always makes code faster.', 'Ignoring binary compatibility.'],
    followUps: ['What does @PublishedApi do?', 'Difference between noinline and crossinline?'],
    relatedTopics: ['Inline', 'Lambdas', 'ABI'], lessonId: 'kotlin-functions-lambdas-inline',
  },
  {
    id: 'iq-k-06', moduleId: 'kotlin', type: 'debugging', level: 'Mid-level', concept: 'StateFlow & data classes',
    question: 'The UI never updates after `addItem()` is called. Find the bug.',
    code: `data class UiState(val items: MutableList<String> = mutableListOf())
class VM {
    val state = MutableStateFlow(UiState())
    fun addItem(x: String) {
        state.value.items.add(x)
        state.value = state.value
    }
}`,
    expectedAnswer: 'The list is mutated in place and the same instance is re-assigned; StateFlow compares with equals and sees an equal value, so nothing is emitted. Use immutable List and `state.update { it.copy(items = it.items + x) }`.',
    explanation: 'StateFlow is distinctUntilChanged by equality; in-place mutation also breaks Compose/diffing.',
    whyCorrect: 'Re-assigning an equal (identical) value is a no-op for StateFlow.',
    commonMistakes: ['Blaming threading.', 'Fixing by forcing emission with a counter field.'],
    followUps: ['Why is `update {}` safer than `value = value.copy()`?', 'How would Compose stability be affected?'],
    relatedTopics: ['StateFlow', 'Immutability'], lessonId: 'kotlin-classes-scope-functions',
  },
  {
    id: 'iq-k-07', moduleId: 'kotlin', type: 'trade-off', level: 'Senior', concept: 'Sealed vs enum vs open interface',
    question: 'You must model payment methods; product plans to add new methods every quarter, possibly from separate feature modules. Sealed interface, enum, or open interface?',
    expectedAnswer: 'If all methods are defined in one module and you want exhaustive handling, a sealed interface (data per subtype). If feature modules must contribute methods, an open interface + registry/strategy (sealed is closed per module). Enum only if methods carry no per-case data. Trade-off: exhaustiveness/compile-time safety vs open extensibility (OCP).',
    explanation: 'Sealed hierarchies are restricted to the same module and package; they trade OCP for exhaustiveness.',
    whyCorrect: 'It considers module boundaries, data shape and change patterns.',
    commonMistakes: ['Choosing sealed without considering cross-module extension.'],
    followUps: ['How do you keep exhaustive UI handling with an open interface?'],
    relatedTopics: ['Sealed classes', 'OCP', 'Modularization'], lessonId: 'kotlin-sealed-classes',
  },
  {
    id: 'iq-k-08', moduleId: 'kotlin', type: 'multiple-choice', level: 'Junior', concept: 'Scope functions',
    question: 'Which scope function returns the receiver and refers to it as `it`?',
    options: ['apply', 'also', 'let', 'run'], correctIndex: 1,
    expectedAnswer: '`also`.',
    explanation: 'also: it + returns receiver; apply: this + returns receiver; let: it + returns result; run: this + returns result.',
    whyCorrect: 'Only also matches both criteria.',
    commonMistakes: ['Confusing apply and also.'],
    followUps: ['Give a realistic use case for also.'],
    relatedTopics: ['Scope functions'], lessonId: 'kotlin-classes-scope-functions',
  },
  {
    id: 'iq-k-09', moduleId: 'kotlin', type: 'code-analysis', level: 'Mid-level', concept: 'Sequences',
    question: 'How many times is `map` executed, and what is printed?',
    code: `val r = listOf(1, 2, 3, 4).asSequence()
    .map { println("map $it"); it * 2 }
    .filter { it > 4 }
    .first()
println(r)`,
    expectedAnswer: 'map runs 3 times (1, 2, 3); prints "map 1", "map 2", "map 3", then 6.',
    explanation: 'Sequences process lazily element by element; first() stops at the first element passing the filter (3*2 = 6).',
    whyCorrect: 'Element 3 is the first whose doubled value exceeds 4.',
    commonMistakes: ['Assuming map runs over all elements first.'],
    followUps: ['What changes without asSequence()?', 'When are sequences slower than lists?'],
    relatedTopics: ['Collections', 'Sequences'], lessonId: 'kotlin-delegation-collections',
  },
  {
    id: 'iq-k-10', moduleId: 'kotlin', type: 'open-ended', level: 'Senior', concept: 'Delegation',
    question: 'Explain class delegation (`by`) and a pitfall when the delegate calls its own methods.',
    expectedAnswer: '`class A(d: I) : I by d` generates forwarding methods to d; A overrides what it needs. Pitfall: if d.methodX() internally calls d.methodY(), A\'s override of methodY is NOT invoked — no self-polymorphism, unlike inheritance (the delegate doesn\'t know about the wrapper).',
    explanation: 'Delegation is composition: the delegate\'s `this` is itself, not the wrapper.',
    whyCorrect: 'This is the key semantic difference from inheritance-based decoration.',
    commonMistakes: ['Assuming overrides affect delegate-internal calls.'],
    followUps: ['When would inheritance be preferable?'],
    relatedTopics: ['Delegation', 'Decorator pattern'], lessonId: 'kotlin-delegation-collections',
  },
  {
    id: 'iq-k-11', moduleId: 'kotlin', type: 'multiple-choice', level: 'Mid-level', concept: 'Reified',
    question: 'Why does `fun <T> isType(x: Any) = x is T` fail to compile?',
    options: ['T must be nullable', 'Generic types are erased; T is unknown at runtime unless the function is inline with reified T', 'is cannot be used with generics at all', 'Any cannot be checked'], correctIndex: 1,
    expectedAnswer: 'Type erasure — use `inline fun <reified T> isType(x: Any) = x is T`.',
    explanation: 'reified substitutes the concrete type at each inlined call site.',
    whyCorrect: 'Kotlin reports "Cannot check for instance of erased type: T".',
    commonMistakes: ['Thinking Kotlin keeps generic info at runtime like C#.'],
    followUps: ['Can reified functions be called from Java?'],
    relatedTopics: ['Generics', 'Erasure'], lessonId: 'kotlin-generics-variance',
  },
  {
    id: 'iq-k-12', moduleId: 'kotlin', type: 'architecture', level: 'Senior', concept: 'SOLID',
    question: 'A 900-line `ProfileManager` loads the profile from network, caches it, validates edits, uploads avatars and formats display strings. How would you refactor it applying SOLID, and what would you NOT do?',
    expectedAnswer: 'Split by responsibility: ProfileRepository (network + cache, SSOT), ProfileValidator (pure rules), AvatarUploader (I/O), formatting as UI mappers/extension functions. Depend on interfaces at I/O boundaries (DIP) for tests. Incrementally: add tests first (characterization), extract one responsibility at a time. NOT: create an interface for every class, or a generic BaseManager hierarchy; avoid big-bang rewrites.',
    explanation: 'SRP and DIP drive the split; pragmatism avoids indirection without value.',
    whyCorrect: 'It shows both principle application and judgement.',
    commonMistakes: ['Big-bang rewrite.', 'Interfaces for pure functions.'],
    followUps: ['How do you ensure no behaviour change during refactor?'],
    relatedTopics: ['SOLID', 'Refactoring'], lessonId: 'kotlin-solid',
  },
  {
    id: 'iq-k-13', moduleId: 'kotlin', type: 'code-analysis', level: 'Senior', concept: 'Non-local returns',
    question: 'What does `find()` return for listOf(1, 2, 3)?',
    code: `fun find(list: List<Int>): String {
    list.forEach { if (it == 2) return "found" }
    return "none"
}`,
    expectedAnswer: '"found" — forEach is inline, so `return` returns from `find`.',
    explanation: 'Non-local returns are allowed from lambdas passed to inline functions.',
    whyCorrect: 'The lambda body is inlined in find.',
    commonMistakes: ['Thinking return only exits the lambda (that would need return@forEach).'],
    followUps: ['How do you write "continue" semantics in forEach?'],
    relatedTopics: ['Inline', 'Lambdas'], lessonId: 'kotlin-functions-lambdas-inline',
  },
  {
    id: 'iq-k-14', moduleId: 'kotlin', type: 'multiple-choice', level: 'Mid-level', concept: 'lazy',
    question: 'A ViewModel has `private val formatter by lazy { DecimalFormat(...) }` only used on the main thread in a hot path. What is a reasonable optimization?',
    options: ['Remove lazy', 'Use lazy(LazyThreadSafetyMode.NONE)', 'Use lateinit', 'Use a companion object'], correctIndex: 1,
    expectedAnswer: 'lazy(LazyThreadSafetyMode.NONE) avoids synchronization when access is single-threaded.',
    explanation: 'Default SYNCHRONIZED mode takes a lock (after init, a volatile read); NONE is cheaper when thread confinement is guaranteed.',
    whyCorrect: 'It keeps laziness and removes unnecessary synchronization.',
    commonMistakes: ['Using NONE when accessed from multiple threads.'],
    followUps: ['When would PUBLICATION be appropriate?'],
    relatedTopics: ['Delegation', 'Threading'], lessonId: 'kotlin-delegation-collections',
  },
  {
    id: 'iq-k-15', moduleId: 'kotlin', type: 'open-ended', level: 'Expert', concept: 'Binary compatibility',
    question: 'Why do many Kotlin library authors avoid public data classes in their APIs?',
    expectedAnswer: 'Adding/reordering a constructor property changes the constructor, copy() and componentN signatures — binary-incompatible for clients compiled against the previous version. Also destructuring by position becomes brittle. Alternatives: regular classes with explicit equals/hashCode, builders, or @ConsistentCopyVisibility / careful evolution.',
    explanation: 'Generated members become part of the public ABI.',
    whyCorrect: 'It correctly identifies ABI impact of generated members.',
    commonMistakes: ['Thinking only source compatibility matters.'],
    followUps: ['How do you check binary compatibility in CI? (binary-compatibility-validator)'],
    relatedTopics: ['API design', 'Data classes'], lessonId: 'kotlin-classes-scope-functions',
  },
]

export const coroutinesQuestions: InterviewQuestion[] = [
  {
    id: 'iq-c-01', moduleId: 'coroutines', type: 'code-analysis', level: 'Senior', concept: 'Exception propagation',
    question: 'Does this crash? Explain.',
    code: `viewModelScope.launch {
    val a = async { error("boom") }
    try { a.await() } catch (e: Exception) { log(e) }
}`,
    expectedAnswer: 'Yes (the launch fails). The async child propagates its failure to its parent (the launch coroutine) as soon as it fails, cancelling it; catching at await() doesn\'t prevent that. Since viewModelScope uses SupervisorJob, other coroutines survive, but the exception from the launch reaches the uncaught handler → crash on Android unless a CoroutineExceptionHandler is installed. Fix: wrap with supervisorScope { } or coroutineScope inside try/catch.',
    explanation: 'In a non-supervisor parent, child failure cancels the parent regardless of await handling.',
    whyCorrect: 'It identifies propagation to parent and the root-level crash.',
    commonMistakes: ['Assuming try/catch around await is sufficient.'],
    followUps: ['Rewrite it correctly.', 'Where would a CoroutineExceptionHandler need to be installed?'],
    relatedTopics: ['async', 'Structured concurrency', 'Exceptions'], lessonId: 'coroutines-structured-concurrency',
  },
  {
    id: 'iq-c-02', moduleId: 'coroutines', type: 'multiple-choice', level: 'Mid-level', concept: 'Dispatchers',
    question: 'Which dispatcher is most appropriate for resizing a large bitmap already in memory?',
    options: ['Dispatchers.Main', 'Dispatchers.IO', 'Dispatchers.Default', 'Dispatchers.Unconfined'], correctIndex: 2,
    expectedAnswer: 'Dispatchers.Default — CPU-bound work.',
    explanation: 'IO is for blocking I/O; Default\'s pool size matches CPU cores to avoid oversubscription.',
    whyCorrect: 'Bitmap processing is CPU-bound.',
    commonMistakes: ['Using IO for all background work.'],
    followUps: ['What is limitedParallelism and when would you use it?'],
    relatedTopics: ['Dispatchers'], lessonId: 'coroutines-scope-context-dispatchers',
  },
  {
    id: 'iq-c-03', moduleId: 'coroutines', type: 'debugging', level: 'Senior', concept: 'Cancellation',
    question: 'After leaving the screen, logs show this loop keeps uploading. Why?',
    code: `viewModelScope.launch(Dispatchers.IO) {
    for (file in files) {
        runCatching { uploader.upload(file) } // suspend
            .onFailure { Log.w(TAG, "retry later", it) }
    }
}`,
    expectedAnswer: 'runCatching catches CancellationException thrown by upload() when the scope is cancelled, so the loop continues to the next file (and each subsequent upload throws and is swallowed again, or continues if upload doesn\'t check). Fix: rethrow CancellationException (custom suspendRunCatching) or call ensureActive() in the loop.',
    explanation: 'Cancellation relies on CancellationException propagating.',
    whyCorrect: 'runCatching catches Throwable including CancellationException.',
    commonMistakes: ['Blaming Dispatchers.IO.'],
    followUps: ['Should uploads be tied to viewModelScope at all? (WorkManager)'],
    relatedTopics: ['Cancellation', 'runCatching', 'WorkManager'], lessonId: 'coroutines-cancellation-exceptions',
  },
  {
    id: 'iq-c-04', moduleId: 'coroutines', type: 'open-ended', level: 'Senior', concept: 'Structured concurrency',
    question: 'What is structured concurrency and what problems does it solve compared to raw threads or GlobalScope?',
    expectedAnswer: 'Coroutines are launched in scopes forming a parent-child hierarchy: parents wait for children, cancellation propagates down, failures propagate up. It prevents leaks (work outliving its owner), lost exceptions, and makes lifetimes explicit (viewModelScope, lifecycleScope). GlobalScope/threads have no owner, so work continues after the UI is gone and errors may be lost.',
    explanation: 'Lifetime and error-handling are tied to lexical scope.',
    whyCorrect: 'Covers the three guarantees and their benefits.',
    commonMistakes: ['Describing only "coroutines are lightweight threads".'],
    followUps: ['When is it legitimate to outlive a screen? How do you do it safely?'],
    relatedTopics: ['Scopes', 'Jobs'], lessonId: 'coroutines-structured-concurrency',
  },
  {
    id: 'iq-c-05', moduleId: 'coroutines', type: 'multiple-choice', level: 'Mid-level', concept: 'StateFlow',
    question: 'You emit 1, 2, 3 quickly into a MutableStateFlow; a slow collector is suspended processing 0. What will it see next?',
    options: ['1, 2, 3', 'Only 3 (most likely)', 'Nothing', '0 again'], correctIndex: 1,
    expectedAnswer: 'Most likely only 3 — StateFlow is conflated.',
    explanation: 'Collectors always get the latest value; intermediate values may be skipped.',
    whyCorrect: 'Conflation is a defining property of StateFlow.',
    commonMistakes: ['Expecting StateFlow to buffer all values.'],
    followUps: ['How would you deliver every value? (SharedFlow with buffer / Channel)'],
    relatedTopics: ['StateFlow', 'Conflation'], lessonId: 'coroutines-stateflow-sharedflow',
  },
  {
    id: 'iq-c-06', moduleId: 'coroutines', type: 'trade-off', level: 'Senior', concept: 'One-off events',
    question: 'How should a ViewModel deliver one-off events (navigate, show snackbar)? Compare SharedFlow, Channel and event-as-state.',
    expectedAnswer: 'SharedFlow(replay=0): events lost when no collector (rotation, background); replay>0 re-delivers old events. Channel + receiveAsFlow: buffers until collected, single consumer, but can still be lost if collected outside lifecycle-aware scope at the wrong moment (immediate dispatch issues). Event-as-state (Google\'s recommendation): put the event in UiState and have the UI call onEventConsumed() — survives config changes and is testable, at the cost of a little boilerplate.',
    explanation: 'Each mechanism trades delivery guarantees and complexity.',
    whyCorrect: 'Shows nuanced understanding of delivery semantics.',
    commonMistakes: ['Claiming SharedFlow is always correct.'],
    followUps: ['How do you collect a Channel safely in Compose?'],
    relatedTopics: ['SharedFlow', 'Channels', 'UDF'], lessonId: 'coroutines-stateflow-sharedflow',
  },
  {
    id: 'iq-c-07', moduleId: 'coroutines', type: 'code-analysis', level: 'Mid-level', concept: 'flowOn',
    question: 'On which threads do `map` blocks A and B run when collected from Main?',
    code: `repo.stream()           // flow { emit(...) }
    .map { a(it) }        // A
    .flowOn(Dispatchers.IO)
    .map { b(it) }        // B
    .collect { render(it) }`,
    expectedAnswer: 'A (and the stream body) on IO; B and collect on Main.',
    explanation: 'flowOn affects upstream only.',
    whyCorrect: 'The operator boundary is at flowOn.',
    commonMistakes: ['Thinking flowOn changes the whole chain.'],
    followUps: ['What happens if you call withContext(IO) inside flow { } around emit?'],
    relatedTopics: ['Flow', 'Context preservation'], lessonId: 'coroutines-flow-basics',
  },
  {
    id: 'iq-c-08', moduleId: 'coroutines', type: 'system-design', level: 'Senior', concept: 'Search pipeline',
    question: 'Design a search-as-you-type feature with debouncing, cancellation of stale requests, offline fallback and error display.',
    expectedAnswer: 'TextField writes to MutableStateFlow(query) synchronously. Pipeline: debounce(300) → map(trim) → distinctUntilChanged → flatMapLatest { q -> repository.search(q) (Flow emitting cached DB results first, then network refresh) } → map to UiState (Loading/Results/Empty/Error with retry) → catch per inner flow so errors don\'t kill the outer stream → stateIn(WhileSubscribed(5000)). Repository caches results in Room for offline; network errors surface as Error with cached results if available. Tests with runTest + virtual time.',
    explanation: 'Combines operators with resilient error handling.',
    whyCorrect: 'Handles cancellation, offline and errors without terminating the main flow.',
    commonMistakes: ['Placing catch on the outer flow (terminates the pipeline on first error).', 'Debouncing the text field state.'],
    followUps: ['How do you avoid showing Loading for cached results?', 'How do you test the debounce?'],
    relatedTopics: ['debounce', 'flatMapLatest', 'Offline-first'], lessonId: 'coroutines-advanced-operators-testing',
  },
  {
    id: 'iq-c-09', moduleId: 'coroutines', type: 'multiple-choice', level: 'Senior', concept: 'CoroutineExceptionHandler',
    question: 'Where does a CoroutineExceptionHandler take effect?',
    options: ['On any coroutine where it is installed', 'Only on root coroutines or direct children of a supervisor', 'Only on async', 'Only on runBlocking'], correctIndex: 1,
    expectedAnswer: 'Root coroutines (launched directly in a scope) or direct children of SupervisorJob/supervisorScope.',
    explanation: 'Non-root children delegate exceptions to their parent.',
    whyCorrect: 'This is documented kotlinx.coroutines behaviour.',
    commonMistakes: ['Installing it on nested launches.'],
    followUps: ['Why doesn\'t it handle async exceptions?'],
    relatedTopics: ['Exceptions'], lessonId: 'coroutines-cancellation-exceptions',
  },
  {
    id: 'iq-c-10', moduleId: 'coroutines', type: 'open-ended', level: 'Expert', concept: 'Suspension internals',
    question: 'Explain how a suspend function suspends and resumes at the bytecode level.',
    expectedAnswer: 'The compiler applies CPS: adds a Continuation parameter and changes the return type to Any?. The body becomes a state machine (label field in a continuation subclass storing locals). At each suspension point it stores state, calls the suspending callee passing itself as continuation; if the callee returns COROUTINE_SUSPENDED, the function returns that up the stack, freeing the thread. Later resumeWith(result) re-enters the function (invokeSuspend) jumping to the saved label. Dispatchers intercept continuations (ContinuationInterceptor) to resume on the right thread.',
    explanation: 'Suspension is stackless: state lives in heap continuation objects.',
    whyCorrect: 'Mentions CPS, state machine, COROUTINE_SUSPENDED and interception.',
    commonMistakes: ['Saying coroutines are threads.'],
    followUps: ['What is a stackless vs stackful coroutine?'],
    relatedTopics: ['Continuations', 'State machines'], lessonId: 'coroutines-suspend-basics',
  },
  {
    id: 'iq-c-11', moduleId: 'coroutines', type: 'debugging', level: 'Mid-level', concept: 'Lifecycle-aware collection',
    question: 'Location updates keep flowing (and draining battery) while the app is in background. Why?',
    code: `override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    lifecycleScope.launch {
        viewModel.locations.collect { render(it) }
    }
}`,
    expectedAnswer: 'lifecycleScope.launch collects until DESTROYED; in background (STOPPED) the collector stays active, keeping upstream alive. Use repeatOnLifecycle(Lifecycle.State.STARTED) (or flowWithLifecycle / collectAsStateWithLifecycle in Compose), plus WhileSubscribed in the ViewModel.',
    explanation: 'Collection must stop below STARTED so upstream can stop.',
    whyCorrect: 'Identifies lifecycle scope vs lifecycle state.',
    commonMistakes: ['Suggesting launchWhenStarted (deprecated: suspends but keeps upstream alive).'],
    followUps: ['Why was launchWhenStarted deprecated?'],
    relatedTopics: ['repeatOnLifecycle', 'stateIn'], lessonId: 'coroutines-stateflow-sharedflow',
  },
  {
    id: 'iq-c-12', moduleId: 'coroutines', type: 'multiple-choice', level: 'Mid-level', concept: 'Operators',
    question: 'Two flows update independently (user, settings). You want a new UI state whenever EITHER changes. Which operator?',
    options: ['zip', 'combine', 'merge', 'flatMapConcat'], correctIndex: 1,
    expectedAnswer: 'combine.',
    explanation: 'combine emits on any source emission using the latest values; zip pairs 1:1.',
    whyCorrect: 'Matches the "latest of each" requirement.',
    commonMistakes: ['Using zip, which waits for both to emit again.'],
    followUps: ['What does merge do?'],
    relatedTopics: ['Flow operators'], lessonId: 'coroutines-flow-basics',
  },
  {
    id: 'iq-c-13', moduleId: 'coroutines', type: 'architecture', level: 'Senior', concept: 'Application scope',
    question: 'A "like" request must complete even if the user leaves the screen immediately. How do you implement it?',
    expectedAnswer: 'Optimistically update local DB; run the network call in an injected application-scoped CoroutineScope (SupervisorJob + Default/IO) from the repository (suspend function that launches into appScope and joins), so it survives ViewModel cancellation but stays structured and testable. For guaranteed delivery across process death, enqueue a WorkManager job. Never GlobalScope.',
    explanation: 'Match the lifetime of the work to the right owner.',
    whyCorrect: 'Considers screen lifetime, app lifetime and process death.',
    commonMistakes: ['Using GlobalScope or NonCancellable for the whole request.'],
    followUps: ['How do you test the app scope?'],
    relatedTopics: ['Scopes', 'WorkManager'], lessonId: 'coroutines-scope-context-dispatchers',
  },
  {
    id: 'iq-c-14', moduleId: 'coroutines', type: 'open-ended', level: 'Senior', concept: 'Testing',
    question: 'How do you make coroutine tests deterministic and fast?',
    expectedAnswer: 'Use runTest (virtual time), inject dispatchers and replace them with StandardTestDispatcher sharing the test scheduler, set Main via Dispatchers.setMain in a rule, use advanceUntilIdle/advanceTimeBy/runCurrent, use Turbine for flows, use backgroundScope for long-running collectors, avoid real delays and GlobalScope, fake time-dependent collaborators (Clock).',
    explanation: 'Control over scheduling and time removes flakiness.',
    whyCorrect: 'Covers time, dispatchers and flow assertion.',
    commonMistakes: ['Using Thread.sleep or runBlocking with real delays.'],
    followUps: ['When would you use UnconfinedTestDispatcher?'],
    relatedTopics: ['Testing', 'TestDispatchers', 'Turbine'], lessonId: 'coroutines-advanced-operators-testing',
  },
  {
    id: 'iq-c-15', moduleId: 'coroutines', type: 'code-analysis', level: 'Expert', concept: 'Job hierarchy',
    question: 'Is `child` cancelled when `scope.cancel()` is called?',
    code: `val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
val child = scope.launch(Job()) { delay(10_000) }
scope.cancel()`,
    expectedAnswer: 'No. Passing Job() makes it the parent of the new coroutine, detaching it from the scope\'s SupervisorJob, so scope cancellation doesn\'t reach it — a leak.',
    explanation: 'The explicit Job overrides the inherited parent in the context.',
    whyCorrect: 'Context element Job in launch params replaces the parent.',
    commonMistakes: ['Assuming all coroutines launched from scope are children.'],
    followUps: ['When is passing a Job legitimate?'],
    relatedTopics: ['Jobs', 'Structured concurrency'], lessonId: 'coroutines-scope-context-dispatchers',
  },
]

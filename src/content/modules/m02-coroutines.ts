import type { Module } from '../types'

export const coroutinesModule: Module = {
  id: 'coroutines',
  number: 2,
  title: 'Coroutines and Flow',
  short: 'Coroutines',
  description:
    'Structured concurrency from first principles: suspension, scopes, contexts, dispatchers, jobs, cancellation and exception propagation — then cold and hot streams with Flow, StateFlow and SharedFlow, the operators that matter in Android, and how to test all of it deterministically.',
  difficulty: 'Advanced',
  estimatedHours: 11,
  objectives: [
    'Explain how suspension works (continuations, state machines) without blocking threads.',
    'Reason about Job hierarchies, cancellation and exception propagation in structured concurrency.',
    'Choose Dispatchers correctly and keep main-safety in data layers.',
    'Pick between cold Flow, StateFlow and SharedFlow; configure stateIn/shareIn.',
    'Use debounce, flatMapLatest, combine, buffer and conflate for real UI problems.',
    'Test coroutines and flows with runTest, TestDispatchers and Turbine.',
  ],
  syllabus: [
    'Concurrency vs parallelism', 'Suspend functions', 'CoroutineScope', 'CoroutineContext', 'Dispatchers',
    'Job and SupervisorJob', 'Launch vs async', 'Structured concurrency', 'Cancellation', 'Exception handling',
    'coroutineScope', 'supervisorScope', 'Flow', 'Cold Flow vs Hot Flow', 'StateFlow', 'SharedFlow',
    'Flow operators', 'StateIn and ShareIn', 'Debounce', 'FlatMapLatest', 'Buffer and Conflate', 'Coroutine testing',
  ],
  exercises: [
    'Load a dashboard from three endpoints in parallel, failing fast or degrading gracefully.',
    'Build a search box pipeline with debounce + distinctUntilChanged + flatMapLatest.',
    'Write a Turbine test for a ViewModel StateFlow including the loading state.',
  ],
  lessons: [
    {
      id: 'coroutines-suspend-basics',
      moduleId: 'coroutines',
      title: 'Concurrency vs Parallelism & Suspend Functions',
      subtopics: ['Concurrency vs parallelism', 'Suspend functions'],
      minutes: 30,
      depth: 'full',
      objectives: [
        'Distinguish concurrency from parallelism.',
        'Explain what `suspend` compiles to (CPS + state machine).',
        'Write main-safe suspend functions that never block their caller\'s thread.',
      ],
      concept: `**Concurrency** is about *structure*: dealing with many things at once by interleaving them (one cook switching between dishes). **Parallelism** is about *execution*: doing many things at the same instant on multiple cores (several cooks). Coroutines give you cheap concurrency; dispatchers backed by thread pools give you parallelism.

A **suspend function** can pause without blocking its thread. The compiler transforms it using **Continuation-Passing Style**: it gains a hidden \`Continuation\` parameter and its body becomes a **state machine** where each suspension point is a label. When a suspend call returns \`COROUTINE_SUSPENDED\`, the thread is released; later the continuation is resumed (possibly on a different thread) at the next label with local variables restored from the state-machine object.

Suspension is **cooperative**: \`suspend\` doesn't make code asynchronous by itself. A suspend function that runs \`Thread.sleep\` or a tight CPU loop still blocks.`,
      whyItMatters: `The main thread must render a frame every ~16 ms (8 ms at 120 Hz). Coroutines let you write sequential-looking code that waits for I/O without blocking it, and with far less overhead than threads — you can run 100,000 coroutines where 100,000 threads would exhaust memory.`,
      breakdown: `**Main-safety convention:** a suspend function should be safe to call from the main thread. The function that does the blocking work is responsible for switching context:

\`\`\`kotlin
suspend fun readConfig(): Config = withContext(Dispatchers.IO) { parse(file.readText()) }
\`\`\`

Room and Retrofit suspend APIs are already main-safe — wrapping them in \`withContext(IO)\` is unnecessary.

**Suspend vs blocking:** \`delay()\` suspends (thread free); \`Thread.sleep()\` blocks (thread held).`,
      examples: [
        {
          title: '100k coroutines vs threads',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val start = System.currentTimeMillis()
    val jobs = List(100_000) {
        launch { delay(1_000L); }
    }
    jobs.joinAll()
    println("100k coroutines finished in \${System.currentTimeMillis() - start} ms")
    // The same with 100k threads each sleeping 1s would likely hit OutOfMemoryError.
}`,
        },
        {
          title: 'Sequential vs concurrent suspend calls',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlin.system.measureTimeMillis

suspend fun fetchProfile(): String { delay(300); return "profile" }
suspend fun fetchOrders(): String { delay(300); return "orders" }

fun main() = runBlocking {
    val seq = measureTimeMillis { println(fetchProfile() + " + " + fetchOrders()) }
    println("sequential: ~\${seq}ms")

    val conc = measureTimeMillis {
        coroutineScope {
            val p = async { fetchProfile() }
            val o = async { fetchOrders() }
            println(p.await() + " + " + o.await())
        }
    }
    println("concurrent: ~\${conc}ms")
}`,
        },
        {
          title: 'What the compiler roughly generates (illustrative, not compilable)',
          runnable: false,
          language: 'text',
          code: `// suspend fun loadUser(id: String): User { val token = auth(); return api.user(token, id) }
// becomes approximately:
fun loadUser(id: String, cont: Continuation<User>): Any? {
    val sm = cont as? LoadUserSM ?: LoadUserSM(cont)
    when (sm.label) {
        0 -> { sm.label = 1; val r = auth(sm); if (r == COROUTINE_SUSPENDED) return r; sm.token = r }
        1 -> { sm.token = sm.result }
    }
    // label 2 ... api.user(sm.token, id, sm)
}`,
          note: 'Pseudocode — shows the state-machine idea only.',
        },
      ],
      diagram: {
        title: 'A suspend call releasing the thread',
        mermaid: `sequenceDiagram
  participant Main as Main thread
  participant C as Coroutine
  participant IO as IO pool
  Main->>C: launch { loadUser() }
  C->>IO: withContext(IO) { http call }
  Note over Main: thread free — draws frames
  IO-->>C: result (resume continuation)
  C->>Main: update UI state`,
      },
      realWorld: {
        description: 'A repository making blocking file I/O main-safe so ViewModels can call it from viewModelScope (which uses Dispatchers.Main.immediate).',
        code: {
          title: 'Main-safe repository with injected dispatcher',
          runnable: false,
          code: `class ConfigRepository(
    private val file: File,
    private val io: CoroutineDispatcher = Dispatchers.IO, // injectable for tests
) {
    suspend fun load(): Config = withContext(io) {
        Json.decodeFromString<Config>(file.readText())
    }
}`,
        },
      },
      mistakes: [
        'Calling blocking APIs (`Thread.sleep`, `File.readText`, JDBC) inside a coroutine on Dispatchers.Main.',
        'Marking functions `suspend` that never suspend — misleading and adds overhead.',
        'Wrapping already main-safe suspend APIs (Room, Retrofit) in `withContext(Dispatchers.IO)`.',
        'Using `runBlocking` in production Android code (blocks the calling thread, can ANR).',
      ],
      bestPractices: [
        'Make every suspend function main-safe; the callee chooses the dispatcher.',
        'Inject dispatchers so tests can substitute a TestDispatcher.',
        'Use concurrency (async) only for independent work; keep dependent calls sequential.',
      ],
      seniorNotes: [
        'A coroutine can resume on a different thread from the same dispatcher; never rely on ThreadLocal state without `asContextElement()`.',
        '`suspendCancellableCoroutine` is the bridge for callback APIs; always register `invokeOnCancellation` to unregister listeners.',
        'Coroutine frames are heap objects; deep recursion with suspension still costs memory, but stack overflows are rarer.',
      ],
      interviewQA: [
        { q: 'Does `suspend` make a function run in the background?', a: 'No. It only allows the function to suspend. Which thread it runs on is decided by the dispatcher; blocking code inside still blocks.' },
        { q: 'What is a Continuation?', a: 'The callback-like object representing "the rest of the computation" after a suspension point; it holds the state machine label and locals and is resumed with a result or exception.' },
      ],
      exercise: {
        prompt: 'Convert a callback API into a suspend function with `suspendCancellableCoroutine`, unregistering the callback on cancellation.',
        starterCode: `import kotlinx.coroutines.*

interface LocationClient {
    fun requestOnce(callback: (Result<String>) -> Unit): Cancelable
}
fun interface Cancelable { fun cancel() }

suspend fun LocationClient.awaitLocation(): String = TODO()`,
        hints: ['`cont.resume(value)` / `cont.resumeWithException(e)`', '`cont.invokeOnCancellation { handle.cancel() }`'],
        solution: `suspend fun LocationClient.awaitLocation(): String = suspendCancellableCoroutine { cont ->
    val handle = requestOnce { result ->
        result.fold(
            onSuccess = { cont.resume(it) }, // kotlin.coroutines.resume
            onFailure = { cont.resumeWithException(it) },
        )
    }
    cont.invokeOnCancellation { handle.cancel() }
}`,
      },
      summary: [
        'Concurrency = structure; parallelism = simultaneous execution.',
        'Suspend functions compile to state machines driven by continuations.',
        'Main-safety: the function doing blocking work switches dispatchers itself.',
      ],
      quiz: [
        {
          id: 'csb-q1',
          prompt: 'What happens to the thread when a coroutine calls `delay(1000)`?',
          options: ['It is blocked for 1s', 'It is released to run other work', 'A new thread is created', 'The coroutine is cancelled'],
          correctIndex: 1,
          explanation: '`delay` suspends; the dispatcher schedules a resume and the thread is free.',
        },
        {
          id: 'csb-q2',
          prompt: 'Who should call `withContext(Dispatchers.IO)` for a blocking file read?',
          options: ['The Activity', 'The ViewModel', 'The function that performs the blocking read', 'Nobody — coroutines are always background'],
          correctIndex: 2,
          explanation: 'Main-safety convention: the function that blocks takes responsibility for moving off Main.',
        },
      ],
    },
    {
      id: 'coroutines-scope-context-dispatchers',
      moduleId: 'coroutines',
      title: 'CoroutineScope, Context, Dispatchers & Jobs',
      subtopics: ['CoroutineScope', 'CoroutineContext', 'Dispatchers', 'Job and SupervisorJob'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Describe CoroutineContext as an indexed set of elements and how it is inherited.',
        'Choose between Main, Main.immediate, Default, IO and limitedParallelism.',
        'Explain Job hierarchy and how SupervisorJob changes failure propagation.',
      ],
      concept: `A **CoroutineScope** is just a holder of a \`CoroutineContext\`; it defines the lifetime of coroutines launched in it. Android provides lifecycle-aware scopes: \`viewModelScope\` (cancelled in \`onCleared\`) and \`lifecycleScope\`.

A **CoroutineContext** is an indexed set of **elements**, each with a unique key: \`Job\`, \`CoroutineDispatcher\`, \`CoroutineName\`, \`CoroutineExceptionHandler\`. Contexts combine with \`+\` (right side wins for the same key). A child coroutine's context = parent context + overrides + **a new child Job**.

**Dispatchers:**
- \`Main\` — Android main thread. \`Main.immediate\` runs inline if already on Main (avoids a re-dispatch; used by viewModelScope/lifecycleScope).
- \`Default\` — CPU-bound work; pool sized to CPU cores.
- \`IO\` — blocking I/O; elastic pool (default up to 64 threads) that *shares threads with Default*.
- \`limitedParallelism(n)\` — a view with bounded concurrency (e.g. a single-writer DB queue).

**Job** is the handle to a coroutine's lifecycle (New → Active → Completing → Completed / Cancelling → Cancelled) and forms a parent-child tree. With a regular **Job**, a child failure cancels the parent and all siblings. With a **SupervisorJob**, children fail independently.`,
      whyItMatters: `Leaks, crashes after a screen closes, and "one failed request kills the whole screen" bugs all come from misunderstanding scopes and jobs. \`viewModelScope\` uses \`SupervisorJob() + Dispatchers.Main.immediate\` precisely so one failing \`launch\` doesn't cancel the others.`,
      breakdown: `**Context inheritance rules**

\`\`\`text
scope context:   [SupervisorJob#1, Main.immediate]
launch(IO) child: [Job#2 (parent=#1), IO]          ← new Job always created
withContext(Default): same coroutine, temporarily Default
\`\`\`

**Pitfall:** \`launch(SupervisorJob()) { }\` or \`launch(Job()) { }\` — passing a Job breaks the parent-child relationship. The new coroutine's parent becomes that orphan Job, so cancelling the scope no longer cancels it.`,
      examples: [
        {
          title: 'Inspecting context inheritance',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlin.coroutines.ContinuationInterceptor

fun main() = runBlocking(CoroutineName("root")) {
    val parentJob = coroutineContext[Job]
    launch(Dispatchers.Default + CoroutineName("child")) {
        println("name=\${coroutineContext[CoroutineName]?.name}")
        println("dispatcher=\${coroutineContext[ContinuationInterceptor]}")
        println("parent is root job: \${coroutineContext[Job]?.parent == parentJob}")
    }.join()
}`,
        },
        {
          title: 'Job vs SupervisorJob failure propagation',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val handler = CoroutineExceptionHandler { _, e -> println("handled: \${e.message}") }

    val regular = CoroutineScope(Job() + handler)
    regular.launch { delay(100); throw IllegalStateException("boom A") }
    val siblingA = regular.launch { delay(500); println("A sibling finished") }
    siblingA.join()
    println("regular sibling cancelled = \${siblingA.isCancelled}")

    val supervised = CoroutineScope(SupervisorJob() + handler)
    supervised.launch { delay(100); throw IllegalStateException("boom B") }
    val siblingB = supervised.launch { delay(500); println("B sibling finished") }
    siblingB.join()
    println("supervised sibling cancelled = \${siblingB.isCancelled}")
}`,
        },
        {
          title: 'limitedParallelism for a serial writer',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

@OptIn(ExperimentalCoroutinesApi::class)
val dbWriter = Dispatchers.IO.limitedParallelism(1)

var counter = 0 // only touched from dbWriter → no data race

fun main() = runBlocking {
    List(1_000) { launch(Dispatchers.Default) { withContext(dbWriter) { counter++ } } }.joinAll()
    println("counter = $counter") // always 1000
}`,
        },
      ],
      diagram: {
        title: 'Job hierarchy in viewModelScope',
        mermaid: `flowchart TB
  S["viewModelScope<br/>SupervisorJob + Main.immediate"] --> A["launch: loadProfile()<br/>Job"]
  S --> B["launch: observeCart()<br/>Job"]
  A --> A1["async: avatar"]
  A --> A2["async: stats"]
  A2 -. failure cancels .-> A
  A -. A fails: B unaffected (supervisor) .-> B`,
      },
      realWorld: {
        description: 'An application-scoped coroutine scope for work that must outlive a screen (e.g. syncing a "like" after the user leaves), injected via DI instead of GlobalScope.',
        code: {
          title: 'Application scope via Hilt',
          runnable: false,
          code: `@Module @InstallIn(SingletonComponent::class)
object CoroutinesModule {
    @Provides @Singleton @ApplicationScope
    fun provideAppScope(@DefaultDispatcher d: CoroutineDispatcher): CoroutineScope =
        CoroutineScope(SupervisorJob() + d)
}

class LikeRepository @Inject constructor(
    @ApplicationScope private val appScope: CoroutineScope,
    private val api: LikeApi,
) {
    suspend fun like(id: String) = appScope.launch { api.like(id) }.join() // survives caller cancellation
}`,
        },
      },
      mistakes: [
        'Using `GlobalScope` — no lifecycle, no structured cancellation, hard to test.',
        'Passing `Job()`/`SupervisorJob()` into `launch`/`withContext`, breaking structured concurrency.',
        'Using Dispatchers.IO for CPU-heavy work (JSON parsing of huge payloads, image processing) — use Default.',
        'Hardcoding Dispatchers inside classes, making tests flaky and slow.',
      ],
      bestPractices: [
        'Use lifecycle-bound scopes; create custom scopes with SupervisorJob and cancel them explicitly.',
        'Inject dispatchers (qualifier annotations with Hilt).',
        'Use `limitedParallelism` instead of creating new thread pools.',
      ],
      seniorNotes: [
        'IO and Default share threads: switching between them via withContext is often free of thread hops.',
        'Main.immediate avoids an extra frame of latency when already on the main thread, important for state updates during startup.',
        'A SupervisorJob only affects its *direct* children; grandchildren still propagate normally to their parent.',
      ],
      interviewQA: [
        { q: 'What does viewModelScope consist of?', a: '`SupervisorJob() + Dispatchers.Main.immediate`, cancelled when the ViewModel is cleared.' },
        { q: 'Why is launch(SupervisorJob()) inside a scope a bug?', a: 'The passed Job becomes the parent, detaching the coroutine from the scope\'s Job — it won\'t be cancelled with the scope, and supervision doesn\'t apply as intended.' },
      ],
      exercise: {
        prompt: 'Create a scope with a CoroutineExceptionHandler and SupervisorJob, launch three tasks where the second fails, and print which ones complete.',
        starterCode: `import kotlinx.coroutines.*

fun main() = runBlocking {
    // your code
}`,
        solution: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default +
        CoroutineExceptionHandler { _, e -> println("caught \${e.message}") })
    val jobs = (1..3).map { i ->
        scope.launch {
            delay(i * 50L)
            if (i == 2) error("task 2 failed")
            println("task $i done")
        }
    }
    jobs.joinAll()
    scope.cancel()
}`,
      },
      summary: [
        'Scope = lifetime; context = set of elements (Job, dispatcher, name, handler).',
        'Children always get a new Job whose parent is the scope\'s Job.',
        'SupervisorJob isolates failures of direct children.',
      ],
      quiz: [
        {
          id: 'csc-q1',
          prompt: 'Which dispatcher should handle parsing a 20 MB JSON already in memory?',
          options: ['Main', 'IO', 'Default', 'Unconfined'],
          correctIndex: 2,
          explanation: 'Parsing in-memory data is CPU-bound → Default.',
        },
        {
          id: 'csc-q2',
          prompt: 'In a regular Job hierarchy, a child throws an exception. What happens to its siblings?',
          options: ['Nothing', 'They are cancelled because the parent is cancelled', 'They are restarted', 'They receive the exception as a result'],
          correctIndex: 1,
          explanation: 'Failure propagates up to the parent, which cancels all its children.',
        },
        {
          id: 'csc-q3',
          prompt: 'What is the difference between Dispatchers.Main and Main.immediate?',
          options: ['immediate uses a background thread', 'immediate executes without re-dispatch if already on the main thread', 'They are aliases', 'immediate ignores cancellation'],
          correctIndex: 1,
          explanation: 'Main.immediate checks isDispatchNeeded and runs inline when already on Main.',
        },
      ],
    },
    {
      id: 'coroutines-structured-concurrency',
      moduleId: 'coroutines',
      title: 'launch vs async & Structured Concurrency',
      subtopics: ['Launch vs async', 'Structured concurrency', 'coroutineScope', 'supervisorScope'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Choose between launch and async and handle their results/errors.',
        'Explain the three guarantees of structured concurrency.',
        'Use coroutineScope and supervisorScope for parallel decomposition.',
      ],
      concept: `- \`launch\` starts a coroutine for **side effects** and returns a \`Job\`. Uncaught exceptions propagate to the parent immediately (and to a \`CoroutineExceptionHandler\` at the root).
- \`async\` starts a coroutine that **computes a value** and returns \`Deferred<T>\`. The exception is rethrown at \`await()\` — **but** it also propagates to the parent as soon as it fails (unless the parent is a supervisor).

**Structured concurrency** guarantees:
1. A parent doesn't complete until all its children complete.
2. Cancelling a parent cancels all children.
3. A child's failure is reported to the parent (and cancels siblings in a regular scope).

\`coroutineScope { }\` creates a child scope that **suspends until all children finish** and **fails if any child fails** (cancelling the rest). \`supervisorScope { }\` is the same, except child failures don't cancel siblings — you handle each one.`,
      whyItMatters: `Loading a screen from several sources in parallel is a daily task. You must decide: should one failure fail the whole screen (\`coroutineScope\`) or should the screen degrade gracefully (\`supervisorScope\` + per-call handling)? Interviewers love asking where the exception from a failed \`async\` goes.`,
      breakdown: `**Where does an async exception go?**

\`\`\`text
coroutineScope {                 supervisorScope {
  val a = async { throw X }        val a = async { throw X }
  a.await()  // throws X           runCatching { a.await() } // only here
}            // scope fails too  }  // siblings keep running
\`\`\`

Wrapping \`await()\` in try/catch inside \`coroutineScope\` does **not** prevent the scope failure, because the child already reported X to its parent.`,
      examples: [
        {
          title: 'Fail-fast parallel loading with coroutineScope',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

suspend fun loadPrice(): Int { delay(100); return 42 }
suspend fun loadStock(): Int { delay(50); throw IllegalStateException("stock service down") }

suspend fun loadProduct(): String = coroutineScope {
    val price = async { loadPrice() }
    val stock = async { loadStock() }
    "price=\${price.await()} stock=\${stock.await()}"
}

fun main() = runBlocking {
    val result = runCatching { loadProduct() }
    println(result.exceptionOrNull()?.message) // stock service down — price was cancelled
}`,
        },
        {
          title: 'Graceful degradation with supervisorScope',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

data class Dashboard(val profile: String, val recommendations: List<String>?)

suspend fun loadDashboard(): Dashboard = supervisorScope {
    val profile = async { delay(100); "Ana" }
    val recs = async<List<String>> { delay(50); error("recs timeout") }
    Dashboard(
        profile = profile.await(), // required
        recommendations = runCatching { recs.await() }.getOrNull(), // optional
    )
}

fun main() = runBlocking { println(loadDashboard()) }`,
        },
        {
          title: 'Parent waits for children',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val parent = launch {
        launch { delay(300); println("child 1 done") }
        launch { delay(100); println("child 2 done") }
        println("parent body done")
    }
    parent.join()
    println("parent completed after children")
}`,
        },
      ],
      diagram: {
        title: 'coroutineScope vs supervisorScope failure',
        mermaid: `flowchart LR
  subgraph CS[coroutineScope]
    c1[async A ✗] -->|cancels| P1((scope fails))
    P1 -->|cancels| c2[async B]
  end
  subgraph SS[supervisorScope]
    s1[async A ✗] -.->|only at await| P2((scope OK))
    s2[async B ✓] --> P2
  end`,
      },
      realWorld: {
        description: 'A product details ViewModel where price and stock are required but reviews are optional.',
        code: {
          title: 'Mixed required/optional loading in a ViewModel',
          runnable: false,
          code: `fun load(id: String) = viewModelScope.launch {
    _state.value = UiState.Loading
    _state.value = try {
        supervisorScope {
            val details = async { repo.details(id) }
            val reviews = async { repo.reviews(id) }
            UiState.Content(details.await(), runCatching { reviews.await() }.getOrDefault(emptyList()))
        }
    } catch (e: CancellationException) { throw e }
      catch (e: IOException) { UiState.Error(e.toUserMessage()) }
}`,
        },
      },
      mistakes: [
        'Using `async` without ever calling `await` (fire-and-forget) — use `launch`.',
        'Calling `async { }.await()` immediately — sequential with extra overhead; just call the function.',
        'Expecting try/catch around `await()` to contain a failure inside `coroutineScope`.',
        'Using `supervisorScope` and forgetting to handle failures of `launch` children (they go to the exception handler / crash).',
      ],
      bestPractices: [
        'Use `coroutineScope` for all-or-nothing parallel work; `supervisorScope` for independent tasks.',
        'Use `awaitAll()` for lists of Deferred — it fails fast on the first exception.',
        'Expose suspend functions instead of launching inside repositories; let callers own the scope.',
      ],
      seniorNotes: [
        'Functions that launch coroutines and return immediately should take a CoroutineScope receiver or parameter, signalling the side effect (convention: `fun CoroutineScope.startX()`).',
        '`async(start = CoroutineStart.LAZY)` defers execution until await/start — rarely needed and easy to deadlock by never starting.',
      ],
      interviewQA: [
        { q: 'launch vs async?', a: 'launch returns a Job and is for side effects; exceptions propagate immediately. async returns Deferred<T>; the exception is exposed at await() and also propagates to a non-supervisor parent.' },
        { q: 'What does coroutineScope guarantee?', a: 'It suspends until all children complete; if any child fails, it cancels the others and rethrows.' },
      ],
      exercise: {
        prompt: 'Implement `suspend fun <T, R> List<T>.parallelMap(transform: suspend (T) -> R): List<R>` that runs transforms concurrently and preserves order.',
        starterCode: `import kotlinx.coroutines.*

suspend fun <T, R> List<T>.parallelMap(transform: suspend (T) -> R): List<R> = TODO()

fun main() = runBlocking {
    println(listOf(3, 1, 2).parallelMap { delay(it * 100L); it * 10 })
}`,
        solution: `suspend fun <T, R> List<T>.parallelMap(transform: suspend (T) -> R): List<R> = coroutineScope {
    map { async { transform(it) } }.awaitAll()
}`,
      },
      summary: [
        'launch = Job for side effects; async = Deferred for values.',
        'Structured concurrency: parents wait for and cancel children; failures propagate up.',
        'coroutineScope fails fast; supervisorScope isolates child failures.',
      ],
      quiz: [
        {
          id: 'csc2-q1',
          prompt: 'Inside `coroutineScope`, an `async` child throws and you wrap its `await()` in try/catch. Result?',
          options: ['Exception caught; scope continues', 'The scope still fails and siblings are cancelled', 'The exception is lost', 'The child restarts'],
          correctIndex: 1,
          explanation: 'The child propagates failure to its parent immediately; catching at await does not prevent scope cancellation.',
        },
        {
          id: 'csc2-q2',
          prompt: 'Which builder should you use for a fire-and-forget analytics event?',
          options: ['async', 'launch', 'runBlocking', 'withContext'],
          correctIndex: 1,
          explanation: 'No result is needed → launch.',
        },
      ],
    },
    {
      id: 'coroutines-cancellation-exceptions',
      moduleId: 'coroutines',
      title: 'Cancellation & Exception Handling',
      subtopics: ['Cancellation', 'Exception handling'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Explain cooperative cancellation and how to make CPU-bound code cancellable.',
        'Never swallow CancellationException.',
        'Know where CoroutineExceptionHandler works and where it does not.',
      ],
      concept: `**Cancellation is cooperative.** \`job.cancel()\` moves the job to *Cancelling*; the coroutine only stops at a **suspension point** that checks for cancellation (\`delay\`, \`yield\`, \`withContext\`, most kotlinx suspend functions) or where you check \`isActive\`/\`ensureActive()\`. When cancelled, those points throw \`CancellationException\`, which unwinds the coroutine — \`finally\` blocks run.

**CancellationException is special:** it's treated as normal completion of a cancelled coroutine and does **not** propagate as a failure to the parent. Catching \`Exception\` (or using \`runCatching\`) and not rethrowing it **breaks cancellation** — the coroutine keeps running as a zombie.

**Exception handling:**
- Uncaught exceptions in \`launch\` propagate to the parent; at the root they go to the \`CoroutineExceptionHandler\` (or the thread's uncaught handler → crash on Android).
- \`CoroutineExceptionHandler\` only works when installed on a **root** coroutine or a direct child of a **supervisor**. On inner children, it's ignored.
- \`async\` exceptions are delivered via \`await()\`; a handler doesn't catch them.`,
      whyItMatters: `Leaked work after a user leaves a screen wastes battery and data and can write stale results into state. Swallowed CancellationExceptions are one of the most common senior-level code-review findings in coroutine code.`,
      breakdown: `**Cleaning up after cancellation:** inside \`finally\`, the coroutine is already cancelled, so suspending calls throw immediately. Use \`withContext(NonCancellable) { ... }\` for short suspending cleanup (e.g. closing a DB transaction).

**Timeouts:** \`withTimeout\` throws \`TimeoutCancellationException\` (a CancellationException subclass!); \`withTimeoutOrNull\` returns null.`,
      examples: [
        {
          title: 'Making CPU-bound work cancellable',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val job = launch(Dispatchers.Default) {
        var i = 0L
        while (isActive) { // without this check, cancel() would have no effect
            i++
            if (i % 50_000_000L == 0L) println("still working: $i")
        }
        println("loop exited cleanly at $i")
    }
    delay(300)
    job.cancelAndJoin()
    println("cancelled = \${job.isCancelled}")
}`,
        },
        {
          title: 'Swallowing CancellationException (bug) vs correct handling',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val buggy = launch {
        repeat(5) { i ->
            try { delay(100); println("buggy tick $i") }
            catch (e: Exception) { println("swallowed \${e::class.simpleName}") } // ❌ catches CancellationException
        }
    }
    delay(150); buggy.cancelAndJoin()

    val fixed = launch {
        repeat(5) { i ->
            try { delay(100); println("fixed tick $i") }
            catch (e: CancellationException) { throw e } // ✅ rethrow
            catch (e: Exception) { println("real error: $e") }
        }
    }
    delay(150); fixed.cancelAndJoin()
    println("done")
}`,
        },
        {
          title: 'Cleanup with NonCancellable and timeouts',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*

fun main() = runBlocking {
    val job = launch {
        try {
            delay(10_000)
        } finally {
            withContext(NonCancellable) {
                delay(50) // suspending cleanup still works
                println("resources released")
            }
        }
    }
    delay(100); job.cancelAndJoin()

    val r = withTimeoutOrNull(200) { delay(1_000); "too slow" }
    println("timeout result = $r")
}`,
        },
      ],
      diagram: {
        title: 'Job states',
        mermaid: `stateDiagram-v2
  [*] --> New: start=LAZY
  [*] --> Active
  New --> Active: start()
  Active --> Completing: body finished
  Completing --> Completed: children done
  Active --> Cancelling: cancel() / failure
  Completing --> Cancelling: child failed
  Cancelling --> Cancelled: children done`,
      },
      realWorld: {
        description: 'A safe wrapper replacing `runCatching` in suspend code so cancellation is never swallowed.',
        code: {
          title: 'suspendRunCatching',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlin.coroutines.cancellation.CancellationException

suspend inline fun <T> suspendRunCatching(block: suspend () -> T): Result<T> = try {
    Result.success(block())
} catch (e: CancellationException) {
    throw e
} catch (e: Throwable) {
    Result.failure(e)
}

fun main() = runBlocking {
    println(suspendRunCatching { delay(10); 1 / 0 })
}`,
        },
      },
      mistakes: [
        '`runCatching { suspendCall() }` in coroutines — catches CancellationException.',
        'Installing CoroutineExceptionHandler on a nested `launch` and expecting it to fire.',
        'Calling suspend functions in `finally` without NonCancellable.',
        'Tight loops without `ensureActive()`/`yield()` that ignore cancellation.',
      ],
      bestPractices: [
        'Always rethrow CancellationException (or use a helper that does).',
        'Prefer `ensureActive()` in loops; `yield()` if you also want to let other coroutines run.',
        'Install CoroutineExceptionHandler at the scope root for logging/crash reporting.',
      ],
      seniorNotes: [
        'Cancelled coroutines whose code catches CancellationException and then calls `delay` will get cancelled again — but code without suspension points will just keep running.',
        'With `withTimeout` inside a regular scope, the TimeoutCancellationException is a CancellationException — it cancels the block but would not crash the parent; be explicit about converting it to a domain error.',
        'Android crash reporters see uncaught coroutine exceptions via the thread\'s default handler; a root handler lets you attach context.',
      ],
      interviewQA: [
        { q: 'Why must you rethrow CancellationException?', a: 'Cancellation is implemented with this exception; swallowing it leaves the coroutine running after cancellation, breaking structured concurrency.' },
        { q: 'Where does CoroutineExceptionHandler work?', a: 'Only on root coroutines (launched directly in a scope) or direct children of a SupervisorJob/supervisorScope; it doesn\'t handle async exceptions.' },
      ],
      exercise: {
        prompt: 'Write `suspend fun <T> retryWithBackoff(times: Int, initialDelayMs: Long, block: suspend () -> T): T` that doubles the delay after each failure, never swallows cancellation and rethrows the last error.',
        starterCode: `import kotlinx.coroutines.*

suspend fun <T> retryWithBackoff(times: Int, initialDelayMs: Long, block: suspend () -> T): T = TODO()

fun main() = runBlocking {
    var n = 0
    println(retryWithBackoff(4, 50) { if (++n < 3) error("fail $n") else "ok on $n" })
}`,
        solution: `suspend fun <T> retryWithBackoff(times: Int, initialDelayMs: Long, block: suspend () -> T): T {
    var delayMs = initialDelayMs
    repeat(times - 1) {
        try { return block() }
        catch (e: CancellationException) { throw e }
        catch (e: Exception) { delay(delayMs); delayMs *= 2 }
    }
    return block()
}`,
      },
      summary: [
        'Cancellation is cooperative and implemented via CancellationException.',
        'Never swallow CancellationException; use NonCancellable for suspending cleanup.',
        'CoroutineExceptionHandler only works at roots / supervisor children.',
      ],
      quiz: [
        {
          id: 'cce-q1',
          prompt: 'A coroutine runs `while (true) { compute() }` with no suspension. You call cancel(). What happens?',
          options: ['It stops immediately', 'It keeps running until it checks isActive or suspends', 'It throws InterruptedException', 'The thread is killed'],
          correctIndex: 1,
          explanation: 'Cancellation is cooperative; the loop must check.',
        },
        {
          id: 'cce-q2',
          prompt: 'Which is true about `withTimeout`?',
          options: ['Returns null on timeout', 'Throws TimeoutCancellationException, a subclass of CancellationException', 'Blocks the thread', 'Cannot be nested'],
          correctIndex: 1,
          explanation: 'withTimeoutOrNull returns null; withTimeout throws TimeoutCancellationException.',
        },
      ],
    },
    {
      id: 'coroutines-flow-basics',
      moduleId: 'coroutines',
      title: 'Flow Fundamentals, Cold vs Hot & Operators',
      subtopics: ['Flow', 'Cold Flow vs Hot Flow', 'Flow operators'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Explain cold flow semantics and the collector-driven execution model.',
        'Use intermediate and terminal operators, flowOn and catch correctly.',
        'Distinguish cold from hot streams.',
      ],
      concept: `A \`Flow<T>\` is an asynchronous stream of values. \`flow { emit(x) }\` creates a **cold** flow: the block runs **for each collector**, **only when collected**, and stops when the collector is cancelled. No collector → no work.

**Hot** streams (StateFlow, SharedFlow, channels) exist independently of collectors and can emit without anyone listening.

**Operators:**
- *Intermediate* (lazy, return a Flow): \`map\`, \`filter\`, \`onEach\`, \`transform\`, \`distinctUntilChanged\`, \`combine\`, \`zip\`, \`flatMapLatest/Concat/Merge\`, \`catch\`, \`flowOn\`, \`onStart\`, \`onCompletion\`.
- *Terminal* (suspend, start collection): \`collect\`, \`first\`, \`toList\`, \`single\`, \`launchIn(scope)\`, \`stateIn\`.

**Context preservation:** a flow emits in the collector's context. To run upstream on another dispatcher use \`flowOn(Dispatchers.IO)\` — it affects only operators *above* it. Calling \`withContext\` around \`emit\` is illegal and throws.

**Exception transparency:** \`catch { }\` handles exceptions only from **upstream**; it won't catch exceptions in \`collect { }\` below it.`,
      whyItMatters: `Room, DataStore and many SDKs expose Flow. ViewModels combine flows into UI state. Misplaced \`flowOn\` or \`catch\` produces work on the main thread or crashes that seem "uncatchable".`,
      breakdown: `**Order matters:**

\`\`\`kotlin
repo.observe()            // runs on IO
  .map { parse(it) }      // runs on IO
  .flowOn(Dispatchers.IO) // ← affects everything above
  .map { it.toUi() }      // runs in collector's context (Main)
  .catch { emit(error) }  // catches anything above
\`\`\`

**combine vs zip:** \`combine\` emits whenever *any* source emits (using latest values); \`zip\` pairs elements 1:1 and waits for both.`,
      examples: [
        {
          title: 'Cold flows run per collector',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

val numbers = flow {
    println("flow started")
    for (i in 1..3) { delay(100); emit(i) }
}

fun main() = runBlocking {
    println("nothing runs until collect...")
    numbers.collect { println("A got $it") }
    numbers.map { it * 10 }.collect { println("B got $it") } // runs the block again
}`,
        },
        {
          title: 'flowOn, catch and onCompletion placement',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun source() = flow {
    println("emitting on \${Thread.currentThread().name}")
    emit(1); emit(2); throw IllegalStateException("db closed")
}

fun main() = runBlocking {
    source()
        .map { it * 2 }
        .flowOn(Dispatchers.IO)
        .catch { e -> println("caught upstream: \${e.message}"); emit(-1) }
        .onCompletion { cause -> println("completed, cause=$cause") }
        .collect { println("collected $it on \${Thread.currentThread().name}") }
}`,
        },
        {
          title: 'combine vs zip',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun main() = runBlocking {
    val letters = flowOf("A", "B", "C").onEach { delay(100) }
    val numbers = flowOf(1, 2).onEach { delay(250) }
    println("zip:     " + letters.zip(numbers) { l, n -> "$l$n" }.toList())
    println("combine: " + combine(letters, numbers) { l, n -> "$l$n" }.toList())
}`,
        },
      ],
      diagram: {
        title: 'Cold vs hot',
        mermaid: `flowchart LR
  subgraph Cold["Cold Flow"]
    F["flow { }"] -->|new execution| C1[Collector 1]
    F -->|new execution| C2[Collector 2]
  end
  subgraph Hot["Hot Flow"]
    P[Producer runs regardless] --> SF((SharedFlow / StateFlow))
    SF --> H1[Collector 1]
    SF --> H2[Collector 2]
  end`,
      },
      realWorld: {
        description: 'Room observable queries return cold Flows that re-query on table invalidation; map to domain in the repository and to UI in the ViewModel.',
        code: {
          title: 'Repository exposing a mapped Flow',
          runnable: false,
          code: `class OrdersRepository(private val dao: OrderDao, private val io: CoroutineDispatcher) {
    fun observeOrders(): Flow<List<Order>> =
        dao.observeAll()                       // Flow<List<OrderEntity>>
            .map { list -> list.map(OrderEntity::toDomain) }
            .distinctUntilChanged()
            .flowOn(io)
}`,
        },
      },
      mistakes: [
        'Using `withContext` inside `flow { }` to emit from another dispatcher — throws IllegalStateException; use flowOn or channelFlow.',
        'Placing `catch` after `collect` logic and expecting it to catch collector exceptions.',
        'Collecting the same expensive cold flow from multiple places, duplicating network calls (use shareIn/stateIn).',
        'Forgetting that `flowOn` only affects upstream.',
      ],
      bestPractices: [
        'Keep flows cold in data layers; convert to hot in the ViewModel with stateIn.',
        'Put `flowOn` close to the source; put `catch` before terminal operations.',
        'Use `distinctUntilChanged` before expensive downstream work.',
      ],
      seniorNotes: [
        'Flow is sequential by default: emitter and collector run in the same coroutine, so a slow collector back-pressures the emitter (suspension-based back-pressure).',
        '`channelFlow`/`callbackFlow` allow concurrent emission from multiple coroutines and bridging callbacks; `callbackFlow` requires `awaitClose { unregister() }`.',
        'Exception transparency is a contract: an operator must not catch downstream exceptions and emit afterwards.',
      ],
      interviewQA: [
        { q: 'What makes a Flow cold?', a: 'Its producer block runs only on collection and once per collector; cancelling the collector cancels production.' },
        { q: 'Where does flowOn apply?', a: 'To upstream operators only — everything declared before it, up to the previous flowOn.' },
      ],
      exercise: {
        prompt: 'Using `callbackFlow`, wrap a listener-based `SensorManager` style API and ensure unregistering on cancellation.',
        starterCode: `import kotlinx.coroutines.*
import kotlinx.coroutines.channels.awaitClose
import kotlinx.coroutines.flow.*

interface Sensor { fun register(l: (Float) -> Unit); fun unregister(l: (Float) -> Unit) }

fun Sensor.readings(): Flow<Float> = TODO()`,
        solution: `fun Sensor.readings(): Flow<Float> = callbackFlow {
    val listener: (Float) -> Unit = { value -> trySend(value) }
    register(listener)
    awaitClose { unregister(listener) }
}`,
      },
      summary: [
        'Cold flows execute per collector, on demand.',
        'flowOn changes upstream context; catch handles upstream errors only.',
        'Hot streams exist independently of collectors.',
      ],
      quiz: [
        {
          id: 'cfb-q1',
          prompt: 'Two collectors collect the same `flow { api.fetch(); emit(...) }`. How many fetches?',
          options: ['1', '2', '0', 'Depends on the dispatcher'],
          correctIndex: 1,
          explanation: 'Cold flows run their block once per collector.',
        },
        {
          id: 'cfb-q2',
          prompt: 'Which operator changes the dispatcher of upstream emissions?',
          options: ['withContext', 'flowOn', 'launchIn', 'buffer'],
          correctIndex: 1,
          explanation: 'flowOn is the correct context-changing operator for flows.',
        },
      ],
    },
    {
      id: 'coroutines-stateflow-sharedflow',
      moduleId: 'coroutines',
      title: 'StateFlow, SharedFlow, stateIn & shareIn',
      subtopics: ['StateFlow', 'SharedFlow', 'StateIn and ShareIn'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Explain StateFlow semantics (conflation, equality, initial value).',
        'Configure SharedFlow replay, buffer and overflow.',
        'Convert cold flows with stateIn/shareIn and choose SharingStarted strategies.',
      ],
      concept: `**StateFlow<T>** is a hot flow that always holds **one current value**:
- requires an initial value; \`value\` is readable synchronously,
- **conflated**: slow collectors only see the latest value,
- **distinct**: setting a value \`equal\` to the current one doesn't emit,
- new collectors immediately receive the current value.

**SharedFlow<T>** is a general hot broadcast:
- \`replay\` — how many past values new subscribers receive,
- \`extraBufferCapacity\` + \`onBufferOverflow\` (SUSPEND, DROP_OLDEST, DROP_LATEST),
- no initial value, no equality filtering — every emit is delivered.

A StateFlow is effectively a SharedFlow with \`replay = 1\`, \`DROP_OLDEST\` and \`distinctUntilChanged\`.

**stateIn / shareIn** turn a cold flow into a hot one shared by all collectors, using a \`SharingStarted\` policy:
- \`Eagerly\` — start immediately, never stop.
- \`Lazily\` — start on first subscriber, never stop.
- \`WhileSubscribed(stopTimeoutMillis, replayExpirationMillis)\` — stop upstream when the last subscriber leaves (after a timeout).`,
      whyItMatters: `The recommended ViewModel pattern exposes \`StateFlow<UiState>\` built with \`stateIn(viewModelScope, WhileSubscribed(5_000), initial)\`. The 5 s timeout keeps upstream alive during configuration changes (rotation takes < 5 s) but stops it when the app is in the background — saving battery and data.`,
      breakdown: `| | StateFlow | SharedFlow |
|---|---|---|
| Initial value | Required | None |
| Replay | Always 1 (current) | Configurable |
| Equal values | Skipped | Delivered |
| Typical use | UI state | Events / broadcasts |

**Events debate:** Google's guidance favours modelling one-off events as *state* (e.g. \`userMessage: String?\` consumed with an \`onMessageShown()\` callback) because SharedFlow without replay drops events when no collector is active (e.g. during rotation). Channels (\`receiveAsFlow\`) buffer until consumed but deliver to only one collector.`,
      examples: [
        {
          title: 'StateFlow conflation and equality',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun main() = runBlocking {
    val state = MutableStateFlow(0)
    val job = launch {
        state.collect { println("collector saw $it"); delay(100) } // slow collector
    }
    delay(10)
    state.value = 1; state.value = 2; state.value = 3 // conflated: likely sees only 3
    delay(150)
    state.value = 3 // equal → no emission
    delay(150)
    job.cancel()
}`,
        },
        {
          title: 'SharedFlow replay and buffer',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.channels.BufferOverflow
import kotlinx.coroutines.flow.*

fun main() = runBlocking {
    val events = MutableSharedFlow<String>(replay = 2, extraBufferCapacity = 8, onBufferOverflow = BufferOverflow.DROP_OLDEST)
    events.emit("a"); events.emit("b"); events.emit("c") // no subscribers yet
    val job = launch { events.collect { println("late subscriber got $it") } } // gets b, c (replay=2)
    delay(50)
    events.emit("d")
    delay(50)
    job.cancel()
}`,
        },
        {
          title: 'stateIn with WhileSubscribed',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun main() = runBlocking {
    val upstream = flow {
        println("upstream START")
        var i = 0
        try { while (true) { emit(i++); delay(100) } } finally { println("upstream STOP") }
    }
    val scope = CoroutineScope(coroutineContext + Job())
    val shared = upstream.stateIn(scope, SharingStarted.WhileSubscribed(stopTimeoutMillis = 300), initialValue = -1)

    val a = launch { shared.take(3).collect { println("A $it") } }
    a.join()
    println("no subscribers… waiting less than timeout")
    delay(100)
    val b = launch { shared.take(2).collect { println("B $it (upstream reused)") } }
    b.join()
    delay(500) // exceeds timeout → upstream stops
    scope.cancel()
}`,
        },
      ],
      diagram: {
        title: 'ViewModel exposing state with stateIn',
        mermaid: `flowchart LR
  R1[(Room Flow)] --> C{combine}
  R2[(DataStore Flow)] --> C
  Q[MutableStateFlow query] --> C
  C --> M[map to UiState]
  M --> S["stateIn(viewModelScope,<br/>WhileSubscribed(5000), Loading)"]
  S --> UI["collectAsStateWithLifecycle()"]`,
      },
      realWorld: {
        description: 'Canonical ViewModel combining repository flows into UI state.',
        code: {
          title: 'ViewModel with stateIn',
          runnable: false,
          code: `@HiltViewModel
class FeedViewModel @Inject constructor(
    feedRepo: FeedRepository,
    settings: SettingsRepository,
) : ViewModel() {
    val uiState: StateFlow<FeedUiState> =
        combine(feedRepo.observeFeed(), settings.observeLayout()) { posts, layout ->
            FeedUiState.Success(posts, layout)
        }
        .catch<FeedUiState> { emit(FeedUiState.Error(it.message)) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), FeedUiState.Loading)
}`,
        },
      },
      mistakes: [
        'Exposing `MutableStateFlow` publicly — any consumer can write state.',
        'Calling `stateIn` inside a function or getter, creating a new hot flow per call.',
        'Mutating a list inside StateFlow value in place — equal reference → no emission.',
        'Using SharedFlow(replay = 0) for navigation events and losing them during configuration changes.',
        'Collecting flows in `lifecycleScope.launch` without `repeatOnLifecycle` — keeps collecting in background.',
      ],
      bestPractices: [
        'Backing property pattern: private `_state`, public `state = _state.asStateFlow()`.',
        'Use `update { }` for atomic read-modify-write.',
        'Use `WhileSubscribed(5_000)` for UI state; collect with `collectAsStateWithLifecycle()` / `repeatOnLifecycle(STARTED)`.',
      ],
      seniorNotes: [
        '`MutableStateFlow.value = x` is thread-safe, but `value = value + 1` is a race; `update {}` uses compare-and-set in a loop.',
        '`WhileSubscribed` with `replayExpirationMillis = 0` resets the cached value to the initial value after stopping — useful to avoid showing stale data.',
        'SharedFlow `emit` suspends when the buffer is full under SUSPEND policy — a slow subscriber can slow down producers.',
      ],
      interviewQA: [
        { q: 'StateFlow vs SharedFlow?', a: 'StateFlow: single current value, initial required, conflated, equality-filtered — for state. SharedFlow: configurable replay/buffer, no equality filter — for broadcasts/events.' },
        { q: 'Why WhileSubscribed(5000)?', a: 'Keeps upstream alive across configuration changes while stopping it when the app goes to background for more than 5 seconds.' },
      ],
      exercise: {
        prompt: 'Implement a `CounterStore` exposing `val count: StateFlow<Int>` with thread-safe `increment()`; launch 1,000 concurrent increments and assert the final value.',
        starterCode: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

class CounterStore {
    // TODO
}

fun main() = runBlocking {
    val store = CounterStore()
    List(1000) { launch(Dispatchers.Default) { store.increment() } }.joinAll()
    println(store.count.value) // 1000
}`,
        solution: `class CounterStore {
    private val _count = MutableStateFlow(0)
    val count: StateFlow<Int> = _count.asStateFlow()
    fun increment() = _count.update { it + 1 }
}`,
      },
      summary: [
        'StateFlow = current value, conflated, equality-filtered.',
        'SharedFlow = configurable broadcast with replay/buffer.',
        'stateIn/shareIn share one upstream; WhileSubscribed(5000) is the UI default.',
      ],
      quiz: [
        {
          id: 'csf-q1',
          prompt: 'You set `state.value = currentList` where `currentList` is the same instance after mutating it. What happens?',
          options: ['Collectors get the new value', 'Nothing is emitted because the value equals the current one', 'An exception is thrown', 'The flow completes'],
          correctIndex: 1,
          explanation: 'StateFlow compares with equals; same instance is equal.',
        },
        {
          id: 'csf-q2',
          prompt: 'Which SharingStarted strategy stops the upstream when no one is collecting?',
          options: ['Eagerly', 'Lazily', 'WhileSubscribed', 'None of them'],
          correctIndex: 2,
          explanation: 'Eagerly and Lazily never stop the upstream once started.',
        },
      ],
    },
    {
      id: 'coroutines-advanced-operators-testing',
      moduleId: 'coroutines',
      title: 'debounce, flatMapLatest, buffer/conflate & Testing',
      subtopics: ['Debounce', 'FlatMapLatest', 'Buffer and Conflate', 'Coroutine testing'],
      minutes: 45,
      depth: 'full',
      objectives: [
        'Build a search pipeline with debounce, distinctUntilChanged and flatMapLatest.',
        'Use buffer, conflate and collectLatest to handle slow collectors.',
        'Test coroutines with runTest, virtual time, injected dispatchers and Turbine.',
      ],
      concept: `**debounce(t)** emits a value only after \`t\` ms of silence — ideal for search input. **flatMapLatest** maps each value to a new flow and **cancels the previous inner flow** when a new value arrives — stale search requests are cancelled automatically.

**Back-pressure tools** (when the collector is slower than the emitter):
- \`buffer(n)\` — runs emitter and collector in separate coroutines with a queue between them.
- \`conflate()\` — keep only the latest value; the collector skips intermediate ones.
- \`collectLatest { }\` — cancel the collector's block when a new value arrives.

**Testing:** \`runTest\` runs on a \`TestScope\` with a **virtual clock** — \`delay(10_000)\` completes instantly. Use \`StandardTestDispatcher\` (queued; advance with \`advanceUntilIdle()\`/\`runCurrent()\`) or \`UnconfinedTestDispatcher\` (eager). Replace \`Dispatchers.Main\` with \`Dispatchers.setMain(testDispatcher)\` (usually via a JUnit rule) and inject dispatchers into classes under test. **Turbine** (\`flow.test { awaitItem() }\`) makes asserting on emissions sequential and explicit.`,
      whyItMatters: `Search-as-you-type is a classic interview exercise, and flaky coroutine tests are a classic production pain. Virtual time + injected dispatchers make tests deterministic and fast.`,
      breakdown: `\`\`\`text
query:  k  ko  kot ─(300ms)─ kotl ─(300ms)
debounce:              "kot"              "kotl"
flatMapLatest:   search("kot") ──✗ cancelled when "kotl" arrives
                                  search("kotl") → results
\`\`\`

\`flatMapConcat\` processes inner flows sequentially; \`flatMapMerge\` concurrently (up to \`concurrency\`); \`flatMapLatest\` keeps only the newest.`,
      examples: [
        {
          title: 'Search pipeline',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

suspend fun search(q: String): List<String> {
    delay(200) // network
    return listOf("kotlin", "kotlinx", "compose", "coroutines").filter { it.startsWith(q) }
}

@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
fun main() = runBlocking {
    val queries = MutableStateFlow("")
    val job = launch {
        queries
            .debounce(300)
            .map { it.trim() }
            .filter { it.length >= 2 }
            .distinctUntilChanged()
            .flatMapLatest { q -> flow { emit(search(q)) } }
            .collect { println("results: $it") }
    }
    for (typed in listOf("k", "ko", "kot")) { queries.value = typed; delay(100) }
    delay(400)
    queries.value = "co"; delay(600)
    job.cancel()
}`,
        },
        {
          title: 'buffer vs conflate vs collectLatest',
          runnable: 'coroutines',
          code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import kotlin.system.measureTimeMillis

val fast = flow { for (i in 1..5) { delay(100); emit(i) } }

fun main() = runBlocking {
    println("plain:    " + measureTimeMillis { fast.collect { delay(300) } } + "ms")
    println("buffer:   " + measureTimeMillis { fast.buffer().collect { delay(300) } } + "ms")
    val seen = mutableListOf<Int>()
    println("conflate: " + measureTimeMillis { fast.conflate().collect { seen += it; delay(300) } } + "ms, saw $seen")
    val done = mutableListOf<Int>()
    println("latest:   " + measureTimeMillis { fast.collectLatest { delay(300); done += it } } + "ms, completed $done")
}`,
        },
        {
          title: 'Testing a ViewModel-like class with runTest (JUnit + Turbine)',
          runnable: false,
          code: `class SearchViewModelTest {
    @get:Rule val mainRule = MainDispatcherRule() // Dispatchers.setMain(StandardTestDispatcher())

    @Test
    fun \`debounced query emits results once\`() = runTest {
        val repo = FakeSearchRepository(results = mapOf("kot" to listOf("kotlin")))
        val vm = SearchViewModel(repo)

        vm.results.test {
            assertEquals(emptyList<String>(), awaitItem()) // initial
            vm.onQueryChanged("k"); vm.onQueryChanged("ko"); vm.onQueryChanged("kot")
            advanceTimeBy(301)   // virtual time — instant
            assertEquals(listOf("kotlin"), awaitItem())
            assertEquals(1, repo.calls) // only one request after debounce
            cancelAndIgnoreRemainingEvents()
        }
    }
}

class MainDispatcherRule(val dispatcher: TestDispatcher = StandardTestDispatcher()) : TestWatcher() {
    override fun starting(d: Description) = Dispatchers.setMain(dispatcher)
    override fun finished(d: Description) = Dispatchers.resetMain()
}`,
          note: 'Requires kotlinx-coroutines-test, JUnit4 and Turbine — runs as an Android/JVM unit test.',
        },
      ],
      diagram: {
        title: 'Search pipeline',
        mermaid: `flowchart LR
  T[TextField] --> Q[MutableStateFlow query]
  Q --> D["debounce(300)"] --> F["filter len ≥ 2"] --> DU[distinctUntilChanged]
  DU --> FL["flatMapLatest { repo.search(it) }"]
  FL --> S["stateIn → UiState"]`,
      },
      realWorld: {
        description: 'In a ViewModel the pipeline becomes a StateFlow; the TextField writes into `query` synchronously so typing is never delayed by debounce (debounce applies only to the search side).',
        code: {
          title: 'Search ViewModel',
          runnable: false,
          code: `@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
class SearchViewModel(private val repo: SearchRepository) : ViewModel() {
    val query = MutableStateFlow("")
    val results: StateFlow<List<String>> = query
        .debounce(300)
        .distinctUntilChanged()
        .flatMapLatest { q -> if (q.length < 2) flowOf(emptyList()) else repo.search(q) }
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())
    fun onQueryChanged(q: String) { query.value = q }
}`,
        },
      },
      mistakes: [
        'Debouncing the TextField state itself, making typing laggy and losing characters.',
        'Using flatMapMerge for search — out-of-order results can overwrite newer ones.',
        'Using `Thread.sleep` or real delays in tests; not injecting dispatchers.',
        'Forgetting `Dispatchers.setMain` in ViewModel tests → "Module with the Main dispatcher is missing".',
        'Creating new TestDispatchers inside classes instead of sharing the test scheduler.',
      ],
      bestPractices: [
        'Use one TestCoroutineScheduler per test; pass `StandardTestDispatcher(testScheduler)` to injected dispatchers.',
        'Use Turbine for flow assertions; always consume or cancel remaining events.',
        'Pick collectLatest for "only the latest matters" UI work (e.g. rendering previews).',
      ],
      seniorNotes: [
        '`runTest` fails on uncompleted coroutines left running after the test body (with a default 10 s real-time timeout in recent versions) — leaked jobs surface as test failures.',
        '`backgroundScope` in runTest is for coroutines that should be cancelled automatically at test end (e.g. collecting a hot flow).',
        'StateFlow conflation can hide intermediate states in tests; with UnconfinedTestDispatcher you may observe them, with Standard you may not — assert on final states unless intermediates matter.',
      ],
      interviewQA: [
        { q: 'Why flatMapLatest for search?', a: 'It cancels the in-flight search when a new query arrives, so stale responses can never overwrite newer ones and resources are freed.' },
        { q: 'buffer vs conflate?', a: 'buffer keeps all values in a queue and decouples producer/consumer; conflate keeps only the most recent value, dropping intermediates.' },
      ],
      exercise: {
        prompt: 'Implement a `throttleFirst(windowMs)` operator that emits the first value and ignores subsequent values for the window — useful for preventing double clicks.',
        starterCode: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun <T> Flow<T>.throttleFirst(windowMs: Long): Flow<T> = TODO()

fun main() = runBlocking {
    flow { emit(1); delay(50); emit(2); delay(300); emit(3) }
        .throttleFirst(200).collect { println(it) } // 1, 3
}`,
        solution: `fun <T> Flow<T>.throttleFirst(windowMs: Long): Flow<T> = flow {
    var lastEmission = 0L
    collect { value ->
        val now = System.currentTimeMillis()
        if (lastEmission == 0L || now - lastEmission >= windowMs) {
            lastEmission = now
            emit(value)
        }
    }
}`,
      },
      summary: [
        'debounce + distinctUntilChanged + flatMapLatest = robust search.',
        'buffer/conflate/collectLatest address slow collectors differently.',
        'runTest + virtual time + injected dispatchers + Turbine = deterministic tests.',
      ],
      quiz: [
        {
          id: 'cao-q1',
          prompt: 'In `runTest`, what does `delay(60_000)` cost in real time?',
          options: ['60 seconds', 'Nearly zero — virtual time is advanced', 'It throws', 'It blocks the test thread'],
          correctIndex: 1,
          explanation: 'TestCoroutineScheduler skips delays using virtual time.',
        },
        {
          id: 'cao-q2',
          prompt: 'Which operator cancels the previous inner flow on each new upstream value?',
          options: ['flatMapConcat', 'flatMapMerge', 'flatMapLatest', 'transform'],
          correctIndex: 2,
          explanation: 'flatMapLatest switches to the newest inner flow.',
        },
      ],
    },
  ],
}

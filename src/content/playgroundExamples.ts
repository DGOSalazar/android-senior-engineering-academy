import type { PlaygroundExample } from './types'

export const playgroundExamples: PlaygroundExample[] = [
  {
    id: 'pg-collections', category: 'Collections', title: 'Collection pipelines', runnable: true,
    description: 'groupBy, associate, partition, fold, windowed and sequences on a realistic order list.',
    code: `data class Order(val id: Int, val customer: String, val total: Double, val status: String)

fun main() {
    val orders = listOf(
        Order(1, "ana", 120.0, "PAID"), Order(2, "bo", 40.0, "PENDING"),
        Order(3, "ana", 60.0, "PAID"), Order(4, "cy", 300.0, "REFUNDED"),
        Order(5, "bo", 80.0, "PAID"),
    )
    val revenue = orders.filter { it.status == "PAID" }
        .groupBy(Order::customer) { it.total }
        .mapValues { (_, totals) -> totals.sum() }
    println("Revenue by customer: $revenue")

    val (paid, notPaid) = orders.partition { it.status == "PAID" }
    println("paid=\${paid.map { it.id }} notPaid=\${notPaid.map { it.id }}")

    val byId = orders.associateBy { it.id }
    println("Order #4 → \${byId[4]}")

    println("Moving sums: " + orders.map { it.total }.windowed(2) { it.sum() })

    // Sequences are lazy: evaluation stops at the first match, so only order #1 is checked.
    val firstBig = orders.asSequence().onEach { println("  checking #\${it.id}") }.first { it.total > 100 }
    println("First big order: #\${firstBig.id}")
}`,
    expectedOutput: `Revenue by customer: {ana=180.0, bo=80.0}
paid=[1, 3, 5] notPaid=[2, 4]
Order #4 → Order(id=4, customer=cy, total=300.0, status=REFUNDED)
Moving sums: [160.0, 100.0, 360.0, 380.0]
  checking #1
First big order: #1`,
  },
  {
    id: 'pg-sealed', category: 'Sealed classes', title: 'Sealed UI state machine', runnable: true,
    description: 'An exhaustive state machine with sealed interfaces, data objects and a pure transition function.',
    code: `sealed interface ScreenState {
    data object Idle : ScreenState
    data class Loading(val attempt: Int) : ScreenState
    data class Content(val items: List<String>) : ScreenState
    data class Error(val message: String, val attempts: Int) : ScreenState
}

sealed interface Action {
    data object Load : Action
    data class Loaded(val items: List<String>) : Action
    data class Failed(val message: String) : Action
}

fun transition(state: ScreenState, action: Action): ScreenState = when (action) {
    Action.Load -> ScreenState.Loading(attempt = (state as? ScreenState.Error)?.attempts?.plus(1) ?: 1)
    is Action.Loaded -> ScreenState.Content(action.items)
    is Action.Failed -> ScreenState.Error(action.message, attempts = (state as? ScreenState.Loading)?.attempt ?: 1)
}

fun render(state: ScreenState): String = when (state) {
    ScreenState.Idle -> "Tap to load"
    is ScreenState.Loading -> "Loading… (attempt \${state.attempt})"
    is ScreenState.Content -> "Items: \${state.items.joinToString()}"
    is ScreenState.Error -> "Error: \${state.message} (attempt \${state.attempts})"
}

fun main() {
    val actions = listOf(Action.Load, Action.Failed("timeout"), Action.Load, Action.Failed("timeout"), Action.Load, Action.Loaded(listOf("a", "b")))
    actions.runningFold<Action, ScreenState>(ScreenState.Idle) { s, a -> transition(s, a) }
        .forEach { println(render(it)) }
}`,
    expectedOutput: `Tap to load
Loading… (attempt 1)
Error: timeout (attempt 1)
Loading… (attempt 2)
Error: timeout (attempt 2)
Loading… (attempt 3)
Items: a, b`,
  },
  {
    id: 'pg-coroutines', category: 'Coroutines', title: 'Structured concurrency in action', runnable: 'coroutines',
    description: 'Parallel decomposition, supervisorScope degradation and cancellation with cleanup.',
    code: `import kotlinx.coroutines.*
import kotlin.system.measureTimeMillis

suspend fun fetch(name: String, ms: Long, fail: Boolean = false): String {
    delay(ms)
    if (fail) error("$name failed")
    return name
}

fun main() = runBlocking {
    val t = measureTimeMillis {
        val result = supervisorScope {
            val profile = async { fetch("profile", 200) }
            val feed = async { fetch("feed", 300) }
            val ads = async { fetch("ads", 100, fail = true) }
            listOf(profile.await(), feed.await(), runCatching { ads.await() }.getOrDefault("no-ads"))
        }
        println(result)
    }
    println("took ~\${t}ms (parallel, not 600ms)")

    val job = launch {
        try {
            repeat(10) { i -> println("tick $i"); delay(100) }
        } finally {
            println("cleanup on cancel")
        }
    }
    delay(250)
    job.cancelAndJoin()
    println("job cancelled: \${job.isCancelled}")
}`,
  },
  {
    id: 'pg-flow', category: 'Flow', title: 'Flow operators & StateFlow', runnable: 'coroutines',
    description: 'combine, debounce, flatMapLatest and stateIn working together.',
    code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

@OptIn(FlowPreview::class, ExperimentalCoroutinesApi::class)
fun main() = runBlocking {
    val query = MutableStateFlow("")
    val onlyInStock = MutableStateFlow(false)
    val catalog = listOf("kotlin book" to true, "kotlin mug" to false, "compose poster" to true)

    val results = combine(query.debounce(200), onlyInStock) { q, stock -> q to stock }
        .flatMapLatest { (q, stock) ->
            flow {
                delay(50) // pretend network
                emit(catalog.filter { (name, inStock) -> name.contains(q) && (!stock || inStock) }.map { it.first })
            }
        }
        .stateIn(this, SharingStarted.Eagerly, emptyList())

    val printer = launch { results.collect { println("results: $it") } }
    query.value = "k"; delay(50); query.value = "ko"; delay(50); query.value = "kotlin"
    delay(400)
    onlyInStock.value = true
    delay(200)
    printer.cancel()
    coroutineContext.cancelChildren()
}`,
  },
  {
    id: 'pg-viewmodel', category: 'ViewModels', title: 'ViewModel pattern (JVM-runnable model)', runnable: 'coroutines',
    description: 'The same structure as an AndroidX ViewModel — scope, StateFlow, events — modelled in plain Kotlin so it runs here. The Android version is shown in the comments.',
    code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

// In Android: class ProfileViewModel(...) : ViewModel() and use viewModelScope.
data class ProfileUiState(val loading: Boolean = false, val name: String? = null, val error: String? = null)

interface ProfileRepository { suspend fun load(id: String): String }

class ProfileViewModel(private val repo: ProfileRepository, private val scope: CoroutineScope) {
    private val _state = MutableStateFlow(ProfileUiState())
    val state: StateFlow<ProfileUiState> = _state.asStateFlow()

    fun load(id: String) {
        scope.launch {
            _state.update { it.copy(loading = true, error = null) }
            _state.update {
                try { it.copy(loading = false, name = repo.load(id)) }
                catch (e: CancellationException) { throw e }
                catch (e: Exception) { it.copy(loading = false, error = e.message) }
            }
        }
    }
}

fun main() = runBlocking {
    val repo = object : ProfileRepository {
        override suspend fun load(id: String): String { delay(100); if (id == "bad") error("Not found"); return "User $id" }
    }
    val vmScope = CoroutineScope(coroutineContext + SupervisorJob()) // same event loop, independent job
    val vm = ProfileViewModel(repo, vmScope)
    val ui = launch { vm.state.collect { println(it) } }
    vm.load("42"); delay(200)
    vm.load("bad"); delay(200)
    ui.cancel(); vmScope.cancel() // == onCleared()
}`,
  },
  {
    id: 'pg-repository', category: 'Repository', title: 'Offline-first repository', runnable: 'coroutines',
    description: 'DB as single source of truth, refresh writing into it, deduplicated with a Mutex.',
    code: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

data class Note(val id: Int, val text: String)

class FakeDao {
    private val rows = MutableStateFlow<Map<Int, Note>>(emptyMap())
    fun observe(): Flow<List<Note>> = rows.map { it.values.sortedBy(Note::id) }
    fun upsert(notes: List<Note>) = rows.update { it + notes.associateBy(Note::id) }
}

class NotesRepository(private val dao: FakeDao, private val fetchRemote: suspend () -> List<Note>) {
    private val mutex = Mutex()
    var networkCalls = 0; private set
    fun notes(): Flow<List<Note>> = dao.observe()
    suspend fun refresh() = mutex.withLock { networkCalls++; dao.upsert(fetchRemote()) }
    fun addLocal(text: String, id: Int) = dao.upsert(listOf(Note(id, text)))
}

fun main() = runBlocking {
    val repo = NotesRepository(FakeDao()) { delay(100); listOf(Note(1, "from server"), Note(2, "also server")) }
    val ui = launch { repo.notes().collect { println("UI sees: \${it.map(Note::text)}") } }
    delay(10)
    repo.addLocal("written offline", 3)
    repo.refresh()
    delay(50)
    println("network calls: \${repo.networkCalls}")
    ui.cancel()
}`,
  },
  {
    id: 'pg-compose-state', category: 'Compose state', title: 'Compose state hoisting (Android-only)', runnable: false,
    description: 'Stateless/stateful composable pair with rememberSaveable and derivedStateOf. Requires Android + Compose — illustrative here; edit and copy into your project.',
    code: `@Composable
fun SearchScreen(viewModel: SearchViewModel = hiltViewModel()) {
    val results by viewModel.results.collectAsStateWithLifecycle()
    var query by rememberSaveable { mutableStateOf("") }
    val listState = rememberLazyListState()
    val showScrollTop by remember { derivedStateOf { listState.firstVisibleItemIndex > 0 } }

    SearchContent(
        query = query,
        onQueryChange = { query = it; viewModel.onQueryChanged(it) },
        results = results,
        listState = listState,
        showScrollTop = showScrollTop,
    )
}

@Composable
fun SearchContent(
    query: String,
    onQueryChange: (String) -> Unit,
    results: List<String>,
    listState: LazyListState,
    showScrollTop: Boolean,
    modifier: Modifier = Modifier,
) {
    Column(modifier) {
        OutlinedTextField(value = query, onValueChange = onQueryChange, label = { Text("Search") })
        LazyColumn(state = listState) {
            items(results, key = { it }) { Text(it, Modifier.padding(16.dp)) }
        }
        if (showScrollTop) Text("↑ Back to top")
    }
}`,
  },
  {
    id: 'pg-algorithms', category: 'Algorithms', title: 'Algorithm warm-up', runnable: true,
    description: 'Binary search, sliding window and BFS — edit and re-run.',
    code: `fun lowerBound(a: IntArray, target: Int): Int {
    var lo = 0; var hi = a.size
    while (lo < hi) { val mid = lo + (hi - lo) / 2; if (a[mid] < target) lo = mid + 1 else hi = mid }
    return lo
}

fun longestUnique(s: String): Int {
    val last = HashMap<Char, Int>(); var left = 0; var best = 0
    s.forEachIndexed { right, c ->
        last[c]?.let { if (it >= left) left = it + 1 }
        last[c] = right
        best = maxOf(best, right - left + 1)
    }
    return best
}

fun shortestPath(graph: Map<String, List<String>>, from: String, to: String): List<String>? {
    val prev = HashMap<String, String?>().apply { put(from, null) }
    val queue = ArrayDeque(listOf(from))
    while (queue.isNotEmpty()) {
        val node = queue.removeFirst()
        if (node == to) return generateSequence(to) { prev[it] }.toList().reversed()
        graph[node].orEmpty().filter { it !in prev }.forEach { prev[it] = node; queue.addLast(it) }
    }
    return null
}

fun main() {
    println(lowerBound(intArrayOf(1, 3, 3, 5, 8), 4))
    println(longestUnique("pwwkew"))
    val modules = mapOf("app" to listOf("feature", "data"), "feature" to listOf("domain"), "data" to listOf("domain", "network"), "domain" to listOf("model"))
    println(shortestPath(modules, "app", "model"))
}`,
    expectedOutput: `3
3
[app, feature, domain, model]`,
  },
]

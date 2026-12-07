import type { Challenge, ChallengeTest } from '../types'

const t = (input: string, expected: string, call: string, expectedExpr: string): ChallengeTest => ({ input, expected, call, expectedExpr })

const OUTCOME = `sealed interface Outcome<out T> {
    data class Success<T>(val value: T) : Outcome<T>
    data class Failure(val message: String) : Outcome<Nothing>
}`

const LOGIN = `data class LoginState(
    val email: String = "",
    val password: String = "",
    val submitting: Boolean = false,
    val error: String? = null,
    val loggedIn: Boolean = false,
)

sealed interface LoginIntent {
    data class EmailChanged(val value: String) : LoginIntent
    data class PasswordChanged(val value: String) : LoginIntent
    data object Submit : LoginIntent
    data class LoginFailed(val message: String) : LoginIntent
    data object LoginSucceeded : LoginIntent
}`

const CART = `sealed interface CartEvent {
    data class Add(val sku: String, val qty: Int) : CartEvent
    data class Remove(val sku: String, val qty: Int) : CartEvent
    data object Clear : CartEvent
}`

export const androidChallenges: Challenge[] = [
  // ── Kotlin ────────────────────────────────────────────────────────────────
  {
    id: 'kt-outcome-map', moduleId: 'kotlin', title: 'Sealed Outcome: map & getOrElse', difficulty: 'Easy', category: 'Kotlin Idioms',
    statement: 'Given the sealed `Outcome<T>` type, implement two extension functions:\n\n- `fun <T, R> Outcome<T>.map(transform: (T) -> R): Outcome<R>` — transforms successes and passes failures through unchanged.\n- `fun <T> Outcome<T>.getOrElse(default: (String) -> T): T` — returns the value or computes a default from the failure message.\n\nUse an exhaustive `when` (no `else`).',
    inputSpec: 'An `Outcome<T>`', outputSpec: 'A transformed `Outcome<R>` / a `T`',
    constraints: ['No `else` branch', 'No casts'],
    examples: [{ input: 'Success(2).map { it * 10 }', output: 'Success(20)' }, { input: 'Failure("x").getOrElse { -1 }', output: '-1' }],
    starterCode: `${OUTCOME}

fun <T, R> Outcome<T>.map(transform: (T) -> R): Outcome<R> = TODO()

fun <T> Outcome<T>.getOrElse(default: (String) -> T): T = TODO()`,
    complexity: { time: 'O(1)', space: 'O(1)' },
    hints: ['`Outcome.Failure` is an `Outcome<Nothing>`, which is a subtype of `Outcome<R>` thanks to `out T`.', 'Smart casts give you `value` / `message` inside each branch.'],
    solution: `${OUTCOME}

fun <T, R> Outcome<T>.map(transform: (T) -> R): Outcome<R> = when (this) {
    is Outcome.Success -> Outcome.Success(transform(value))
    is Outcome.Failure -> this
}

fun <T> Outcome<T>.getOrElse(default: (String) -> T): T = when (this) {
    is Outcome.Success -> value
    is Outcome.Failure -> default(message)
}`,
    solutionExplanation: 'Covariance (`out T`) lets the same `Failure` instance be returned as `Outcome<R>` without allocation or casts; exhaustive `when` means adding a new subtype will break compilation here, which is what you want.',
    tests: [
      t('Success(2).map { it * 10 }', 'Success(value=20)', 'Outcome.Success(2).map { it * 10 }', 'Outcome.Success(20)'),
      t('Failure("x").map { ... }', 'Failure(message=x)', '(Outcome.Failure("x") as Outcome<Int>).map { it * 10 }', 'Outcome.Failure("x")'),
      t('Success("a").getOrElse { "z" }', 'a', 'Outcome.Success("a").getOrElse { "z" }', '"a"'),
      t('Failure("boom").getOrElse { it.length }', '4', '(Outcome.Failure("boom") as Outcome<Int>).getOrElse { it.length }', '4'),
    ],
  },
  {
    id: 'kt-top-words', moduleId: 'kotlin', title: 'Top-K Words with Collection Operators', difficulty: 'Medium', category: 'Kotlin Idioms',
    statement: 'Return the `k` most frequent words in `text`. Words are lowercase sequences of letters (split on anything that is not a letter). Sort by frequency descending, then alphabetically. Use idiomatic collection operations (no manual loops).',
    inputSpec: '`text: String`, `k: Int`', outputSpec: '`List<String>`',
    constraints: ['0 ≤ k', 'Return fewer than k words if there are not enough distinct words'],
    examples: [{ input: '"the cat and the hat and the bat", 2', output: '[the, and]' }],
    starterCode: `fun topWords(text: String, k: Int): List<String> = TODO()`,
    complexity: { time: 'O(n + u log u) for u unique words', space: 'O(u)' },
    hints: ['`Regex("[^a-z]+")` on the lowercased text splits into words; filter out blanks.', '`groupingBy { it }.eachCount()` builds the frequency map.', '`sortedWith(compareByDescending<...> { it.value }.thenBy { it.key })`.'],
    solution: `fun topWords(text: String, k: Int): List<String> =
    text.lowercase()
        .split(Regex("[^a-z]+"))
        .filter { it.isNotEmpty() }
        .groupingBy { it }
        .eachCount()
        .entries
        .sortedWith(compareByDescending<Map.Entry<String, Int>> { it.value }.thenBy { it.key })
        .take(k)
        .map { it.key }`,
    solutionExplanation: '`groupingBy().eachCount()` avoids building intermediate lists per key; a composed comparator gives a deterministic tie-break. For huge inputs with small k, a bounded priority queue gives O(n log k).',
    tests: [
      t('"the cat and the hat and the bat", 2', '[the, and]', 'topWords("the cat and the hat and the bat", 2)', 'listOf("the", "and")'),
      t('"b a c a b a", 3', '[a, b, c]', 'topWords("b a c a b a", 3)', 'listOf("a", "b", "c")'),
      t('"Hello, hello! HELLO?", 5', '[hello]', 'topWords("Hello, hello! HELLO?", 5)', 'listOf("hello")'),
      t('"", 3', '[]', 'topWords("", 3)', 'emptyList<String>()'),
    ],
  },
  {
    id: 'kt-lru-cache', moduleId: 'kotlin', title: 'Generic LRU Cache', difficulty: 'Medium', category: 'Kotlin Idioms',
    statement: 'Implement `LruCache<K, V>(capacity)` with `get(key): V?` and `put(key, value)`. Both count as "use". When inserting beyond capacity, evict the least recently used entry.',
    inputSpec: 'Sequence of get/put calls', outputSpec: 'Values returned by get',
    constraints: ['capacity ≥ 1', 'O(1) get and put'],
    examples: [{ input: 'cap 2: put(1,a) put(2,b) get(1) put(3,c) get(2)', output: 'null (2 was evicted)' }],
    starterCode: `class LruCache<K, V>(private val capacity: Int) {
    fun get(key: K): V? = TODO()
    fun put(key: K, value: V) { TODO() }
}`,
    complexity: { time: 'O(1) per operation', space: 'O(capacity)' },
    hints: ['`LinkedHashMap(initialCapacity, loadFactor, accessOrder = true)` keeps entries in access order.', 'Override `removeEldestEntry` in an anonymous subclass, or remove `map.keys.first()` manually.'],
    solution: `class LruCache<K, V>(private val capacity: Int) {
    private val map = object : LinkedHashMap<K, V>(16, 0.75f, true) {
        override fun removeEldestEntry(eldest: MutableMap.MutableEntry<K, V>?): Boolean = size > capacity
    }
    fun get(key: K): V? = map[key]
    fun put(key: K, value: V) { map[key] = value }
}`,
    solutionExplanation: 'An access-ordered LinkedHashMap moves entries to the tail on every access; `removeEldestEntry` evicts the head after insertion. This is how `android.util.LruCache` works internally (it adds size accounting and synchronization).',
    tests: [
      t('cap 2: put 1,2; get 1; put 3', '[a, null, c]', 'LruCache<Int, String>(2).run { put(1, "a"); put(2, "b"); get(1); put(3, "c"); listOf(get(1), get(2), get(3)) }', 'listOf("a", null, "c")'),
      t('cap 1: put a, put b', '[null, 2]', 'LruCache<String, Int>(1).run { put("a", 1); put("b", 2); listOf(get("a"), get("b")) }', 'listOf(null, 2)'),
      t('update existing key', '[10, null]', 'LruCache<Int, Int>(2).run { put(1, 1); put(2, 2); put(1, 10); put(3, 3); listOf(get(1), get(2)) }', 'listOf(10, null)'),
    ],
  },
  {
    id: 'kt-reified-count', moduleId: 'kotlin', title: 'Reified Type Filter', difficulty: 'Easy', category: 'Kotlin Idioms',
    statement: 'Write `inline fun <reified T> List<Any?>.countOf(): Int` returning how many elements are of type `T`, and `inline fun <reified T> List<Any?>.firstOfOrNull(): T?`.',
    inputSpec: 'Heterogeneous list', outputSpec: 'Count / first match',
    constraints: ['No `Class<T>` parameters'],
    examples: [{ input: 'listOf(1, "a", 2.0, "b", null).countOf<String>()', output: '2' }],
    starterCode: `inline fun <reified T> List<Any?>.countOf(): Int = TODO()

inline fun <reified T> List<Any?>.firstOfOrNull(): T? = TODO()`,
    complexity: { time: 'O(n)', space: 'O(1)' },
    hints: ['Inside a reified inline function `it is T` works.', '`filterIsInstance<T>()` exists, but try writing it with `count {}` and `firstOrNull {}`.'],
    solution: `inline fun <reified T> List<Any?>.countOf(): Int = count { it is T }

inline fun <reified T> List<Any?>.firstOfOrNull(): T? = firstOrNull { it is T } as T?`,
    solutionExplanation: 'Because the function is inlined, `T` is substituted with the concrete type at each call site, making `is T` checks possible despite JVM type erasure.',
    tests: [
      t('[1, "a", 2.0, "b", null] countOf<String>', '2', 'listOf(1, "a", 2.0, "b", null).countOf<String>()', '2'),
      t('[1, 2, 3] countOf<Int>', '3', 'listOf<Any?>(1, 2, 3).countOf<Int>()', '3'),
      t('[1, "x", 2.5] firstOfOrNull<Double>', '2.5', 'listOf<Any?>(1, "x", 2.5).firstOfOrNull<Double>()', '2.5'),
      t('[1, 2] firstOfOrNull<String>', 'null', 'listOf<Any?>(1, 2).firstOfOrNull<String>()', 'null'),
    ],
  },
  {
    id: 'kt-clamped-delegate', moduleId: 'kotlin', title: 'Custom Property Delegate', difficulty: 'Medium', category: 'Kotlin Idioms',
    statement: 'Implement `class Clamped(min: Int, max: Int, initial: Int) : ReadWriteProperty<Any?, Int>` so that `var volume by Clamped(0, 10, 5)` always stores a value within `[min, max]` (values outside are clamped).',
    inputSpec: 'Assignments to a delegated property', outputSpec: 'The stored value',
    constraints: ['initial is also clamped'],
    examples: [{ input: 'volume = 42', output: 'volume == 10' }],
    starterCode: `import kotlin.properties.ReadWriteProperty
import kotlin.reflect.KProperty

class Clamped(private val min: Int, private val max: Int, initial: Int) : ReadWriteProperty<Any?, Int> {
    override fun getValue(thisRef: Any?, property: KProperty<*>): Int = TODO()
    override fun setValue(thisRef: Any?, property: KProperty<*>, value: Int) { TODO() }
}`,
    complexity: { time: 'O(1)', space: 'O(1)' },
    hints: ['Store the backing value in a private var.', '`value.coerceIn(min, max)`.'],
    solution: `import kotlin.properties.ReadWriteProperty
import kotlin.reflect.KProperty

class Clamped(private val min: Int, private val max: Int, initial: Int) : ReadWriteProperty<Any?, Int> {
    private var current = initial.coerceIn(min, max)
    override fun getValue(thisRef: Any?, property: KProperty<*>): Int = current
    override fun setValue(thisRef: Any?, property: KProperty<*>, value: Int) { current = value.coerceIn(min, max) }
}`,
    solutionExplanation: 'A delegate is just an object with getValue/setValue operators; `ReadWriteProperty` gives you the right signatures. The same mechanism powers `by lazy`, `by viewModels()` and Compose `by remember { mutableStateOf() }`.',
    tests: [
      t('set 42 then -3', '[10, 0]', 'object { var v by Clamped(0, 10, 5) }.run { v = 42; val a = v; v = -3; listOf(a, v) }', 'listOf(10, 0)'),
      t('initial 99 with range 1..3', '3', 'object { val v by Clamped(1, 3, 99) }.v', '3'),
      t('set 7 within range', '7', 'object { var v by Clamped(0, 10, 0) }.run { v = 7; v }', '7'),
    ],
  },

  // ── Coroutines ────────────────────────────────────────────────────────────
  {
    id: 'co-parallel-map', moduleId: 'coroutines', title: 'parallelMap with Structured Concurrency', difficulty: 'Easy', category: 'Coroutines', needsCoroutines: true,
    statement: 'Implement `suspend fun <T, R> List<T>.parallelMap(transform: suspend (T) -> R): List<R>` that runs all transforms concurrently, preserves the original order and fails fast if any transform throws.',
    inputSpec: '`List<T>` and a suspend transform', outputSpec: '`List<R>` in input order',
    constraints: ['Must not use GlobalScope', 'Must be cancellable'],
    examples: [{ input: '[3,1,2].parallelMap { delay(it*10); it*2 }', output: '[6, 2, 4]' }],
    starterCode: `import kotlinx.coroutines.*

suspend fun <T, R> List<T>.parallelMap(transform: suspend (T) -> R): List<R> = TODO()`,
    complexity: { time: '≈ max(transform time)', space: 'O(n)' },
    hints: ['`coroutineScope { }` gives you a child scope that waits for all children and fails fast.', '`map { async { transform(it) } }.awaitAll()`.'],
    solution: `import kotlinx.coroutines.*

suspend fun <T, R> List<T>.parallelMap(transform: suspend (T) -> R): List<R> = coroutineScope {
    map { async { transform(it) } }.awaitAll()
}`,
    solutionExplanation: '`coroutineScope` ties the async children to the caller: if one fails, the others are cancelled and the exception is rethrown; if the caller is cancelled, all children are cancelled.',
    tests: [
      t('[3,1,2] with delays', '[6, 2, 4]', 'runBlocking { listOf(3, 1, 2).parallelMap { delay(it * 10L); it * 2 } }', 'listOf(6, 2, 4)'),
      t('runs concurrently (10 × 100ms < 600ms)', 'true', 'runBlocking { val start = System.currentTimeMillis(); (1..10).toList().parallelMap { delay(100); it }; System.currentTimeMillis() - start < 600 }', 'true'),
      t('failure propagates', 'boom', 'runBlocking { runCatching { listOf(1, 2).parallelMap { if (it == 2) error("boom") else it } }.exceptionOrNull()?.message }', '"boom"'),
    ],
  },
  {
    id: 'co-retry-backoff', moduleId: 'coroutines', title: 'Retry with Exponential Backoff', difficulty: 'Medium', category: 'Coroutines', needsCoroutines: true,
    statement: 'Implement `suspend fun <T> retryWithBackoff(times: Int, initialDelayMs: Long, block: suspend () -> T): T`. Try up to `times` attempts, doubling the delay after each failure. Rethrow the last exception if all attempts fail, and **never swallow `CancellationException`**.',
    inputSpec: 'attempts, initial delay, block', outputSpec: 'Block result',
    constraints: ['times ≥ 1'],
    examples: [{ input: 'block fails twice then succeeds; times = 5', output: 'result of 3rd attempt' }],
    starterCode: `import kotlinx.coroutines.*

suspend fun <T> retryWithBackoff(times: Int, initialDelayMs: Long, block: suspend () -> T): T = TODO()`,
    complexity: { time: 'O(times) attempts', space: 'O(1)' },
    hints: ['Loop `times - 1` attempts in try/catch, then a final attempt outside the try.', 'Catch `CancellationException` first and rethrow it.'],
    solution: `import kotlinx.coroutines.*

suspend fun <T> retryWithBackoff(times: Int, initialDelayMs: Long, block: suspend () -> T): T {
    var delayMs = initialDelayMs
    repeat(times - 1) {
        try {
            return block()
        } catch (e: CancellationException) {
            throw e
        } catch (e: Exception) {
            delay(delayMs)
            delayMs *= 2
        }
    }
    return block()
}`,
    solutionExplanation: 'The final attempt outside the loop naturally rethrows the last error. Rethrowing CancellationException keeps the retry loop cancellable when the caller\'s scope is cancelled.',
    tests: [
      t('fails twice, succeeds on 3rd', '3', 'runBlocking { var n = 0; retryWithBackoff(5, 1) { n++; if (n < 3) error("x") else n } }', '3'),
      t('always fails (times = 2)', 'always', 'runBlocking { runCatching { retryWithBackoff(2, 1) { error("always") } }.exceptionOrNull()?.message }', '"always"'),
      t('attempt count when always failing (times = 4)', '4', 'runBlocking { var n = 0; runCatching { retryWithBackoff(4, 1) { n++; error("x") } }; n }', '4'),
      t('stops retrying once cancelled', '1 attempt', 'runBlocking { var attempts = 0; val job = launch { retryWithBackoff(10, 1) { attempts++; delay(1000); 1 } }; delay(50); job.cancelAndJoin(); attempts }', '1'),
    ],
  },
  {
    id: 'co-timeout-fallback', moduleId: 'coroutines', title: 'Timeout with Fallback', difficulty: 'Easy', category: 'Coroutines', needsCoroutines: true,
    statement: 'Implement `suspend fun <T> withFallback(timeoutMs: Long, fallback: T, block: suspend () -> T): T` that returns the block result, or `fallback` if it times out **or** throws a (non-cancellation) exception.',
    inputSpec: 'timeout, fallback, block', outputSpec: '`T`',
    constraints: ['Do not swallow cancellation of the caller'],
    examples: [{ input: 'withFallback(50, "cached") { delay(200); "fresh" }', output: '"cached"' }],
    starterCode: `import kotlinx.coroutines.*

suspend fun <T> withFallback(timeoutMs: Long, fallback: T, block: suspend () -> T): T = TODO()`,
    complexity: { time: '≤ timeoutMs', space: 'O(1)' },
    hints: ['`withTimeoutOrNull` returns null on timeout — but what if `T` itself is nullable?', 'Catch exceptions around the timeout, rethrowing CancellationException that is not a timeout.'],
    solution: `import kotlinx.coroutines.*

suspend fun <T> withFallback(timeoutMs: Long, fallback: T, block: suspend () -> T): T = try {
    withTimeout(timeoutMs) { block() }
} catch (e: TimeoutCancellationException) {
    fallback
} catch (e: CancellationException) {
    throw e
} catch (e: Exception) {
    fallback
}`,
    solutionExplanation: '`TimeoutCancellationException` is a CancellationException subclass, so it must be caught *before* the generic CancellationException rethrow. Using `withTimeout` instead of `withTimeoutOrNull` also works for nullable T.',
    tests: [
      t('slow block', 'cached', 'runBlocking { withFallback(50, "cached") { delay(500); "fresh" } }', '"cached"'),
      t('fast block', 'fresh', 'runBlocking { withFallback(500, "cached") { delay(10); "fresh" } }', '"fresh"'),
      t('throwing block', '-1', 'runBlocking { withFallback(100, -1) { error("x") } }', '-1'),
      t('nullable T returns real null', 'null', 'runBlocking { withFallback<String?>(500, "fb") { null } }', 'null'),
    ],
  },
  {
    id: 'co-running-average', moduleId: 'coroutines', title: 'Custom Flow Operator: runningAverage', difficulty: 'Medium', category: 'Coroutines', needsCoroutines: true,
    statement: 'Write `fun Flow<Int>.runningAverage(): Flow<Double>` that emits the average of all values received so far after each upstream emission.',
    inputSpec: '`Flow<Int>`', outputSpec: '`Flow<Double>`',
    constraints: ['Must be a cold, sequential operator (no channels needed)'],
    examples: [{ input: 'flowOf(2, 4, 6)', output: '[2.0, 3.0, 4.0]' }],
    starterCode: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun Flow<Int>.runningAverage(): Flow<Double> = TODO()`,
    complexity: { time: 'O(1) per element', space: 'O(1)' },
    hints: ['Use `flow { collect { ... emit(...) } }` with local state inside the builder (so each collector gets its own state).', 'Alternatively `runningFold` + `drop(1)`.'],
    solution: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

fun Flow<Int>.runningAverage(): Flow<Double> = flow {
    var sum = 0L
    var count = 0
    collect { value ->
        sum += value
        count++
        emit(sum.toDouble() / count)
    }
}`,
    solutionExplanation: 'State lives inside the `flow {}` builder, so every collector starts fresh — preserving cold-flow semantics. Declaring state outside the builder would leak it across collections.',
    tests: [
      t('flowOf(2, 4, 6)', '[2.0, 3.0, 4.0]', 'runBlocking { flowOf(2, 4, 6).runningAverage().toList() }', 'listOf(2.0, 3.0, 4.0)'),
      t('emptyFlow()', '[]', 'runBlocking { emptyFlow<Int>().runningAverage().toList() }', 'emptyList<Double>()'),
      t('collected twice → independent state', '[[1.0, 2.0], [1.0, 2.0]]', 'runBlocking { val f = flowOf(1, 3).runningAverage(); listOf(f.toList(), f.toList()) }', 'listOf(listOf(1.0, 2.0), listOf(1.0, 2.0))'),
    ],
  },
  {
    id: 'co-search-pipeline', moduleId: 'coroutines', title: 'Search Pipeline with flatMapLatest', difficulty: 'Hard', category: 'Coroutines', needsCoroutines: true,
    statement: 'Implement `fun Flow<String>.searchResults(search: suspend (String) -> List<String>): Flow<List<String>>`:\n\n1. trim queries,\n2. ignore queries shorter than 2 characters,\n3. skip consecutive duplicates,\n4. run `search` for each query, **cancelling the previous search** when a new query arrives.\n\n(Debounce is omitted here so tests are deterministic.)',
    inputSpec: '`Flow<String>` of queries', outputSpec: '`Flow<List<String>>` of results',
    constraints: ['Stale results must never be emitted'],
    examples: [{ input: '"ab" then (10ms later) "abc", search takes 50ms', output: '[[abc]] — "ab" search was cancelled' }],
    starterCode: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

@OptIn(ExperimentalCoroutinesApi::class)
fun Flow<String>.searchResults(search: suspend (String) -> List<String>): Flow<List<String>> = TODO()`,
    complexity: { time: 'O(queries) + search cost', space: 'O(1)' },
    hints: ['`map { it.trim() }` → `filter { it.length >= 2 }` → `distinctUntilChanged()`.', '`flatMapLatest { q -> flow { emit(search(q)) } }` cancels the previous inner flow.'],
    solution: `import kotlinx.coroutines.*
import kotlinx.coroutines.flow.*

@OptIn(ExperimentalCoroutinesApi::class)
fun Flow<String>.searchResults(search: suspend (String) -> List<String>): Flow<List<String>> =
    map { it.trim() }
        .filter { it.length >= 2 }
        .distinctUntilChanged()
        .flatMapLatest { q -> flow { emit(search(q)) } }`,
    solutionExplanation: 'Order matters: trimming before `distinctUntilChanged` treats "ko" and "ko " as the same query. `flatMapLatest` cancels the in-flight search coroutine, so a slow response for an old query can never overwrite newer results. In production you would add `debounce(300)` before `filter`.',
    tests: [
      t('"k","ko",(50ms),"ko","kot"', '[[KO], [KOT]]', 'runBlocking { flow { emit("k"); emit("ko"); delay(50); emit("ko"); emit("kot"); delay(200) }.searchResults { q -> delay(20); listOf(q.uppercase()) }.toList() }', 'listOf(listOf("KO"), listOf("KOT"))'),
      t('"ab" cancelled by "abc"', '[[abc]]', 'runBlocking { flow { emit("ab"); delay(10); emit("abc") }.searchResults { delay(50); listOf(it) }.toList() }', 'listOf(listOf("abc"))'),
      t('whitespace trimmed', '[[KO]]', 'runBlocking { flow { emit(" ko "); delay(50); emit("ko") }.searchResults { listOf(it.uppercase()) }.toList() }', 'listOf(listOf("KO"))'),
    ],
  },

  // ── Architecture ──────────────────────────────────────────────────────────
  {
    id: 'arch-login-reducer', moduleId: 'architecture', title: 'MVI Reducer for a Login Screen', difficulty: 'Medium', category: 'Architecture',
    statement: 'Implement the pure function `fun reduce(state: LoginState, intent: LoginIntent): LoginState`:\n\n- Email/Password changes update the field and clear `error`.\n- `Submit` sets `submitting = true` **only** if the email contains `@`, the password has ≥ 8 chars and it is not already submitting; otherwise return the state unchanged.\n- `LoginFailed` stops submitting and sets `error`.\n- `LoginSucceeded` stops submitting and sets `loggedIn`.',
    inputSpec: 'Current state + intent', outputSpec: 'Next state',
    constraints: ['Pure: no I/O, no clocks, no mutation'],
    examples: [{ input: 'email ok, password ok, Submit', output: 'submitting = true' }],
    starterCode: `${LOGIN}

fun reduce(state: LoginState, intent: LoginIntent): LoginState = TODO()`,
    complexity: { time: 'O(1)', space: 'O(1)' },
    hints: ['Use an exhaustive `when (intent)`.', 'Return `state` itself (not a copy) when Submit is invalid so equality holds trivially.'],
    solution: `${LOGIN}

fun reduce(state: LoginState, intent: LoginIntent): LoginState = when (intent) {
    is LoginIntent.EmailChanged -> state.copy(email = intent.value, error = null)
    is LoginIntent.PasswordChanged -> state.copy(password = intent.value, error = null)
    LoginIntent.Submit ->
        if ('@' in state.email && state.password.length >= 8 && !state.submitting) state.copy(submitting = true, error = null)
        else state
    is LoginIntent.LoginFailed -> state.copy(submitting = false, error = intent.message)
    LoginIntent.LoginSucceeded -> state.copy(submitting = false, loggedIn = true)
}`,
    solutionExplanation: 'Because the reducer is pure, it is tested with plain function calls — no coroutines, no Android. Side effects (calling the API) happen in the store, which feeds LoginFailed/LoginSucceeded back as intents.',
    tests: [
      t('valid → Submit', 'submitting = true', 'listOf(LoginIntent.EmailChanged("a@b.co"), LoginIntent.PasswordChanged("12345678"), LoginIntent.Submit).fold(LoginState(), ::reduce).submitting', 'true'),
      t('invalid email → Submit', 'unchanged', 'reduce(LoginState(email = "bad", password = "12345678"), LoginIntent.Submit)', 'LoginState(email = "bad", password = "12345678")'),
      t('already submitting → Submit', 'unchanged', 'reduce(LoginState("a@b.co", "12345678", submitting = true), LoginIntent.Submit)', 'LoginState("a@b.co", "12345678", submitting = true)'),
      t('LoginFailed', 'error set, not submitting', 'reduce(LoginState("a@b.co", "12345678", submitting = true), LoginIntent.LoginFailed("nope"))', 'LoginState("a@b.co", "12345678", submitting = false, error = "nope")'),
      t('typing clears error', 'error = null', 'reduce(LoginState(error = "nope"), LoginIntent.EmailChanged("x")).error', 'null'),
    ],
  },
  {
    id: 'arch-ttl-cache-repo', moduleId: 'architecture', title: 'Repository with TTL Cache & Injected Clock', difficulty: 'Medium', category: 'Architecture',
    statement: 'Implement `CachedRepository(source, clock, ttlMs)` with `fun get(key: String): String`. It returns a cached value if it was fetched less than `ttlMs` ago according to `clock()`, otherwise calls `source(key)` and caches the result. Add `fun invalidate(key: String)`.',
    inputSpec: '`source: (String) -> String`, `clock: () -> Long`, `ttlMs: Long`', outputSpec: 'Cached or fresh values',
    constraints: ['Use the injected clock — never System.currentTimeMillis()'],
    examples: [{ input: 'get(a) at t=0, get(a) at t=50, get(a) at t=150 (ttl 100)', output: 'source called twice' }],
    starterCode: `class CachedRepository(
    private val source: (String) -> String,
    private val clock: () -> Long,
    private val ttlMs: Long,
) {
    fun get(key: String): String = TODO()
    fun invalidate(key: String) { TODO() }
}`,
    complexity: { time: 'O(1) per get', space: 'O(keys)' },
    hints: ['Store `Pair(value, fetchedAt)` in a HashMap.', 'Fresh if `clock() - fetchedAt < ttlMs`.'],
    solution: `class CachedRepository(
    private val source: (String) -> String,
    private val clock: () -> Long,
    private val ttlMs: Long,
) {
    private data class Entry(val value: String, val fetchedAt: Long)
    private val cache = HashMap<String, Entry>()

    fun get(key: String): String {
        val now = clock()
        cache[key]?.let { if (now - it.fetchedAt < ttlMs) return it.value }
        return source(key).also { cache[key] = Entry(it, now) }
    }

    fun invalidate(key: String) { cache.remove(key) }
}`,
    solutionExplanation: 'Injecting the clock makes time a test input, so expiry is verified deterministically without sleeping. In a real repository the source would be a suspend network call and you would guard concurrent misses with a Mutex.',
    tests: [
      t('t=0,50,150 ttl 100', '2 source calls', 'run { var calls = 0; var now = 0L; val repo = CachedRepository({ calls++; "v-" + it }, { now }, 100); repo.get("a"); now = 50; repo.get("a"); now = 150; repo.get("a"); calls }', '2'),
      t('different keys', '2 source calls', 'run { var calls = 0; val repo = CachedRepository({ calls++; it }, { 0L }, 100); repo.get("a"); repo.get("b"); repo.get("a"); calls }', '2'),
      t('invalidate forces refetch', '2 source calls', 'run { var calls = 0; val repo = CachedRepository({ calls++; it }, { 0L }, 100); repo.get("a"); repo.invalidate("a"); repo.get("a"); calls }', '2'),
      t('returns source value', 'v-x', 'CachedRepository({ "v-" + it }, { 0L }, 10).get("x")', '"v-x"'),
    ],
  },
  {
    id: 'arch-greeting-usecase', moduleId: 'architecture', title: 'Use Case with Injected Time', difficulty: 'Easy', category: 'Architecture',
    statement: 'Implement `GreetingUseCase(currentHour: () -> Int)` with `operator fun invoke(name: String): String` returning:\n\n- `"Good morning, NAME"` for hours 5–11\n- `"Good afternoon, NAME"` for 12–17\n- `"Good evening, NAME"` otherwise\n\nBlank names become `"there"`.',
    inputSpec: 'name', outputSpec: 'greeting',
    constraints: ['Hour is 0–23'],
    examples: [{ input: 'hour 9, "Ana"', output: '"Good morning, Ana"' }],
    starterCode: `class GreetingUseCase(private val currentHour: () -> Int) {
    operator fun invoke(name: String): String = TODO()
}`,
    complexity: { time: 'O(1)', space: 'O(1)' },
    hints: ['`when (currentHour()) { in 5..11 -> ... }`', '`name.ifBlank { "there" }`'],
    solution: `class GreetingUseCase(private val currentHour: () -> Int) {
    operator fun invoke(name: String): String {
        val part = when (currentHour()) {
            in 5..11 -> "morning"
            in 12..17 -> "afternoon"
            else -> "evening"
        }
        return "Good $part, \${name.trim().ifBlank { "there" }}"
    }
}`,
    solutionExplanation: 'A tiny use case, but it shows the key habit: hidden dependencies (time) become constructor parameters, so every branch is testable instantly.',
    tests: [
      t('9h, Ana', 'Good morning, Ana', 'GreetingUseCase { 9 }.invoke("Ana")', '"Good morning, Ana"'),
      t('12h, Bo', 'Good afternoon, Bo', 'GreetingUseCase { 12 }.invoke("Bo")', '"Good afternoon, Bo"'),
      t('23h, blank', 'Good evening, there', 'GreetingUseCase { 23 }.invoke("  ")', '"Good evening, there"'),
      t('4h, Cy', 'Good evening, Cy', 'GreetingUseCase { 4 }.invoke("Cy")', '"Good evening, Cy"'),
    ],
  },
  {
    id: 'arch-cart-events', moduleId: 'architecture', title: 'Event-Sourced Cart State', difficulty: 'Medium', category: 'Architecture',
    statement: 'Given a list of `CartEvent`s, compute the final quantities per SKU: `Add` increases, `Remove` decreases (entries reaching ≤ 0 disappear), `Clear` empties the cart. Implement `fun cartState(events: List<CartEvent>): Map<String, Int>` as a fold over events.',
    inputSpec: '`List<CartEvent>`', outputSpec: '`Map<String, Int>` (only positive quantities)',
    constraints: ['Pure function'],
    examples: [{ input: 'Add(a,2), Add(b,1), Remove(a,1)', output: '{a=1, b=1}' }],
    starterCode: `${CART}

fun cartState(events: List<CartEvent>): Map<String, Int> = TODO()`,
    complexity: { time: 'O(events)', space: 'O(skus)' },
    hints: ['`events.fold(emptyMap<String, Int>()) { acc, e -> ... }`', 'For Remove, compute the new quantity and drop the key if ≤ 0.'],
    solution: `${CART}

fun cartState(events: List<CartEvent>): Map<String, Int> =
    events.fold(emptyMap<String, Int>()) { acc, e ->
        when (e) {
            is CartEvent.Add -> acc + (e.sku to (acc[e.sku] ?: 0) + e.qty)
            is CartEvent.Remove -> {
                val q = (acc[e.sku] ?: 0) - e.qty
                if (q > 0) acc + (e.sku to q) else acc - e.sku
            }
            CartEvent.Clear -> emptyMap()
        }
    }`,
    solutionExplanation: 'State as a fold over events is the same idea as an MVI reducer applied to a history. It makes undo, replay and debugging trivial.',
    tests: [
      t('Add a2, Add b1, Remove a1', '{a=1, b=1}', 'cartState(listOf(CartEvent.Add("a", 2), CartEvent.Add("b", 1), CartEvent.Remove("a", 1)))', 'mapOf("a" to 1, "b" to 1)'),
      t('Remove below zero', '{}', 'cartState(listOf(CartEvent.Add("a", 1), CartEvent.Remove("a", 5)))', 'emptyMap<String, Int>()'),
      t('Clear then Add', '{c=3}', 'cartState(listOf(CartEvent.Add("a", 1), CartEvent.Clear, CartEvent.Add("c", 3)))', 'mapOf("c" to 3)'),
    ],
  },
  {
    id: 'arch-module-build-order', moduleId: 'architecture', title: 'Module Build Order (Topological Sort)', difficulty: 'Hard', category: 'Architecture',
    statement: 'Gradle must build modules after their dependencies. Given `deps` (module → modules it depends on; every module appears as a key), return a valid build order, or `null` if there is a dependency cycle. When several modules are ready, pick the **alphabetically smallest** first so the result is deterministic.',
    inputSpec: '`deps: Map<String, List<String>>`', outputSpec: '`List<String>?`',
    constraints: ['≤ 10⁴ modules'],
    examples: [{ input: 'app→[data, ui], data→[model], ui→[model], model→[]', output: '[model, data, ui, app]' }],
    starterCode: `fun buildOrder(deps: Map<String, List<String>>): List<String>? = TODO()`,
    complexity: { time: 'O((V + E) log V)', space: 'O(V + E)' },
    hints: ['Kahn\'s algorithm: count unmet dependencies per module (in-degree).', 'Keep ready modules in a `java.util.TreeSet` / `PriorityQueue` for alphabetical choice.', 'If you output fewer modules than exist, there is a cycle.'],
    solution: `import java.util.PriorityQueue

fun buildOrder(deps: Map<String, List<String>>): List<String>? {
    val remaining = deps.mapValues { it.value.size }.toMutableMap()
    val dependents = HashMap<String, MutableList<String>>()
    deps.forEach { (module, ds) -> ds.forEach { d -> dependents.getOrPut(d) { mutableListOf() } += module } }
    val ready = PriorityQueue(remaining.filterValues { it == 0 }.keys)
    val order = mutableListOf<String>()
    while (ready.isNotEmpty()) {
        val m = ready.poll()
        order += m
        dependents[m].orEmpty().forEach { dep ->
            val left = remaining.getValue(dep) - 1
            remaining[dep] = left
            if (left == 0) ready += dep
        }
    }
    return if (order.size == deps.size) order else null
}`,
    solutionExplanation: 'Kahn\'s algorithm repeatedly builds modules with no unmet dependencies. A priority queue provides deterministic ordering. Leftover modules mean a cycle — exactly the error Gradle reports as "Circular dependency between tasks".',
    tests: [
      t('app, data, ui, model', '[model, data, ui, app]', 'buildOrder(mapOf("app" to listOf("data", "ui"), "data" to listOf("model"), "ui" to listOf("model"), "model" to emptyList<String>()))', 'listOf("model", "data", "ui", "app")'),
      t('cycle a↔b', 'null', 'buildOrder(mapOf("a" to listOf("b"), "b" to listOf("a")))', 'null'),
      t('independent modules', '[a, b, c]', 'buildOrder(mapOf("c" to emptyList<String>(), "a" to emptyList<String>(), "b" to emptyList<String>()))', 'listOf("a", "b", "c")'),
    ],
  },

  // ── Compose state (plain Kotlin models of Compose concepts) ──────────────
  {
    id: 'state-undo-redo', moduleId: 'compose', title: 'Undo/Redo State Holder', difficulty: 'Medium', category: 'State Management',
    statement: 'Implement a plain state holder (the kind you would wrap with `mutableStateOf` in Compose) `UndoableState<T>(initial)` with:\n\n- `val value: T`\n- `fun set(newValue: T)` — pushes the old value to history and clears redo\n- `fun undo()` / `fun redo()` — no-ops when unavailable\n- `val canUndo: Boolean`, `val canRedo: Boolean`',
    inputSpec: 'Sequence of operations', outputSpec: 'Current value and flags',
    constraints: ['Setting a value equal to the current one does nothing'],
    examples: [{ input: 'set(1), set(2), undo()', output: 'value == 1, canRedo == true' }],
    starterCode: `class UndoableState<T>(initial: T) {
    val value: T get() = TODO()
    val canUndo: Boolean get() = TODO()
    val canRedo: Boolean get() = TODO()
    fun set(newValue: T) { TODO() }
    fun undo() { TODO() }
    fun redo() { TODO() }
}`,
    complexity: { time: 'O(1) per operation', space: 'O(history)' },
    hints: ['Two stacks: `past` and `future`.', 'undo: push current to future, pop past into current. redo: the mirror.'],
    solution: `class UndoableState<T>(initial: T) {
    private var current = initial
    private val past = ArrayDeque<T>()
    private val future = ArrayDeque<T>()
    val value: T get() = current
    val canUndo: Boolean get() = past.isNotEmpty()
    val canRedo: Boolean get() = future.isNotEmpty()
    fun set(newValue: T) {
        if (newValue == current) return
        past.addLast(current); current = newValue; future.clear()
    }
    fun undo() { if (canUndo) { future.addLast(current); current = past.removeLast() } }
    fun redo() { if (canRedo) { past.addLast(current); current = future.removeLast() } }
}`,
    solutionExplanation: 'This is a classic state holder: logic lives in a plain class, so it is unit-testable; in Compose you would back `current` with `mutableStateOf` (or expose a StateFlow) and annotate the class `@Stable`.',
    tests: [
      t('set 1, set 2, undo', '[1, true, true]', 'UndoableState(0).run { set(1); set(2); undo(); listOf<Any>(value, canUndo, canRedo) }', 'listOf<Any>(1, true, true)'),
      t('undo then set clears redo', '[5, false]', 'UndoableState(0).run { set(1); undo(); set(5); listOf<Any>(value, canRedo) }', 'listOf<Any>(5, false)'),
      t('redo after undo', '2', 'UndoableState("a").run { set("b"); undo(); redo(); value }', '"b"'),
      t('equal set is a no-op', 'false', 'UndoableState(3).run { set(3); canUndo }', 'false'),
    ],
  },
  {
    id: 'state-derived-threshold', moduleId: 'compose', title: 'derivedStateOf by Hand', difficulty: 'Easy', category: 'State Management',
    statement: 'A LazyColumn reports `firstVisibleItemIndex` on every scroll frame. The "scroll to top" button should be visible when the index is > 0. Simulate what `derivedStateOf` gives you: given the sequence of indices, return the list of visibility values that would actually **notify readers** (the initial value, then only changes).',
    inputSpec: '`indices: List<Int>`', outputSpec: '`List<Boolean>`',
    constraints: ['Empty input → empty output'],
    examples: [{ input: '[0,0,1,2,3,0,0,5]', output: '[false, true, false, true]' }],
    starterCode: `fun visibilityNotifications(indices: List<Int>): List<Boolean> = TODO()`,
    complexity: { time: 'O(n)', space: 'O(n)' },
    hints: ['Map each index to `it > 0`, then drop consecutive duplicates.', 'Kotlin has no `distinctUntilChanged` for lists — use `zipWithNext` or a fold.'],
    solution: `fun visibilityNotifications(indices: List<Int>): List<Boolean> =
    indices.map { it > 0 }.fold(mutableListOf()) { acc, v ->
        if (acc.lastOrNull() != v) acc += v
        acc
    }`,
    solutionExplanation: 'Eight scroll frames produced only four notifications — that is exactly why `derivedStateOf { listState.firstVisibleItemIndex > 0 }` avoids recomposing the button on every frame.',
    tests: [
      t('[0,0,1,2,3,0,0,5]', '[false, true, false, true]', 'visibilityNotifications(listOf(0, 0, 1, 2, 3, 0, 0, 5))', 'listOf(false, true, false, true)'),
      t('[3,4,5]', '[true]', 'visibilityNotifications(listOf(3, 4, 5))', 'listOf(true)'),
      t('[]', '[]', 'visibilityNotifications(emptyList())', 'emptyList<Boolean>()'),
    ],
  },
  {
    id: 'state-keyed-items', moduleId: 'compose', title: 'Why Lazy List Keys Matter', difficulty: 'Medium', category: 'State Management',
    statement: 'Model how remembered item state follows items in a LazyColumn.\n\nImplement two functions that map old per-item state (e.g. "expanded") onto a new list of items:\n\n- `positional(oldStates, newSize)` — what happens **without keys**: state stays at the same index; new positions default to `false`.\n- `keyed(oldKeys, oldStates, newKeys)` — what happens **with keys**: state follows the key; new keys default to `false`.',
    inputSpec: 'Old states / keys and the new list', outputSpec: '`List<Boolean>` for the new list',
    constraints: ['Keys are unique'],
    examples: [{ input: 'old [a,b,c] = [true,false,true], new [b,c,d]', output: 'positional [true,false,true]; keyed [false,true,false]' }],
    starterCode: `fun positional(oldStates: List<Boolean>, newSize: Int): List<Boolean> = TODO()

fun keyed(oldKeys: List<String>, oldStates: List<Boolean>, newKeys: List<String>): List<Boolean> = TODO()`,
    complexity: { time: 'O(n)', space: 'O(n)' },
    hints: ['`List(newSize) { i -> oldStates.getOrElse(i) { false } }`', '`val byKey = oldKeys.zip(oldStates).toMap()`'],
    solution: `fun positional(oldStates: List<Boolean>, newSize: Int): List<Boolean> =
    List(newSize) { i -> oldStates.getOrElse(i) { false } }

fun keyed(oldKeys: List<String>, oldStates: List<Boolean>, newKeys: List<String>): List<Boolean> {
    val byKey = oldKeys.zip(oldStates).toMap()
    return newKeys.map { byKey[it] ?: false }
}`,
    solutionExplanation: 'After removing "a", positional state shifts onto the wrong items ("b" appears expanded). Keyed state follows identity — which is why `items(list, key = { it.id })` is essential whenever items can be inserted, removed or reordered.',
    tests: [
      t('positional after removing first', '[true, false, true]', 'positional(listOf(true, false, true), 3)', 'listOf(true, false, true)'),
      t('keyed after removing first', '[false, true, false]', 'keyed(listOf("a", "b", "c"), listOf(true, false, true), listOf("b", "c", "d"))', 'listOf(false, true, false)'),
      t('keyed after reorder', '[true, false]', 'keyed(listOf("x", "y"), listOf(false, true), listOf("y", "x"))', 'listOf(true, false)'),
    ],
  },
]

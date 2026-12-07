import type { Module } from '../types'

export const composeModule: Module = {
  id: 'compose',
  number: 4,
  title: 'Jetpack Compose',
  short: 'Compose',
  description:
    'Compose from the runtime up: composition, recomposition and the snapshot system; state, hoisting and saving; derived state; the side-effect APIs and their lifecycles; lazy lists, custom composables and Material 3; navigation; stability and performance; and UI testing.',
  difficulty: 'Advanced',
  estimatedHours: 11,
  objectives: [
    'Explain composition, recomposition, skipping and the snapshot state system.',
    'Hoist state correctly and choose remember vs rememberSaveable vs ViewModel.',
    'Use derivedStateOf and side-effect APIs with correct keys.',
    'Build performant lazy lists with keys and content types.',
    'Diagnose and fix stability issues and excessive recompositions.',
    'Write Compose UI tests with semantics.',
  ],
  syllabus: [
    'Declarative UI', 'Composition', 'Recomposition', 'State management', 'State hoisting', 'remember',
    'rememberSaveable', 'mutableStateOf', 'derivedStateOf', 'LaunchedEffect', 'DisposableEffect', 'SideEffect',
    'rememberCoroutineScope', 'LazyColumn', 'Custom composables', 'Navigation Compose', 'Material 3', 'Stability',
    'Performance optimization', 'Compose UI testing',
  ],
  exercises: [
    'Build a stateless/stateful pair for a search bar with hoisted state.',
    'Fix a list that recomposes every item on each scroll frame.',
    'Write a Compose UI test that types into a field and asserts on the result list.',
  ],
  lessons: [
    {
      id: 'compose-declarative-recomposition',
      moduleId: 'compose',
      title: 'Declarative UI, Composition & Recomposition',
      subtopics: ['Declarative UI', 'Composition', 'Recomposition'],
      minutes: 35,
      depth: 'full',
      objectives: [
        'Explain the three phases: composition, layout, drawing.',
        'Describe how recomposition is triggered and scoped.',
        'Write composables that are idempotent and side-effect free.',
      ],
      concept: `In **declarative UI** you describe *what* the UI should look like for a given state; the framework figures out *how* to update it. A \`@Composable\` function emits UI into a tree called the **composition**.

**Recomposition** re-runs composable functions whose **inputs changed** or that **read a snapshot State whose value changed**. Compose tracks state reads per **recompose scope** (roughly: each non-inline composable function body), so only the smallest affected scopes re-run. Composables whose parameters are all **stable and equal** to the previous call can be **skipped**.

A frame goes through three phases:
1. **Composition** — what to show (runs composables).
2. **Layout** — where to place it (measure + place).
3. **Drawing** — how to render it.

State read in a later phase only invalidates that phase: reading scroll offset inside \`Modifier.offset { }\` (lambda) triggers only layout, not composition.`,
      whyItMatters: `Most Compose performance problems come from misunderstanding what triggers recomposition. Most Compose correctness bugs come from side effects in composable bodies, which may run many times, in any order, or be discarded.`,
      breakdown: `**Rules for composable functions**
- **Idempotent**: same inputs → same UI.
- **Side-effect free**: no network calls, no writing to non-Compose state, no analytics in the body.
- May run **frequently** (every frame during animation), **out of order** and **in parallel** (in the future), and may be **cancelled/discarded** if state changes mid-composition.

**Positional memoization**: \`remember\` stores values in the slot table at the call site's position — which is why calling composables in loops/conditionals needs \`key()\` for identity.`,
      examples: [
        {
          title: 'Recomposition scope — only the reader recomposes',
          runnable: false,
          code: `@Composable
fun CounterScreen() {
    var count by remember { mutableIntStateOf(0) }
    Column {
        Header() // skipped: no params, reads no state
        Text("Count: $count") // re-runs when count changes (state read here)
        Button(onClick = { count++ }) { Text("Increment") }
    }
}

@Composable
fun Header() = Text("My counter", style = MaterialTheme.typography.titleLarge)`,
        },
        {
          title: 'Deferring state reads to the layout phase',
          runnable: false,
          code: `@Composable
fun CollapsingHeader(scrollState: ScrollState) {
    // ❌ Reads scroll value during composition: recomposes every scroll frame
    // Box(Modifier.offset(y = (-scrollState.value / 2).dp))

    // ✅ Lambda modifier: value read during layout, no recomposition
    Box(Modifier.offset { IntOffset(0, -scrollState.value / 2) }) {
        Image(painterResource(R.drawable.header), contentDescription = null)
    }
}`,
        },
        {
          title: 'Side effects in composition (bug) vs effect APIs',
          runnable: false,
          code: `@Composable
fun ProductScreen(id: String, analytics: Analytics) {
    analytics.log("product_viewed") // ❌ runs on every recomposition

    LaunchedEffect(id) { analytics.log("product_viewed:$id") } // ✅ once per id
}`,
        },
      ],
      diagram: {
        title: 'Frame phases',
        mermaid: `flowchart LR
  S[State change] --> C[Composition<br/>what]
  C --> L[Layout<br/>measure & place]
  L --> D[Drawing<br/>render]
  S2[State read in layout lambda] -.skips composition.-> L
  S3[State read in draw lambda] -.skips composition & layout.-> D`,
      },
      realWorld: {
        description:
          'Use Layout Inspector\'s recomposition counts to find hot spots; the most common fix is moving fast-changing state reads into lambda-based modifiers (`offset {}`, `graphicsLayer {}`, `drawBehind {}`) or into smaller child composables.',
      },
      mistakes: [
        'Performing work (I/O, logging, object allocation) in composable bodies.',
        'Reading frequently-changing state (scroll, animation) at the top of a large composable.',
        'Assuming composables run once or in a specific order.',
        'Writing to state during composition (backwards write) — causes infinite recomposition loops.',
      ],
      bestPractices: [
        'Keep composables small; read state as low in the tree as possible.',
        'Use lambda versions of modifiers for animated/scroll values.',
        'Push side effects into effect handlers or the ViewModel.',
      ],
      seniorNotes: [
        'The Compose compiler plugin transforms composables, adding a `Composer` parameter and `$changed` bitmasks used for skipping decisions.',
        'Inline composables (Column, Row, Box) do not create their own recompose scope — state read inside their content recomposes the enclosing function.',
        'Strong skipping mode (default since Kotlin 2.0.20) allows skipping with unstable parameters by comparing instances with `===`, and auto-remembers lambdas.',
      ],
      interviewQA: [
        { q: 'What triggers recomposition?', a: 'A change to a snapshot State object read in a recompose scope, or a parent recomposing and passing changed parameters.' },
        { q: 'What are the three phases of a frame?', a: 'Composition, layout, drawing. State reads in later phases only invalidate those phases.' },
      ],
      exercise: {
        prompt: 'A `Box` animates its alpha with `val alpha by animateFloatAsState(...)` and applies `Modifier.alpha(alpha)`. Explain the cost and rewrite it to avoid recomposition on every frame.',
        solution: `// Modifier.alpha(alpha) reads the State during composition → recomposition each frame.
val alpha by animateFloatAsState(targetValue = if (visible) 1f else 0f, label = "alpha")
Box(Modifier.graphicsLayer { this.alpha = alpha }) // read during draw phase only`,
      },
      summary: [
        'Composables describe UI for state; Compose updates the tree.',
        'Recomposition is scoped to state readers and skips stable unchanged inputs.',
        'Composition, layout, drawing — defer reads to later phases where possible.',
      ],
      quiz: [
        {
          id: 'cdr-q1',
          prompt: 'Which statement about composable functions is correct?',
          options: ['They run exactly once per screen', 'They may run often, in any order, and be discarded', 'They always run on a background thread', 'They must return a View'],
          correctIndex: 1,
          explanation: 'Compose guarantees none of those orderings; composables must be idempotent and side-effect free.',
        },
        {
          id: 'cdr-q2',
          prompt: 'Reading scroll state inside `Modifier.offset { }` avoids which phase?',
          options: ['Drawing', 'Layout', 'Composition', 'None'],
          correctIndex: 2,
          explanation: 'The lambda is invoked during layout, so composition is skipped.',
        },
      ],
    },
    {
      id: 'compose-state-hoisting',
      moduleId: 'compose',
      title: 'State: remember, rememberSaveable, mutableStateOf & Hoisting',
      subtopics: ['State management', 'State hoisting', 'remember', 'rememberSaveable', 'mutableStateOf'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Use mutableStateOf with remember and know what each provides.',
        'Choose between remember, rememberSaveable and ViewModel state.',
        'Apply state hoisting to build stateless, reusable composables.',
      ],
      concept: `\`mutableStateOf(x)\` creates an **observable snapshot State**; reads are tracked and writes schedule recomposition. It does **not** survive recomposition by itself — **\`remember\`** stores it in the composition so the same instance is returned across recompositions. \`remember\` is forgotten when the composable leaves the composition.

**\`rememberSaveable\`** additionally saves the value into the \`SavedStateRegistry\` (Bundle), surviving **configuration changes and process death**. Values must be Bundle-compatible or use a custom \`Saver\` (\`listSaver\`, \`mapSaver\`, or \`@Parcelize\`).

**State hoisting** moves state up to the caller, turning \`MyComponent()\` into \`MyComponent(value, onValueChange)\`. The hoisted composable is **stateless**: easier to reuse, preview and test. Hoist to the **lowest common ancestor** of all readers and writers — and to the ViewModel for screen-level/business state.`,
      whyItMatters: `"Where should this state live?" is the central question of Compose architecture. Wrong answers cause lost input on rotation, state duplicated in two places, or components that can't be reused or tested.`,
      breakdown: `| Survives | remember | rememberSaveable | ViewModel |
|---|---|---|---|
| Recomposition | ✅ | ✅ | ✅ |
| Leaving composition | ❌ | ❌ (unless in back stack) | ✅ while in scope |
| Config change | ❌ | ✅ | ✅ |
| Process death | ❌ | ✅ (Bundle, small data) | ❌ (use SavedStateHandle) |

**Guidelines:** UI element state (scroll, expanded, text being typed in a simple form) → \`rememberSaveable\` / plain state holder class. Screen UI state & business logic → ViewModel.`,
      examples: [
        {
          title: 'Stateful wrapper + stateless component',
          runnable: false,
          code: `@Composable
fun SearchBar(query: String, onQueryChange: (String) -> Unit, modifier: Modifier = Modifier) { // stateless
    OutlinedTextField(
        value = query,
        onValueChange = onQueryChange,
        modifier = modifier.fillMaxWidth(),
        leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
        singleLine = true,
    )
}

@Composable
fun SearchBarStateful(onSearch: (String) -> Unit) { // stateful convenience wrapper
    var query by rememberSaveable { mutableStateOf("") }
    SearchBar(query = query, onQueryChange = { query = it; onSearch(it) })
}`,
        },
        {
          title: 'Custom Saver for rememberSaveable',
          runnable: false,
          code: `data class Filters(val minPrice: Int, val inStockOnly: Boolean)

val FiltersSaver = listSaver<Filters, Any>(
    save = { listOf(it.minPrice, it.inStockOnly) },
    restore = { Filters(it[0] as Int, it[1] as Boolean) },
)

@Composable
fun FilterPanel() {
    var filters by rememberSaveable(stateSaver = FiltersSaver) { mutableStateOf(Filters(0, false)) }
    // ...
}`,
        },
        {
          title: 'Plain state holder class for complex UI element state',
          runnable: false,
          code: `@Stable
class ExpandableListState(initiallyExpanded: Set<String> = emptySet()) {
    var expanded by mutableStateOf(initiallyExpanded)
        private set
    fun toggle(id: String) { expanded = if (id in expanded) expanded - id else expanded + id }

    companion object {
        val Saver = listSaver<ExpandableListState, String>(
            save = { it.expanded.toList() },
            restore = { ExpandableListState(it.toSet()) },
        )
    }
}

@Composable
fun rememberExpandableListState() = rememberSaveable(saver = ExpandableListState.Saver) { ExpandableListState() }`,
        },
      ],
      diagram: {
        title: 'Hoisting to the lowest common ancestor',
        mermaid: `flowchart TB
  VM[ViewModel<br/>screen state] --> S[Screen]
  S --> A[SearchBar<br/>query, onQueryChange]
  S --> B[ResultsList<br/>results]
  S --> C[ClearButton<br/>onClear]
  note[query hoisted to Screen/VM because<br/>SearchBar, ResultsList and ClearButton all use it]`,
      },
      realWorld: {
        description:
          'A checkout form: field values live in the ViewModel (validated, submitted, survive via SavedStateHandle); "is the promo section expanded" lives in rememberSaveable in the UI.',
        code: {
          title: 'SavedStateHandle for ViewModel-owned inputs',
          runnable: false,
          code: `class CheckoutViewModel(private val handle: SavedStateHandle) : ViewModel() {
    val address: StateFlow<String> = handle.getStateFlow("address", "")
    fun onAddressChange(v: String) { handle["address"] = v }
}`,
        },
      },
      mistakes: [
        '`val state = mutableStateOf(0)` without remember — a new state each recomposition (lint warns).',
        'Storing large objects or bitmaps in rememberSaveable (TransactionTooLargeException).',
        'Duplicating state: copying ViewModel state into local `remember` and letting them diverge.',
        'Using mutable collections (`mutableListOf`) inside State — mutations are not observed; use `mutableStateListOf` or immutable copies.',
      ],
      bestPractices: [
        'Expose `value` + `onValueChange` pairs; accept a `modifier` parameter as the first optional parameter.',
        'Hoist state to the lowest common ancestor; use ViewModels for business logic and screen state.',
        'Use `mutableIntStateOf`/`mutableFloatStateOf` for primitives to avoid boxing.',
      ],
      seniorNotes: [
        'Snapshot state is transactional: writes inside `Snapshot.withMutableSnapshot` are applied atomically; Compose\'s global snapshot is applied before each frame.',
        'Text field state should be updated synchronously; the newer `TextFieldState` API (BasicTextField with state) avoids async round-trip issues entirely.',
        'rememberSaveable keyed values inside LazyColumn items survive scrolling off-screen via SaveableStateHolder.',
      ],
      interviewQA: [
        { q: 'remember vs rememberSaveable?', a: 'remember survives recomposition only; rememberSaveable also persists through the saved-state Bundle across configuration changes and process death.' },
        { q: 'What is state hoisting?', a: 'Moving state to a caller, making a composable stateless by taking value and event callbacks as parameters.' },
      ],
      exercise: {
        prompt: 'Make a `QuantityStepper` stateless (value, onValueChange, range) and a preview showing three states. What survives rotation if the parent uses `remember` vs `rememberSaveable`?',
        solution: `@Composable
fun QuantityStepper(value: Int, onValueChange: (Int) -> Unit, range: IntRange = 1..10, modifier: Modifier = Modifier) {
    Row(modifier, verticalAlignment = Alignment.CenterVertically) {
        IconButton(onClick = { onValueChange(value - 1) }, enabled = value > range.first) { Icon(Icons.Default.Remove, "Decrease") }
        Text("$value", Modifier.semantics { contentDescription = "Quantity $value" })
        IconButton(onClick = { onValueChange(value + 1) }, enabled = value < range.last) { Icon(Icons.Default.Add, "Increase") }
    }
}
// remember → resets on rotation; rememberSaveable → keeps the value.`,
      },
      summary: [
        'mutableStateOf = observable; remember = keep across recomposition; rememberSaveable = keep across config change/process death.',
        'Hoist state to the lowest common ancestor; stateless components are reusable and testable.',
        'Screen/business state belongs in the ViewModel.',
      ],
      quiz: [
        {
          id: 'csh-q1',
          prompt: 'Which survives process death?',
          options: ['remember', 'rememberSaveable', 'ViewModel field', 'A global var'],
          correctIndex: 1,
          explanation: 'rememberSaveable writes to the saved instance state Bundle.',
        },
        {
          id: 'csh-q2',
          prompt: 'You add to a `mutableListOf()` held in `mutableStateOf`. Why doesn\'t the UI update?',
          options: ['Lists are not allowed in State', 'The State reference didn\'t change; in-place mutation is not observed', 'Recomposition is async', 'Need LaunchedEffect'],
          correctIndex: 1,
          explanation: 'Use mutableStateListOf or assign a new list.',
        },
      ],
    },
    {
      id: 'compose-derived-state',
      moduleId: 'compose',
      title: 'derivedStateOf & Snapshot Reads',
      subtopics: ['derivedStateOf'],
      minutes: 25,
      depth: 'full',
      objectives: [
        'Use derivedStateOf to reduce recompositions when an input changes more often than the output.',
        'Distinguish derivedStateOf from remember(key).',
        'Use snapshotFlow to bridge state into Flow.',
      ],
      concept: `\`derivedStateOf { }\` creates a State whose value is computed from other State objects and which **only notifies readers when the computed result changes**. It's for when *input state changes more often than the derived output* — e.g. \`listState.firstVisibleItemIndex\` changes on every scroll, but "show the scroll-to-top button" changes rarely.

It must be wrapped in \`remember\` (otherwise recreated each recomposition). If the derivation depends on **non-State parameters**, include them as remember keys.

**Not** a general memoization tool: if output changes as often as input (e.g. \`"\$firstName \$lastName"\`), plain computation is cheaper.`,
      whyItMatters: `Scroll- and animation-driven UI is where unnecessary recompositions hurt the most. derivedStateOf is a precise tool for it — and a common interview probe ("when is derivedStateOf useless?").`,
      breakdown: `\`\`\`text
firstVisibleItemIndex: 0 1 2 3 4 5 6 ...  (changes constantly)
showButton (> 0):      F T T T T T T ...  (changes once)
\`\`\`

**snapshotFlow { state.value }** converts snapshot reads into a cold Flow that emits when the read state changes (with distinctUntilChanged semantics) — ideal for analytics on scroll or debouncing.`,
      examples: [
        {
          title: 'Scroll-to-top button',
          runnable: false,
          code: `@Composable
fun MessageList(messages: List<Message>) {
    val listState = rememberLazyListState()
    val showScrollToTop by remember {
        derivedStateOf { listState.firstVisibleItemIndex > 0 }
    }
    val scope = rememberCoroutineScope()
    Box {
        LazyColumn(state = listState) { items(messages, key = { it.id }) { MessageRow(it) } }
        AnimatedVisibility(visible = showScrollToTop, modifier = Modifier.align(Alignment.BottomEnd)) {
            FloatingActionButton(onClick = { scope.launch { listState.animateScrollToItem(0) } }) {
                Icon(Icons.Default.ArrowUpward, contentDescription = "Scroll to top")
            }
        }
    }
}`,
        },
        {
          title: 'derivedStateOf with a non-state input → key it',
          runnable: false,
          code: `@Composable
fun FilteredList(items: List<Item>, threshold: Int) {
    var query by remember { mutableStateOf("") }
    // items/threshold are plain parameters → keys, so the derived state is recreated when they change
    val visible by remember(items, threshold) {
        derivedStateOf { items.filter { it.score >= threshold && it.name.contains(query, true) } }
    }
}`,
        },
        {
          title: 'snapshotFlow for scroll analytics',
          runnable: false,
          code: `LaunchedEffect(listState) {
    snapshotFlow { listState.firstVisibleItemIndex }
        .map { it > 20 }
        .distinctUntilChanged()
        .filter { it }
        .collect { analytics.log("scrolled_deep") }
}`,
        },
      ],
      mistakes: [
        'Using derivedStateOf when output changes as often as input — adds overhead with no benefit.',
        'Forgetting remember around derivedStateOf.',
        'Capturing non-State parameters without keys — the derived value never updates for new parameters.',
      ],
      bestPractices: [
        'Use derivedStateOf for thresholds/booleans derived from fast-changing state.',
        'Use remember(key) for expensive computations from plain parameters.',
        'Use snapshotFlow to feed state into Flow pipelines inside LaunchedEffect.',
      ],
      seniorNotes: [
        'derivedStateOf itself tracks reads inside its block; it recalculates when any read State changes but only invalidates readers if the result is not equal (policy configurable).',
        'Combining derivedStateOf with lambda modifiers is the standard approach for scroll-linked UI with zero extra recompositions.',
      ],
      interviewQA: [
        { q: 'When is derivedStateOf not helpful?', a: 'When the derived value changes every time the input does; it then just adds overhead. Use it when output changes less frequently than input.' },
      ],
      summary: [
        'derivedStateOf limits invalidation to changes of the computed result.',
        'Wrap in remember; key on non-State inputs.',
        'snapshotFlow bridges Compose state to Flow.',
      ],
      quiz: [
        {
          id: 'cds-q1',
          prompt: 'Which is a good use of derivedStateOf?',
          options: ['fullName = first + last', 'isButtonVisible = scrollIndex > 0', 'Formatting a date parameter', 'Loading data from network'],
          correctIndex: 1,
          explanation: 'Boolean threshold derived from fast-changing scroll state.',
        },
      ],
    },
    {
      id: 'compose-side-effects',
      moduleId: 'compose',
      title: 'Side Effects: LaunchedEffect, DisposableEffect, SideEffect & rememberCoroutineScope',
      subtopics: ['LaunchedEffect', 'DisposableEffect', 'SideEffect', 'rememberCoroutineScope'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Choose the right effect API for each scenario.',
        'Use keys correctly to control restarts.',
        'Use rememberUpdatedState to avoid stale captures.',
      ],
      concept: `A **side effect** is a change to the world outside a composable's scope. Effect APIs run them at controlled times tied to the composable lifecycle:

- **LaunchedEffect(keys) { }** — launches a coroutine when entering the composition; **cancels and restarts** it when any key changes; cancels when leaving. For suspend work driven by composition (show snackbar, start animation, collect a flow).
- **DisposableEffect(keys) { onDispose { } }** — for non-suspend effects that need **cleanup**: registering listeners, lifecycle observers, broadcast receivers.
- **SideEffect { }** — runs after **every successful recomposition**; publish Compose state to non-Compose objects (e.g. update an analytics user property).
- **rememberCoroutineScope()** — a scope bound to the composition, for launching coroutines from **event callbacks** (onClick). Not for work at composition time.
- **rememberUpdatedState(value)** — keep a reference to the latest value inside a long-lived effect without restarting it.
- **produceState** — converts non-Compose sources into State.`,
      whyItMatters: `Choosing the wrong effect or key is a top source of Compose bugs: effects restarting on every recomposition, listeners never unregistered (leaks), callbacks invoking stale lambdas, or coroutines launched directly in the body.`,
      breakdown: `| Need | API |
|---|---|
| Suspend work when entering / key changes | LaunchedEffect(key) |
| Launch from onClick | rememberCoroutineScope |
| Register + unregister | DisposableEffect |
| Push state outward every recomposition | SideEffect |
| Latest callback inside long effect | rememberUpdatedState |

**Keys:** \`LaunchedEffect(Unit)\`/\`(true)\` runs once per entering the composition. Use the IDs your effect depends on as keys.`,
      examples: [
        {
          title: 'LaunchedEffect + rememberUpdatedState (splash timeout)',
          runnable: false,
          code: `@Composable
fun SplashScreen(onTimeout: () -> Unit) {
    // If the caller passes a new lambda, we want the latest one — without restarting the delay.
    val currentOnTimeout by rememberUpdatedState(onTimeout)
    LaunchedEffect(Unit) {
        delay(1_500)
        currentOnTimeout()
    }
}`,
        },
        {
          title: 'DisposableEffect for lifecycle observation',
          runnable: false,
          code: `@Composable
fun AnalyticsLifecycle(screen: String, analytics: Analytics) {
    val owner = LocalLifecycleOwner.current
    DisposableEffect(owner, screen) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_START) analytics.screenShown(screen)
        }
        owner.lifecycle.addObserver(observer)
        onDispose { owner.lifecycle.removeObserver(observer) }
    }
}`,
        },
        {
          title: 'rememberCoroutineScope from an event',
          runnable: false,
          code: `@Composable
fun ArticleScreen(snackbarHostState: SnackbarHostState, onSave: suspend () -> Unit) {
    val scope = rememberCoroutineScope()
    Button(onClick = {
        scope.launch {
            onSave()
            snackbarHostState.showSnackbar("Saved")
        }
    }) { Text("Save") }
}`,
        },
        {
          title: 'One-off events collected with lifecycle',
          runnable: false,
          code: `@Composable
fun CheckoutRoute(vm: CheckoutViewModel, onNavigate: (String) -> Unit) {
    val lifecycle = LocalLifecycleOwner.current.lifecycle
    LaunchedEffect(vm, lifecycle) {
        lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
            vm.effects.collect { effect ->
                when (effect) { is CheckoutEffect.NavigateToReceipt -> onNavigate(effect.orderId) }
            }
        }
    }
}`,
        },
      ],
      diagram: {
        title: 'LaunchedEffect lifecycle',
        mermaid: `sequenceDiagram
  participant C as Composition
  participant E as LaunchedEffect(id)
  C->>E: enter → launch coroutine
  C->>C: recompose (same id)
  Note over E: keeps running
  C->>E: id changes → cancel + relaunch
  C->>E: leave composition → cancel`,
      },
      mistakes: [
        'Launching coroutines directly in the composable body (`scope.launch` during composition).',
        'Using `LaunchedEffect(Unit)` when the effect depends on a parameter → stale behaviour when it changes.',
        'Using a changing lambda as a key, restarting the effect on every recomposition.',
        'Registering listeners in LaunchedEffect without cleanup instead of DisposableEffect.',
      ],
      bestPractices: [
        'Key effects on exactly the values they depend on.',
        'Prefer ViewModel-driven work; use effects for UI-bound concerns (animations, snackbars, focus).',
        'Use rememberUpdatedState for callbacks inside long-running effects.',
      ],
      seniorNotes: [
        'LaunchedEffect runs on the composition\'s coroutine context (AndroidUiDispatcher with a MonotonicFrameClock), which is why `withFrameNanos` and animations work inside it.',
        'DisposableEffect\'s onDispose runs on key change before the new effect starts — order matters when swapping listeners.',
      ],
      interviewQA: [
        { q: 'LaunchedEffect vs rememberCoroutineScope?', a: 'LaunchedEffect starts work as a result of entering composition/key change; rememberCoroutineScope gives a scope to launch work from callbacks such as onClick.' },
        { q: 'What does rememberUpdatedState solve?', a: 'It lets a long-running effect access the latest value of a parameter without restarting the effect.' },
      ],
      exercise: {
        prompt: 'Implement `ObserveConnectivity(onChange: (Boolean) -> Unit)` that registers a ConnectivityManager.NetworkCallback and unregisters it when leaving composition, always calling the latest onChange.',
        solution: `@Composable
fun ObserveConnectivity(onChange: (Boolean) -> Unit) {
    val context = LocalContext.current
    val latest by rememberUpdatedState(onChange)
    DisposableEffect(context) {
        val cm = context.getSystemService(ConnectivityManager::class.java)
        val cb = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) = latest(true)
            override fun onLost(network: Network) = latest(false)
        }
        cm.registerDefaultNetworkCallback(cb)
        onDispose { cm.unregisterNetworkCallback(cb) }
    }
}`,
      },
      summary: [
        'LaunchedEffect for suspend work tied to composition and keys.',
        'DisposableEffect for register/unregister; SideEffect to publish state outward.',
        'rememberCoroutineScope for events; rememberUpdatedState for latest values.',
      ],
      quiz: [
        {
          id: 'cse-q1',
          prompt: 'Which API should you use to register a BroadcastReceiver from a composable?',
          options: ['SideEffect', 'LaunchedEffect', 'DisposableEffect', 'remember'],
          correctIndex: 2,
          explanation: 'Registration requires cleanup in onDispose.',
        },
        {
          id: 'cse-q2',
          prompt: 'What happens when a LaunchedEffect key changes?',
          options: ['Nothing', 'The running coroutine is cancelled and a new one is launched', 'Both run in parallel', 'The composable is removed'],
          correctIndex: 1,
          explanation: 'Keys define restart semantics.',
        },
      ],
    },
    {
      id: 'compose-lists-custom-material',
      moduleId: 'compose',
      title: 'LazyColumn, Custom Composables & Material 3',
      subtopics: ['LazyColumn', 'Custom composables', 'Material 3'],
      minutes: 40,
      depth: 'full',
      objectives: [
        'Build lazy lists with stable keys, content types and correct item scopes.',
        'Design reusable custom composables with slot APIs and modifiers.',
        'Use Material 3 theming: color schemes, typography, dynamic color.',
      ],
      concept: `**Lazy lists** (\`LazyColumn\`, \`LazyRow\`, \`LazyVerticalGrid\`, \`LazyVerticalStaggeredGrid\`) compose and lay out only visible items.
- **\`key\`** gives items stable identity across data changes — preserves item state (remember, scroll position) and enables \`animateItem()\`.
- **\`contentType\`** lets Compose reuse compositions between items of the same type.
- Avoid nesting a vertically scrollable lazy list inside another vertical scroll with unbounded height.

**Custom composables** follow API conventions: first optional parameter \`modifier: Modifier = Modifier\` applied to the root; **slot APIs** (\`content: @Composable () -> Unit\`, \`icon: @Composable (() -> Unit)?\`) for flexibility; state hoisted.

**Material 3**: \`MaterialTheme(colorScheme, typography, shapes)\`; \`dynamicLightColorScheme(context)\` on Android 12+; components like \`Scaffold\`, \`TopAppBar\`, \`NavigationBar\`, \`Card\`, \`ListItem\`.`,
      whyItMatters: `Lists are the most common performance hot spot in apps; custom components define the quality of a design system. Senior engineers are expected to build components that other teams can use without reading the source.`,
      breakdown: `**Custom layout** with \`Layout\` when Row/Column/Box aren't enough:

\`\`\`kotlin
Layout(content, modifier) { measurables, constraints ->
    val placeables = measurables.map { it.measure(constraints) }
    layout(width, height) { placeables.forEach { it.placeRelative(x, y) } }
}
\`\`\`

Measure each child **once** per layout pass (Compose enforces single-pass measurement; use intrinsics or SubcomposeLayout for special cases).`,
      examples: [
        {
          title: 'LazyColumn with keys, content types and headers',
          runnable: false,
          code: `@Composable
fun InboxList(sections: Map<String, List<Mail>>, onOpen: (Mail) -> Unit, modifier: Modifier = Modifier) {
    LazyColumn(modifier, contentPadding = PaddingValues(vertical = 8.dp)) {
        sections.forEach { (title, mails) ->
            stickyHeader(key = "header-$title", contentType = "header") {
                Text(title, Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface).padding(16.dp))
            }
            items(mails, key = { it.id }, contentType = { "mail" }) { mail ->
                MailRow(mail, onClick = { onOpen(mail) }, modifier = Modifier.animateItem())
            }
        }
    }
}`,
        },
        {
          title: 'Slot-based reusable component',
          runnable: false,
          code: `@Composable
fun InfoCard(
    title: String,
    modifier: Modifier = Modifier,
    leading: (@Composable () -> Unit)? = null,
    actions: @Composable RowScope.() -> Unit = {},
    content: @Composable ColumnScope.() -> Unit,
) {
    Card(modifier) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                leading?.let { it(); Spacer(Modifier.width(12.dp)) }
                Text(title, style = MaterialTheme.typography.titleMedium, modifier = Modifier.weight(1f))
                actions()
            }
            Spacer(Modifier.height(8.dp))
            content()
        }
    }
}`,
        },
        {
          title: 'Material 3 theme with dynamic color',
          runnable: false,
          code: `@Composable
fun AppTheme(darkTheme: Boolean = isSystemInDarkTheme(), dynamic: Boolean = true, content: @Composable () -> Unit) {
    val context = LocalContext.current
    val colors = when {
        dynamic && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S ->
            if (darkTheme) dynamicDarkColorScheme(context) else dynamicLightColorScheme(context)
        darkTheme -> darkColorScheme(primary = Color(0xFF7C83FF))
        else -> lightColorScheme(primary = Color(0xFF4B53D8))
    }
    MaterialTheme(colorScheme = colors, typography = AppTypography, content = content)
}`,
        },
      ],
      realWorld: {
        description:
          'A design-system module (`:core:designsystem`) exposes `AppTheme`, tokens and components like `AppButton`, `AppTopBar`, wrapping Material 3 so product teams get consistent UI and accessibility defaults.',
      },
      mistakes: [
        'No keys in lists whose items can be inserted/removed — item state jumps to the wrong row.',
        'Using index as key (same problem as no key when items shift).',
        'Passing `modifier` to an inner child instead of the root, or applying it twice.',
        'Hardcoding colors instead of using MaterialTheme.colorScheme tokens (breaks dark mode/dynamic color).',
      ],
      bestPractices: [
        'Use stable unique IDs as keys and set contentType for heterogeneous lists.',
        'Expose `modifier` and slot parameters; keep components stateless.',
        'Provide previews for light/dark and font scaling.',
      ],
      seniorNotes: [
        'Keys must be Bundle-saveable types (String, Int, Long, Parcelable) to support saving scroll state.',
        'LazyColumn prefetches the next items during idle frames; heavy item composition still causes jank — keep item composables cheap.',
        'For design systems, CompositionLocals provide ambient tokens, but overusing them hides dependencies.',
      ],
      interviewQA: [
        { q: 'Why provide keys in LazyColumn?', a: 'To give items stable identity across data changes so remembered state and animations follow the correct item, and to enable efficient diffing.' },
      ],
      summary: [
        'Lazy lists: keys for identity, contentType for reuse.',
        'Custom components: modifier first, slots, stateless.',
        'Material 3 tokens + dynamic color for consistent theming.',
      ],
      quiz: [
        {
          id: 'clc-q1',
          prompt: 'Why is using the item index as a key problematic?',
          options: ['Indices are not Ints', 'When items are inserted/removed, indices shift and state attaches to the wrong item', 'It disables scrolling', 'It is required'],
          correctIndex: 1,
          explanation: 'Keys should be stable identities from your data.',
        },
      ],
    },
    {
      id: 'compose-navigation',
      moduleId: 'compose',
      title: 'Navigation Compose',
      subtopics: ['Navigation Compose'],
      minutes: 30,
      depth: 'full',
      objectives: [
        'Set up NavHost with type-safe routes.',
        'Pass arguments and scope ViewModels to destinations.',
        'Handle back stack operations and nested graphs.',
      ],
      concept: `Navigation Compose uses a **NavController** (back stack owner) and a **NavHost** (graph of destinations). Since Navigation 2.8, routes can be **type-safe** using \`@Serializable\` classes/objects instead of strings.

Each back-stack entry is a \`ViewModelStoreOwner\` and \`SavedStateRegistryOwner\`, so \`hiltViewModel()\`/\`viewModel()\` inside a destination are scoped to that entry, and arguments are available via \`SavedStateHandle\` (\`handle.toRoute<ProductRoute>()\`).

**Nested graphs** group destinations (e.g. an auth flow) and allow sharing a ViewModel across them by scoping to the parent graph's back stack entry.`,
      whyItMatters: `Navigation affects architecture: how features stay decoupled, how arguments survive process death, and how deep links work. Passing complex objects as arguments is a classic anti-pattern interviewers check for.`,
      breakdown: `**Back stack operations**
- \`navigate(Route) { popUpTo<Home> { inclusive = false }; launchSingleTop = true; restoreState = true }\`
- \`popBackStack()\`, \`navigateUp()\`

**Arguments:** pass IDs, not objects. The destination loads the object from the repository (SSOT) — avoids stale data and Bundle size limits.

**Feature decoupling:** each feature exposes \`fun NavGraphBuilder.productScreen(onAddToCart: ...)\` and \`fun NavController.navigateToProduct(id)\`; :app composes them.`,
      examples: [
        {
          title: 'Type-safe navigation graph',
          runnable: false,
          code: `@Serializable object HomeRoute
@Serializable data class ProductRoute(val productId: String)
@Serializable object CartRoute

@Composable
fun AppNavHost(navController: NavHostController = rememberNavController()) {
    NavHost(navController, startDestination = HomeRoute) {
        composable<HomeRoute> {
            HomeScreen(onProductClick = { id -> navController.navigate(ProductRoute(id)) })
        }
        composable<ProductRoute> {
            ProductRoute(onAddedToCart = {
                navController.navigate(CartRoute) { launchSingleTop = true }
            })
        }
        composable<CartRoute> { CartScreen(onBack = navController::navigateUp) }
    }
}

@HiltViewModel
class ProductViewModel @Inject constructor(handle: SavedStateHandle, repo: ProductRepository) : ViewModel() {
    private val args = handle.toRoute<ProductRoute>()
    val product = repo.observe(args.productId).stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), null)
}`,
        },
        {
          title: 'Feature navigation extensions (decoupling)',
          runnable: false,
          code: `// :feature:product
fun NavController.navigateToProduct(id: String, navOptions: NavOptions? = null) =
    navigate(ProductRoute(id), navOptions)

fun NavGraphBuilder.productScreen(onAddedToCart: () -> Unit) {
    composable<ProductRoute> { ProductRoute(onAddedToCart = onAddedToCart) }
}

// :app
NavHost(navController, startDestination = HomeRoute) {
    homeScreen(onProductClick = navController::navigateToProduct)
    productScreen(onAddedToCart = navController::navigateToCart)
    cartScreen()
}`,
        },
      ],
      diagram: {
        title: 'Back stack with ViewModel scoping',
        mermaid: `flowchart LR
  H[HomeRoute<br/>HomeViewModel] --> P["ProductRoute(id)<br/>ProductViewModel"]
  P --> C[CartRoute<br/>CartViewModel]
  subgraph auth[auth nested graph]
    L[Login] --> O[OTP]
    SVM[(AuthViewModel scoped to graph)]
  end`,
      },
      mistakes: [
        'Passing whole objects (or Parcelables) as navigation arguments instead of IDs.',
        'Passing NavController deep into composables — couples UI to navigation and hurts previews/tests; pass lambdas.',
        'Navigating during composition (in the body) instead of from events/effects.',
        'Not using launchSingleTop on bottom navigation → duplicate destinations.',
      ],
      bestPractices: [
        'Expose navigation as callbacks from screens; only the NavHost knows the NavController.',
        'Use type-safe routes and IDs as arguments.',
        'Use saveState/restoreState for bottom navigation tabs.',
      ],
      seniorNotes: [
        'Navigation 3 (newer library) models the back stack as plain state you own — the direction the ecosystem is moving; be ready to discuss it.',
        'Deep links must be validated; never trust arguments from external intents (authorization still required).',
      ],
      interviewQA: [
        { q: 'Why pass IDs instead of objects as nav arguments?', a: 'Arguments are saved in the Bundle (size limits, process death) and objects can go stale; the destination should load from the single source of truth.' },
      ],
      summary: [
        'NavController owns the back stack; NavHost declares the graph.',
        'Type-safe @Serializable routes; pass IDs.',
        'Destinations scope ViewModels; features expose nav extensions.',
      ],
      quiz: [
        {
          id: 'cnv-q1',
          prompt: 'How should a destination composable trigger navigation?',
          options: ['Receive NavController and call navigate', 'Invoke a lambda parameter provided by the NavHost', 'Start an Intent', 'Modify a global variable'],
          correctIndex: 1,
          explanation: 'Callbacks keep screens decoupled, previewable and testable.',
        },
      ],
    },
    {
      id: 'compose-stability-performance-testing',
      moduleId: 'compose',
      title: 'Stability, Performance Optimization & Compose UI Testing',
      subtopics: ['Stability', 'Performance optimization', 'Compose UI testing'],
      minutes: 45,
      depth: 'full',
      objectives: [
        'Explain stable vs unstable types and how they affect skipping.',
        'Use compiler reports, Layout Inspector and baseline profiles.',
        'Write Compose UI tests using semantics matchers and actions.',
      ],
      concept: `A type is **stable** if Compose can trust that (1) \`equals\` results are consistent for the same instances, (2) changes to public properties are notified to the composition (they are snapshot State), and (3) all public properties are stable. Primitives, String, function types, \`@Immutable\`/\`@Stable\` annotated classes and data classes with only \`val\` stable properties are stable.

**Unstable** types include classes with \`var\` properties, \`List\`/\`Map\` interfaces (could be mutable implementations) and classes from modules not compiled with the Compose compiler. Historically, a composable with an unstable parameter could **never be skipped**.

**Strong skipping mode** (default since Kotlin 2.0.20 / Compose compiler 2.0.20) changes this: unstable parameters are compared by **instance equality (===)**, and lambdas are automatically remembered. Stability still matters: creating new list instances each recomposition defeats skipping.

**Testing:** \`createComposeRule()\` (or \`createAndroidComposeRule<Activity>()\`), find nodes via **semantics** (\`onNodeWithText\`, \`onNodeWithTag\`, \`onNodeWithContentDescription\`), perform actions (\`performClick\`, \`performTextInput\`, \`performScrollToNode\`) and assert (\`assertIsDisplayed\`, \`assertIsEnabled\`). The test clock auto-advances; use \`mainClock.autoAdvance = false\` for animation control.`,
      whyItMatters: `Performance questions in senior Compose interviews almost always involve stability and recomposition counts. And UI tests that rely on semantics double as accessibility checks.`,
      breakdown: `**Performance checklist**
1. Release build + R8 + **Baseline Profiles** (debug builds are much slower: JIT, debug checks).
2. Read state late (lambda modifiers); use derivedStateOf for thresholds.
3. Keys + contentType in lazy lists; avoid heavy work in item composables.
4. Stable parameters: immutable collections (\`kotlinx.collections.immutable\`), \`@Immutable\` on UI models, or a stability config file.
5. \`remember\` expensive calculations; avoid allocations in draw lambdas.

**Diagnose:** Layout Inspector recomposition counts, Compose compiler metrics/reports (\`composeCompiler { reportsDestination = ... }\`), system traces with Compose tracing, Macrobenchmark for jank.`,
      examples: [
        {
          title: 'Making UI models stable',
          runnable: false,
          code: `// Unstable: List interface + var
data class CartUi(var total: Int, val items: List<ItemUi>)

// Stable: immutable collection + vals
@Immutable
data class CartUiStable(val total: Int, val items: ImmutableList<ItemUi>)

// Or, without changing types, a stability configuration file (compose_compiler_config.conf):
// java.time.LocalDate
// com.myapp.core.model.*`,
        },
        {
          title: 'Compose UI test',
          runnable: false,
          code: `class SearchScreenTest {
    @get:Rule val compose = createComposeRule()

    @Test
    fun typingQuery_showsMatchingResults() {
        compose.setContent {
            var query by remember { mutableStateOf("") }
            val all = listOf("Kotlin", "Compose", "Coroutines")
            SearchScreen(
                query = query,
                onQueryChange = { query = it },
                results = all.filter { it.contains(query, ignoreCase = true) },
            )
        }
        compose.onNodeWithTag("search_field").performTextInput("co")
        compose.onNodeWithText("Compose").assertIsDisplayed()
        compose.onNodeWithText("Coroutines").assertIsDisplayed()
        compose.onNodeWithText("Kotlin").assertDoesNotExist()
    }
}`,
        },
        {
          title: 'Compiler reports configuration',
          runnable: false,
          code: `// module build.gradle.kts (Kotlin 2.x Compose compiler Gradle plugin)
composeCompiler {
    reportsDestination = layout.buildDirectory.dir("compose_compiler")
    metricsDestination = layout.buildDirectory.dir("compose_compiler")
    stabilityConfigurationFiles.add(rootProject.layout.projectDirectory.file("compose_stability.conf"))
}`,
        },
      ],
      diagram: {
        title: 'Skipping decision (simplified)',
        mermaid: `flowchart TD
  P[Parent recomposes] --> Q{All params equal?<br/>stable: equals<br/>unstable: === with strong skipping}
  Q -- yes --> SK[Skip child]
  Q -- no --> RC[Recompose child]`,
      },
      realWorld: {
        description:
          'A feed scrolled at 40 fps in release. Fixes: mapped domain lists to ImmutableList once in the ViewModel (not in composition), added keys/contentType, moved a parallax offset into graphicsLayer, generated a Baseline Profile for the feed journey — P90 frame time dropped below 16 ms.',
      },
      mistakes: [
        'Measuring performance in debug builds.',
        'Annotating classes @Immutable when they are actually mutated — leads to stale UI (a lie to the compiler).',
        'Mapping/sorting lists inside composables on every recomposition.',
        'Tests that find nodes by text in apps with localization, instead of testTag or semantics.',
      ],
      bestPractices: [
        'Prepare UI models in the ViewModel; keep composition cheap.',
        'Use testTag for structural lookups and content descriptions for accessibility assertions.',
        'Keep Baseline Profiles and Macrobenchmarks in CI for critical journeys.',
      ],
      seniorNotes: [
        'Stability is inferred per module; classes from non-Compose modules (e.g. :core:model pure Kotlin) are treated as unstable unless configured — a frequent source of surprises.',
        'With strong skipping, the main risk shifts from "unstable type" to "new instance every recomposition" (e.g. `items.filter {}` inline in a parent).',
        'Semantics trees are shared by accessibility services and tests: good tests imply good accessibility and vice versa.',
      ],
      interviewQA: [
        { q: 'What makes a type stable in Compose?', a: 'Consistent equals, all public properties stable, and any mutable public state is snapshot-observable. Primitives, String, lambdas, and immutable data classes qualify; List interfaces and var properties do not (by default).' },
        { q: 'What does strong skipping mode change?', a: 'Composables with unstable params become skippable using instance equality; lambdas are automatically remembered.' },
      ],
      exercise: {
        prompt: 'A `ProductList(products: List<Product>)` recomposes every item when an unrelated `isRefreshing` flag changes in the parent. Propose three fixes.',
        solution: `1) Ensure the same list instance is passed when data hasn't changed (prepare it in the ViewModel, not via .filter{} in composition).
2) Use ImmutableList (kotlinx.collections.immutable) or @Immutable UI models / stability config so equals-based skipping applies.
3) Add key/contentType to items and read isRefreshing only in the composable that shows the indicator (not at the parent's top level).`,
      },
      summary: [
        'Stable types enable equals-based skipping; strong skipping uses === for unstable ones.',
        'Measure in release with Layout Inspector, compiler reports, Macrobenchmark; ship Baseline Profiles.',
        'Test via semantics: find, act, assert.',
      ],
      quiz: [
        {
          id: 'csp-q1',
          prompt: 'By default, is `List<String>` considered stable by the Compose compiler?',
          options: ['Yes', 'No — it is an interface whose implementation may be mutable', 'Only in release builds', 'Only with Material 3'],
          correctIndex: 1,
          explanation: 'Interfaces like List may hide mutable implementations; use ImmutableList or a stability config.',
        },
        {
          id: 'csp-q2',
          prompt: 'Which build should you use for measuring Compose performance?',
          options: ['Debug', 'Release with R8 and baseline profiles', 'Any', 'Instrumented debug'],
          correctIndex: 1,
          explanation: 'Debug builds include debug checks and run interpreted/JIT code, distorting results.',
        },
      ],
    },
  ],
}

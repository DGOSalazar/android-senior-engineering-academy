import type { DesignScenario } from './types'

export const designScenarios: DesignScenario[] = [
  {
    id: 'ecommerce', title: 'High-Volume E-commerce App', difficulty: 'Advanced',
    summary: 'A shopping app with catalog browsing, search, cart, checkout and order tracking for millions of users and flash-sale traffic spikes.',
    requirements: 'Users browse a large catalog, search with filters, manage a cart across devices, check out with multiple payment methods and track orders. Marketing runs flash sales with 20× traffic spikes.',
    functional: ['Browse categories and product details with images', 'Search with filters, sorting and pagination', 'Cart synced across devices', 'Checkout with cards, wallets and promo codes', 'Order history and real-time tracking', 'Push notifications for order updates and promotions'],
    nonFunctional: ['Cold start < 1.5 s on mid-range devices', 'Smooth 60 fps scrolling on product grids', 'Checkout crash-free rate ≥ 99.9%', 'Graceful degradation under backend load', 'Accessibility (TalkBack, font scaling)'],
    constraints: ['Prices and stock must be validated server-side at checkout', 'PCI-DSS: no raw card data on device (use payment SDK tokenization)', 'Multiple teams contribute features in parallel'],
    mermaid: `flowchart TB
  subgraph App
    UI[Feature modules:<br/>home, search, product, cart, checkout, orders] --> VM[ViewModels]
    VM --> UC[Use cases: PlaceOrder, ApplyPromo]
    UC --> REPO[Repositories]
    REPO --> DB[(Room cache)]
    REPO --> NET[Retrofit + OkHttp<br/>HTTP cache]
    IMG[Coil image loader<br/>memory + disk cache]
    PAY[Payment SDK<br/>tokenization]
    FF[Remote config / feature flags]
  end
  NET --> GW[API Gateway / BFF]
  GW --> CAT[Catalog svc] & CARTS[Cart svc] & ORD[Order svc] & PAYS[Payment svc]
  PUSH[FCM] --> App`,
    components: [
      { name: 'Feature modules', responsibility: 'Independent :feature:* modules per team (home, search, product, cart, checkout, orders) communicating via navigation routes.' },
      { name: 'BFF (Backend for Frontend)', responsibility: 'Aggregates catalog/pricing/inventory into screen-shaped responses, reducing round trips.' },
      { name: 'Catalog repository', responsibility: 'Paging 3 with RemoteMediator into Room for offline browsing and instant back-navigation.' },
      { name: 'Cart repository', responsibility: 'Local-first cart with optimistic updates; syncs to server cart; server validates prices/stock.' },
      { name: 'Checkout use case', responsibility: 'Orchestrates address, shipping, promo and payment tokenization; idempotent order placement.' },
      { name: 'Image pipeline', responsibility: 'Coil with size-aware requests, CDN-resized images, memory/disk caches, placeholders.' },
      { name: 'Feature flags', responsibility: 'Kill switches for risky features, gradual rollouts, flash-sale configuration.' },
    ],
    dataFlow: ['User opens category → ViewModel collects PagingData from Room (cached) while RemoteMediator fetches next pages.', 'Add to cart → write locally (optimistic) → sync request → reconcile with server response.', 'Checkout → re-validate cart server-side → payment SDK returns token → place order with idempotency key → poll/push order status.', 'Order updates arrive via FCM → repository refresh → UI updates from DB.'],
    failures: [
      { scenario: 'Backend overloaded during flash sale', mitigation: 'Client backoff with jitter, cached catalog, queue-based "you\'re in line" UX, feature-flag to disable non-essential calls.' },
      { scenario: 'Payment succeeds but app crashes before confirmation', mitigation: 'Idempotency key persisted before request; on restart query order status by key.' },
      { scenario: 'Price changed after adding to cart', mitigation: 'Server validation at checkout returns updated prices; UI asks user to confirm.' },
      { scenario: 'Image CDN slow', mitigation: 'Low-res placeholders, timeouts, don\'t block layout on images.' },
    ],
    scalability: ['BFF reduces chattiness; HTTP caching with ETags for catalog', 'Paging and prefetch distance tuned for grids', 'Modularization for 6+ teams; convention plugins', 'Baseline Profiles for startup and product grid scrolling'],
    security: ['Tokenized payments; never store card data', 'Certificate pinning with backup pins (if policy requires)', 'Short-lived access tokens + refresh via Authenticator', 'Obfuscation (R8), Play Integrity API for fraud-sensitive flows', 'No PII in logs/analytics'],
    testing: ['Unit tests for checkout use case and cart reconciliation', 'MockWebServer integration tests for repositories', 'Screenshot tests for product cards', 'Macrobenchmark for startup and grid scroll', 'E2E smoke test of checkout against staging'],
    tradeoffs: [
      { decision: 'Cart storage', options: 'Server-only vs local-first', choice: 'Local-first with server reconciliation: instant UX, works offline; requires conflict handling.' },
      { decision: 'API shape', options: 'Generic REST vs BFF', choice: 'BFF to cut round trips and ship UI changes faster, at the cost of a backend component per client.' },
      { decision: 'Rendering product grid', options: 'Compose LazyVerticalGrid vs RecyclerView', choice: 'Compose with keys/contentType + baseline profiles; RecyclerView only if profiling shows unresolved jank.' },
    ],
  },
  {
    id: 'offline-first', title: 'Offline-First Field Service App', difficulty: 'Advanced',
    summary: 'Technicians create and update work orders with photos in areas without connectivity for hours.',
    requirements: 'Technicians download assigned jobs, fill forms, capture photos and signatures offline, and sync reliably when connectivity returns. Supervisors may edit the same job concurrently.',
    functional: ['Download assigned work orders and reference data', 'Edit forms, add photos and signatures offline', 'Sync automatically when online, with per-item status', 'Conflict notification and resolution', 'Search local data'],
    nonFunctional: ['Zero data loss, including on process death and reboots', 'Battery-conscious sync', 'Handles thousands of records and GBs of photos', 'Encrypted at rest'],
    constraints: ['Unreliable networks; uploads may fail mid-way', 'Devices shared between shifts', 'Regulatory audit trail'],
    mermaid: `flowchart LR
  UI[Compose UI] --> VM[ViewModels]
  VM --> R[WorkOrderRepository]
  R --> DB[(Room — SSOT<br/>syncState, version)]
  R --> FS[(Photo files<br/>app-specific storage)]
  WM[WorkManager<br/>SyncWorker, UploadWorker] --> DB
  WM --> API[Sync API<br/>delta + idempotent writes]
  WM --> BLOB[Resumable upload endpoint]
  NET[ConnectivityManager] -.triggers.-> WM`,
    components: [
      { name: 'Room (SSOT)', responsibility: 'All entities with syncState (SYNCED, PENDING, CONFLICT), server version and updatedAt; outbox table for operations.' },
      { name: 'Outbox', responsibility: 'Ordered list of pending operations (create/update/delete) with client-generated UUIDs for idempotency.' },
      { name: 'SyncWorker', responsibility: 'Unique periodic + on-demand work with network constraint; pushes outbox, pulls deltas since last sync token.' },
      { name: 'UploadWorker', responsibility: 'Resumable chunked photo uploads with retry and backoff, independent from form sync.' },
      { name: 'Conflict resolver', responsibility: 'Compares versions; auto-merges disjoint fields; marks CONFLICT for overlapping edits and asks the user.' },
    ],
    dataFlow: ['User edits a field → Room update + outbox entry in one transaction → UI updates instantly.', 'Connectivity returns → SyncWorker runs → pushes outbox in order → server returns new versions → Room updated → outbox entries removed.', 'Pull: GET /changes?since=token → upsert entities → store new token.', 'Photos: saved to app storage → UploadWorker uploads in chunks → sets remote URL.'],
    failures: [
      { scenario: 'Process killed mid-sync', mitigation: 'Outbox entries removed only after server ack; idempotent operations make retries safe.' },
      { scenario: 'Concurrent edit by supervisor', mitigation: 'Optimistic concurrency with versions; field-level merge or CONFLICT state with UI resolution.' },
      { scenario: 'Storage full due to photos', mitigation: 'Compress on capture, cleanup after successful upload, warn early.' },
      { scenario: 'Schema change in app update', mitigation: 'Tested Room migrations; never destructive; migrate outbox format.' },
    ],
    scalability: ['Delta sync with server tokens', 'Paged queries and indexes on hot columns', 'Batching outbox operations', 'Background work respects Doze and battery constraints'],
    security: ['SQLCipher or encrypted files for sensitive data', 'User-bound encryption keys in Android Keystore', 'Wipe local data on logout/shift change', 'Audit log of local operations synced to server'],
    testing: ['Unit tests for conflict resolver and outbox ordering', 'Room migration tests (MigrationTestHelper)', 'WorkManager tests with TestDriver', 'Chaos tests: kill process during sync, flaky network via MockWebServer'],
    tradeoffs: [
      { decision: 'Conflict policy', options: 'Last-writer-wins vs field merge vs manual', choice: 'Field-level merge + manual for overlapping fields: safest for regulated data, more UI work.' },
      { decision: 'Sync trigger', options: 'Periodic only vs connectivity-triggered + periodic', choice: 'Both, using unique work to avoid duplicates.' },
      { decision: 'Photo storage', options: 'In DB as blobs vs files', choice: 'Files with DB references: keeps DB small and fast.' },
    ],
  },
  {
    id: 'auth', title: 'Scalable Authentication System (Client Side)', difficulty: 'Advanced',
    summary: 'Sign-in with email/password, social providers and passkeys; secure session management for a multi-module app.',
    requirements: 'Users sign in via passkeys, Google, or email + OTP. Sessions persist securely, tokens refresh transparently, and the app reacts to logout or revocation everywhere.',
    functional: ['Passkeys / Credential Manager sign-in', 'Social sign-in', 'Email + OTP fallback', 'Silent token refresh', 'Logout on all features; session revocation handling', 'Biometric re-auth for sensitive actions'],
    nonFunctional: ['No secrets in plain storage', 'Single refresh under concurrent 401s', 'Session state observable app-wide', 'Accessible auth flows'],
    constraints: ['OAuth 2.0 / OIDC backend', 'Feature modules must not know token details'],
    mermaid: `flowchart TB
  UI[Auth feature UI] --> AVM[AuthViewModel]
  AVM --> CM[Credential Manager<br/>passkeys, Google ID]
  AVM --> AR[AuthRepository]
  AR --> TS[TokenStore<br/>encrypted DataStore + Keystore]
  AR --> AAPI[Auth API / OIDC]
  OK[OkHttpClient] --> INT[AuthInterceptor]
  OK --> AUTHN[Authenticator<br/>synchronized refresh]
  INT --> TS
  AUTHN --> AR
  SS[SessionManager<br/>StateFlow of Session] --> NAV[App NavHost]
  AR --> SS`,
    components: [
      { name: 'Credential Manager', responsibility: 'Unified API for passkeys, saved passwords and federated sign-in.' },
      { name: 'TokenStore', responsibility: 'Encrypted storage for refresh token (Keystore-backed key); access token in memory.' },
      { name: 'AuthInterceptor / Authenticator', responsibility: 'Attach access token; on 401 perform a single synchronized refresh and retry once.' },
      { name: 'SessionManager', responsibility: 'Exposes StateFlow<Session> (LoggedOut, LoggedIn(user), Expired) observed by navigation to route users.' },
      { name: ':core:auth API module', responsibility: 'Interfaces exposed to features (currentUser, requireReauth) without token internals.' },
    ],
    dataFlow: ['Sign-in → Credential Manager returns credential → backend exchanges for tokens → TokenStore saves → SessionManager emits LoggedIn.', 'API call → interceptor adds token → 401 → Authenticator refreshes once → retries.', 'Refresh fails → SessionManager emits Expired → NavHost routes to sign-in, clearing back stack.'],
    failures: [
      { scenario: 'Many concurrent 401s', mitigation: 'Synchronized refresh comparing failed token with current; others reuse the new token.' },
      { scenario: 'Refresh token revoked', mitigation: 'Clear session, wipe user data caches, route to sign-in.' },
      { scenario: 'Keystore key invalidated (biometric change)', mitigation: 'Catch KeyPermanentlyInvalidatedException → re-auth.' },
    ],
    scalability: ['Stateless backend tokens (JWT) with short TTL', 'Client handles rate limiting (429) with backoff'],
    security: ['PKCE for OAuth flows', 'No tokens in logs; redact headers', 'Play Integrity for sensitive flows', 'Biometric prompt with CryptoObject for high-risk actions', 'Clear data on logout including WorkManager jobs'],
    testing: ['Authenticator tests with MockWebServer (parallel 401s)', 'SessionManager unit tests', 'UI tests for sign-in error states'],
    tradeoffs: [
      { decision: 'Access token storage', options: 'Memory only vs encrypted disk', choice: 'Memory for access token, encrypted disk for refresh token: limits exposure.' },
      { decision: 'Refresh strategy', options: 'Proactive (before expiry) vs reactive (on 401)', choice: 'Reactive with optional proactive refresh at startup.' },
    ],
  },
  {
    id: 'messaging', title: 'Real-Time Messaging App', difficulty: 'Expert',
    summary: '1:1 and group chat with real-time delivery, offline sending, read receipts, media and push notifications.',
    requirements: 'Users send and receive messages instantly while online, queue them offline, see delivery/read states, and receive notifications in background.',
    functional: ['Real-time message delivery', 'Offline send queue', 'Delivery and read receipts', 'Typing indicators', 'Media attachments', 'Push notifications with direct reply', 'Message history pagination'],
    nonFunctional: ['Message order preserved per conversation', 'No duplicates', 'Battery-efficient background behaviour', 'Fast conversation list with thousands of chats'],
    constraints: ['Android background limits: no persistent socket in background', 'E2E encryption optional but planned'],
    mermaid: `flowchart LR
  UI[Chat UI] --> VM[ChatViewModel]
  VM --> MR[MessageRepository]
  MR --> DB[(Room: messages, conversations,<br/>outbox, FTS)]
  MR --> WS[WebSocket client<br/>foreground only]
  MR --> REST[REST: history, media]
  FCM[FCM high-priority] --> FS[FirebaseMessagingService]
  FS --> MR
  WM[WorkManager: send outbox,<br/>media upload] --> REST
  FS --> N[Notifications<br/>MessagingStyle + RemoteInput]`,
    components: [
      { name: 'WebSocket client', responsibility: 'Connected while app is in foreground (process lifecycle); reconnect with exponential backoff; heartbeats.' },
      { name: 'Outbox', responsibility: 'Messages saved locally with clientId and PENDING; sent via socket or WorkManager; server echoes clientId for dedup.' },
      { name: 'Message store', responsibility: 'Room with (conversationId, serverSeq) ordering; FTS for search; Paging 3 for history.' },
      { name: 'FCM handler', responsibility: 'Receives push in background; fetches/decrypts new messages; posts MessagingStyle notification with direct reply.' },
      { name: 'Receipts & typing', responsibility: 'Ephemeral events over socket; receipts persisted, typing not persisted.' },
    ],
    dataFlow: ['Send → insert PENDING with clientId → UI shows clock icon → socket send → server ack with serverSeq → mark SENT.', 'Receive (foreground) → socket event → upsert by serverId → UI updates via Flow.', 'Receive (background) → FCM → sync since last seq → notification.', 'Open conversation → Paging loads from Room; RemoteMediator fetches older history.'],
    failures: [
      { scenario: 'Socket drops', mitigation: 'Reconnect with backoff+jitter; on reconnect sync since last seq to fill gaps.' },
      { scenario: 'Duplicate delivery', mitigation: 'Upsert by server id / clientId; idempotent receipts.' },
      { scenario: 'Out-of-order arrival', mitigation: 'Order by server sequence, not arrival time.' },
      { scenario: 'FCM delayed (Doze)', mitigation: 'High-priority FCM for messages; sync on app open.' },
    ],
    scalability: ['Pagination with Paging 3', 'Coalesced typing events', 'Media via CDN with thumbnails', 'Conversation list query indexed by lastMessageAt'],
    security: ['TLS everywhere; consider Signal protocol for E2E', 'Encrypted local DB for message content', 'Notification content hiding on lock screen option', 'Validate deep links into conversations'],
    testing: ['Repository tests simulating duplicates/out-of-order events', 'Socket reconnection tests with fake clock', 'Notification tests (direct reply)', 'Performance tests for long conversation scroll'],
    tradeoffs: [
      { decision: 'Transport', options: 'WebSocket vs polling vs FCM-only', choice: 'WebSocket in foreground + FCM in background: real-time UX within Android limits.' },
      { decision: 'Ordering', options: 'Client timestamp vs server sequence', choice: 'Server sequence per conversation; client timestamps are unreliable.' },
    ],
  },
  {
    id: 'multi-module', title: 'App with Multiple Independent Feature Modules', difficulty: 'Advanced',
    summary: 'A super-app style project where 8 teams ship independent features (payments, travel, food, rewards…) on a shared platform.',
    requirements: 'Teams must develop, test and release features independently, share a design system and core services, and keep build times low.',
    functional: ['Shared login/session, design system, analytics, networking', 'Features discoverable from a home hub', 'Some features delivered on demand (dynamic delivery)', 'Cross-feature navigation via deep links'],
    nonFunctional: ['Incremental build < 1 min for a feature change', 'No feature-to-feature compile dependencies', 'Clear ownership (CODEOWNERS)', 'Consistent UX and accessibility'],
    constraints: ['Single APK/AAB release train', 'Shared CI'],
    mermaid: `flowchart TB
  APP[:app — NavHost, DI root, startup] --> F1[:feature:payments:impl]
  APP --> F2[:feature:travel:impl]
  APP --> F3[:feature:food:impl]
  F1 --> F1A[:feature:payments:api]
  F2 --> F1A
  F1 & F2 & F3 --> CORE[:core:designsystem / :core:network / :core:auth / :core:analytics]
  CORE --> MODEL[:core:model]
  DYN[:dynamic:ar-try-on] -.depends on.-> APP
  BL[build-logic convention plugins] -.configures.-> F1 & F2 & F3`,
    components: [
      { name: 'api/impl split', responsibility: 'Each feature exposes an :api module (routes, interfaces, models) and hides :impl; other features depend only on :api.' },
      { name: 'Convention plugins', responsibility: 'Shared build config (Android library, Compose, Hilt, testing) to keep modules consistent and cheap to create.' },
      { name: 'Navigation contracts', responsibility: 'Type-safe routes in :api modules; :app composes all feature graphs.' },
      { name: 'Core platform', responsibility: 'Design system, networking, auth, analytics, feature flags owned by a platform team.' },
      { name: 'Dynamic feature', responsibility: 'Large rarely used features delivered on demand via Play Feature Delivery; DI via @EntryPoint.' },
    ],
    dataFlow: ['Home hub reads feature entries from each :api (registry via Hilt multibindings).', 'User taps entry → NavController navigates to route defined in feature :api → :impl graph handles it.', 'Shared session from :core:auth observed by all features.'],
    failures: [
      { scenario: 'A feature crash affects the whole app', mitigation: 'Per-feature kill switches via remote config; crash attribution by module.' },
      { scenario: 'Core module change triggers full rebuild', mitigation: 'Keep core APIs small and stable; use implementation deps; ABI-stable interfaces.' },
      { scenario: 'Dependency version conflicts', mitigation: 'Single version catalog + BOMs; dependency guard in CI.' },
    ],
    scalability: ['Build cache + configuration cache', 'Affected-module CI (only test changed modules and dependents)', 'Module graph checks to prevent forbidden edges'],
    security: ['Shared secure networking in core', 'Least-privilege permissions per feature, reviewed centrally', 'Third-party SDKs approved by platform team'],
    testing: ['Each module has its own unit tests', ':core:testing shared fakes', 'Contract tests for :api modules', 'App-level smoke tests across feature entry points'],
    tradeoffs: [
      { decision: 'Module granularity', options: 'Few large vs many small modules', choice: 'Feature + api/impl + core: balances build parallelism and configuration overhead.' },
      { decision: 'Feature discovery', options: 'Hardcoded in :app vs multibindings registry', choice: 'Multibindings: features register themselves; :app stays thin.' },
    ],
  },
  {
    id: 'automotive', title: 'Connected Vehicle Services App', difficulty: 'Expert',
    summary: 'Phone app plus Android Automotive companion to view vehicle status, control remote functions and plan EV charging.',
    requirements: 'Owners see battery/fuel, location and service alerts, run remote commands (lock, climate, charge) and plan routes with chargers. The in-car AAOS app shows charging stations and trip info within driver-distraction rules.',
    functional: ['Vehicle status dashboard', 'Remote commands with progress feedback', 'Charging schedule and nearby chargers', 'Service notifications', 'AAOS app with charger list and navigation hand-off', 'Wear OS tile for quick lock status'],
    nonFunctional: ['Commands are safe, authenticated and auditable', 'Status freshness clearly indicated', 'Works with intermittent vehicle connectivity', 'Driver-distraction compliance in car'],
    constraints: ['OEM telematics API is asynchronous and rate limited', 'Vehicle may be asleep or offline', 'Different car models expose different properties'],
    mermaid: `flowchart TB
  subgraph Phone
    PUI[Compose UI] --> PVM[ViewModels] --> VR[VehicleRepository]
    VR --> PDB[(Room: vehicle snapshot)]
  end
  subgraph Car[Android Automotive OS]
    CA[Car App Library screens] --> CVM[Car session]
    CVM --> CPM[CarPropertyManager / CarHardwareManager]
  end
  VR --> BE[Backend: command service]
  BE --> OEM[OEM telematics cloud] --> V((Vehicle TCU))
  BE -- FCM status --> Phone
  CVM --> BE
  WEAR[Wear OS Tile] --> VR`,
    components: [
      { name: 'Command service', responsibility: 'Creates commands with idempotency keys, tracks state machine (PENDING → SENT → CONFIRMED/FAILED/TIMEOUT), rate limits.' },
      { name: 'Vehicle snapshot', responsibility: 'Last known status with timestamps per field; UI shows freshness ("updated 5 min ago").' },
      { name: 'AAOS app', responsibility: 'Templates (MapWithContent/List) for chargers; reads battery level via car APIs with permissions; capability detection per OEM.' },
      { name: 'Push updates', responsibility: 'FCM delivers command results and alerts; app refreshes snapshot.' },
      { name: 'Wear tile', responsibility: 'Glanceable lock state and one-tap lock using DataClient/backend.' },
    ],
    dataFlow: ['User taps "Start climate" → step-up auth if needed → command created → UI shows progress → FCM result → snapshot updated.', 'Car app requests nearby chargers using current location and battery → shows ≤ 6 items while driving → hands off navigation intent.'],
    failures: [
      { scenario: 'Vehicle asleep/offline', mitigation: 'Command queued with expiry; clear UX: "Will run when the car is reachable"; timeout state.' },
      { scenario: 'Duplicate command taps', mitigation: 'Idempotency keys and disabled buttons while pending.' },
      { scenario: 'Property unsupported on a model', mitigation: 'Capability discovery; hide features gracefully.' },
    ],
    scalability: ['Backend fan-out to OEM APIs with queues', 'Client polling avoided; push-driven updates', 'Shared KMP/Kotlin domain logic between phone and car modules'],
    security: ['Strong auth + step-up (biometric) for unlock/remote start', 'Per-vehicle authorization and owner sharing model', 'Audit logs of commands', 'Location data minimization and consent'],
    testing: ['Command state machine unit tests', 'Car App Library tests with the Desktop Head Unit and AAOS emulator', 'Contract tests with OEM API sandbox', 'Fault injection: delayed/failed confirmations'],
    tradeoffs: [
      { decision: 'Status freshness', options: 'Wake vehicle for live data vs show cached', choice: 'Show cached with timestamp; wake only on explicit refresh (battery/rate limits).' },
      { decision: 'Car app UI', options: 'Car App Library templates vs full AAOS app', choice: 'Templates for driver-facing features: safety compliance and multi-OEM consistency.' },
    ],
  },
]

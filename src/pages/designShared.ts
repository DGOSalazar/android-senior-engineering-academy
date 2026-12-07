export const BLANK_DIAGRAM = `flowchart TB
  UI[Compose UI] --> VM[ViewModel]
  VM --> REPO[Repository]
  REPO --> DB[(Local DB)]
  REPO --> API[Remote API]`

export const NOTE_SECTIONS = [
  { key: 'requirements', label: 'Requirements (functional & non-functional)', placeholder: 'What must the app do? Latency, offline, scale, accessibility targets…' },
  { key: 'components', label: 'Components & responsibilities', placeholder: 'Modules, layers, SDKs — one responsibility each.' },
  { key: 'dataFlow', label: 'Data flow', placeholder: 'Walk through the main user journeys step by step.' },
  { key: 'failures', label: 'Failure scenarios', placeholder: 'Network loss, process death, partial failures, backend outages…' },
  { key: 'scalability', label: 'Scalability', placeholder: 'Team scaling, data volume, traffic spikes, build times…' },
  { key: 'security', label: 'Security', placeholder: 'Tokens, encryption, certificate pinning, PII…' },
  { key: 'testing', label: 'Testing strategy', placeholder: 'Unit / integration / UI / contract tests, fakes…' },
  { key: 'tradeoffs', label: 'Trade-offs', placeholder: 'Decision → options → choice and why.' },
] as const

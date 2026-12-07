import {
  LayoutDashboard, Route, Code2, Swords, Layers, MessagesSquare, Shapes, Network, BarChart3, Library, Settings,
} from 'lucide-react'

export const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, key: 'd' },
  { to: '/path', label: 'Learning Path', icon: Route, key: 'p' },
  { to: '/playground', label: 'Playground', icon: Code2, key: 'k' },
  { to: '/challenges', label: 'Challenges', icon: Swords, key: 'c' },
  { to: '/flashcards', label: 'Flashcards', icon: Layers, key: 'f' },
  { to: '/interview', label: 'Interview Prep', icon: MessagesSquare, key: 'i' },
  { to: '/visual', label: 'Visual Cards', icon: Shapes, key: 'v' },
  { to: '/design-lab', label: 'System Design Lab', icon: Network, key: 's' },
  { to: '/analytics', label: 'Analytics', icon: BarChart3, key: 'a' },
  { to: '/library', label: 'Saved & Recent', icon: Library, key: 'l' },
  { to: '/settings', label: 'Settings & Data', icon: Settings, key: ',' },
] as const

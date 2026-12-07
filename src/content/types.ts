/**
 * Content schema. All educational content lives in plain data files that conform
 * to these types. Add a lesson / card / question by appending an object — no UI
 * changes are needed.
 */
export type ModuleId =
  | 'kotlin' | 'coroutines' | 'architecture' | 'compose' | 'di' | 'testing'
  | 'android-system' | 'performance' | 'cicd' | 'leadership' | 'wearables-auto' | 'algorithms'

export type Level = 'Beginner' | 'Intermediate' | 'Advanced' | 'Expert'
export type CodeLanguage = 'kotlin' | 'groovy' | 'yaml' | 'xml' | 'bash' | 'json' | 'text' | 'ruby'

export interface CodeExample {
  title: string
  code: string
  language?: CodeLanguage
  /**
   * true  => plain JVM Kotlin that compiles & runs with kotlinc (has a `main`).
   * 'coroutines' => needs kotlinx-coroutines-core on the classpath.
   * false/undefined => Android/Compose-only or a fragment: illustrative, not runnable here.
   */
  runnable?: boolean | 'coroutines'
  note?: string
}

export interface QuizQuestion {
  id: string
  prompt: string
  options: string[]
  correctIndex: number
  explanation: string
}

export interface LessonQA { q: string; a: string }

export interface Lesson {
  id: string
  moduleId: ModuleId
  title: string
  subtopics: string[]
  minutes: number
  /** 'full' lessons cover all 14 sections; 'core' lessons are condensed but substantive. */
  depth: 'full' | 'core'
  objectives: string[]
  concept: string // markdown
  whyItMatters: string // markdown
  breakdown?: string // markdown
  examples?: CodeExample[]
  diagram?: { title: string; mermaid: string }
  realWorld?: { description: string; code?: CodeExample }
  mistakes?: string[]
  bestPractices?: string[]
  seniorNotes?: string[]
  interviewQA?: LessonQA[]
  exercise?: { prompt: string; starterCode?: string; hints?: string[]; solution?: string }
  summary: string[]
  quiz?: QuizQuestion[]
}

export interface Module {
  id: ModuleId
  number: number
  title: string
  short: string
  description: string
  difficulty: Level
  estimatedHours: number
  objectives: string[]
  /** Full syllabus — every topic in the curriculum, even ones folded into a broader lesson. */
  syllabus: string[]
  exercises: string[]
  lessons: Lesson[]
}

export type CardDifficulty = 'easy' | 'medium' | 'hard'

export interface Flashcard {
  id: string
  moduleId: ModuleId
  front: string
  back: string
  explanation?: string
  code?: string
  difficulty: CardDifficulty
  lessonId?: string
  tags: string[]
}

export type InterviewLevel = 'Junior' | 'Mid-level' | 'Senior' | 'Expert'
export type InterviewType =
  | 'multiple-choice' | 'open-ended' | 'code-analysis' | 'debugging'
  | 'architecture' | 'trade-off' | 'system-design'

export interface InterviewQuestion {
  id: string
  moduleId: ModuleId
  type: InterviewType
  level: InterviewLevel
  concept: string
  question: string
  code?: string
  options?: string[] // multiple-choice only
  correctIndex?: number // multiple-choice only
  expectedAnswer: string
  explanation: string
  whyCorrect: string
  commonMistakes: string[]
  followUps: string[]
  relatedTopics: string[]
  lessonId?: string
}

export type ChallengeDifficulty = 'Easy' | 'Medium' | 'Hard'
export type ChallengeCategory =
  | 'Arrays' | 'HashMaps' | 'Strings' | 'Two Pointers' | 'Sliding Window' | 'Binary Search'
  | 'Stacks' | 'Queues' | 'Trees' | 'Recursion' | 'Kotlin Idioms' | 'Coroutines' | 'Architecture' | 'State Management'

export interface ChallengeTest {
  /** Human-readable input. */
  input: string
  /** Human-readable expected output. */
  expected: string
  /** Kotlin expression evaluated against the user's code. */
  call: string
  /** Kotlin expression for the expected value (compared with ==). */
  expectedExpr: string
}

export interface Challenge {
  id: string
  moduleId: ModuleId
  title: string
  difficulty: ChallengeDifficulty
  category: ChallengeCategory
  statement: string // markdown
  inputSpec: string
  outputSpec: string
  constraints: string[]
  examples: { input: string; output: string; explanation?: string }[]
  starterCode: string
  /** Extra declarations the harness needs (e.g. a TreeNode class). Prepended to user code if not present. */
  support?: string
  complexity: { time: string; space: string }
  hints: string[]
  solution: string
  solutionExplanation: string // markdown
  tests: ChallengeTest[]
  needsCoroutines?: boolean
}

export type VisualCardType = 'concept' | 'architecture' | 'comparison' | 'flow' | 'debugging'

export interface VisualCard {
  id: string
  type: VisualCardType
  moduleId: ModuleId
  title: string
  subtitle: string
  related: string[] // other visual card ids
  lessonId?: string
  // concept
  definition?: string
  purpose?: string
  keyPoints?: string[]
  whenToUse?: { label: string; text: string }[]
  // architecture / flow diagrams
  mermaid?: string
  nodes?: { id: string; label: string; detail: string }[]
  // comparison
  columns?: string[]
  rows?: { aspect: string; values: string[] }[]
  verdict?: string
  // flow
  steps?: { title: string; detail: string; code?: string }[]
  // debugging
  problem?: string
  symptom?: string
  cause?: string
  badCode?: string
  goodCode?: string
  // shared
  code?: string
  mistakes?: string[]
  detail: string // markdown long-form explanation
}

export interface DesignScenario {
  id: string
  title: string
  summary: string
  difficulty: Level
  requirements: string
  functional: string[]
  nonFunctional: string[]
  constraints: string[]
  mermaid: string
  components: { name: string; responsibility: string }[]
  dataFlow: string[]
  failures: { scenario: string; mitigation: string }[]
  scalability: string[]
  security: string[]
  testing: string[]
  tradeoffs: { decision: string; options: string; choice: string }[]
}

export interface PlaygroundExample {
  id: string
  category: 'Collections' | 'Sealed classes' | 'Coroutines' | 'Flow' | 'ViewModels' | 'Repository' | 'Compose state' | 'Algorithms'
  title: string
  description: string
  code: string
  runnable: boolean | 'coroutines'
  expectedOutput?: string
}

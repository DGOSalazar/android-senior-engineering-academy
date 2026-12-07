import type { Challenge, InterviewQuestion } from './types'
import { kotlinQuestions, coroutinesQuestions } from './interview/kotlin-coroutines'
import { architectureQuestions, composeQuestions } from './interview/architecture-compose'
import { otherQuestions } from './interview/others'
import { algorithmChallenges } from './challenges/algorithms'
import { androidChallenges } from './challenges/android'

export * from './curriculum'
export { flashcards } from './flashcards'
export { visualCards } from './visualCards'
export { designScenarios } from './systemDesign'
export { playgroundExamples } from './playgroundExamples'

export const interviewQuestions: InterviewQuestion[] = [
  ...kotlinQuestions, ...coroutinesQuestions, ...architectureQuestions, ...composeQuestions, ...otherQuestions,
]
export const questionById: Record<string, InterviewQuestion> = Object.fromEntries(interviewQuestions.map((q) => [q.id, q]))

export const challenges: Challenge[] = [...algorithmChallenges, ...androidChallenges]
export const challengeById: Record<string, Challenge> = Object.fromEntries(challenges.map((c) => [c.id, c]))

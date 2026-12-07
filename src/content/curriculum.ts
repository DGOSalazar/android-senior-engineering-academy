import type { Lesson, Module, ModuleId } from './types'
import { kotlinModule } from './modules/m01-kotlin'
import { coroutinesModule } from './modules/m02-coroutines'
import { architectureModule } from './modules/m03-architecture'
import { composeModule } from './modules/m04-compose'
import { diModule, testingModule, androidSystemModule } from './modules/m05-07'
import { performanceModule, cicdModule, leadershipModule, wearablesAutoModule, algorithmsModule } from './modules/m08-12'

export const modules: Module[] = [
  kotlinModule, coroutinesModule, architectureModule, composeModule, diModule, testingModule,
  androidSystemModule, performanceModule, cicdModule, leadershipModule, wearablesAutoModule, algorithmsModule,
]

export const moduleById: Record<ModuleId, Module> = Object.fromEntries(modules.map((m) => [m.id, m])) as Record<ModuleId, Module>

export const allLessons: Lesson[] = modules.flatMap((m) => m.lessons)
export const lessonById: Record<string, Lesson> = Object.fromEntries(allLessons.map((l) => [l.id, l]))

export function nextLesson(lessonId: string): Lesson | undefined {
  const i = allLessons.findIndex((l) => l.id === lessonId)
  return i >= 0 ? allLessons[i + 1] : undefined
}
export function prevLesson(lessonId: string): Lesson | undefined {
  const i = allLessons.findIndex((l) => l.id === lessonId)
  return i > 0 ? allLessons[i - 1] : undefined
}

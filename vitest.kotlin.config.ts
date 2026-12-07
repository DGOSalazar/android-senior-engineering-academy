import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

/** Separate config so the slow toolchain check never runs as part of `npm test`. */
export default mergeConfig(viteConfig, defineConfig({
  test: { include: ['scripts/verify-kotlin.check.ts'], testTimeout: 900_000 },
}))

import {defineConfig} from 'vitest/config'
import config from './vite.config.ts'
export default defineConfig({...config,test:{include:['src/**/*.test.ts']}})

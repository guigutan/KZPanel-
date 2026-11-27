import { createRequire } from 'node:module'
// Vue模板检查器当前依赖旧编译器API，仅该步骤显式使用兼容编译器。
const require = createRequire(import.meta.url)
process.argv = [process.argv[0]!, process.argv[1]!, '--noEmit']
require('vue-tsc').run(require.resolve('typescript-vue6/lib/tsc'))

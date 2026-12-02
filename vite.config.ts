import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import {fileURLToPath,URL} from 'node:url'
const proxy={'/public-reports':{target:'http://127.0.0.1:5176'},'/public-production':{target:'http://127.0.0.1:5176'}}
export default defineConfig({resolve:{alias:{'@contracts':fileURLToPath(new URL('../KZPanel‌API/packages/contracts',import.meta.url))}},plugins:[vue(),UnoCSS()],server:{proxy},preview:{proxy}})

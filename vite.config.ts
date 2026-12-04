import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {randomUUID} from 'node:crypto'
import UnoCSS from 'unocss/vite'
import {fileURLToPath,URL} from 'node:url'
const proxy={'/public-reports':{target:'http://127.0.0.1:5176'},'/public-production':{target:'http://127.0.0.1:5176'}}
const version=new Date().toISOString().replace(/[-:TZ.]/g,'')+'-'+randomUUID().slice(0,8)
export default defineConfig({define:{__APP_VERSION__:JSON.stringify(version)},resolve:{alias:{'@contracts':fileURLToPath(new URL('../KZPanel‌API/packages/contracts',import.meta.url))}},plugins:[vue(),UnoCSS(),{name:'release-version',generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({version})})}}],server:{proxy},preview:{proxy}})

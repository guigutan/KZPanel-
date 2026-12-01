import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import UnoCSS from 'unocss/vite'
import { publicApi } from './server/public-api.ts'
export default defineConfig(({ mode }) => {
 Object.assign(process.env, loadEnv(mode, process.cwd(), 'SMOM_'))
 return { plugins: [vue(), UnoCSS(), { name:'public-report-api', configureServer(server) { server.middlewares.use((req,res,next)=>{void publicApi(req,res).then(handled=>{if(!handled)next()}).catch(next)}) }, configurePreviewServer(server) { server.middlewares.use((req,res,next)=>{void publicApi(req,res).then(handled=>{if(!handled)next()}).catch(next)}) } }] }
})

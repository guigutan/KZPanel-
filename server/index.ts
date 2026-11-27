import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, extname, sep } from 'node:path'
import { publicApi } from './public-api.ts'
const root=resolve('dist')
createServer(async(req,res)=>{
 if(await publicApi(req,res))return
 if(req.method!=='GET'){res.writeHead(405).end();return}
 try {
  const path=resolve(root,'.'+decodeURIComponent(new URL(req.url || '/', 'http://localhost').pathname))
  if(path!==root && !path.startsWith(root+sep)){res.writeHead(403).end();return}
  const file=extname(path)?path:resolve(root,'index.html')
  const types:Record<string,string>={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'}
  res.setHeader('Content-Type',types[extname(file)] || 'application/octet-stream');res.end(await readFile(file))
 }catch{res.writeHead(404).end('Not found')}
}).listen(Number(process.env.PORT || 5173),process.env.HOST || '127.0.0.1',()=>console.log('KZ Panel public server ready'))

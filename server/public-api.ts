import { filterSchema, metrics } from '../src/production.ts'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { boards, methods } from '../src/catalog.ts'
// 只开放固定看板和六个只读方法；账号与Ticket不返回客户端。
let ticket = ''; let authenticating: Promise<string> | undefined
const cache = new Map<string, { until: number; value: unknown }>()
const pending = new Map<string, Promise<unknown>>()
async function call(api: string, method: string, values: unknown[], token = '') {
 const response = await fetch(`${process.env.SMOM_API_BASE || 'http://172.17.12.150:1031'}/api/dataportal/invoke`, { method: 'POST', headers: {'Content-Type':'application/json'}, signal: AbortSignal.timeout(45000), body: JSON.stringify({ ApiType: api, Method: method, Parameters: values.map(Value => ({Value})), Context: { InvOrgId:1, Language:'zh-CN', ...(token ? {Ticket:token} : {}) } }) })
 if (!response.ok) throw new Error('上游服务暂不可用')
 return await response.json() as { Success: boolean; Message?: string; Result?: unknown; Context?: {Ticket?: string} }
}
async function login() {
 if (ticket) return ticket
 if (!authenticating) authenticating = (async () => {
  if (!process.env.SMOM_PUBLIC_USER || !process.env.SMOM_PUBLIC_PASSWORD) throw new Error('服务器尚未配置报表只读服务账号')
  const result = await call('AuthenticationController','Login',[process.env.SMOM_PUBLIC_USER,process.env.SMOM_PUBLIC_PASSWORD])
  if (!result.Success || !result.Context?.Ticket) throw new Error('报表服务账号登录失败，请联系管理员')
  ticket = result.Context.Ticket; return ticket
 })().finally(() => { authenticating = undefined })
 return authenticating
}
export async function publicApi(req: IncomingMessage, res: ServerResponse): Promise<boolean> {
 const url = new URL(req.url || '/', 'http://localhost')
 if (url.pathname.startsWith('/public-production/')) return productionApi(req,res,url)
 if (!url.pathname.startsWith('/public-reports/')) return false
 res.setHeader('Content-Type','application/json; charset=utf-8'); res.setHeader('Cache-Control','no-store')
 const send = (status: number, value: unknown) => { res.statusCode=status;res.end(JSON.stringify(value)) }
 const parts = url.pathname.split('/'); const board=boards.find(b => String(b.id)===parts[2]); const method=methods.find(m=>m===parts[3])
 if(req.method!=='GET' || parts.length!==4 || !board || !method || url.search) { send(404,{message:'报表或方法不存在'});return true }
 const key=board.id+':'+method
 try {
  let value=cache.get(key)
  if (!value || value.until<Date.now()) {
   let work=pending.get(key)
   if (!work) {
    work=(async()=>{
     const args=[{PlantName:board.name,FactoryCodeList:board.factories}]
     let result=await call('KzReportController',method,args,await login())
     if (!result.Success && /ticket/i.test(result.Message || '')) {ticket='';result=await call('KzReportController',method,args,await login())}
     if(!result.Success) throw new Error('上游报表查询失败，请联系管理员核查接口日志')
     const safe={Result:result.Result};cache.set(key,{until:Date.now()+30000,value:safe});return safe
    })().finally(()=>pending.delete(key));pending.set(key,work)
   }
   send(200,await work)
  } else send(200,value.value)
 } catch(e) {send(503,{message:e instanceof Error?e.message:'报表暂不可用'})}
 return true
}

// 生产报表仍使用固定方法与参数结构，不接受任意API或SQL。
async function productionApi(req: IncomingMessage,res: ServerResponse,url: URL) {
 res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('Cache-Control','no-store')
 const send=(status:number,value:unknown)=>{res.statusCode=status;res.end(JSON.stringify(value))}
 const operation=url.pathname.slice('/public-production/'.length)
 if(req.method!=='GET'||!['summary','details'].includes(operation)){send(404,{message:'报表方法不存在'});return true}
 const values=Object.fromEntries(url.searchParams);const {Metric,PageNumber='1',PageSize='20',...filters}=values
 const parsed=filterSchema.safeParse(filters)
 if(!parsed.success || (operation==='details' && (!metrics.includes(Metric as typeof metrics[number])||!/^\d+$/.test(PageNumber)||!/^\d+$/.test(PageSize)||Number(PageNumber)<1||Number(PageNumber)>100000||Number(PageSize)<1||Number(PageSize)>100))){send(400,{message:'查询条件或分页参数无效'});return true}
 const args={...parsed.data,Operation:operation,Metric,PageNumber:Number(PageNumber),PageSize:Number(PageSize)}
 const key='production:'+JSON.stringify(args)
 try {
  const cached=cache.get(key)
  if(cached && cached.until>Date.now()){send(200,cached.value);return true}
  let work=pending.get(key)
  if(!work){work=(async()=>{
   let result=await call('ProductionReportApiController','GetProductionReport',[args],await login())
   if(!result.Success && /ticket/i.test(result.Message||'')){ticket='';result=await call('ProductionReportApiController','GetProductionReport',[args],await login())}
   if(!result.Success)throw new Error('生产报表接口查询失败，请确认集团及所选工厂已更新SIE.MES.dll和API服务')
   const safe={Result:result.Result};if(cache.size>256)cache.delete(cache.keys().next().value!);cache.set(key,{until:Date.now()+30000,value:safe});return safe
  })().finally(()=>pending.delete(key));pending.set(key,work)}
  send(200,await work)
 }catch{send(503,{message:'生产报表接口暂不可用，请确认集团及所选工厂已更新SIE.MES.dll和API服务'})}
 return true
}

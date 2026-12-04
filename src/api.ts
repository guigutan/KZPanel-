import {responseSchema} from '@contracts/envelope'
import {schemas} from '@contracts/dashboard'
import {defectDetailFilterSchema,defectDetailSchema,type DefectDetailFilter} from '@contracts/dashboard'
export type DefectSelection=Omit<DefectDetailFilter,'page'|'pageSize'>&{boardId:number;boardName:string;summaryQty:number;displayCode:string|null;displayName:string}
export async function readDefectDetails(boardId:number,input:DefectDetailFilter,signal?:AbortSignal){
 const filter=defectDetailFilterSchema.parse(input)
 const query=new URLSearchParams(Object.entries(filter).map(([key,value])=>[key,String(value)]))
 const response=await fetch(`/public-reports/${boardId}/defect-details?${query}`,{signal:signal?AbortSignal.any([signal,AbortSignal.timeout(60000)]):AbortSignal.timeout(60000)})
 const body=await response.json() as {message?:string}
 if(!response.ok)throw new Error(body.message||'缺陷明细查询失败')
 return responseSchema(defectDetailSchema).parse(body).Result
}
import { dashboardFilterSchema, dashboardRange, type DashboardFilter } from '@contracts/dashboard'
import { dailyDetailFilterSchema, dailyDetailSchema, type DailyDetailFilter } from '@contracts/dashboard'
import { andonDetailFilterSchema, andonDetailSchema, type AndonDetailFilter } from '@contracts/dashboard'
export type AndonSelection = Omit<AndonDetailFilter, 'page' | 'pageSize'> & { boardId: number; boardName: string; stateName: string; summaryCount: number }
export async function readAndonDetails(boardId: number, input: AndonDetailFilter, signal?: AbortSignal) {
 const filter = andonDetailFilterSchema.parse(input)
 const query = new URLSearchParams(Object.entries(filter).filter(([,value]) => value !== undefined).map(([key,value]) => [key,String(value)]))
 const response = await fetch(`/public-reports/${boardId}/andon-details?${query}`, {signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(60000)]) : AbortSignal.timeout(60000)})
 const body = await response.json() as {message?: string}
 if (!response.ok) throw new Error(body.message || '安灯明细查询失败')
 return responseSchema(andonDetailSchema).parse(body).Result
}
export type DailySelection = Omit<DailyDetailFilter, 'page' | 'pageSize'> & { boardId: number; boardName: string; summaryQty: number }
export async function readDailyDetails(boardId: number, input: DailyDetailFilter, signal?: AbortSignal) {
 const filter = dailyDetailFilterSchema.parse(input)
 const query = new URLSearchParams(Object.entries(filter).map(([key, value]) => [key, String(value)]))
 const response = await fetch(`/public-reports/${boardId}/daily-details?${query}`, { signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(60000)]) : AbortSignal.timeout(60000) })
 const body = await response.json() as { message?: string }
 if (!response.ok) throw new Error(body.message || '明细查询失败')
 return responseSchema(dailyDetailSchema).parse(body).Result
}
export async function readReport(boardId: number, method: string, filter: DashboardFilter = dashboardRange()) {
 const query = new URLSearchParams(dashboardFilterSchema.parse(filter))
 const response=await fetch(`/public-reports/${boardId}/${method}?${query}`,{signal:AbortSignal.timeout(60000)})
 const body=await response.json() as {Result?:unknown;message?:string}
 if(!response.ok)throw new Error(body.message || '报表暂不可用')
 const schema=schemas[method as keyof typeof schemas];if(!schema)throw new Error('未知看板方法');return responseSchema(schema).parse(body).Result
}
export {daySchema,schemas} from '@contracts/dashboard'
export type {Day} from '@contracts/dashboard'
export function completion(plan: number, actual: number): number | null { return plan > 0 ? actual / plan * 100 : null }
export function csvCell(value: unknown): string { const text = String(value ?? ''); return '"' + (/^[=+@\-\t\r]/.test(text) ? "'" + text : text).replaceAll('"', '""') + '"' }

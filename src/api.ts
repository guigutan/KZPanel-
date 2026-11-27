import { z } from 'zod'
export async function readReport(boardId: number, method: string) {
 const response=await fetch(`/public-reports/${boardId}/${method}`,{signal:AbortSignal.timeout(60000)})
 const body=await response.json() as {Result?:unknown;message?:string}
 if(!response.ok)throw new Error(body.message || '报表暂不可用')
 return body.Result
}
export const daySchema = z.object({ ThisDay: z.string(), PlanQty: z.number(), ActualQty: z.number(), OkQty: z.number(), NgQty: z.number(), ReworkQty: z.number(), DayAchievedRate: z.number(), NgQtyRate: z.number() })
export const schemas = {
 PlanAchievedData: z.array(daySchema), MonthAchievedRate: z.object({ MouthAchievedRate: z.number() }),
 WorkSafetyDay: z.object({ WorkSafetyDay: z.number() }), LineMachineStatusData: z.array(z.object({ StatusName: z.string(), StatusQty: z.number() })),
 AndonTypeReportData: z.object({ AllTotalCount: z.number(), CountOfType: z.array(z.object({ AndonType: z.string(), TotalCount: z.number(), Count1: z.number(), Count2: z.number(), Count3: z.number(), Count4: z.number() })), AndonMsg: z.array(z.unknown()) }),
 SuspectProdData: z.array(z.object({ Code: z.string().nullable(), Description: z.string().nullable(), DefectQTY: z.number(), DefectRate: z.number() }))
}
export type Day = z.infer<typeof daySchema>
export function completion(plan: number, actual: number): number | null { return plan > 0 ? actual / plan * 100 : null }
export function csvCell(value: unknown): string { const text = String(value ?? ''); return '"' + (/^[=+@\-\t\r]/.test(text) ? "'" + text : text).replaceAll('"', '""') + '"' }

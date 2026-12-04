import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { readReport, schemas } from './api'
import type { z } from 'zod'
import { dashboardRange, type DashboardFilter } from '@contracts/dashboard'
type Values = { [K in keyof typeof schemas]: z.infer<(typeof schemas)[K]> }
export const useReport = defineStore('report', () => {
 const data = reactive<Partial<Values>>({})
 const errors = reactive<Partial<Record<keyof Values, string>>>({})
 const busy = ref(false); const updated = ref('')
 let revision = 0
 let activeBoard = 442
 let activeRange = ''
 function reset() { revision++; busy.value = false; for (const key of Object.keys(data) as (keyof Values)[]) delete data[key]; for (const key of Object.keys(errors) as (keyof Values)[]) delete errors[key]; updated.value = '' }
 async function refresh(boardId = activeBoard, filter: DashboardFilter = dashboardRange()) {
  const rangeKey = `${filter.startDate}:${filter.endDate}`
  if (busy.value && boardId === activeBoard && rangeKey === activeRange) return
  if (boardId !== activeBoard || rangeKey !== activeRange) reset()
  else revision++
  activeBoard = boardId; activeRange = rangeKey
  busy.value = true; const version = revision
  try {
   await Promise.all((['PlanAchievedData', 'SuspectProdData', 'AndonManagementData', 'WorkOrderCountData'] as const).map(async key => {
    try {
     const parsed = schemas[key].parse(await readReport(boardId, key, filter))
     if (version !== revision) return
     Object.assign(data, { [key]: parsed }); delete errors[key]
     if (key === 'PlanAchievedData') {
      const rows = schemas.PlanAchievedData.parse(parsed)
      const plan = rows.reduce((sum, row) => sum + row.PlanQty, 0)
      const actual = rows.reduce((sum, row) => sum + row.ActualQty, 0)
      data.MonthAchievedRate = { MouthAchievedRate: Math.min(100, plan > 0 ? actual / plan * 100 : 100) }
     }
    } catch (e) { if (version === revision) { delete data[key]; if (key === 'PlanAchievedData') delete data.MonthAchievedRate; errors[key] = e instanceof Error ? e.message : '请求失败' } }
   }))
   if (version === revision) updated.value = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
  } finally { if (version === revision) busy.value = false }
 }
 return { data, errors, busy, updated, refresh, reset }
})

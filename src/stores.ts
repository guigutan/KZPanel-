import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import { readReport, schemas } from './api'
import type { z } from 'zod'
type Values = { [K in keyof typeof schemas]: z.infer<(typeof schemas)[K]> }
export const useReport = defineStore('report', () => {
 const data = reactive<Partial<Values>>({})
 const errors = reactive<Partial<Record<keyof Values, string>>>({})
 const busy = ref(false); const updated = ref('')
 let revision = 0
 let activeBoard = 442
 function reset() { revision++; for (const key of Object.keys(data) as (keyof Values)[]) delete data[key]; for (const key of Object.keys(errors) as (keyof Values)[]) delete errors[key]; updated.value = '' }
 async function refresh(boardId = activeBoard) {
  if (busy.value && boardId === activeBoard) return
  if (boardId !== activeBoard) { reset(); activeBoard = boardId }
  busy.value = true; const version = revision
  try {
   await Promise.all((Object.keys(schemas) as (keyof Values)[]).map(async key => {
    try {
     const parsed = schemas[key].parse(await readReport(boardId, key))
     if (version !== revision) return
     Object.assign(data, { [key]: parsed }); delete errors[key]
    } catch (e) { if (version === revision) { delete data[key]; errors[key] = e instanceof Error ? e.message : '请求失败' } }
   }))
   if (version === revision) updated.value = new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false })
  } finally { if (version === revision) busy.value = false }
 }
 return { data, errors, busy, updated, refresh, reset }
})

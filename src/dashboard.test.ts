import { describe, it, expect, vi, afterEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { dashboardRange, dashboardFilterSchema, andonStates } from '@contracts/dashboard'
import { useReport } from './stores'

afterEach(() => vi.unstubAllGlobals())
describe('部门看板日期范围', () => {
 it('按北京时间计算今日、本周（周一开始）、本月至今', () => {
  const now = new Date('2026-11-30T16:30:00Z')
  expect(dashboardRange('today', now)).toEqual({ startDate: '2026-12-01', endDate: '2026-12-01' })
  expect(dashboardRange('week', now)).toEqual({ startDate: '2026-11-30', endDate: '2026-12-01' })
  expect(dashboardRange('month', now)).toEqual({ startDate: '2026-12-01', endDate: '2026-12-01' })
  expect(dashboardRange('week', new Date('2026-12-06T04:00:00Z')).startDate).toBe('2026-11-30')
 })
 it('近7日与近一月分别为含今天的最近7天、30天，支持跨年和闰年', () => {
  const now = new Date('2026-12-01T04:00:00Z')
  expect(dashboardRange('last7', now)).toEqual({ startDate: '2026-11-25', endDate: '2026-12-01' })
  expect(dashboardRange('last30', now)).toEqual({ startDate: '2026-11-02', endDate: '2026-12-01' })
  expect(dashboardRange('last30', new Date('2026-01-10T04:00:00Z'))).toEqual({ startDate: '2025-12-12', endDate: '2026-01-10' })
  expect(dashboardRange('last30', new Date('2024-03-01T04:00:00Z'))).toEqual({ startDate: '2024-02-01', endDate: '2024-03-01' })
 })
 it('拒绝非法日期、反向区间及过大范围', () => {
  for (const filter of [
   { startDate: '2026-02-30', endDate: '2026-03-01' },
   { startDate: '2026-12-02', endDate: '2026-12-01' },
   { startDate: '2024-01-01', endDate: '2026-12-01' },
  ]) expect(dashboardFilterSchema.safeParse(filter).success).toBe(false)
 })
 it('所有显示数据传递相同区间，快速切换时忽略旧请求', async () => {
  setActivePinia(createPinia())
  const pending: (() => void)[] = []
  const fetcher = vi.fn((input: string) => new Promise<Response>(resolve => {
   const url = new URL(input, 'http://localhost')
   const method = url.pathname.split('/').at(-1)
   const result = method === 'WorkOrderCountData' ? {WorkOrderCount: 7} : method === 'PlanAchievedData' ? [{ThisDay: url.searchParams.get('startDate'), PlanQty: 100, ActualQty: url.searchParams.get('startDate') === '2026-12-01' ? 80 : 20, OkQty:0,NgQty:0,ReworkQty:0,DayAchievedRate:80,NgQtyRate:0}]
    : method === 'AndonManagementData' ? { TotalCount: 0, StatusCounts: andonStates.map(state => ({...state, Count: 0})) } : []
   pending.push(() => resolve(new Response(JSON.stringify({ Result: result }))))
  }))
  vi.stubGlobal('fetch', fetcher)
  const store = useReport()
  const old = store.refresh(442, { startDate: '2026-11-30', endDate: '2026-12-01' })
  const current = store.refresh(442, { startDate: '2026-12-01', endDate: '2026-12-01' })
  expect(fetcher).toHaveBeenCalledTimes(8)
  expect(fetcher.mock.calls.some(([input]) => input.includes('/MonthAchievedRate'))).toBe(false)
  for (const [input] of fetcher.mock.calls.slice(4)) {
   const url = new URL(input, 'http://localhost')
   expect(url.searchParams.get('startDate')).toBe('2026-12-01')
   expect(url.searchParams.get('endDate')).toBe('2026-12-01')
  }
  pending.slice(4).forEach(resolve => resolve()); await current
  expect(store.data.MonthAchievedRate?.MouthAchievedRate).toBe(80)
  pending.slice(0, 4).forEach(resolve => resolve()); await old
  expect(store.data.MonthAchievedRate?.MouthAchievedRate).toBe(80)
  expect(store.busy).toBe(false)
 })
})

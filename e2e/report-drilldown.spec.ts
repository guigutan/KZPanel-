import { test, expect } from '@playwright/test'
import { andonStates, dashboardRange, dailyMetrics, dailyMetricTitles } from '../../KZPanel‌API/packages/contracts/dashboard'

test('每日五项数量打开明细，支持分页；40种缺陷标签跨页配色不同', async ({ page }) => {
 const date = dashboardRange('today').startDate
 const requests: URL[] = []
 const quantities = { PlanQty: 100, ActualQty: 80, OkQty: 70, NgQty: 5, ReworkQty: 5 }
 await page.route('**/public-reports/**', async route => {
  const url = new URL(route.request().url()); requests.push(url)
  const method = url.pathname.split('/').at(-1)
  const result = method === 'WorkOrderCountData' ? {WorkOrderCount:7} : method === 'daily-details' ? {
   TotalCount: 21, TotalQty: quantities[url.searchParams.get('metric') as keyof typeof quantities],
   Rows: [{ Id: url.searchParams.get('page'), FactoryCode: '2810', WorkOrderNo: 'WO-DEMO', TaskNo: 'TASK-DEMO', ProductCode: 'P001', OldItemCode: null, ProcessCode: '成品包装', ResourceName: '产线1', Time: date+' 08:00:00', ReporterName: '张工', Qty: 5 }],
  } : method === 'MonthAchievedRate' ? { MouthAchievedRate: 80 }
   : method === 'PlanAchievedData' ? [{ ThisDay: date, ...quantities, DayAchievedRate: 80, NgQtyRate: 0 }]
   : method === 'AndonManagementData' ? { TotalCount: 0, StatusCounts: andonStates.map(state => ({...state, Count: 0})) }
   : Array.from({length:40}, (_,i) => ({Code: 'D'+i, Description: `外观不良（缺陷分类${i+1}）`, DefectQTY:40-i, DefectRate:i+1}))
  await route.fulfill({ json: { Result: result } })
 })
 await page.goto('/reports/442')
 await expect(page.getByRole('heading', {name: '每日产量明细', exact: true})).toHaveCount(0)
 for (const metric of dailyMetrics) {
  await page.getByRole('button', {name: `${date} ${dailyMetricTitles[metric]}明细`, exact: true}).click()
  const drawer = page.locator('.daily-detail-drawer:visible')
  await expect(drawer).toContainText('WO-DEMO')
  expect(requests.at(-1)?.searchParams.get('metric')).toBe(metric)
  expect(requests.at(-1)?.searchParams.get('date')).toBe(date)
  await drawer.locator('.btn-next').click()
  await expect.poll(() => requests.at(-1)?.searchParams.get('page')).toBe('2')
  await expect(drawer).toContainText('WO-DEMO')
  await drawer.locator('.el-drawer__close-btn').click()
  await expect(drawer).toHaveCount(0)
 }
 await page.getByRole('tab', {name:'质量缺陷分布明细', exact:true}).click()
 await expect(page.locator('.quality-summary .summary-copy > strong')).toHaveText('820')
 await expect(page.locator('.quality-pie path[data-defect-name]')).toHaveCount(40)
 const pieBox = await page.locator('.quality-pie').boundingBox()
 expect(pieBox!.width).toBeGreaterThan(95)
 const slice = page.locator('.quality-pie path[data-defect-name]').first()
 await slice.focus()
 await expect(page.getByRole('tooltip')).toContainText('缺陷数量：40')
 await expect(page.getByRole('tooltip')).toContainText('占比：4.88%')
 await page.mouse.move(pieBox!.x + pieBox!.width * 0.55, pieBox!.y + pieBox!.height * 0.05)
 await expect(page.getByRole('tooltip')).toBeVisible()
 await page.mouse.move(0,0)
 const styles: string[] = []
 for (let i=0;i<4;i++) {
  const pane = page.locator('.el-tab-pane:visible')
  await expect(pane.locator('.defect-tag')).toHaveCount(10)
  styles.push(...await pane.locator('.defect-tag').evaluateAll(tags => tags.map(tag => tag.getAttribute('style') ?? '')))
  expect(await page.evaluate(() => {
   const segments = new Map(Array.from(document.querySelectorAll('.quality-pie path[data-defect-name]')).map(circle => [circle.getAttribute('data-defect-name'), getComputedStyle(circle).fill]))
   return Array.from(document.querySelectorAll('.defect-tag')).every(tag => segments.get(tag.textContent?.trim() ?? '') === getComputedStyle(tag).color)
  })).toBe(true)
  if (i < 3) await pane.locator('.btn-next').click()
 }
 expect(new Set(styles).size).toBe(40)
 await page.evaluate(() => window.scrollTo(0,0))
 await page.screenshot({path:'test-results/defect-tags.png',fullPage:true,animations:'disabled'})
})

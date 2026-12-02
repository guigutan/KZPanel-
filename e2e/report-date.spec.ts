import { test, expect } from '@playwright/test'
import { andonStates, dashboardRange } from '../../KZPanel‌API/packages/contracts/dashboard'

test('部门看板日期切换统一请求并更新明细', async ({ page }) => {
 const requests: URL[] = []
 await page.route('**/public-reports/**', async route => {
  const url = new URL(route.request().url()); requests.push(url)
  const method = url.pathname.split('/').at(-1)
  const date = url.searchParams.get('startDate')!
  const result = method === 'MonthAchievedRate' ? { MouthAchievedRate: 80 }
   : method === 'AndonManagementData' ? { TotalCount: 15, StatusCounts: andonStates.map((state,index) => ({...state, Count: index+1})) }
   : method === 'PlanAchievedData' ? [{ ThisDay: date, PlanQty: 100, ActualQty: 80, OkQty: 80, NgQty: 0, ReworkQty: 0, DayAchievedRate: 80, NgQtyRate: 0 }] : [{ Code: '000', Description: '待处理未判定', DefectQTY: 12, DefectRate: 100 }]
  await route.fulfill({ json: { Result: result } })
 })
 await page.goto('/reports/442')
 await expect(page.getByRole('radio', { name: '近7日', exact: true })).toBeChecked()
 await expect(page.locator('.el-tab-pane:visible .el-table__body-wrapper tbody tr')).toHaveCount(1)
 expect(requests.every(url => url.searchParams.get('startDate') === dashboardRange('last7').startDate && url.searchParams.get('endDate') === dashboardRange('last7').endDate)).toBe(true)
 await expect(page.getByText('运营总览', { exact: true })).toHaveCount(0)
 for (const [label, period] of [['本周', 'week'], ['今日', 'today'], ['近7日', 'last7'], ['近一月', 'last30'], ['本月', 'month']] as const) {
  const before = requests.length
  await page.locator('.el-radio-button').filter({ hasText: label }).click()
  await expect.poll(() => requests.length).toBe(before + 3)
  const range = dashboardRange(period)
  for (const url of requests.slice(before)) {
   expect(url.searchParams.get('startDate')).toBe(range.startDate)
   expect(url.searchParams.get('endDate')).toBe(range.endDate)
  }
  await expect(page.locator('.report-date-range')).toHaveText(`${range.startDate} 至 ${range.endDate}`)
 }
 await expect(page.getByRole('button', { name: '刷新数据' })).not.toHaveClass(/is-loading/)
 await page.locator('.el-radio-button').filter({ hasText: '自定义' }).click()
 const month = dashboardRange().startDate.slice(0, 8)
 const startInput = page.getByRole('combobox', {name: '自定义开始日期'})
 const endInput = page.getByRole('combobox', {name: '自定义结束日期'})
 await startInput.fill((month+'02').replaceAll('-', '/'))
 await startInput.press('Enter')
 await expect(page.getByRole('alert')).toContainText('开始日期不能晚于结束日期')
 const beforeCustom = requests.length
 await endInput.fill((month+'05').replaceAll('-', '/'))
 await endInput.press('Enter')
 await expect.poll(() => requests.length).toBe(beforeCustom + 3)
 for (const url of requests.slice(beforeCustom)) {
  expect(url.searchParams.get('startDate')).toBe(month + '02')
  expect(url.searchParams.get('endDate')).toBe(month + '05')
 }
 await page.getByRole('tab', {name: '质量缺陷分布明细', exact: true}).click()
 await expect(page.locator('.el-tab-pane:visible')).toContainText('可疑品未判定')
 await expect(page.locator('.el-tab-pane:visible').getByText('000000',{exact:true})).toHaveCount(1)
 await expect(page.locator('.quality-pie path[data-defect-name="可疑品未判定"]')).toHaveCount(1)
 await expect(page.getByRole('button', {name: '导出明细'})).toBeEnabled()
 await page.getByRole('tab', {name: '安灯管理明细', exact: true}).click()
 await expect(page.locator('.el-tab-pane:visible .el-table__body-wrapper tbody tr')).toHaveCount(5)
 await expect(page.locator('.el-tab-pane:visible')).toContainText('待验证')
 await expect(page.locator('.el-tab-pane:visible')).toContainText('已关闭')
 await expect(page.locator('.el-tab-pane:visible')).toContainText('取消')
 await expect(page.locator('.el-tab-pane:visible .andon-total')).toContainText('15')
 await page.getByRole('tab', {name: '每日产量明细', exact: true}).click()
 await expect(page.locator('.el-tab-pane:visible')).toContainText('每日计划与实际产量')
 await expect(page.locator('.data-note')).toHaveCount(0)
 await expect(page.getByText('数据范围：', {exact: false})).toHaveCount(0)
 for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 1000 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: `test-results/report-compact-${width}.png`, fullPage: true, animations: 'disabled' })
 }
 await page.screenshot({ path: 'test-results/report-date-mobile.png', fullPage: true, animations: 'disabled' })
})

import { test,expect } from '@playwright/test'
import { metrics, metricTitles } from '../src/production'
test('生产报表12项明细、分页与三端布局（契约数据）',async({page})=>{
 let last:URL|undefined
 await page.route('**/public-production/**',route=>{
  const url=new URL(route.request().url());last=url
  if(url.pathname.endsWith('/summary'))return route.fulfill({json:{Result:{Summary:Object.fromEntries(metrics.map((m,i)=>[m,10000+i*1500]))}}})
  return route.fulfill({json:{Result:{Details:{TotalCount:40,Rows:[{Id:'1',WorkOrderNo:'TEST-WO',ProductCode:'TEST-PRODUCT',TaskNo:'TEST-TASK',ProcessCode:'测试工序',PlanQty:100,TaskQty:100,DispatchQty:80,ReportedQty:60,OkQty:55,NgQty:5,UnreportedQty:40,ProcessQty:100,ScheduledQty:70,UnscheduledQty:30,ReworkQty:2,SuspectQty:1}]}}}})
 })
 await page.goto('/production/summary');await expect(page.locator('.metric-card')).toHaveCount(12)
 await expect(page.getByRole('tab',{name:'图表分析'})).toHaveAttribute('aria-selected','true')
 await expect(page.locator('#production-charts-panel .chart')).toHaveCount(4)
 await expect(page.getByText('当前页数量分布',{exact:true})).toHaveCount(0)
 for(const [i,m] of metrics.entries()){await page.locator('.metric-card').nth(i).click();await expect(page.locator('.el-table__body-wrapper tbody tr')).toHaveCount(1);expect(last?.searchParams.get('Metric')).toBe(m);await expect(page.getByRole('tab',{name:metricTitles[m]+'明细',exact:true})).toHaveAttribute('aria-selected','true')}
 await page.getByRole('button',{name:'Next page'}).click();await expect.poll(()=>last?.searchParams.get('PageNumber')).toBe('2')
 for(const [name,width,height] of [['desktop',1440,1100],['tablet',820,1180],['mobile',390,844]] as const){await page.setViewportSize({width,height});await page.waitForTimeout(250);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();await page.screenshot({path:`test-results/production-${name}.png`,fullPage:true})}
})
test('真实代理拒绝非法工厂',async({request})=>{const response=await request.get('/public-production/summary?FactoryCode=9999');expect(response.status()).toBe(400)})

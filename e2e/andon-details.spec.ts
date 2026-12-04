import {test,expect} from '@playwright/test'
import {andonStates,dashboardRange} from '../../KZPanel‌API/packages/contracts/dashboard'

test('安灯卡片不显示百分比，四状态和总数均可查询分页详情',async({page})=>{
 const detailRequests:URL[]=[]
 await page.route('**/public-reports/**',async route=>{
  const url=new URL(route.request().url());const method=url.pathname.split('/').at(-1)
  const state=Number(url.searchParams.get('state')??40)
  const result=method==='WorkOrderCountData'?{WorkOrderCount:7}:method==='andon-details'?{
   TotalCount:21,Rows:[{Id:url.searchParams.get('page'),FactoryCode:'2810',Code:'AD-DEMO',State:state,StateName:andonStates.find(s=>s.State===state)!.StateName,TypeName:'设备异常',CreatedTime:dashboardRange().startDate+' 08:00:00',TriggerTime:null,ResourceName:'产线1',Department:'设备部',ProblemDesc:'示例问题'}],
  }:method==='AndonManagementData'?{TotalCount:84,StatusCounts:andonStates.map(s=>({...s,Count:21}))}:[]
  if(method==='andon-details')detailRequests.push(url)
  await route.fulfill({json:{Result:result}})
 })
 await page.goto('/reports/442')
 await expect(page.locator('.andon-summary')).not.toContainText('%')
 const pieSize=(await page.locator('.quality-pie').boundingBox())!.width
 const andonSize=(await page.locator('.andon-summary .andon-chart').boundingBox())!.width
 const achievementSize=(await page.locator('.monthly-progress .el-progress-circle').boundingBox())!.width
 expect(andonSize).toBeCloseTo(pieSize,0)
 expect(achievementSize).toBeCloseTo(andonSize,0)
 const captionSize=await page.locator('.quality-summary .quality-center span').evaluate(el=>getComputedStyle(el).fontSize)
 await expect(page.locator('.andon-chart .quality-center span')).toHaveCSS('font-size',captionSize)
 await page.locator('.andon-chart path[data-state-name]').first().focus()
 await expect(page.getByRole('tooltip')).toContainText('待响应')
 await expect(page.getByRole('tooltip')).toContainText('数量：21')
 await expect(page.getByRole('tooltip')).toContainText('25.00%')
 const ringBox=(await page.locator('.andon-chart').boundingBox())!
 await page.mouse.move(ringBox.x+ringBox.width*0.55,ringBox.y+ringBox.height*0.05)
 await expect(page.getByRole('tooltip')).toBeVisible()
 await page.mouse.move(0,0)
 await page.getByRole('tab',{name:'安灯管理明细',exact:true}).click()
 await expect(page.locator('.el-tab-pane:visible').getByRole('columnheader',{name:'占比',exact:true})).toHaveCount(1)
 await expect(page.locator('.el-tab-pane:visible').getByText('25.00%',{exact:true})).toHaveCount(4)
 for(const state of andonStates){
  await page.locator('.el-tab-pane:visible').getByRole('button',{name:'安灯'+state.StateName+'详情'}).click()
  const drawer=page.locator('.andon-detail-drawer:visible')
  await expect(drawer).toContainText('AD-DEMO')
  expect(detailRequests.at(-1)?.searchParams.get('state')).toBe(String(state.State))
  expect(detailRequests.at(-1)?.searchParams.get('startDate')).toBe(dashboardRange('last7').startDate)
  await drawer.locator('.btn-next').click()
  await expect.poll(()=>detailRequests.at(-1)?.searchParams.get('page')).toBe('2')
  await expect(drawer).toContainText('AD-DEMO')
  await drawer.locator('.el-drawer__close-btn').click()
 }
 await page.getByRole('button',{name:'安灯总数详情',exact:true}).click()
 await expect(page.locator('.andon-detail-drawer:visible')).toContainText('AD-DEMO')
 expect(detailRequests.at(-1)?.searchParams.has('state')).toBe(false)
 await page.screenshot({path:'test-results/andon-details.png',fullPage:true,animations:'disabled'})
})

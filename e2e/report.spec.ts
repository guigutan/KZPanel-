import { test, expect } from '@playwright/test'
import { boards } from '../src/catalog'
test('11个公开看板无需登录并支持直接链接',async({page})=>{
 test.setTimeout(180000)
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 for(const board of boards){
  await page.goto(`/reports/${board.id}`)
  await expect(page.locator('.department-select .el-select')).toContainText(board.name)
  await expect(page.getByRole('button',{name:'刷新数据'})).not.toHaveClass(/is-loading/,{timeout:60000})
  await expect(page.locator('.el-alert--error')).toHaveCount(0)
  await expect(page.getByPlaceholder('请输入密码')).toHaveCount(0)
  expect(await page.evaluate(()=>sessionStorage.getItem('kz-ticket'))).toBeNull()
 }
 for(const [name,width,height] of [['desktop',1440,1100],['tablet',820,1180],['mobile',390,844]] as const){
  await page.setViewportSize({width,height});await page.waitForTimeout(250)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy()
  await page.screenshot({path:`test-results/public-${name}.png`,fullPage:true})
 }
 await expect(page.getByRole('button',{name:'运营总览'})).toHaveCount(0)
 await page.locator('.el-radio-button').filter({hasText:'今日'}).click()
 await expect(page.locator('.el-tab-pane:visible .el-table__body-wrapper tbody tr')).toHaveCount(1)
 expect(errors).toEqual([])
 const denied=await page.request.get('/public-reports/442/Login');expect(denied.status()).toBe(404)
 const body=await(await page.request.get('/public-reports/442/WorkSafetyDay')).text();expect(body).not.toContain('Ticket')
})

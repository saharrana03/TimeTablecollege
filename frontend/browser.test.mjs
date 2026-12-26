import {createRequire} from 'node:module'
import {createServer} from 'node:http'
import assert from 'node:assert/strict'
import {build} from 'vite'
import {once} from 'node:events'
import {Buffer} from 'node:buffer'
import process from 'node:process'

const {chromium} = createRequire(import.meta.url)('playwright-core')
const {output} = await build({mode:'demo',build:{write:false},logLevel:'error'})
const server = createServer((req,res) => {
  const name = req.url === '/' ? 'index.html' : req.url.slice(1)
  const file = output.find(asset => asset.fileName === name)
  if (!file) return res.writeHead(404).end()
  res.setHeader('Content-Type',name.endsWith('.js') ? 'text/javascript' :
    name.endsWith('.css') ? 'text/css' : 'text/html;charset=utf-8')
  res.end(file.code ?? file.source)
}).listen(0,'127.0.0.1')
await once(server,'listening')
let browser
try {
  browser = await chromium.launch({executablePath:process.env.CHROME_BIN,chromiumSandbox:true})
  const page = await browser.newPage({viewport:{width:1360,height:890}})
  page.setDefaultTimeout(4500)
  const errors = []
  page.on('pageerror',error => errors.push(error.message))
  page.on('dialog', dialog => dialog.accept())
  await page.goto('http://127.0.0.1:'+server.address().port)
  const button = name => page.getByRole('button',{name,exact:true})
  const rows = () => page.evaluate(() => JSON.parse(localStorage.getItem('timetable.demo.v1')))
  await button('Timeline').click()
  const item = page.locator('.lane button').filter({hasText:'Algorithms'})
  const fri = page.locator('.tracks').nth(4)
  // Keep both rows visible so Chrome need not scroll mid-drag.
  await page.locator('.axis-scroll').evaluate(el => el.scrollIntoView({block:'center'}))
  await item.dragTo(fri,{targetPosition:{x:165,y:30}})
  assert.equal(await page.locator('[name=day]').inputValue(),'Fri','Drop should stage Friday before saving')
  await button('Save changes').click()
  assert.equal((await rows())[0].day,'Fri')
  await button('Undo last change').click()
  assert.equal((await rows())[0].day,'Mon')
  await button('Week').click()
  await page.getByLabel('Entry type').selectOption('block')
  await page.locator('[name=teacher]').fill('Faculty A')
  await page.locator('[name=start]').fill('10:00')
  await page.locator('[name=end]').fill('11:00')
  await button('Block time').click()
  await page.getByText('Try 10:30',{exact:false}).click()
  await button('Block time').click()
  assert.equal((await rows())[4].unavailable,true)
  await page.reload()
  await page.getByText('Unavailable',{exact:true}).waitFor()
  await page.locator('input[type=file]').setInputFiles({name:'invalid.csv',mimeType:'text/csv',buffer:Buffer.from('bad')})
  await page.getByText(/Expected columns/).waitFor()
  assert.equal((await rows()).length,5)
  await page.locator('input[type=file]').setInputFiles({name:'week.csv',mimeType:'text/csv',buffer:Buffer.from('course,teacher,room,day,start,end\nMath,Jo,X,Wed,08:00,09:00')})
  await page.getByText('Math',{exact:true}).waitFor()
  assert.equal((await rows()).length,1)
  await page.setViewportSize({width:375,height:800})
  for (const name of ['Week','Timeline']) {
    await button(name).click()
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
  }
  assert.deepEqual(errors,[])
  console.log('Browser smoke tests passed')
} catch (error) {
  const message = String(error.message).split('\n')[0].replaceAll('%','%25').replaceAll('\r','%0D')
  if (process.env.GITHUB_ACTIONS) console.error('::error::Planner browser test: ' + message)
  throw error
} finally {
  await browser?.close()
  server.close()
}

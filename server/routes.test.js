const test = require('node:test')
const assert = require('node:assert/strict')
const express = require('express')
const {randomBytes} = require('node:crypto')
const {generate_token} = require('./utils/token')

test('route access, validation and upload rejection without MongoDB',async t=>{
  process.env.JWT_SECRET_KEY = randomBytes(32).toString('hex')
  const app = express()
  app.use(express.json())
  app.use('/chart',require('./routes/charts.routes'))
  app.use('/timetable',require('./routes/timetable.routes'))
  const server = app.listen(0,'127.0.0.1')
  t.after(()=>server.close())
  await require('node:events').once(server,'listening')
  const url = 'http://127.0.0.1:'+server.address().port
  assert.equal((await fetch(url+'/chart/workload')).status,401)
  const headers = {token:await generate_token('a'.repeat(24))}
  assert.equal((await fetch(url+'/timetable/generate',{method:'POST',headers})).status,400)
  const body = new FormData()
  body.append('file',new Blob(['sample']),'sample.txt')
  assert.equal((await fetch(url+'/chart/draw-graphs',{method:'POST',headers,body})).status,400)
})

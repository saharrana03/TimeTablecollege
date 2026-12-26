const test = require('node:test')
const assert = require('node:assert/strict')
const express = require('express')
const {once} = require('node:events')
const mongoose = require('mongoose')
const {generate_token} = require('./utils/token')
const plannerRoutes = require('./routes/planner.routes')

test('planner API: authentication, isolation, conflicting saves and validation', async t => {
  process.env.JWT_SECRET_KEY = require('node:crypto').randomBytes(32).toString('hex')
  const plans = new Map()
  const memory = {
    findById: id => plans.get(id),
    create(plan) {
      if (plans.has(plan._id)) throw Object.assign(new Error(), {code:11000})
      plans.set(plan._id,plan)
      return plan
    },
    findOneAndUpdate({_id,revision}, update) {
      const plan = plans.get(_id)
      if (plan?.revision !== revision) return null
      plan.rows = update.$set.rows
      plan.revision += update.$inc.revision
      return plan
    },
  }
  if (process.env.CI_PLANNER_MONGO) {
    await mongoose.connect('mongodb://127.0.0.1:27017/planner_ci')
    t.after(() => mongoose.disconnect())
  }
  const store = process.env.CI_PLANNER_MONGO ? undefined : memory
  const app = express().use(express.json(), plannerRoutes(store))
  const server = app.listen(0,'127.0.0.1')
  t.after(() => server.close())
  await once(server,'listening')
  const url = 'http://127.0.0.1:' + server.address().port
  const user = () => generate_token(new mongoose.Types.ObjectId().toString())
  const a = await user(), b = await user()
  const request = (token,body) => fetch(url,{
    method:body ? 'PUT':'GET',headers:{token,'Content-Type':'application/json'},body:JSON.stringify(body)
  })
  const {samples} = await import('../frontend/src/planner/schedule.js')
  const plan = {revision:0,rows:samples}
  assert.equal((await request('')).status,401)
  assert.equal((await request(a,{...plan,rows:[...samples,...samples]})).status,400)
  const concurrent = await Promise.all([request(a,plan),request(a,plan)])
  assert.deepEqual(concurrent.map(r => r.status).sort(),[200,409])
  assert.deepEqual(await (await request(b)).json(),{revision:0,rows:[]})
  assert.equal((await request(b,{revision:1,rows:[]})).status,409)
  assert.deepEqual(await (await request(a)).json(),{revision:1,rows:samples})
  assert.deepEqual(await (await request(a,{revision:1,rows:[]})).json(),{revision:2})
  assert.equal((await request(a,{revision:1,rows:samples})).status,409)
})

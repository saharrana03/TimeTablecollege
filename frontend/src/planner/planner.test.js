import {test} from 'node:test'
import assert from 'node:assert/strict'
import {importCsv,exportCsv} from './csv.js'
import {samples, moveTo, planChange, weeklyStats, validateRows} from './schedule.js'

const block = {...samples[0],course:'Unavailable', room:'',unavailable:true}

test('availability blocks reserve a teacher but no room or teaching minutes', () => {
  const conflict = planChange([block],{...samples[0],teacher:' FACULTY  A '})
  assert.deepEqual(conflict.suggestion,{start:'10:30',end:'12:00'})
  assert.equal(planChange([block],{...block,teacher:'B'}).rows.length,2)
  assert.deepEqual(weeklyStats([block]),weeklyStats([]))
  assert.throws(() => validateRows([{...block,room:'R'}]))
})

test('drag preserves duration, rejects overnight moves and does not change originals', () => {
  const slot = samples[0]
  assert.deepEqual(moveTo(slot,'Fri',615),{...slot,day:'Fri',start:'10:15',end:'11:45'})
  assert.equal(moveTo(slot,'Mon',1350),null)
  assert.equal(moveTo(slot,'Sun',540),null)
  assert.equal(slot.day,'Mon')
})

test('CSV round trip preserves quotes, commas, blocks and neutralises formula prefixes', () => {
  const rows = [block,{...samples[1],course:'=1+1',teacher:'A, "B"',room:"'Room"}]
  const text = exportCsv(rows)
  assert.ok(text.includes("'=1+1"))
  assert.deepEqual(importCsv('\uFEFF'+text),rows)
})

test('CSV rejects malformed, conflicting or oversized schedules before replacement', () => {
  for (const raw of ['bad',exportCsv([]),exportCsv([...samples,...samples]),exportCsv(samples)+'\n"oops','x'.repeat(256001)])
    assert.throws(() => importCsv(raw))
  assert.throws(() => validateRows([{...samples[0],unexpected:1}]))
})

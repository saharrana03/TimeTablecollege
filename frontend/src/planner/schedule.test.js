import {test} from 'node:test'
import assert from 'node:assert/strict'
import {weekView,weeklyStats,nextOpening,planChange,problem,workload,samples,restore} from './schedule.js'
import preview from '../../../server/utils/preview.js'

const check = changes => problem(samples,{...samples[0],...changes})
test('adjacent periods can share a room',()=>assert.equal(check({start:'10:30',end:'11:00'}),''))
test('room collision even with case and space differences',()=>assert.match(check({room:' b12 ',teacher:'C'}),/room/))
test('teacher overlap across rooms',()=>assert.match(check({room:'C',start:'08:00',end:'09:01'}),/teacher/))
test('different day allowed',()=>assert.equal(check({day:'Fri'}),''))
test('zero duration and invalid clock rejected',()=>{for(const end of ['09:00','08:00','29:00']) assert.ok(check({end}))})
test('invalid saved data rejected',()=>{for(const s of ['null','[{}]','bad',JSON.stringify([...samples,...samples])]) assert.throws(()=>restore(s))})
test('weekly minutes use normalised teacher labels',()=>assert.equal(workload([...samples,{...samples[0],teacher:'  faculty a '}])[0].minutes,270))
test('practical cannot cross Friday break',()=>{
 const staff={name:'A',practical:[1],freeSlots:[4,5].map(slotNumber=>({day:'Friday',slotNumber}))}
 const result=preview([], [{_id:1,name:'Lab'}],[staff])
 assert.equal(result.unplaced[0].remaining,2)
 assert.equal(result.schedule[4].slots[4].subject,'Break')
})
test('assigned teacher receives consecutive lab slots',()=>{
 const staff={name:'A',practical:[1],freeSlots:[2,3].map(slotNumber=>({day:'Monday',slotNumber}))}
 const result=preview([], [{_id:1,name:'Lab'}],[staff])
 assert.deepEqual(result.unplaced,[])
 assert.deepEqual(result.schedule[0].slots.slice(1,3).map(s=>s.teacher),['A','A'])
})
test('theory returns exact unmet demand',()=>{
 const result=preview([{_id:1,name:'Web'}],[],[{name:'B',Theory:[1],freeSlots:[{day:'Monday',slotNumber:1}]}])
 assert.equal(result.unplaced[0].remaining,2)
 assert.ok(result.schedule.every(day=>day.slots.length===6))
})

test('editing skips itself, preserves the other entries and updates workload', () => {
  const before = structuredClone(samples)
  const updated = {...samples[0], end:'10:00'}
  const result = planChange(samples, updated, samples[0])
  assert.deepEqual(result.rows, [updated, ...samples.slice(1)])
  assert.equal(workload(result.rows).find(t => t.name === 'Faculty A').minutes, 150)
  assert.deepEqual(samples, before)
})

test('rejected edit keeps the old class and offers a time without committing it', () => {
  const original = samples[2]
  const move = {...original, day:'Mon'}
  const result = planChange(samples, move, original)
  assert.match(result.error, /teacher and room/)
  assert.equal(result.rows, undefined)
  assert.equal(original.day, 'Tue')
  assert.deepEqual(result.suggestion, {start:'10:30', end:'12:00'})
  const saved = planChange(samples, {...move, ...result.suggestion}, original)
  assert.deepEqual(restore(JSON.stringify(saved.rows)), saved.rows)
})

test('suggestions chain room and teacher conflicts in chronological order', () => {
  const slot = {...samples[0], teacher:' faculty B ', start:'10:00', end:'11:00'}
  assert.deepEqual(nextOpening([...samples].reverse(), slot), {start:'13:00',end:'14:00'})
})

test('a gap that fits exactly is valid', () => {
  const slot = {...samples[0], teacher:'Faculty B', start:'10:00', end:'10:30'}
  assert.deepEqual(nextOpening(samples, slot), {start:'10:30',end:'11:00'})
})

test('no suggestion for a malformed interval or a finish at midnight', () => {
  const late = {...samples[0], start:'22:00', end:'23:00'}
  assert.equal(nextOpening([late], late), null)
  assert.equal(nextOpening(samples, {...late, end:'21:00'}), null)
})

test('full schedules allow replacement but reject new entries and stale edits', () => {
  const full = Array.from({length:200}, (_,i) => ({...samples[0], teacher:'T'+i, room:'R'+i}))
  assert.equal(planChange(full, {...full[9]}, full[9]).rows.length, 200)
  assert.ok(planChange(full, samples[0]).error)
  assert.ok(planChange(samples, samples[0], {...samples[0]}).error)
})

test('calendar groups preserve empty days, order and original references for editing', () => {
  const input = [...samples].reverse()
  const week = weekView(input)
  assert.equal(week.length, 6)
  assert.equal(week[0].classes[0], samples[0])
  assert.deepEqual(week[2].classes, [])
  assert.equal(input[0], samples[3])
})

test('search combines day and normalised course, teacher or room text', () => {
  assert.deepEqual(weekView(samples, 'Mon', ' LAB  2 ')[0].classes, [samples[1]])
  assert.deepEqual(weekView(samples, 'Tue', 'data')[0].classes, [samples[2]])
  assert.deepEqual(weekView(samples, 'Tue', 'Faculty B')[0].classes, [])
})

test('full week summary counts teaching minutes and unique normalised resources', () => {
  const plan = [...samples, {...samples[0], day:'Fri', teacher:'faculty  a', room:' b12 '}]
  const stats = weeklyStats(plan)
  assert.equal(stats.minutes, 450)
  assert.equal(stats.rooms, 2)
  assert.equal(stats.teachers.length, 2)
  assert.deepEqual(weeklyStats([]), {teachers:[], minutes:0, rooms:0})
})

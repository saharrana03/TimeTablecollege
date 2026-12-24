import {test} from 'node:test'
import assert from 'node:assert/strict'
import {problem,workload,samples,restore} from './schedule.js'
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

export const days = ['Mon','Tue','Wed','Thu','Fri','Sat']
export const fields = ['course','teacher','room','day','start','end']
export const samples = [
  ['Algorithms','Faculty A','B12','Mon','09:00','10:30'],
  ['Robotics','Faculty B','Lab 2','Mon','11:00','13:00'],
  ['Databases','Faculty A','B12','Tue','10:00','11:30'],
  ['Control systems','Faculty B','Lab 2','Thu','14:00','15:00']
].map(row => Object.fromEntries(fields.map((key,i) => [key,row[i]])))

const key = s => s.trim().replace(/\s+/g,' ').toLowerCase()
const clock = /^([01]\d|2[0-3]):[0-5]\d$/

export function problem(rows, slot) {
  if (!fields.every(f => typeof slot[f] === 'string' && key(slot[f]) && slot[f].length <= 60))
    return 'Complete each field using up to 60 characters.'
  if (!days.includes(slot.day) || !clock.test(slot.start) || !clock.test(slot.end) || slot.start >= slot.end)
    return 'Choose a valid day and an end time later than the start.'
  for (const other of rows) {
    if (slot.day !== other.day || slot.start >= other.end || other.start >= slot.end) continue
    const shared = ['teacher','room'].filter(f => key(slot[f]) === key(other[f]))
    if (shared.length) return 'Conflict with ' + other.course + ' (' + other.start + '–' + other.end + '). Change the ' + shared.join(' and ') + ' or choose another time.'
  }
  return ''
}

const minutes = time => Number(time.slice(0,2))*60 + Number(time.slice(3))
export function workload(rows) {
  const totals = new Map()
  for (const row of rows) {
    const id = key(row.teacher)
    const entry = totals.get(id) ?? {name:row.teacher, minutes:0}
    entry.minutes += minutes(row.end) - minutes(row.start)
    totals.set(id,entry)
  }
  return [...totals.values()].sort((a,b) => b.minutes-a.minutes)
}

export function restore(raw) {
  const rows = JSON.parse(raw)
  if (!Array.isArray(rows) || rows.length > 200 ||
      rows.some((row,i) => !row || problem(rows.slice(0,i),row))) throw new Error('Invalid schedule')
  return rows
}

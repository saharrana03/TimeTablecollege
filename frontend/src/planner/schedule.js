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

const sharedResources = (slot, other) =>
  ['teacher', 'room'].filter(field => key(slot[field]) && key(slot[field]) === key(other[field]))

export function problem(rows, slot) {
  if (!slot || typeof slot !== 'object' || Object.keys(slot).some(k => !fields.includes(k) && k !== 'unavailable'))
    return 'Unexpected schedule fields.'
  if ('unavailable' in slot && (slot.unavailable !== true || slot.room !== '' || slot.course !== 'Unavailable'))
    return 'Invalid faculty block.'
  const required = slot.unavailable ? fields.filter(f => f !== 'room') : fields
  if (!required.every(f => typeof slot[f] === 'string' && key(slot[f]) && !/[\r\n\0]/.test(slot[f]) && slot[f].length <= 60))
    return 'Complete each field using up to 60 characters.'
  if (!days.includes(slot.day) || !clock.test(slot.start) || !clock.test(slot.end) || slot.start >= slot.end)
    return 'Choose a valid day and an end time later than the start.'
  for (const other of rows) {
    if (slot.day !== other.day || slot.start >= other.end || other.start >= slot.end) continue
    const shared = sharedResources(slot, other)
    if (shared.length) return 'Conflict with ' + other.course + ' (' + other.start + '–' + other.end + '). Change the ' + shared.join(' and ') + ' or choose another time.'
  }
  return ''
}

export const minutes = time => Number(time.slice(0,2))*60 + Number(time.slice(3))
export function workload(rows) {
  const totals = new Map()
  for (const row of rows) {
    if (row.unavailable) continue
    const id = key(row.teacher)
    const entry = totals.get(id) ?? {name:row.teacher, minutes:0}
    entry.minutes += minutes(row.end) - minutes(row.start)
    totals.set(id,entry)
  }
  return [...totals.values()].sort((a,b) => b.minutes-a.minutes)
}

export function restore(raw) {
  return validateRows(JSON.parse(raw))
}

export function validateRows(rows) {
  if (!Array.isArray(rows) || rows.length > 200 ||
      rows.some((row,i) => !row || problem(rows.slice(0,i),row))) throw new Error('Invalid schedule')
  return rows
}

const formatTime = n => [Math.floor(n / 60), n % 60].map(v => String(v).padStart(2, '0')).join(':')

// Scan only the selected day. A booking may start exactly when another ends.
export function nextOpening(rows, slot) {
  if (problem([], slot)) return null
  const duration = minutes(slot.end) - minutes(slot.start)
  let start = minutes(slot.start)
  const busy = rows
    .filter(row => row.day === slot.day && sharedResources(slot, row).length)
    .sort((a, b) => minutes(a.start) - minutes(b.start))

  for (const row of busy) {
    if (start + duration <= minutes(row.start)) break
    start = Math.max(start, minutes(row.end))
  }
  if (start + duration >= 24 * 60) return null
  return { start: formatTime(start), end: formatTime(start + duration) }
}

// The original reference comes from the unmodified plan, never the filtered list index.
export function planChange(rows, slot, original = null) {
  if (original && !rows.includes(original)) return { error: 'Select the class again.' }
  if (!original && rows.length >= 200) return { error: 'Remove a class before adding another.' }
  const others = rows.filter(row => row !== original)
  const error = problem(others, slot)
  if (error) return { error, suggestion: nextOpening(others, slot) }
  return { rows: original ? rows.map(row => row === original ? slot : row) : [...rows, slot] }
}

export function weekView(rows, day = 'All', search = '') {
  const query = key(search)
  const groups = new Map(days.filter(d => day === 'All' || day === d).map(d => [d, []]))
  for (const row of rows) {
    if (!groups.has(row.day)) continue
    if (query && ![row.course, row.teacher, row.room].some(value => key(value).includes(query))) continue
    groups.get(row.day).push(row)
  }
  return Array.from(groups, ([day, classes]) => ({
    day,
    classes: classes.sort((a,b) => a.start.localeCompare(b.start) || a.course.localeCompare(b.course)),
  }))
}

export function weeklyStats(rows) {
  const teachers = workload(rows)
  return {
    teachers,
    minutes: teachers.reduce((sum, t) => sum + t.minutes, 0),
    rooms: new Set(rows.filter(r => !r.unavailable).map(row => key(row.room))).size,
  }
}

export function moveTo(row, day, startMinutes) {
  const end = startMinutes + minutes(row.end) - minutes(row.start)
  if (!days.includes(day) || !Number.isInteger(startMinutes) || startMinutes < 0 || end >= 1440)
    return null
  return {...row, day, start: formatTime(startMinutes), end: formatTime(end)}
}

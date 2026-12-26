import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { days, fields, samples, planChange, weekView, weeklyStats, restore } from './schedule'
import Timeline from './Timeline'
import PlannerTools from './PlannerTools'
import './planner.css'

const duration = n => Math.floor(n / 60) + ' h ' + String(n % 60).padStart(2, '0') + ' min'
const storageKey = 'timetable.demo.v1'
function initial() {
  try {
    const saved = localStorage.getItem(storageKey)
    return { rows: saved === null ? samples : restore(saved) }
  } catch {
    return { rows:samples, warning:'Could not read the saved plan. Showing examples. Saving will replace the previous plan.' }
  }
}

export default function Planner() {
  const [{rows,warning},setPlan] = useState(initial)
  const formRef = useRef(null)
  const [editing, setEditing] = useState(null)
  const [suggestion, setSuggestion] = useState(null)
  const [timeline,setTimeline] = useState(false)
  const [blocked,setBlocked] = useState(false)
  const [busy,setBusy] = useState(false)
  const [day,setDay] = useState('All')
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [previous, setPrevious] = useState(null)
  const week = weekView(rows, day, search)
  const count = week.reduce((sum, group) => sum + group.classes.length, 0)
  const { teachers, minutes, rooms } = weeklyStats(rows)

  function save(next, message, undo = false) {
    setPrevious(undo ? null : rows)
    setSuggestion(null)
    let warning = ''
    try { localStorage.setItem(storageKey,JSON.stringify(next)) }
    catch { warning = 'Storage unavailable. Changes last only until reload.' }
    setPlan({rows:next,warning})
    setNotice(message)
    setError('')
  }

  function resetView() {
    setDay('All')
    setSearch('')
  }

  function restoreSamples() {
    if (!window.confirm('Replace this plan with the sample week?')) return
    save(samples, 'Sample week restored.')
    resetView()
  }

  function clearFeedback() {
    setError('')
    setSuggestion(null)
    setNotice('')
  }

  function edit(row, draft = row) {
    clearFeedback()
    setEditing(row)
    setBlocked(!!draft?.unavailable)
    const inputs = formRef.current.elements
    for (const field of fields) inputs.namedItem(field).value = draft?.[field] ?? (field === 'day' ? days[0] : '')
    inputs.namedItem('teacher').focus()
  }

  function applySuggestion() {
    const inputs = formRef.current.elements
    inputs.namedItem('start').value = suggestion.start
    inputs.namedItem('end').value = suggestion.end
    clearFeedback()
    setNotice('Suggested time filled in. Review and save to confirm.')
    inputs.namedItem('start').focus()
  }

  function submit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const slot = Object.fromEntries(fields.map(f => [f,(values.get(f) || '').trim()]))
    if (blocked) Object.assign(slot,{unavailable:true,course:'Unavailable',room:''})
    const result = planChange(rows, slot, editing)
    if (result.error) {
      setNotice('')
      setError(result.error)
      setSuggestion(result.suggestion)
      return
    }
    setEditing(null)
    save(result.rows, slot.course + (editing ? ' updated.' : ' added.'))
    setSearch('')
    if (day !== 'All') setDay(slot.day)
    setBlocked(false)
    form.reset()
    form.elements.namedItem('teacher').focus()
  }

  return <main className="planner">
    <header>
      <strong>TimeTable <span>/ Sahar Rana</span></strong>
      {import.meta.env.MODE !== 'demo' && <Link to="/login">Campus sign in →</Link>}
    </header>
    <div className="bar">
      <h1>Weekly planner</h1>
      <button onClick={() => window.print()}>Print schedule</button>
    </div>
    <p className="hint">Use fictional data. Changes save in this browser.</p>
    <dl className="stats" aria-label="Full week summary">
      {[['Classes',rows.filter(r => !r.unavailable).length],['Teaching time',duration(minutes)],['Teachers',teachers.length],['Rooms',rooms]].map(([label,value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
    <PlannerTools rows={rows} busy={busy} setBusy={setBusy} editing={!!editing}
      replace={(plan,message) => {save(plan,message);resetView()}} />
    <fieldset disabled={busy} className="workspace">
      <section>
        <div className="bar">
          <div className="actions" role="group" aria-label="Schedule view">
            <button aria-pressed={!timeline} onClick={() => setTimeline(false)}>Week</button>
            <button aria-pressed={timeline} onClick={() => setTimeline(true)}>Timeline</button>
          </div>
          <div className="actions">
            <button disabled={!!editing || !previous} onClick={() => {
              save(previous, 'Last change undone.', true)
              resetView()
            }}>Undo last change</button>
            <button disabled={!!editing} onClick={restoreSamples}>Restore sample</button>
          </div>
        </div>
        <p role="status">{notice} {warning}</p>
        <input type="search" aria-label="Search course, teacher or room" placeholder="Search course, teacher or room"
          value={search} onChange={event => setSearch(event.target.value)} />
        <div className="filters" role="group" aria-label="Filter by day">
          {['All', ...days].map(d =>
            <button key={d} aria-pressed={day === d} onClick={() => setDay(d)}>{d}</button>)}
        </div>
        <div className="bar results">
          <span aria-live="polite">Showing {count} of {rows.length} entries · {day === 'All' ? 'All days' : day}{search && ' · ' + search}</span>
          {(day !== 'All' || search) && <button onClick={resetView}>Clear filters</button>}
        </div>
        {!count && <p className="empty">{rows.length ? 'No matching classes. Try another day or search.' : 'Your week is empty. Add a class to get started.'}</p>}
        {timeline && <Timeline week={week} disabled={!!editing || busy} edit={edit}
          move={(row,draft) => {
            edit(row,draft)
            const result = planChange(rows,draft,row)
            setError(result.error || '')
            setSuggestion(result.suggestion)
          }} />}
        {!timeline && count > 0 && <div className={day === 'All' ? 'calendar' : 'calendar single'}>
          {week.map(group => <div key={group.day} className="day">
            <h3>{group.day} <span>{group.classes.length}</span></h3>
            {!group.classes.length && <p className="hint">{search ? 'No matches' : 'No classes'}</p>}
            {group.classes.map(r => {
              const label = [r.course, r.day, r.start, r.room].join(' ')
              return <article key={JSON.stringify(r)} className={editing === r ? 'active' : ''}>
                <time>{r.start}</time> – <time>{r.end}</time>
                <h4>{r.course}</h4>
                <p>{r.teacher}{r.room && ' · ' + r.room}</p>
                <div className="actions">
                  <button disabled={!!editing} aria-label={'Edit ' + label} onClick={() => edit(r)}>Edit</button>
                  <button disabled={!!editing} aria-label={'Remove ' + label}
                    onClick={() => save(rows.filter(x => x !== r), r.course + ' removed.')}>Remove</button>
                </div>
              </article>
            })}
          </div>)}
        </div>}
        <h2>Weekly teaching load</h2>
        <p className="hint">All classes, including hidden days. Bars compare each teacher with the highest weekly total.</p>
        {teachers.map(t => <div className="load" key={t.name}>
          <div className="bar"><strong>{t.name}</strong><span>{duration(t.minutes)}</span></div>
          <meter aria-label={t.name + ' minutes'} min="0" max={teachers[0].minutes} value={t.minutes}/>
        </div>)}
      </section>
      <form ref={formRef} onSubmit={submit} onChange={clearFeedback}>
        <h2>{editing ? 'Edit entry' : 'New entry'}</h2>
        <label>Entry type<select value={blocked ? 'block' : 'class'} disabled={!!editing}
          onChange={event => setBlocked(event.target.value === 'block')}>
          <option value="class">Class</option>
          <option value="block">Teacher unavailable</option>
        </select></label>
        {editing && <p className="edit-note">Editing {editing.course} · {editing.day} {editing.start}. The original stays until you save.</p>}
        {['Course','Teacher','Room'].map(f=><label key={f} hidden={blocked && f !== 'Teacher'}>{f}<input disabled={blocked && f !== 'Teacher'} name={f.toLowerCase()} maxLength={60} required/></label>)}
        <label>Day<select name="day">{days.map(d=><option key={d}>{d}</option>)}</select></label>
        <div className="times"><label>Start<input type="time" name="start" required/></label>
        <label>End<input type="time" name="end" required/></label></div>
        <p role="alert">{error}</p>
        {suggestion && <button className="suggestion" type="button" onClick={applySuggestion}>
          Try {suggestion.start}–{suggestion.end} on the same day
        </button>}
        <button type="submit">{editing ? 'Save changes' : blocked ? 'Block time' : 'Add to schedule'}</button>
        {editing && <button type="button" onClick={()=>edit(null)}>Cancel edit</button>}
      </form>
    </fieldset>
  </main>
}

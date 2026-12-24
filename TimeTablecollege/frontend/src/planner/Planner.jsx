import { useState } from 'react'
import { Link } from 'react-router-dom'
import { days, fields, samples, problem, workload, restore } from './schedule'
import './planner.css'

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
  const [day,setDay] = useState('All')
  const [error,setError] = useState('')
  const [notice,setNotice] = useState('')
  const totals = workload(rows)
  const visible = rows.filter(r => day === 'All' || r.day === day)
    .sort((a,b) => days.indexOf(a.day)-days.indexOf(b.day) || a.start.localeCompare(b.start))

  function save(next,message) {
    let warning = ''
    try { localStorage.setItem(storageKey,JSON.stringify(next)) }
    catch { warning = 'Storage unavailable. Changes last only until reload.' }
    setPlan({rows:next,warning})
    setNotice(message)
    setError('')
  }

  function add(event) {
    event.preventDefault()
    const form = event.currentTarget
    const values = new FormData(form)
    const slot = Object.fromEntries(fields.map(f => [f,values.get(f).trim()]))
    const message = rows.length >= 200 ? 'Remove a class before adding another.' : problem(rows,slot)
    if (message) { setNotice(''); setError(message); return }
    save([...rows,slot],slot.course+' added.')
    setDay('All')
    form.reset()
    form.elements.namedItem('course').focus()
  }

  return <main className="planner">
    <header><strong>TimeTable / Sahar Rana</strong><Link to="/login">Campus sign in →</Link></header>
    <h1>Weekly planner</h1>
    <p>Try a teaching schedule with sample data. Changes stay in this browser. Use fictional names only.</p>
    <p role="status">{notice} {warning}</p>
    <div className="workspace">
      <section>
        <h2>Teaching week</h2>
        <div className="filters">{['All',...days].map(d =>
          <button key={d} aria-pressed={day===d} onClick={()=>setDay(d)}>{d}</button>)}</div>
        {!visible.length && <p>No classes here yet. Add one or select another day.</p>}
        {visible.map(r=><article key={JSON.stringify(r)}>
          <div><b>{r.day}</b><br/>{r.start}–{r.end}</div>
          <div><b>{r.course}</b><br/>{r.teacher} · {r.room}</div>
          <button aria-label={'Remove '+r.course+' '+r.day+' '+r.start} onClick={()=>save(rows.filter(x=>x!==r),r.course+' removed.')}>Remove</button>
        </article>)}
        <h2>Weekly teaching load</h2>
        {totals.map(t=><div key={t.name}>{t.name} · {Math.floor(t.minutes/60)} h {t.minutes%60} min
          <meter aria-label={t.name+' minutes'} min="0" max={totals[0].minutes} value={t.minutes}/></div>)}
        <button onClick={()=>{if(window.confirm('Replace this plan with the sample week?')){save(samples,'Sample week restored.');setDay('All')}}}>Restore sample week</button>
      </section>
      <form onSubmit={add}>
        <h2>Add a class</h2>
        {['Course','Teacher','Room'].map(f=><label key={f}>{f}<input name={f.toLowerCase()} maxLength={60} required/></label>)}
        <label>Day<select name="day">{days.map(d=><option key={d}>{d}</option>)}</select></label>
        <label>Start<input type="time" name="start" required/></label>
        <label>End<input type="time" name="end" required/></label>
        <p role="alert">{error}</p>
        <button type="submit">Add to schedule</button>
      </form>
    </div>
  </main>
}

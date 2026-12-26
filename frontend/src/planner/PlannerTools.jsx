import {useRef, useState} from 'react'
import {importCsv, exportCsv} from './csv'
import {validateRows} from './schedule'

export default function PlannerTools({rows, editing, replace, busy, setBusy}) {
  const picker = useRef(null)
  const [message,setMessage] = useState('')
  const [revision,setRevision] = useState(null)
  const disabled = busy || editing
  const campus = import.meta.env.MODE !== 'demo' && !!localStorageToken()
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([exportCsv(rows)], {type:'text/csv;charset=utf-8'}))
    link.download = 'teaching-week.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  async function run(action) {
    setBusy(true)
    setMessage('')
    try { await action() }
    catch (error) { setMessage(error.message) }
    finally { setBusy(false) }
  }

  function upload(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    run(async () => {
      if (file.size > 256000) throw new Error('CSV exceeds 256 KB.')
      const plan = importCsv(await file.text())
      if (window.confirm('Replace this week with ' + plan.length + ' validated entries?'))
        replace(plan, 'CSV imported.')
    })
  }

  async function sync(save) {
    const token = localStorageToken()
    if (!token) throw new Error('Sign in again.')
    if (save && !window.confirm('Save this whole week to your campus account?')) return
    const response = await fetch('/api/planner', {
      method:save ? 'PUT' : 'GET',
      headers:{token, 'Content-Type':'application/json'},
      body:save ? JSON.stringify({rows,revision:revision?.token === token ? revision.number : 0}) : undefined,
    })
    if (!response.ok) throw new Error(response.status === 409
      ? 'A saved version exists or changed. Export your work before loading it.'
      : 'Cannot access your campus plan. Check your connection and sign-in.')
    const data = await response.json()
    if (!save) {
      if (!data.revision) { setMessage('No campus plan saved yet.'); return }
      const plan = validateRows(data.rows)
      if (!window.confirm('Replace this browser week with the saved campus plan?')) return
      replace(plan,'Campus plan loaded.')
    }
    setRevision({token,number:data.revision})
    setMessage('Campus revision ' + data.revision + (save ? ' saved.' : ' loaded.'))
  }

  return <div className="plan-tools">
    <div className="actions">
      <button disabled={disabled} onClick={() => picker.current.click()}>Import CSV</button>
      <input hidden ref={picker} type="file" accept=".csv,text/csv" onChange={upload}/>
      <button disabled={busy || !rows.length} onClick={download}>Export week</button>
      {campus && <>
        <button disabled={disabled} onClick={() => run(() => sync(false))}>Load campus plan</button>
        <button disabled={disabled} onClick={() => run(() => sync(true))}>Save to campus</button>
      </>}
    </div>
    <p role="status">{busy ? 'Working…' : message}</p>
  </div>
}

function localStorageToken() {
  try {return localStorage.getItem('token')} catch {return null}
}

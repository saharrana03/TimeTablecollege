import {useRef, useState} from 'react'
import {minutes, moveTo} from './schedule'

// Lanes let simultaneous classes remain selectable, even for one-minute events.
function lanesFor(classes) {
  const lanes = [[]]
  for (const row of classes) {
    const lane = lanes.find(l => !l.length || l.at(-1).end <= row.start)
    if (lane) lane.push(row)
    else lanes.push([row])
  }
  return lanes
}

export default function Timeline({week, disabled, edit, move}) {
  const dragging = useRef(null)
  const [target, setTarget] = useState(null)
  const entries = week.flatMap(g => g.classes)
  const first = Math.max(0, Math.min(8, ...entries.map(r => Math.floor(minutes(r.start)/60))))
  const last = Math.min(24, Math.max(18, ...entries.map(r => Math.ceil(minutes(r.end)/60))))
  const hours = last - first
  const position = n => ((n - first * 60) / (hours * 60) * 100) + '%'

  function startAt(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    return first * 60 + Math.floor((event.clientX - rect.left) / rect.width * hours * 4) * 15
  }

  function hover(event, day) {
    if (!dragging.current) return
    event.preventDefault()
    setTarget({day, start:startAt(event)})
  }

  function finish() {
    dragging.current = null
    setTarget(null)
  }

  const preview = target && dragging.current && moveTo(dragging.current, target.day, target.start)
  return <>
    <p className="hint">Select a class to edit it, or drag to a new start time in 15-minute steps. Review before saving.</p>
    <p role="status">{target && (preview ? preview.day + ' · ' + preview.start + '–' + preview.end : 'Outside the day')}</p>
    <div className="axis-scroll" tabIndex={0} role="region" aria-label="Teaching timeline">
      <div style={{minWidth: hours * 78 + 54}}>
        <div className="axis-labels">
          {Array.from({length:hours}, (_,i) => <span key={i}>{String(first+i).padStart(2,'0')}:00</span>)}
        </div>
        {week.map(({day,classes}) => <div key={day} className="axis-row">
          <strong>{day}</strong>
          <div className="tracks" style={{backgroundSize:100/hours + '% 100%'}}
            onDragOver={event => hover(event, day)}
            onDrop={event => {
              event.preventDefault()
              // React may still be rendering the previous dragover position.
              const row = dragging.current
              const draft = row && moveTo(row, day, startAt(event))
              if (draft) move(row, draft)
              finish()
            }}>
            {lanesFor(classes).map((lane,i) => <div key={i} className="lane">
              {lane.map(r => {
                const label = [r.course, day, r.start, r.end, r.teacher, r.room].join(' ')
                return <button key={JSON.stringify(r)} type="button" disabled={disabled} draggable={!disabled}
                  title={label} aria-label={'Edit ' + label} className={r.unavailable ? 'blocked' : ''}
                  style={{left:position(minutes(r.start)),width:(minutes(r.end)-minutes(r.start))*100/(hours*60)+'%'}}
                  onClick={() => edit(r)}
                  onDragStart={e => {dragging.current = r; e.dataTransfer.setData('text/plain', r.course)}}
                  onDragEnd={finish}>{r.course}<br/>{r.start}–{r.end}</button>
              })}
            </div>)}
            {target?.day === day && <i style={{left:position(target.start)}} />}
          </div>
        </div>)}
      </div>
    </div>
  </>
}

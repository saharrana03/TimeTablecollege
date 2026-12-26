import {fields, problem} from './schedule.js'

const header = [...fields, 'type']
const dangerous = /^[\s]*[=+@-]/

// Keep each record on one physical line. Quotes and commas are valid in names.
function parseLine(line, number) {
  const tokens = []
  const cell = /(?:"((?:[^"]|"")*)"|([^",]*))(?:,|$)/y
  let offset = 0
  while (offset <= line.length) {
    cell.lastIndex = offset
    const match = cell.exec(line)
    if (!match) throw new Error('Invalid quotes on line ' + number)
    const value = (match[1] === undefined ? match[2] : match[1].replaceAll('""', '"')).trim()
    tokens.push(value)
    if (cell.lastIndex === line.length && (offset === line.length || !line.endsWith(','))) break
    offset = cell.lastIndex
  }
  return tokens
}

export function importCsv(text) {
  if (text.length > 256000) throw new Error('CSV exceeds 256 KB.')
  const lines = text.replace(/^\uFEFF/, '').trimEnd().split(/\r?\n/)
  const names = parseLine(lines.shift(), 1)
  if (![6,7].includes(names.length) || names.some((n,i) => n !== header[i]))
    throw new Error('Expected columns: ' + header.join(', '))
  if (!lines.length || lines.length > 200) throw new Error('Import 1 to 200 entries.')
  const rows = []
  for (const [i,line] of lines.entries()) {
    const cells = parseLine(line, i + 2)
    if (cells.length !== names.length || !['class','block',undefined].includes(cells[6]))
      throw new Error('Invalid columns or type on line ' + (i + 2))
    const row = Object.fromEntries(fields.map((f,j) => [f,cells[j].replace(/^'(?='|[=+@-])/, '')]))
    if (cells[6] === 'block') row.unavailable = true
    const error = problem(rows, row)
    if (error) throw new Error('Line ' + (i + 2) + ': ' + error)
    rows.push(row)
  }
  return rows
}

export function exportCsv(rows) {
  function quote(value) {
    const safe = dangerous.test(value) || value.startsWith("'") ? "'" + value : value
    return '"' + safe.replaceAll('"','""') + '"'
  }
  const lines = rows.map(row =>
    [...fields.map(f => quote(row[f])), row.unavailable ? 'block' : 'class'].join(','))
  return [header.join(','), ...lines].join('\r\n')
}

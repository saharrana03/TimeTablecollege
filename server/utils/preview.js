// Greedy, single-cohort preview. A practical needs two consecutive free periods.
module.exports = function preview(theory, practical, teachers) {
  const jobs = [...practical.map(s => [s,'practical',2]), ...theory.map(s => [s,'Theory',3])]
    .map(([subject,kind,remaining]) => ({
      name: subject.name, width: kind === 'Theory' ? 1 : 2, remaining,
      staff: teachers.filter(t => t[kind]?.some(id => String(id) === String(subject._id)))
    }))
  const schedule = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map(day => {
    const slots = []
    const pause = n => day === 'Friday' && n === 5
    while (slots.length < 6) {
      const n = slots.length+1
      if (pause(n)) { slots.push({slotNumber:n,subject:'Break'}); continue }
      for (const job of jobs) {
        if (!job.remaining || (job.width === 2 && (n === 6 || pause(n+1)))) continue
        const available = (teacher,i) => teacher.freeSlots?.some(s => s.day === day && s.slotNumber === i)
        const teacher = job.staff.find(t => available(t,n) && (job.width === 1 || available(t,n+1)))
        if (!teacher) continue
        for (let i=0;i<job.width;i++) slots.push({slotNumber:n+i,subject:job.name,teacher:teacher.name})
        job.remaining -= job.width
        break
      }
      if (slots.length < n) slots.push({slotNumber:n,subject:'Free'})
    }
    return {day,slots}
  })
  return {schedule, unplaced:jobs.filter(j => j.remaining).map(({name,remaining}) => ({name,remaining}))}
}

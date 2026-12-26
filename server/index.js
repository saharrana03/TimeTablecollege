const express = require('express')
const connectDB = require('./config/db')
const dotenv =  require('dotenv')
dotenv.config()

const app =  express()

app.use('/planner', express.json({limit:'256kb'}), require('./routes/planner.routes')())
app.use(express.json())

const PORT = process.env.PORT
app.listen(PORT, () => {
    console.log(`Server is up at ${PORT}`)

    connectDB()
})

const userRoute = require('./routes/user.routes')
const subjectRoutes = require('./routes/subjects.routes')
const teacherRoutes = require('./routes/teacher.routes')

const timetableRoutes = require('./routes/timetable.routes')
const chart = require('./routes/charts.routes')

app.use('/auth', userRoute)
app.use('/subject', subjectRoutes)
app.use('/teacher', teacherRoutes)

app.use('/timetable', timetableRoutes)
app.use('/chart', chart)

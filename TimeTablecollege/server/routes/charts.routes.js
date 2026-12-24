const express = require('express')
const {facultyWorkLoad, courses, uploadFile, departmentSubjects, facultyWorkLoadStacked, facultyWorkLoadStackedPie} = require('../controller/charts.controller');
const uploadExcelFile = require('../middleware/excelFileUpload');
const route = express.Router();
route.use(require('../middleware/verifyToken').verify_jwt_token)


route.post('/draw-graphs', uploadExcelFile.single('file'), uploadFile)

route.get("/workload", facultyWorkLoad);

// Endpoint for course distribution
route.get("/courses", courses);

// --------------------------

route.get('/faculty-workload', facultyWorkLoadStacked)


route.get('/faculty-workload-distribution', facultyWorkLoadStackedPie)
// ---------------------------


route.get('/department-subjects', departmentSubjects)

route.use((error,req,res,next) => {
    if (res.headersSent) return next(error)
    res.status(400).json({message:'Upload one XLSX workbook up to 5 MiB.'})
})
module.exports = route


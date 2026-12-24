const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        const dir = path.join('uploads', String(req.id))
        require('fs').mkdir(dir, {recursive:true}, error => cb(error, dir))
    },
    filename: (req, file, cb) => {
        cb(null, require('crypto').randomUUID() + path.extname(file.originalname))
    }
})

const fileFilter = (req, file, cb) => {
    try {
        // Allowed MIME types
        const allowedMimes = [
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", // XLSX

        ];

        const extname = [".xlsx"].includes(path.extname(file.originalname).toLowerCase());
        const mimetype = allowedMimes.includes(file.mimetype);

        if (mimetype && extname) {
            cb(null, true);
        } else {
            cb(new Error('Choose an XLSX workbook.'));
        }
    } catch (error) {
        console.error(error);
        cb(new Error('An error occurred while processing the file.'));
    }
};

const uploadExcelFile = multer({
    storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024, files: 1 }
})

module.exports = uploadExcelFile

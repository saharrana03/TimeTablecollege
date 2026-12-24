const isEmpty = require('../middleware/isEmpty')
const isUnique = require('../middleware/isUnique')
const express = require('express')
const { user_login, create_user_profile } = require('../controller/user.controller')

const userRoute = express.Router()

userRoute.use((req,res,next) => {
    if (typeof req.body?.email !== 'string' || typeof req.body?.password !== 'string')
        return res.status(400).json({status:400,message:'Email and password required.'})
    next()
})
userRoute.post('/register',
    
    isEmpty,
    isUnique,
    create_user_profile)

userRoute.post('/login', isEmpty, user_login)

module.exports = userRoute

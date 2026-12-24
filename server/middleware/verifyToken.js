const jwt = require('jsonwebtoken')
const User = require('../models/user.model')

function verify_jwt_token(req,res,next) {
  try {
    const data = jwt.verify(req.headers.token, process.env.JWT_SECRET_KEY, { algorithms:['HS256'] })
    if (!/^[a-f0-9]{24}$/i.test(data.user_id) || !data.exp) throw new Error('Invalid session')
    req.id = data.user_id
  } catch {
    return res.status(401).json({status:401, message:'Please sign in again.'})
  }
  next()
}

async function adminMiddleware(req,res,next) {
  try {
    if (!await User.exists({_id:req.id,role:'Admin'}))
      return res.status(403).json({message:'Administrator access required.'})
    next()
  } catch {
    res.status(500).json({message:'Unable to check access.'})
  }
}
module.exports = {verify_jwt_token,adminMiddleware}

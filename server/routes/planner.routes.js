const express = require('express')
const mongoose = require('mongoose')
const {verify_jwt_token} = require('../middleware/verifyToken')

// One document per account. MongoDB's unique _id also protects concurrent first saves.
const Plan = mongoose.model('PlannerWeek', new mongoose.Schema({
  _id: mongoose.Schema.Types.ObjectId,
  revision: Number,
  rows: [mongoose.Schema.Types.Mixed],
}))

function plannerRoutes(store = Plan) {
  const router = express.Router()
  router.use(verify_jwt_token)
  router.get('/', async (req, res) => {
    res.set('Cache-Control', 'no-store')
    try {
      const plan = await store.findById(req.id)
      res.json(plan ? {revision:plan.revision,rows:plan.rows} : {revision:0,rows:[]})
    } catch {
      res.status(503).json({message:'Could not load plan.'})
    }
  })
  router.put('/', async (req, res) => {
    const {rows, revision} = req.body || {}
    if (!Number.isSafeInteger(revision) || revision < 0) return res.sendStatus(400)
    try {
      const {validateRows} = await import('../../frontend/src/planner/schedule.js')
      validateRows(rows)
    } catch {
      return res.status(400).json({message:'Invalid plan.'})
    }
    try {
      const plan = revision === 0
        ? await store.create({_id:req.id, revision:1, rows})
        : await store.findOneAndUpdate({_id:req.id, revision},
            {$set:{rows}, $inc:{revision:1}}, {new:true})
      if (!plan) return res.sendStatus(409)
      res.json({revision:plan.revision})
    } catch (error) {
      res.sendStatus(error.code === 11000 ? 409 : 503)
    }
  })
  return router
}

module.exports = plannerRoutes

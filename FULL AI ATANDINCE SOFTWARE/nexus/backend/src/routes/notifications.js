import express from 'express'
import { Notification } from '../models/index.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

router.get('/', authenticate, async (req, res) => {
  try {
    const notifs = await Notification.find({ user_id: req.user._id })
      .sort({ createdAt: -1 }).limit(50)
    const unread = await Notification.countDocuments({ user_id: req.user._id, is_read: false })
    res.json({ success: true, data: notifs, unread })
  } catch (err) { res.status(500).json({ success: false, message: err.message }) }
})

router.patch('/read-all', authenticate, async (req, res) => {
  await Notification.updateMany({ user_id: req.user._id, is_read: false }, { is_read: true })
  res.json({ success: true })
})

router.patch('/:id/read', authenticate, async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, user_id: req.user._id }, { is_read: true })
  res.json({ success: true })
})

export default router

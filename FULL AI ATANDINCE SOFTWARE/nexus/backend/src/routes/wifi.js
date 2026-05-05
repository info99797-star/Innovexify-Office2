import express from 'express'
import { WifiSession, UnknownDevice } from '../models/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

router.get('/sessions', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const active = await WifiSession.find({ disconnected_at: null })
      .populate('matched_user', 'email').sort({ connected_at: -1 })
    res.json({ success: true, data: active })
  } catch (err) { res.status(500).json({ success: false, message: err.message }) }
})

router.get('/unknown', authenticate, authorize('admin'), async (req, res) => {
  try {
    const devices = await UnknownDevice.find({ is_blocked: false }).sort({ last_seen: -1 })
    res.json({ success: true, data: devices })
  } catch (err) { res.status(500).json({ success: false, message: err.message }) }
})

router.patch('/unknown/:id/block', authenticate, authorize('admin'), async (req, res) => {
  await UnknownDevice.findByIdAndUpdate(req.params.id, { is_blocked: true })
  res.json({ success: true })
})

export default router

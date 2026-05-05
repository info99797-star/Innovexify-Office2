import express from 'express'
import { Notification, ActivityLog, User, EmployeeProfile,
         WifiSession, UnknownDevice } from '../models/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

// ── Notifications ─────────────────────────────────────────
const notifRouter = express.Router()

notifRouter.get('/', authenticate, async (req, res) => {
  try {
    const notifs = await Notification.find({ user_id: req.user._id })
      .sort({ createdAt: -1 }).limit(50)
    const unread = await Notification.countDocuments({ user_id: req.user._id, is_read: false })
    res.json({ success: true, data: notifs, unread })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

notifRouter.patch('/read-all', authenticate, async (req, res) => {
  await Notification.updateMany({ user_id: req.user._id, is_read: false }, { is_read: true })
  res.json({ success: true })
})

notifRouter.patch('/:id/read', authenticate, async (req, res) => {
  await Notification.findOneAndUpdate(
    { _id: req.params.id, user_id: req.user._id }, { is_read: true }
  )
  res.json({ success: true })
})

export { notifRouter as notificationRoutes }

// ── Admin ─────────────────────────────────────────────────
const adminRouter = express.Router()

// Create employee (admin)
adminRouter.post('/employees', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { email, password, full_name, role = 'employee', department, job_title, salary } = req.body
    const exists = await User.findOne({ email })
    if (exists) return res.status(409).json({ success: false, message: 'Email exists' })

    const user = await User.create({ email, password_hash: password, role })
    const empId = 'EMP' + String(await User.countDocuments()).padStart(4, '0')
    const profile = await EmployeeProfile.create({
      user_id: user._id, full_name, department, job_title,
      employee_id: empId, salary, date_of_joining: new Date()
    })

    res.status(201).json({ success: true, data: { user: { id: user._id, email, role }, profile } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// Activity logs
adminRouter.get('/activity', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(100)
    res.json({ success: true, data: logs })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export { adminRouter as adminRoutes }

// ── WiFi Devices ──────────────────────────────────────────
const wifiRouter = express.Router()

// Active sessions
wifiRouter.get('/sessions', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const active = await WifiSession.find({ disconnected_at: null })
      .populate('matched_user', 'email').sort({ connected_at: -1 })
    res.json({ success: true, data: active })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// Unknown devices
wifiRouter.get('/unknown', authenticate, authorize('admin'), async (req, res) => {
  try {
    const devices = await UnknownDevice.find({ is_blocked: false }).sort({ last_seen: -1 })
    res.json({ success: true, data: devices })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// Block device
wifiRouter.patch('/unknown/:id/block', authenticate, authorize('admin'), async (req, res) => {
  await UnknownDevice.findByIdAndUpdate(req.params.id, { is_blocked: true })
  res.json({ success: true })
})

export { wifiRouter as wifiRoutes }

// ── Route wrappers for index.js ───────────────────────────
export default {
  notificationRoutes: notifRouter,
  adminRoutes: adminRouter,
  wifiRoutes: wifiRouter
}

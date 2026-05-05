import express from 'express'
import {
  AttendanceLog, EmployeeProfile, WifiSession,
  UnknownDevice, Notification
} from '../models/index.js'
import { authenticate, authorize, agentAuth } from '../middleware/auth.js'
import { emitToAdmins, emitToUser } from '../socket/index.js'

const router = express.Router()

// Utility: calculate late minutes against 09:00
function calcLateMinutes(checkinTime) {
  const d = new Date(checkinTime)
  const office = new Date(d)
  office.setHours(9, 0, 0, 0)
  return Math.max(0, Math.round((d - office) / 60000))
}

// Utility: today as YYYY-MM-DD
function todayStr() {
  return new Date().toISOString().split('T')[0]
}

// ── WiFi Agent Event (called by the agent daemon) ─────────
// POST /api/attendance/wifi-event
router.post('/wifi-event', agentAuth, async (req, res) => {
  try {
    const { event, device, timestamp } = req.body
    const mac = device.mac?.toLowerCase()
    if (!mac) return res.status(400).json({ success: false, message: 'MAC required' })

    // Look up employee by MAC
    const profile = await EmployeeProfile.findOne({ mac_address: mac }).populate('user_id')

    if (!profile) {
      // Unknown device — log and alert
      await UnknownDevice.findOneAndUpdate(
        { mac_address: mac },
        {
          $set: { ip_address: device.ip, last_seen: new Date() },
          $inc: { seen_count: 1 },
          $setOnInsert: { first_seen: new Date() }
        },
        { upsert: true }
      )
      emitToAdmins('unknown_device', { mac, ip: device.ip, timestamp })
      return res.json({ success: true, matched: false })
    }

    const userId = profile.user_id._id
    const today = todayStr()

    if (event === 'CHECK_IN') {
      const existing = await AttendanceLog.findOne({ user_id: userId, date: today })
      if (existing) return res.json({ success: true, skipped: true })

      const lateMin = calcLateMinutes(timestamp || new Date())
      const log = await AttendanceLog.create({
        user_id: userId,
        date: today,
        check_in: timestamp ? new Date(timestamp) : new Date(),
        late_minutes: lateMin,
        status: lateMin > 0 ? 'late' : 'on_time',
        mac_address: mac,
        ip_address: device.ip
      })

      await WifiSession.create({
        mac_address: mac, ip_address: device.ip,
        device_name: device.name || device.hostname,
        connected_at: timestamp ? new Date(timestamp) : new Date(),
        matched_user: userId, is_known: true
      })

      // Notify employee
      const notif = await Notification.create({
        user_id: userId,
        type: 'checkin',
        title: 'Checked in ✓',
        message: `Welcome ${profile.full_name}! Check-in at ${new Date(log.check_in).toLocaleTimeString()}${lateMin > 0 ? ` (${lateMin} min late)` : ''}`
      })
      emitToUser(userId.toString(), 'notification', notif)

      // Push to admin live feed
      emitToAdmins('employee_checkin', {
        employee_id: userId,
        name: profile.full_name,
        department: profile.department,
        avatar: profile.avatar_url,
        time: log.check_in,
        status: log.status,
        late_minutes: lateMin
      })
    }

    if (event === 'CHECK_OUT') {
      const log = await AttendanceLog.findOneAndUpdate(
        { user_id: userId, date: today },
        { check_out: timestamp ? new Date(timestamp) : new Date() },
        { new: true }
      )

      // Update wifi session
      await WifiSession.findOneAndUpdate(
        { mac_address: mac, matched_user: userId, disconnected_at: null },
        { disconnected_at: timestamp ? new Date(timestamp) : new Date() }
      )

      if (log) {
        emitToAdmins('employee_checkout', {
          employee_id: userId,
          name: profile.full_name,
          time: log.check_out
        })
      }
    }

    res.json({ success: true, employee: profile.full_name })
  } catch (err) {
    console.error('WiFi event error:', err)
    res.status(500).json({ success: false, message: err.message })
  }
})

// ── Manual check-in (fallback) ────────────────────────────
router.post('/manual-checkin', authenticate, async (req, res) => {
  try {
    const today = todayStr()
    const existing = await AttendanceLog.findOne({ user_id: req.user._id, date: today })
    if (existing) {
      return res.status(409).json({ success: false, message: 'Already checked in today' })
    }
    const lateMin = calcLateMinutes(new Date())
    const log = await AttendanceLog.create({
      user_id: req.user._id, date: today,
      check_in: new Date(), late_minutes: lateMin,
      status: lateMin > 0 ? 'late' : 'on_time',
      notes: 'Manual check-in'
    })
    emitToAdmins('employee_checkin', {
      employee_id: req.user._id, time: log.check_in,
      status: log.status, late_minutes: lateMin
    })
    res.json({ success: true, log })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// POST /api/attendance/manual-checkout
router.post('/manual-checkout', authenticate, async (req, res) => {
  try {
    const today = todayStr()
    const log = await AttendanceLog.findOneAndUpdate(
      { user_id: req.user._id, date: today, check_out: null },
      { check_out: new Date() }, { new: true }
    )
    if (!log) return res.status(404).json({ success: false, message: 'No check-in found for today' })
    emitToAdmins('employee_checkout', { employee_id: req.user._id, time: log.check_out })
    res.json({ success: true, log })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/attendance/today — admin view of today's attendance
router.get('/today', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const today = todayStr()
    const logs = await AttendanceLog.find({ date: today })
      .populate({ path: 'user_id', select: 'email role' })
      .lean()

    const withProfiles = await Promise.all(logs.map(async (log) => {
      const profile = await EmployeeProfile.findOne({ user_id: log.user_id._id })
        .select('full_name department job_title avatar_url').lean()
      return { ...log, profile }
    }))

    res.json({ success: true, date: today, total: logs.length, data: withProfiles })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/attendance/my — employee's own attendance
router.get('/my', authenticate, async (req, res) => {
  try {
    const { month, year } = req.query
    const now = new Date()
    const m = parseInt(month) || now.getMonth() + 1
    const y = parseInt(year) || now.getFullYear()

    const start = `${y}-${String(m).padStart(2, '0')}-01`
    const end = `${y}-${String(m).padStart(2, '0')}-31`

    const logs = await AttendanceLog.find({
      user_id: req.user._id,
      date: { $gte: start, $lte: end }
    }).sort({ date: -1 })

    res.json({ success: true, data: logs })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/attendance/employee/:id — admin view of specific employee
router.get('/employee/:id', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { month, year } = req.query
    const now = new Date()
    const m = parseInt(month) || now.getMonth() + 1
    const y = parseInt(year) || now.getFullYear()
    const start = `${y}-${String(m).padStart(2, '0')}-01`
    const end = `${y}-${String(m).padStart(2, '0')}-31`

    const logs = await AttendanceLog.find({
      user_id: req.params.id,
      date: { $gte: start, $lte: end }
    }).sort({ date: -1 })

    res.json({ success: true, data: logs })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

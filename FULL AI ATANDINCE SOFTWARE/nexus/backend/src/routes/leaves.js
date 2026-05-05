import express from 'express'
import { LeaveRequest, AttendanceLog, Notification, EmployeeProfile } from '../models/index.js'
import { authenticate, authorize } from '../middleware/auth.js'
import { emitToAdmins, emitToUser } from '../socket/index.js'

const router = express.Router()

// POST /api/leaves — submit leave request
router.post('/', authenticate, async (req, res) => {
  try {
    const { leave_type, start_date, end_date, reason } = req.body
    const start = new Date(start_date)
    const end = new Date(end_date)
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1

    const leave = await LeaveRequest.create({
      user_id: req.user._id,
      leave_type, start_date: start, end_date: end,
      days, reason, status: 'pending'
    })

    const profile = await EmployeeProfile.findOne({ user_id: req.user._id })
    emitToAdmins('leave_request', {
      employee: profile?.full_name,
      leave_type, days,
      leave_id: leave._id
    })

    res.status(201).json({ success: true, data: leave })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/leaves/my
router.get('/my', authenticate, async (req, res) => {
  try {
    const leaves = await LeaveRequest.find({ user_id: req.user._id }).sort({ createdAt: -1 })
    res.json({ success: true, data: leaves })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/leaves — admin view all pending
router.get('/', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { status = 'pending' } = req.query
    const leaves = await LeaveRequest.find(status !== 'all' ? { status } : {})
      .populate({ path: 'user_id', select: 'email' })
      .sort({ createdAt: -1 }).lean()

    const withProfiles = await Promise.all(leaves.map(async (l) => {
      const profile = await EmployeeProfile.findOne({ user_id: l.user_id._id })
        .select('full_name department avatar_url').lean()
      return { ...l, profile }
    }))

    res.json({ success: true, data: withProfiles })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PATCH /api/leaves/:id/approve
router.patch('/:id/approve', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const leave = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { status: 'approved', approved_by: req.user._id, approved_at: new Date() },
      { new: true }
    )
    if (!leave) return res.status(404).json({ success: false, message: 'Leave not found' })

    // Mark attendance as leave for those days
    const d = new Date(leave.start_date)
    while (d <= leave.end_date) {
      const dateStr = d.toISOString().split('T')[0]
      await AttendanceLog.findOneAndUpdate(
        { user_id: leave.user_id, date: dateStr },
        { $setOnInsert: { user_id: leave.user_id, date: dateStr, status: 'leave' } },
        { upsert: true, new: true }
      )
      d.setDate(d.getDate() + 1)
    }

    // Notify employee
    await Notification.create({
      user_id: leave.user_id,
      type: 'leave_approved',
      title: 'Leave approved ✓',
      message: `Your ${leave.leave_type} leave (${leave.days} day${leave.days > 1 ? 's' : ''}) has been approved.`
    })
    emitToUser(leave.user_id.toString(), 'leave_approved', { leave })

    res.json({ success: true, data: leave })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PATCH /api/leaves/:id/reject
router.patch('/:id/reject', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { rejection_reason } = req.body
    const leave = await LeaveRequest.findByIdAndUpdate(
      req.params.id,
      { status: 'rejected', approved_by: req.user._id, rejection_reason },
      { new: true }
    )
    await Notification.create({
      user_id: leave.user_id,
      type: 'leave_rejected',
      title: 'Leave request rejected',
      message: `Your ${leave.leave_type} leave was rejected. ${rejection_reason || ''}`
    })
    emitToUser(leave.user_id.toString(), 'leave_rejected', { leave })
    res.json({ success: true, data: leave })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

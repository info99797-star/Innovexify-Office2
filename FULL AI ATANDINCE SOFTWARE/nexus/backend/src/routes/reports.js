import express from 'express'
import { AttendanceLog, User, EmployeeProfile, LeaveRequest } from '../models/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// GET /api/reports/dashboard — admin dashboard stats
router.get('/dashboard', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0]
    const yesterday = new Date(Date.now() - 86400000).toISOString().split('T')[0]

    const [todayLogs, yesterdayLogs, totalEmployees, pendingLeaves, activeEmployees] = await Promise.all([
      AttendanceLog.find({ date: today }),
      AttendanceLog.find({ date: yesterday }),
      EmployeeProfile.countDocuments(),
      LeaveRequest.countDocuments({ status: 'pending' }),
      User.countDocuments({ is_active: true, role: 'employee' })
    ])

    const present = todayLogs.filter(l => l.status !== 'absent' && l.status !== 'leave').length
    const onTime = todayLogs.filter(l => l.status === 'on_time').length
    const late = todayLogs.filter(l => l.status === 'late').length
    const onLeave = todayLogs.filter(l => l.status === 'leave').length
    const absent = activeEmployees - present - onLeave

    // Weekly data (last 7 days)
    const weekly = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000).toISOString().split('T')[0]
      const dayLogs = await AttendanceLog.find({ date: d })
      weekly.push({
        date: d,
        present: dayLogs.filter(l => ['on_time','late'].includes(l.status)).length,
        late: dayLogs.filter(l => l.status === 'late').length,
        absent: Math.max(0, activeEmployees - dayLogs.length)
      })
    }

    res.json({
      success: true,
      data: {
        today: { present, onTime, late, onLeave, absent, total: activeEmployees },
        yesterday: { present: yesterdayLogs.filter(l => ['on_time','late'].includes(l.status)).length },
        totalEmployees,
        activeEmployees,
        pendingLeaves,
        weekly
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/reports/attendance — monthly attendance report
router.get('/attendance', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { month, year } = req.query
    const now = new Date()
    const m = parseInt(month) || now.getMonth() + 1
    const y = parseInt(year) || now.getFullYear()
    const start = `${y}-${String(m).padStart(2,'0')}-01`
    const end = `${y}-${String(m).padStart(2,'0')}-31`

    const logs = await AttendanceLog.find({ date: { $gte: start, $lte: end } })
      .populate('user_id', 'email').lean()

    const profileMap = {}
    const profiles = await EmployeeProfile.find().lean()
    profiles.forEach(p => { profileMap[p.user_id.toString()] = p })

    // Group by employee
    const byEmployee = {}
    logs.forEach(log => {
      const uid = log.user_id._id.toString()
      if (!byEmployee[uid]) byEmployee[uid] = { profile: profileMap[uid], logs: [] }
      byEmployee[uid].logs.push(log)
    })

    const report = Object.values(byEmployee).map(({ profile, logs }) => ({
      employee: profile?.full_name || 'Unknown',
      department: profile?.department,
      employee_id: profile?.employee_id,
      total_days: logs.length,
      on_time: logs.filter(l => l.status === 'on_time').length,
      late: logs.filter(l => l.status === 'late').length,
      leave: logs.filter(l => l.status === 'leave').length,
      avg_late_minutes: logs.length
        ? Math.round(logs.reduce((a, b) => a + (b.late_minutes || 0), 0) / logs.length)
        : 0
    }))

    res.json({ success: true, month: m, year: y, data: report })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

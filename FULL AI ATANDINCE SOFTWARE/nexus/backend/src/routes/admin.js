import express from 'express'
import { User, EmployeeProfile, ActivityLog } from '../models/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

router.post('/employees', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { email, password, full_name, role = 'employee', department, job_title, salary } = req.body
    const exists = await User.findOne({ email })
    if (exists) return res.status(409).json({ success: false, message: 'Email already registered' })

    const user = await User.create({ email, password_hash: password, role })
    const empId = 'EMP' + String(await User.countDocuments()).padStart(4, '0')
    const profile = await EmployeeProfile.create({
      user_id: user._id, full_name, department, job_title,
      employee_id: empId, salary, date_of_joining: new Date()
    })

    await ActivityLog.create({
      actor_id: req.user._id,
      actor_name: 'Admin',
      action: 'CREATE_EMPLOYEE',
      resource_type: 'User',
      resource_id: user._id.toString(),
      metadata: { email, full_name }
    })

    res.status(201).json({ success: true, data: { user: { id: user._id, email, role }, profile } })
  } catch (err) { res.status(500).json({ success: false, message: err.message }) }
})

router.get('/activity', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const logs = await ActivityLog.find().sort({ createdAt: -1 }).limit(100)
    res.json({ success: true, data: logs })
  } catch (err) { res.status(500).json({ success: false, message: err.message }) }
})

export default router

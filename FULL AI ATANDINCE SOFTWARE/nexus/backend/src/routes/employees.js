import express from 'express'
import { User, EmployeeProfile, AttendanceLog } from '../models/index.js'
import { authenticate, authorize } from '../middleware/auth.js'

const router = express.Router()

// GET /api/employees — admin list
router.get('/', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { page = 1, limit = 20, dept, search, status } = req.query
    const skip = (page - 1) * limit

    let profileMatch = {}
    if (dept) profileMatch.department = dept
    if (search) profileMatch.full_name = { $regex: search, $options: 'i' }

    const profiles = await EmployeeProfile.find(profileMatch)
      .populate({ path: 'user_id', select: 'email role is_active last_login' })
      .skip(skip).limit(parseInt(limit))
      .sort({ createdAt: -1 }).lean()

    const filtered = status
      ? profiles.filter(p => p.user_id?.is_active === (status === 'active'))
      : profiles

    const total = await EmployeeProfile.countDocuments(profileMatch)

    res.json({ success: true, data: filtered, total, page: parseInt(page), limit: parseInt(limit) })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/employees/me/profile
router.get('/me/profile', authenticate, async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ user_id: req.user._id }).lean()
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found' })

    // Today's attendance
    const today = new Date().toISOString().split('T')[0]
    const todayLog = await AttendanceLog.findOne({ user_id: req.user._id, date: today })

    res.json({ success: true, data: { ...profile, today_attendance: todayLog } })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PUT /api/employees/me/profile
router.put('/me/profile', authenticate, async (req, res) => {
  try {
    const allowed = ['full_name','phone','address','date_of_birth','skills',
                     'education','work_experience','department','job_title']
    const updates = {}
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k] })

    const profile = await EmployeeProfile.findOneAndUpdate(
      { user_id: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    )
    res.json({ success: true, data: profile })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PUT /api/employees/me/mac — register device MAC address
router.put('/me/mac', authenticate, async (req, res) => {
  try {
    const { mac_address, device_name } = req.body
    if (!mac_address) return res.status(400).json({ success: false, message: 'MAC required' })

    const mac = mac_address.toLowerCase().trim()
    // Check not already used by someone else
    const conflict = await EmployeeProfile.findOne({
      mac_address: mac, user_id: { $ne: req.user._id }
    })
    if (conflict) {
      return res.status(409).json({ success: false, message: 'MAC already registered to another employee' })
    }

    const profile = await EmployeeProfile.findOneAndUpdate(
      { user_id: req.user._id },
      { mac_address: mac, device_name },
      { new: true }
    )
    res.json({ success: true, message: 'Device registered for auto attendance', data: profile })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/employees/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'employee' && req.user._id.toString() !== req.params.id) {
      return res.status(403).json({ success: false, message: 'Access denied' })
    }
    const profile = await EmployeeProfile.findOne({ user_id: req.params.id })
      .populate({ path: 'user_id', select: 'email role is_active last_login' })
    if (!profile) return res.status(404).json({ success: false, message: 'Not found' })
    res.json({ success: true, data: profile })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PUT /api/employees/:id — admin update
router.put('/:id', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOneAndUpdate(
      { user_id: req.params.id },
      { $set: req.body },
      { new: true }
    )
    if (!profile) return res.status(404).json({ success: false, message: 'Not found' })
    res.json({ success: true, data: profile })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// PATCH /api/employees/:id/status — activate/deactivate
router.patch('/:id/status', authenticate, authorize('admin'), async (req, res) => {
  try {
    const { is_active } = req.body
    await User.findByIdAndUpdate(req.params.id, { is_active })
    res.json({ success: true, message: `Employee ${is_active ? 'activated' : 'deactivated'}` })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

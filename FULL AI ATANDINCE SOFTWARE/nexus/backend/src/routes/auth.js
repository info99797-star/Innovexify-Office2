import express from 'express'
import bcrypt from 'bcryptjs'
import { body, validationResult } from 'express-validator'
import { User, EmployeeProfile, ActivityLog } from '../models/index.js'
import { generateToken, authenticate } from '../middleware/auth.js'

const router = express.Router()

// POST /api/auth/login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 })
], async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() })
  }

  try {
    const { email, password } = req.body
    const user = await User.findOne({ email })
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }
    if (!user.is_active) {
      return res.status(403).json({ success: false, message: 'Account deactivated' })
    }
    const valid = await user.comparePassword(password)
    if (!valid) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' })
    }

    user.last_login = new Date()
    await user.save()

    const profile = await EmployeeProfile.findOne({ user_id: user._id })
    const token = generateToken(user._id)

    await ActivityLog.create({
      actor_id: user._id,
      actor_name: profile?.full_name || email,
      action: 'LOGIN',
      ip_address: req.ip
    })

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        full_name: profile?.full_name,
        avatar_url: profile?.avatar_url,
        department: profile?.department,
        job_title: profile?.job_title
      }
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// POST /api/auth/signup
router.post('/signup', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }),
  body('full_name').trim().isLength({ min: 2 })
], async (req, res) => {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() })
  }

  try {
    const { email, password, full_name, department, job_title } = req.body
    const exists = await User.findOne({ email })
    if (exists) {
      return res.status(409).json({ success: false, message: 'Email already registered' })
    }

    const user = await User.create({ email, password_hash: password, role: 'employee' })
    const empId = 'EMP' + String(await User.countDocuments()).padStart(4, '0')
    await EmployeeProfile.create({
      user_id: user._id,
      full_name,
      department,
      job_title,
      employee_id: empId,
      date_of_joining: new Date()
    })

    const token = generateToken(user._id)
    res.status(201).json({
      success: true,
      token,
      user: { id: user._id, email: user.email, role: user.role, full_name }
    })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const profile = await EmployeeProfile.findOne({ user_id: req.user._id })
  res.json({
    success: true,
    user: {
      id: req.user._id,
      email: req.user.email,
      role: req.user.role,
      last_login: req.user.last_login,
      ...profile?.toObject()
    }
  })
})

// PUT /api/auth/change-password
router.put('/change-password', authenticate, [
  body('current_password').notEmpty(),
  body('new_password').isLength({ min: 8 })
], async (req, res) => {
  try {
    const { current_password, new_password } = req.body
    const user = await User.findById(req.user._id)
    const valid = await user.comparePassword(current_password)
    if (!valid) {
      return res.status(400).json({ success: false, message: 'Current password incorrect' })
    }
    user.password_hash = new_password
    await user.save()
    res.json({ success: true, message: 'Password changed' })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'

export async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' })
    }
    const token = header.slice(7)
    const decoded = jwt.verify(token, process.env.JWT_SECRET)
    const user = await User.findById(decoded.id).select('-password_hash')
    if (!user || !user.is_active) {
      return res.status(401).json({ success: false, message: 'User not found or inactive' })
    }
    req.user = user
    next()
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' })
  }
}

export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ success: false, message: 'Insufficient permissions' })
    }
    next()
  }
}

export function agentAuth(req, res, next) {
  const secret = req.headers['x-agent-secret']
  if (secret !== process.env.AGENT_SECRET) {
    return res.status(401).json({ success: false, message: 'Invalid agent secret' })
  }
  next()
}

export function generateToken(userId) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  })
}

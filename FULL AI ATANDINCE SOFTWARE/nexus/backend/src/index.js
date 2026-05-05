import 'dotenv/config'
import express from 'express'
import http from 'http'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import rateLimit from 'express-rate-limit'
import { Server } from 'socket.io'

import { connectDB } from './config/database.js'
import { connectRedis } from './config/redis.js'
import { initSocket } from './socket/index.js'

// Routes
import authRoutes from './routes/auth.js'
import employeeRoutes from './routes/employees.js'
import attendanceRoutes from './routes/attendance.js'
import leaveRoutes from './routes/leaves.js'
import notificationRoutes from './routes/notifications.js'
import reportRoutes from './routes/reports.js'
import aiRoutes from './routes/ai.js'
import adminRoutes from './routes/admin.js'
import wifiRoutes from './routes/wifi.js'

const app = express()
const server = http.createServer(app)

// ── Middleware ────────────────────────────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({
  origin: [process.env.CLIENT_URL, 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
}))
app.use(morgan('dev'))
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true }))

// Rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 })
app.use('/api/', limiter)

// ── Routes ────────────────────────────────────────────────
app.use('/api/auth', authRoutes)
app.use('/api/employees', employeeRoutes)
app.use('/api/attendance', attendanceRoutes)
app.use('/api/leaves', leaveRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/ai', aiRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/wifi', wifiRoutes)

app.get('/api/health', (req, res) => res.json({
  status: 'ok', version: '1.0.0', timestamp: new Date().toISOString()
}))

// ── Error Handler ─────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error'
  })
})

// ── Boot ──────────────────────────────────────────────────
async function boot() {
  await connectDB()
  await connectRedis()

  const io = initSocket(server)
  global.io = io

  const PORT = process.env.PORT || 5000
  server.listen(PORT, () => {
    console.log(`\n🚀 Nexus API running on port ${PORT}`)
    console.log(`📡 WebSocket server ready`)
    console.log(`🌍 Environment: ${process.env.NODE_ENV}\n`)
  })
}

boot().catch(console.error)

import { Server } from 'socket.io'
import jwt from 'jsonwebtoken'
import { User } from '../models/index.js'

export function initSocket(server) {
  const io = new Server(server, {
    cors: {
      origin: [process.env.CLIENT_URL, 'http://localhost:3000'],
      credentials: true
    },
    transports: ['websocket', 'polling']
  })

  // Auth middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token ||
                    socket.handshake.headers.authorization?.slice(7)
      if (!token) return next(new Error('No token'))
      const decoded = jwt.verify(token, process.env.JWT_SECRET)
      const user = await User.findById(decoded.id).select('role is_active')
      if (!user?.is_active) return next(new Error('Unauthorized'))
      socket.userId = decoded.id
      socket.userRole = user.role
      next()
    } catch (err) {
      next(new Error('Auth failed'))
    }
  })

  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.userId} (${socket.userRole})`)

    // Join personal room always
    socket.join(`user:${socket.userId}`)

    // Admins and managers get live feed room
    if (['admin', 'manager'].includes(socket.userRole)) {
      socket.join('admin-room')
    }

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.userId}`)
    })
  })

  return io
}

// Helper to emit to all admins/managers
export function emitToAdmins(event, data) {
  if (global.io) {
    global.io.to('admin-room').emit(event, { ...data, ts: Date.now() })
  }
}

// Helper to emit to a specific user
export function emitToUser(userId, event, data) {
  if (global.io) {
    global.io.to(`user:${userId}`).emit(event, { ...data, ts: Date.now() })
  }
}

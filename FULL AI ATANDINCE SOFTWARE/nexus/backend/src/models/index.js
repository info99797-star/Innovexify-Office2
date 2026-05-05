import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

const { Schema, model } = mongoose

// ── User ──────────────────────────────────────────────────
const userSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password_hash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'manager', 'employee'], default: 'employee' },
  is_active: { type: Boolean, default: true },
  last_login: Date,
  reset_token: String,
  reset_token_expires: Date
}, { timestamps: true })

userSchema.methods.comparePassword = async function(password) {
  return bcrypt.compare(password, this.password_hash)
}

userSchema.pre('save', async function(next) {
  if (!this.isModified('password_hash')) return next()
  if (!this.password_hash.startsWith('$2')) {
    this.password_hash = await bcrypt.hash(this.password_hash, 12)
  }
  next()
})

export const User = model('User', userSchema)

// ── Employee Profile ──────────────────────────────────────
const profileSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  full_name: { type: String, required: true, trim: true },
  department: String,
  job_title: String,
  phone: String,
  address: String,
  date_of_birth: Date,
  date_of_joining: Date,
  mac_address: { type: String, lowercase: true, sparse: true },
  device_name: String,
  avatar_url: String,
  employee_id: { type: String, unique: true, sparse: true },
  salary: Number,
  skills: [String],
  education: [{
    institution: String, degree: String,
    field: String, year: Number
  }],
  work_experience: [{
    company: String, role: String,
    from: Date, to: Date, description: String
  }],
  documents: [{
    doc_type: { type: String, enum: ['cv', 'id', 'contract', 'certificate', 'other'] },
    file_url: String, file_name: String,
    file_size: Number, uploaded_at: { type: Date, default: Date.now }
  }],
  ai_summary: String,
  ai_summary_updated: Date
}, { timestamps: true })

export const EmployeeProfile = model('EmployeeProfile', profileSchema)

// ── Attendance Log ────────────────────────────────────────
const attendanceSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  check_in: Date,
  check_out: Date,
  late_minutes: { type: Number, default: 0 },
  early_leave_minutes: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['on_time', 'late', 'absent', 'leave', 'half_day'],
    default: 'on_time'
  },
  mac_address: String,
  ip_address: String,
  notes: String
}, { timestamps: true })

attendanceSchema.index({ user_id: 1, date: 1 }, { unique: true })
attendanceSchema.index({ date: 1 })

export const AttendanceLog = model('AttendanceLog', attendanceSchema)

// ── WiFi Session ──────────────────────────────────────────
const wifiSessionSchema = new Schema({
  mac_address: { type: String, required: true, lowercase: true },
  ip_address: String,
  device_name: String,
  connected_at: { type: Date, default: Date.now },
  disconnected_at: Date,
  matched_user: { type: Schema.Types.ObjectId, ref: 'User' },
  is_known: { type: Boolean, default: false }
}, { timestamps: true })

wifiSessionSchema.index({ mac_address: 1, connected_at: -1 })

export const WifiSession = model('WifiSession', wifiSessionSchema)

// ── Leave Request ─────────────────────────────────────────
const leaveSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  leave_type: {
    type: String,
    enum: ['annual', 'sick', 'emergency', 'maternity', 'paternity', 'unpaid'],
    required: true
  },
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  days: { type: Number, required: true },
  reason: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  approved_by: { type: Schema.Types.ObjectId, ref: 'User' },
  approved_at: Date,
  rejection_reason: String
}, { timestamps: true })

export const LeaveRequest = model('LeaveRequest', leaveSchema)

// ── Notification ──────────────────────────────────────────
const notificationSchema = new Schema({
  user_id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  type: {
    type: String,
    enum: ['checkin', 'checkout', 'leave_approved', 'leave_rejected',
           'leave_request', 'alert', 'ai_insight', 'system'],
    default: 'system'
  },
  title: { type: String, required: true },
  message: String,
  is_read: { type: Boolean, default: false },
  metadata: Schema.Types.Mixed
}, { timestamps: true })

notificationSchema.index({ user_id: 1, is_read: 1 })

export const Notification = model('Notification', notificationSchema)

// ── Activity Log ──────────────────────────────────────────
const activitySchema = new Schema({
  actor_id: { type: Schema.Types.ObjectId, ref: 'User' },
  actor_name: String,
  action: { type: String, required: true },
  resource_type: String,
  resource_id: String,
  metadata: Schema.Types.Mixed,
  ip_address: String
}, { timestamps: true })

activitySchema.index({ createdAt: -1 })

export const ActivityLog = model('ActivityLog', activitySchema)

// ── Unknown Device ────────────────────────────────────────
const unknownDeviceSchema = new Schema({
  mac_address: { type: String, required: true, lowercase: true },
  ip_address: String,
  first_seen: { type: Date, default: Date.now },
  last_seen: { type: Date, default: Date.now },
  seen_count: { type: Number, default: 1 },
  is_blocked: { type: Boolean, default: false }
})

unknownDeviceSchema.index({ mac_address: 1 }, { unique: true })

export const UnknownDevice = model('UnknownDevice', unknownDeviceSchema)

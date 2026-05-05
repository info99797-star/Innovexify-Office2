import 'dotenv/config'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import { User, EmployeeProfile, AttendanceLog } from '../models/index.js'

async function seed() {
  console.log('🌱 Seeding Nexus database...')
  await mongoose.connect(process.env.MONGODB_URI, { dbName: 'nexus' })

  // ── Admin: Asim Saleem ─────────────────────────────────
  const adminEmail = process.env.ADMIN_EMAIL || 'asim.saleem@nexus.com'
  const adminPass = process.env.ADMIN_PASSWORD || 'Nexus@Admin2024'
  const adminName = process.env.ADMIN_NAME || 'Asim Saleem'

  let admin = await User.findOne({ email: adminEmail })
  if (!admin) {
    admin = await User.create({
      email: adminEmail,
      password_hash: await bcrypt.hash(adminPass, 12),
      role: 'admin',
      is_active: true
    })
    await EmployeeProfile.create({
      user_id: admin._id,
      full_name: adminName,
      department: 'Management',
      job_title: 'System Administrator',
      employee_id: 'EMP0001',
      date_of_joining: new Date(),
      skills: ['Leadership', 'Administration', 'System Management'],
      phone: '+92-300-0000000'
    })
    console.log(`✅ Admin created: ${adminEmail} / ${adminPass}`)
  } else {
    console.log(`ℹ️  Admin already exists: ${adminEmail}`)
  }

  // ── Sample Employees ───────────────────────────────────
  const sampleEmployees = [
    { email: 'sara.akram@nexus.com', name: 'Sara Akram', dept: 'Engineering', title: 'Senior Developer', mac: 'aa:bb:cc:11:22:33' },
    { email: 'kamran.malik@nexus.com', name: 'Kamran Malik', dept: 'Design', title: 'UI/UX Designer', mac: 'dd:ee:ff:44:55:66' },
    { email: 'fatima.asif@nexus.com', name: 'Fatima Asif', dept: 'Marketing', title: 'Marketing Manager', mac: 'gg:hh:ii:77:88:99' },
    { email: 'usman.rauf@nexus.com', name: 'Usman Rauf', dept: 'Engineering', title: 'Backend Developer', mac: 'jj:kk:ll:aa:bb:cc' },
    { email: 'zara.hussain@nexus.com', name: 'Zara Hussain', dept: 'HR', title: 'HR Specialist', mac: 'mm:nn:oo:dd:ee:ff' },
    { email: 'ali.hassan@nexus.com', name: 'Ali Hassan', dept: 'Sales', title: 'Sales Executive', mac: null },
    { email: 'nadia.baig@nexus.com', name: 'Nadia Baig', dept: 'Finance', title: 'Financial Analyst', mac: null },
  ]

  for (let i = 0; i < sampleEmployees.length; i++) {
    const emp = sampleEmployees[i]
    let user = await User.findOne({ email: emp.email })
    if (!user) {
      user = await User.create({
        email: emp.email,
        password_hash: await bcrypt.hash('Employee@123', 12),
        role: 'employee',
        is_active: true
      })
    }
    let profile = await EmployeeProfile.findOne({ user_id: user._id })
    if (!profile) {
      await EmployeeProfile.create({
        user_id: user._id,
        full_name: emp.name,
        department: emp.dept,
        job_title: emp.title,
        employee_id: `EMP${String(i + 2).padStart(4, '0')}`,
        mac_address: emp.mac,
        date_of_joining: new Date(Date.now() - Math.random() * 365 * 86400000),
        skills: ['Communication', 'Teamwork', emp.title.split(' ')[0]],
        salary: 60000 + Math.floor(Math.random() * 40000)
      })
    }

    // Seed last 14 days attendance
    for (let d = 13; d >= 0; d--) {
      const date = new Date(Date.now() - d * 86400000)
      if (date.getDay() === 0 || date.getDay() === 6) continue // skip weekends
      const dateStr = date.toISOString().split('T')[0]
      const exists = await AttendanceLog.findOne({ user_id: user._id, date: dateStr })
      if (!exists) {
        const rand = Math.random()
        let status = 'on_time', lateMin = 0
        if (rand > 0.85) { status = 'late'; lateMin = Math.floor(Math.random() * 45) + 5 }
        else if (rand > 0.95) { status = 'absent' }

        if (status !== 'absent') {
          const checkin = new Date(date)
          checkin.setHours(9, lateMin, 0, 0)
          const checkout = new Date(date)
          checkout.setHours(17 + Math.floor(Math.random() * 2), Math.floor(Math.random() * 60), 0, 0)

          await AttendanceLog.create({
            user_id: user._id,
            date: dateStr,
            check_in: checkin,
            check_out: checkout,
            late_minutes: lateMin,
            status,
            mac_address: emp.mac,
            ip_address: `192.168.1.${10 + i}`
          })
        }
      }
    }
  }

  console.log(`✅ Seeded ${sampleEmployees.length} sample employees`)
  console.log('\n🎉 Database seeded successfully!')
  console.log('─'.repeat(50))
  console.log(`Admin Login:`)
  console.log(`  Email:    ${adminEmail}`)
  console.log(`  Password: ${adminPass}`)
  console.log(`  Name:     ${adminName}`)
  console.log('─'.repeat(50))
  console.log('Employee Login (all):')
  console.log('  Password: Employee@123')
  console.log('─'.repeat(50))

  await mongoose.disconnect()
  process.exit(0)
}

seed().catch(err => {
  console.error('Seed failed:', err)
  process.exit(1)
})

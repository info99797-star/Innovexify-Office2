'use client'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { format, parseISO } from 'date-fns'

// ── Attendance Page ───────────────────────────────────────
export function AttendancePage() {
  const { user } = useAuthStore()
  const [logs, setLogs] = useState<any[]>([])
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year] = useState(new Date().getFullYear())
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  useEffect(() => { fetchLogs() }, [month])

  async function fetchLogs() {
    const res = await api.get('/attendance/my', { params: { month, year } })
    setLogs(res.data.data || [])
  }

  const statusStyle: any = {
    on_time: { bg: 'rgba(34,197,94,0.1)', color: '#22c55e', label: 'On time' },
    late: { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b', label: 'Late' },
    absent: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444', label: 'Absent' },
    leave: { bg: 'rgba(99,102,241,0.1)', color: '#6366f1', label: 'Leave' }
  }

  const onTime = logs.filter(l => l.status === 'on_time').length
  const late = logs.filter(l => l.status === 'late').length

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text-1)' }}>My Attendance</h1>
        <div style={{ display: 'flex', gap: 4 }}>
          {months.map((m, i) => (
            <button key={m} onClick={() => setMonth(i+1)} style={{
              padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border)',
              background: month === i+1 ? '#6366f1' : 'var(--surface)',
              color: month === i+1 ? 'white' : 'var(--text-2)',
              fontSize: 12, cursor: 'pointer', fontWeight: month === i+1 ? 600 : 400
            }}>{m}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
        {[
          { label: 'Days present', value: logs.length, color: '#6366f1' },
          { label: 'On time', value: onTime, color: '#22c55e' },
          { label: 'Late arrivals', value: late, color: '#f59e0b' }
        ].map(s => (
          <div key={s.label} style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 16, borderTop: `3px solid ${s.color}` }}>
            <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-1)' }}>{s.value}</div>
          </div>
        ))}
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
              {['Date', 'Check-in', 'Check-out', 'Duration', 'Status', 'Late (min)'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {logs.map(log => {
              const dur = log.check_in && log.check_out
                ? Math.round((new Date(log.check_out).getTime() - new Date(log.check_in).getTime()) / 3600000 * 10) / 10
                : null
              const s = statusStyle[log.status] || statusStyle.on_time
              return (
                <tr key={log._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '11px 16px', fontSize: 13, color: 'var(--text-1)' }}>{format(parseISO(log.date), 'EEE, MMM d')}</td>
                  <td style={{ padding: '11px 16px', fontSize: 13, fontFamily: 'monospace' }}>{log.check_in ? format(new Date(log.check_in), 'hh:mm a') : '—'}</td>
                  <td style={{ padding: '11px 16px', fontSize: 13, fontFamily: 'monospace' }}>{log.check_out ? format(new Date(log.check_out), 'hh:mm a') : '—'}</td>
                  <td style={{ padding: '11px 16px', fontSize: 13, color: 'var(--text-2)' }}>{dur ? `${dur}h` : '—'}</td>
                  <td style={{ padding: '11px 16px' }}>
                    <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 500, background: s.bg, color: s.color }}>{s.label}</span>
                  </td>
                  <td style={{ padding: '11px 16px', fontSize: 13, color: log.late_minutes > 0 ? '#f59e0b' : 'var(--text-3)' }}>{log.late_minutes || 0}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {logs.length === 0 && <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>No attendance records for {months[month-1]}</div>}
      </div>
    </div>
  )
}

// ── Leave Page ────────────────────────────────────────────
export function LeavePage() {
  const { user } = useAuthStore()
  const [leaves, setLeaves] = useState<any[]>([])
  const [pending, setPending] = useState<any[]>([])
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ leave_type: 'annual', start_date: '', end_date: '', reason: '' })
  const [submitting, setSubmitting] = useState(false)
  const isAdmin = user?.role !== 'employee'

  useEffect(() => {
    fetchLeaves()
    if (isAdmin) fetchPending()
  }, [])

  async function fetchLeaves() {
    const res = await api.get('/leaves/my')
    setLeaves(res.data.data || [])
  }

  async function fetchPending() {
    const res = await api.get('/leaves', { params: { status: 'pending' } })
    setPending(res.data.data || [])
  }

  async function submitLeave(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await api.post('/leaves', form)
      setShowForm(false)
      fetchLeaves()
    } catch (err: any) { alert(err.response?.data?.message || 'Failed') }
    finally { setSubmitting(false) }
  }

  async function handleApprove(id: string) {
    await api.patch(`/leaves/${id}/approve`)
    fetchPending()
  }

  async function handleReject(id: string) {
    const reason = prompt('Rejection reason (optional):')
    await api.patch(`/leaves/${id}/reject`, { rejection_reason: reason || '' })
    fetchPending()
  }

  const statusStyle: any = {
    pending: { bg: 'rgba(245,158,11,0.1)', color: '#f59e0b' },
    approved: { bg: 'rgba(34,197,94,0.1)', color: '#22c55e' },
    rejected: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text-1)' }}>Leave Management</h1>
        <button onClick={() => setShowForm(true)} style={{ padding: '8px 16px', background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>+ Apply for Leave</button>
      </div>

      {isAdmin && pending.length > 0 && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20, marginBottom: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Pending Approvals ({pending.length})</h3>
          {pending.map(l => (
            <div key={l._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{l.profile?.full_name || 'Employee'}</div>
                <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{l.leave_type} · {l.days} day{l.days > 1 ? 's' : ''} · {format(new Date(l.start_date), 'MMM d')} – {format(new Date(l.end_date), 'MMM d')}</div>
                {l.reason && <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>"{l.reason}"</div>}
              </div>
              <button onClick={() => handleApprove(l._id)} style={{ padding: '6px 14px', background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 6, color: '#22c55e', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>Approve</button>
              <button onClick={() => handleReject(l._id)} style={{ padding: '6px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, color: '#ef4444', cursor: 'pointer', fontSize: 12, fontWeight: 500 }}>Reject</button>
            </div>
          ))}
        </div>
      )}

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 14 }}>My Leave History</div>
        {leaves.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>No leave requests yet</div>
        ) : leaves.map(l => (
          <div key={l._id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 20px', borderBottom: '1px solid var(--border)' }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)', textTransform: 'capitalize' }}>{l.leave_type} leave</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{format(new Date(l.start_date), 'MMM d')} – {format(new Date(l.end_date), 'MMM d, yyyy')} · {l.days} day{l.days > 1 ? 's' : ''}</div>
              {l.reason && <div style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 2 }}>"{l.reason}"</div>}
            </div>
            <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 500, ...(statusStyle[l.status] || statusStyle.pending) }}>{l.status}</span>
          </div>
        ))}
      </div>

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div style={{ background: 'var(--surface)', borderRadius: 12, padding: 28, width: 440 }}>
            <div style={{ display: 'flex', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, flex: 1 }}>Apply for Leave</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: 'var(--text-3)' }}>×</button>
            </div>
            <form onSubmit={submitLeave}>
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 5, fontWeight: 500 }}>Leave Type</label>
                <select value={form.leave_type} onChange={e => setForm(p => ({ ...p, leave_type: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }}>
                  {['annual','sick','emergency','maternity','paternity','unpaid'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                {[['start_date','Start date'],['end_date','End date']].map(([k,l]) => (
                  <div key={k}>
                    <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 5, fontWeight: 500 }}>{l}</label>
                    <input type="date" value={(form as any)[k]} onChange={e => setForm(p => ({ ...p, [k]: e.target.value }))} required
                      style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }} />
                  </div>
                ))}
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 5, fontWeight: 500 }}>Reason (optional)</label>
                <textarea value={form.reason} onChange={e => setForm(p => ({ ...p, reason: e.target.value }))} rows={3} placeholder="Provide a reason..."
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none', resize: 'vertical' }} />
              </div>
              <button type="submit" disabled={submitting} style={{ width: '100%', padding: 11, background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                {submitting ? 'Submitting...' : 'Submit Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Profile Page ──────────────────────────────────────────
export function ProfilePage() {
  const { user } = useAuthStore()
  const [profile, setProfile] = useState<any>(null)
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState<any>({})
  const [macForm, setMacForm] = useState({ mac_address: '', device_name: '' })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get('/employees/me/profile').then(res => {
      setProfile(res.data.data)
      setForm(res.data.data || {})
    })
  }, [])

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setSaving(true)
    try {
      const res = await api.put('/employees/me/profile', {
        full_name: form.full_name, phone: form.phone, skills: form.skills
      })
      setProfile(res.data.data); setEditing(false)
    } catch {} finally { setSaving(false) }
  }

  async function registerMAC(e: React.FormEvent) {
    e.preventDefault()
    try {
      await api.put('/employees/me/mac', macForm)
      alert('Device registered! WiFi attendance will now auto-record.')
      api.get('/employees/me/profile').then(r => setProfile(r.data.data))
    } catch (err: any) { alert(err.response?.data?.message || 'Failed') }
  }

  if (!profile) return <div style={{ color: 'var(--text-3)', padding: 20 }}>Loading...</div>

  const initials = profile.full_name?.split(' ').map((n: string) => n[0]).join('').slice(0,2) || 'EE'

  return (
    <div style={{ maxWidth: 700 }}>
      <h1 style={{ fontSize: 20, fontWeight: 600, marginBottom: 20, color: 'var(--text-1)' }}>My Profile</h1>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 24, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 24 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 600, color: '#6366f1' }}>{initials}</div>
          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 18, fontWeight: 600, color: 'var(--text-1)' }}>{profile.full_name}</h2>
            <p style={{ color: 'var(--text-3)', fontSize: 13 }}>{profile.job_title} · {profile.department}</p>
            <p style={{ color: 'var(--text-3)', fontSize: 12, marginTop: 2 }}>{profile.employee_id} · {user?.email}</p>
          </div>
          <button onClick={() => setEditing(!editing)} style={{ padding: '7px 14px', border: '1px solid var(--border)', background: 'var(--surface)', borderRadius: 8, cursor: 'pointer', fontSize: 12, color: 'var(--text-2)' }}>{editing ? 'Cancel' : 'Edit'}</button>
        </div>

        {editing ? (
          <form onSubmit={saveProfile}>
            {[['full_name','Full Name'],['phone','Phone']].map(([k,l]) => (
              <div key={k} style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 4 }}>{l}</label>
                <input value={form[k] || ''} onChange={e => setForm((p: any) => ({ ...p, [k]: e.target.value }))}
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }} />
              </div>
            ))}
            <button type="submit" disabled={saving} style={{ padding: '9px 20px', background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {[
              { label: 'Phone', value: profile.phone || '—' },
              { label: 'Joined', value: profile.date_of_joining ? format(new Date(profile.date_of_joining), 'MMM d, yyyy') : '—' },
              { label: 'Skills', value: profile.skills?.join(', ') || '—' },
              { label: 'MAC Address', value: profile.mac_address || 'Not set' },
            ].map(f => (
              <div key={f.label}>
                <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 2 }}>{f.label}</div>
                <div style={{ fontSize: 13, color: 'var(--text-1)' }}>{f.value}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* WiFi Device Registration */}
      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 24 }}>
        <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 6, color: 'var(--text-1)' }}>📡 WiFi Auto-Attendance Setup</h3>
        <p style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 20 }}>Register your device MAC address to enable automatic attendance when you connect to office WiFi.</p>
        <form onSubmit={registerMAC} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, alignItems: 'end' }}>
          {[['mac_address','MAC Address','aa:bb:cc:dd:ee:ff'],['device_name','Device Name','My MacBook']].map(([k,l,p]) => (
            <div key={k}>
              <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 4 }}>{l}</label>
              <input value={(macForm as any)[k]} placeholder={p} onChange={e => setMacForm(prev => ({ ...prev, [k]: e.target.value }))} required={k === 'mac_address'}
                style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none', fontFamily: 'monospace' }} />
            </div>
          ))}
          <button type="submit" style={{ padding: '9px 16px', background: '#6366f1', color: 'white', border: 'none', borderRadius: 7, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>Register</button>
        </form>
        {profile.mac_address && (
          <div style={{ marginTop: 12, padding: 12, background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8, fontSize: 12, color: '#22c55e' }}>
            ✓ Device registered: <strong style={{ fontFamily: 'monospace' }}>{profile.mac_address}</strong> — {profile.device_name || 'unnamed device'}
          </div>
        )}
      </div>
    </div>
  )
}

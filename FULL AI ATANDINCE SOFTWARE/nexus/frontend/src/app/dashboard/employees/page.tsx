'use client'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { format } from 'date-fns'

export default function EmployeesPage() {
  const { user } = useAuthStore()
  const [employees, setEmployees] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [selected, setSelected] = useState<any>(null)
  const [form, setForm] = useState({ email: '', password: '', full_name: '', department: '', job_title: '', role: 'employee', salary: '' })
  const [adding, setAdding] = useState(false)
  const [aiSummary, setAiSummary] = useState<string>('')
  const [summaryLoading, setSummaryLoading] = useState(false)

  const depts = ['Engineering', 'Design', 'Marketing', 'HR', 'Finance', 'Sales', 'Operations', 'Management']

  useEffect(() => { fetchEmployees() }, [])

  async function fetchEmployees() {
    try {
      const res = await api.get('/employees', { params: { limit: 100 } })
      setEmployees(res.data.data || [])
    } catch {} finally { setLoading(false) }
  }

  async function addEmployee(e: React.FormEvent) {
    e.preventDefault()
    setAdding(true)
    try {
      await api.post('/admin/employees', { ...form, salary: Number(form.salary) })
      setShowAdd(false)
      setForm({ email: '', password: '', full_name: '', department: '', job_title: '', role: 'employee', salary: '' })
      fetchEmployees()
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to add employee')
    } finally { setAdding(false) }
  }

  async function generateSummary(emp: any) {
    setSummaryLoading(true)
    setAiSummary('')
    try {
      const res = await api.post(`/ai/summary/${emp.user_id?._id || emp.user_id}`)
      setAiSummary(res.data.summary)
    } catch { setAiSummary('Could not generate summary. Check AI configuration.') }
    finally { setSummaryLoading(false) }
  }

  async function toggleStatus(emp: any) {
    const newStatus = !emp.user_id?.is_active
    await api.patch(`/employees/${emp.user_id?._id || emp.user_id}/status`, { is_active: newStatus })
    fetchEmployees()
    if (selected?._id === emp._id) setSelected({ ...selected, user_id: { ...selected.user_id, is_active: newStatus } })
  }

  const filtered = employees.filter(e =>
    e.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    e.department?.toLowerCase().includes(search.toLowerCase())
  )

  const initials = (name: string) => name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() || 'EE'
  const roleColors: any = { admin: '#6366f1', manager: '#8b5cf6', employee: '#22c55e' }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: selected ? '1fr 360px' : '1fr', gap: 20 }}>
      {/* List */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text-1)' }}>Employees</h1>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search name or department..."
            style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', width: 220, outline: 'none' }}
          />
          {user?.role === 'admin' && (
            <button onClick={() => setShowAdd(true)} style={{ padding: '8px 16px', background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>+ Add Employee</button>
          )}
        </div>

        {loading ? <div style={{ color: 'var(--text-3)', padding: 20 }}>Loading...</div> : (
          <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
                  {['Employee', 'Department', 'Role', 'Joined', 'Status', ''].map(h => (
                    <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', letterSpacing: '0.05em', textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(emp => (
                  <tr key={emp._id} style={{ borderBottom: '1px solid var(--border)', cursor: 'pointer', transition: 'background 0.1s' }}
                    onClick={() => { setSelected(emp); setAiSummary('') }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--surface-2)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: '50%', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 600, color: '#6366f1' }}>{initials(emp.full_name)}</div>
                        <div>
                          <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--text-1)' }}>{emp.full_name}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{emp.user_id?.email}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-2)' }}>{emp.department || '—'}<br/><span style={{ fontSize: 11, color: 'var(--text-3)' }}>{emp.job_title}</span></td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 20, background: `${roleColors[emp.user_id?.role || 'employee']}22`, color: roleColors[emp.user_id?.role || 'employee'], fontWeight: 500 }}>
                        {emp.user_id?.role || 'employee'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-3)' }}>{emp.date_of_joining ? format(new Date(emp.date_of_joining), 'MMM d, yyyy') : '—'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: 11, padding: '3px 8px', borderRadius: 20, fontWeight: 500, background: emp.user_id?.is_active ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: emp.user_id?.is_active ? '#22c55e' : '#ef4444' }}>
                        {emp.user_id?.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{ fontSize: 12, color: '#6366f1' }}>View →</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>No employees found</div>
            )}
          </div>
        )}
      </div>

      {/* Detail panel */}
      {selected && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden', height: 'fit-content', position: 'sticky', top: 0 }}>
          <div style={{ padding: 20, borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start' }}>
            <div style={{ flex: 1 }}>
              <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 600, color: '#6366f1', marginBottom: 12 }}>{initials(selected.full_name)}</div>
              <div style={{ fontWeight: 600, fontSize: 16, color: 'var(--text-1)' }}>{selected.full_name}</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{selected.job_title} · {selected.department}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 4 }}>{selected.employee_id}</div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: 'var(--text-3)' }}>×</button>
          </div>

          <div style={{ padding: '16px 20px' }}>
            {[
              { label: 'Email', value: selected.user_id?.email },
              { label: 'Phone', value: selected.phone || '—' },
              { label: 'MAC Address', value: selected.mac_address || 'Not registered' },
              { label: 'Skills', value: selected.skills?.join(', ') || '—' },
            ].map(f => (
              <div key={f.label} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 2 }}>{f.label}</div>
                <div style={{ fontSize: 13, color: 'var(--text-1)' }}>{f.value}</div>
              </div>
            ))}
          </div>

          {/* AI Summary */}
          <div style={{ padding: '0 20px 20px' }}>
            <button
              onClick={() => generateSummary(selected)}
              disabled={summaryLoading}
              style={{ width: '100%', padding: '8px', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 8, color: '#6366f1', cursor: 'pointer', fontSize: 13, fontWeight: 500, marginBottom: 12 }}
            >✦ {summaryLoading ? 'Generating...' : 'Generate AI Summary'}</button>

            {aiSummary && (
              <div style={{ padding: 14, background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.1)', borderRadius: 8, fontSize: 13, color: 'var(--text-2)', lineHeight: 1.7 }}>
                {aiSummary}
              </div>
            )}

            {user?.role === 'admin' && (
              <button onClick={() => toggleStatus(selected)} style={{
                width: '100%', marginTop: 12, padding: '8px',
                background: 'transparent',
                border: `1px solid ${selected.user_id?.is_active ? '#ef4444' : '#22c55e'}`,
                borderRadius: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500,
                color: selected.user_id?.is_active ? '#ef4444' : '#22c55e'
              }}>{selected.user_id?.is_active ? 'Deactivate' : 'Activate'} Account</button>
            )}
          </div>
        </div>
      )}

      {/* Add Employee Modal */}
      {showAdd && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 200 }}>
          <div style={{ background: 'var(--surface)', borderRadius: 12, padding: 28, width: 480, maxHeight: '90vh', overflow: 'auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 600, flex: 1 }}>Add Employee</h2>
              <button onClick={() => setShowAdd(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: 'var(--text-3)' }}>×</button>
            </div>
            <form onSubmit={addEmployee}>
              {[
                { key: 'full_name', label: 'Full Name', type: 'text', placeholder: 'e.g. Sara Akram' },
                { key: 'email', label: 'Email', type: 'email', placeholder: 'sara@company.com' },
                { key: 'password', label: 'Password', type: 'password', placeholder: 'Min 8 characters' },
                { key: 'job_title', label: 'Job Title', type: 'text', placeholder: 'e.g. Senior Developer' },
                { key: 'salary', label: 'Monthly Salary (PKR)', type: 'number', placeholder: '80000' },
              ].map(f => (
                <div key={f.key} style={{ marginBottom: 14 }}>
                  <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 5, fontWeight: 500 }}>{f.label}</label>
                  <input
                    type={f.type} value={(form as any)[f.key]} placeholder={f.placeholder}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    required={f.key !== 'salary'}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }}
                  />
                </div>
              ))}
              <div style={{ marginBottom: 14 }}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 5, fontWeight: 500 }}>Department</label>
                <select value={form.department} onChange={e => setForm(prev => ({ ...prev, department: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }}>
                  <option value="">Select department</option>
                  {depts.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: 12, color: 'var(--text-2)', marginBottom: 5, fontWeight: 500 }}>Role</label>
                <select value={form.role} onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}
                  style={{ width: '100%', padding: '9px 12px', border: '1px solid var(--border)', borderRadius: 7, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', outline: 'none' }}>
                  <option value="employee">Employee</option>
                  <option value="manager">Manager</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <button type="submit" disabled={adding} style={{ width: '100%', padding: 11, background: '#6366f1', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                {adding ? 'Adding...' : 'Add Employee'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

'use client'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

export default function ReportsPage() {
  const [report, setReport] = useState<any[]>([])
  const [month, setMonth] = useState(new Date().getMonth() + 1)
  const [year] = useState(new Date().getFullYear())
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

  useEffect(() => { fetchReport() }, [month])

  async function fetchReport() {
    const res = await api.get('/reports/attendance', { params: { month, year } })
    setReport(res.data.data || [])
  }

  const totalPresent = report.reduce((a, r) => a + r.total_days, 0)
  const totalLate = report.reduce((a, r) => a + r.late, 0)
  const COLORS = ['#6366f1','#f59e0b','#22c55e','#ef4444']

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text-1)' }}>Reports & Analytics</h1>
        <div style={{ display: 'flex', gap: 4 }}>
          {months.map((m, i) => (
            <button key={m} onClick={() => setMonth(i+1)} style={{ padding: '5px 10px', borderRadius: 6, border: '1px solid var(--border)', background: month === i+1 ? '#6366f1' : 'var(--surface)', color: month === i+1 ? 'white' : 'var(--text-2)', fontSize: 12, cursor: 'pointer' }}>{m}</button>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, marginBottom: 20 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Attendance by employee</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={report.slice(0, 10)}>
              <XAxis dataKey="employee" tickFormatter={n => n.split(' ')[0]} tick={{ fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="total_days" name="Present" fill="#6366f1" radius={[4,4,0,0]} />
              <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16 }}>Summary</h3>
          <PieChart width={180} height={160}>
            <Pie data={[{name:'On time',value:totalPresent-totalLate},{name:'Late',value:totalLate}]} cx={90} cy={80} outerRadius={70} dataKey="value">
              {['#6366f1','#f59e0b'].map((c, i) => <Cell key={i} fill={c} />)}
            </Pie>
            <Tooltip />
          </PieChart>
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: 12, color: 'var(--text-2)' }}>Total records: <strong>{totalPresent}</strong></div>
            <div style={{ fontSize: 12, color: 'var(--text-2)' }}>Late arrivals: <strong>{totalLate}</strong></div>
          </div>
        </div>
      </div>

      <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
              {['Employee','Department','Present','On time','Late','Avg Late (min)'].map(h => (
                <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {report.map((r, i) => (
              <tr key={i} style={{ borderBottom: '1px solid var(--border)' }}>
                <td style={{ padding: '11px 16px', fontSize: 13, fontWeight: 500, color: 'var(--text-1)' }}>{r.employee}</td>
                <td style={{ padding: '11px 16px', fontSize: 12, color: 'var(--text-2)' }}>{r.department || '—'}</td>
                <td style={{ padding: '11px 16px', fontSize: 13 }}>{r.total_days}</td>
                <td style={{ padding: '11px 16px' }}><span style={{ color: '#22c55e', fontSize: 13 }}>{r.on_time}</span></td>
                <td style={{ padding: '11px 16px' }}><span style={{ color: r.late > 0 ? '#f59e0b' : 'var(--text-3)', fontSize: 13 }}>{r.late}</span></td>
                <td style={{ padding: '11px 16px', fontSize: 13, color: 'var(--text-2)' }}>{r.avg_late_minutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {report.length === 0 && <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)' }}>No data for {months[month-1]}</div>}
      </div>
    </div>
  )
}

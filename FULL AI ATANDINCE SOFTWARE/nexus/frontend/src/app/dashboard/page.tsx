'use client'
import { useEffect, useState, useCallback } from 'react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts'
import { useAuthStore } from '@/store/auth'
import { useLiveFeed } from '@/hooks/useSocket'
import api from '@/lib/api'
import { format } from 'date-fns'

function StatCard({ label, value, sub, color = '#6366f1', delta }: any) {
  return (
    <div style={{
      background: 'var(--surface)', border: '1px solid var(--border)',
      borderRadius: 10, padding: '16px 20px',
      borderTop: `3px solid ${color}`
    }}>
      <div style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 500, marginBottom: 8, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-1)', lineHeight: 1, marginBottom: 6 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: delta > 0 ? '#22c55e' : delta < 0 ? '#ef4444' : 'var(--text-3)' }}>{sub}</div>}
    </div>
  )
}

function FeedItem({ item }: { item: any }) {
  const colors: any = {
    checkin: { bg: 'rgba(34,197,94,0.1)', text: '#22c55e', label: 'Checked in' },
    checkout: { bg: 'rgba(99,102,241,0.1)', text: '#6366f1', label: 'Checked out' },
    alert: { bg: 'rgba(239,68,68,0.1)', text: '#ef4444', label: '⚠ Unknown device' }
  }
  const c = colors[item.type] || colors.checkin
  const initials = item.name?.split(' ').map((n: string) => n[0]).join('').slice(0,2) || '??'

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '10px 0', borderBottom: '1px solid var(--border)',
      animation: 'slideUp 0.3s ease-out'
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%',
        background: c.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 12, fontWeight: 600, color: c.text, flexShrink: 0
      }}>{item.type === 'alert' ? '!' : initials}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)' }}>
          {item.type === 'alert' ? `Unknown MAC: ${item.mac}` : item.name}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-3)' }}>
          {item.department && `${item.department} · `}
          {new Date(item.time || item.ts).toLocaleTimeString()}
          {item.late_minutes > 0 && ` · ${item.late_minutes}m late`}
        </div>
      </div>
      <span style={{
        fontSize: 11, padding: '3px 10px', borderRadius: 20,
        background: c.bg, color: c.text, fontWeight: 500, whiteSpace: 'nowrap'
      }}>{c.label}</span>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuthStore()
  const feedEvents = useLiveFeed()
  const [stats, setStats] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [todayLogs, setTodayLogs] = useState<any[]>([])

  const isAdmin = user?.role === 'admin' || user?.role === 'manager'

  const fetchData = useCallback(async () => {
    try {
      if (isAdmin) {
        const [dashRes, todayRes] = await Promise.all([
          api.get('/reports/dashboard'),
          api.get('/attendance/today')
        ])
        setStats(dashRes.data.data)
        setTodayLogs(todayRes.data.data || [])
      } else {
        const myRes = await api.get('/employees/me/profile')
        setStats({ me: myRes.data.data })
      }
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => { fetchData() }, [fetchData])

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 300 }}>
        <div style={{ color: 'var(--text-3)', fontSize: 14 }}>Loading dashboard...</div>
      </div>
    )
  }

  // Employee view
  if (!isAdmin) {
    const me = stats?.me
    const today = me?.today_attendance
    return (
      <div style={{ maxWidth: 800 }}>
        <h1 style={{ fontSize: 22, fontWeight: 600, marginBottom: 4, color: 'var(--text-1)' }}>
          Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user?.full_name?.split(' ')[0]}
        </h1>
        <p style={{ color: 'var(--text-3)', marginBottom: 24 }}>{format(new Date(), 'EEEE, MMMM d yyyy')}</p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 16, marginBottom: 24 }}>
          <StatCard label="Status today" value={today ? (today.status === 'on_time' ? '✓ On time' : today.status === 'late' ? '⚠ Late' : today.status) : '— Absent'} color={today?.status === 'on_time' ? '#22c55e' : today?.status === 'late' ? '#f59e0b' : '#ef4444'} />
          <StatCard label="Check-in" value={today?.check_in ? new Date(today.check_in).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '—'} color="#6366f1" />
          <StatCard label="Check-out" value={today?.check_out ? new Date(today.check_out).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '—'} color="#8b5cf6" />
        </div>

        {!today && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
            <button onClick={() => api.post('/attendance/manual-checkin').then(fetchData)} style={{
              padding: '10px 20px', background: '#22c55e', color: 'white',
              border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 500
            }}>Manual Check-in</button>
          </div>
        )}
        {today?.check_in && !today?.check_out && (
          <button onClick={() => api.post('/attendance/manual-checkout').then(fetchData)} style={{
            padding: '10px 20px', background: '#6366f1', color: 'white',
            border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 500, marginBottom: 24
          }}>Check Out</button>
        )}
      </div>
    )
  }

  const weekly = stats?.weekly || []

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-1)', marginBottom: 4 }}>Dashboard</h1>
          <p style={{ color: 'var(--text-3)', fontSize: 13 }}>{format(new Date(), 'EEEE, MMMM d yyyy')}</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={fetchData} style={{
            padding: '8px 14px', background: 'var(--surface)',
            border: '1px solid var(--border)', borderRadius: 8,
            fontSize: 13, cursor: 'pointer', color: 'var(--text-2)'
          }}>↺ Refresh</button>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        <StatCard label="Present today" value={stats?.today?.present ?? 0} sub={`↑ ${Math.max(0, (stats?.today?.present ?? 0) - (stats?.yesterday?.present ?? 0))} vs yesterday`} color="#6366f1" delta={1} />
        <StatCard label="On time" value={stats?.today?.onTime ?? 0} sub={`${stats?.today?.present > 0 ? Math.round((stats?.today?.onTime / stats?.today?.present) * 100) : 0}% rate`} color="#22c55e" delta={1} />
        <StatCard label="Late arrivals" value={stats?.today?.late ?? 0} color="#f59e0b" delta={-1} />
        <StatCard label="On leave" value={stats?.today?.onLeave ?? 0} sub={`${stats?.pendingLeaves ?? 0} pending approval`} color="#8b5cf6" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 20 }}>
        {/* Weekly chart */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: 'var(--text-1)' }}>Weekly attendance</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={weekly} barGap={4}>
              <XAxis dataKey="date" tickFormatter={d => format(new Date(d), 'EEE')} tick={{ fontSize: 11, fill: 'var(--text-3)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-3)' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 12 }}
                labelFormatter={d => format(new Date(d), 'EEE MMM d')}
              />
              <Bar dataKey="present" name="Present" fill="#6366f1" radius={[4,4,0,0]} />
              <Bar dataKey="late" name="Late" fill="#f59e0b" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Live feed */}
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20, overflow: 'hidden' }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 16 }}>
            <h3 style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-1)', flex: 1 }}>Live feed</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#22c55e' }}>
              <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e', animation: 'pulseDot 1.5s infinite' }}/>
              Real-time
            </div>
          </div>
          <div style={{ overflow: 'auto', maxHeight: 280 }}>
            {feedEvents.length === 0 && todayLogs.slice(0, 6).map((log: any, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, color: '#6366f1', flexShrink: 0 }}>
                  {log.profile?.full_name?.split(' ').map((n: string) => n[0]).join('').slice(0,2) || 'EE'}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{log.profile?.full_name || 'Employee'}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-3)' }}>
                    {log.check_in ? new Date(log.check_in).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '—'}
                  </div>
                </div>
                <span style={{
                  fontSize: 10, padding: '2px 8px', borderRadius: 10, fontWeight: 500,
                  background: log.status === 'on_time' ? 'rgba(34,197,94,0.1)' : 'rgba(245,158,11,0.1)',
                  color: log.status === 'on_time' ? '#22c55e' : '#f59e0b'
                }}>{log.status === 'on_time' ? 'On time' : 'Late'}</span>
              </div>
            ))}
            {feedEvents.map(ev => <FeedItem key={ev.id} item={ev} />)}
            {feedEvents.length === 0 && todayLogs.length === 0 && (
              <div style={{ textAlign: 'center', padding: '32px 0', color: 'var(--text-3)', fontSize: 13 }}>Waiting for check-ins...</div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

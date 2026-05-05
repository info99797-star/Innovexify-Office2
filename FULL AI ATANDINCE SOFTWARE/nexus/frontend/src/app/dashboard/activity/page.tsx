'use client'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { format } from 'date-fns'

const actionColors: Record<string, string> = {
  LOGIN: '#22c55e',
  CREATE_EMPLOYEE: '#6366f1',
  CHECK_IN: '#6366f1',
  CHECK_OUT: '#8b5cf6',
  LEAVE_APPROVED: '#22c55e',
  LEAVE_REJECTED: '#ef4444',
  DEFAULT: 'var(--text-3)'
}

export default function ActivityPage() {
  const [logs, setLogs] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('')

  useEffect(() => {
    api.get('/admin/activity')
      .then(res => setLogs(res.data.data || []))
      .finally(() => setLoading(false))
  }, [])

  const filtered = filter
    ? logs.filter(l => l.action?.toLowerCase().includes(filter.toLowerCase()) ||
                       l.actor_name?.toLowerCase().includes(filter.toLowerCase()))
    : logs

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text-1)' }}>Activity Log</h1>
        <input
          value={filter}
          onChange={e => setFilter(e.target.value)}
          placeholder="Filter by action or user..."
          style={{ padding: '8px 12px', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, background: 'var(--surface)', color: 'var(--text-1)', width: 240, outline: 'none' }}
        />
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-3)', padding: 20 }}>Loading...</div>
      ) : (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
          {filtered.map((log, i) => {
            const color = actionColors[log.action] || actionColors.DEFAULT
            return (
              <div key={log._id || i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 14,
                padding: '14px 20px', borderBottom: '1px solid var(--border)'
              }}>
                {/* Timeline dot */}
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 4 }}>
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: color, flexShrink: 0 }} />
                  {i < filtered.length - 1 && (
                    <div style={{ width: 1, height: 30, background: 'var(--border)', marginTop: 4 }} />
                  )}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                    <span style={{
                      fontSize: 11, padding: '2px 8px', borderRadius: 4, fontWeight: 600,
                      background: `${color}22`, color,
                      fontFamily: 'monospace', letterSpacing: '0.03em'
                    }}>{log.action}</span>
                    <span style={{ fontSize: 13, color: 'var(--text-1)', fontWeight: 500 }}>{log.actor_name || 'System'}</span>
                  </div>
                  {log.metadata && (
                    <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'monospace' }}>
                      {JSON.stringify(log.metadata)}
                    </div>
                  )}
                </div>

                <div style={{ fontSize: 11, color: 'var(--text-3)', whiteSpace: 'nowrap' }}>
                  {format(new Date(log.createdAt), 'MMM d, hh:mm a')}
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>No activity logs found</div>
          )}
        </div>
      )}
    </div>
  )
}

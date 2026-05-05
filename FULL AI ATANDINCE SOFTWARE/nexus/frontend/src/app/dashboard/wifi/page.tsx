'use client'
import { useEffect, useState } from 'react'
import api from '@/lib/api'
import { useSocket } from '@/hooks/useSocket'
import { format } from 'date-fns'

export default function WifiPage() {
  const [sessions, setSessions] = useState<any[]>([])
  const [unknown, setUnknown] = useState<any[]>([])
  const [tab, setTab] = useState<'active' | 'unknown'>('active')
  const { on } = useSocket()

  useEffect(() => {
    fetchSessions()
    fetchUnknown()
  }, [])

  useEffect(() => {
    const remove = on('unknown_device', (data) => {
      setUnknown(prev => {
        const exists = prev.find(d => d.mac_address === data.mac)
        if (exists) return prev.map(d => d.mac_address === data.mac ? { ...d, last_seen: new Date(), seen_count: d.seen_count + 1 } : d)
        return [{ mac_address: data.mac, ip_address: data.ip, first_seen: new Date(), last_seen: new Date(), seen_count: 1, is_blocked: false }, ...prev]
      })
    })
    return () => remove?.()
  }, [on])

  async function fetchSessions() {
    try {
      const res = await api.get('/wifi/sessions')
      setSessions(res.data.data || [])
    } catch {}
  }

  async function fetchUnknown() {
    try {
      const res = await api.get('/wifi/unknown')
      setUnknown(res.data.data || [])
    } catch {}
  }

  async function blockDevice(id: string) {
    await api.patch(`/wifi/unknown/${id}/block`)
    setUnknown(prev => prev.filter(d => d._id !== id))
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <h1 style={{ fontSize: 20, fontWeight: 600, flex: 1, color: 'var(--text-1)' }}>WiFi Devices</h1>
        <button onClick={() => { fetchSessions(); fetchUnknown() }} style={{ padding: '8px 14px', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, fontSize: 13, cursor: 'pointer', color: 'var(--text-2)' }}>↺ Refresh</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 2, marginBottom: 20, background: 'var(--surface-2)', padding: 4, borderRadius: 8, width: 'fit-content' }}>
        {[['active', `Active Sessions (${sessions.length})`], ['unknown', `Unknown Devices (${unknown.length})`]].map(([t, label]) => (
          <button key={t} onClick={() => setTab(t as any)} style={{
            padding: '7px 16px', borderRadius: 6, border: 'none', cursor: 'pointer',
            background: tab === t ? 'var(--surface)' : 'transparent',
            color: tab === t ? 'var(--text-1)' : 'var(--text-3)',
            fontWeight: tab === t ? 500 : 400, fontSize: 13,
            boxShadow: tab === t ? '0 1px 3px rgba(0,0,0,0.1)' : 'none'
          }}>{label}</button>
        ))}
      </div>

      {tab === 'active' && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
                {['MAC Address', 'IP Address', 'Device', 'Employee', 'Connected At'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sessions.map((s: any) => (
                <tr key={s._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: 12, color: 'var(--text-1)' }}>{s.mac_address}</td>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: 12, color: 'var(--text-2)' }}>{s.ip_address || '—'}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-2)' }}>{s.device_name || '—'}</td>
                  <td style={{ padding: '12px 16px' }}>
                    {s.matched_user ? (
                      <span style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: 'rgba(34,197,94,0.1)', color: '#22c55e', fontWeight: 500 }}>
                        {s.matched_user.email}
                      </span>
                    ) : (
                      <span style={{ fontSize: 11, color: 'var(--text-3)' }}>Unknown</span>
                    )}
                  </td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-3)' }}>
                    {s.connected_at ? format(new Date(s.connected_at), 'hh:mm a') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {sessions.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>📡</div>
              No active WiFi sessions detected
              <div style={{ fontSize: 12, marginTop: 4 }}>Sessions appear when the WiFi agent is running</div>
            </div>
          )}
        </div>
      )}

      {tab === 'unknown' && (
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--surface-2)', borderBottom: '1px solid var(--border)' }}>
                {['MAC Address', 'IP Address', 'First Seen', 'Last Seen', 'Times', 'Action'].map(h => (
                  <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {unknown.map((d: any) => (
                <tr key={d._id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: 12, color: '#f59e0b' }}>{d.mac_address}</td>
                  <td style={{ padding: '12px 16px', fontFamily: 'monospace', fontSize: 12, color: 'var(--text-2)' }}>{d.ip_address || '—'}</td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-3)' }}>{format(new Date(d.first_seen), 'MMM d, hh:mm a')}</td>
                  <td style={{ padding: '12px 16px', fontSize: 12, color: 'var(--text-3)' }}>{format(new Date(d.last_seen), 'hh:mm a')}</td>
                  <td style={{ padding: '12px 16px', fontSize: 13, color: 'var(--text-2)' }}>{d.seen_count}×</td>
                  <td style={{ padding: '12px 16px' }}>
                    <button onClick={() => blockDevice(d._id)} style={{
                      padding: '5px 12px', background: 'rgba(239,68,68,0.1)',
                      border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6,
                      color: '#ef4444', cursor: 'pointer', fontSize: 11, fontWeight: 500
                    }}>Block</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {unknown.length === 0 && (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
              <div style={{ fontSize: 32, marginBottom: 8 }}>✓</div>
              No unknown devices detected
            </div>
          )}
        </div>
      )}

      {/* Agent Setup Info */}
      <div style={{ marginTop: 20, background: 'rgba(99,102,241,0.04)', border: '1px solid rgba(99,102,241,0.15)', borderRadius: 10, padding: 20 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: '#6366f1', marginBottom: 8 }}>📡 WiFi Agent Setup</h3>
        <p style={{ fontSize: 12, color: 'var(--text-2)', lineHeight: 1.7, marginBottom: 12 }}>
          The WiFi agent must be running on your office network to detect devices. Install it on a Raspberry Pi or office server.
        </p>
        <div style={{ background: 'var(--surface-2)', borderRadius: 8, padding: 12, fontFamily: 'monospace', fontSize: 12, color: 'var(--text-1)' }}>
          <div style={{ color: 'var(--text-3)', marginBottom: 4 }}># On office server / Raspberry Pi:</div>
          <div>sudo apt install arp-scan</div>
          <div>cd nexus/agent && cp .env.example .env</div>
          <div>npm install</div>
          <div>sudo node agent.js</div>
        </div>
      </div>
    </div>
  )
}

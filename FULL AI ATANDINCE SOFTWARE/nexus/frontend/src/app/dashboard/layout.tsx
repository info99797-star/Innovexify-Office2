'use client'
import { useEffect, useState } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuthStore } from '@/store/auth'
import { useSocket } from '@/hooks/useSocket'
import api from '@/lib/api'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: '▦', roles: ['admin','manager','employee'] },
  { href: '/dashboard/attendance', label: 'Attendance', icon: '◷', roles: ['admin','manager','employee'] },
  { href: '/dashboard/employees', label: 'Employees', icon: '◈', roles: ['admin','manager'] },
  { href: '/dashboard/leaves', label: 'Leave Requests', icon: '◻', roles: ['admin','manager','employee'] },
  { href: '/dashboard/reports', label: 'Reports', icon: '◱', roles: ['admin','manager'] },
  { href: '/dashboard/wifi', label: 'WiFi Devices', icon: '◎', roles: ['admin'] },
  { href: '/dashboard/ai', label: 'AI Assistant', icon: '✦', roles: ['admin','manager','employee'] },
  { href: '/dashboard/profile', label: 'My Profile', icon: '◉', roles: ['admin','manager','employee'] },
  { href: '/dashboard/activity', label: 'Activity Log', icon: '◐', roles: ['admin'] },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, token, logout } = useAuthStore()
  const { connected } = useSocket()
  const router = useRouter()
  const pathname = usePathname()
  const [unread, setUnread] = useState(0)
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifs, setNotifs] = useState<any[]>([])

  useEffect(() => {
    if (!token) { router.push('/login'); return }
    fetchNotifs()
  }, [token])

  async function fetchNotifs() {
    try {
      const res = await api.get('/notifications')
      setUnread(res.data.unread)
      setNotifs(res.data.data)
    } catch {}
  }

  async function markAllRead() {
    await api.patch('/notifications/read-all')
    setUnread(0)
    setNotifs(n => n.map(x => ({ ...x, is_read: true })))
  }

  if (!user) return null

  const filtered = navItems.filter(i => i.roles.includes(user.role))
  const initials = user.full_name?.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase() || 'U'

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--surface-2)', fontFamily: 'var(--font-sans)' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: 'var(--surface)',
        borderRight: '1px solid var(--border)',
        display: 'flex', flexDirection: 'column',
        flexShrink: 0, overflow: 'hidden'
      }}>
        {/* Logo */}
        <div style={{ padding: '20px 16px', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, background: '#6366f1',
              borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <svg width="16" height="16" fill="white" viewBox="0 0 16 16">
                <path d="M8 2L14 5v4c0 3.5-2.5 5.8-6 6.8C2.5 14.8 0 12.5 0 9V5L8 2z"/>
              </svg>
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 15, color: 'var(--text-1)' }}>Nexus</div>
              <div style={{ fontSize: 10, color: 'var(--text-3)', letterSpacing: '0.05em' }}>OFFICE OS</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 8px', overflowY: 'auto' }}>
          {filtered.map(item => {
            const active = pathname === item.href
            return (
              <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '8px 10px', borderRadius: 7, marginBottom: 2,
                  background: active ? 'rgba(99,102,241,0.1)' : 'transparent',
                  color: active ? '#6366f1' : 'var(--text-2)',
                  fontWeight: active ? 500 : 400,
                  fontSize: 13, cursor: 'pointer',
                  transition: 'all 0.15s'
                }}>
                  <span style={{ fontSize: 14 }}>{item.icon}</span>
                  {item.label}
                  {item.label === 'Leave Requests' && unread > 0 && user.role !== 'employee' && (
                    <span style={{
                      marginLeft: 'auto', background: '#6366f1', color: 'white',
                      fontSize: 10, padding: '1px 6px', borderRadius: 10, fontWeight: 600
                    }}>{unread}</span>
                  )}
                </div>
              </Link>
            )
          })}
        </nav>

        {/* User footer */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: 'rgba(99,102,241,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 12, fontWeight: 600, color: '#6366f1', flexShrink: 0
            }}>{initials}</div>
            <div style={{ flex: 1, overflow: 'hidden' }}>
              <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-1)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user.full_name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'capitalize' }}>
                {user.role}
              </div>
            </div>
            <button onClick={logout} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-3)', fontSize: 14, padding: 4 }} title="Sign out">⎋</button>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Topbar */}
        <header style={{
          height: 56, background: 'var(--surface)',
          borderBottom: '1px solid var(--border)',
          display: 'flex', alignItems: 'center',
          padding: '0 24px', gap: 16, flexShrink: 0
        }}>
          <div style={{ flex: 1 }} />

          {/* Live indicator */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: connected ? '#22c55e' : 'var(--text-3)' }}>
            <div style={{
              width: 6, height: 6, borderRadius: '50%',
              background: connected ? '#22c55e' : 'var(--text-3)',
              animation: connected ? 'pulseDot 1.5s infinite' : 'none'
            }}/>
            {connected ? 'Live' : 'Offline'}
          </div>

          {/* Notifications */}
          <div style={{ position: 'relative' }}>
            <button
              onClick={() => { setNotifOpen(!notifOpen); if (!notifOpen) fetchNotifs() }}
              style={{
                position: 'relative', background: 'none', border: '1px solid var(--border)',
                borderRadius: 8, width: 36, height: 36, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'var(--text-2)', fontSize: 16
              }}
            >
              🔔
              {unread > 0 && (
                <span style={{
                  position: 'absolute', top: -4, right: -4,
                  background: '#ef4444', color: 'white',
                  fontSize: 10, width: 16, height: 16,
                  borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontWeight: 600
                }}>{unread > 9 ? '9+' : unread}</span>
              )}
            </button>

            {notifOpen && (
              <div style={{
                position: 'absolute', right: 0, top: 44, width: 320,
                background: 'var(--surface)', border: '1px solid var(--border)',
                borderRadius: 10, boxShadow: '0 8px 32px rgba(0,0,0,0.12)',
                zIndex: 100, maxHeight: 400, overflow: 'hidden', display: 'flex', flexDirection: 'column'
              }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 13, flex: 1 }}>Notifications</span>
                  <button onClick={markAllRead} style={{ background: 'none', border: 'none', fontSize: 11, color: '#6366f1', cursor: 'pointer' }}>Mark all read</button>
                </div>
                <div style={{ overflowY: 'auto', flex: 1 }}>
                  {notifs.length === 0 ? (
                    <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>No notifications</div>
                  ) : notifs.slice(0, 10).map(n => (
                    <div key={n._id} style={{
                      padding: '12px 16px', borderBottom: '1px solid var(--border)',
                      background: n.is_read ? 'transparent' : 'rgba(99,102,241,0.04)'
                    }}>
                      <div style={{ fontSize: 13, fontWeight: n.is_read ? 400 : 500, color: 'var(--text-1)', marginBottom: 2 }}>{n.title}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-3)' }}>{n.message}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
            {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </header>

        {/* Content */}
        <main style={{ flex: 1, overflow: 'auto', padding: 24 }}>
          {children}
        </main>
      </div>
    </div>
  )
}

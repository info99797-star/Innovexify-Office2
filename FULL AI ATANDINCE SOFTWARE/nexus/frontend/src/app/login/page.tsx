'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuthStore } from '@/store/auth'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login } = useAuthStore()
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email, password)
      router.push('/dashboard')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      background: 'var(--surface-2)',
      fontFamily: 'var(--font-sans)'
    }}>
      {/* Left panel */}
      <div style={{
        width: '45%',
        background: 'linear-gradient(135deg, #0f1117 0%, #1a1f35 50%, #1e2d5a 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '48px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Grid pattern */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.06) 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}/>

        {/* Glow orb */}
        <div style={{
          position: 'absolute', top: '20%', left: '30%',
          width: 300, height: 300,
          background: 'radial-gradient(circle, rgba(99,102,241,0.2) 0%, transparent 70%)',
          borderRadius: '50%', filter: 'blur(40px)'
        }}/>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{
              width: 36, height: 36,
              background: '#6366f1',
              borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <svg width="18" height="18" fill="white" viewBox="0 0 16 16">
                <path d="M8 2L14 5v4c0 3.5-2.5 5.8-6 6.8C2.5 14.8 0 12.5 0 9V5L8 2z"/>
              </svg>
            </div>
            <span style={{ color: 'white', fontSize: 18, fontWeight: 600 }}>Nexus</span>
          </div>
          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 12, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Office Operating System</p>
        </div>

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ marginBottom: 32 }}>
            {[
              { icon: '📡', text: 'Auto attendance via WiFi' },
              { icon: '🤖', text: 'AI-powered HR insights' },
              { icon: '📊', text: 'Real-time analytics' },
              { icon: '🔒', text: 'Role-based access control' },
            ].map((f, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <span style={{ fontSize: 16 }}>{f.icon}</span>
                <span style={{ color: 'rgba(255,255,255,0.7)', fontSize: 14 }}>{f.text}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 24 }}>
            <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: 12 }}>
              Default Admin: asim.saleem@nexus.com
            </p>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '48px'
      }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          <h1 style={{ fontSize: 28, fontWeight: 600, color: 'var(--text-1)', marginBottom: 8 }}>
            Welcome back
          </h1>
          <p style={{ color: 'var(--text-2)', marginBottom: 36 }}>
            Sign in to your Nexus workspace
          </p>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-2)', marginBottom: 6 }}>
                Email address
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@company.com"
                required
                style={{
                  width: '100%', padding: '10px 14px',
                  border: '1px solid var(--border)',
                  borderRadius: 8, fontSize: 14,
                  background: 'var(--surface)',
                  color: 'var(--text-1)',
                  outline: 'none', transition: 'border-color 0.2s'
                }}
                onFocus={e => e.target.style.borderColor = '#6366f1'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>

            <div style={{ marginBottom: 24 }}>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--text-2)', marginBottom: 6 }}>
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                style={{
                  width: '100%', padding: '10px 14px',
                  border: '1px solid var(--border)',
                  borderRadius: 8, fontSize: 14,
                  background: 'var(--surface)',
                  color: 'var(--text-1)',
                  outline: 'none', transition: 'border-color 0.2s'
                }}
                onFocus={e => e.target.style.borderColor = '#6366f1'}
                onBlur={e => e.target.style.borderColor = 'var(--border)'}
              />
            </div>

            {error && (
              <div style={{
                padding: '10px 14px', marginBottom: 16,
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: 8, color: '#ef4444', fontSize: 13
              }}>
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '11px',
                background: loading ? '#9ca3af' : '#6366f1',
                color: 'white', border: 'none',
                borderRadius: 8, fontSize: 14, fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                transition: 'background 0.2s',
                fontFamily: 'var(--font-sans)'
              }}
            >
              {loading ? 'Signing in...' : 'Sign in →'}
            </button>
          </form>

          <div style={{ marginTop: 24, padding: 16, background: 'var(--surface-3)', borderRadius: 8 }}>
            <p style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8, fontWeight: 500 }}>Demo credentials</p>
            <p style={{ fontSize: 12, color: 'var(--text-2)' }}>Admin: <strong>asim.saleem@nexus.com</strong></p>
            <p style={{ fontSize: 12, color: 'var(--text-2)' }}>Password: <strong>Nexus@Admin2024</strong></p>
          </div>
        </div>
      </div>
    </div>
  )
}

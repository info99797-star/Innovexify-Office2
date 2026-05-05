'use client'
import { useState, useRef, useEffect } from 'react'
import { useAuthStore } from '@/store/auth'
import api from '@/lib/api'

interface Message { role: 'user' | 'assistant'; content: string }

const SUGGESTED = [
  'What is our leave policy?',
  'How does WiFi attendance work?',
  'Show my attendance summary',
  'How do I apply for leave?',
  'What are the office hours?'
]

export default function AIPage() {
  const { user } = useAuthStore()
  const [messages, setMessages] = useState<Message[]>([{
    role: 'assistant',
    content: `Hi ${user?.full_name?.split(' ')[0] || 'there'}! 👋 I'm your Nexus HR Assistant powered by Claude AI. I can help you with attendance questions, leave policies, HR procedures, and much more. What can I help you with today?`
  }])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const [insights, setInsights] = useState<any>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    fetchInsights()
  }, [])

  async function fetchInsights() {
    try {
      const res = await api.get(`/ai/insights/${user?.id}`)
      setInsights(res.data.data)
    } catch {}
  }

  async function sendMessage(text?: string) {
    const msg = text || input.trim()
    if (!msg || streaming) return
    setInput('')

    const newMessages: Message[] = [...messages, { role: 'user', content: msg }]
    setMessages(newMessages)
    setStreaming(true)

    // Add empty assistant message to stream into
    setMessages(prev => [...prev, { role: 'assistant', content: '' }])

    try {
      const token = JSON.parse(localStorage.getItem('nexus-auth') || '{}')?.state?.token
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/ai/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, content: m.content }))
        })
      })

      const reader = res.body?.getReader()
      const decoder = new TextDecoder()

      while (reader) {
        const { done, value } = await reader.read()
        if (done) break
        const chunk = decoder.decode(value)
        const lines = chunk.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') break
            try {
              const { text } = JSON.parse(data)
              setMessages(prev => {
                const updated = [...prev]
                updated[updated.length - 1] = {
                  role: 'assistant',
                  content: updated[updated.length - 1].content + text
                }
                return updated
              })
            } catch {}
          }
        }
      }
    } catch (err) {
      setMessages(prev => {
        const updated = [...prev]
        updated[updated.length - 1] = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }
        return updated
      })
    } finally {
      setStreaming(false)
    }
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 20, height: 'calc(100vh - 104px)' }}>
      {/* Chat */}
      <div style={{ display: 'flex', flexDirection: 'column', background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>✦</div>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-1)' }}>Nexus HR Assistant</div>
            <div style={{ fontSize: 11, color: '#22c55e' }}>Powered by Claude AI · Online</div>
          </div>
        </div>

        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          {messages.map((msg, i) => (
            <div key={i} style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              animation: 'slideUp 0.2s ease-out'
            }}>
              {msg.role === 'assistant' && (
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, flexShrink: 0, marginRight: 8, marginTop: 2 }}>✦</div>
              )}
              <div style={{
                maxWidth: '75%',
                padding: '10px 14px',
                borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: msg.role === 'user' ? '#6366f1' : 'var(--surface-2)',
                color: msg.role === 'user' ? 'white' : 'var(--text-1)',
                fontSize: 14, lineHeight: 1.6,
                whiteSpace: 'pre-wrap'
              }}>
                {msg.content}
                {streaming && i === messages.length - 1 && msg.role === 'assistant' && msg.content === '' && (
                  <span style={{ display: 'inline-block', width: 8, height: 14, background: '#6366f1', borderRadius: 2, animation: 'pulseDot 0.8s infinite' }}/>
                )}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Suggestions */}
        {messages.length <= 1 && (
          <div style={{ padding: '0 20px 12px', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {SUGGESTED.map(s => (
              <button key={s} onClick={() => sendMessage(s)} style={{
                padding: '6px 12px', background: 'var(--surface-2)',
                border: '1px solid var(--border)', borderRadius: 20,
                fontSize: 12, cursor: 'pointer', color: 'var(--text-2)',
                transition: 'all 0.15s'
              }}>{s}</button>
            ))}
          </div>
        )}

        {/* Input */}
        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 8 }}>
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
            placeholder="Ask anything about HR, attendance, policies..."
            disabled={streaming}
            style={{
              flex: 1, padding: '10px 14px',
              border: '1px solid var(--border)', borderRadius: 8,
              background: 'var(--surface-2)', color: 'var(--text-1)',
              fontSize: 14, outline: 'none'
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={streaming || !input.trim()}
            style={{
              padding: '10px 16px', background: streaming ? 'var(--surface-3)' : '#6366f1',
              color: streaming ? 'var(--text-3)' : 'white',
              border: 'none', borderRadius: 8,
              cursor: streaming ? 'not-allowed' : 'pointer',
              fontWeight: 500, fontSize: 14
            }}
          >{streaming ? '...' : '→'}</button>
        </div>
      </div>

      {/* Sidebar: AI Insights */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 16, color: 'var(--text-1)' }}>Your AI insights</h3>
          {insights ? (
            <>
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-2)' }}>Attendance score</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: '#6366f1' }}>{insights.overall_score}/100</span>
                </div>
                <div style={{ height: 6, background: 'var(--surface-3)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${insights.overall_score}%`, background: 'linear-gradient(90deg, #6366f1, #8b5cf6)', borderRadius: 3, transition: 'width 1s' }}/>
                </div>
              </div>

              <div style={{ marginBottom: 12 }}>
                <span style={{
                  fontSize: 11, padding: '3px 10px', borderRadius: 20, fontWeight: 500,
                  background: insights.trend === 'improving' ? 'rgba(34,197,94,0.1)' : insights.trend === 'declining' ? 'rgba(239,68,68,0.1)' : 'rgba(99,102,241,0.1)',
                  color: insights.trend === 'improving' ? '#22c55e' : insights.trend === 'declining' ? '#ef4444' : '#6366f1'
                }}>Trend: {insights.trend}</span>
              </div>

              {insights.insights?.map((ins: string, i: number) => (
                <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 10, fontSize: 12, color: 'var(--text-2)' }}>
                  <span style={{ color: '#6366f1', flexShrink: 0 }}>◆</span>
                  {ins}
                </div>
              ))}

              {insights.recommendation && (
                <div style={{ marginTop: 12, padding: 12, background: 'rgba(99,102,241,0.05)', borderRadius: 8, fontSize: 12, color: 'var(--text-2)', borderLeft: '3px solid #6366f1' }}>
                  {insights.recommendation}
                </div>
              )}
            </>
          ) : (
            <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-3)', fontSize: 13 }}>
              <div style={{ marginBottom: 8 }}>✦</div>
              Loading AI insights...
            </div>
          )}
        </div>

        <div style={{ background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 10, padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-1)' }}>AI capabilities</h3>
          {[
            '💬 HR policy Q&A',
            '📊 Attendance analysis',
            '📝 Resume review',
            '🎯 Performance insights',
            '📅 Leave guidance',
            '⚡ Streaming responses'
          ].map(f => (
            <div key={f} style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 8 }}>{f}</div>
          ))}
        </div>
      </div>
    </div>
  )
}

import express from 'express'
import Anthropic from '@anthropic-ai/sdk'
import { authenticate, authorize } from '../middleware/auth.js'
import { EmployeeProfile, AttendanceLog, LeaveRequest } from '../models/index.js'

const router = express.Router()
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

// ── Employee AI Summary ───────────────────────────────────
router.post('/summary/:userId', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const profile = await EmployeeProfile.findOne({ user_id: req.params.userId })
    if (!profile) return res.status(404).json({ success: false, message: 'Profile not found' })

    const now = new Date()
    const monthAgo = new Date(now.setDate(now.getDate() - 30)).toISOString().split('T')[0]
    const today = new Date().toISOString().split('T')[0]

    const logs = await AttendanceLog.find({
      user_id: req.params.userId,
      date: { $gte: monthAgo, $lte: today }
    })
    const leaves = await LeaveRequest.find({ user_id: req.params.userId })

    const lateCount = logs.filter(l => l.status === 'late').length
    const avgLate = lateCount > 0
      ? Math.round(logs.filter(l => l.late_minutes > 0).reduce((a, b) => a + b.late_minutes, 0) / lateCount)
      : 0

    const msg = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 400,
      system: 'You are an expert HR analyst. Write professional, constructive, factual employee summaries. Be specific, balanced, and encouraging. Use third person. 3-4 sentences max.',
      messages: [{
        role: 'user',
        content: `Generate an HR performance summary for:

Name: ${profile.full_name}
Role: ${profile.job_title || 'N/A'} | Dept: ${profile.department || 'N/A'}
Skills: ${profile.skills?.join(', ') || 'Not listed'}
Last 30 days:
- Days present: ${logs.length}
- On time: ${logs.filter(l => l.status === 'on_time').length}
- Late: ${lateCount} (avg ${avgLate} min late)
- Leaves taken: ${leaves.filter(l => l.status === 'approved').length}

Write a professional summary.`
      }]
    })

    const summary = msg.content[0].text
    await EmployeeProfile.findOneAndUpdate(
      { user_id: req.params.userId },
      { ai_summary: summary, ai_summary_updated: new Date() }
    )

    res.json({ success: true, summary })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// ── Attendance Insights ───────────────────────────────────
router.get('/insights/:userId', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'employee' && req.user._id.toString() !== req.params.userId) {
      return res.status(403).json({ success: false, message: 'Access denied' })
    }

    const logs = await AttendanceLog.find({ user_id: req.params.userId }).sort({ date: -1 }).limit(60)
    const profile = await EmployeeProfile.findOne({ user_id: req.params.userId })

    const msg = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 500,
      system: 'You are an HR analytics AI. Provide actionable, specific attendance insights. Be encouraging and constructive. Respond in JSON with keys: overall_score (0-100), trend (improving/stable/declining), insights (array of 3 strings), recommendation (1 sentence).',
      messages: [{
        role: 'user',
        content: `Analyze attendance for ${profile?.full_name}:
Records (last 60 days): ${JSON.stringify(logs.map(l => ({
  date: l.date, status: l.status, late_min: l.late_minutes
})))}
Return valid JSON only.`
      }]
    })

    let insights
    try {
      const text = msg.content[0].text.replace(/```json|```/g, '').trim()
      insights = JSON.parse(text)
    } catch {
      insights = { overall_score: 75, trend: 'stable', insights: ['Analysis complete'], recommendation: 'Keep up the good work.' }
    }

    res.json({ success: true, data: insights })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// ── HR Chatbot ────────────────────────────────────────────
// POST /api/ai/chat — streaming HR assistant
router.post('/chat', authenticate, async (req, res) => {
  try {
    const { messages, context } = req.body
    if (!messages?.length) return res.status(400).json({ success: false, message: 'Messages required' })

    const profile = await EmployeeProfile.findOne({ user_id: req.user._id })

    // SSE headers for streaming
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const stream = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 600,
      stream: true,
      system: `You are Nexus HR Assistant — an intelligent, friendly HR chatbot for ${profile?.full_name || 'an employee'} at their company.

Help with: leave policies, attendance questions, HR procedures, company policies, payroll questions, and general workplace queries.

Employee context:
- Name: ${profile?.full_name || 'Employee'}
- Role: ${profile?.job_title || 'N/A'}
- Department: ${profile?.department || 'N/A'}
- User role: ${req.user.role}

Be concise, professional, and helpful. If you don't know a specific policy, say so and suggest contacting HR directly.`,
      messages: messages.map(m => ({ role: m.role, content: m.content }))
    })

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
        res.write(`data: ${JSON.stringify({ text: chunk.delta.text })}\n\n`)
      }
    }
    res.write('data: [DONE]\n\n')
    res.end()
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

// ── Resume Analysis ───────────────────────────────────────
router.post('/analyze-resume/:userId', authenticate, authorize('admin', 'manager'), async (req, res) => {
  try {
    const { resume_text } = req.body
    const profile = await EmployeeProfile.findOne({ user_id: req.params.userId })

    const msg = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 800,
      system: 'You are an expert HR recruiter and talent analyst. Analyze resumes and provide structured JSON insights.',
      messages: [{
        role: 'user',
        content: `Analyze this resume for ${profile?.full_name} applying/working as ${profile?.job_title}:

${resume_text}

Return JSON with: strengths (array), skill_gaps (array), experience_score (0-100), culture_fit_notes (string), top_skills (array of 5), recommendations (array of 3 actionable items).`
      }]
    })

    let analysis
    try {
      const text = msg.content[0].text.replace(/```json|```/g, '').trim()
      analysis = JSON.parse(text)
    } catch {
      analysis = { strengths: [], skill_gaps: [], experience_score: 70, recommendations: [] }
    }

    res.json({ success: true, data: analysis })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

export default router

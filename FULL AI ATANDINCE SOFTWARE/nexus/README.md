# 🏢 Nexus Office OS

> Smart office management SaaS with WiFi auto-attendance, AI-powered HR tools, and real-time analytics.

## ✨ Features

| Feature | Description |
|---------|-------------|
| 📡 WiFi Auto-Attendance | Automatically detects employee devices on office WiFi via ARP scanning |
| 🤖 Claude AI Integration | HR chatbot, employee insights, performance summaries |
| 📊 Real-time Dashboard | Live attendance feed via Socket.io |
| 👥 Employee Management | Full CRUD with role-based access |
| 📅 Leave Management | Apply, approve/reject, automatic attendance marking |
| 📈 Reports & Analytics | Monthly attendance reports with charts |
| 🔔 Notifications | Real-time push to employees and admins |
| 🔒 RBAC | Admin / Manager / Employee roles |

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- MongoDB (local or Atlas)
- Redis (optional but recommended)
- Anthropic API key

### Local Development

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/nexus-office-os
cd nexus-office-os

# 2. Setup backend
cd backend
cp .env.example .env
# Edit .env with your MongoDB URI, JWT secret, Anthropic API key
npm install
npm run seed    # Creates admin + sample employees
npm run dev

# 3. Setup frontend (new terminal)
cd frontend
cp .env.example .env
npm install
npm run dev

# 4. Open http://localhost:3000
```

## 🔑 Default Credentials

**Admin Account:**
```
Name:     Asim Saleem
Email:    asim.saleem@nexus.com
Password: Nexus@Admin2024
```

**Sample Employees (all):**
```
Password: Employee@123
```

Sample employee emails:
- sara.akram@nexus.com (Engineering)
- kamran.malik@nexus.com (Design)
- fatima.asif@nexus.com (Marketing)
- usman.rauf@nexus.com (Engineering)
- zara.hussain@nexus.com (HR)
- ali.hassan@nexus.com (Sales)
- nadia.baig@nexus.com (Finance)

## 🏗️ Architecture

```
nexus-office-os/
├── frontend/           # Next.js 14 app (Vercel)
│   └── src/
│       ├── app/        # App Router pages
│       │   ├── login/
│       │   └── dashboard/
│       │       ├── page.tsx          # Main dashboard
│       │       ├── employees/        # Employee management
│       │       ├── attendance/       # Attendance history
│       │       ├── leaves/           # Leave management
│       │       ├── reports/          # Analytics
│       │       ├── wifi/             # WiFi device monitor
│       │       ├── ai/               # AI assistant
│       │       ├── profile/          # User profile
│       │       └── activity/         # Activity log
│       ├── store/      # Zustand state
│       ├── hooks/      # Socket.io hooks
│       └── lib/        # API client
│
├── backend/            # Node.js + Express (Railway)
│   └── src/
│       ├── models/     # Mongoose models
│       ├── routes/     # API endpoints
│       ├── middleware/ # JWT auth + RBAC
│       ├── socket/     # Socket.io real-time
│       ├── config/     # DB + Redis
│       └── scripts/    # Database seeder
│
├── agent/              # WiFi scanner daemon (office server)
│   └── agent.js        # ARP scan + check-in/out events
│
├── docker-compose.yml  # Local development
└── DEPLOYMENT.md       # Full deployment guide
```

## 🌐 Deployment

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for complete step-by-step instructions.

**Summary:**
1. MongoDB Atlas (free tier)
2. Railway (backend + Redis) — ~$5/month
3. Vercel (frontend) — free
4. Office server for WiFi agent (Raspberry Pi)

## 📡 WiFi Attendance Flow

```
Employee arrives at office
    ↓
Device connects to office WiFi
    ↓
Agent (arp-scan) detects MAC address
    ↓
POST /api/attendance/wifi-event
    ↓
Match MAC → Employee profile
    ↓
Create AttendanceLog (on_time / late)
    ↓
Socket.io → Admin live feed
    ↓
Notification → Employee
```

## 🤖 AI Features (Claude API)

- **HR Chatbot** — streaming Q&A about policies, attendance, leave
- **Employee Insights** — attendance score, trend analysis, recommendations
- **Employee Summary** — auto-generated HR performance summaries
- **Resume Analysis** — skills assessment, experience scoring

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login |
| GET | /api/employees | List employees |
| POST | /api/attendance/wifi-event | WiFi agent check-in/out |
| GET | /api/reports/dashboard | Dashboard stats |
| POST | /api/ai/chat | HR chatbot (SSE streaming) |
| GET | /api/ai/insights/:userId | AI attendance insights |
| POST | /api/leaves | Submit leave request |
| PATCH | /api/leaves/:id/approve | Approve leave |

## 🛡️ Tech Stack

- **Frontend:** Next.js 14, TypeScript, Tailwind CSS, Recharts, Zustand
- **Backend:** Node.js, Express, MongoDB, Mongoose, Socket.io, Redis
- **AI:** Anthropic Claude API (claude-opus-4-6)
- **Auth:** JWT + bcrypt
- **Real-time:** Socket.io with JWT auth
- **WiFi:** arp-scan + Node.js daemon

---

Made with ❤️ for modern offices.

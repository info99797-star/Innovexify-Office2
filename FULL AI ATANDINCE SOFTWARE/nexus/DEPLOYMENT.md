# 🚀 Nexus Office OS — Complete Deployment Guide

## Admin Credentials
```
Name:     Asim Saleem
Email:    asim.saleem@nexus.com
Password: Nexus@Admin2024
Role:     Administrator (full access)
```

Employee default password: `Employee@123`

---

## Architecture Overview

```
Internet
    │
    ├── Vercel (frontend)        → https://nexus-office.vercel.app
    │       Next.js 14
    │
    ├── Railway (backend API)    → https://nexus-api.railway.app
    │       Node.js + Socket.io
    │
    ├── MongoDB Atlas            → cloud database
    ├── Redis (Railway plugin)   → session cache + pub-sub
    │
    └── Office Server / Pi      → WiFi attendance agent
            (runs locally on office LAN)
```

---

## STEP 1 — MongoDB Atlas (Database)

1. Go to **https://mongodb.com/atlas** → Create free account
2. Create a **free cluster** (M0 — Shared, free forever)
3. Choose region closest to you (e.g. AWS Mumbai)
4. Click **Connect** → **Connect your application**
5. Copy the connection string — looks like:
   ```
   mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/
   ```
6. Add your IP to **Network Access**: Click "Network Access" → "Add IP Address" → "Allow from Anywhere" (0.0.0.0/0)
7. Create a database user under **Database Access**:
   - Username: `nexus_user`
   - Password: generate a strong password
   - Role: `Atlas admin`

Your `MONGODB_URI` will be:
```
mongodb+srv://nexus_user:YOUR_PASSWORD@cluster0.xxxxx.mongodb.net/nexus?retryWrites=true&w=majority
```

---

## STEP 2 — Deploy Backend on Railway

1. Go to **https://railway.app** → Sign up with GitHub
2. Click **New Project** → **Deploy from GitHub repo**
3. Connect your GitHub account → select your repo
4. Set the **Root Directory** to: `backend`
5. Railway auto-detects Node.js. Set start command: `npm start`

### Set Environment Variables in Railway:
Click your service → **Variables** tab → Add all of these:

```env
NODE_ENV=production
PORT=5000
MONGODB_URI=mongodb+srv://nexus_user:PASSWORD@cluster0.xxxxx.mongodb.net/nexus?retryWrites=true&w=majority
JWT_SECRET=generate-a-random-64-char-string-here
JWT_EXPIRES_IN=7d
ANTHROPIC_API_KEY=sk-ant-api03-your-key-from-console.anthropic.com
AGENT_SECRET=pick-a-strong-random-string-for-wifi-agent
CLIENT_URL=https://your-nexus-app.vercel.app
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-gmail@gmail.com
SMTP_PASS=your-gmail-app-password
FROM_EMAIL=noreply@nexus-office.com
FROM_NAME=Nexus Office OS
ADMIN_EMAIL=asim.saleem@nexus.com
ADMIN_PASSWORD=Nexus@Admin2024
ADMIN_NAME=Asim Saleem
```

### Add Redis to Railway:
1. Click **+ New** in your project → **Database** → **Add Redis**
2. Click the Redis service → **Connect** tab
3. Copy the `REDIS_URL` variable — Railway auto-injects it if you use the same project

### Get your backend URL:
Railway gives you a URL like: `https://nexus-backend-production.up.railway.app`
Save this — you need it for the frontend and WiFi agent.

### Seed the database:
In Railway, go to your backend service → **Settings** → **Deploy** → run once:
```bash
npm run seed
```
Or use Railway's terminal feature to run the seed script.

---

## STEP 3 — Deploy Frontend on Vercel

1. Go to **https://vercel.com** → Sign up with GitHub
2. Click **Add New Project** → Import your GitHub repo
3. Set **Root Directory** to: `frontend`
4. Framework: **Next.js** (auto-detected)

### Set Environment Variables in Vercel:
```env
NEXT_PUBLIC_API_URL=https://nexus-backend-production.up.railway.app
NEXT_PUBLIC_APP_NAME=Nexus Office OS
```

5. Click **Deploy** — Vercel builds and deploys automatically
6. Your app is live at: `https://nexus-YOUR-TEAM.vercel.app`

### Update Backend CORS:
Go back to Railway → update `CLIENT_URL` to your Vercel URL:
```
CLIENT_URL=https://nexus-YOUR-TEAM.vercel.app
```

---

## STEP 4 — WiFi Attendance Agent (Office Server)

### Requirements:
- Any Linux machine on the office network (Raspberry Pi, old laptop, office server)
- Must be on the **same WiFi/LAN** as employee devices
- Needs root access for `arp-scan`

### Installation:

```bash
# 1. Install arp-scan
sudo apt update && sudo apt install arp-scan -y

# 2. Clone/copy the agent folder to your office server
# (or just copy the agent/ directory)

# 3. Configure environment
cd nexus/agent
cp .env.example .env
nano .env
```

Edit `.env`:
```env
NEXUS_API_URL=https://nexus-backend-production.up.railway.app
AGENT_SECRET=same-value-as-in-railway-backend
SCAN_INTERVAL_SEC=60
NETWORK_INTERFACE=wlan0
```

```bash
# 4. Install dependencies and run
npm install
sudo node agent.js
```

### Run as a service (auto-start on reboot):

```bash
# Create systemd service
sudo nano /etc/systemd/system/nexus-agent.service
```

Paste:
```ini
[Unit]
Description=Nexus WiFi Attendance Agent
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/home/pi/nexus/agent
ExecStart=/usr/bin/node agent.js
Restart=on-failure
RestartSec=10
EnvironmentFile=/home/pi/nexus/agent/.env

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable nexus-agent
sudo systemctl start nexus-agent
sudo systemctl status nexus-agent
```

### Register Employee Devices:
Each employee must:
1. Log in to Nexus → **My Profile** → **WiFi Auto-Attendance Setup**
2. Enter their MAC address and device name
3. Click **Register**

**How to find MAC address:**
- Windows: `ipconfig /all` → Physical Address
- Mac: System Settings → Network → WiFi → Details → Hardware Address  
- Linux: `ip link show` → `link/ether`

---

## STEP 5 — Get Anthropic API Key (Claude AI)

1. Go to **https://console.anthropic.com**
2. Sign up / log in
3. Click **API Keys** → **Create Key**
4. Copy the key (starts with `sk-ant-api03-...`)
5. Add to Railway backend: `ANTHROPIC_API_KEY=sk-ant-api03-...`
6. AI features unlock: HR chatbot, employee insights, summaries

---

## STEP 6 — Custom Domain (Optional)

### Frontend (Vercel):
1. Vercel dashboard → Your project → **Settings** → **Domains**
2. Add your domain: `app.nexus-office.com`
3. Update DNS records as shown

### Backend (Railway):
1. Railway → Your service → **Settings** → **Networking** → **Custom Domain**
2. Add: `api.nexus-office.com`
3. Update DNS records

---

## Quick-Start with Docker (Local Development)

If you want to test everything locally before deploying:

```bash
# 1. Clone/download the project
cd nexus

# 2. Set your Anthropic API key
echo "ANTHROPIC_API_KEY=sk-ant-api03-your-key" > .env

# 3. Start everything
docker-compose up -d

# 4. Seed the database
docker exec nexus-backend node src/scripts/seed.js

# 5. Open the app
open http://localhost:3000
```

Login: `asim.saleem@nexus.com` / `Nexus@Admin2024`

---

## Verification Checklist

After deployment, verify:

- [ ] Frontend loads at your Vercel URL
- [ ] Login works with admin credentials
- [ ] Dashboard shows (even with 0 data)
- [ ] `/api/health` returns `{"status":"ok"}` at your Railway URL
- [ ] Employees page loads
- [ ] AI Assistant page opens and chatbot responds
- [ ] WiFi agent connects (check agent terminal for `✅ Connected to Nexus API`)
- [ ] Manual check-in/checkout works

---

## Troubleshooting

### "Cannot connect to API"
- Check `NEXT_PUBLIC_API_URL` in Vercel env vars
- Verify Railway backend is deployed and running
- Check CORS: `CLIENT_URL` in Railway must match your Vercel URL exactly

### "MongoDB connection failed"
- Verify `MONGODB_URI` in Railway is correct
- Check MongoDB Atlas → Network Access → 0.0.0.0/0 is whitelisted
- Confirm database user exists with correct password

### "AI features not working"
- Verify `ANTHROPIC_API_KEY` is set in Railway
- Check you have API credits at console.anthropic.com

### "WiFi agent can't scan"
- Run with `sudo`: `sudo node agent.js`
- Install arp-scan: `sudo apt install arp-scan`
- Check network interface: run `ip link show` and set `NETWORK_INTERFACE=wlan0` (or eth0)
- Verify `AGENT_SECRET` matches exactly between agent `.env` and Railway backend

### Real-time not working
- Check WebSocket support — Railway supports WebSockets by default
- Verify `REDIS_URL` is set (real-time works without Redis, but Redis improves it)

---

## Cost Estimate

| Service | Plan | Monthly Cost |
|---------|------|-------------|
| MongoDB Atlas | M0 Free | $0 |
| Railway Backend | Hobby | ~$5 |
| Railway Redis | Hobby | ~$0 (with backend plan) |
| Vercel Frontend | Hobby | $0 |
| Office Server | Raspberry Pi (one-time) | ~$35 one-time |
| **Total** | | **~$5/month** |

---

## Security Checklist (Production)

- [ ] Change `JWT_SECRET` to a 64+ character random string
- [ ] Change `AGENT_SECRET` to a strong random string  
- [ ] Use a strong MongoDB password
- [ ] Enable MongoDB Atlas IP whitelisting (restrict to Railway IPs)
- [ ] Set `NODE_ENV=production`
- [ ] Use Gmail App Password (not your main password) for SMTP

---

*Nexus Office OS v1.0.0 — Built with Next.js 14, Node.js, MongoDB, Socket.io, Claude AI*

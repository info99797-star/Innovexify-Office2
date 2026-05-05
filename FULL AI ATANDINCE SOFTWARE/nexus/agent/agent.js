/**
 * Nexus WiFi Attendance Agent
 * ───────────────────────────
 * Runs as a daemon on the office server / Raspberry Pi.
 * Polls the local network ARP table every 60 seconds.
 * Detects employee devices and fires check-in/check-out events.
 *
 * Requirements:
 *   - Linux / macOS (Windows: use 'arp -a' fallback)
 *   - arp-scan installed: sudo apt install arp-scan
 *   - Run with: sudo node agent.js  (arp-scan needs root)
 */

import 'dotenv/config'
import { exec } from 'child_process'
import { promisify } from 'util'
import cron from 'node-cron'
import axios from 'axios'

const execAsync = promisify(exec)

const API_URL = process.env.NEXUS_API_URL || 'http://localhost:5000'
const AGENT_SECRET = process.env.AGENT_SECRET || 'agent-secret-key'
const SCAN_INTERVAL = process.env.SCAN_INTERVAL_SEC || '60' // seconds
const NETWORK_INTERFACE = process.env.NETWORK_INTERFACE || '' // e.g. eth0, wlan0

// Track currently active devices: mac → device info
const activeDevices = new Map()
let isFirstScan = true

// ── Network Scanning ──────────────────────────────────────

async function scanWithArpScan() {
  const iface = NETWORK_INTERFACE ? `--interface=${NETWORK_INTERFACE}` : ''
  const cmd = `arp-scan --localnet --quiet ${iface}`
  const { stdout } = await execAsync(cmd)
  return parseArpOutput(stdout)
}

async function scanWithArpTable() {
  // Fallback: read system ARP table (no root needed, less reliable)
  const { stdout } = await execAsync('arp -n 2>/dev/null || arp -a')
  return parseArpOutput(stdout)
}

function parseArpOutput(output) {
  const devices = []
  const lines = output.split('\n')
  for (const line of lines) {
    // Match IP and MAC in various arp output formats
    const match = line.match(/(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\s+([\da-fA-F]{2}[:\-][\da-fA-F]{2}[:\-][\da-fA-F]{2}[:\-][\da-fA-F]{2}[:\-][\da-fA-F]{2}[:\-][\da-fA-F]{2})/)
    if (match) {
      const mac = match[2].toLowerCase().replace(/-/g, ':')
      // Filter out broadcast and multicast MACs
      if (!mac.startsWith('ff:ff') && !mac.startsWith('01:00')) {
        devices.push({
          ip: match[1],
          mac,
          hostname: extractHostname(line)
        })
      }
    }
  }
  return devices
}

function extractHostname(line) {
  const parts = line.trim().split(/\s+/)
  return parts.length > 3 ? parts[3] : null
}

async function scanNetwork() {
  try {
    return await scanWithArpScan()
  } catch {
    console.log('⚠️  arp-scan unavailable, falling back to arp table')
    try {
      return await scanWithArpTable()
    } catch (err) {
      console.error('❌ Network scan failed:', err.message)
      return []
    }
  }
}

// ── Event Processing ──────────────────────────────────────

async function processEvents(currentDevices) {
  const currentMACs = new Set(currentDevices.map(d => d.mac))

  // CHECK-IN: New devices that weren't in the previous scan
  for (const device of currentDevices) {
    if (!activeDevices.has(device.mac)) {
      activeDevices.set(device.mac, { ...device, connectedAt: new Date() })

      if (!isFirstScan) {
        // Only fire check-in if not first scan (first scan = resuming, not new arrival)
        console.log(`📱 New device: ${device.mac} (${device.ip})`)
        await sendEvent('CHECK_IN', device)
      }
    }
  }

  // CHECK-OUT: Devices that disappeared since last scan
  for (const [mac, info] of activeDevices) {
    if (!currentMACs.has(mac)) {
      console.log(`📴 Device left: ${mac}`)
      activeDevices.delete(mac)
      await sendEvent('CHECK_OUT', info)
    }
  }

  // On first scan, populate activeDevices but don't fire events
  if (isFirstScan) {
    console.log(`📊 Initial scan: ${currentDevices.length} devices on network`)
    isFirstScan = false
  }
}

async function sendEvent(event, device) {
  try {
    const response = await axios.post(
      `${API_URL}/api/attendance/wifi-event`,
      {
        event,
        device: {
          mac: device.mac,
          ip: device.ip,
          name: device.hostname,
          hostname: device.hostname
        },
        timestamp: new Date().toISOString()
      },
      {
        headers: { 'x-agent-secret': AGENT_SECRET },
        timeout: 10000
      }
    )

    const { matched, employee, skipped } = response.data
    if (matched && !skipped) {
      console.log(`✅ ${event}: ${employee}`)
    } else if (!matched) {
      console.log(`❓ Unknown device: ${device.mac}`)
    }
  } catch (err) {
    if (err.response?.status === 401) {
      console.error('❌ Agent secret invalid — check AGENT_SECRET env var')
    } else {
      console.error(`❌ API error (${event}):`, err.message)
    }
  }
}

// ── Startup ───────────────────────────────────────────────

async function checkApiConnection() {
  try {
    const res = await axios.get(`${API_URL}/api/health`, { timeout: 5000 })
    console.log(`✅ Connected to Nexus API: ${API_URL}`)
    return true
  } catch {
    console.error(`❌ Cannot reach Nexus API at ${API_URL}`)
    return false
  }
}

async function main() {
  console.log('\n🌐 Nexus WiFi Attendance Agent')
  console.log('─'.repeat(40))
  console.log(`API URL:        ${API_URL}`)
  console.log(`Scan interval:  ${SCAN_INTERVAL}s`)
  console.log(`Interface:      ${NETWORK_INTERFACE || 'auto-detect'}`)
  console.log('─'.repeat(40) + '\n')

  const connected = await checkApiConnection()
  if (!connected) {
    console.log('Will retry API connection on each scan...\n')
  }

  // Initial scan immediately
  console.log('🔍 Starting initial network scan...')
  const initial = await scanNetwork()
  await processEvents(initial)

  // Then scan on schedule
  const cronExpr = `*/${SCAN_INTERVAL} * * * * *`
  // Use simple setInterval for < 60s, cron for 60s+
  if (parseInt(SCAN_INTERVAL) < 60) {
    setInterval(async () => {
      const devices = await scanNetwork()
      await processEvents(devices)
    }, parseInt(SCAN_INTERVAL) * 1000)
  } else {
    cron.schedule(`*/${Math.floor(parseInt(SCAN_INTERVAL)/60)} * * * *`, async () => {
      console.log(`🔍 Scanning network... [${new Date().toLocaleTimeString()}]`)
      const devices = await scanNetwork()
      await processEvents(devices)
    })
  }

  console.log(`⏱  Scanning every ${SCAN_INTERVAL} seconds. Press Ctrl+C to stop.\n`)
}

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n\n👋 WiFi agent shutting down...')
  process.exit(0)
})

process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err.message)
})

main()

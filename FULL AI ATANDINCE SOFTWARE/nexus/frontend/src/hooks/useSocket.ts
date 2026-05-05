'use client'
import { useEffect, useRef, useState } from 'react'
import { io, Socket } from 'socket.io-client'
import { useAuthStore } from '@/store/auth'

export function useSocket() {
  const { token } = useAuthStore()
  const socketRef = useRef<Socket | null>(null)
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!token) return

    const socket = io(process.env.NEXT_PUBLIC_API_URL!, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 2000
    })

    socket.on('connect', () => setConnected(true))
    socket.on('disconnect', () => setConnected(false))

    socketRef.current = socket

    return () => {
      socket.disconnect()
      socketRef.current = null
    }
  }, [token])

  const on = (event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.on(event, handler)
    return () => socketRef.current?.off(event, handler)
  }

  const off = (event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.off(event, handler)
  }

  return { socket: socketRef.current, connected, on, off }
}

export function useLiveFeed() {
  const [events, setEvents] = useState<any[]>([])
  const { on } = useSocket()

  useEffect(() => {
    const removeCheckin = on('employee_checkin', (data) => {
      setEvents(prev => [{ ...data, type: 'checkin', id: Date.now() }, ...prev.slice(0, 99)])
    })
    const removeCheckout = on('employee_checkout', (data) => {
      setEvents(prev => [{ ...data, type: 'checkout', id: Date.now() }, ...prev.slice(0, 99)])
    })
    const removeAlert = on('unknown_device', (data) => {
      setEvents(prev => [{ ...data, type: 'alert', id: Date.now() }, ...prev.slice(0, 99)])
    })
    return () => { removeCheckin?.(); removeCheckout?.(); removeAlert?.() }
  }, [on])

  return events
}

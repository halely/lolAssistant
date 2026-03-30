import * as fs from 'fs'
import * as https from 'https'
import * as path from 'path'
import { execSync } from 'child_process'
import { EventEmitter } from 'events'
import WebSocket from 'ws'

interface LockfileData {
  port: number
  token: string
  protocol: string
}

export class LcuConnector extends EventEmitter {
  private ws: WebSocket | null = null
  private lockfileWatcher: fs.FSWatcher | null = null
  private lockfilePath: string | null = null
  private lockfileData: LockfileData | null = null
  private reconnectTimer: NodeJS.Timeout | null = null

  constructor() {
    super()
    this.lockfilePath = this.findLockfile()
  }

  private findLockfile(): string | null {
    // Try registry first (Windows)
    try {
      const regOutput = execSync(
        'reg query "HKEY_LOCAL_MACHINE\\SOFTWARE\\WOW6432Node\\Riot Games\\League of Legends" /v "Location" 2>nul',
        { encoding: 'utf8' }
      )
      const match = regOutput.match(/Location\s+REG_SZ\s+(.+)/)
      if (match) {
        const lockfile = path.join(match[1].trim(), 'lockfile')
        if (fs.existsSync(lockfile)) return lockfile
      }
    } catch {
      // registry not found, try common paths
    }

    const commonPaths = [
      'C:/Riot Games/League of Legends/lockfile',
      'D:/Riot Games/League of Legends/lockfile',
      'C:/Program Files/Riot Games/League of Legends/lockfile'
    ]
    return commonPaths.find((p) => fs.existsSync(p)) ?? null
  }

  start(customLockfilePath?: string): void {
    if (customLockfilePath) this.lockfilePath = customLockfilePath
    if (!this.lockfilePath) {
      // LoL not running yet — poll every 5s until lockfile appears
      setTimeout(() => this.start(), 5000)
      return
    }
    this.watchLockfile()
  }

  private watchLockfile(): void {
    const dir = path.dirname(this.lockfilePath!)
    if (!fs.existsSync(dir)) {
      // Installation dir gone, retry later
      this.lockfilePath = null
      setTimeout(() => this.start(), 5000)
      return
    }
    this.lockfileWatcher = fs.watch(dir, (event, filename) => {
      if (filename === 'lockfile') {
        if (fs.existsSync(this.lockfilePath!)) {
          this.onLockfileCreated()
        } else {
          this.onLockfileDeleted()
        }
      }
    })

    // Check if already running
    if (fs.existsSync(this.lockfilePath!)) {
      this.onLockfileCreated()
    }
  }

  private onLockfileCreated(): void {
    try {
      const content = fs.readFileSync(this.lockfilePath!, 'utf8')
      const parts = content.split(':')
      // format: name:pid:port:token:protocol
      this.lockfileData = {
        port: parseInt(parts[2]),
        token: parts[3],
        protocol: parts[4]
      }
      this.connectWebSocket()
    } catch {
      // lockfile not ready yet, retry
      setTimeout(() => this.onLockfileCreated(), 500)
    }
  }

  private onLockfileDeleted(): void {
    this.lockfileData = null
    this.ws?.close()
    this.ws = null
    this.emit('disconnected')
  }

  private connectWebSocket(): void {
    if (!this.lockfileData) return
    const { port, token } = this.lockfileData
    const auth = Buffer.from(`riot:${token}`).toString('base64')

    this.ws = new WebSocket(`wss://127.0.0.1:${port}`, {
      headers: { Authorization: `Basic ${auth}` },
      rejectUnauthorized: false
    })

    this.ws.on('open', () => {
      // Subscribe to all events
      this.ws!.send(JSON.stringify([5, 'OnJsonApiEvent']))
      this.emit('connected', this.lockfileData)
    })

    this.ws.on('message', (data) => {
      try {
        const [, , event] = JSON.parse(data.toString())
        this.emit('event', event)
      } catch {
        // ignore malformed messages
      }
    })

    this.ws.on('close', () => {
      if (this.lockfileData) {
        // Unexpected close, try reconnect
        this.reconnectTimer = setTimeout(() => this.connectWebSocket(), 2000)
      }
    })

    this.ws.on('error', () => {
      // Will trigger close handler
    })
  }

  request(method: string, endpoint: string, body?: unknown): Promise<unknown> {
    if (!this.lockfileData) return Promise.reject(new Error('Not connected'))
    const { port, token } = this.lockfileData
    const auth = Buffer.from(`riot:${token}`).toString('base64')
    const data = body ? JSON.stringify(body) : undefined

    return new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: '127.0.0.1',
          port,
          path: endpoint,
          method,
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/json',
            ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {})
          },
          rejectUnauthorized: false
        },
        (res) => {
          let body = ''
          res.on('data', (chunk) => (body += chunk))
          res.on('end', () => {
            try {
              resolve(body ? JSON.parse(body) : null)
            } catch {
              resolve(body)
            }
          })
        }
      )
      req.on('error', reject)
      if (data) req.write(data)
      req.end()
    })
  }

  stop(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)
    this.lockfileWatcher?.close()
    this.ws?.close()
  }
}

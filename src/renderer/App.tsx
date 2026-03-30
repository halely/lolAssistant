import { useState, useEffect } from 'react'
import type { GamePhase } from '../../shared/types'

const PHASE_LABELS: Record<GamePhase, string> = {
  None: '未检测到客户端',
  Lobby: '大厅',
  Matchmaking: '匹配中',
  ChampSelect: '选人阶段',
  InProgress: '游戏中',
  EndOfGame: '游戏结束',
  WaitingForStats: '等待结算'
}

export default function App(): JSX.Element {
  const [connected, setConnected] = useState(false)
  const [phase, setPhase] = useState<GamePhase>('None')

  useEffect(() => {
    window.api.onLcuConnected(() => setConnected(true))
    window.api.onLcuDisconnected(() => { setConnected(false); setPhase('None') })
    window.api.onPhaseChange(setPhase)
    window.api.getPhase().then(setPhase).catch(() => {})
  }, [])

  return (
    <div style={{ padding: 24, fontFamily: 'sans-serif' }}>
      <h2 style={{ margin: '0 0 16px' }}>LoL Assistant</h2>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>
        <span
          style={{
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: connected ? '#4caf50' : '#f44336',
            display: 'inline-block'
          }}
        />
        <span>{connected ? '已连接到客户端' : '未连接'}</span>
      </div>

      {connected && (
        <div>
          <div style={{ color: '#888', fontSize: 12, marginBottom: 4 }}>当前阶段</div>
          <div style={{ fontSize: 18, fontWeight: 'bold' }}>{PHASE_LABELS[phase]}</div>
        </div>
      )}

      {!connected && (
        <div style={{ color: '#888', fontSize: 14 }}>
          请先启动英雄联盟客户端
        </div>
      )}
    </div>
  )
}

import { useState, useEffect } from 'react'
import type { GamePhase, ChampSelectSession } from '../../shared/types'
import ChampSelectView from './pages/ChampSelect'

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
  const [champSession, setChampSession] = useState<ChampSelectSession | null>(null)

  useEffect(() => {
    window.api.onLcuConnected(() => setConnected(true))
    window.api.onLcuDisconnected(() => { setConnected(false); setPhase('None'); setChampSession(null) })
    window.api.onPhaseChange((p) => { setPhase(p); if (p !== 'ChampSelect') setChampSession(null) })
    window.api.onChampSelectUpdate(setChampSession)
    window.api.getPhase().then(setPhase).catch(() => {})
  }, [])

  return (
    <div style={{ fontFamily: 'sans-serif', background: '#0a0a14', color: '#e0e0e0', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ padding: '10px 16px', background: '#0d1117', borderBottom: '1px solid #1e2a3a', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? '#4caf50' : '#f44336', display: 'inline-block' }} />
        <span style={{ fontWeight: 'bold', color: '#c89b3c' }}>LoL Assistant</span>
        <span style={{ marginLeft: 'auto', color: '#666', fontSize: 12 }}>{PHASE_LABELS[phase]}</span>
      </div>

      {/* Content */}
      {!connected && (
        <div style={{ padding: 32, textAlign: 'center', color: '#666' }}>
          请先启动英雄联盟客户端
        </div>
      )}

      {connected && phase === 'ChampSelect' && champSession && (
        <ChampSelectView session={champSession} />
      )}

      {connected && phase === 'ChampSelect' && !champSession && (
        <div style={{ padding: 32, textAlign: 'center', color: '#666' }}>加载选人数据...</div>
      )}

      {connected && phase !== 'ChampSelect' && (
        <div style={{ padding: 32, textAlign: 'center', color: '#666' }}>
          {PHASE_LABELS[phase]}
        </div>
      )}
    </div>
  )
}

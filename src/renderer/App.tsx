import { useState, useEffect } from 'react'
import type { GamePhase, ChampSelectSession } from '../../shared/types'
import type { DragonData } from '../../main/data/dragon'
import type { Platform } from '../../main/api/riot'
import ChampSelectView from './pages/ChampSelect'
import OpponentInfo from './pages/OpponentInfo'
import Settings from './pages/Settings'
import TftOverlay from './pages/TftOverlay'

const PHASE_LABELS: Record<GamePhase, string> = {
  None: '未连接', Lobby: '大厅', Matchmaking: '匹配中',
  ChampSelect: '选人', InProgress: '游戏中',
  EndOfGame: '结算', WaitingForStats: '等待结算'
}

type Tab = 'main' | 'opponents' | 'settings'

// Overlay mode: loaded with ?overlay=1 query param
const IS_OVERLAY = new URLSearchParams(window.location.search).get('overlay') === '1'

export default function App(): JSX.Element {
  // Overlay window renders only TftOverlay
  if (IS_OVERLAY) return <TftOverlay />

  const [connected, setConnected] = useState(false)
  const [phase, setPhase] = useState<GamePhase>('None')
  const [champSession, setChampSession] = useState<ChampSelectSession | null>(null)
  const [dragon, setDragon] = useState<DragonData | null>(null)
  const [tab, setTab] = useState<Tab>('main')
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('riotApiKey') ?? '')
  const [platform, setPlatform] = useState<Platform>(
    () => (localStorage.getItem('platform') as Platform) ?? 'kr'
  )

  useEffect(() => {
    window.api.onLcuConnected(() => {
      setConnected(true)
      window.api.getDragonData().then(setDragon).catch(() => {})
    })
    window.api.onLcuDisconnected(() => {
      setConnected(false); setPhase('None'); setChampSession(null)
    })
    window.api.onPhaseChange((p) => {
      setPhase(p)
      if (p !== 'ChampSelect') setChampSession(null)
      if (p === 'InProgress') setTab('opponents')
      if (p === 'ChampSelect') setTab('main')
    })
    window.api.onChampSelectUpdate(setChampSession)
    window.api.getPhase().then(setPhase).catch(() => {})
  }, [])

  function handleSaveSettings(key: string, plat: Platform): void {
    setApiKey(key); setPlatform(plat)
    localStorage.setItem('riotApiKey', key)
    localStorage.setItem('platform', plat)
    setTab('main')
  }

  return (
    <div style={{ fontFamily: 'sans-serif', background: '#0a0a14', color: '#e0e0e0', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{ padding: '8px 16px', background: '#0d1117', borderBottom: '1px solid #1e2a3a', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: connected ? '#4caf50' : '#555', display: 'inline-block' }} />
        <span style={{ fontWeight: 'bold', color: '#c89b3c', fontSize: 14 }}>LoL Assistant</span>
        <span style={{ marginLeft: 'auto', color: '#666', fontSize: 11 }}>{PHASE_LABELS[phase]}</span>
      </div>

      {/* Tabs */}
      {connected && (
        <div style={{ display: 'flex', borderBottom: '1px solid #1e2a3a', background: '#0d1117' }}>
          {([['main', '推荐'], ['opponents', '对手'], ['settings', '设置']] as [Tab, string][]).map(([t, label]) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1, padding: '8px 0', background: 'none',
                border: 'none', borderBottom: tab === t ? '2px solid #c89b3c' : '2px solid transparent',
                color: tab === t ? '#c89b3c' : '#666', cursor: 'pointer', fontSize: 13
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      <div style={{ flex: 1, overflow: 'auto' }}>
        {!connected && (
          <div style={{ padding: 32, textAlign: 'center', color: '#555' }}>
            <div style={{ fontSize: 32, marginBottom: 8 }}>⚔</div>
            请先启动英雄联盟客户端
          </div>
        )}

        {connected && tab === 'main' && (
          <>
            {phase === 'ChampSelect' && champSession
              ? <ChampSelectView session={champSession} />
              : <div style={{ padding: 32, textAlign: 'center', color: '#555' }}>{PHASE_LABELS[phase]}</div>
            }
          </>
        )}

        {connected && tab === 'opponents' && (
          <OpponentInfo apiKey={apiKey} platform={platform} dragon={dragon} />
        )}

        {(tab === 'settings' || (!connected && tab !== 'main')) && (
          <Settings apiKey={apiKey} platform={platform} onSave={handleSaveSettings} />
        )}
      </div>
    </div>
  )
}

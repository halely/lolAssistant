import { useState, useEffect } from 'react'
import type { ChampSelectSession } from '../../shared/types'
import type { DragonData } from '../../main/data/dragon'
import type { ItemRecommendation } from '../../main/recommend/items'
import type { RuneRecommendation } from '../../main/recommend/runes'

interface Props {
  session: ChampSelectSession
}

export default function ChampSelectView({ session }: Props): JSX.Element {
  const [dragon, setDragon] = useState<DragonData | null>(null)
  const [items, setItems] = useState<ItemRecommendation | null>(null)
  const [runes, setRunes] = useState<RuneRecommendation | null>(null)
  const [applying, setApplying] = useState(false)
  const [applyMsg, setApplyMsg] = useState('')

  const me = session.myTeam.find((p) => p.cellId === session.localPlayerCellId)
  const myChampId = me?.championId ?? 0
  const myRole = me?.assignedPosition ?? ''
  const enemyIds = session.theirTeam.map((p) => p.championId).filter(Boolean)

  useEffect(() => {
    window.api.getDragonData().then(setDragon).catch(() => {})
  }, [])

  useEffect(() => {
    if (!myChampId) return
    setItems(null)
    setRunes(null)
    window.api.recommendItems(myChampId, myRole, enemyIds).then(setItems).catch(() => {})
    window.api.recommendRunes(myChampId, myRole).then(setRunes).catch(() => {})
  }, [myChampId, myRole])

  const champById = (id: number) =>
    Object.values(dragon?.champions ?? {}).find((c) => Number(c.key) === id)

  const itemById = (id: number) => dragon?.items[String(id)]

  async function handleApplyRunes(): Promise<void> {
    if (!myChampId || !dragon) return
    setApplying(true)
    setApplyMsg('')
    const champ = champById(myChampId)
    const ok = await window.api.applyRunes(myChampId, myRole, champ?.name ?? '未知英雄')
    setApplyMsg(ok ? '✓ 符文已应用' : '✗ 应用失败')
    setApplying(false)
  }

  const version = dragon?.version ?? ''

  return (
    <div style={{ padding: 16, fontSize: 13 }}>
      {/* Teams */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        <TeamPanel title="我方" players={session.myTeam} champById={champById} version={version} highlight={session.localPlayerCellId} />
        <TeamPanel title="对方" players={session.theirTeam} champById={champById} version={version} />
      </div>

      {myChampId > 0 && (
        <>
          {/* Item recommendation */}
          <Section title="推荐出装">
            {items ? (
              <div>
                <Row label="起始装" ids={items.starter} itemById={itemById} version={version} />
                <Row label="核心装" ids={items.core} itemById={itemById} version={version} />
                {items.boots > 0 && <Row label="鞋子" ids={[items.boots]} itemById={itemById} version={version} />}
                <Row label="可选装" ids={items.situational} itemById={itemById} version={version} />
              </div>
            ) : (
              <span style={{ color: '#888' }}>加载中...</span>
            )}
          </Section>

          {/* Rune recommendation */}
          <Section title="推荐天赋">
            {runes ? (
              <div>
                <div style={{ color: '#aaa', marginBottom: 6 }}>
                  胜率 {runes.winRate > 0 ? `${(runes.winRate * 100).toFixed(1)}%` : '—'}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 8 }}>
                  {runes.selectedPerkIds.map((id) => (
                    <img
                      key={id}
                      src={`https://ddragon.leagueoflegends.com/cdn/img/perk-images/Styles/${id}.png`}
                      width={28}
                      height={28}
                      title={String(id)}
                      style={{ borderRadius: 4, background: '#1a1a2e' }}
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                    />
                  ))}
                </div>
                <button
                  onClick={handleApplyRunes}
                  disabled={applying}
                  style={{
                    padding: '4px 12px',
                    background: '#c89b3c',
                    border: 'none',
                    borderRadius: 4,
                    cursor: applying ? 'not-allowed' : 'pointer',
                    color: '#000',
                    fontWeight: 'bold'
                  }}
                >
                  {applying ? '应用中...' : '一键应用符文'}
                </button>
                {applyMsg && <span style={{ marginLeft: 8, color: applyMsg.startsWith('✓') ? '#4caf50' : '#f44336' }}>{applyMsg}</span>}
              </div>
            ) : (
              <span style={{ color: '#888' }}>加载中...</span>
            )}
          </Section>
        </>
      )}

      {myChampId === 0 && (
        <div style={{ color: '#888', textAlign: 'center', marginTop: 24 }}>等待选择英雄...</div>
      )}
    </div>
  )
}

function TeamPanel({
  title, players, champById, version, highlight
}: {
  title: string
  players: ChampSelectSession['myTeam']
  champById: (id: number) => { name: string; id: string } | undefined
  version: string
  highlight?: number
}): JSX.Element {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ fontWeight: 'bold', marginBottom: 6, color: title === '我方' ? '#4fc3f7' : '#ef9a9a' }}>{title}</div>
      {players.map((p) => {
        const champ = champById(p.championId)
        const isMe = p.cellId === highlight
        return (
          <div key={p.cellId} style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, fontWeight: isMe ? 'bold' : 'normal' }}>
            {champ && version ? (
              <img
                src={`https://ddragon.leagueoflegends.com/cdn/${version}/img/champion/${champ.id}.png`}
                width={24} height={24}
                style={{ borderRadius: 3 }}
              />
            ) : (
              <div style={{ width: 24, height: 24, background: '#333', borderRadius: 3 }} />
            )}
            <span>{champ?.name ?? (p.championId > 0 ? `#${p.championId}` : '—')}</span>
            {isMe && <span style={{ color: '#c89b3c', fontSize: 11 }}>◀ 我</span>}
          </div>
        )
      })}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }): JSX.Element {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontWeight: 'bold', color: '#c89b3c', marginBottom: 6, borderBottom: '1px solid #333', paddingBottom: 4 }}>{title}</div>
      {children}
    </div>
  )
}

function Row({
  label, ids, itemById, version
}: {
  label: string
  ids: number[]
  itemById: (id: number) => { name: string } | undefined
  version: string
}): JSX.Element | null {
  if (!ids.length) return null
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
      <span style={{ color: '#888', width: 40, flexShrink: 0 }}>{label}</span>
      {ids.map((id) => (
        <img
          key={id}
          src={`https://ddragon.leagueoflegends.com/cdn/${version}/img/item/${id}.png`}
          width={28} height={28}
          title={itemById(id)?.name ?? String(id)}
          style={{ borderRadius: 3 }}
          onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
        />
      ))}
    </div>
  )
}

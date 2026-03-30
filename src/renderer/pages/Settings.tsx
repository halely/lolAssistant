import { useState } from 'react'
import type { Platform } from '../../main/api/riot'

const PLATFORMS: Platform[] = ['kr', 'na1', 'euw1', 'jp1', 'tw2', 'sg2']
const PLATFORM_LABELS: Record<Platform, string> = {
  kr: '韩服 (KR)', na1: '北美 (NA)', euw1: '欧西 (EUW)',
  jp1: '日服 (JP)', tw2: '台服 (TW)', sg2: '新加坡 (SG)'
}

interface Props {
  apiKey: string
  platform: Platform
  onSave: (apiKey: string, platform: Platform) => void
}

export default function Settings({ apiKey, platform, onSave }: Props): JSX.Element {
  const [key, setKey] = useState(apiKey)
  const [plat, setPlat] = useState<Platform>(platform)

  return (
    <div style={{ padding: 16 }}>
      <div style={{ fontWeight: 'bold', color: '#c89b3c', marginBottom: 12 }}>设置</div>

      <label style={{ display: 'block', color: '#aaa', fontSize: 12, marginBottom: 4 }}>
        Riot API Key
      </label>
      <input
        type="password"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        placeholder="RGAPI-xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
        style={{
          width: '100%', padding: '6px 8px', background: '#0d1117',
          border: '1px solid #333', borderRadius: 4, color: '#e0e0e0',
          fontSize: 12, boxSizing: 'border-box', marginBottom: 12
        }}
      />

      <label style={{ display: 'block', color: '#aaa', fontSize: 12, marginBottom: 4 }}>
        服务器
      </label>
      <select
        value={plat}
        onChange={(e) => setPlat(e.target.value as Platform)}
        style={{
          width: '100%', padding: '6px 8px', background: '#0d1117',
          border: '1px solid #333', borderRadius: 4, color: '#e0e0e0',
          fontSize: 12, marginBottom: 16
        }}
      >
        {PLATFORMS.map((p) => (
          <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>
        ))}
      </select>

      <button
        onClick={() => onSave(key, plat)}
        style={{
          padding: '6px 16px', background: '#c89b3c', border: 'none',
          borderRadius: 4, color: '#000', fontWeight: 'bold', cursor: 'pointer'
        }}
      >
        保存
      </button>

      <div style={{ marginTop: 12, color: '#555', fontSize: 11 }}>
        API Key 获取：developer.riotgames.com（Development Key 每 24 小时过期）
      </div>
    </div>
  )
}

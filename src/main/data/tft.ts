import * as fs from 'fs'
import * as path from 'path'
import * as https from 'https'
import { app } from 'electron'

const CACHE_DIR = path.join(app.getPath('userData'), 'tft-cache')
const BASE_URL = 'https://ddragon.leagueoflegends.com/cdn'

export interface TftAugment {
  id: string
  name: string
  desc: string
  tier: 1 | 2 | 3  // Silver=1, Gold=2, Prismatic=3
  avgPlacement?: number
  pickRate?: number
}

export interface TftTrait {
  id: string
  name: string
  championIds: string[]
}

export interface TftChampion {
  id: string
  name: string
  cost: number
  traits: string[]
}

export interface TftData {
  version: string
  augments: TftAugment[]
  traits: TftTrait[]
  champions: TftChampion[]
}

function httpsGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = ''
      res.on('data', (c) => (data += c))
      res.on('end', () => resolve(data))
    }).on('error', reject)
  })
}

let cached: TftData | null = null

export async function getTftData(): Promise<TftData> {
  if (cached) return cached

  fs.mkdirSync(CACHE_DIR, { recursive: true })

  // Get latest TFT version
  const versions = JSON.parse(await httpsGet('https://ddragon.leagueoflegends.com/api/versions.json')) as string[]
  const version = versions[0]

  const versionFile = path.join(CACHE_DIR, 'version.txt')
  const augmentFile = path.join(CACHE_DIR, 'augments.json')
  const champFile = path.join(CACHE_DIR, 'champions.json')

  const cachedVersion = fs.existsSync(versionFile) ? fs.readFileSync(versionFile, 'utf8').trim() : ''
  const needsUpdate = version !== cachedVersion

  // TFT champion data from Data Dragon
  const champRaw = needsUpdate || !fs.existsSync(champFile)
    ? await httpsGet(`${BASE_URL}/${version}/data/zh_CN/tft-champion.json`)
    : fs.readFileSync(champFile, 'utf8')

  if (needsUpdate) fs.writeFileSync(champFile, champRaw, 'utf8')

  const champJson = JSON.parse(champRaw) as {
    data: Record<string, { id: string; name: string; tier: number; traits: string[] }>
  }

  const champions: TftChampion[] = Object.values(champJson.data).map((c) => ({
    id: c.id,
    name: c.name,
    cost: c.tier,
    traits: c.traits
  }))

  // TFT augment data — Data Dragon doesn't have augments, use Community Dragon
  const augmentRaw = needsUpdate || !fs.existsSync(augmentFile)
    ? await httpsGet('https://raw.communitydragon.org/latest/cdragon/tft/zh_cn.json')
        .catch(() => '{}')
    : fs.readFileSync(augmentFile, 'utf8')

  if (needsUpdate) fs.writeFileSync(augmentFile, augmentRaw, 'utf8')

  const augments = parseCDragonAugments(augmentRaw)

  if (needsUpdate) fs.writeFileSync(versionFile, version, 'utf8')

  cached = { version, augments, traits: [], champions }
  return cached
}

function parseCDragonAugments(raw: string): TftAugment[] {
  try {
    const json = JSON.parse(raw) as {
      augments?: Array<{
        apiName: string
        name: string
        desc: string
        tier?: number
      }>
    }
    if (!json.augments) return []
    return json.augments.map((a) => ({
      id: a.apiName,
      name: a.name,
      desc: a.desc?.replace(/<[^>]+>/g, '') ?? '',
      tier: (Math.min(Math.max(a.tier ?? 1, 1), 3)) as 1 | 2 | 3
    }))
  } catch {
    return []
  }
}

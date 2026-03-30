import * as fs from 'fs'
import * as path from 'path'
import * as https from 'https'
import { app } from 'electron'

// Uses lolalytics public API for champion build stats
// Data structure: win rates, item builds, rune pages per champion/role

const CACHE_DIR = path.join(app.getPath('userData'), 'stats-cache')
const CACHE_TTL_MS = 6 * 60 * 60 * 1000 // 6 hours

export interface ItemBuildStats {
  starter: number[]
  core: number[]
  boots: number
  situational: number[]
}

export interface RunePageStats {
  primaryStyleId: number
  subStyleId: number
  selectedPerkIds: number[]
  winRate: number
  pickRate: number
}

export interface ChampionBuildStats {
  championId: number
  role: string
  itemBuilds: ItemBuildStats[]
  runePages: RunePageStats[]
  updatedAt: number
}

function httpsGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'lol-assistant/0.1' } }, (res) => {
      // Follow redirects
      if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        httpsGet(res.headers.location).then(resolve).catch(reject)
        return
      }
      let data = ''
      res.on('data', (chunk) => (data += chunk))
      res.on('end', () => resolve(data))
    }).on('error', reject)
  })
}

function cacheFile(championId: number, role: string): string {
  return path.join(CACHE_DIR, `${championId}_${role}.json`)
}

function isCacheValid(filePath: string): boolean {
  if (!fs.existsSync(filePath)) return false
  const stat = fs.statSync(filePath)
  return Date.now() - stat.mtimeMs < CACHE_TTL_MS
}

// lolalytics patch endpoint returns build data for a champion
async function fetchFromLolalytics(
  championId: number,
  role: string
): Promise<ChampionBuildStats | null> {
  try {
    const roleMap: Record<string, string> = {
      top: 'top', jungle: 'jungle', middle: 'mid',
      bottom: 'adc', utility: 'support', '': 'default'
    }
    const lolRole = roleMap[role] ?? 'default'
    const url = `https://lolalytics.com/api/champion/?id=${championId}&lane=${lolRole}&tier=all&patch=30&region=all`
    const raw = await httpsGet(url)
    const json = JSON.parse(raw)

    // Parse item builds from lolalytics response
    const itemBuilds = parseItemBuilds(json)
    const runePages = parseRunePages(json)

    return { championId, role, itemBuilds, runePages, updatedAt: Date.now() }
  } catch {
    return null
  }
}

function parseItemBuilds(json: Record<string, unknown>): ItemBuildStats[] {
  try {
    // lolalytics item data is under json.item or json.build
    const builds: ItemBuildStats[] = []
    const itemData = (json['item'] ?? json['build']) as Record<string, unknown> | undefined
    if (!itemData) return getDefaultItemBuild()

    // Extract top item sets
    const startItems = (itemData['start'] as number[][] | undefined)?.[0] ?? [1055, 2003]
    const coreItems = (itemData['core'] as number[][] | undefined)?.[0] ?? []
    const bootsId = (itemData['boots'] as number[] | undefined)?.[0] ?? 3009
    const situational = (itemData['fourth'] as number[][] | undefined)?.[0] ?? []

    builds.push({
      starter: startItems,
      core: coreItems.slice(0, 3),
      boots: bootsId,
      situational: situational.slice(0, 3)
    })
    return builds.length ? builds : getDefaultItemBuild()
  } catch {
    return getDefaultItemBuild()
  }
}

function parseRunePages(json: Record<string, unknown>): RunePageStats[] {
  try {
    const runeData = json['rune'] as Record<string, unknown> | undefined
    if (!runeData) return []

    const pages: RunePageStats[] = []
    const topRunes = (runeData['topRunes'] as Array<{
      perks: number[]
      primaryStyleId: number
      subStyleId: number
      wins: number
      games: number
    }> | undefined) ?? []

    for (const r of topRunes.slice(0, 2)) {
      pages.push({
        primaryStyleId: r.primaryStyleId,
        subStyleId: r.subStyleId,
        selectedPerkIds: r.perks,
        winRate: r.games > 0 ? r.wins / r.games : 0,
        pickRate: r.games
      })
    }
    return pages
  } catch {
    return []
  }
}

function getDefaultItemBuild(): ItemBuildStats[] {
  return [{ starter: [1055, 2003], core: [], boots: 3009, situational: [] }]
}

export async function getChampionStats(
  championId: number,
  role: string
): Promise<ChampionBuildStats | null> {
  fs.mkdirSync(CACHE_DIR, { recursive: true })
  const file = cacheFile(championId, role)

  if (isCacheValid(file)) {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as ChampionBuildStats
  }

  const stats = await fetchFromLolalytics(championId, role)
  if (stats) {
    fs.writeFileSync(file, JSON.stringify(stats), 'utf8')
  }
  return stats
}

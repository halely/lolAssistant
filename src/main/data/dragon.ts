import * as fs from 'fs'
import * as path from 'path'
import * as https from 'https'
import { app } from 'electron'

const CACHE_DIR = path.join(app.getPath('userData'), 'dragon-cache')
const VERSION_URL = 'https://ddragon.leagueoflegends.com/api/versions.json'
const BASE_URL = 'https://ddragon.leagueoflegends.com/cdn'

function httpsGet(url: string): Promise<string> {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = ''
      res.on('data', (chunk) => (data += chunk))
      res.on('end', () => resolve(data))
    }).on('error', reject)
  })
}

async function getLatestVersion(): Promise<string> {
  const data = await httpsGet(VERSION_URL)
  return (JSON.parse(data) as string[])[0]
}

async function fetchAndCache(url: string, filePath: string): Promise<unknown> {
  const raw = await httpsGet(url)
  fs.mkdirSync(path.dirname(filePath), { recursive: true })
  fs.writeFileSync(filePath, raw, 'utf8')
  return JSON.parse(raw)
}

export interface DragonData {
  version: string
  champions: Record<string, { key: string; name: string; id: string }>
  items: Record<string, { name: string; description: string; gold: { total: number } }>
  runes: RuneTree[]
}

export interface RuneTree {
  id: number
  key: string
  name: string
  slots: { runes: { id: number; key: string; name: string }[] }[]
}

let cached: DragonData | null = null

export async function getDragonData(): Promise<DragonData> {
  if (cached) return cached

  const versionFile = path.join(CACHE_DIR, 'version.txt')
  const champFile = path.join(CACHE_DIR, 'champions.json')
  const itemFile = path.join(CACHE_DIR, 'items.json')
  const runeFile = path.join(CACHE_DIR, 'runes.json')

  const latestVersion = await getLatestVersion()
  const cachedVersion = fs.existsSync(versionFile)
    ? fs.readFileSync(versionFile, 'utf8').trim()
    : ''

  const needsUpdate = latestVersion !== cachedVersion

  const champions = needsUpdate || !fs.existsSync(champFile)
    ? ((await fetchAndCache(
        `${BASE_URL}/${latestVersion}/data/zh_CN/champion.json`,
        champFile
      )) as { data: DragonData['champions'] }).data
    : (JSON.parse(fs.readFileSync(champFile, 'utf8')) as { data: DragonData['champions'] }).data

  const items = needsUpdate || !fs.existsSync(itemFile)
    ? ((await fetchAndCache(
        `${BASE_URL}/${latestVersion}/data/zh_CN/item.json`,
        itemFile
      )) as { data: DragonData['items'] }).data
    : (JSON.parse(fs.readFileSync(itemFile, 'utf8')) as { data: DragonData['items'] }).data

  const runes = needsUpdate || !fs.existsSync(runeFile)
    ? (await fetchAndCache(
        `${BASE_URL}/${latestVersion}/data/zh_CN/runesReforged.json`,
        runeFile
      )) as RuneTree[]
    : JSON.parse(fs.readFileSync(runeFile, 'utf8')) as RuneTree[]

  if (needsUpdate) {
    fs.mkdirSync(CACHE_DIR, { recursive: true })
    fs.writeFileSync(versionFile, latestVersion, 'utf8')
  }

  cached = { version: latestVersion, champions, items, runes }
  return cached
}

export function getChampionImageUrl(version: string, championId: string): string {
  return `${BASE_URL}/${version}/img/champion/${championId}.png`
}

export function getItemImageUrl(version: string, itemId: number): string {
  return `${BASE_URL}/${version}/img/item/${itemId}.png`
}

export function getRuneImageUrl(runeKey: string): string {
  return `${BASE_URL}/img/perk-images/Styles/${runeKey}.png`
}

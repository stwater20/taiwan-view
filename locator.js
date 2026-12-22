const decimal = String.raw`(\+?\d{2,3}(?:\.\d+)?)(?:\s*°)?`
const separator = String.raw`(?:\s*[,、;/]\s*|\s+)`
const prefix = new RegExp(`^([NE]?)\\s*${decimal}${separator}([NE]?)\\s*${decimal}$`)
const suffix = new RegExp(`^${decimal}(?:\\s*([NE]))?${separator}${decimal}(?:\\s*([NE]))?$`)

function point(first, a, second, b) {
  const lngFirst = Number(a) > 90
  if (first && first !== (lngFirst ? 'E' : 'N')) return null
  if (second && second !== (lngFirst ? 'N' : 'E')) return null
  const [lat, lng] = lngFirst ? [+b, +a] : [+a, +b]
  return lat > 20 && lat < 27 && lng >= 118 && lng <= 124 ? {lat, lng} : null
}

// WGS84 decimal degrees in the map's Taiwan and offshore island extent.
export function parsePoint(input) {
  if (typeof input !== 'string') return null
  const text = input.normalize('NFKC').trim().toUpperCase()
    .replace(/^\((.+)\)$/, '$1').replace(/北緯/g, 'N').replace(/東經/g, 'E')
    .replace(/。/g, '.').replace(/\s+/g, ' ').trim()
  const before = prefix.exec(text)
  if (before) {
    const result = point(before[1], before[2], before[3], before[4])
    if (result) return result
  }
  const after = suffix.exec(text)
  return after && point(after[2], after[1], after[4], after[3])
}

const rad = Math.PI / 180
const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

export function distance(a, b) {
  const h = Math.sin((b.lat - a.lat) * rad / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin((b.lng - a.lng) * rad / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

export function heading(a, b) {
  const from = a.lat * rad, to = b.lat * rad, delta = (b.lng - a.lng) * rad
  const east = Math.sin(delta) * Math.cos(to)
  const north = Math.cos(from) * Math.sin(to) - Math.sin(from) * Math.cos(to) * Math.cos(delta)
  return compass[(Math.round(Math.atan2(east, north) / (Math.PI / 4)) + 8) % 8]
}

const digits = '零一二三四五六七八九'
function roadNumber(value) {
  if (/^\d+$/.test(value)) return Number(value)
  const arabic = value.replace(/〇/g, '零').replace(/兩/g, '二')
    .replace(/[零一二三四五六七八九]/g, digit => digits.indexOf(digit))
  const [tens, ones] = arabic.split('十')
  return ones === undefined ? Number(tens) : Number(tens || 1) * 10 + Number(ones)
}

function normalize(value) {
  // Keep the terminal 號/線 to distinguish 國1 from 國10 and 台14 from 台14甲.
  return value.normalize('NFKC').toLowerCase().replace(/臺/g, '台').replace(/[’'－-]/g, '')
    .replace(/(國道?|台)(\d+|[〇零一二兩三四五六七八九十]+)([甲乙丙丁戊己庚辛壬癸]?)[號線]?/g,
      (_, type, number, branch) => type === '台'
        ? '台' + roadNumber(number) + branch + '線'
        : '國道' + roadNumber(number) + branch + '號')
}

const directions = {
  N: '北上 北向 往北 北行', S: '南下 南向 往南 南行', E: '東向 東行 往東', W: '西向 西行 往西',
  NS: '南北雙向 北上 南下', SN: '南北雙向 北上 南下', EW: '東西雙向 東向 西向', WE: '東西雙向 東向 西向',
}

const dirNames = new Map()
for (const [key, value] of Object.entries(directions)) {
  for (const alias of [key, ...value.split(' ')]) {
    if (!dirNames.has(alias)) dirNames.set(alias, key + ' ' + value)
  }
}

export function matches(camera, query) {
  if (!query?.trim()) return true
  const terms = normalize(query).trim().split(/\s+/)
  const road = normalize(camera.road || '')
  const {km, dir} = camera
  const meters = Number.isFinite(km) ? Math.round(km * 1000) : null
  const text = normalize([
    camera.city, camera.district, camera.name, camera.category, camera.channel, camera.slug,
    camera.cityZh, camera.nameZh, camera.categoryZh, camera.landmark,
    camera.slug === 'xiangshan' || camera.id === 'z_fY1pj1VBw' ? '台北101 Taipei101' : '',
    camera.area, camera.detail, camera.kind, dirNames.get(dir) || dir, camera.road, km,
  ].join(' ')).replace(/\s+/g, '')
  return terms.every(term => {
    const route = /^(?:國道|台)\d+[甲乙丙丁戊己庚辛壬癸]?[號線]/.exec(term)
    if (route && road) {
      if (!road.startsWith(route[0])) return false
      term = term.slice(route[0].length)
    }
    const mile = /^(\d+)(?:k|公里)(?:\+(\d{1,3}))?$/.exec(term)
    if (mile) {
      if (meters === null) return false
      return mile[2] === undefined ? Math.floor(meters / 1000) === Number(mile[1])
        : meters === Number(mile[1]) * 1000 + Number(mile[2])
    }
    return text.includes(term)
  })
}

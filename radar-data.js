// CWA O-A0059-001. Grid points in TWD67 start at 115°E, 18°N, running
// west to east within each row, then south to north at 0.0125° intervals.
const origin = 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/'
const width = 921, height = 881, step = 0.0125
const west = (118 - 115) / step, south = (20.5 - 18) / step
const size = 481 // Inclusive to 124°E and 26.5°N
const fieldBytes = 11 // Ten ASCII characters in scientific notation and one comma
const rowBytes = width * fieldBytes
const headerBytes = 4096
const decoder = new TextDecoder('utf-8', {ignoreBOM: true})

function localMinute(at) {
  if (!Number.isSafeInteger(at) || at % 600_000) throw new RangeError('Invalid radar time')
  return new Date(at + 8 * 3600_000).toISOString().slice(0, 16)
}

export async function latestRadarTime(signal) {
  const bucket = Math.floor(Date.now() / 120_000)
  const response = await fetch(origin + 'Observation/O-A0058-006.json?T=' + bucket, {signal, cache: 'no-store'})
  if (!response.ok) throw new Error('Radar metadata HTTP ' + response.status)
  const record = (await response.json())?.cwaopendata
  const stamp = record?.dataset?.DateTime
  const at = Date.parse(stamp)
  if (record?.dataid !== 'O-A0058-006' || stamp !== localMinute(at) + ':00+08:00') {
    throw new Error('Unexpected radar metadata')
  }
  return at
}

async function readRange(url, start, length, signal) {
  const range = 'bytes=' + start + '-' + (start + length - 1)
  const response = await fetch(url, {signal, headers: {Range: range}})
  const full = response.status === 200
  if (!full && response.status !== 206) throw new Error('Radar HTTP ' + response.status)
  const bytes = new Uint8Array(await response.arrayBuffer())
  if (!full && bytes.length !== length) throw new Error('Incomplete radar range')
  // S3 exposes ETag but typically hides Content-Range from cross-origin JS.
  const reported = response.headers.get('Content-Range')
  if (!full && reported && !reported.startsWith(range.replace('=', ' ') + '/')) {
    throw new Error('Unexpected radar range')
  }
  const total = full ? bytes.length : reported && Number(reported.split('/')[1])
  return {bytes, full, total, etag: response.headers.get('ETag')}
}

function dataOffset(part, minute) {
  const header = decoder.decode(part.bytes.subarray(0, headerBytes))
  const tag = '<content>'
  const index = header.indexOf(tag)
  if (index < 0) throw new Error('Missing radar content')
  const xml = header.slice(0, index + tag.length)
  const fields = {
    dataid: 'O-A0059-001', DateTime: minute + ':00+08:00', Reflectivity: 'dBZ',
    StartPointLongitude: 115, StartPointLatitude: 18,
    GridResolution: step, GridDimensionX: width, GridDimensionY: height,
  }
  for (const [key, expected] of Object.entries(fields)) {
    const value = xml.match(new RegExp('<' + key + '>([^<]*)</' + key + '>'))?.[1].trim()
    if ((typeof expected === 'number' ? Number(value) : value) !== expected) {
      throw new Error('Unexpected radar ' + key)
    }
  }
  if (!/^(?:[ +\-]\d\.\d{3}E[+\-]\d{2},){3}/.test(header.slice(xml.length))) {
    throw new Error('Unexpected radar encoding')
  }
  // Chinese descriptions mean a JS string index is not a byte offset.
  const offset = new TextEncoder().encode(xml).length
  const end = offset + height * rowBytes - 1 // Last value has no comma
  if (part.total != null && !(part.total >= end + 10 && part.total <= end + headerBytes)) {
    throw new Error('Unexpected radar file size')
  }
  if (part.full && decoder.decode(part.bytes.subarray(end, end + 10)) !== '</content>') {
    throw new Error('Incomplete radar grid')
  }
  return offset
}

function crop(bytes) {
  const data = decoder.decode(bytes)
  if (data.length !== size * rowBytes) throw new Error('Incorrect radar grid size')
  const values = new Uint8Array(size * size)
  for (let y = 0; y < size; y++) {
    let pos = (size - 1 - y) * rowBytes + west * fieldBytes
    for (let x = 0; x < size; x++, pos += fieldBytes) {
      if (data[pos + 10] !== ',') throw new Error('Misaligned radar grid')
      if (data[pos] === '-') continue // Includes no return (-99) and no coverage (-999)
      const dbz = Number(data.slice(pos, pos + 10))
      if (Number.isFinite(dbz) && dbz > 0) values[y * size + x] = Math.min(80, Math.round(dbz))
    }
  }
  return values
}

async function loadFrame(at, signal) {
  const minute = localMinute(at)
  const url = origin + 'history/Observation/' + minute.replace(/\D/g, '') + 'compref_mosaic.xml'
  const head = await readRange(url, 0, headerBytes, signal)
  const start = dataOffset(head, minute) + south * rowBytes
  const length = size * rowBytes
  const body = head.full ? head : await readRange(url, start, length, signal)
  if (head.etag && body.etag && head.etag !== body.etag) throw new Error('Radar frame changed')
  // A server or intermediary can ignore either Range request and send HTTP 200.
  if (body !== head && body.full && dataOffset(body, minute) + south * rowBytes !== start) {
    throw new Error('Radar header changed')
  }
  const rows = body.full ? body.bytes.subarray(start, start + length) : body.bytes
  return {at, values: crop(rows)}
}

// A cropped frame is ~226 KiB. Keep four rotating slots in this origin's
// Cache Storage, keyed by the actual scan time (including across locales).
export async function radarFrame(at, signal) {
  if (typeof caches === 'undefined') return loadFrame(at, signal)
  const slot = '/.radar/slot-' + ((at / 600_000) % 4)
  let cache
  try {
    cache = await caches.open('taiwan-view-radar-v1')
    const saved = await cache.match(slot)
    if (saved && saved.headers.get('X-Scan-Time') === String(at)) {
      const values = new Uint8Array(await saved.arrayBuffer())
      if (values.length === size * size) return {at, values}
    }
  } catch { /* Browsers may disable storage in private mode. */ }
  const frame = await loadFrame(at, signal)
  if (cache) {
    const response = new Response(frame.values, {headers: {'X-Scan-Time': String(at)}})
    await cache.put(slot, response).catch(() => {})
  }
  return frame
}

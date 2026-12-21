// Run offline with node scripts/test-radar-data.mjs
import assert from 'node:assert/strict'
import {latestRadarTime, radarFrame} from '../radar-data.js'

const stamp = '2027-01-01T00:10:00+08:00'
const at = Date.parse('2026-12-31T16:10:00Z')
const signal = new AbortController().signal
const source = 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/'
const path = source + 'history/Observation/202701010010compref_mosaic.xml'
const xml = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<cwaopendata><dataid>O-A0059-001</dataid><dataset><datasetInfo>',
  '<datasetDescription>雷達合成回波</datasetDescription><parameterSet>',
  '<StartPointLongitude>115.0</StartPointLongitude><StartPointLatitude>18.0</StartPointLatitude>',
  '<GridResolution>0.0125</GridResolution><DateTime>' + stamp + '</DateTime>',
  '<GridDimensionX>921</GridDimensionX><GridDimensionY>881</GridDimensionY>',
  '<Reflectivity>dBZ</Reflectivity></parameterSet></datasetInfo>',
  '<contents><contentDescription>逗號分隔，西向東、南往北。</contentDescription><content>',
].join('\n')
const offset = Buffer.byteLength(xml)
assert.ok(offset > xml.length)
const first = offset + 200 * 921 * 11, last = offset + 681 * 921 * 11 - 1
const file = Buffer.concat([
  Buffer.from(xml),
  Buffer.from('-9.990E+02,'.repeat(921 * 881).slice(0, -1)),
  Buffer.from('</content></contents></dataset></cwaopendata>'),
])
function point(col, row, field) {
  assert.equal(field.length, 10)
  file.write(field, offset + (row * 921 + col) * 11)
}
point(240, 680, ' 1.250E+01') // Northwest
point(720, 680, ' 2.140E+01')
point(240, 200, ' 5.200E+01')
point(720, 200, ' 9.200E+01')
point(480, 440, ' 7.500E+00')
point(481, 440, '-9.900E+01')
point(482, 440, '       NaN')
point(483, 440, '-2.000E+00')
point(484, 440, ' 0.000E+00')
for (const [c, r] of [[239, 680], [721, 200], [240, 681], [720, 199]]) point(c, r, ' 6.600E+01')
const expected = new Uint8Array(481 * 481)
expected[0] = 13
expected[480] = 21
expected[480 * 481] = 52
expected[481 * 481 - 1] = 80
expected[240 * 481 + 240] = 8

// Simulate S3 with and without CORS access to Content-Range, plus proxies
// that return an entire document for either of the two range requests.
function install({fullAt, expose = false, edit, changed = false} = {}) {
  const calls = []
  globalThis.fetch = async (url, options) => {
    assert.equal(url, path)
    assert.equal(options.signal, signal)
    const range = options.headers.Range
    const [, a, b] = range.match(/^bytes=(\d+)-(\d+)$/).map(Number)
    const request = calls.push(range)
    assert.ok(request <= 2)
    if (request === 2) assert.equal(range, 'bytes=' + first + '-' + last)
    const full = request === fullAt
    const headers = {ETag: changed && request === 2 ? '"new"' : '"first"'}
    if (expose && !full) headers['Content-Range'] = 'bytes ' + a + '-' + b + '/' + file.length
    const raw = full ? file : file.subarray(a, b + 1)
    return new Response(edit ? edit(raw, request, headers) : raw, {status: full ? 200 : 206, headers})
  }
  return calls
}

const realFetch = globalThis.fetch
try {
  const meta = (DateTime, dataid = 'O-A0058-006') => async (url, opts) => {
    assert.equal(url.split('?')[0], source + 'Observation/O-A0058-006.json')
    assert.equal(opts.signal, signal)
    return Response.json({cwaopendata: {dataid, dataset: {DateTime}}})
  }
  globalThis.fetch = meta(stamp)
  assert.equal(await latestRadarTime(signal), at)
  globalThis.fetch = meta(stamp, 'O-A0058-005')
  await assert.rejects(latestRadarTime(signal), /metadata/)
  globalThis.fetch = meta('2027-01-01T00:11:00+08:00')
  await assert.rejects(latestRadarTime(signal), RangeError)
  await assert.rejects(radarFrame(at + 1, signal), RangeError)
  for (const opts of [{}, {expose: true}, {fullAt: 1}, {fullAt: 2}]) {
    const calls = install(opts)
    const result = await radarFrame(at, signal)
    assert.deepEqual(result, {at, values: expected})
    assert.equal(calls.length, opts.fullAt === 1 ? 1 : 2)
    assert.equal(calls[0], 'bytes=0-4095')
  }
  for (const [key, replacement, error] of [
    ['921', '920', /GridDimensionX/], ['881', '882', /GridDimensionY/],
    ['0.0125', '0.0250', /GridResolution/], ['00:10:', '00:20:', /DateTime/],
    ['O-A0059-001', 'O-A0058-001', /dataid/], ['dBZ', 'mmh', /Reflectivity/],
    ['<content>', '<missing>', /content/], ['-9.990E+02,', '-9.990E+02.', /encoding/],
  ]) {
    install({edit: raw => Buffer.from(raw.toString().replace(key, replacement))})
    await assert.rejects(radarFrame(at, signal), error)
  }
  install({changed: true})
  await assert.rejects(radarFrame(at, signal), /changed/)
  install({edit: (raw, n) => n === 2 ? raw.subarray(0, -1) : raw})
  await assert.rejects(radarFrame(at, signal), /Incomplete/)
  install({edit: (raw, n) => {
    if (n === 1) return raw
    const bad = Buffer.from(raw)
    bad[240 * 11 + 10] = 32
    return bad
  }})
  await assert.rejects(radarFrame(at, signal), /Misaligned/)
  install({fullAt: 1, edit: raw => raw.subarray(0, -1000)})
  await assert.rejects(radarFrame(at, signal), /file size/)
  globalThis.fetch = async () => new Response('', {status: 404})
  await assert.rejects(radarFrame(at, signal), /404/)
  await assert.rejects(latestRadarTime(signal), /404/)
  const slots = new Map()
  globalThis.caches = {open: async () => ({
    match: async key => slots.get(key)?.clone(),
    put: async (key, value) => slots.set(key, value),
  })}
  install({})
  const fresh = await radarFrame(at, signal)
  globalThis.fetch = async () => new Response('', {status: 404})
  assert.deepEqual((await radarFrame(at, signal)).values, fresh.values)
  await assert.rejects(radarFrame(at + 4*600_000, signal), /404/)
  delete globalThis.caches
  const controller = new AbortController()
  controller.abort()
  globalThis.fetch = async (_, options) => options.signal.throwIfAborted()
  await assert.rejects(radarFrame(at, controller.signal), {name: 'AbortError'})
  await assert.rejects(latestRadarTime(controller.signal), {name: 'AbortError'})
} finally {
  globalThis.fetch = realFetch
}
console.log('Radar tests passed for Taiwan time, UTF-8 ranges, full responses, grid values, errors and aborts.')

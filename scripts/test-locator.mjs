// Run with node scripts/test-locator.mjs
import assert from 'node:assert/strict'
import {existsSync, readFileSync} from 'node:fs'
import {parsePoint, distance, heading, matches} from '../locator.js'

const taipei = Object.freeze({lat: 25.033, lng: 121.5654})
for (const input of [
  '25.033,121.5654', ' 121.5654   25.033 ', '（２５．０３３，１２１．５６５４）',
  '25.033° N / 121.5654° E', '121.5654°E 25.033°N', 'n25.033 e121.5654',
  '東經 121.5654、北緯 25.033', '25.033N 121.5654', '25.033；121.5654',
]) assert.deepEqual(parsePoint(input), taipei, input)
for (const [lat, lng] of [
  [24.44, 118.34], [26.37, 120.49], [23.57, 119.57], [22.05, 121.55], [22, 121],
]) assert.deepEqual(parsePoint([lng, lat].join('，')), {lat, lng})
for (const input of [
  '', null, undefined, 25, '台北', '國道1號 25K+121', '25,', '25,,121', '25.3,121,55',
  '25.2 121.9 zoom 10', '25 03 121 50', '25°S,121°E', '25 E,121 N', 'N121 E25',
  '-25 121', '25 -121', '25.3 25.1', '25.3 125', '0,0', '35.68 139.69', '25e121', '27,120', '20,120',
]) assert.equal(parsePoint(input), null, String(input))

const start = {lat: 24, lng: 121}
assert.equal(distance(start, start), 0)
assert.ok(Math.abs(distance(start, {lat: 25, lng: 121}) - 111.195) < 0.001)
assert.ok(Math.abs(distance(start, {lat: 24, lng: 122}) - 101.58) < 0.01)
assert.equal(distance(start, taipei), distance(taipei, start))
for (const [dLat, dLng, direction] of [
  [1, 0, 'N'], [1, 1, 'NE'], [0, 1, 'E'], [-1, 1, 'SE'],
  [-1, 0, 'S'], [-1, -1, 'SW'], [0, -1, 'W'], [1, -1, 'NW'],
]) assert.equal(heading(start, {lat: start.lat + dLat, lng: start.lng + dLng}), direction)

function check(record, yes, no = []) {
  Object.freeze(record)
  for (const query of ['', '  ', ...yes]) assert.equal(matches(record, query), true, query)
  for (const query of no) assert.equal(matches(record, query), false, query)
}
check({road:'國道1號', name:'機場系統交流道', dir:'N', km:55},
  ['國1', '國一', '國道一號', '國道１號 北上', '國1北向', '55K+000', '國一 ５５ｋ＋０００', '55公里'],
  ['國10', '國2', '國道三號', '國一 南下', '55K+030', '5K+000'])
check({road:'國道10號', dir:'EW', km:155}, ['國十', '國道10號 雙向'], ['國1', '國一', '55K+000'])
check({road:'台14甲線', name:'仁愛鄉清境農場', dir:'E', km:6.95},
  ['臺１４甲', '台十四甲線', '清境', '台14甲 清境', '6K+950', '6k', '東向'], ['台1', '台14線', '6K+951'])
check({road:'台61線', km:0, dir:'NS'}, ['台六十一線', '臺六一 雙向', '0K+000'], ['國61'])
check({area:'新竹縣', detail:'竹林交流道前占用外側車道', road:'國道3號', dir:'南下', kind:'事故', km:null},
  ['國3 竹林', '竹林 國三', '事故 新竹', '國道三號 南向 外側'], ['0K+000', '北上', '國1 竹林'])
check({area:'臺東縣', detail:'施工', road:'台九線', dir:'北向', km:55.01},
  ['台東', '台9', '台九線 施工', '55K+010'], ['台九線 南下', '55K+000'])

const fileURL = file => new URL('../' + file, import.meta.url)
const read = file => JSON.parse(readFileSync(fileURL(file), 'utf8'))
const scenic = read('cameras.json')
check(scenic.find(c => c.slug === 'xiangshan'), ['臺北', '台北市 信義區', '台北101', 'Taipei 101', 'Xiangshan'])
// The live-data branch is published separately. Include local feeds when generated.
const roads = ['assets/highways.json']
  .filter(file => existsSync(fileURL(file))).flatMap(file => read(file).items)
for (const camera of [...scenic, ...roads]) {
  assert.deepEqual(parsePoint(camera.lat + ',' + camera.lng), {lat: camera.lat, lng: camera.lng})
}
for (const query of ['國1', '國一', '國道一號']) {
  assert.deepEqual(roads.filter(c => matches(c, query)), roads.filter(c => c.road.startsWith('國道1號')))
}
assert.deepEqual(roads.filter(c => matches(c, '台九線')), roads.filter(c => c.road === '台9線'))
console.log('Locator passed for', scenic.length, 'scenic and', roads.length, 'road cameras.')

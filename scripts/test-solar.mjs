// Run with node scripts/test-solar.mjs
import assert from 'node:assert/strict'
import { taiwanSky } from '../solar.js'

const phases = ['dawn', 'day', 'dusk', 'night']
const minute = 60_000
const time = /^([01]\d|2[0-3]):[0-5]\d$/
const at = (date, clock) => Date.parse(date + 'T' + clock + ':00+08:00')
const sky = ms => taiwanSky(new Date(ms))

function valid(state) {
  for (const key of ['clock', 'sunrise', 'sunset']) assert.match(state[key], time)
  const values = phases.map(key => state[key])
  assert.ok(values.every(x => x >= 0 && x <= 1))
  assert.ok(Math.abs(values.reduce((a, b) => a + b) - 1) < 1e-12)
  assert.equal(state[state.period], Math.max(...values))
}

valid(taiwanSky())
assert.throws(() => taiwanSky(new Date(NaN)), RangeError)
const instant = new Date('2026-06-20T21:10:00Z')
const before = instant.toISOString()
const reference = taiwanSky(instant)
assert.deepEqual(reference, taiwanSky(instant, 23.7, 120.96))
// One degree east is four minutes earlier at the same latitude.
const east = taiwanSky(instant, 23.7, 121.96)
for (const key of ['sunrise','sunset'])
  assert.equal(at('2026-06-21',reference[key]) - at('2026-06-21',east[key]), 4 * minute)
const north = taiwanSky(instant, 25.1, 120.96)
assert.ok(north.sunrise < reference.sunrise && north.sunset > reference.sunset)
assert.throws(() => taiwanSky(instant, NaN, 121), RangeError)
assert.throws(() => taiwanSky(instant, 23.7, Infinity), RangeError)
assert.equal(instant.toISOString(), before)
assert.equal(reference.clock, '05:10')
assert.deepEqual(reference, taiwanSky(new Date('2026-06-20T14:10:00-07:00')))
const oldZone = process.env.TZ
try {
  for (const zone of ['UTC', 'Asia/Taipei', 'America/Los_Angeles', 'Pacific/Auckland']) {
    process.env.TZ = zone
    assert.deepEqual(taiwanSky(instant), reference)
  }
} finally {
  if (oldZone === undefined) delete process.env.TZ
  else process.env.TZ = oldZone
}

// Midnight in Taiwan occurs at 16:00 UTC on the previous calendar date.
for (const date of ['2024-02-29', '2024-03-01', '2026-01-01', '2027-01-01']) {
  const midnight = at(date, '00:00')
  const prev = sky(midnight - 1)
  const next = sky(midnight)
  assert.equal(prev.clock, '23:59')
  assert.equal(next.clock, '00:00')
  assert.equal(prev.night, 1)
  assert.equal(next.night, 1)
  for (const edge of ['sunrise', 'sunset']) {
    assert.equal(prev[edge], sky(midnight - 720 * minute)[edge])
    assert.equal(next[edge], sky(midnight + 720 * minute)[edge])
  }
}

// Approximate seasonal windows at 23.7° N, 120.96° E.
const summer = sky(at('2026-06-21', '12:00'))
const winter = sky(at('2026-12-21', '12:00'))
assert.ok(summer.sunrise > '05:00' && summer.sunrise < '05:20')
assert.ok(summer.sunset > '18:35' && summer.sunset < '18:55')
assert.ok(winter.sunrise > '06:25' && winter.sunrise < '06:45')
assert.ok(winter.sunset > '17:05' && winter.sunset < '17:25')

for (const date of ['2024-02-29', '2026-03-20', '2026-06-21', '2026-09-23', '2026-12-21']) {
  const noon = sky(at(date, '12:00'))
  assert.equal(noon.day, 1)
  for (const [clock, first, peak, last] of [
    [noon.sunrise, 'night', 'dawn', 'day'],
    [noon.sunset, 'day', 'dusk', 'night'],
  ]) {
    const center = at(date, clock)
    assert.equal(sky(center - 45 * minute)[first], 1)
    assert.equal(sky(center)[peak], 1)
    assert.equal(sky(center + 45 * minute)[last], 1)
    for (const side of [-1, 1]) {
      assert.equal(sky(center + side * 22.5 * minute)[peak], 0.5)
      assert.ok(sky(center + side * 1000)[peak] > 0.999999)
      assert.ok(sky(center + side * 44 * minute)[peak] > 0)
    }
  }

  const start = at(date, '00:00')
  let previous = sky(start)
  for (let i = 1; i <= 1440; i++) {
    const current = sky(start + i * minute)
    valid(current)
    // Max derivative of cubic smoothstep is 1.5 per full transition.
    for (const key of phases) assert.ok(Math.abs(current[key] - previous[key]) <= 1.5 / 45 + 1e-12)
    previous = current
  }
}

console.log('Solar tests passed: UTC+8, date boundaries, seasonal times, peaks, fades and normalized weights.')

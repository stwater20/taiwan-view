// Taiwan Standard Time and a representative point in central Taiwan.
const offset = 8 * 60
const minuteMs = 60_000
const dayMs = 1440 * minuteMs
const radians = Math.PI / 180
const transition = 45

// NOAA solar equations evaluated at local noon, with a standard horizon.
// Mountains, elevation and actual weather can shift observed times.
// https://gml.noaa.gov/grad/solcalc/solareqns.PDF
function sunTimes(localMidnight, latitude, longitude) {
  const year = new Date(localMidnight).getUTCFullYear()
  const start = Date.UTC(year, 0, 1)
  const yearMs = Date.UTC(year + 1, 0, 1) - start
  const g = 2 * Math.PI * (localMidnight - start) / yearMs
  const { sin, cos, tan, acos } = Math
  const equation = 229.18 * (0.000075 + 0.001868 * cos(g) - 0.032077 * sin(g)
    - 0.014615 * cos(2 * g) - 0.040849 * sin(2 * g))
  const declination = 0.006918 - 0.399912 * cos(g) + 0.070257 * sin(g)
    - 0.006758 * cos(2 * g) + 0.000907 * sin(2 * g)
    - 0.002697 * cos(3 * g) + 0.00148 * sin(3 * g)
  const angle = acos(cos(90.833 * radians) / (cos(latitude) * cos(declination))
    - tan(latitude) * tan(declination))
  const noon = 720 + offset - 4 * longitude - equation
  const halfDay = 4 * angle / radians
  return [Math.round(noon - halfDay), Math.round(noon + halfDay)]
}

function format(minutes) {
  const pad = value => String(Math.floor(value)).padStart(2, '0')
  return pad(minutes / 60) + ':' + pad(minutes % 60)
}

// The slope is zero at both ends of each fade, including the color peaks.
function smoothstep(value) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

/** Estimate local sunrise/sunset and continuous sky weights at an instant. */
export function taiwanSky(date = new Date(), lat = 23.7, lng = 120.96) {
  const local = date.getTime() + offset * minuteMs
  if (!Number.isFinite(local)) throw new RangeError('Expected a valid date')
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < 0 || lat > 45 || lng < 100 || lng > 140)
    throw new RangeError('Expected coordinates near Taiwan')
  const midnight = Math.floor(local / dayMs) * dayMs
  const now = (local - midnight) / minuteMs
  const [rise, set] = sunTimes(midnight, lat * radians, lng)
  const sunrise = format(rise)
  const sunset = format(set)
  const clock = format(now)

  // Only the two adjacent periods contribute. Peaks align to the displayed minute.
  const morning = now < (rise + set) / 2
  const delta = now - (morning ? rise : set)
  const light = smoothstep(Math.abs(delta) / transition)
  const daylight = morning ? delta >= 0 : delta < 0
  const dawn = morning ? 1 - light : 0
  const dusk = morning ? 0 : 1 - light
  const day = daylight ? light : 0
  const night = daylight ? 0 : light
  const period = light >= 0.5 ? (daylight ? 'day' : 'night') : (morning ? 'dawn' : 'dusk')
  return { period, dawn, day, dusk, night, clock, sunrise, sunset }
}

import {watchWeather} from './weather.js?v=8'
import {taiwanSky} from './solar.js?v=7'

const el = document.getElementById('guideWeather')
if (el?.dataset.slug) {
  let timer, unwatch
  const syncSky = () => document.documentElement.style.setProperty('--night', taiwanSky().night.toFixed(5))
  function start() {
    syncSky()
    timer = setInterval(syncSky, 60_000)
    unwatch = watchWeather({slug: el.dataset.slug}, el, 'detail')
  }
  start()
  window.addEventListener('pagehide', () => {
    clearInterval(timer)
    unwatch?.()
  })
  window.addEventListener('pageshow', event => {
    if (event.persisted) start()
  })
}

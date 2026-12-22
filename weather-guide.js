import {stationPanel} from './station-panel.js?v=11'
import {taiwanSky} from './solar.js?v=7'

const el = document.getElementById('guideWeather')
if (el?.dataset.slug) {
  let timer, unwatch
  const syncSky = () => document.documentElement.style.setProperty('--night', taiwanSky().night.toFixed(5))
  function start() {
    syncSky()
    timer = setInterval(syncSky, 60_000)
    unwatch = stationPanel(el, el.dataset)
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

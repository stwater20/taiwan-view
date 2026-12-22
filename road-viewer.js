import {located, closeCameras} from './road-data.js?v=11'
import {distance} from './locator.js?v=11'
import {stationPanel} from './station-panel.js?v=11'

function tag(type, cls, text) {
  const el = document.createElement(type)
  el.className = cls
  if (text != null) el.textContent = text
  return el
}
const line = (...parts) => parts.filter(Boolean).join(' · ')
const stamp = iso => iso ? iso.slice(0, 16).replace('T', ' ') : '—'
function mile(km) {
  if (!Number.isFinite(km)) return ''
  const m = Math.round(km * 1000)
  return Math.floor(m / 1000) + 'K+' + String(m % 1000).padStart(3, '0')
}
const howFar = km => km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km'

function nearby(report, roads) {
  const byMile = closeCameras(report, roads)
  if (byMile.length || !located(report) || report.estimate) {
    return byMile.map(c => ({c, km: Math.abs(c.km - report.km), along: true}))
  }
  return roads.filter(c => located(c) && (!report.road || c.road === report.road))
    .map(c => ({c, km: distance(c, report)}))
    .filter(row => row.km <= 5).sort((a,b) => a.km - b.km).slice(0, 4)
}

export function createViewer({tr, icon, focus}) {
  const dialog = document.getElementById('viewer')
  const directions = {
    N: tr('北上','Northbound','北行き'), S: tr('南下','Southbound','南行き'),
    E: tr('東向','Eastbound','東行き'), W: tr('西向','Westbound','西行き'),
    NS: tr('南北雙向','Both ways','南北両方向'), EW: tr('東西雙向','Both ways','東西両方向')
  }
  const route = c => line(c.road, mile(c.km), directions[c.dir] || c.dir)
  function symbol(name) {
    const span = tag('span','rvIcon')
    span.innerHTML = icon(name)
    span.setAttribute('aria-hidden','true')
    return span
  }
  function action(cls, name, label, click, showLabel = false) {
    const button = tag('button',cls)
    button.type = 'button'
    button.title = label
    button.setAttribute('aria-label',label)
    button.append(symbol(name))
    if (showLabel) button.append(label)
    button.onclick = click
    return button
  }
  function link(label, href, story = false) {
    const a = tag('a',story ? 'rvStory' : 'rvSource',label)
    a.href = href
    if (!story) {
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
    }
    a.append(symbol(story ? 'arrow-right' : 'external-link'))
    return a
  }

  // One media request at a time. MJPEG can display frames without firing load.
  function play(stage, c) {
    if (c.slug && c.maintenance) {
      stage.replaceChildren(tag('p','rvOffline',tr('頻道維護中，請改看其他鏡頭。','This feed is under maintenance.','メンテナンス中です。')))
      return () => stage.replaceChildren()
    }
    if (c.slug) {
      const frame = tag('iframe','rvFilm')
      frame.title = c.name + ' · YouTube'
      frame.referrerPolicy = 'strict-origin-when-cross-origin'
      frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'
      frame.allowFullscreen = true
      frame.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(c.id) + '?autoplay=1&mute=1&playsinline=1&rel=0'
      stage.replaceChildren(frame)
      return () => frame.remove()
    }
    const view = tag('div','rvFrame')
    const status = tag('span','rvStatus')
    status.setAttribute('role','status')
    const retry = action('rvRetry','refresh-cw',tr('重試直播','Retry live','再接続'),() => load(false),true)
    const tools = tag('div','rvTools')
    tools.append(status,retry)
    if (stage.requestFullscreen) {
      const zoom = action('rvZoom','maximize',tr('切換全螢幕','Toggle fullscreen','全画面切替'),() => {
        const request = document.fullscreenElement ? document.exitFullscreen() : stage.requestFullscreen()
        request?.catch(() => {})
      })
      tools.append(zoom)
    }
    stage.replaceChildren(view,tools)
    let timer, image
    function release() {
      clearInterval(timer)
      if (!image) return
      image.onload = image.onerror = null
      image.removeAttribute('src')
      image.remove()
      image = null
    }
    function load(still) {
      release()
      retry.hidden = !still
      status.dataset.state = 'loading'
      status.textContent = tr('連線中…','Connecting…','接続中…')
      const img = image = tag('img','')
      img.alt = c.name
      img.referrerPolicy = 'no-referrer'
      const ready = () => {
        if (image !== img) return
        clearInterval(timer)
        img.onload = null
        status.dataset.state = still ? 'still' : 'live'
        status.textContent = still ? tr('單張快照','Snapshot','静止画') : tr('即時影像','Live','ライブ')
      }
      const failed = () => {
        if (image !== img) return
        if (!still && c.snap) return load(true)
        release()
        status.textContent = tr('影像暫時中斷','Feed offline','映像を取得できません')
        status.dataset.state = 'error'
        retry.hidden = false
      }
      img.onload = ready
      img.onerror = failed
      view.replaceChildren(img)
      let ticks = 0
      timer = setInterval(() => {
        if (img.naturalWidth) ready()
        else if (++ticks >= 24) failed()
      },500)
      img.src = still ? c.snap : c.url
    }
    load(false)
    return () => { release(); stage.replaceChildren() }
  }

  function reportText(c, panel) {
    const detail = tag('p','rvDetail',c.detail)
    detail.lang = 'zh-Hant'
    const status = tag('strong','rvFlag',c.cleared
      ? tr('已註記排除','Reported clear','解消の記載あり')
      : tr('尚無排除註記','No clearance reported','解消の記載なし'))
    if (c.cleared) status.classList.add('rvCleared')
    const time = tag('div','rvTimes')
    time.append(tag('span','',tr('發生 ','Occurred ','発生 ') + stamp(c.at)))
    if(c.updated)time.append(tag('span','',tr('更新 ','Updated ','更新 ') + stamp(c.updated)))
    time.append('UTC+8')
    panel.append(status, detail, time)
    if (c.estimate) panel.append(tag('p','rvCaution',tr(
      '依通報里程，用最近的道路鏡頭估算位置。座標、距離與方位僅供參考。',
      'The pin uses the nearest camera by kilometre marker. Coordinates, distance and bearing are approximate.',
      '通報の距離標に最も近いカメラの位置です。座標・距離・方角は目安です。')))
    panel.append(link(tr('警察廣播電臺 · 通報原文','Police Broadcasting Service · Chinese','警察広播電台 · 中国語原文'),'https://www.pbs.gov.tw/pbs-road'))
  }

  function connections(c, panel, onCamera) {
    if(/國道/.test(c.road||c.area)){
      panel.append(tag('h3','',tr('國道即時影像','Freeway cameras','高速道路の映像')),
        tag('p','rvNote',tr('在高公局網站依國道編號、方向和里程查看。','Check the road, direction and kilometre marker on the official website.','公式サイトで路線、方面、距離標を確認できます。')),
        link(tr('前往高速公路 1968','Open Freeway 1968','高速公路1968へ'),'https://1968.freeway.gov.tw/roadcctv'))
      return
    }
    const rows = nearby(c, roads)
    panel.append(tag('h3','',tr('附近道路影像','Nearby road cameras','周辺の道路カメラ')))
    if (rows.length) {
      panel.append(tag('p','rvNote',rows[0].along
        ? tr('同一路線 · 里程差 5 公里內','Same road · within 5 km by marker','同じ路線で距離標の差が5 km以内')
        : tr('距通報位置直線 5 公里內','Within 5 km as the crow flies','通報地点から直線で5 km以内')))
      const group = rows.map(row => row.c)
      for (const {c: cam, km} of rows) {
        const button = tag('button','rvRoad')
        const info = tag('span','')
        info.append(tag('strong','',route(cam)),tag('small','',line(howFar(km),cam.name)))
        button.append(symbol('play'),info)
        button.onclick = () => onCamera(cam,group)
        panel.append(button)
      }
    } else {
      panel.append(tag('p','rvNote',tr('暫無可對照的附近鏡頭。','No matching camera nearby.','該当するカメラがありません。')))
    }
    panel.append(tag('p','rvNote',tr(
      '鏡頭不一定拍得到現場。路況可能已變動，請依現場標誌與交管指示通行。',
      'Cameras may not show the incident. Conditions can change. Follow signs and traffic officers.',
      '現場が映るとは限りません。状況は変わるため、現地の標識と交通規制に従ってください。')))
  }

  let roads = [], start, stopMedia, stopWeather, step
  function pause() {
    stopMedia?.()
    stopWeather?.()
    stopMedia = stopWeather = null
  }
  function resume() {
    if (dialog.open && !document.hidden && !stopWeather && !stopMedia) start?.()
  }
  function clear() {
    pause()
    start = step = null
    dialog.replaceChildren()
  }
  function close() {
    dialog.close()
    clear()
    roads = []
  }
  function show(c, pool, back, anchor = 'rvClose') {
    clear()
    const report = !c.slug && !c.url
    const index = pool.findIndex(item => item === c || (c.id && c.id === item.id))
    const head = tag('div','rvBar')
    if (back) {
      head.append(action('rvBack','arrow-left',tr('回通報','Report','情報に戻る'),back,true))
    } else {
      const label = tag('div','rvLabel')
      label.append(symbol(report ? 'radio' : c.slug ? 'mountain' : 'route'), report
        ? tr('警廣通報','PBS report','道路情報') : c.slug
          ? tr('風景直播','Scenery','風景ライブ') : tr('道路影像','Road camera','道路映像'))
      head.append(label)
    }
    const controls = tag('div','rvControls')
    if (pool.length > 1 && index >= 0) {
      step = delta => show(pool[(index + delta + pool.length) % pool.length],pool,back,delta < 0 ? 'rvPrev' : 'rvNext')
      controls.append(action('rvPrev','chevron-left',tr('上一筆','Previous','前へ'),() => step(-1)),
        tag('span','rvCount',(index + 1) + ' / ' + pool.length),
        action('rvNext','chevron-right',tr('下一筆','Next','次へ'),() => step(1)))
    }
    controls.append(action('rvClose','x',tr('關閉','Close','閉じる'),close))
    head.append(controls)
    const body = tag('div',report ? 'rvBody rvReport' : 'rvBody')
    const main = tag('div','rvMain')
    const stage = tag('div','rvStage')
    if (!report) main.append(stage)
    const copy = tag('div','rvCopy')
    const title = tag('h2','',report ? c.area || c.road || c.kind : c.name)
    title.id = 'currentName'
    title.setAttribute('aria-live','polite')
    const sub = c.slug ? line(c.city,c.district,c.category) : report
      ? line(c.kind,route({...c,road: c.road === c.area ? '' : c.road}))
      : c.name === c.road + ' ' + mile(c.km) ? directions[c.dir] || c.dir : route(c)
    copy.append(tag('div','rvEyebrow',sub),title)
    if (located(c)) {
      const where = tag('div','rvWhere')
      if (Number.isFinite(c.distance)) {
        const span = tag('span','rvRange')
        span.append(symbol('compass'),line(tr('從選點看','From pin','ピンから'),c.bearing,'≈ ' + howFar(c.distance)))
        where.append(span)
      }
      const coord = tag('span','rvCoords')
      coord.append(symbol('map-pin'),c.lat.toFixed(5) + ', ' + c.lng.toFixed(5))
      where.append(coord)
      copy.append(where)
    }
    main.append(copy)
    const notes = tag('div','rvNotes')
    const station = tag('div','rvStation')
    if (report) {
      reportText(c,copy)
      if (located(c)) copy.append(station)
      connections(c,notes,(cam,group) => show(cam,group,() => show(c,pool)))
    } else {
      if (located(c)) notes.append(station)
      if (c.slug) {
        notes.append(tag('h3','',c.landmark),tag('p','rvTip',c.tip),
          link(tr('閱讀景點故事','Read the story','旅の物語を読む'),'../camera/' + encodeURIComponent(c.slug) + '/',true),
          tag('p','rvNote',tr(
            '鏡頭可能轉動、受遮擋或延遲，無法保證入鏡。請在安全開放的步道或廣場比對地標。',
            'Views can turn, lag or be blocked. You may not be visible. Check landmarks from safe public paths or squares.',
            'カメラの向きや遅延、遮蔽物により映らない場合があります。安全な公共の広場や歩道から目印を確かめてください。')),
          link(c.channel || 'YouTube','https://www.youtube.com/watch?v=' + encodeURIComponent(c.id)))
      } else {
        notes.append(tag('p','rvNote',tr(
          '方向指車流方向。影像可能延遲或暫停，請以現場號誌為準，駕駛中請勿操作。',
          'Direction refers to traffic flow. Feeds may lag or stop. Follow local signs and avoid using this while driving.',
          '方角は車の進行方向です。映像には遅延や中断があります。運転中の操作は避け、現地の標識に従ってください。')),
          link(tr('交通部公路局','Highway Bureau, MOTC','交通部公路局'),'https://thbapp.thb.gov.tw/opendata/'))
      }
    }
    body.append(main,notes)
    dialog.replaceChildren(head,body)
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    controls.querySelector('.' + anchor)?.focus({preventScroll:true})
    start = () => {
      if (!report) stopMedia = play(stage,c)
      if (located(c)) stopWeather = stationPanel(station,c)
    }
    resume()
    if (located(c)) focus(c)
  }
  dialog.addEventListener('keydown', e => {
    if (!step || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault()
      step(e.key === 'ArrowRight' ? 1 : -1)
    }
  })
  dialog.addEventListener('click', e => { if (e.target === dialog) close() })
  dialog.addEventListener('cancel', e => { e.preventDefault(); close() })
  dialog.addEventListener('close', () => { if (!dialog.open) { clear(); roads = [] } })
  document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume())
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', resume)
  function open(c, pool, allRoads) {
    roads = allRoads || []
    show(c,pool || [c])
  }
  return {open,close}
}

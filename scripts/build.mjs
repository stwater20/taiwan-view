// Run with node scripts/build.mjs. Edit the catalogs in cameras.json en/cameras.json and ja/cameras.json.
import './translate-data.mjs'
import './home.mjs'
import {buildFinders} from './finder.mjs'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const site = 'https://taiwan-view.sectools.tw'
const regions = [
  ['北部', 'north', { 臺北市: 'taipei', 新北市: 'new-taipei', 基隆市: 'keelung', 桃園市: 'taoyuan', 新竹市: 'hsinchu-city', 新竹縣: 'hsinchu-county', 宜蘭縣: 'yilan' }],
  ['中部', 'central', { 苗栗縣: 'miaoli', 臺中市: 'taichung', 彰化縣: 'changhua', 南投縣: 'nantou', 雲林縣: 'yunlin' }],
  ['南部', 'south', { 嘉義市: 'chiayi-city', 嘉義縣: 'chiayi-county', 臺南市: 'tainan', 高雄市: 'kaohsiung', 屏東縣: 'pingtung' }],
  ['東部', 'east', { 花蓮縣: 'hualien', 臺東縣: 'taitung' }],
  ['離島', 'islands', { 澎湖縣: 'penghu', 金門縣: 'kinmen', 連江縣: 'lienchiang' }],
]
const cities = Object.assign({}, ...regions.map(([, , group]) => group))
const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const abs = url => new URL(url, site).href
const icon = name => `<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#${name}"></use></svg>`
const photo = c => c.photo ? '/' + c.photo.replace(/^\//, '') : `https://i.ytimg.com/vi/${c.id}/mqdefault.jpg`
const external = (url, label) => `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)}</a>`

function itemList(items) {
  return {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i+1, name, url: abs(path) })),
  }
}

function gridLink({ href, cover, name, detail, caption, eager }) {
  return `<a class="spot" href="${href}">
      <div class="crop"><img src="${escape(cover)}" width="640" height="360" alt=""${eager ? '' : ' loading="lazy"'}></div>
      <div class="caption">
        <span>${escape(detail)}</span>
        <h3>${escape(name)} ${icon('arrow-right')}</h3>
        ${caption ? `<p>${escape(caption)}</p>` : ''}
      </div>
    </a>`
}

// Cameras are tourist locations, so distances are approximate straight lines.
function distance(a, b) {
  const rad = Math.PI / 180
  const lat = Math.sin((b.lat - a.lat) * rad / 2)
  const lng = Math.sin((b.lng - a.lng) * rad / 2)
  const h = lat ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * lng ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

const locales = [
  { id: 'zh', lang: 'zh-Hant', og: 'zh_TW', prefix: '', label: '中文', title: '繁體中文' },
  { id: 'en', lang: 'en', og: 'en_US', prefix: '/en', label: 'EN', title: 'English' },
  { id: 'ja', lang: 'ja', og: 'ja_JP', prefix: '/ja', label: '日本語', title: '日本語' },
]
for (const locale of locales) {
  locale.cameras = JSON.parse(readFileSync(join(root, locale.prefix, 'cameras.json'), 'utf8'))
}
const urls = []
const original = new Map(locales[0].cameras.map(c => [c.slug, c]))
const regionsEn = { north: 'North', central: 'Central', south: 'South', east: 'East', islands: 'Islands' }
const regionsJa = { north: '北部', central: '中部', south: '南部', east: '東部', islands: '離島' }
const countyKey = c => c.cityZh || c.city

// Locale-specific paths share the same camera slugs and county keys.
function buildGuide({ cameras, id, prefix, lang, og }) {
  if (cameras.length !== original.size || cameras.some(c => {
    const entry = original.get(c.slug)
    return !entry || entry.id !== c.id || entry.city !== countyKey(c)
  })) throw new Error(`Catalog ${id} must have the same cameras and counties as the Chinese catalog`)

  const tr = (zh, en, ja) => ({ zh, en, ja })[id]
  const brand = tr('島嶼此刻', 'Taiwan View', 'Taiwan View')
  const support = `<a class="sponsor" href="https://sectools.tw/support?utm_source=taiwan-view&amp;utm_medium=referral&amp;utm_campaign=guide_${id}&amp;utm_content=support" target="_blank" rel="noopener">${icon('heart')}${tr('小額贊助','Support us','運営を応援')}</a>`
  const alternates = locales.filter(other => other.id !== id)
  const partnerLink = position => {
    const url = `https://sectools.tw/?utm_source=taiwan-view&utm_medium=referral&utm_campaign=guide_${id}&utm_content=${position}`
    const lead = position === 'nav' ? '' : tr('更多免費工具與小遊戲 · ', 'More free tools and games · ', '無料ツールとミニゲーム · ')
    return `<a class="partner" href="${escape(url)}" target="_blank" rel="noopener">${lead}SecTools.tw</a>`
  }
  const byCity = Object.fromEntries(Object.keys(cities).map(city => [city, cameras.filter(c => countyKey(c) === city)]))
  const cityName = key => byCity[key][0].city
  const regionName = (name, id) => tr(name, regionsEn[id], regionsJa[id])
  const cameraPath = c => `${prefix}/camera/${c.slug}/`
  const cityPath = key => `${prefix}/places/${cities[key]}/`
  const home = [tr('即時地圖', 'Map', '地図'), `${prefix}/`]
  const directory = [tr('景點索引', 'Places', '一覧'), `${prefix}/places/`]
  const cityCrumb = city => [cityName(city), cityPath(city)]
  const count = number => tr(`${number} 處直播`, number === 1 ? '1 camera' : `${number} cameras`, `${number} か所`)
  const slugs = new Set()
  for (const c of cameras) {
    const fail = message => { throw new Error(`${c.name}: ${message}`) }
    if (!Object.hasOwn(cities, countyKey(c))) fail('Unknown city')
    if (!c.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug) || slugs.has(c.slug)) fail('Missing or duplicate slug')
    slugs.add(c.slug)
    if (!/^[\w-]{11}$/.test(c.id) || c.source !== `https://www.youtube.com/watch?v=${c.id}`) fail('Check YouTube ID and source')
    if (!c.channelUrl || new URL(c.channelUrl).origin !== 'https://www.youtube.com') fail('Missing or invalid YouTube channel')
    if (![c.name, c.city, c.district, c.category, c.channel, c.tip, c.story, c.landmark, c.reference].every(Boolean)) fail('Missing details')
    if (new URL(c.reference).protocol !== 'https:') fail('Invalid reference')
    if (![c.lat, c.lng].every(Number.isFinite)) fail('Invalid coordinates')
    if (c.photo && (!/^\/?assets\/photos\/[\w.-]+$/.test(c.photo) || !existsSync(join(root, c.photo)))) fail('Missing cover photo')
    if (c.uploadDate && !Number.isFinite(Date.parse(c.uploadDate))) fail('Check upload date')
  }
  for (const city of Object.keys(cities)) {
    if (!byCity[city]?.length) throw new Error(`No cameras in ${city}`)
  }

  function page({ title, description, crumbs, image, body, schema, video }) {
    const path = crumbs.at(-1)[1]
    const zhPath = path.slice(prefix.length)
    const language = tr('zh-Hant-TW', lang, lang)
    const alt = locales.map(l => `<link rel="alternate" hreflang="${l.lang}" href="${abs(l.prefix + zhPath)}">`).join('\n    ')
    const switcher = alternates.map(l => `<a class="language" href="${l.prefix + zhPath}" lang="${l.lang}" hreflang="${l.lang}" aria-label="${l.title}">${l.label}</a>`).join('\n        ')
    const alternatives = alternates.map(l => `<meta property="og:locale:alternate" content="${l.og}">`).join('\n    ')
    const graph = [...schema, {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, url], i) => ({ '@type': 'ListItem', position: i+1, name, item: abs(url) })),
    }]
    const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
    const markup = `<!doctype html>
  <html lang="${language}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#fbf8ef">
    <meta name="referrer" content="strict-origin-when-cross-origin">
    <meta name="robots" content="max-image-preview:large">
    <title>${escape(title)}</title>
    <meta name="description" content="${escape(description)}">
    <link rel="canonical" href="${abs(path)}">
    ${alt}
    <link rel="alternate" hreflang="x-default" href="${abs(zhPath)}">
    <meta property="og:url" content="${abs(path)}">
    <meta property="og:type" content="${video ? 'video.other' : 'website'}">
    <meta property="og:site_name" content="${brand}">
    <meta property="og:locale" content="${og}">
    ${alternatives}
    <meta property="og:title" content="${escape(title)}">
    <meta property="og:description" content="${escape(description)}">
    <meta property="og:image" content="${escape(abs(image))}">
    <meta name="twitter:card" content="summary_large_image">
    <link rel="icon" href="/assets/crest.svg">
    <link rel="preload" href="/assets/work-sans.woff2" as="font" type="font/woff2" crossorigin>
    <link rel="stylesheet" href="/base.css?v=6">
    <link rel="stylesheet" href="/guide.css?v=8">${video ? `
    <link rel="stylesheet" href="/station-panel.css?v=11">
    <script type="module" src="/weather-guide.js?v=11"></script>` : ''}
    <script type="application/ld+json">${json}</script>
  </head>
  <body>
    <a class="skip" href="${path}#main">${tr('跳到主要內容', 'Skip to content', '本文へスキップ')}</a>
    <header>
      <a href="${home[1]}" class="brand" aria-label="${tr('島嶼此刻 台灣即時影像首頁', 'Taiwan View home', 'Taiwan View ホーム')}"><img src="/assets/crest.svg" width="40" height="40" alt=""><strong>${brand}</strong></a>
      <nav aria-label="${tr('網站導覽', 'Main navigation', 'メインメニュー')}">
        <a href="${home[1]}">${icon('map')}${home[0]}</a>
        <a href="${directory[1]}"${path === directory[1] ? ' aria-current="page"' : ''}>${icon('grid-2x2')}${directory[0]}</a>
        ${switcher}
        ${partnerLink('nav')}
      </nav>
    </header>
    <main id="main">
      ${crumbs.length > 2 ? `<nav aria-label="${tr('所在位置', 'Breadcrumb', 'パンくずリスト')}" class="trail">${crumbs.map(([label, url]) => url === path ? `<span aria-current="page">${escape(label)}</span>` : `<a href="${url}">${escape(label)}</a>`).join(icon('chevron-right'))}</nav>` : ''}
      ${body}
    </main>
    <footer>
      <p>${tr('直播由各頻道提供，播出時段與畫面可能變動。封面為景點示意照片或頻道縮圖。', 'Streams and schedules may change. Preview images are scenic photos or channel thumbnails.', '配信時間や映像は各チャンネルの都合により変わる場合があります。掲載写真は観光地の参考画像または動画のサムネイルです。')}</p>
      <a href="${home[1]}#about">${tr('關於與資料來源', 'About and credits', 'このサイトについて・出典')} ${icon('arrow-right')}</a>
      <div class="guide-links">
        ${partnerLink('footer')}
        ${support}
      </div>
    </footer>
  </body>
  </html>
  `
    mkdirSync(join(root, path), { recursive: true })
    writeFileSync(join(root, path, 'index.html'), markup.replace(/^  /gm, '').replace(/[ \t]+$/gm, ''))
    urls.push(path)
  }

  function placesIndex() {
    const total = Object.keys(cities).length
    const title = tr(`台灣景點索引｜全台 ${total} 縣市即時影像｜${brand}`, 'Taiwan Live Cameras by City and County | Taiwan View', `台湾のライブカメラ一覧｜全 ${total} 県市の風景｜${brand}`)
    const description = tr(
      `從台北的街景、太平山的雲霧到七美的漁船，按地區探索全台 ${total} 縣市共 ${cameras.length} 處風景直播。查看觀景提示、景點故事和地圖位置。`,
      `Explore ${cameras.length} live cameras across Taiwan’s ${total} cities and counties. Discover local stories and viewing tips, from Taipei’s skyline to the fishing boats of Qimei.`,
      `台北の街並みから太平山の霧、七美の漁船まで。台湾の全 ${total} 県市、${cameras.length} か所のライブカメラを地域別に探せます。各地の見どころや地図も紹介します。`
    )
    const body = `<div class="banner">
        <img src="/assets/social.jpg" alt="" fetchpriority="high">
        <div>
          <p class="eyebrow">${tr('島嶼此刻','TAIWAN VIEW &ensp;/&ensp; PLACES','台湾の旅')}</p>
          <h1>${tr('台灣景點索引', 'Explore Taiwan', '台湾の風景を探す')}</h1>
          <p>${total} ${tr('縣市','cities &amp; counties', '県市')} <b>·</b> ${tr(`${cameras.length} 處風景直播`, count(cameras.length), `ライブカメラ ${cameras.length} か所`)}</p>
        </div>
      </div>
      <nav class="jumplinks" aria-label="${tr('依區域瀏覽', 'Browse by region', '地域で探す')}">
        ${regions.map(([region, id]) => `<a href="${directory[1]}#${id}">${regionName(region, id)}${icon('chevron-down')}</a>`).join('')}
      </nav>
      ${regions.map(([region, id, group], i) => `
      <section class="zone" id="${id}">
        <h2><span class="eyebrow">0${i+1}</span> ${regionName(region, id)}</h2>
        <div class="spots counties">
          ${Object.keys(group).map(city => {
            const list = byCity[city]
            return gridLink({ href: cityPath(city), cover: photo(list.find(c => c.slug === 'dadaocheng') ?? list[0]), name: cityName(city), detail: count(list.length), eager: !i })
          }).join('\n')}
        </div>
      </section>`).join('')}`
    page({
      title, description, crumbs: [home, directory], image: '/assets/social.jpg', body,
      schema: [itemList(Object.keys(cities).map(cityCrumb))],
    })
  }

  function cityGuide(city) {
    const list = byCity[city]
    const label = cityName(city)
    const title = tr(`${label}即時影像｜${list[0].name}${list.length > 1 ? `等 ${list.length} 處` : ''}直播｜${brand}`,
      `${label} Live Cameras | Taiwan View`, `${label}のライブカメラ｜${list[0].name}の風景｜${brand}`)
    const names = list.map(c => c.name)
    const summary = list.length === 1 ? `${list[0].name}.`
      : `${new Intl.ListFormat('en').format(names.slice(0, 3))}${names.length > 3 ? ' and more' : ''}.`
    const description = tr(`觀看${label}的${names.join('、')}即時影像。${list[0].tip}`,
      `Explore ${label} with ${count(list.length)}. ${summary} Find local stories and viewing tips.`,
      `${label}の${names.join('、')}をライブカメラでご覧ください。${list[0].tip}`)
    const order = Object.keys(cities)
    const i = order.indexOf(city)
    const prev = order.at(i-1), next = order[(i+1) % order.length]
    const eyebrow = id === 'en' ? 'TAIWAN VIEW &ensp;/&ensp; PLACES' : cities[city].replaceAll('-', ' ').toUpperCase()
    const body = `<div class="heading">
        <div><p class="eyebrow">${eyebrow}</p><h1>${escape(label)}${tr('即時影像', '', 'のライブカメラ')}</h1></div>
        <a href="${home[1]}" class="map">${icon('map')} ${tr('全台地圖','Taiwan map', '台湾地図')}</a>
      </div>
      <section class="collection">
        <h2>${tr('風景直播','Live cameras', 'ライブカメラ')} <span class="eyebrow">${String(list.length).padStart(2, '0')}</span></h2>
        <div class="spots count-${list.length}">
          ${list.map((c, i) => gridLink({
            href: cameraPath(c), cover: photo(c), name: c.name, detail: `${c.district}  ·  ${c.category}`,
            caption: c.tip, eager: i < 3,
          })).join('\n')}
        </div>
      </section>
      <nav class="next" aria-label="${tr('瀏覽其他縣市','Other cities and counties', 'ほかの県市')}">
        <a href="${cityPath(prev)}">${icon('arrow-left')} ${escape(cityName(prev))}</a>
        <a href="${directory[1]}">${tr('所有縣市','All places', 'すべての県市')}</a>
        <a href="${cityPath(next)}">${escape(cityName(next))} ${icon('arrow-right')}</a>
      </nav>`
    page({
      title, description, crumbs: [home, directory, cityCrumb(city)], image: photo(list[0]), body,
      schema: [itemList(list.map(c => [c.name, cameraPath(c)]))],
    })
  }

  function nearby(c) {
    const closest = cameras
      .filter(other => c !== other)
      .map(other => ({ other, km: distance(c, other) }))
      .sort((a, b) => a.km - b.km).slice(0, 3)
    return `<section class="near">
      <h2>${tr('鄰近景點', 'Nearby places', '近くのスポット')} <span>${tr('直線距離', 'Straight-line distance', '直線距離')}</span></h2>
      <div class="spots">
        ${closest.map(({ other, km }) => {
          const d = km.toFixed(km < 10 ? 1 : 0)
          const detail = tr(`${other.city} ${other.district}  ·  約 ${d} 公里`, `${other.city}  ·  ${d} km`, `${other.city} ${other.district}  ·  約 ${d} km`)
          return gridLink({ href: cameraPath(other), cover: photo(other), name: other.name, detail })
        }).join('\n')}
      </div>
    </section>`
  }

  function watch(c) {
    const name = tr(`${c.name}即時影像`, `${c.name} Live Cam`, `${c.name}のライブカメラ`)
    const path = cameraPath(c)
    const title = tr(`${name}｜${c.city}${c.district}風景直播｜${brand}`, `${name} in ${c.city} | Taiwan View`, `${name}｜${c.city}${c.district}｜${brand}`)
    const channel = c.channel.replace(/ 影像提供$/, '')
    const description = tr(`觀看${c.city}${c.district}的${name}，直播由${channel}提供。${c.tip}`,
      `Watch the live view of ${c.name} in ${c.district}, ${c.city}. ${c.tip.split(/(?<=[.!?])\s/)[0]}`,
      `${c.city}${c.district}にある${c.name}のライブ映像。${c.tip}`)
    const embedUrl = `https://www.youtube-nocookie.com/embed/${c.id}?playsinline=1&rel=0&hl=${tr('zh-TW', 'en', 'ja')}`
    const mapUrl = `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lng}`
    const place = {
      '@type': 'Place', '@id': abs(path) + '#place', name: c.name,
      address: { '@type': 'PostalAddress', addressCountry: 'TW', addressRegion: c.city, addressLocality: c.district },
      geo: { '@type': 'GeoCoordinates', latitude: c.lat, longitude: c.lng },
      image: abs(photo(c)), hasMap: mapUrl,
    }
    // The YouTube upload date is independent of the build and stream start times.
    const video = {
      '@type': 'VideoObject', '@id': abs(path) + '#video', name, description,
      thumbnailUrl: `https://i.ytimg.com/vi/${c.id}/hqdefault.jpg`,
      uploadDate: c.uploadDate || undefined, embedUrl, sameAs: c.source,
      mainEntityOfPage: abs(path), contentLocation: { '@id': place['@id'] },
      creator: { '@type': 'Organization', name: channel, url: c.channelUrl },
    }
    const license = original.get(c.slug).channel === '台灣即時影像監視器'
      ? external('https://creativecommons.org/licenses/by/3.0/tw/', 'CC BY 3.0 TW') : ''
    const caption = c.photo ? tr('景點示意照','Scenic photo', '現地の参考写真') : tr('YouTube 頻道封面','YouTube thumbnail', 'YouTube サムネイル')
    const warning = tr('近期頻道曾顯示維護公告，實際播出情況請以原頻道為準。',
      'The channel recently posted a maintenance notice. Check YouTube for the latest status.', '先日、配信元からメンテナンスのお知らせがありました。現在の配信状況は YouTube でご確認ください。')
    const body = `<div class="heading">
        <h1>${escape(c.name)}${id === 'en' ? ' ' : ''}<span>${tr('即時影像','Live cam', 'ライブカメラ')}</span></h1>
        <a class="primary" href="${home[1]}?place=${c.slug}">${icon('map')}${tr('地圖定位','View on map', '地図で見る')}</a>
      </div>
      <div class="watch">
        <div>
          <iframe title="${escape(c.name)} YouTube ${tr('直播','live stream', 'ライブ配信')}" src="${escape(embedUrl)}" width="960" height="540"
            referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
          <div class="source">
            <div><a class="providerLink" href="${escape(c.channelUrl)}" target="_blank" rel="noopener">${escape(c.channel)}</a> ${license}</div>
            ${external(c.source, 'YouTube')}
          </div>
          <div id="guideWeather" data-slug="${escape(c.slug)}" data-lat="${c.lat}" data-lng="${c.lng}" hidden></div>
        </div>
        <aside aria-label="${tr('景點位置和觀景提示','Location and viewing tips', '所在地と見どころ')}">
          <p class="eyebrow">${icon('map-pin')} ${escape(c.city)} · ${escape(c.district)} · ${escape(c.category)}</p>
          <div>
            <p class="coords">${c.lat.toFixed(4)}° N &ensp; ${c.lng.toFixed(4)}° E</p>
          </div>
          <div class="tip">
            <h2>${icon('binoculars')} ${tr('觀景提示','What to watch for', 'ここに注目')}</h2>
            <p>${escape(c.tip)}</p>
            ${c.maintenance ? `<p>${warning}</p>` : ''}
          </div>
          <nav aria-label="${tr('觀看與位置','View and locate', '視聴と地図')}">
            <a href="${home[1]}?film=${c.maintenance ? 'xiangshan' : c.slug}">${icon('monitor-play')} ${tr('電影模式','Film tour', 'シネマツアー')}</a>
            <a href="${home[1]}nearby/?center=${c.slug}">${icon('locate-fixed')} ${tr('附近鏡頭','Nearby cameras','周辺のカメラ')}</a>
            ${external(mapUrl, tr('Google 地圖','Google Maps', 'Google マップ'))}
          </nav>
        </aside>
      </div>
      <article>
        <figure>
          <img src="${escape(photo(c))}" alt="${escape(c.name)} · ${caption}" width="640" height="360" loading="lazy">
          <figcaption>${caption} · <a href="${home[1]}#about">${tr('影像來源','Image credits', '画像の出典')}</a></figcaption>
        </figure>
        <div>
          <h2>${escape(c.landmark)}</h2>
          ${c.story.trim().split(/\n\s*\n/).map(p => `<p>${escape(p)}</p>`).join('\n        ')}
          ${external(c.reference, tr('景點資料來源','Visitor information source', '観光情報の出典'))}
        </div>
      </article>
      ${nearby(c)}`
    page({
      title, description, crumbs: [home, directory, cityCrumb(countyKey(c)), [c.name, path]],
      image: photo(c), body, schema: [video, place], video: true,
    })
  }

  urls.push(home[1])
  placesIndex()
  for (const city of Object.keys(cities)) cityGuide(city)
  for (const camera of cameras) watch(camera)
}

for (const locale of locales) {
  buildGuide(locale)
  urls.push(...buildFinders(locale))
}

writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(path => `  <url><loc>${abs(path)}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync(join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)
console.log(`Built ${original.size} camera pages and ${Object.keys(cities).length} county pages plus the directory in ${locales.length} languages, with ${urls.length} sitemap entries.`)

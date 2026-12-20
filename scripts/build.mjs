// Run with node scripts/build.mjs. Edit cameras.json, not the generated pages.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const site = 'https://taiwan-view.sectools.tw'
const cameras = JSON.parse(readFileSync(join(root, 'cameras.json'), 'utf8'))
const regions = [
  ['北部', 'north', { 臺北市: 'taipei', 新北市: 'new-taipei', 基隆市: 'keelung', 桃園市: 'taoyuan', 新竹市: 'hsinchu-city', 新竹縣: 'hsinchu-county', 宜蘭縣: 'yilan' }],
  ['中部', 'central', { 苗栗縣: 'miaoli', 臺中市: 'taichung', 彰化縣: 'changhua', 南投縣: 'nantou', 雲林縣: 'yunlin' }],
  ['南部', 'south', { 嘉義市: 'chiayi-city', 嘉義縣: 'chiayi-county', 臺南市: 'tainan', 高雄市: 'kaohsiung', 屏東縣: 'pingtung' }],
  ['東部', 'east', { 花蓮縣: 'hualien', 臺東縣: 'taitung' }],
  ['離島', 'islands', { 澎湖縣: 'penghu', 金門縣: 'kinmen', 連江縣: 'lienchiang' }],
]
const cities = Object.assign({}, ...regions.map(([, , group]) => group))
const byCity = Object.fromEntries(Object.keys(cities).map(city => [city, cameras.filter(c => c.city === city)]))
const slugs = new Set()
for (const c of cameras) {
  const fail = message => { throw new Error(`${c.name}: ${message}`) }
  if (!Object.hasOwn(cities, c.city)) fail('Unknown city')
  if (!c.slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(c.slug) || slugs.has(c.slug)) fail('Missing or duplicate slug')
  slugs.add(c.slug)
  if (!/^[\w-]{11}$/.test(c.id) || c.source !== `https://www.youtube.com/watch?v=${c.id}`) fail('Check YouTube ID and source')
  if (![c.name, c.district, c.category, c.channel, c.tip, c.story, c.landmark, c.reference].every(Boolean)) fail('Missing details')
  if (new URL(c.reference).protocol !== 'https:') fail('Invalid reference')
  if (![c.lat, c.lng].every(Number.isFinite)) fail('Invalid coordinates')
  if (c.photo && (!/^assets\/photos\/[\w.-]+$/.test(c.photo) || !existsSync(join(root, c.photo)))) fail('Missing cover photo')
  if (c.uploadDate && !Number.isFinite(Date.parse(c.uploadDate))) fail('Check upload date')
}
for (const city of Object.keys(cities)) {
  if (!byCity[city]?.length) throw new Error(`No cameras in ${city}`)
}

const escape = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const abs = url => new URL(url, site).href
const icon = name => `<svg class="ic" aria-hidden="true"><use href="/assets/icons.svg#${name}"></use></svg>`
const photo = c => c.photo ? '/' + c.photo : `https://i.ytimg.com/vi/${c.id}/mqdefault.jpg`
const cameraPath = c => `/camera/${c.slug}/`
const cityPath = city => `/places/${cities[city]}/`
const external = (url, label) => `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(label)} ${icon('external-link')}</a>`
const home = ['即時地圖', '/']
const directory = ['景點索引', '/places/']
const cityCrumb = city => [city, cityPath(city)]
const urls = ['/']

function itemList(items) {
  return {
    '@type': 'ItemList',
    numberOfItems: items.length,
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i+1, name, url: abs(path) })),
  }
}

function page({ title, description, crumbs, image, body, schema, video }) {
  const path = crumbs.at(-1)[1]
  const graph = [...schema, {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map(([name, url], i) => ({ '@type': 'ListItem', position: i+1, name, item: abs(url) })),
  }]
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c')
  const markup = `<!doctype html>
<html lang="zh-Hant-TW">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="#050e19">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="robots" content="max-image-preview:large">
  <title>${escape(title)}</title>
  <meta name="description" content="${escape(description)}">
  <link rel="canonical" href="${abs(path)}">
  <meta property="og:url" content="${abs(path)}">
  <meta property="og:type" content="${video ? 'video.other' : 'website'}">
  <meta property="og:site_name" content="Taiwan View">
  <meta property="og:locale" content="zh_TW">
  <meta property="og:title" content="${escape(title)}">
  <meta property="og:description" content="${escape(description)}">
  <meta property="og:image" content="${escape(abs(image))}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/assets/mark.svg">
  <link rel="preload" href="/assets/work-sans.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/base.css?v=4">
  <link rel="stylesheet" href="/guide.css?v=1">
  <script type="application/ld+json">${json}</script>
</head>
<body>
  <a class="skip" href="${path}#main">跳到主要內容</a>
  <header>
    <a href="/" class="brand" aria-label="Taiwan View 台灣即時影像首頁"><img src="/assets/mark.svg" width="40" height="40" alt=""><strong>TAIWAN VIEW</strong></a>
    <nav aria-label="網站導覽"><a href="/">${icon('map')}即時地圖</a><a href="/places/"${path === directory[1] ? ' aria-current="page"' : ''}>${icon('grid-2x2')}景點索引</a></nav>
  </header>
  <main id="main">
    ${crumbs.length > 2 ? `<nav aria-label="所在位置" class="trail">${crumbs.map(([label, url]) => url === path ? `<span aria-current="page">${escape(label)}</span>` : `<a href="${url}">${escape(label)}</a>`).join(icon('chevron-right'))}</nav>` : ''}
    ${body}
  </main>
  <footer>
    <p>直播由各頻道提供，播出時段與畫面可能變動。封面為景點示意照片或頻道縮圖。</p>
    <a href="/#about">關於與資料來源 ${icon('arrow-right')}</a>
  </footer>
</body>
</html>
`
  mkdirSync(join(root, path), { recursive: true })
  writeFileSync(join(root, path, 'index.html'), markup.replace(/[ \t]+$/gm, ''))
  urls.push(path)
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

function placesIndex() {
  const total = Object.keys(cities).length
  const title = `台灣景點索引｜全台 ${total} 縣市即時影像｜Taiwan View`
  const description = `從台北的街景、太平山的雲霧到七美的漁船，按地區探索全台 ${total} 縣市共 ${cameras.length} 處風景直播。查看觀景提示、景點故事和地圖位置。`
  const body = `<div class="banner">
      <img src="/assets/social.jpg" alt="" fetchpriority="high">
      <div>
        <p class="eyebrow">TAIWAN VIEW &ensp;/&ensp; PLACES</p>
        <h1>台灣景點索引</h1>
        <p>${total} 縣市 <b>·</b> ${cameras.length} 處風景直播</p>
      </div>
    </div>
    <nav class="jumplinks" aria-label="依區域瀏覽">
      ${regions.map(([region, id]) => `<a href="/places/#${id}">${region}${icon('chevron-down')}</a>`).join('')}
    </nav>
    ${regions.map(([region, id, group], i) => `
    <section class="zone" id="${id}">
      <h2><span class="eyebrow">0${i+1}</span> ${region}</h2>
      <div class="spots counties">
        ${Object.keys(group).map(city => {
          const list = byCity[city]
          return gridLink({ href: cityPath(city), cover: photo(list[0]), name: city, detail: `${list.length} 處直播`, eager: !i })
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
  const names = list.map(c => c.name).join('、')
  const title = `${city}即時影像｜${list[0].name}${list.length > 1 ? `等 ${list.length} 處` : ''}直播｜Taiwan View`
  const description = `觀看${city}的${names}即時影像。${list[0].tip}`
  const order = Object.keys(cities)
  const i = order.indexOf(city)
  const prev = order.at(i-1), next = order[(i+1) % order.length]
  const body = `<div class="heading">
      <div><p class="eyebrow">${cities[city].replaceAll('-', ' ').toUpperCase()}</p><h1>${city}即時影像</h1></div>
      <a href="/" class="map">${icon('map')} 全台地圖</a>
    </div>
    <section class="collection">
      <h2>風景直播 <span class="eyebrow">${String(list.length).padStart(2, '0')}</span></h2>
      <div class="spots count-${list.length}">
        ${list.map((c, i) => gridLink({
          href: cameraPath(c), cover: photo(c), name: c.name, detail: `${c.district}  ·  ${c.category}`,
          caption: c.tip, eager: i < 3,
        })).join('\n')}
      </div>
    </section>
    <nav class="next" aria-label="瀏覽其他縣市">
      <a href="${cityPath(prev)}">${icon('arrow-left')} ${prev}</a>
      <a href="/places/">所有縣市</a>
      <a href="${cityPath(next)}">${next} ${icon('arrow-right')}</a>
    </nav>`
  page({
    title, description, crumbs: [home, directory, cityCrumb(city)], image: photo(list[0]), body,
    schema: [itemList(list.map(c => [c.name, cameraPath(c)]))],
  })
}

// Cameras are tourist locations, so distances are approximate straight lines.
function distance(a, b) {
  const rad = Math.PI / 180
  const lat = Math.sin((b.lat - a.lat) * rad / 2)
  const lng = Math.sin((b.lng - a.lng) * rad / 2)
  const h = lat ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * lng ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}

function nearby(c) {
  const closest = cameras
    .filter(other => c !== other)
    .map(other => ({ other, km: distance(c, other) }))
    .sort((a, b) => a.km - b.km).slice(0, 3)
  return `<section class="near">
    <h2>鄰近景點 <span>直線距離</span></h2>
    <div class="spots">
      ${closest.map(({ other, km }) => gridLink({
        href: cameraPath(other), cover: photo(other), name: other.name,
        detail: `${other.city} ${other.district}  ·  約 ${km.toFixed(km < 10 ? 1 : 0)} 公里`,
      })).join('\n')}
    </div>
  </section>`
}

function watch(c) {
  const name = `${c.name}即時影像`
  const path = cameraPath(c)
  const title = `${name}｜${c.city}${c.district}風景直播｜Taiwan View`
  const description = `觀看${c.city}${c.district}的${name}，直播由${c.channel.replace(/ 影像提供$/, '')}提供。${c.tip}`
  const embedUrl = `https://www.youtube-nocookie.com/embed/${c.id}?playsinline=1&rel=0`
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
    creator: { '@type': 'Organization', name: c.channel.replace(/ 影像提供$/, '') },
  }

  const license = c.channel === '台灣即時影像監視器'
    ? external('https://creativecommons.org/licenses/by/3.0/tw/', 'CC BY 3.0 TW') : ''
  const body = `<div class="heading">
      <h1>${escape(c.name)}<span>即時影像</span></h1>
      <a class="primary" href="/?place=${c.slug}">${icon('map')}地圖定位</a>
    </div>
    <div class="watch">
      <div>
        <iframe title="${escape(c.name)} YouTube 直播" src="${escape(embedUrl)}" width="960" height="540"
          referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>
        <div class="source">
          <div><span>${escape(c.channel)}</span> ${license}</div>
          ${external(c.source, 'YouTube')}
        </div>
      </div>
      <aside aria-label="景點位置和觀景提示">
        <p class="eyebrow">${icon('map-pin')} ${escape(c.city)} · ${escape(c.district)}　${escape(c.category)}</p>
        <p class="coords">${c.lat.toFixed(4)}° N &ensp; ${c.lng.toFixed(4)}° E</p>
        <div class="tip">
          <h2>${icon('binoculars')} 觀景提示</h2>
          <p>${escape(c.tip)}</p>
          ${c.maintenance ? '<p>近期頻道曾顯示維護公告，實際播出情況請以原頻道為準。</p>' : ''}
        </div>
        <nav aria-label="觀看與位置">
          <a href="/?film=${c.maintenance ? 'xiangshan' : c.slug}">${icon('monitor-play')} 電影模式</a>
          ${external(mapUrl, 'Google 地圖')}
        </nav>
      </aside>
    </div>
    <article>
      <figure>
        <img src="${escape(photo(c))}" alt="${escape(c.name)}${c.photo ? '景點示意照' : '頻道封面'}" width="640" height="360" loading="lazy">
        <figcaption>${c.photo ? '景點示意照' : 'YouTube 頻道封面'} · <a href="/#about">影像來源</a></figcaption>
      </figure>
      <div>
        <h2>${escape(c.landmark)}</h2>
        ${c.story.trim().split(/\n\s*\n/).map(p => `<p>${escape(p)}</p>`).join('\n        ')}
        ${external(c.reference, '景點資料來源')}
      </div>
    </article>
    ${nearby(c)}`
  page({
    title, description, crumbs: [home, directory, cityCrumb(c.city), [c.name, path]],
    image: photo(c), body, schema: [video, place], video: true,
  })
}

placesIndex()
for (const city of Object.keys(cities)) cityGuide(city)
for (const camera of cameras) watch(camera)

writeFileSync(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(path => `  <url><loc>${abs(path)}</loc></url>`).join('\n')}
</urlset>
`)
writeFileSync(join(root, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)
console.log(`Built ${cameras.length} camera pages, ${Object.keys(cities).length} county pages, directory and ${urls.length} sitemap entries.`)

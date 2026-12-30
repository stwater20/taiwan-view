// Run after node scripts/build.mjs. Stream updates must reach every locale
// together, with the same permanent place URL even when a source is offline.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { spotlight } from './spotlights.mjs'

const root = new URL('../', import.meta.url)
const read = path => readFileSync(new URL(path, root), 'utf8')
const cameras = JSON.parse(read('cameras.json'))
const titles = new Set()
let active = 0, paused = 0
for (const [locale, prefix] of [['zh', ''], ['en', 'en/'], ['ja', 'ja/']]) {
  const translate = (zh, en, ja) => ({ zh, en, ja })[locale]
  const catalog = JSON.parse(read(prefix + 'cameras.json'))
  assert.equal(catalog.length, cameras.length)
  for (const source of cameras) {
    const camera = catalog.find(c => c.slug === source.slug)
    const path = prefix + 'camera/' + source.slug + '/'
    const url = 'https://taiwan-view.sectools.tw/' + path
    const html = read(path + 'index.html')
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])['@graph']
    const find = type => graph.find(node => node['@type'] === type)
    const page = find('WebPage'), video = find('VideoObject'), place = find('Place')
    const note = spotlight(camera, translate)
    assert.equal(camera.id, source.id, path)
    assert.equal(camera.offline, source.offline, path)
    assert.equal(page['@id'], url, path)
    assert.equal(place.name, camera.name, path)
    assert.equal(page.mainEntity['@id'], (source.offline || !source.uploadDate ? place : video)['@id'], path)
    assert.ok(!titles.has(page.name), page.name)
    titles.add(page.name)
    assert.equal(html.match(/<h1>/g)?.length, 1, path)
    assert.match(html, /data-scene="(ridge|shore|city|town|lake)"/)
    assert.doesNotMatch(html, /undefined|NaN|Infinity/)
    assert.ok(html.includes('id="guideWeather" data-slug="' + source.slug + '"'), path)
    if (source.offline) {
      paused++
      assert.equal(video, undefined, path)
      assert.doesNotMatch(html, /<iframe|og:type" content="video/)
      assert.match(html, /class="quiet"/)
      assert.ok(!html.includes('watch?v=' + source.id), path)
    } else {
      active++
      assert.equal(html.match(/<iframe /g)?.length, 1, path)
      assert.ok(html.includes('/embed/' + source.id + '?'), path)
      if (source.uploadDate) {
        assert.equal(video.sameAs, source.source, path)
        assert.equal(video.uploadDate, source.uploadDate, path)
        assert.ok(html.includes(video.embedUrl.replaceAll('&', '&amp;')), path)
      } else assert.equal(video, undefined, path)
      if (note.title) assert.ok(page.name.startsWith(note.title), path)
    }
    for (const [key] of note.topics) {
      assert.ok(html.includes('href="/' + prefix + key + '/"'), path)
      assert.ok(existsSync(new URL(prefix + key + '/index.html', root)), path)
    }
    for (const [, slug] of html.matchAll(/<a href="\/(?:en\/|ja\/)?camera\/([\w-]+)\/"/g)) {
      const target = catalog.find(c => c.slug === slug)
      assert.ok(target && !target.offline && !target.maintenance, path + ' → ' + slug)
    }
  }
}
console.log('Camera guide checks passed for ' + active + ' watch pages and ' + paused + ' paused pages across three locales.')

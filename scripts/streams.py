"""Check public YouTube metadata. Never fetch media or accept a new provider."""
from __future__ import annotations

import argparse
import concurrent.futures
import datetime
import json
import os
import re
import subprocess
import time
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import unquote

ROOT = Path(__file__).resolve().parents[1]
CATALOG = ROOT / 'cameras.json'
RULES = json.loads((ROOT / 'scripts/stream-rules.json').read_text())
YT = 'https://www.youtube.com'
VIDEO_ID = re.compile('[a-zA-Z0-9_-]{11}')


def fetch(path):
    # Public metadata only. No cookies, API tokens or video downloads.
    res = subprocess.run(['curl', '-fsSL', '--compressed', '--max-time', '15',
                          '--max-filesize', '10000000', '--proto', '=https',
                          YT + path], capture_output=True)
    if res.returncode:
        return ''
    return res.stdout.decode(errors='replace')


def embedded(html, name):
    start = re.search(name + r'\s*=\s*', html)
    if start:
        try:
            value = json.JSONDecoder().raw_decode(html[start.end():])[0]
            if isinstance(value, dict):
                return value
        except ValueError:
            pass
    return {}


def date(value):
    try:
        parsed = datetime.datetime.fromisoformat(value.replace('Z', '+00:00'))
        if parsed.tzinfo and parsed <= datetime.datetime.now(datetime.timezone.utc):
            return value
    except (AttributeError, ValueError):
        pass
    return ''


def match(slug, title):
    # A reviewed location token within a pinned channel. Short titles (e.g.
    # 新竹 on the CWA channel) have to match exactly, not e.g. 新竹縣.
    key = RULES[slug][1]
    compact = re.sub(r'\s+', '', unicodedata.normalize('NFKC', title))
    return compact == key[1:] if key.startswith('=') else key in compact


@dataclass(frozen=True)
class Status:
    state: str
    uploaded: str = ''


def watch(slug, vid):
    html = fetch('/watch?v=' + vid + '&hl=en')
    player = embedded(html, 'ytInitialPlayerResponse')
    play = player.get('playabilityStatus', {})
    details = player.get('videoDetails', {})
    meta = player.get('microformat', {}).get('playerMicroformatRenderer', {})
    live = meta.get('liveBroadcastDetails', {})
    if play.get('status') == 'LOGIN_REQUIRED' and play.get('reason') in (
            'Private video', 'This video is private', '私人影片'):
        return Status('private')
    if play.get('status') == 'LOGIN_REQUIRED' and 'bot' not in play.get('reason', '').lower():
        return Status('temporary')
    if details.get('videoId') not in (vid, None) or details.get('channelId') not in (RULES[slug][0], None):
        return Status('conflict')
    if details.get('videoId') == vid and live.get('isLiveNow') is False and live.get('endTimestamp'):
        return Status('ended')
    if play.get('status') == 'OK' and details.get('videoId') == vid:
        if play.get('playableInEmbed') is False:
            return Status('no-embed')
        if live.get('isLiveNow') is True and play.get('playableInEmbed') is True:
            if details.get('channelId') == RULES[slug][0] and match(slug, details.get('title', '')):
                return Status('live', date(meta.get('uploadDate')))
            return Status('conflict')
    # Some networks receive an anonymous sign-in prompt instead of player
    # details. Use public date markup only when it belongs to the same video.
    if f'itemprop="embedUrl" href="{YT}/embed/{vid}"' in html:
        props = dict(re.findall(r'<meta itemprop="(uploadDate|endDate)" content="([^"]+)"', html))
        if date(props.get('endDate')):
            return Status('ended')
        if not live and play.get('status') in ('LOGIN_REQUIRED', None):
            return Status('unknown', date(props.get('uploadDate')))
    if play.get('status') in ('UNPLAYABLE', 'LIVE_STREAM_OFFLINE', 'ERROR') or live.get('isLiveNow') is False:
        return Status('temporary')
    return Status('unknown')


def nested(obj, key):
    if isinstance(obj, dict):
        if key in obj:
            yield obj[key]
        for val in obj.values():
            yield from nested(val, key)
    elif isinstance(obj, list):
        for val in obj:
            yield from nested(val, key)


def channel_live(channel):
    """Use the Live tab only, never the channel homepage or recommended videos."""
    data = embedded(fetch(f'/channel/{channel}/streams?hl=zh-TW'), 'ytInitialData')
    meta = data.get('metadata', {}).get('channelMetadataRenderer', {})
    if meta.get('externalId') != channel:
        return None
    authors = {YT + '/channel/' + channel}
    for url in meta.get('ownerUrls', []):
        authors.add(unquote(url.replace('http://', 'https://')))
    tabs = data.get('contents', {}).get('twoColumnBrowseResultsRenderer', {}).get('tabs', [])
    for tab in tabs:
        view = tab.get('tabRenderer', {})
        if not view.get('selected') or view.get('title') not in ('Live', '直播'):
            continue
        items = {}
        for card in nested(view.get('content'), 'lockupViewModel'):
            if 'THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE' in nested(card.get('contentImage'), 'badgeStyle'):
                text = card.get('metadata', {}).get('lockupMetadataViewModel', {}).get('title', {})
                items[card.get('contentId', '')] = text.get('content', '')
        for card in nested(view.get('content'), 'videoRenderer'):
            if 'LIVE' in nested(card.get('thumbnailOverlays'), 'style'):
                title = card.get('title', {})
                items[card.get('videoId', '')] = title.get('simpleText') or ''.join(
                    run.get('text', '') for run in title.get('runs', []))
        return authors, {k: v for k, v in items.items() if VIDEO_ID.fullmatch(k) and v}
    return None


def embed(slug, vid, authors):
    """An oEmbed iframe alone can describe a dead archive. Verify ownership too."""
    try:
        data = json.loads(fetch('/oembed?url=' + YT + '/watch?v=' + vid + '&format=json'))
    except ValueError:
        return 'unknown'
    if data.get('type') != 'video' or f'src="{YT}/embed/{vid}?' not in data.get('html', ''):
        return 'unknown'
    if not data.get('author_url') and not data.get('title'):
        return 'unattributed'
    if unquote(data.get('author_url', '')) in authors and match(slug, data.get('title', '')):
        return 'verified'
    return 'conflict'


@dataclass(frozen=True)
class Decision:
    state: str
    vid: str = ''
    uploaded: str = ''


def decide(c, current, listing):
    slug, old = c['slug'], c['id']
    if current.state == 'live':
        if c.get('offline'):
            return Decision('restore', old, current.uploaded)
        if not c.get('uploadDate') and current.uploaded:
            return Decision('date', old, current.uploaded)
        return Decision('live')
    if current.state in ('conflict', 'temporary'):
        return Decision(current.state)
    if listing is None:
        return Decision('unknown')
    authors, items = listing
    if old in items and current.state != 'no-embed':
        if current.state == 'unknown' and match(slug, items[old]) and embed(slug, old, authors) == 'verified':
            if not c.get('offline') and not c.get('uploadDate') and current.uploaded:
                return Decision('date', old, current.uploaded)
            return Decision('restore', old, current.uploaded) if c.get('offline') else Decision('listed')
        return Decision('unknown')
    candidates = [vid for vid, title in items.items() if vid != old and match(slug, title)]
    # A missing entry is not evidence of downtime (unlisted feeds, pagination).
    # An anonymous watch response can only lead to a replacement when *both*
    # the old oEmbed has lost its title/author and the channel lists a successor.
    if current.state == 'unknown' and not c.get('offline'):
        if len(candidates) != 1 or embed(slug, old, authors) != 'unattributed':
            return Decision('unknown')
    if len(candidates) == 1:
        vid = candidates[0]
        new = watch(slug, vid)
        if new.state in ('live', 'unknown') and embed(slug, vid, authors) == 'verified':
            return Decision('replace', vid, new.uploaded)
    if current.state == 'unknown' and not c.get('offline'):
        return Decision('unknown')
    return Decision('paused' if c.get('offline') else 'pause')


def inspect(cameras, recheck=False):
    with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
        places = {RULES[c['slug']][0] for c in cameras}
        channels = dict(zip(places, pool.map(channel_live, places)))

        # Rotate individual player checks over the eight daily runs. This also
        # catches channels that keep broadcasting but turn off embedding.
        bucket = datetime.datetime.now(datetime.timezone.utc).hour // 3
        spot_check = set(list(RULES)[bucket::8])

        def check(c):
            slug, vid = c['slug'], c['id']
            listing = channels[RULES[slug][0]]
            # One public listing usually confirms several live feeds at once.
            # Fetch individual watch pages for omissions, replacements and
            # restorations, not for every listed row.
            if not recheck and slug not in spot_check and listing and vid in listing[1]:
                if not c.get('offline') and c.get('uploadDate'):
                    return Decision('listed')
            return decide(c, watch(slug, vid), listing)

        return {c['slug']: d for c, d in zip(cameras, pool.map(check, cameras))}


def confirm(cameras, results, delay=45):
    pending = [c for c in cameras if results[c['slug']].state in ('replace', 'restore', 'pause', 'date')]
    if pending:
        time.sleep(delay)
        for slug, check in inspect(pending, recheck=True).items():
            if results[slug] != check:
                results[slug] = Decision('unstable')


def apply(cameras, results):
    changes = []
    for c in cameras:
        slug = c['slug']
        d = results[slug]
        if d.state == 'pause':
            c['offline'] = True
            changes.append(f'{slug} · paused')
        elif d.state == 'date':
            c['uploadDate'] = d.uploaded
            changes.append(f'{slug} · upload date recovered')
        elif d.state in ('replace', 'restore'):
            if not VIDEO_ID.fullmatch(d.vid):
                raise ValueError('Invalid new ID')
            c.pop('offline', None)
            changes.append(f"{slug} · {d.state} · {c['id']} → {d.vid}")
            if d.vid == c['id'] and d.uploaded:
                c['uploadDate'] = d.uploaded
            if d.vid != c['id']:
                c['previousId'] = c['id']
                c['id'] = d.vid
                c['source'] = f'{YT}/watch?v={d.vid}'
                if d.uploaded:
                    c['uploadDate'] = d.uploaded
                else:
                    c.pop('uploadDate', None)
    if len({c['id'] for c in cameras}) != len(cameras):
        raise ValueError('Duplicate video ID, refusing changes')
    return changes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true', help='Write twice-confirmed changes to cameras.json')
    args = parser.parse_args()
    cameras = json.loads(CATALOG.read_text())
    if set(RULES) != {c['slug'] for c in cameras} or any(not VIDEO_ID.fullmatch(c['id']) for c in cameras):
        raise ValueError('Check camera IDs and stream rules first')
    results = inspect(cameras)
    confirm(cameras, results)
    changes = apply(cameras, results)
    counts = {}
    for state in sorted({d.state for d in results.values()}):
        names = [s for s, d in results.items() if d.state == state]
        counts[state] = len(names)
        print(f'{state} ({len(names)}) · {", ".join(names)}')
    report = ['### Island streams', ' · '.join(f'{k} {n}' for k, n in counts.items())]
    report.extend('- ' + line for line in changes)
    if os.environ.get('GITHUB_STEP_SUMMARY'):
        with open(os.environ['GITHUB_STEP_SUMMARY'], 'a') as f:
            print('\n'.join(report), file=f)
    if counts.get('live', 0) + counts.get('listed', 0) < len(cameras) * 0.7:
        raise RuntimeError('Insufficient live evidence, refusing a mass update')
    if changes and args.apply:
        CATALOG.write_text(json.dumps(cameras, indent=2, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main()

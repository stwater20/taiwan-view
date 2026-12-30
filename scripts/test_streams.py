"""Deterministic metadata fixtures. Does not contact YouTube."""
import json
import unittest
from unittest.mock import patch

try:
    from . import streams as s
except ImportError:
    import streams as s


SLUG = 'keelung-plaza'
CHANNEL = s.RULES[SLUG][0]
OLD, NEW = 'TUYZ7-9-rWw', 'KWRYACSqp-k'
TITLE, AUTHOR = '基隆海洋廣場 - 4K即時影像', s.YT + '/@HOMEPLUSNEWS'
DATE = '2024-01-01T17:50:20+08:00'


def watch_data(vid=OLD, status='OK', reason='', live=True, embed=True, channel=CHANNEL):
    details = {'videoId': vid, 'channelId': channel, 'title': TITLE}
    play = {'status': status, 'playableInEmbed': embed, 'reason': reason}
    broadcast = {'isLiveNow': live}
    if not live:
        broadcast['endTimestamp'] = DATE
    micro = {'uploadDate': DATE, 'liveBroadcastDetails': broadcast}
    return 'ytInitialPlayerResponse = ' + json.dumps({
        'videoDetails': details, 'playabilityStatus': play, 'microformat': {'playerMicroformatRenderer': micro},
    }) + ';</script>'


def channel_data(channel=CHANNEL, title='直播'):
    def card(vid, badge):
        return {'lockupViewModel': {'contentId': vid, 'contentImage': {'badgeStyle': badge},
                                    'metadata': {'lockupMetadataViewModel': {'title': {'content': TITLE}}}}}
    tab = {'tabRenderer': {'selected': True, 'title': title, 'content': [
        card(OLD, 'THUMBNAIL_OVERLAY_BADGE_STYLE_DEFAULT'),
        card(NEW, 'THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE'),
        card('bad-id', 'THUMBNAIL_OVERLAY_BADGE_STYLE_LIVE')]}}
    return 'var ytInitialData = ' + json.dumps({
        'metadata': {'channelMetadataRenderer': {'externalId': channel, 'ownerUrls': [AUTHOR]}},
        'contents': {'twoColumnBrowseResultsRenderer': {'tabs': [tab]}},
    }) + ';'


def oembed(vid=NEW, author=AUTHOR, title=TITLE):
    return json.dumps({'type': 'video', 'author_url': author, 'title': title,
                       'html': f'<iframe src="{s.YT}/embed/{vid}?feature=oembed"></iframe>'})


class Recovery(unittest.TestCase):
    def setUp(self):
        self.cam = dict(slug=SLUG, id=OLD, source=s.YT + '/watch?v=' + OLD, uploadDate=DATE, story='keep')
        self.listing = ({AUTHOR}, {NEW: TITLE})

    def test_catalog_and_locales(self):
        cameras = json.loads(s.CATALOG.read_text())
        self.assertEqual(set(s.RULES), {c['slug'] for c in cameras})
        self.assertEqual(len(cameras), len({c['id'] for c in cameras}))
        for slug, (channel, key) in s.RULES.items():
            self.assertRegex(channel, r'^UC[0-9A-Za-z_-]{22}$', slug)
            self.assertTrue(key.lstrip('='))
        for locale in ['en', 'ja']:
            translated = json.loads((s.ROOT / locale / 'cameras.json').read_text())
            for field in ('slug', 'id', 'previousId', 'source', 'offline', 'uploadDate', 'channelUrl'):
                self.assertEqual([c.get(field) for c in cameras], [c.get(field) for c in translated], field)

    def test_strict_location(self):
        self.assertTrue(s.match('nanliao-coast', '新竹'))
        self.assertFalse(s.match('nanliao-coast', '新竹縣'))
        self.assertFalse(s.match('taoyuan-airport', '桃園國際機場｜凱悅酒店'))
        self.assertFalse(s.match('kenting-main-street', '墾丁大街即時影像2(南下)4K'))

    def test_watch_classification(self):
        for text, state in [
                ('', 'unknown'), ('ytInitialPlayerResponse = invalid', 'unknown'),
                (watch_data(), 'live'), (watch_data(live=False), 'ended'),
                (watch_data(embed=False), 'no-embed'), (watch_data(channel='different'), 'conflict'),
                (watch_data(status='LOGIN_REQUIRED', reason='Private video'), 'private'),
                (watch_data(status='LOGIN_REQUIRED', reason='Sign in to confirm you are not a bot'), 'unknown'),
                (watch_data(status='LOGIN_REQUIRED', reason='Sign in to confirm your age'), 'temporary'),
                (watch_data(status='LIVE_STREAM_OFFLINE'), 'temporary')]:
            with patch.object(s, 'fetch', return_value=text):
                self.assertEqual(s.watch(SLUG, OLD).state, state)

    def test_only_this_channels_live_tab(self):
        with patch.object(s, 'fetch', return_value=channel_data()):
            authors, cards = s.channel_live(CHANNEL)
            self.assertIn(AUTHOR, authors)
            self.assertEqual(cards, {NEW: TITLE})
        for bad in [channel_data(title='Home'), channel_data(channel='another-channel'), '']:
            with patch.object(s, 'fetch', return_value=bad):
                self.assertIsNone(s.channel_live(CHANNEL))

    def test_oembed_is_not_liveness(self):
        for text, state in [(oembed(), 'verified'), (oembed(author='', title=''), 'unattributed'),
                            (oembed(author='different'), 'conflict'), (oembed(title='別處'), 'conflict'),
                            (oembed(vid=OLD), 'unknown'), ('', 'unknown')]:
            with patch.object(s, 'fetch', return_value=text):
                self.assertEqual(s.embed(SLUG, NEW, {AUTHOR}), state)

    def test_replacement_and_favorites(self):
        def metadata(path):
            if '/streams?' in path:
                return channel_data()
            if '/oembed?' in path:
                return oembed()
            return watch_data(vid=NEW) if NEW in path else watch_data(live=False)
        with patch.object(s, 'fetch', side_effect=metadata):
            result = s.inspect([self.cam])
            s.confirm([self.cam], result, delay=0)
            self.assertEqual(result[SLUG], s.Decision('replace', NEW, DATE))
            s.apply([self.cam], result)
            self.assertEqual(self.cam['previousId'], OLD)
            self.assertEqual(self.cam['id'], NEW)
            self.assertEqual(self.cam['source'], s.YT + '/watch?v=' + NEW)
            self.assertEqual(self.cam['story'], 'keep')
            self.assertFalse(s.apply([self.cam], s.inspect([self.cam])))

    def test_missing_or_conflicting_evidence_does_not_replace(self):
        self.assertEqual(s.decide(self.cam, s.Status('ended'), None).state, 'unknown')
        self.assertEqual(s.decide(self.cam, s.Status('temporary'), self.listing).state, 'temporary')
        self.assertEqual(s.decide(self.cam, s.Status('live'), self.listing).state, 'live')
        self.assertEqual(s.decide(self.cam, s.Status('unknown'), ({AUTHOR}, {})).state, 'unknown')
        with patch.object(s, 'watch', return_value=s.Status('ended')):
            self.assertEqual(s.decide(self.cam, s.Status('ended'), self.listing).state, 'pause')
        with patch.object(s, 'watch', return_value=s.Status('live')), patch.object(s, 'embed', return_value='conflict'):
            self.assertEqual(s.decide(self.cam, s.Status('ended'), self.listing).state, 'pause')
            self.assertEqual(s.decide(self.cam, s.Status('unknown'), self.listing).state, 'unknown')

    def test_anonymous_fallback_without_inventing_upload_date(self):
        with patch.object(s, 'watch', return_value=s.Status('unknown')), \
                patch.object(s, 'embed', side_effect=['unattributed', 'verified']):
            d = s.decide(self.cam, s.Status('unknown'), self.listing)
            self.assertEqual(d, s.Decision('replace', NEW))
            s.apply([self.cam], {SLUG: d})
            self.assertNotIn('uploadDate', self.cam)
            restored = s.decide(self.cam, s.Status('live', DATE), self.listing)
            s.apply([self.cam], {SLUG: restored})
            self.assertEqual(self.cam['uploadDate'], DATE)

    def test_ambiguous_then_recovered(self):
        ambiguous = ({AUTHOR}, {NEW: TITLE, 'X' * 11: TITLE})
        d = s.decide(self.cam, s.Status('ended'), ambiguous)
        self.assertEqual(d.state, 'pause')
        s.apply([self.cam], {SLUG: d})
        self.assertEqual(self.cam['id'], OLD)
        self.assertTrue(self.cam['offline'])
        d = s.decide(self.cam, s.Status('live', DATE), self.listing)
        self.assertEqual(d.state, 'restore')
        s.apply([self.cam], {SLUG: d})
        self.assertNotIn('offline', self.cam)

    def test_must_agree_twice(self):
        proposed = {SLUG: s.Decision('replace', NEW, DATE)}
        with patch.object(s, 'inspect', return_value={SLUG: s.Decision('unknown')}):
            s.confirm([self.cam], proposed, delay=0)
        self.assertEqual(proposed[SLUG].state, 'unstable')
        self.assertFalse(s.apply([self.cam], proposed))
        self.assertEqual(self.cam['id'], OLD)


if __name__ == '__main__':
    unittest.main()

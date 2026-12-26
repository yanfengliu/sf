# Photographs of a place from Wikimedia Commons, for study only: never a texture, never into git (data/ is ignored). Credits are kept beside them.
#   python -I tools/commons.py search "San Francisco City Hall" ["more words" ...]     titles, sizes, licences, dates
#   python -I tools/commons.py fetch <folder under data/raw/photos> <width> "File:..." ...
import json, os, re, sys, time, urllib.request, urllib.parse
UA = {'User-Agent': 'city-model-study/1.0'}; API = 'https://commons.wikimedia.org/w/api.php?'
plain = lambda s: re.sub('<[^>]+>', '', s or '').strip()
def ask(**q):
    for k in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(API + urllib.parse.urlencode(dict(action='query', format='json', prop='imageinfo', iiprop='url|size|extmetadata', **q)), headers=UA), timeout=30))
        except Exception as e: print(' again:', e); time.sleep(3 + 4 * k)
    sys.exit(1)
sys.stdout.reconfigure(encoding='utf8')
def main():
    a = sys.argv[1:]
    if len(a) > 1 and a[0] == 'search':
        seen = set()
        for q in a[1:]:
            for p in ask(generator='search', gsrsearch=q, gsrnamespace=6, gsrlimit=50).get('query', {}).get('pages', {}).values():
                i = p.get('imageinfo', [{}])[0]; m = i.get('extmetadata', {})
                if p['title'] in seen or not re.search(r'\.(jpe?g|png|tiff?)$', p['title'], re.I): continue
                seen.add(p['title']); print(p['title'], '|', i.get('width'), 'x', i.get('height'), '|', m.get('LicenseShortName', {}).get('value'), '|', plain(m.get('DateTimeOriginal', {}).get('value'))[:20])
    elif len(a) > 3 and a[0] == 'fetch':
        out = 'data/raw/photos/' + a[1]; os.makedirs(out, exist_ok=True); cf = out + '/credits.json'; C = json.load(open(cf, encoding='utf8')) if os.path.exists(cf) else {}
        for t in a[3:]:
            p = list(ask(titles=t, iiurlwidth=int(a[2]))['query']['pages'].values())[0]
            if 'imageinfo' not in p: print('missing:', t); continue
            i = p['imageinfo'][0]; m = i['extmetadata']; n = re.sub(r'[^A-Za-z0-9]+', '_', t[5:].rsplit('.', 1)[0]).strip('_'); n = (n if len(n) <= 60 else n[:34] + '_' + n[-25:]) + '.jpg'; v = lambda k: plain(m.get(k, {}).get('value'))
            for k in range(5):
                if os.path.exists(out + '/' + n): break
                try: d = urllib.request.urlopen(urllib.request.Request(i.get('thumburl') or i['url'], headers=UA), timeout=60).read(); open(out + '/' + n, 'wb').write(d)
                except Exception as e: print(' again:', e); time.sleep(3 + 5 * k)
            time.sleep(1); C[n] = dict(title=t, url=i['descriptionurl'], licence=v('LicenseShortName'), by=v('Artist')[:120], date=v('DateTimeOriginal')[:30], lat=v('GPSLatitude'), lon=v('GPSLongitude')); print(out + '/' + n, '|', C[n]['licence'], '|', C[n]['date'], '|', C[n]['lat'], C[n]['lon'])
            json.dump(C, open(cf, 'w', encoding='utf8'), indent=1, ensure_ascii=False)
    else: print(open(sys.argv[0], encoding='utf8').read().split('import json')[0])
main()

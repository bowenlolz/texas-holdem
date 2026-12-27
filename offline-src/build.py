# 由 poker/ 產生可加到主畫面、斷網可玩的版本到 poker-offline/。遊戲改版後重跑一次即可。
import hashlib, json, pathlib, re, shutil, subprocess
root = pathlib.Path(__file__).resolve().parent.parent
src, out, here = root/'poker', root/'poker-offline', root/'offline-src'
s = (src/'index.html').read_text()
def r(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
s, n = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>\n', '', s); assert n == 1   # 改用裝置內建字型
s, n = re.subn(r'<meta name="claude:search"[^>]*>\n', '', s); assert n == 1
r('content="width=device-width,initial-scale=1">', '''content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="四合一牌桌"><meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="theme-color" content="#1a1b1d"><meta name="robots" content="noindex">
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon-512.png">''')
r('"Roboto Condensed","Arial Narrow",Arial', '"HelveticaNeue-CondensedBold","Helvetica Neue","Roboto Condensed","Arial Narrow",Arial')
r('</style>', (here/'offline.css').read_text() + '</style>')
r('</script></body></html>', '''</script>
<script>
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
navigator.storage?.persist?.().catch(() => {});
</script></body></html>''')
out.mkdir(exist_ok=True)
(out/'index.html').write_text(s)
for f in ('engine.js', 'pro.js', 'bigtwo.js', 'mahjong.js', 'games.js'): shutil.copy(src/f, out/f)
for px in (180, 512):
    subprocess.run(['sips', '-s', 'format', 'png', '-z', str(px), str(px), str(here/'icon.svg'), '--out', str(out/f'icon-{px}.png')], check=True, stdout=subprocess.DEVNULL)
(out/'manifest.webmanifest').write_text(json.dumps({'name': '四合一牌桌', 'short_name': '四合一牌桌', 'lang': 'zh-Hant', 'start_url': './', 'scope': './', 'display': 'standalone', 'background_color': '#131416', 'theme_color': '#1a1b1d',
    'icons': [{'src': f'icon-{p}.png', 'sizes': f'{p}x{p}', 'type': 'image/png'} for p in (180, 512)]}, ensure_ascii=False, indent=1))
files = ['index.html', 'engine.js', 'pro.js', 'bigtwo.js', 'mahjong.js', 'games.js', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png']
ver = hashlib.sha256(b''.join((out/f).read_bytes() for f in files)).hexdigest()[:10]
(out/'sw.js').write_text((here/'sw.js').read_text().replace('__VER__', ver).replace('__FILES__', json.dumps(['./'] + files)))
print('version', ver, sum(f.stat().st_size for f in out.iterdir())//1024, 'KB')

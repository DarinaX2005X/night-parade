"""Plays the game's sound offline in Chrome and measures it.

python tests/sound.py                  every check
python tests/sound.py roar set         only these nights
python tests/sound.py --songs          only the serenades
python tests/sound.py --out FOLDER     also write WAV files there

Needs Python with numpy, scipy and Playwright, and a local Chrome. Nothing here
listens: it measures level, peaks, onset times and pitch."""
import argparse, asyncio, base64, functools, http.server, threading, time
from pathlib import Path
import numpy as np
import scipy.signal as sig
import scipy.io.wavfile as wavfile
from scipy.ndimage import uniform_filter1d
from playwright.async_api import async_playwright

root = Path(__file__).resolve().parents[1]
BEAT = 60 / 112

class Files(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.mjs': 'text/javascript'}
    def log_message(self, *a): pass
    def do_GET(self):
        if self.path == '/blank':
            self.send_response(200); self.send_header('Content-Type', 'text/html'); self.end_headers(); self.wfile.write(b'<!doctype html><title>sound</title>')
        else: super().do_GET()

def loudness(x, rate):
    """Integrated loudness in LUFS, ITU-R BS.1770 gating."""
    w, q, v = 2 * np.pi * 1681.97, .7072, 10 ** (4 / 20)
    b, a = sig.bilinear([v, v ** .4996 * w / q, w * w], [1, w / q, w * w], rate); y = sig.lfilter(b, a, x, axis=0)
    y = sig.sosfilt(sig.butter(2, 38, 'high', fs=rate, output='sos'), y, axis=0)
    n, hop = int(.4 * rate), int(.1 * rate)
    if len(y) < n: return -99.
    p = np.array([np.sum(np.mean(y[i:i + n] ** 2, axis=0)) for i in range(0, len(y) - n, hop)])
    l = -.691 + 10 * np.log10(p + 1e-12)
    keep = p[l > -70]
    if not len(keep): return -99.
    gate = -.691 + 10 * np.log10(keep.mean()) - 10
    return float(-.691 + 10 * np.log10(p[(l > -70) & (l > gate)].mean()))
def true_peak(x): return float(np.max(np.abs(sig.resample_poly(x, 4, 1, axis=0))))
def small_speakers(x, rate): return sig.sosfilt(sig.butter(3, 190, 'high', fs=rate, output='sos'), x, axis=0)

def jumps(x, rate):
    """Steps no instrument makes: one sample far from its neighbours while the signal around it is smooth."""
    m = x.mean(axis=1); d = np.abs(np.diff(m, 2)); local = uniform_filter1d(d, 201) + 4e-4
    return np.flatnonzero((d > .12) & (d > 30 * local)) / rate

def onset(x, rate, t, before=.02, after=.05):
    """When the sound near t first passes a fifth of its own peak, in seconds from t."""
    a, b = max(0, int((t - before) * rate)), int((t + after) * rate)
    s = np.abs(x[a:b]).max(axis=1); floor = s[:int((t - .001) * rate) - a].max(initial=0)
    return (a + np.argmax(s > max(s.max() * .2, floor * 1.5))) / rate - t

async def main():
    p = argparse.ArgumentParser(); p.add_argument('nights', nargs='*'); p.add_argument('--songs', action='store_true'); p.add_argument('--out'); p.add_argument('--jobs', type=int, default=4); p.add_argument('--rate', type=int, default=48000)
    args = p.parse_args()
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Files, directory=str(root)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    out = Path(args.out) if args.out else None
    if out: out.mkdir(parents=True, exist_ok=True)
    got = {}
    async with async_playwright() as pw:
        chrome = await pw.chromium.launch(channel='chrome', args=['--disable-background-networking'])
        page = await chrome.new_page()
        page.on('console', lambda m: print('page:', m.text)); page.on('pageerror', lambda e: print('page error:', e))
        await page.goto(f'http://127.0.0.1:{server.server_port}/blank')
        t0 = time.time()
        names, count = await page.evaluate("async () => { globalThis.lab = await import('/tests/sound-stage.mjs'); return [Object.keys(lab.nights), lab.songs.length] }")
        todo = args.nights or ([] if args.songs else names)
        if args.songs or not args.nights: todo = todo + list(range(count))
        gate = asyncio.Semaphore(args.jobs)
        async def one(n):
            async with gate:
                r = await page.evaluate('([n, r]) => lab.render(n, r)', [n, args.rate])
            x = np.frombuffer(base64.b64decode(r.pop('pcm')), '<i2').reshape(-1, 2) / 32768
            if out: wavfile.write(out / f"{r['name']}.wav", args.rate, (x * 32767).astype('<i2'))
            got[r['name']] = (r, x)
            print(f"{time.time() - t0:5.0f} s  {r['name']}  {r['took']:.0f} ms for {r['seconds']:.0f} s", flush=True)
        await asyncio.gather(*map(one, todo))
        await chrome.close()
    server.shutdown()
    print(f'{len(got)} takes in {time.time() - t0:.0f} s')
    failures = check(got, args.rate)
    for f in failures: print('FAIL', f)
    print('ok' if not failures else f'{len(failures)} problems')
    return 1 if failures else 0

def check(got, rate):
    bad = []
    def want(ok, text):
        if not ok: bad.append(text)
    lufs, low = {}, {}
    print(f"{'take':18}{'LUFS':>7}{'small':>7}{'peak':>7}{'voices':>7}{'cpu%':>6}")
    for name, (r, x) in got.items():
        lufs[name], low[name] = loudness(x, rate), loudness(small_speakers(x, rate), rate)
        peak, clicks = true_peak(x), jumps(x, rate)
        print(f"{name:18}{lufs[name]:7.1f}{low[name]:7.1f}{20 * np.log10(peak + 1e-9):7.1f}{r['voices']:7}{r['took'] / r['seconds'] / 10:6.1f}  {r['took']:.0f} ms, script {r['script']:.0f}, {r['steps']} steps, bank {r['bank']:.0f}")
        want(np.isfinite(x).all() and peak < .985, f'{name}: peak {peak:.3f}')
        want(len(clicks) == 0, f'{name}: {len(clicks)} clicks near {np.round(clicks[:4], 3)}')
    have = lambda *n: all(k in got for k in n)
    if have('tapped', 'strut', 'swing', 'roar'):
        steps = [lufs[k] for k in ('tapped', 'strut', 'swing', 'roar')]
        want(all(b - a > .8 for a, b in zip(steps, steps[1:])), f'grooves do not climb: {np.round(steps, 1)}')
        want(-18 < steps[-1] < -12, f'roar sits at {steps[-1]:.1f} LUFS')
        want(all(low[k] > lufs[k] - 8 for k in ('strut', 'swing', 'roar')), 'too much of the song is below a laptop speaker')
    if have('strokes'):
        x = got['strokes'][1]; pressed = got['strokes'][0]['hits']; errors = np.array([onset(x, rate, t) for t in pressed])
        print('strokes land (ms after the press):', np.round(errors * 1000, 1))
        want(abs(errors).max() < .012, 'a stroke is late')
        takes = [x[int(t * rate):int(t * rate) + 9000].mean(axis=1) for t in pressed[:8]]
        same = max(np.corrcoef(a, b)[0, 1] for i, a in enumerate(takes) for b in takes[:i])
        print(f'most alike two perfect strokes: {same:.3f}'); want(same < .995, 'two strokes are identical')
    if have('climb'):
        log = got['climb'][0]['log']; asked = [(9.3, 1), (21.6, 2), (33.2, 3), (45.5, 2), (53.1, 0)]
        waits = [next(e['beat'] for e in log if e['tier'] == t and e['beat'] >= b) - b for b, t in asked]
        print('groove changes are written', np.round(waits, 2), 'beats after the player earns them'); want(max(waits) < 2.6, 'a groove change is slow')
    if have('allthree', 'nobass', 'nobrass', 'nokeys'):
        for k in ('nobass', 'nobrass', 'nokeys'): want(np.sqrt(np.mean((got['allthree'][1] - got[k][1]) ** 2)) > .02, f'{k} leaves no hole')
    if have('clerks'):
        x = got['clerks'][1]; level = lambda a, b: 20 * np.log10(np.sqrt(np.mean(x[int(a * BEAT * rate):int(b * BEAT * rate)] ** 2)) + 1e-9)
        print(f"walking {level(2, 10):.1f} dB, in the beam {level(13, 17):.1f}, after the miss {level(20, 26):.1f}, caught {level(40, 43):.1f}, back {level(54, 61):.1f}")
        want(level(40, 43) < level(20, 26) - 5, 'being caught does not drain the song')
    if have('restart'):
        x = got['restart'][1]; want(np.abs(x[int(14.9 * BEAT * rate):]).max() < 1e-3, 'stop leaves something ringing')
    songs = {k: v for k, v in got.items() if k.startswith('song-')}
    if songs:
        l = [lufs[k] for k in songs]
        print(f'{len(songs)} serenades, {min(l):.1f} to {max(l):.1f} LUFS')
        want(max(l) - min(l) < 8, 'serenades differ too much in level')
        for k, (r, x) in songs.items():
            spb = 60 / r['bpm']; start = r['base'] * BEAT
            e = np.array([np.sqrt(np.mean(x[int((start + b * spb) * rate):int((start + (b + 2) * spb) * rate)] ** 2)) for b in range(0, int(r['beats']) - 6, 2)])
            want(e.min() > .006, f'{k}: a hole at beat {2 * int(e.argmin())}')
            parts = [np.sqrt(np.mean(e[a:b] ** 2)) for a, b in ((2, 10), (10, 18), (18, 26))]
            want(parts[2] > parts[0] * 1.1, f'{k}: the last verse is no bigger than the first')
    return bad

raise SystemExit(asyncio.run(main()))

"""Brani arcade ad alta energia (ispirazione: colonne sonore dei picchiaduro VS anni '90/2000):
tempo veloce, batteria funk/breakbeat con fill, basso slap a ottave, fiati a stacchi, chitarra distorta,
arpeggi di synth e cambio di tonalità finale. Tutto originale, sintetizzato.
Uso: python3 tools/crea_musica_vs.py"""
import numpy as np, subprocess, os, wave
from scipy.signal import lfilter
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def hz(n): return 440.0 * 2 ** ((n - 69) / 12)
def lp(x, c): a = np.exp(-2 * np.pi * c / SR); return lfilter([1 - a], [1, -a], x)
def hp(x, c): return x - lp(x, c)
def adsr(n, a=.005, d=.1, s=.6, r=.05):
    e = np.full(n, s, float); ai, di, ri = int(a * SR), int(d * SR), int(r * SR)
    if ai: e[:ai] = np.linspace(0, 1, ai)
    seg = e[ai:ai + di]; e[ai:ai + di] = np.linspace(1, s, len(seg))
    if ri and n > ri: e[-ri:] *= np.linspace(1, 0, ri)
    return e
def saw(f, n, det=(0,)):
    t = np.arange(n) / SR; return sum(2 * ((t * f * (1 + d)) % 1) - 1 for d in det) / len(det)
def sq(f, n, duty=.5): t = np.arange(n) / SR; return np.where((t * f) % 1 < duty, 1., -1.)
def tri(f, n): t = np.arange(n) / SR; return 2 * np.abs(2 * ((t * f) % 1) - 1) - 1
def dyn_lp(x, c0, c1):  # filtro che si chiude nel tempo (suono "plucked")
    out = np.zeros_like(x); B = 256
    for i in range(0, len(x), B):
        k = i / max(1, len(x)); c = c0 + (c1 - c0) * k
        out[i:i + B] = lp(x[i:i + B], c)
    return out

class Song:
    def __init__(s, bpm, bars, seed):
        s.bpm = bpm; s.beat = 60 / bpm; s.bar = s.beat * 4; s.N = int(bars * s.bar * SR) + SR
        s.mix = np.zeros((s.N, 2)); s.rng = np.random.default_rng(seed)
    def put(s, x, t, pan=0., g=1.):
        i = int(t * SR); j = min(s.N, i + len(x)); x = x[:j - i] * g
        s.mix[i:j, 0] += x * (1 - max(0, pan)); s.mix[i:j, 1] += x * (1 + min(0, pan))
    # --- batteria
    def kick(s, t, g=1.):
        n = int(.3 * SR); tt = np.arange(n) / SR; f = 50 + 140 * np.exp(-tt * 35)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt * 9); x += hp(s.rng.standard_normal(n), 3000) * np.exp(-tt * 200) * .1
        s.put(np.tanh(x * 1.5), t, g=g * .95)
    def snare(s, t, g=1.):
        n = int(.22 * SR); tt = np.arange(n) / SR
        x = hp(lp(s.rng.standard_normal(n), 6000), 600) * np.exp(-tt * 22) * .5 + np.sin(2 * np.pi * 190 * tt) * np.exp(-tt * 30) * .9
        s.put(x * .55, t, pan=.05, g=g)
    def hat(s, t, g=1., op=False):
        n = int((.15 if op else .04) * SR); tt = np.arange(n) / SR
        s.put(hp(s.rng.standard_normal(n), 8000) * np.exp(-tt * (12 if op else 70)) * .1, t, pan=.35, g=g)
    def crash(s, t, g=1.):
        n = int(1.4 * SR); tt = np.arange(n) / SR
        s.put(hp(s.rng.standard_normal(n), 5000) * np.exp(-tt * 3.5) * .12, t, pan=-.3, g=g)
    def tom(s, t, f, g=1.):
        n = int(.2 * SR); tt = np.arange(n) / SR
        s.put(np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-tt * 20))) / SR) * np.exp(-tt * 12) * .7, t, pan=(f - 150) / 300, g=g)
    def drums(s, t0, style, fill=False):
        b = s.beat
        if style == 'funk':
            K = [0, 1.75, 2.5]; S = [1, 3]; ghost = [1.75 + .25, 3.5 + .25]
        elif style == 'rock':
            K = [0, .5, 2, 2.5]; S = [1, 3]; ghost = []
        else:  # 'drive' quattro sul pavimento
            K = [0, 1, 2, 3]; S = [1, 3]; ghost = [3.75]
        for k in K: s.kick(t0 + k * b)
        for q in S: s.snare(t0 + q * b)
        for q in ghost: s.snare(t0 + q * b, g=.25)
        for e in range(8): s.hat(t0 + e * b / 2, g=.8 if e % 2 else .5, op=(style == 'drive' and e % 2 == 1))
        if fill:
            for i, f in enumerate([260, 220, 180, 140, 120, 100]): s.tom(t0 + 2.5 * b + i * b / 4, f)
    # --- strumenti
    def slap(s, t, n_, dur, g=1.):
        n = int(dur * SR); f = hz(n_)
        x = saw(f, n) * .6 + sq(f, n, .3) * .4; x = dyn_lp(x, 2500, 300) * adsr(n, .002, .08, .5, .03)
        x[:int(.004 * SR)] += s.rng.standard_normal(int(.004 * SR)) * .15   # "schiocco" del pollice
        s.put(x, t, g=g * .5)
    def brass(s, t, notes, dur, g=1.):
        n = int(dur * SR)
        x = sum(saw(hz(m), n, det=(-.004, 0, .005)) for m in notes)
        x = dyn_lp(x, 5000, 1400) * adsr(n, .012, .12, .55, .06)
        s.put(x, t, pan=-.2, g=g * .1); s.put(x, t + .01, pan=.2, g=g * .08)
    def guitar(s, t, root, dur, g=1.):
        n = int(dur * SR)
        x = saw(hz(root), n, det=(-.003, .003)) + saw(hz(root + 7), n, det=(.002,)) + saw(hz(root + 12), n) * .5
        x = lp(np.tanh(x * 4) * .5, 3800) * adsr(n, .004, .05, .8, .03)
        s.put(x, t, pan=.45, g=g * .16); s.put(x, t + .015, pan=-.45, g=g * .12)
    def lead(s, t, n_, dur, g=1., kind='sq'):
        n = int(dur * SR); f = hz(n_); tt = np.arange(n) / SR
        vib = 1 + .006 * np.sin(2 * np.pi * 6 * tt) * np.clip(tt * 4, 0, 1)
        ph = np.cumsum(f * vib) / SR
        x = (np.where(ph % 1 < .5, 1., -1.) if kind == 'sq' else 2 * (ph % 1) - 1)
        x = lp(x, 5000) * adsr(n, .004, .05, .7, .05)
        s.put(x, t, pan=.05, g=g * .14); s.put(x, t + s.beat * .75, pan=-.5, g=g * .04)
    def arp(s, t, notes, dur, g=1.):
        step = s.beat / 4; k = 0
        while k * step < dur - 1e-6:
            m = notes[k % len(notes)] + (12 if (k // len(notes)) % 2 else 0); n = int(step * .9 * SR)
            x = dyn_lp(sq(hz(m), n, .25), 6000, 900) * adsr(n, .002, .05, .2, .02)
            s.put(x, t + k * step, pan=-.5 if k % 2 else .5, g=g * .06); k += 1
    def riser(s, t, dur):
        n = int(dur * SR); x = hp(s.rng.standard_normal(n), 2000) * np.linspace(0, 1, n) ** 3 * .35
        s.put(x * .3, t)
    def save(s, name):
        m = s.mix / (np.max(np.abs(s.mix)) + 1e-9); m = np.tanh(m * 1.25) / np.tanh(1.25) * .93
        wav = f'/tmp/{name}.wav'
        with wave.open(wav, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m * 32767).astype(np.int16).tobytes())
        out = f'{ROOT}/assets/music/{name}.mp3'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '160k', out], check=True)
        print(name, round(s.N / SR, 1), 's', os.path.getsize(out) // 1024, 'KB')

def build(name, key, bpm, prog, riff, hook, style, seed, lead_kind='sq'):
    """prog: accordi (semitoni dalla tonica, tipo) per battuta; riff: basso 16esimi (gradi o None);
    hook: frasi della melodia (pos, durata, grado) per battuta."""
    S = Song(bpm, 34, seed); b = S.beat
    plan = ['intro'] * 2 + ['verse'] * 8 + ['hook'] * 8 + ['break'] * 2 + ['hook'] * 8 + ['up'] * 6
    for i, sec in enumerate(plan):
        t0 = i * S.bar; k = key + (1 if sec == 'up' else 0)      # ultimo giro mezzo tono sopra
        root, kind = prog[i % len(prog)]; ch = [0, 3, 7] if kind == 'm' else [0, 4, 7] if kind == 'M' else [0, 5, 7]
        fill = (i + 1) < len(plan) and plan[i + 1] != sec
        if sec == 'intro':
            S.brass(t0, [k + root + c + 12 for c in ch], b * 1.5); S.brass(t0 + b * 1.5, [k + root + c + 12 for c in ch], b * .5)
            S.brass(t0 + b * 2.5, [k + root + c + 14 for c in ch], b * 1.5); S.riser(t0, S.bar)
            if i == 1: S.drums(t0, style, fill=True)
            continue
        if sec != 'break': S.drums(t0, style, fill=fill)
        if i in (2, 10, 20, 28): S.crash(t0)
        # basso slap
        for j, d in enumerate(riff):
            if d is None: continue
            S.slap(t0 + j * b / 4, k + root - 24 + d, b / 4 * .95, g=1. if sec != 'break' else .5)
        if sec == 'break':
            S.arp(t0, [k + root + c + 12 for c in ch], S.bar); S.riser(t0 + S.bar * .5, S.bar * .5); continue
        # chitarra in levare / fiati a stacchi
        for q in range(4):
            if style == 'rock' or sec in ('hook', 'up'): S.guitar(t0 + q * b, k + root - 12, b * .45, g=.8)
        S.brass(t0 + b * 1.5, [k + root + c + 12 for c in ch], b * .4, g=.9 if sec != 'verse' else .6)
        S.brass(t0 + b * 3.5, [k + root + c + 12 for c in ch], b * .4, g=.9 if sec != 'verse' else .6)
        if sec == 'verse': S.arp(t0, [k + root + c + 12 for c in ch], S.bar, g=.8)
        if sec in ('hook', 'up'):
            for (p, d, deg) in hook[i % len(hook)]: S.lead(t0 + p * b, k + 12 + deg, d * b, kind=lead_kind)
    S.save(name)

# riff di basso: 16 sedicesimi, gradi (0 = fondamentale, 12 = ottava)
R_FUNK = [0, None, 12, 0, None, 0, 12, None, 0, 10, None, 12, 0, None, 7, 10]
R_ROCK = [0, 0, 12, 0, 0, 0, 12, 0, 0, 0, 12, 0, 3, 3, 5, 7]
R_DRIVE = [0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 0, 12, 10, 12, 7, 10]
H1 = [[(0, .5, 7), (.5, .5, 10), (1, 1, 12), (2.25, .25, 10), (2.5, .5, 12), (3, 1, 15)],
      [(0, .75, 14), (.75, .75, 12), (1.5, .5, 10), (2, 1.5, 12)],
      [(0, .5, 7), (.5, .5, 10), (1, 1, 12), (2.5, .5, 15), (3, 1, 17)],
      [(0, 1.5, 15), (1.5, .5, 14), (2, .5, 12), (2.5, .5, 10), (3, 1, 12)]]
H2 = [[(0, .25, 12), (.25, .25, 15), (.5, .5, 17), (1, .5, 19), (1.5, .5, 17), (2, 1, 15), (3, .5, 12), (3.5, .5, 10)],
      [(0, 2, 12), (2.5, .5, 10), (3, .5, 12), (3.5, .5, 15)],
      [(0, .25, 17), (.25, .25, 19), (.5, .5, 22), (1, .5, 19), (1.5, .5, 17), (2, 1, 19), (3, 1, 15)],
      [(0, 1, 17), (1, 1, 15), (2, 2, 12)]]
H3 = [[(0, .5, 12), (.5, .5, 12), (1, .5, 14), (1.5, .5, 15), (2, 1, 19), (3, .5, 17), (3.5, .5, 15)],
      [(0, 1, 14), (1, .5, 12), (1.5, .5, 10), (2, 2, 12)],
      [(0, .5, 15), (.5, .5, 15), (1, .5, 17), (1.5, .5, 19), (2, 1, 22), (3, .5, 19), (3.5, .5, 17)],
      [(0, 1, 19), (1, 1, 17), (2, .5, 15), (2.5, .5, 14), (3, 1, 12)]]
if __name__ == '__main__':
    # tonalità minori/doriane: suono "cool" da picchiaduro
    build('vs-schermo-titoli', 50, 150, [(0, 'm'), (0, 'm'), (-2, 'M'), (-4, 'M')], R_FUNK, H1, 'funk', 11, 'sq')        # Re minore
    build('vs-sabbia-elettrica', 52, 156, [(0, 'm'), (-4, 'M'), (-2, 'M'), (-5, 's')], R_ROCK, H2, 'rock', 12, 'saw')    # Mi minore
    build('vs-palla-infuocata', 53, 152, [(0, 'm'), (5, 'm'), (-2, 'M'), (0, 'm')], R_DRIVE, H3, 'drive', 13, 'sq')     # Fa minore
    build('vs-rete-di-fuoco', 55, 158, [(0, 'm'), (-2, 'M'), (-4, 'M'), (-2, 'M')], R_FUNK, H2, 'rock', 14, 'saw')      # Sol minore

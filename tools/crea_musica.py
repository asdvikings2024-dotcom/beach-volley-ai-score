"""Crea brani allegri da spiaggia (house/arcade) sintetizzati, in loop, e li salva in assets/music/<nome>.mp3.
Uso: python3 tools/crea_musica.py"""
import numpy as np, subprocess, os, wave
SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def note(n): return 440.0 * 2 ** ((n - 69) / 12)

def env(n, a, d, s, r, total):
    t = np.arange(total) / SR; e = np.ones(total) * s
    ai = int(a * SR); di = int(d * SR); ri = int(r * SR)
    if ai: e[:ai] = np.linspace(0, 1, ai)
    if di: e[ai:ai + di] = np.linspace(1, s, len(e[ai:ai + di]))
    if ri and total > ri: e[-ri:] *= np.linspace(1, 0, ri)
    return e

def saw(f, n, det=0):
    t = np.arange(n) / SR; out = np.zeros(n)
    for d in ([0] if not det else [-det, 0, det]):
        ph = (t * f * (1 + d)) % 1; out += 2 * ph - 1
    return out / (1 if not det else 3)

def sq(f, n, duty=.5):
    t = np.arange(n) / SR; return np.where((t * f) % 1 < duty, 1.0, -1.0)

def lp(x, cut):
    a = np.exp(-2 * np.pi * cut / SR); y = np.zeros_like(x); s = 0.0
    # filtro a un polo, vettorizzato a blocchi per velocità
    from scipy.signal import lfilter
    return lfilter([1 - a], [1, -a], x)

def hp(x, cut):
    return x - lp(x, cut)

def kick(n):
    t = np.arange(n) / SR; f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7) * 1.1

def clap(n, rng):
    t = np.arange(n) / SR; x = rng.standard_normal(n)
    x = hp(lp(x, 2600), 900) * np.exp(-t * 22) * 1.6
    return x

def hat(n, rng, open_=False):
    t = np.arange(n) / SR; x = hp(rng.standard_normal(n), 7000)
    return x * np.exp(-t * (14 if open_ else 60)) * .45

def song(name, key, bpm, prog, melody, seed, lead='sq', bars=32):
    rng = np.random.default_rng(seed)
    beat = 60 / bpm; bar = beat * 4; N = int(bars * bar * SR)
    mix = np.zeros((N, 2))
    def put(x, start, pan=0.0, g=1.0):
        i = int(start * SR); j = min(N, i + len(x)); x = x[:j - i] * g
        mix[i:j, 0] += x * (1 - max(0, pan)); mix[i:j, 1] += x * (1 + min(0, pan))
    K = kick(int(.35 * SR)); C = clap(int(.25 * SR), rng)
    for b in range(bars):
        sec = 'intro' if b < 4 else 'break' if 16 <= b < 18 else 'drop' if b >= 28 else 'main'
        chord = prog[b % len(prog)]; t0 = b * bar
        # batteria
        for q in range(4):
            if sec != 'break': put(K, t0 + q * beat, g=.9)
            if q in (1, 3) and sec != 'intro': put(C, t0 + q * beat, g=.5)
            put(hat(int(.12 * SR), rng, open_=True), t0 + q * beat + beat / 2, pan=.3, g=.5)
            if sec in ('main', 'drop'):
                for s in (0, 1): put(hat(int(.05 * SR), rng), t0 + q * beat + s * beat / 4 + beat / 4 * (s * 2), pan=-.3, g=.3)
        if b % 8 == 7 and sec != 'break':  # rullo prima della ripartenza
            for s in range(8): put(C, t0 + 3 * beat + s * beat / 8, g=.18 + s * .04)
        # basso in ottava, in levare (house)
        root = key + chord[0] - 24
        for e in range(8):
            n = int(beat / 2 * SR); f = note(root + (12 if e % 2 else 0))
            x = lp(saw(f, n), 900 if sec != 'break' else 400) * env(n, .005, .08, .6, .04, n)
            put(x, t0 + e * beat / 2, g=.42 if sec != 'intro' else .3)
        # accordi a stacchi in levare (supersaw)
        for q in range(4):
            st = t0 + q * beat + beat / 2; n = int(beat * .42 * SR)
            x = sum(saw(note(key + chord[0] + iv + 12), n, det=.006) for iv in chord[1])
            x = lp(x, 3200 if sec != 'intro' else 1500) * env(n, .004, .12, .35, .05, n)
            put(x, st, pan=-.25, g=.11); put(x, st + .012, pan=.25, g=.09)
        # melodia (solo nelle parti piene)
        if sec in ('main', 'drop'):
            ph = melody[(b - 4) % len(melody)]
            for (pos, ln, deg) in ph:
                n = int(ln * beat * SR); f = note(key + 12 + deg)
                x = (sq(f, n, .3) if lead == 'sq' else saw(f, n, det=.004)) * env(n, .003, .06, .55, .06, n)
                x = lp(x, 4200)
                put(x, t0 + pos * beat, pan=.1, g=.13 if sec == 'main' else .16)
                put(x, t0 + pos * beat + beat * .75, pan=-.4, g=.05)   # eco
        if sec == 'break':  # salita di rumore prima del ritorno
            n = int(bar * SR); x = hp(rng.standard_normal(n), 1500) * np.linspace(0, 1, n) ** 2 * .25
            put(x, t0, g=1.0 if b == 17 else .4)
    # compressione semplice e normalizzazione
    m = mix / (np.max(np.abs(mix)) + 1e-9); m = np.tanh(m * 1.6) / np.tanh(1.6); m *= .92
    wav = f'/tmp/{name}.wav'
    with wave.open(wav, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((m * 32767).astype(np.int16).tobytes())
    out = f'{ROOT}/assets/music/{name}.mp3'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-codec:a', 'libmp3lame', '-b:a', '128k', out], check=True)
    print(name, round(N / SR, 1), 's', os.path.getsize(out) // 1024, 'KB')

MAJ = [0, 4, 7]; MIN = [0, 3, 7]; SUS = [0, 5, 7]
# frasi: (posizione in battiti, durata in battiti, grado in semitoni)
M1 = [[(0, .5, 7), (.5, .5, 9), (1, 1, 12), (2.5, .5, 9), (3, 1, 7)],
      [(0, .5, 4), (.5, .5, 7), (1, .5, 9), (1.5, 1.5, 7), (3.5, .5, 4)],
      [(0, .5, 9), (.5, .5, 12), (1, 1, 14), (2.5, .5, 12), (3, 1, 9)],
      [(0, 1, 7), (1.5, .5, 4), (2, 1, 2), (3, 1, 4)]]
M2 = [[(0, .75, 12), (.75, .75, 11), (1.5, .5, 9), (2, 1, 7), (3, .5, 9), (3.5, .5, 11)],
      [(0, 1.5, 12), (2, .5, 14), (2.5, .5, 12), (3, 1, 9)],
      [(0, .5, 7), (.5, .5, 9), (1, .5, 7), (1.5, .5, 4), (2, 2, 7)],
      [(0, .5, 9), (.5, .5, 11), (1, .5, 12), (1.5, .5, 14), (2, 2, 16)]]
M3 = [[(0, .5, 0), (.5, .5, 4), (1, .5, 7), (1.5, .5, 12), (2, .5, 11), (2.5, .5, 7), (3, 1, 4)],
      [(0, .5, 2), (.5, .5, 5), (1, .5, 9), (1.5, .5, 14), (2, 1, 12), (3, 1, 9)],
      [(0, .5, 4), (.5, .5, 7), (1, .5, 11), (1.5, .5, 16), (2, .5, 14), (2.5, .5, 11), (3, 1, 7)],
      [(0, 2, 12), (2, .5, 11), (2.5, .5, 9), (3, 1, 7)]]
if __name__ == '__main__':
    song('spiaggia-in-festa', 57, 124, [(0, MAJ), (7, MAJ), (9, MIN), (5, MAJ)], M1, 1, 'sq')        # La maggiore, I-V-vi-IV
    song('schiacciata-pazza', 60, 128, [(0, MAJ), (5, MAJ), (7, MAJ), (5, MAJ)], M2, 2, 'saw')       # Do maggiore, I-IV-V-IV
    song('estate-al-massimo', 62, 126, [(0, MAJ), (9, MIN), (5, MAJ), (7, SUS)], M3, 3, 'sq')        # Re maggiore

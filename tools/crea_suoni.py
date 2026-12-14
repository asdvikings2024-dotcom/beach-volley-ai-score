"""Genera la libreria di effetti sonori del gioco (assets/sfx/*.wav).
Tutto sintetizzato: rumore filtrato, toni con caduta di intonazione, saturazione e riverbero.
Uso: python3 tools/crea_suoni.py"""
import os
import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f'{ROOT}/assets/sfx'
rng = np.random.default_rng(7)


def T(d): return np.arange(int(SR * d)) / SR
def noise(d): return rng.standard_normal(int(SR * d))
def filt(x, kind, f, order=4):
    sos = signal.butter(order, f, btype=kind, fs=SR, output='sos'); return signal.sosfilt(sos, x)
def env(d, a=.002, k=30.):
    t = T(d); return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t * k)
def sweep(d, f0, f1, curve=3.):
    t = T(d); f = f1 + (f0 - f1) * np.exp(-t * curve * 10 / max(d, .01)); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def pad(x, d):
    n = int(SR * d); return np.pad(x, (0, max(0, n - len(x))))[:n]
def at(x, d, start, total):
    out = np.zeros(int(SR * total)); s = int(SR * start); n = min(len(x), len(out) - s); out[s:s + n] += x[:n]; return out
def sat(x, drive=2.): return np.tanh(x * drive) / np.tanh(drive)
def reverb(x, rt=.6, wet=.25, tone=4000):
    ir = filt(noise(rt), 'low', tone) * np.exp(-T(rt) * 6.9 / rt); ir /= np.sqrt(np.sum(ir ** 2))
    tail = signal.fftconvolve(x, ir)[:len(x) + int(SR * rt)]
    return np.pad(x, (0, len(tail) - len(x))) * (1 - wet) + tail * wet
def norm(x, peak=.89):
    x = x - np.mean(x); m = np.max(np.abs(x)) or 1; return x / m * peak
def fade(x, ms=8):
    n = int(SR * ms / 1000); x = x.copy(); x[-n:] *= np.linspace(1, 0, n); return x
def save(name, x, peak=.89, sr_out=32000):
    x = fade(norm(x, peak)); y = signal.resample_poly(x, sr_out // 100, SR // 100)
    wavfile.write(f'{OUT}/{name}.wav', sr_out, (np.clip(y, -1, 1) * 32767).astype(np.int16))


def punch_light(seed):
    global rng; rng = np.random.default_rng(seed); p = rng.uniform(.9, 1.12); d = .32
    click = filt(noise(d), 'band', [2500, 7000]) * env(d, .0005, 260)
    slap = filt(noise(d), 'band', [500 * p, 2200 * p]) * env(d, .001, 55) * .9
    thump = sweep(d, 190 * p, 85 * p, 4) * env(d, .002, 30) * 1.1
    return reverb(sat(click * .6 + slap + thump, 2.2), .25, .14)

def punch_heavy(seed):
    global rng; rng = np.random.default_rng(seed); p = rng.uniform(.88, 1.1); d = .7
    crack = filt(noise(d), 'band', [1500, 5000]) * env(d, .0005, 120) * .9
    body = filt(noise(d), 'low', 900 * p) * env(d, .002, 18) * 1.2
    boom = sweep(d, 120 * p, 42 * p, 3) * env(d, .003, 9) * 1.6
    return reverb(sat(crack + body + boom, 3.), .45, .22)

def body_hit(seed):
    global rng; rng = np.random.default_rng(seed); p = rng.uniform(.9, 1.1); d = .45
    slap = filt(noise(d), 'band', [250 * p, 1300 * p]) * env(d, .001, 34) * 1.3
    thud = sweep(d, 95 * p, 50 * p, 3) * env(d, .002, 16) * 1.4
    return reverb(sat(slap + thud, 2.5), .3, .15)

def swing(seed, heavy=False):
    global rng; rng = np.random.default_rng(seed); d = .42 if heavy else .26; t = T(d)
    x = noise(d); out = np.zeros_like(x); seg = 256
    f0, f1 = (350, 1600) if heavy else (700, 3200)
    for i in range(0, len(x), seg):
        k = i / len(x); fc = f0 + (f1 - f0) * np.sin(np.pi * min(1, k * 1.2)) ** 2
        chunk = x[max(0, i - 512):i + seg]
        y = filt(chunk, 'band', [fc * .6, fc * 1.6], 2)[-len(x[i:i + seg]):]; out[i:i + seg] = y
    return out * np.sin(np.pi * t / d) ** 1.5

def block(seed):
    global rng; rng = np.random.default_rng(seed); p = rng.uniform(.92, 1.08); d = .4
    clack = filt(noise(d), 'band', [1800, 7000]) * env(d, .0003, 180)
    ring = sum(np.sin(2 * np.pi * f * p * T(d)) * env(d, .0005, k) * a for f, k, a in ((930, 30, .5), (1720, 40, .35), (2650, 55, .25)))
    thud = sweep(d, 140, 70, 4) * env(d, .002, 30) * .8
    return reverb(clack + ring + thud, .3, .2, 6000)

def counter():
    d = .9; hit = pad(punch_heavy(91), d)
    shing = filt(noise(d), 'high', 4500) * env(d, .002, 7) * .35
    tone = (np.sin(2 * np.pi * 2350 * T(d)) + np.sin(2 * np.pi * 3520 * T(d)) * .6) * env(d, .002, 6) * .3
    return hit + at(shing + tone, d, .03, d)

def ko():
    d = 3.2; t = T(d)
    sub = sweep(d, 95, 28, 1.2) * np.exp(-t * 1.6) * 1.8
    blast = filt(noise(d), 'low', 1600) * env(d, .002, 3.5) * 1.3
    crack = filt(noise(d), 'band', [1200, 6000]) * env(d, .0005, 40)
    x = sat(sub + blast + crack, 3.5)
    echo = at(x * .35, d, .28, d) + at(x * .18, d, .56, d)
    return reverb(x + echo, 1.8, .35, 3000)

def fall():
    d = .8
    a = sweep(d, 90, 45, 3) * env(d, .002, 14) * 1.5 + filt(noise(d), 'low', 500) * env(d, .002, 9)
    b = at(a[:int(SR * .5)] * .45, .5, .13, d)
    dust = filt(noise(d), 'band', [300, 2500]) * env(d, .01, 5) * .25
    return reverb(sat(a + b, 2) + dust, .4, .15)

def jump():
    d = .26
    return pad(swing(5), d) * .7 + filt(noise(d), 'band', [200, 900]) * env(d, .001, 40) * .4

def land():
    d = .3; return sweep(d, 80, 45, 3) * env(d, .002, 25) + filt(noise(d), 'band', [300, 2000]) * env(d, .002, 18) * .5

def dash():
    d = .35; return pad(swing(21), d) * .8 + pad(filt(noise(.35), 'band', [800, 4000]) * env(.35, .01, 9) * .45, d)

def fireball():
    d = .9; t = T(d); x = noise(d); out = np.zeros_like(x); seg = 256
    for i in range(0, len(x), seg):
        k = i / len(x); fc = 300 + 2600 * k
        chunk = x[max(0, i - 512):i + seg]; out[i:i + seg] = filt(chunk, 'band', [fc * .5, fc * 1.5], 2)[-len(x[i:i + seg]):]
    roar = out * np.sin(np.pi * t / d) ** .7
    crackle = np.zeros(len(t)); idx = rng.integers(0, len(t), 260); crackle[idx] = rng.uniform(-1, 1, 260)
    crackle = filt(crackle, 'high', 2000) * np.exp(-t * 2.5) * 2.5
    whomp = sweep(d, 160, 60, 3) * env(d, .004, 10) * 1.1
    x = roar + crackle + whomp; x *= np.minimum(1, (d - t) / .25)
    return reverb(x, .5, .2)

def explode():
    d = 1.4; t = T(d)
    boom = sweep(d, 85, 32, 1.6) * np.exp(-t * 3) * 1.6
    blast = filt(noise(d), 'low', 2400) * env(d, .002, 6)
    crackle = np.zeros(len(t)); idx = rng.integers(0, len(t), 400); crackle[idx] = rng.uniform(-1, 1, 400)
    crackle = filt(crackle, 'high', 1500) * np.exp(-t * 3.5) * 2
    return reverb(sat(boom + blast + crackle, 2.5), .9, .25)

def super_charge():
    d = 1.1; t = T(d); f = 140 + 900 * (t / d) ** 2
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(signal.sawtooth(ph * r) * a for r, a in ((1, .5), (1.005, .4), (2, .25)))
    saw = filt(saw, 'low', 3500) * (t / d) ** 1.2
    air = filt(noise(d), 'band', [2000, 9000]) * (t / d) ** 2 * .5
    shim = np.sin(2 * np.pi * 1760 * t) * np.sin(2 * np.pi * 9 * t) * (t / d) ** 3 * .2
    burst = at(punch_heavy(55)[:int(SR * .5)] * .9, .5, d - .08, d + .45)
    return pad(saw + air + shim, d + .45) + burst

def gong():
    d = 2.6; t = T(d); f0 = 168
    x = sum(np.sin(2 * np.pi * f0 * r * t + rng.uniform(0, 6)) * a * np.exp(-t * k) for r, a, k in ((1, 1, 1.4), (2.76, .6, 2.2), (5.4, .35, 3.5), (8.93, .2, 5), (1.5, .3, 1.8)))
    hit = filt(noise(d), 'band', [300, 3000]) * env(d, .001, 60) * .8
    return reverb(x * np.minimum(1, t / .004) + hit, 1.2, .25)

def menu_move(): d = .09; return np.sin(2 * np.pi * 1650 * T(d)) * env(d, .001, 70) + filt(noise(d), 'high', 4000) * env(d, .0005, 300) * .3
def menu_ok():
    d = .3; t = T(d); f = np.where(t < .07, 880, 1320)
    return (signal.square(2 * np.pi * np.cumsum(f) / SR) * .35 + np.sin(2 * np.pi * np.cumsum(f) / SR) * .5) * env(d, .002, 13)
def menu_back():
    d = .22; t = T(d); f = np.where(t < .06, 990, 660)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(d, .002, 16)

def crowd(kind, d):
    t = T(d); out = np.zeros(len(t))
    for v in range(70):
        f = rng.uniform(450, 2200) if kind == 'cheer' else rng.uniform(280, 620)
        voice = filt(noise(d), 'band', [f * .8, f * 1.25], 2)
        st = rng.uniform(0, .35 if kind == 'cheer' else .2); ln = rng.uniform(.8, 1.6 if kind == 'cheer' else 1.2)
        e = np.clip((t - st) / .12, 0, 1) * np.exp(-np.clip(t - st - ln * .4, 0, None) * rng.uniform(1.2, 2.5))
        vib = 1 + .3 * np.sin(2 * np.pi * rng.uniform(4, 8) * t + rng.uniform(0, 6))
        out += voice * e * vib
    if kind == 'cheer':  # applausi e fischi
        cl = np.zeros(len(t)); idx = rng.integers(0, int(len(t) * .85), 900); cl[idx] = rng.uniform(.5, 1, 900)
        out += filt(cl, 'band', [1000, 5000]) * 6 * np.exp(-t * .5)
        for _ in range(3):
            s = rng.uniform(.1, .8); w = np.sin(2 * np.pi * np.cumsum(2400 + 600 * np.sin(2 * np.pi * 3 * t)) / SR) * ((t > s) & (t < s + .5)) * .15
            out += w
    else:  # "ooooh": toni bassi che scendono
        for _ in range(16):
            f = rng.uniform(140, 260); out += filt(signal.sawtooth(2 * np.pi * np.cumsum(f * (1 - .15 * t / d)) / SR), 'low', 700) * .08 * np.sin(np.pi * np.clip(t / d, 0, 1))
    return reverb(out * np.minimum(1, t / .1) * np.minimum(1, (d - t) / .4), 1.0, .3)

def victory():
    """Fanfara di vittoria (circa 4 secondi)."""
    bpm = 150; b = 60 / bpm; d = 4.4; t = T(d); out = np.zeros(len(t))
    def chord(start, dur, notes, vol=.22):
        nonlocal out
        for n in notes:
            f = 440 * 2 ** ((n - 69) / 12); tt = T(dur)
            ph = 2 * np.pi * f * tt; x = (signal.sawtooth(ph) + signal.sawtooth(ph * 1.004)) * .5
            x = filt(x, 'low', 2600) * np.minimum(1, tt / .02) * np.exp(-tt * (1.2 / dur))
            out += at(x * vol, dur, start, d)
    seq = [(0, .5, [60, 64, 67, 72]), (.5, .5, [60, 64, 67, 72]), (1, .5, [60, 64, 67, 72]), (1.5, 1.5, [68, 72, 75, 80]),
           (3, 1.5, [70, 74, 77, 82]), (4.5, 3, [72, 76, 79, 84])]
    for s, l, n in seq: chord(s * b, l * b, n)
    for s in (0, .5, 1, 1.5, 3, 4.5):  # timpani e piatto
        out += at(sweep(.6, 110, 55, 3) * env(.6, .002, 7) * .7, .6, s * b, d)
    out += at(filt(noise(2), 'high', 5000) * env(2, .002, 1.6) * .25, 2, 4.5 * b, d)
    return reverb(out, 1.2, .25)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for i in range(3): save(f'punch_l{i+1}', punch_light(10 + i))
    for i in range(3): save(f'punch_h{i+1}', punch_heavy(20 + i))
    for i in range(2): save(f'body{i+1}', body_hit(30 + i))
    for i in range(2): save(f'swing_l{i+1}', swing(40 + i))
    for i in range(2): save(f'swing_h{i+1}', swing(50 + i, True))
    for i in range(2): save(f'block{i+1}', block(60 + i))
    save('counter', counter()); save('ko', ko(), .95); save('fall', fall()); save('jump', jump(), .6)
    save('land', land(), .7); save('dash', dash(), .7); save('fireball', fireball()); save('explode', explode(), .95)
    save('super', super_charge()); save('gong', gong()); save('menu_move', menu_move(), .5); save('menu_ok', menu_ok(), .6)
    save('menu_back', menu_back(), .55); save('cheer', crowd('cheer', 3.2), .8); save('ooh', crowd('ooh', 2.0), .75)
    save('victory', victory(), .85)
    print(sorted(os.listdir(OUT)))

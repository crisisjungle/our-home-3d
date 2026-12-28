"""Render the film mix from the original Sound instrumental and
the game's stereo air, water and rigging captured on the same timeline."""
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

rate, seconds = 48000, 90
folder = Path(sys.argv[1])
hz, src = wavfile.read(folder / 'Northern.wav')
assert hz == rate and src.shape == (rate*seconds, 2) and src.dtype == np.int16
music = src.astype(np.float64) / 32768
wind = np.stack([np.fromfile(folder / ('field-'+ear+'.f32'), np.float32) for ear in 'LR'], axis=1)
assert wind.shape == music.shape


def eq(x, freq, mode='highpass', order=2):
    return sosfilt(butter(order, freq, btype=mode, fs=rate, output='sos'), x, axis=0)


def envelope(points):
    t, y = np.array(points, dtype=float).T
    assert t[0] == 0 and t[-1] == seconds and np.all(np.diff(t) > 0)
    x = np.arange(len(music)) / rate
    j = np.clip(np.searchsorted(t, x) - 1, 0, len(t)-2)
    f = np.clip((x-t[j])/(t[j+1]-t[j]), 0, 1)
    return (y[j]+(y[j+1]-y[j])*f*f*(3-2*f))[:, None]


def gain(points):
    return 10**(envelope(points)/20)


music = eq(music, 23)
# Lift the sparse piano and cello between the full orchestral entries.
music *= gain([(0,-.89), (1.2,-1.02), (2.23,-2.41), (2.43,-2.41), (3.5,-.75), (4.8,.05), (5.5,3.72), (7.8,8.3),
               (11.18,7.82), (12.46,4.3), (16.33,2.46), (18.68,1.46), (20.66,2.1),
               (22.25,1.36), (25.45,.85), (30.11,1.16), (32.6,2.18), (36.94,1.65),
               (41.31,1.94), (45.7,2.16), (48.3,.7), (50.67,-.58), (52.42,-.63),
               (53.86,2.02), (56.66,7.67), (58.76,7.3), (60.01,6.48), (63.8,6.54),
               (65.22,8.36), (67.24,9.45), (69,8.23), (71.32,6.84), (73.22,5.91),
               (75.2,2.87), (78.8,2.29), (82.5,3.22), (84.6,4.57), (87.9,7.45),
               (89.2,5.1), (90,-90)])

# Keep low wind central and let the spray travel across the stereo field.
wind = eq(wind, 37)
wide = eq(wind, 5010, 'lowpass')
bass = eq(wide, 186, 'lowpass')
wind = wide - .32*(bass-bass.mean(axis=1, keepdims=True)) + .35*bass
wind *= gain([(0,-19), (.32,2.8), (1.43,6.7), (2.68,2.4), (4.2,6.27), (5.73,1.4),
             (8.5,.4), (11.42,3), (12.24,-3.75), (14,-3.1), (15.7,-4.8),
             (16.63,-3.94), (17.6,-3.1), (18.56,-.6), (20.3,0), (21.5,-.75), (22.22,-5.8),
             (23.3,.02), (25.3,-.8), (28.3,1.7), (29.3,-.6), (32.55,.44),
             (33.6,1.3), (36.44,.77), (37.2,-1.5), (39.6,1.26), (40.83,-1.38),
             (44.6,.83), (46,-1.52), (51,-.86), (53.86,1.4), (54.72,1.8),
             (57.89,3), (59.18,-5.57), (62.24,-6.64), (64.7,-6.1),
             (65.6,2.27), (68.82,1.08), (69.66,3.15), (72.65,1.3), (73.6,.018),
             (75.64,.76), (76.44,-8.4), (80.44,-8.1), (81.1,-1.97), (84.9,-1.1),
             (86.7,-2.93), (89.66,-22), (90,-90)])
pan = envelope([(0,.24), (1.9,.16), (4.18,.46), (5.42,0), (11.93,-.1), (15.3,-.29),
                (16.28,.19), (17.6,.036), (19.3,-.094), (21.9,0), (34,.185), (36.7,.16),
                (39.9,-.15), (45.73,0), (50.37,.136), (54.87,.18), (58.75,0), (59.21,-.24),
                (64.32,-.31), (65.08,0), (73.74,.116), (76.06,0), (90,0)])
wind *= np.sqrt(np.hstack([1-pan, 1+pan]))
# Let the approaching waterfall carry across the preceding cut. Derive
# the pressure swell in the pull-back from the same measured wind pass.
overlap = np.zeros_like(wind)
for t in (11.933, 58.767):
    overlap += np.roll(eq(wind,1080,'lowpass'),-int(.8*rate),axis=0)*envelope([
        (0,0), (t-1.1,0), (t-.3,.33), (t,.39), (t+.3,0), (90,0)])
overlap += bass.mean(axis=1,keepdims=True)*envelope([
    (0,0), (.6,.66), (1.11,2.3), (2.44,.27), (3.39,.48), (4.65,2.1), (5.62,0), (90,0)])
mix = (music+wind+overlap)*10**(float(sys.argv[2])/20)
peak = np.abs(mix).max()
print('peak', 20*np.log10(peak), 'rms', 20*np.log10(np.mean(mix**2)**.5))
if not .075 < peak < .989:
    raise ValueError('Check levels before export')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le','-ar',str(rate),'-ac','2',
    '-i','pipe:0','-c:a','pcm_s24le',str(folder / 'Film.wav')],input=mix.astype('<f4').tobytes(),check=True)

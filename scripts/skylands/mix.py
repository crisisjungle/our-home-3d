"""Mix the original score and six isolated Sound cues on the picture clock."""
from pathlib import Path
import sys
import subprocess
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly

directory = Path(sys.argv[1])
rate, length = 48000, 90
samples = length*rate
bus = np.zeros((samples, 2), np.float64)


def load(name, seconds):
    hz, data = wavfile.read(directory / (name+'.wav'))
    assert hz == rate and data.shape == (seconds*rate, 2) and data.dtype == np.int16
    return data.astype(float)/32768


def filter_band(data, low, high):
    bands = butter(2, [low,high], fs=rate, btype='bandpass', output='sos')
    return sosfilt(bands, data, axis=0)


def curve(points, count):
    if isinstance(points, (float,int)):
        return np.full((count,1), points)
    at, value = np.asarray(points).T
    assert np.all(np.diff(at)>0)
    index = np.arange(count)/rate
    i = np.clip(np.searchsorted(at,index)-1, 0, len(at)-2)
    u = np.clip((index-at[i])/(at[i+1]-at[i]),0.,1.)
    return (value[i]+(value[i+1]-value[i])*u*u*(3-2*u))[:,None]


def lay(src, start, db, pan=0, same=1, slower=1, fade=.014):
    # Changing rate affects foley only. The score runs straight through.
    data = src if same==slower else resample_poly(src,slower,same,axis=0)
    first = round(start*rate)
    data = data[:samples-first]
    n = len(data)
    a = np.sqrt(1+curve(pan,n)*np.array([-1.,1.]))
    trim = min(n//2,round(rate*fade))
    ramp = np.sin(np.linspace(0,np.pi/2,trim))[:,None]**2
    a[:trim] *= ramp
    a[-trim:] *= ramp[::-1]
    bus[first:first+n] += data*a*10**(curve(db,n)/20)


music = filter_band(load('score',90), 22, 21500)
music_gain=[(0,4.7),(3.6,4.1),(8.6,5.2),(9.75,.5),(16,.18),(19,-.54),
 (23,.3),(24.9,3.9),(28.23,2.8),(29.9,1.5),(32.95,5.6),(33.91,4.3),(34.95,-1.1),
 (39.4,-1.2),(41.15,1.4),(45,.64),(48,-.54),(52,1.24),(54.5,-1.05),
 (56.83,.55),(62,.83),(64,1.3),(66,.37),(66.9,.22),(67.76,6.8),(70.9,7.6),
 (72,3.27),(74.6,-.64),(77,-.2),(82,.04),(84.3,3.4),(87.3,4),(89.92,-15)]
lay(music,0,music_gain,fade=.116)
score=bus.copy()

air = filter_band(load('breeze',32),50,7400)
lay(air,0,[(0,-24),(.7,16),(3.9,16),(5,20),(8.6,17),(11.8,15),(16,22),(18.55,23),
 (20.8,16),(22.56,19),(23.9,21),(24.7,17),(27.7,12),(30.33,9),(31.94,-33)],[(0,.21),(7.53,-.08),(16,.27),(20,-.38),(27,-.21)])
lay(air,30,[(0,-9),(2.4,8),(4.5,12),(6,20),(10,23),(12,17),(15,18),(17,23),(20,20),
 (21.4,16),(23,16),(27,21),(30,17),(31.98,-33)],[(0,-.06),(8,-.22),(14,.34),(20,-.16),(26,.08)])
lay(air,59,[(0,-16),(2.69,16),(6,18),(10,7),(13,8),(16,16),(20,20),(24,17),
 (25.1,13),(26,12),(28,8),(30.8,-27)],[(0,.16),(10,-.12),(18,.16),(28,0)])
whoosh = load('swoop',12)
soft = filter_band(whoosh[:3*rate],39,7800)
rush = filter_band(whoosh[4*rate:8*rate],31,7400)
lay(soft,3.09,-2,[(0,.53),(1.76,-.28)],same=8,slower=9)
lay(soft,15.84,8.9,[(0,-.34),(2.55,.28)],same=6,slower=9)
lay(rush,20.19,6.63,[(0,.31),(1.85,-.38)],same=8,slower=11)
lay(soft,37.04,4.8,[(0,.24),(2.07,-.44)],same=8,slower=10)
lay(rush,45.15,4.74,[(0,-.44),(1.93,.32)])
lay(soft,47.84,5.86,[(0,.44),(1.6,-.35)],same=9,slower=8)
lay(rush,50.64,3.3,[(0,.6),(2.15,-.5)],same=9,slower=11)
lay(soft,60.39,3.9,[(0,.14),(2.1,-.18)],same=7,slower=9)
lay(rush,71.2,4,[(0,-.18),(2.4,.44)],same=6,slower=9)
lay(soft,77.86,4.3,-.26,same=7,slower=10)

# The first loaded frame is 840. Place the 2.041 s splash transient at
# its shutter centre. The second pass supplies receding droplets.
splash = load('splash',14)
contact=(840+.5)/30
lay(filter_band(splash,41,14700),contact-2.041,[(0,-20),(1.87,-13),(2.06,-8.5),(2.54,-5),
 (3.56,-6.8),(4.46,-10),(5.97,-7),(7.4,2),(10,5.3),(12,1),(13.93,-16)],
 [(0,-.32),(2.27,-.2),(4.4,.36),(7,.28),(10.8,-.24)])
lay(filter_band(splash[rate*3:],62,9700),32.46,[(0,-24),(.78,-4),(3.16,1.9),(5.14,5),(7.2,0),(9.22,-39)],
 [(0,-.38),(2,.08),(4.1,.15),(7,-.16)],same=8,slower=9,fade=.33)

# The falls arrive ahead of the cut. Roll off the high end while the
# camera hangs above the lip and bring back the full wash as it releases.
falls=load('falls',27)
lay(filter_band(falls[:11*rate],36,5300),38.47,[(0,-15),(1.5,2),(3.17,7.3),(5.8,5.6),(10.8,-31)],
 [(0,-.25),(4.5,-.18),(8,.27)])
lay(filter_band(falls,36,11500),55.63,[(0,-17),(2.1,2),(5.9,8),(8.5,12),(10.47,13),(11.5,7.7),
 (12.65,-2),(14.77,-5),(16,1),(17.57,9.6),(19,10.8),(21.5,4.3),(24.5,-2),(26.98,-39)],
 [(0,-.14),(5.2,-.26),(7,.21),(10.6,.43),(12,.15),(15.2,-.37),(18,-.09),(22,0)])
lay(filter_band(falls[4*rate:20*rate],29,480),60.25,[(0,-12),(5,10),(6.83,12.4),(9.1,2.4),(11.5,3),(13.4,10),(15.99,-29)],same=7,slower=9)
bells=load('chime',9)
lay(bells,51.82,-4.55,[(0,.11),(2.33,-.48)],fade=.001)
lay(bells,52.98,-5.26,-.4,same=8,slower=11,fade=.001)
lay(bells,53.43,-7.73,-.49,same=10,slower=9,fade=.001)
lay(bells,68.87,-12.25,.23,same=7,slower=11,fade=.001)
lay(bells,84.43,-14.9,-.08,same=6,slower=8,fade=.001)
# Sink the exterior air behind the panes in the two cabin shots.
# The score remains present throughout both moves.
bus = score+(bus-score)*curve([(0,1),(16.44,1),(16.74,.29),(19.75,.43),(20.08,1),
   (48.45,1),(48.68,.31),(51.26,.47),(51.61,1),(90,1)],samples)
# Short weight transfer through the feet, then the release on the roof.
timber=filter_band(load('landing',5),32,4900)
lay(timber,83.17-1.152,[(0,-18),(.91,-6),(1.15,-3.7),(1.67,2.28),(2.3,-1),(4.98,-21)],.11)
lay(timber[round(rate*1.7):round(rate*2.1)],83.65-.168,4.3,.09)
gain=float(sys.argv[2]) if len(sys.argv)>2 else 3.15
bus *= 10**(gain/20)
peak=np.abs(bus).max()
print('dB peak',20*np.log10(peak),'RMS',10*np.log10((bus**2).mean()))
if peak>=.99:
    raise ValueError('Lower gain')
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2',
    '-i','pipe:0','-c:a','pcm_s24le',str(directory/'flight.wav')],input=bus.astype('<f4').tobytes(),check=True)

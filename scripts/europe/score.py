#!/usr/bin/env python3
"""Original organ cue for the WebGL film. python score.py $study
Requires numpy, scipy, ffmpeg. Uses field recordings held outside the repo.
No digital instrument samples. Reverberation is an approximation.
"""
import subprocess as sp,sys,hashlib
import numpy as np
from pathlib import Path
from scipy import signal
from scipy.io import wavfile

study=Path(sys.argv[1])
out=study/'studio'
fs=48000
end=384
count=fs*end
def sample(t):return round(t*fs)
F=np.float32
rng=np.random.default_rng(1197)
def filter_at(a,hz,typ,n=2):
    sos=signal.butter(n,hz,btype=typ,fs=fs,output='sos')
    return signal.sosfilt(sos,a,axis=0).astype('f4')
def unit(a):return a/max(1.e-11,float(np.sqrt(np.sum(a*a))))
def smooth(x):
    y=x.clip(0,1)
    return y*y*(3-2*y)
def contour(t,profile):return np.interp(t,*np.asarray(profile).T).astype('f4')

# Modal theme, first heard over the roofs. Four parts per line, from
# soprano to pedal. Each part fills a bar. A suffix gives relative length.
# Neighbouring unisons in a single voice are tied across the bar line.
sections=[
(5,31.5,'air',.75,"""
-2 g4 d5 | - | - | -
eb5.3 d5 | - c4 | - | -
c5.3 g4 | eb4 g4 | c3 | -
f4 g4 c5.2 | ab3 c4 | - eb3 | -
bb4.2 ab4 g4 | f4.2 eb4 d4 | bb3 | -
f4.2 g4 d4 | c4 bb3 | ab3 | f2
eb4 g4 d5.2 | bb3 c4 | g3 | eb2
c5.3 - | g3 - | eb3 - | c2
"""),
(31.6,53.4,'chapel',.88,"""
- g4 c5 d5 | eb4 | bb3 | g2
eb5.3 d5 c5.2 | g4 ab4 g4 | c4 | c3 bb2
bb4 g4 f4 eb4 | eb4 c4 | bb3 g3 | eb2
d4 g4 a4 bb4 | bb3 d4 f4.2 | g3 | g2 f2
a4.3 g4 a4 c5 | d4 f4 | bb3 c4 | d2
bb4.2 a4 g4 | d4.3 - | g3.3 - | g2.3 -
"""),
(55.5,70,'air',.54,"""
g4 d5.2 c5 | - | - | -
bb4 a4 g4 d4 | d4 - | - | -
f4.2 g4 a4 | c4 - | - | -
g4.3 - | bb3 | g3 | -
"""),
(70,101,'chapel',.91,"""
- d4 g4 a4 | bb3 | g3 | -
bb4.2 d5 c5 | d4 g4 f4.2 | bb3 a3 | g2 f2
bb4 g4 f4.2 | eb4.2 d4 c4 | g3 ab3 | eb2
eb4 d4 c4 d4 | c4 bb3 | g3 | c2 g2
g4.2 a4 b4 | d4.2 c4 d4 | b3 | g2
c5 g4 ab4 bb4 | eb4 c4 eb4 f4 | g3 | c3 bb2
g4 eb4 d4 f4 | bb3 g3 a3 bb3 | eb3 f3 | eb2 d2
g4 c5.2 d5 | c4 eb4 f4 | ab3 | c3 bb2
eb5.3 d5 | g4 c4 | bb3 | eb2
c5.3 - | g4.3 - | eb4.3 - | c2.3 -
"""),
(102,123.2,'air',.59,"""
-2 g4 d5 | - | - | -
eb5.3 d5 | c4 | - | -
c5 g4 f4.2 | a3 c4 | f3 | -
eb4 g4 bb4 a4 | c4 d4 | g3 f3 | -
g4.3 - | d4.3 - | bb3 - | g2 -
"""),
# Entrance in Milan. The short rising inner voice returns with each arch.
(123,149,'ranks',.74,"""
- g4 c5.2 | - eb4 f4 g4 | c3 g3 | c2
d5 eb5.2 g5 | bb3 eb4 g4 bb4 | g3 | eb2
f5.2 eb5 d5 | c4 eb4 f4 ab4 | ab3 | ab2
c5.3 bb4 | g3 bb3 eb4 g4 | eb3 | g2
ab4 c5 eb5.2 | ab3 c4 eb4 f4 | f3 | f2
d5.2 c5 b4 | g3 b3 d4 f4 | d3 g3 | g2
c5 b4 c5 eb5 | eb4 d4 eb4 g4 | g3 | c2
g4.3 - | eb4 | c4.3 - | c3 -
"""),
(149,192.6,'air',.89,"""
-2 g4 d5 | c4 g4 | eb3 | -
eb5.2 f5 g5 | bb4.2 g4 f4 | bb3 g3 | eb2
ab5 g5 f5.2 | c5 ab4 | ab3 c4 | f2
eb5.2 d5 c5 | bb4 ab4 g4.2 | eb4 | g2
d5 ab4 bb4.2 | f4 | d4 c4 | bb2
c5 g4 ab4 g4 | eb4 c4 | g3 | c3 bb2
f4.3 g4 | c4 d4 | ab3 | ab2
a4.2 bb4 c5 | f4 eb4 | c4 | f2
bb4 d5 g5.2 | d4 g4 | bb3 d4 | g2
f5 eb5 d5 c5 | ab4 f4 | c4 | ab2
d5.2 bb4 g4 | f4 d4 | bb3 | bb2
a4 c5 eb5 d5 | f4 eb4 | c4 a3 | f2
d5.3 - | f4.2 e4 d4 | a3 f3 | d2.3 -
"""),
# Inside the nave. The dirge introduces paired suspensions above a
# walking bass and opens into major at the choir.
(193,220,'vault',.85,"""
-2 a3 d4 | - | - | d2
f4.3 e4 | d4 a3 | f3 | d2 c2
d4 a4 g4.2 | bb3 d4 | f3 g3 | bb1
f4.2 g4 a4 | c4 d4 | a3 | f2
d5.2 c5 bb4 | f4.3 e4 | bb3 | g2
a4 d5 c5 g4 | e4 g4 | c4 | a2 e2
f4 a4 d5.2 | d4 f4 | a3 c4 | d2
e5.2 d5 c5 | g4.2 f4 e4 | c4 a3 | a2
"""),
(220,246,'ranks',.94,"""
d5 a4 d5.2 | f4.2 g4 a4 | d4 | d2
e5 f5 a5.2 | c5 a4 | c4 | f2
g5.3 f5 e5 d5 | bb4 d5 bb4 | d4 g4 f4 | g2
f5.2 e5 d5 | a4.2 g4 f4 | c4 a3 | a2
bb4 d5 c5.2 | f4 g4 | d4 c4 | bb1
d5 c5 b4 g4 | f4 g4 d4.2 | g3 b3 | g2
c5.2 eb5 d5 | eb4 g4 c4 g4 | c4 bb3 | c3 bb2
c5.3 - | f4 eb4 | ab3 g3 | ab2 c3
"""),
(246,277.4,'vault',.73,"""
- g4 c5 d5 | eb4 | g3 | c2
eb5 d5 c5 g4 | g4 d4 | bb3 | eb2
ab4 g4 f4.2 | c4 eb4 | f3 | f2
eb4 g4 bb4 c5 | bb3 c4 | g3 | eb2
d5.2 eb5 f5 | g4 eb4 f4.2 | bb3 | bb2
g5.2 f5 d5 | c5 ab4 | eb4 | ab2
eb5 d5 c5 ab4 | ab4 g4 f4.2 | c4 | f2
g4.3 c5 | d4 g4 | b3 c4 | g2
d5.4 - | g4.2 f4 d4 - | bb3.3 - | g2 -
"""),
# Bells of Santa Maria del Fiore stand alone over the roofs.
(293.2,310,'chapel',.83,"""
- g4 d5 e5 | b3 d4 | g3 | -
f5.2 e5 d5 | f4 a4 | d4 | d2
c5 g4 a4 bb4 | eb4 d4 | g3 | eb2
c5 d5 c5 a4 | f4.2 e4 d4 | bb3 a3 | f2
bb4.3 - | d4 | g3 | g2
"""),
(310,345,'ranks',.94,"""
g4.2 d5 c5 | d4.2 g4 f4 | bb3 | g2
bb4 d5 g5.2 | f4 d4 | bb3 | bb2
f5 eb5 d5.2 | bb4 ab4 | f4 eb4 | bb2
eb5.2 d5 c5 | g4 | c4 | c3 bb2
bb4 ab4 g4.2 | eb4 f4 eb4 d4 | c4 bb3 | ab2 eb2
f4 c5.2 ab4 | c4 f4 | ab3 | f2
g4 b4 d5 f5 | d4 f4 g4 b4 | b3 g3 | g2
eb5 d5 c5 g5 | c5 g4 | eb4 | c3
f5.3 eb5 d5 c5 | ab4 f4 g4 | c4 d4 eb4 | ab2 f2
d5 g4 c5.2 | g4 f4 eb4.2 | b3 c4 | g2 c2
"""),
(345,376.8,'air',.74,"""
- g4 c5 d5 | eb4 | g3 | c2
eb5.3 d5 | f4 g4 | bb3 c4 | eb2
c5 g4 ab4.2 | eb4.2 d4 c4 | ab3 | ab2
g4.3 f4 | d4 | bb3 | g2
eb4 f4 g4 c5 | c4 eb4 | ab3 | f2
d5 c5 b4 g4 | f4 d4 | g3 | g2
c5.3 - | e4.3 - | g3.3 - | c2.3 -
""")]

semitones=dict(c=0,d=2,e=4,f=5,g=7,a=9,b=11)
def midi(note):
    n=semitones[note[0]]+12*(int(note[-1])+1)
    if len(note)==3:n+=1 if note[1]=='#' else -1
    return n

# On different manuals the same key may speak several ranks at once.
# Frequency ratio, harmonic spectrum, stop gain, mean detuning in cents,
# and horizontal position of the windchest. No oscillator is looped.
ranks={
 'gedackt':(1,[1,.061,.154,.045,.053,.026,.028,.011,.007],.96,-.53,-.21),
 'montre':(1,[1,.434,.216,.302,.093,.183,.089,.076,.062,.016,.03,.026,.021],.84,1.32,.19),
 'salicional':(1,[1,.231,.336,.176,.228,.082,.105,.052,.104,.039,.045,.038,.021,.034,.019,.011,.009],.67,-1.62,-.4),
 'celeste':(1,[1,.311,.313,.24,.193,.126,.075,.087,.061,.031,.039,.024],.48,6.1,.47),
 'flute4':(2,[1,.087,.123,.041,.044,.014,.022],.31,.44,.35),
 'subbass':(.5,[1,.091,.241,.112,.131,.03,.053,.029,.016,.016,.031],.53,.22,-.11),
 'octave':(2,[1,.541,.253,.119,.16,.062,.07,.019],.345,-2.4,.08),
 'quint':(1.5,[1,.123,.064,.033,.021],.135,.05,-.22),
}
register={
 'air':[['gedackt','celeste'],['salicional'],['gedackt'],['gedackt']],
 'chapel':[['gedackt','flute4','salicional'],['gedackt','celeste'],['salicional'],['gedackt','subbass']],
 'ranks':[['montre','gedackt','octave'],['montre','flute4'],['gedackt','salicional'],['montre','subbass','quint']],
 'vault':[['gedackt','flute4','celeste'],['gedackt','salicional'],['montre'],['gedackt','subbass']],
}
def phrase(line,dur,start,events):
    parts=[w.split('.') for w in line.replace('-2','-.2').split()]
    weights=np.array([int(w[1]) if len(w)==2 else 1 for w in parts])
    t=start
    for (n,*_),q in zip(parts,weights):
        sec=q*dur/sum(weights)
        if n!='-':
            pitch=midi(n)
            if events and events[-1][2]==pitch and abs(events[-1][1]-t)<.00001:
                events[-1][1]+=sec
            else:events.append([float(t),float(t+sec),pitch])
        t+=sec

def tones(bus,ev,vol,stop,pan):
    begin,finish,key=ev
    ratio,coeff,gain,cents,place=ranks[stop]
    # One set of pipe characteristics per key. Vary air pressure on
    # shared windchests slowly, without vibrato on individual voices.
    organ=np.random.default_rng(781*key+list(ranks).index(stop))
    f=441*ratio*2**((key-69+(cents+organ.normal(0,.96))/100)/12)
    attack=np.clip(.049*(332/f)**.46,.021,.184)*organ.uniform(.94,1.24)
    release=.087+.19/(1.+f/250.)
    T=begin+rng.uniform(.002,.014)+attack*.076
    L=max(.075,(finish-begin)-.021)
    t=np.arange(sample(L+release),dtype=F)/fs
    freq=f*(1+(.00051*np.cos(.947*(t+T))+.00035*np.cos(3.5*(t+T))))
    cyc=np.cumsum(freq.astype('f8'),dtype='f8')/fs+.173*organ.random()*np.exp(-t*3.4/attack)
    phase=np.float32(2*np.pi*cyc)
    pipe=np.zeros_like(t)
    # Different overtones settle at different rates.
    amp=(1.+rng.normal(0.,.027))*organ.uniform(.954,1.032)
    for j,c in enumerate(coeff,1):
        if f*j>12320:break
        falloff=np.exp(-.245*(j*f/2640)**1.4)
        phase0=organ.uniform(-3.14,3.14)
        partial=np.sin(phase*j+phase0)
        if j in (1,2,3,4):
            partial*=smooth((t-.0027*j)/(attack*(.943+.06*j)))
        pipe+=partial*(amp*c*falloff*organ.uniform(.87,1.12))
    # Speech transient, breath and slight key noise. Separate the
    # start-up cusp of the air column from the body of the note.
    chiff=np.exp(-t*(4.4/attack))
    pipe+=.084*np.sin((1.813+organ.random()*.28)*phase)*chiff
    env=smooth(t/(.33*attack))*smooth((L+release-t)/release)
    env*=1.+.021*np.sin(1.07*(t+T)+place)+.016*np.sin(4.17*(t+T))
    volume=gain*vol*np.clip((280./f)**.16,.59,1.4)
    pipe*=volume*env
    p=np.clip(pan+.57*place+(-1 if key%2==0 else 1)*.097,-.85,.85)
    start=sample(T)
    for j in range(2):
        i=start+round(17.*(1-2*j)*p)
        bus[i:i+len(t),j]+=pipe*np.sqrt(.5+(j-.5)*p)

def impulse(width,depth,rt):
    # Model early reflections by image sources in a shoebox. The
    # exponential late field fades more rapidly at high frequencies.
    ir=np.zeros((sample(rt*1.08),2),F)
    il=len(ir)
    x0,z0,y0=.37*width,.106*depth,11.
    for j,delta in enumerate([-.104,.104]):
        mic=np.r_[width*.47+delta,depth*.587,1.596]
        direct=np.linalg.norm([x0-mic[0],z0-mic[1],y0-mic[2]])
        for a in range(-3,4):
            for b in range(-2,3):
                for c in range(-2,3):
                    if a==b==c==0:continue
                    def mirror(pos,i,limit):return (i+i%2)*limit+(-1)**i*pos
                    d=np.linalg.norm(mic-[mirror(x0,a,width),mirror(z0,b,depth),mirror(y0,c,33.)])
                    at=sample((d-direct)/343.+.019)
                    if at>=il:continue
                    ir[at,j]+=(.734**(abs(a)+abs(b)+abs(c)))*direct/d
        t=np.arange(il,dtype=F)/fs
        late=np.zeros(il,F)
        for freq,t60,e in [(488,rt,1.),(2080,.756*rt,.878),(9400,.483*rt,.718)]:
            random=rng.standard_normal(size=il,dtype=F)
            wave=filter_at(random,freq,'lowpass')*np.exp(-6.91*t/t60)*smooth((t-.034)/.091)
            late+=e*unit(wave)
        ir[:,j]=.385*unit(filter_at(ir[:,j],7410,'lowpass'))+.904*unit(late)
    return ir

def render():
    music=np.zeros((count,2),F)
    chapel=impulse(22,67,4.84)
    nave=impulse(49,145,7.36)
    for start,stop,r,gain,notes in sections:
        lines=notes.strip().splitlines()
        dur=(stop-start)/len(lines)
        length=sample(stop-start+1.)
        bus=np.zeros((length,2),F)
        for i in range(4):
            ev=[]
            for k,line in enumerate(lines):phrase(line.split('|')[i],dur,k*dur,ev)
            for event in ev:
                reg=register[r][i]
                for voice in reg:
                    levels=[.91,.63,.554,.782]
                    swell=.899+.112*np.sin(np.pi*event[0]/(stop-start))
                    vol=levels[i]*swell/np.sqrt(1.+(len(reg)-1)*.628)
                    tones(bus,event,float(vol),voice,[-.209,.188,.126,-.062][i])
        # Scale without flattening the differences between phrases.
        dry=filter_at(bus,34,'highpass')
        ir=nave if r in ['ranks','vault'] else chapel
        dust=signal.oaconvolve(.62*dry+.38*dry[:,::-1],ir,axes=0)
        field=.94 if r=='air' else 1.076
        mix=field*dust[:len(dust)-1]
        mix[:len(dry)]+=(.932 if r=='air' else .782)*dry
        mix=filter_at(mix,8780 if r!='air' else 5450,'lowpass')
        power=np.sqrt(np.mean(mix[:length]**2))
        i=sample(start)
        available=min(len(mix),count-i)
        music[i:i+available]+=.092*gain*mix[:available]/power
        print(f'Organ {r} {start}-{stop}, peak {abs(mix).max()/power:.2f}',flush=True)
    return music

sources={
 'score/vitus.ogg':'aba3d358b12bee21f669e66e334a09c18ae73dc9b51dc5786c6b5bdfde4f57b8',
 'score/fiore.ogg':'00cfd20da7954685f25c8c9328ad1364e47f450db7ec2ecde80322e9f550907f',
 'reportage/ot2.ogg':'b55e75302424f61c1657e45c2cd05a1a66b516d3e0a0588716e6b040a11d6396'
}
def field(mix,path,from_s,at,length,level,rise,fade,top=9300,bottom=58):
    source=study/path
    assert hashlib.sha256(source.read_bytes()).hexdigest()==sources[path]
    data=sp.check_output(['ffmpeg','-v','error','-ss',str(from_s),'-i',str(source),'-t',str(length),'-vn','-map','0:a:0','-ar',str(fs),'-ac','2','-f','f32le','-'])
    field=filter_at(filter_at(np.frombuffer(data,dtype='<f4').reshape(-1,2),bottom,'highpass'),top,'lowpass')
    t=np.arange(len(field),dtype=F)/fs
    fadein=smooth(t/rise)*smooth((len(field)/fs-t)/fade)
    power=np.sqrt(np.mean(field*field))
    mix[sample(at):sample(at)+len(t)]+=field*(fadein*float(10**(level/20)/power))[:,None]

def compose(music):
    mix=np.zeros_like(music)
    field(mix,'score/vitus.ogg',1.93,0,16.13,-24.8,1.84,9.21,4930)
    field(mix,'score/vitus.ogg',117,80.1,17.3,-30.5,2.82,4.3,4670)
    field(mix,'reportage/ot2.ogg',24,100.38,9.31,-31.6,1.61,2.34,3950,133)
    field(mix,'score/fiore.ogg',0,276.74,20.08,-23.9,1.94,3.4,7256)
    field(mix,'score/vitus.ogg',218.73,345.65,37.83,-26.4,6.62,3.24,5952)
    indices=np.arange(count,dtype=F)/fs
    fader=contour(indices,[(0,0),(6,.39),(11,.843),(16,.96),(74,.96),(83,.72),(93,.82),
     (100,1),(102,.799),(108,.799),(121,.95),(139,1.11),(148,1.01),(160,.88),(191,1.013),
     (203,1.),(227,1.082),(244,.976),(274,.73),(276,.526),(280,0),(292,.84),(297,1.),
     (327,.973),(343,1.),(350,.81),(361,.99),(372,1),(381,.42),(384,.0)])
    mix+=fader[:,None]*music
    # Subtle dynamic compression above the loudest combinations of
    # stops only. Filter subsonic content and leave a true-peak margin.
    stereo=filter_at(mix,28,'highpass')
    L=1.235
    stereo=np.tanh(L*stereo)
    print('Peak',float(abs(stereo).max()),'RMS',np.std(stereo,axis=0))
    assert np.isfinite(stereo).all() and len(stereo)==count
    wavfile.write(out/'score.wav',fs,stereo)
if __name__=='__main__':
    compose(render())

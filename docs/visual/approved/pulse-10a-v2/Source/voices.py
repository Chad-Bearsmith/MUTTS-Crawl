"""MUTTS Crawl audio 10a v2. Small original synth, 32 kHz stereo.
Times are in seconds, pitch is in MIDI semitones. No samples or runtime dependencies.
"""
import numpy as np
from scipy import signal
from scipy.io import wavfile
from pathlib import Path

SR=32000
OUT=Path(__file__).resolve().parents[1] / 'Effects'
NAMES=['Selection','Confirm','Back','Impact','Defend','Recovery']
tau=2*np.pi

def at(sec):return int(round(SR*sec))
def time(d):return np.arange(at(d))/SR
def edge(t,d,a,r):
    return np.sin(1.5708*np.clip(t/a,0,1))**2 * np.sin(1.5708*np.clip((d-1/SR-t)/r,0,1))**2

def partials(p,f,w):
    # A short single-cycle sample, reconstructed with an upper harmonic limit.
    x=np.zeros_like(p)
    for h,v in enumerate(w,1):
        if h*f>10200:break
        x+=v*np.sin(h*p)
    return x

def note(d,key,voice,dec=0,attack=.001,tail=.009,tick=1/120,vib=0):
    t=time(d)
    if np.isscalar(key):n=np.full_like(t,key)
    else:
        steps=np.asarray(key)
        n=steps[np.minimum(len(steps)-1,(t/tick).astype(int))]
    f=440*2**((n-69+vib*np.sin(2*np.pi*7*t))/12)
    p=tau*np.cumsum(f)/SR
    if voice=='hollow':
        x=partials(p,max(f),[.95,.16,.34,.04,.08,.018,.04])
        x+=.29*np.sin(2*p+.35)*np.exp(-t*96)
    elif voice=='glass':
        # Bright mallet attack decays to an almost pure, slightly beating tone.
        x=np.sin(p+.94*np.sin(p*2.002)*np.exp(-t*33))+.23*np.sin(2.009*p)*np.exp(-t*13)
        x+=.14*np.sin(3.991*p)*np.exp(-t*26)+.15*np.sin(p*1.009)
    elif voice=='coin':
        x=np.sin(p+.66*np.sin(2.506*p)*np.exp(-t*18))+.37*np.sin(p*1.503)+.19*np.sin(2.005*p)
    elif voice in ('square','thin','triangle'):
        if voice=='triangle':weights=[(-1)**((k-1)//2)/(k*k) if k%2 else 0 for k in range(1,25)]
        else:
            duty=.5 if voice=='square' else .25
            weights=[np.sin(np.pi*k*duty)/k for k in range(1,27)]
        x=partials(p,max(f),weights)
    elif voice=='knock':
        x=np.sin(p+.96*np.sin(p*2.3)*np.exp(-t*36))+.53*np.sin(1.992*p)+.27*np.sin(3.07*p)
    else:raise ValueError(voice)
    return x*np.exp(-t*dec)*edge(t,d,attack,tail)

def grit(d,rates,band,dec,seed,a=.0005,r=.006):
    # A stepped noise register, changing its clock on each tracker tick.
    t=time(d)
    rate=np.asarray(rates)[np.minimum((t*120).astype(int),len(rates)-1)]
    idx=np.floor(np.cumsum(rate)/SR).astype(int)
    y=np.random.default_rng(seed).choice([-1.,1.],idx[-1]+1)[idx]
    filt=signal.butter(2,band,btype='bandpass',fs=SR,output='sos')
    x=signal.sosfilt(filt,y)
    return x/max(.3,np.std(x))*np.exp(-t*dec)*edge(t,d,a,r)

def level(x):
    # Bright short sounds can mask a whole phrase. Set loudness on the strongest 65 ms.
    w=signal.sosfilt(signal.butter(2,125,'highpass',fs=SR,output='sos'),x,axis=0)
    w+=.48*signal.sosfilt(signal.butter(1,1550,'highpass',fs=SR,output='sos'),w,axis=0)
    q=np.r_[0,np.cumsum((w**2).mean(axis=1))]
    width=min(len(x),at(.065))
    return 10*np.log10(max((q[width:]-q[:-width])/width)+1e-15)

class Sound:
    def __init__(self,d):
        self.x=np.zeros((at(d),2))
    def put(self,start,w,amp=1,pan=0):
        i=at(start)
        assert len(w)+i<=len(self.x)
        self.x[i:i+len(w)]+=amp*w[:,None]*np.sqrt([1-pan,1+pan])
    def tone(self,start,d,key,shape,amp=1,dec=0,pan=0,**kw):
        self.put(start,note(d,key,shape,dec,**kw),amp,pan)
    def echo(self,dt,weight):
        source=self.x.copy()
        for j,g in enumerate(weight,1):
            k=at(dt*j)
            self.x[k:]+=g*source[:-k,::(-1 if j%2 else 1)]
    def render(self,bank,i,db):
        x=self.x
        if bank=='B':
            # Restrained quantization on the loud part of the note, before the release.
            x=x/np.max(abs(x))
            x=.68*x+.32*np.round(x*31)/31
        x=signal.sosfilt(signal.butter(2,65,btype='highpass',fs=SR,output='sos'),x,axis=0)
        x=signal.sosfilt(signal.butter(2,7100 if bank=='A' else 6200,fs=SR,output='sos'),x,axis=0)
        x*=edge(time(len(x)/SR),len(x)/SR,.0004,.012)[:,None]
        x*=10**((db-level(x))/20)
        if np.max(abs(x))>.62:
            x=.78*np.tanh(x/.78)
            x*=10**((db-level(x))/20)
        peak=np.max(abs(x))
        assert peak<.93,peak
        folder=OUT/bank
        folder.mkdir(parents=True,exist_ok=True)
        name=f'{i+1:02d}-{NAMES[i]}'
        print(bank,name,round(len(x)/SR,3),'peak',round(20*np.log10(peak),1),'level',round(level(x),1))
        wavfile.write(folder/(name+'.wav'),SR,np.rint(x*32767).astype(np.int16))

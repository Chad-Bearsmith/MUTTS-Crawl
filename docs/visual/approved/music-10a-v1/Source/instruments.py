# MUTTS Crawl • Batch 10a v1 • all oscillators, noise and rooms synthesized here
import numpy as np
from scipy import signal
from scipy.io import wavfile
rng=np.random.default_rng(48273)
S=32000

pi=np.pi
tau=2*pi
def tt(sec): return np.arange(int(round(sec*S)))/S
def noise(t,lo,hi):
    x=signal.sosfilt(signal.butter(2,[lo,hi],btype='band',fs=S,output='sos'),rng.normal(size=t.shape))
    return x/(np.std(x)+1e-9)
def att(t,sec):return np.sin(pi*.5*np.minimum(1,t/sec))**2
def gate(t,d,a,r):return att(t,a)*att(np.maximum(d+r-t,0),r)
def freq(name):
    pitch={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
    return 440*2**((12*(int(name[-1])+1)+pitch[name[0]]+name.count('#')-name.count('b')-69)/12)
def timbre(voice,f,d):
    rel={'fl':.095,'bow':.22,'bass':.088,'harp':.28,'bell':.4}[voice]
    t=tt(d+rel)
    v=rng.random()
    p=tau*f*t
    if voice=='fl':
        wind=noise(t,800,4600)
        drift=(.0038*np.sin(tau*(4.8+.35*v)*t)*att(t,.305)+.0008*np.sin(tau*1.45*t+3*v)-.013*np.exp(-t/.018))
        p=tau*f*np.cumsum(1+drift)/S
        x=.88*np.sin(p)+.242*np.sin(2*p+.34)+.148*np.sin(3*p+.41)+.049*np.sin(4*p-.3)+.032*np.sin(5*p)
        x+=np.exp(-25*t)*(.095*wind+.22*np.sin(3*p))+.024*wind
        return gate(t,d,.033,.095)*x*(.93+.06*np.sin(31*t+.6)*att(t,.26)+.105*np.exp(-9*t))
    if voice=='bow':
        y=0
        for k in range(2):
            ph=tau*rng.random()
            p=tau*f*np.cumsum(1+(2*k-1)*.0022+.00165*np.sin(tau*(4.4+v)*t+ph))/S+ph
            for h in range(1,10):
                y+=.50*h**(-1.25)*np.sin(h*p+.2*h)
        return gate(t,d,min(.18,d*.43),rel)*y*(.89+.1*np.sin(5*t))
    if voice=='bass':
        p+=.38*(1-np.exp(-t*75))
        x=np.sin(p)+.4*np.sin(2*p+.05)+.22*np.sin(3*p)*np.exp(-9*t)+.12*np.sin(4*p)*np.exp(-12*t)
        return gate(t,d,.012,rel)*np.exp(-2.0*t)*x
    if voice=='harp':
        y=0
        for k,a in enumerate([.94,.56,.25,.14,.16,.095,.051,.04],1):
            y+=a*np.exp(-t*(2.45+1.4*k))*np.sin(k*p*(1+.000028*k*k)-.22*k)
        return gate(t,d,.003,rel)*(y+.061*np.exp(-85*t)*noise(t,900,4400))
    if voice=='bell':
        return gate(t,d,.003,rel)*sum(a*np.exp(-t*dec)*np.sin(p*r) for a,dec,r in [(1,2.9,1),(.27,4.2,2.004),(.23,6,3.03),(.14,7,5.24),(.095,18,6.8)] if f*r<12500)
def place(buf,start,x,amp,pan):
    i=round(start*S)%len(buf)
    stereo=x[:,None]*np.sqrt([1-pan,1+pan])*amp
    room=min(len(x),len(buf)-i)
    buf[i:i+room]+=stereo[:room]
    if room<len(x):buf[:len(x)-room]+=stereo[room:]
def space(x,rt,wet):
    out=x.copy()
    for ch in range(2):
        t=tt(rt)
        ir=noise(t,290,5300)*np.exp(-6.8*t/rt)*att(t,.051)
        ir[:int(.017*S)]=0
        ir/=np.linalg.norm(ir)
        z=signal.fftconvolve(x[:,ch]*.7+x[:,1-ch]*.3,ir)
        out[:,ch]+=wet*z[:len(x)]
        out[:len(ir)-1,ch]+=wet*z[len(x):]
    return out
def master(x):
    z=signal.sosfilt(signal.butter(2,44,'highpass',fs=S,output='sos'),np.r_[x[-S:],x],axis=0)[-len(x):]
    return np.tanh(z*1.72)
def write(name,x):
    print(name, len(x)/S, 'seconds', 'peak',round(np.max(abs(x)),3),'rms',round(np.std(x),3))
    wavfile.write(name+'.wav',S,np.rint(x*32767).clip(-32768,32767).astype(np.int16))

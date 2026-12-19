"""Small score player for MUTTS Crawl 10b. One step is an eighth-note.
The common voices, virtual room, and circular release handling come from 10a.
"""
from instruments import *
from pathlib import Path
OUT=Path(__file__).resolve().parent.parent/'Music'
OUT.mkdir(exist_ok=True)

def sound(name,f,d):
    if name in ('bow','fl','harp','bass','bell'):
        return timbre(name,f,d)
    rel={'horn':.092,'reed':.091,'short':.069,'pluck':.08,'mallet':.3,
         'tower':.85,'viola':.18,'air':.38,'wire':.15}
    r=rel[name]
    t=tt(d+r)
    p=tau*f*t
    if name=='reed':
        p=tau*f*np.cumsum(1-.008*np.exp(-t/.021)+.0022*att(t,.22)*np.sin(31*t))/S
        x=np.sin(p)+.39*np.sin(3*p+.1)+.096*np.sin(2*p)+.15*np.sin(5*p-.65)+.04*np.sin(7*p)
        return gate(t,d,.028,r)*(.84+.17*np.exp(-t*13))*x
    if name=='horn':
        # The battle horn, played legato at a lower dynamic.
        y=0
        for k in (-1,1):
            ph=tau*f*((1+k*.00195)*t-.00044*(1-np.exp(-52*t)))
            env=.56+.38*att(t,.052)-.218*att(t,.19)
            y+=.5*sum(np.sin(h*ph)*lev*env**(h*.65) for h,lev in enumerate([0,1,.695,.5,.34,.21,.131,.062,.052,.025]))
        return gate(t,d,.023,r)*(.89+.12*np.exp(-t*11))*y
    if name=='short':
        p-=.14*(1-np.exp(-19*t))
        y=sum(np.sin(k*p)/k**.93 for k in range(1,min(12,int(8500/f)+1)))
        return gate(t,d,.012,r)*np.exp(-t*6.1)*y
    if name=='pluck':
        # Rounded octave reinforcement keeps the bass audible in mono.
        p+=.32*(1-np.exp(-85*t))
        y=np.sin(p+(.2+.63*np.exp(-t*36))*np.sin(2*p))+.46*np.sin(2*p)+.26*np.sin(3*p)
        return gate(t,d,.007,r)*np.exp(-t*2.05)*np.tanh(1.35*y)
    if name=='mallet':
        y=np.sin(p+.79*np.exp(-t*24)*np.sin(2.015*p))+.22*np.sin(p*2.005)+.18*np.sin(p*3.02)*np.exp(-t*19)
        return y*gate(t,d,.003,r)*np.exp(-3.65*t)
    if name=='tower':
        # A rich strike, a longer nominal, and a quiet hum an octave down.
        y=sum(a*np.sin(h*p)*np.exp(-t*speed) for h,a,speed in [
             (.5,.32,1.54),(1,.76,1.1),(1.004,.3,1.5),(2.005,.48,2.2),
             (2.992,.2,2.74),(4.015,.15,4.1),(5.31,.1,6.1),(7.3,.05,11)])
        return gate(t,d,.006,r)*y
    if name=='air':
        q=tau*f*np.cumsum(1+.0028*np.sin(29*t+.3)+.0017*np.cos(16*t))/S
        y=.7*np.sin(q)+.26*np.sin(2*q)+.19*np.sin(2.991*q)+.05*np.sin(5*q)
        return gate(t,d,min(.36,d*.4),r)*y
    if name=='viola':
        q=tau*f*np.cumsum(1+.0034*np.sin(tau*5.15*t)*att(t,.17)-.009*np.exp(-36*t))/S
        y=sum(a*np.sin(h*q+.21*h) for h,a in enumerate([0,.86,.47,.39,.18,.21,.075,.051,.039,.027]))
        y+=.086*noise(t,1200,3900)*np.exp(-t*16)
        return gate(t,d,.064,r)*y*(.96+.065*np.sin(29*t)*att(t,.24))
    if name=='wire':
        y=sum(a*np.sin(k*p*(1+.000063*k*k))*np.exp(-t*speed) for k,a,speed in [
              (1,.8,4.2),(2,.49,6.6),(3,.4,7.1),(4,.31,8.5),(5,.11,13),(7,.074,28)])
        return gate(t,d,.002,r)*(y+.071*noise(t,1700,5300)*np.exp(-t*62))

def drum(kind,f):
    d={'thum':.37,'tap':.25,'brush':.18,'ride':.42,'snare':.31,'tom':.48,'rim':.2,'bronze':.42}[kind]
    t=tt(d)
    if kind=='thum':
        x=(np.sin(tau*(94*t+1.56*(1-np.exp(-44*t))))+.36*np.sin(tau*187*t))*np.exp(-16*t)+noise(t,400,1950)*.22*np.exp(-63*t)
    if kind=='tap':
        x=(np.sin(tau*564*t)+.78*np.sin(tau*849*t)+.34*np.sin(tau*1221*t))*np.exp(-58*t)+.53*noise(t,580,4400)*np.exp(-84*t)
    if kind in ('brush','ride'):
        x=noise(t,4500,9600)*att(t,.011)*np.exp((-28 if kind=='brush' else -9)*t)
    if kind=='snare':
        x=(np.sin(tau*189*t)+.57*np.sin(tau*300*t))*np.exp(-25*t)
        x+=.57*noise(t,1270,7850)*np.exp(-19*t)+.26*noise(t,410,2100)*np.exp(-14*t)
    if kind=='tom':
        p=tau*(f*t+.63*(1-np.exp(-37*t)))
        x=(np.sin(p)+.5*np.sin(1.58*p)+.12*np.sin(2.31*p))*np.exp(-11*t)+.17*noise(t,700,3700)*np.exp(-57*t)
    if kind=='rim':
        x=(np.sin(tau*f*t)+.54*np.sin(tau*f*1.52*t))*np.exp(-44*t)+.33*noise(t,1200,4900)*np.exp(-59*t)
    if kind=='bronze':
        x=(np.sin(tau*f*t)+.61*np.sin(tau*f*2.15*t)+.24*np.sin(tau*f*3.57*t))*np.exp(-14*t)+.27*noise(t,2900,7300)*np.exp(-51*t)
    return x*gate(t,d*.72,.0014,d*.28)

def octv(k,n):
    return k[:-1]+str(int(k[-1])+n)

class Song:
    def __init__(self,bpm,beats,bars,seed):
        rng.bit_generator.state=np.random.default_rng(seed).bit_generator.state
        self.step=30/bpm
        self.bar=beats*2
        self.bars=bars
        n=int(round(bars*self.step*self.bar*S))
        self.parts={k:np.zeros((n,2)) for k in ['tune','answer','strings','figures','bass','kit']}

    def note(self,b,i,v,k,d,a,pan=0,group='figures'):
        start=(self.bar*b+i)*self.step+rng.uniform(-.003,.003)
        wave=sound(v,freq(k),self.step*d)
        place(self.parts[group],start,wave,a*rng.uniform(.968,1.032),pan)

    def melody(self,b,phrase,v,a,pan=0,group='tune',shift=0,leg=.915):
        # e.g. 'D5:2 E5 - F#5:4'. Silence consumes time like any other note.
        pos=0
        for token in phrase.split():
            k,_,num=token.partition(':')
            d=float(num or 1)
            if k!='-':
                g=1 if pos in (0,self.bar/2) else .956
                if d<1:g*=.83
                self.note(b,pos,v,octv(k,shift),min(d*leg,d-.033),a*g,pan,group)
            pos+=d
        assert pos==self.bar,(b,phrase,pos)

    def hit(self,b,i,kind,a,pan=0,hz=135):
        place(self.parts['kit'],(b*self.bar+i)*self.step+.002,drum(kind,hz),a,pan)

    def pad(self,b,c,a,length=None,delay=0,v='bow'):
        for k,p in zip(c,[-.54,.38,.18,-.24]):
            self.note(b,delay,v,k,(length or self.bar)-.23,a,p,'strings')

    def finish(self,title,volume,echo,room,dry):
        g=self.parts
        for k,x in g.items():print(k,round(np.std(x),4),end='  ')
        print()
        body=g['tune']+g['answer']+g['strings']+g['figures']
        for k,beats,gain in echo:
            body+=gain*np.roll(g[k][:,::-1],round(beats*self.step*S),axis=0)
        mix=space(body+.25*g['kit'],*room)+dry[0]*g['bass']+dry[1]*g['kit']
        write(str(OUT/title),master(mix)*volume)

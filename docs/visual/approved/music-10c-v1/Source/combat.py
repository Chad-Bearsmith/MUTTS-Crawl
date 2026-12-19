"""10a combat voices and percussion. Return individual hits for the new score."""
from instruments import *

def voice(v,f,d):
    if v in ['bell','bow','harp','fl']:return timbre(v,f,d)
    rel=.044 if v=='low' else .069
    t=tt(d+rel)
    if v=='low':
        ph=tau*f*t+.19*(1-np.exp(-t*85))
        # quick FM attack, rounded sustain, audible second harmonic
        y=np.sin(ph+(.26+1.44*np.exp(-29*t))*np.sin(2*ph))+.52*np.sin(2*ph)+.268*np.sin(3*ph)
        y+=np.exp(-51*t)*(.18*noise(t,650,2440)+.24*np.sin(6*ph))
        return gate(t,d,.004,rel)*np.exp(-t*2.0)*np.tanh(y*1.3)*1.15
    if v=='spicc':
        p=tau*f*t-.14*(1-np.exp(-19*t))
        y=sum(np.sin(k*p)/k**.93 for k in range(1,min(12,int(8500/f)+1)))
        return gate(t,d,.012,rel)*np.exp(-t*6.1)*y
    if v=='brass':
        # Two short horn samples slightly apart in pitch. Brilliance blooms and settles.
        out=0
        for k in [-1,1]:
            ph=tau*f*((1+k*.0021)*t-.000405*(1-np.exp(-60*t)))
            env=.65+.32*att(t,.031)-.23*att(t,.15)
            out+=.5*sum(np.sin(h*ph)*lev*env**(h*.65) for h,lev in enumerate([0,1,.756,.537,.42,.32,.154,.09,.075,.047]))
        return gate(t,d,.014,rel)*(.86+.14*np.exp(-t*11))*out
    # A narrow pulse with a second, softer saw voice below the lead.
    drift=.0035*att(t,.196)*np.sin(tau*5.7*t)+.0026*np.exp(-20*t)
    ph=tau*f*np.cumsum(1+drift)/S
    a=sum((np.sin(k*pi*.335)/k)*np.cos(k*ph) for k in range(1,min(12,int(8700/f)+1)))
    b=np.sin(.4992*ph)+.28*np.sin(1.4976*ph)+.31*np.sin(.9984*ph)
    return gate(t,d,.009,rel)*(a+.32*b)*(.89+.11*np.exp(-t*14))
def drum(kind,tune=135):
    d={'crash':1.04,'hat':.108,'open':.29,'kick':.314,'snare':.257,'tom':.37}[kind]
    t=tt(d)
    if kind=='kick':
        ph=tau*(56*t+1.77*(1-np.exp(-57*t)))
        y=(np.sin(ph)+.26*np.sin(2*ph)*np.exp(-22*t))*np.exp(-15*t)
        y+=.34*noise(t,1300,4100)*np.exp(-144*t)
    elif kind=='snare':
        ph=tau*(188*t+.276*(1-np.exp(-68*t)))
        y=(np.sin(ph)+.63*np.sin(1.515*ph))*np.exp(-26*t)
        y+=.48*noise(t,1100,7240)*np.exp(-19*t)+.22*noise(t,410,2100)*np.exp(-16*t)
    elif kind=='tom':
        p=tau*(tune*t+.62*(1-np.exp(-31*t)))
        y=(np.sin(p)+.41*np.sin(1.58*p))*np.exp(-13*t)+.17*noise(t,700,3700)*np.exp(-57*t)
    else:
        y=noise(t,5100,10500)+.26*noise(t,2220,6530)
        if kind=='crash':y=y+.45*noise(t,3600,7800)
        y*=np.exp(-t*4.9/d)
    sig=np.tanh(y*1.22)*gate(t,d*.74,.00085,d*.26)
    return sig

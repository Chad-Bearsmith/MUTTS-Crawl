# Steel on the Water • D minor, 4/4, quarter = 150. Each grid step is one sixteenth.
from instruments import *
import re
rng.bit_generator.state=np.random.default_rng(16085).bit_generator.state
n=512*(S//10)
g={name:np.zeros((n,2)) for name in ('low','horn','lead','strings','pizz','drums','air')}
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
def note(v,at,key,d,level,pan=0):
    section={'spicc':'strings','bow':'strings','brass':'horn','fl':'lead','harp':'pizz','bell':'pizz'}.get(v,v)
    place(g[section],at*.1+rng.uniform(-.002,.002),voice(v,freq(key),d*.1),level*rng.uniform(.963,1.037),pan)
def drum(at,kind,level,pan=0,tune=135):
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
    place(g['air' if kind in ('hat','crash','open') else 'drums'],at*.1,sig,level,pan)
def line(bar,v,code,lev,pan=0):
    for item in code.split():
        i,key,d=re.fullmatch(r'([.0-9]+)([A-G][#b]?\d)/([.0-9]+)',item).groups()
        level=lev*(.84 if float(d)<2 else 1)*min(1.08,(500/freq(key))**.23)
        note(v,16*bar+float(i),key,float(d),level,pan)
# Bass root, fifth, octave, three voices and an upper color.
harmony={
 'd':'D2 A2 D3 F3 A3 D4 E4','c':'C2 G2 C3 E3 G3 C4 D4','b':'Bb1 F2 Bb2 F3 Bb3 D4 A4',
 'a':'A1 E2 A2 E3 A3 C#4 G4','g':'G1 D2 G2 G3 Bb3 D4 F4','f':'F2 C3 F3 F3 A3 C4 G4',
 'e':'E2 Bb2 E3 G3 Bb3 D4 E4','ca':'A1 E2 A2 G3 A3 D4 E4','m':'A1 E2 A2 E3 A3 C4 G4',
 'db':'D2 A2 D3 F3 Bb3 D4 F4','cs':'C#2 G2 C#3 E3 G3 C#4 Bb4','ab':'Ab1 Eb2 Ab2 Eb3 Ab3 C4 G4',
 'eb':'Eb2 Bb2 Eb3 G3 Bb3 Eb4 F4','da':'A1 E2 A2 F3 A3 D4 F4','b7':'Bb1 F2 Bb2 F3 Ab3 D4 F4'
}
plan='d db c a   d b f c   g d e a   b c m d   g c f a   d c b a   d b g c   b g da a'.split()
def hit(at,cc,length,level):
    for tone,pan in zip(cc[:3],[-.44,.28,.48]):
        note('brass',at,tone,length,level,pan)
for b,ch in enumerate(plan):
    s=b*16
    root,fifth,octave,*c=harmony[ch].split()
    split=b in [3,11,19,23,31]
    fill=b in [3,7,11,15,19,23,27,31]
    bridge=12<=b<20
    breakbar=20<=b<24
    intro=b<4
    # Articulate the downbeat, then push against the snare in syncopation.
    rhythm=[(0,0,2.35),(3,2,1.45),(6,0,1.38),(8,0,1.65),(10,1,1.18),(11.8,2,1.26),(14,1,1.48)]
    if b%2:rhythm=[(0,0,2.65),(3,1,1.6),(5.9,2,1.62),(8,0,2.38),(11,1,.78),(12,2,1.37),(14,0,1.58)]
    if bridge:rhythm=[(0,0,3.61),(4,1,1.59),(6,2,1.6),(8,0,3.51),(12,1,1.58),(14,2,1.55)]
    if breakbar: rhythm=[(0,0,4.5),(6,2,1.53),(8,0,2.45),(12,1,1.42),(14,0,1.48)]
    for i,k,l in rhythm:
        if split and i>=10:continue
        note('low',s+i,[root,fifth,octave][k],l,.166 if k==0 else .127)
    if split:
        for i,key in enumerate(['A2','G2','E2','C#2']):
            note('low',s+10+i*1.5,key,1.19,.131)
    # Violins and violas hand off the ostinato.
    pattern=[0,1,2,1,3,2,1,2] if b%2==0 else [0,1,2,3,2,1,2,1]
    if bridge or (24<=b<28):
        for k,pan in enumerate([-.56,.16,.56]):
            note('bow',s,c[k],14.86,.046 if bridge else .036,pan)
    if not bridge:
        for i,k in enumerate(pattern):
            if split and i>=6: continue
            if b==20 and i<3: continue
            lvl=(.074 if i%2==0 else .052)*(.72 if 4<=b<=11 else 1)
            note('harp' if breakbar else 'spicc',s+2*i,c[k],1.29,lvl,-.48 if i%2 else .42)
    if intro or b in [24,25,27,28,31]:
        for x,d in [(0,1.94),(3,1.28),(6,1.7),(10,1.42)]:
            if x==10 and split:continue
            hit(s+x,c,d,.067 if intro else .048)
    elif not (breakbar or bridge):
        for x in ([0,6] if b%2==0 else [3,8]):hit(s+x,c,1.96,.049)
    if bridge and b not in [15,19]:
        for i,k in enumerate([0,2,1,3]):note('harp',s+4*i,c[k],2.2,.072,-.35)
    if b in [0,4,12,16,24,28]:
        drum(s,'crash',.088,.47)
    for i in ([0,6,10] if not b%2 else [0,3,8,10]):
        if breakbar and i>0:continue
        drum(s+i,'kick',.188 if i==0 else .157)
    if not breakbar:
        drum(s+4,'snare',.151,-.056)
        if not fill: drum(s+12,'snare',.151,-.08)
        if b%4==2:drum(s+11,'snare',.038,.09)
        if b%4==0:drum(s+15,'snare',.033,.09)
        for i in range(0,13 if fill else 16,2):
            drum(s+i,'open' if i==14 and b%2 else 'hat',.041 if i%4 else .025,.33)
    else:
        drum(s+8,'snare',.119,-.08)
        for i in [2,6,10,14]:drum(s+i,'hat',.024,.22)
    if fill:
        for idx,(i,pitch) in enumerate([(11,192),(12,170),(14,137),(15,102)]):
            drum(s+i,'tom',.128 if idx else .098,.36-idx*.24,pitch)
        if split:drum(s+13,'snare',.087)
# Intro on the horns. The same four pitches as Bellwater with F natural.
for b,notes in enumerate([
'0D4/2.4 3E4/2.1 6F4/3.3 10A4/4.5',
'0Bb4/2.28 3A4/2.2 6F4/3.1 10D4/2.05 13F4/1.91',
'0E4/2.11 3G4/2.2 6C5/3.19 10Bb4/2.15 13G4/1.72',
'0A4/4.7 6E4/3.4 10C#4/1.41 12E4/1.34 14A4/1.47']):line(b,'brass',notes,.133)
hook=[
'0D5/2.5 3E5/1.85 6F5/3.14 10A5/4.65',
'0F5/2.7 3D5/2.1 6Bb4/3.28 10A4/1.52 12Bb4/1.39 14C5/1.3',
'0A4/3.38 4C5/1.55 6F5/4.21 11E5/1.16 13D5/2.25',
'0E5/6.35 8G4/1.63 10A4/1.59 12C5/1.62 14E5/1.41',
'0D5/2.42 3Bb4/2.17 6G4/3.19 10Bb4/2.1 13D5/1.7',
'0F5/2.32 3E5/2 6D5/4.7 12A4/2.09',
'0G4/2.4 3Bb4/2.33 6E5/3.32 10D5/1.8 12Bb4/1.4 14G4/1.3',
'0A4/2.5 3C#5/2.1 6E5/3.9 10G5/1.46 12E5/1.56 14C#5/1.35']
for i,p in enumerate(hook):
    line(i+4,'lead',p,.119,.042)
# Open out to the relative major for the middle eight, with a high answering bell.
for i,p in enumerate([
'0D5/5.42 6F5/1.38 8Bb5/4.79 13A5/2.34',
'0G5/5.41 6E5/1.35 8C5/3.5 12D5/1.63 14E5/1.34',
'0E5/3.69 4C5/1.57 6A4/4.9 12G4/1.48 14A4/1.43',
'0D5/6.3 8A4/2.33 11D5/1.69 13F5/2.21',
'0G5/5.77 6F5/1.49 8D5/2.98 11Bb4/1.69 13D5/2.21',
'0E5/3.51 4G5/1.49 6C6/4.18 11Bb5/1.69 13G5/2.08',
'0A5/4.98 6F5/3.1 10E5/1.53 12D5/1.53 14C5/1.49',
'0C#5/5.36 6E5/3.14 10A4/3.85']):
    line(i+12,'fl',p,.122,-.03)
    note('bell',(i+12)*16,['F5','G5','A5','D6','Bb5','C6','A5','E5'][i],4,.052,.46)
for i,p in enumerate(['0D4/3.15 4F4/2.05 7A4/4.51 13F4/1.85','0E4/3.53 4G4/2 7C5/4.31 13G4/2.13',
                       '0D4/3.19 4F4/2.1 7Bb4/4.8 13A4/1.97','0E4/1.64 2A4/1.57 4C#5/1.35 6E5/1.48 8A5/3.4']):
    line(i+20,'brass',p,.115,-.126)
    line(i+20,'bell',p,.051,.37)
# Reprise with octave doubling, then a turnaround on the dominant.
reprise=hook[:2]+[
'0G4/2.55 3Bb4/2.12 6D5/3.11 10F5/2.53 13G5/2.2',
'0E5/5.9 7C5/2.2 10G4/2.51 13C5/1.89',
'0D5/2.5 3F5/2.2 6Bb5/3.19 10A5/2.68 13F5/2.26',
'0G5/2.33 3F5/2.24 6D5/3.32 10Bb4/2.56 13D5/1.9',
'0F5/3.19 4A5/1.37 6D6/3.28 10A5/1.6 12F5/1.47 14D5/1.43',
'0E5/2.51 3G5/2.13 6A5/3.3 10G5/1.56 12E5/1.56 14C#5/1.23']
for i,p in enumerate(reprise):
    line(i+24,'lead',p,.12)
    line(i+24,'brass',re.sub('([A-G][#b]?)([456])/',lambda e:e[1]+str(int(e[2])-1)+'/',p),.064,-.18)
# Keep attacks dry and centered, give the melody a short dotted return.
mel=g['lead']+g['horn']
wet=space(mel+g['pizz']+g['strings']+.36*g['drums'],.87,.177)
mix=wet+.76*g['low']+.671*g['drums']+g['air']+.126*np.roll(mel[:,::-1],int(.3*S),axis=0)
for k,a in g.items():print(k,round(np.std(a),4))
write('../Music/02-Combat',master(mix)*.59)

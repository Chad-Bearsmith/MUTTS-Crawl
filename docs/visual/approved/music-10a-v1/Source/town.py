# The Ferryman's Morning — D major • 6/8 • dotted quarter = 80
from instruments import *
rng.bit_generator.state=np.random.default_rng(48273).bit_generator.state
n=60*S
groups={i:np.zeros((n,2)) for i in ['harp','fl','bow','bass','bell','kit']}
def note(v,at,key,dur,amp,pan=0):
    start=.25*at+rng.uniform(-.004,.004)
    tone=timbre(v,freq(key),dur*.25)
    place(groups[v],start,tone,amp*rng.uniform(.97,1.03),pan)
def kit(at,typ,amp,pan=0):
    t=tt(.38)
    if typ=='thum':
        wave=(np.sin(tau*(101*t+1.9*(1-np.exp(-40*t))))+.34*np.sin(tau*199*t))*np.exp(-17*t)+noise(t,400,1950)*.24*np.exp(-63*t)
    elif typ=='toc':
        wave=(np.sin(tau*564*t)+.78*np.sin(tau*849*t)+.34*np.sin(tau*1221*t))*np.exp(-58*t)+.53*noise(t,580,4400)*np.exp(-84*t)
    else: wave=noise(t,4650,9700)*att(t,.014)*np.exp(-27*t)
    place(groups['kit'],at*.25+.004,wave*gate(t,.29,.001,.09),amp,pan)
# bass on each dotted quarter, three inner voices, upper harp color
bars=[
'D2 A2 F#3 A3 D4 E4','C#2 E2 E3 A3 C#4 E4','B1 F#2 F#3 B3 D4 A4','A1 C#2 F#3 A3 C#4 E4',
'G2 D3 G3 B3 D4 F#4','F#2 A2 F#3 A3 D4 E4','E2 B2 E3 G3 B3 D4','A1 E2 G3 A3 C#4 E4',
'D2 A2 F#3 A3 D4 E4','C#2 E2 E3 A3 C#4 E4','B1 F#2 F#3 B3 D4 A4','A1 D2 F#3 A3 C4 D4',
'G2 D3 G3 B3 D4 F#4','Bb1 G2 G3 Bb3 D4 E4','A1 A2 F#3 A3 D4 E4','D2 A2 F#3 A3 D4 E4']
for b,row in enumerate(bars):
    bass,alt,*c=row.split()
    t=b*6
    note('bass',t,bass,2.34,.133)
    note('bass',t+3,alt,1.68,.092)
    if b in [2,6,10,12,14]: note('bass',t+5,alt,.64,.061)
    pat=([0,1,2,3,1,2],[0,2,1,3,2,1],[0,1,2,1,3,2],[0,2,1,2,3,1])[b%4]
    for i,k in enumerate(pat):
        cc=['E3','G3','C#4','E4'] if b==14 and i>=3 else c
        if b==15 and i>=3: continue
        note('harp',t+i+.019*(i%3),cc[k],1.52,[.077,.058,.063,.081,.049,.05][i],-.35+.085*k)
    for k in range(3):
        if b==14:
            note('bow',t,c[k],2.7,.043,[-.52,.42,.22][k])
            note('bow',t+3,['E3','G3','C#4'][k],2.8,.043,[-.52,.42,.22][k])
        else:
            note('bow',t,c[k],5.77 if b!=15 else 4.9,.034 if b<8 else .046,[-.52,.42,.22][k])
    if b>=4 and b!=15:
        kit(t,'thum',.066)
        kit(t+3,'toc',.033,.22)
        for i in (1,2,3,4,5):
            kit(t+i+.02,'sh',(.014 if i!=5 else .022)*(.58 if b<8 else 1),-.18)
        if b in [7,11]:kit(t+5.55,'toc',.016,.31)
mel=[
'0D5/1.85 2E5/.78 3F#5/1.85 5A5/.77',
'0E5/2.85 3C#5/.91 4B4/.82 5A4/.68',
'0B4/1.79 2D5/.89 3F#5/2.05 5E5/.77',
'0C#5/2.65 3A4/1.35',
'0B4/1.82 2A4/.76 3G4/1.65 5A4/.73',
'0D5/3.55 4F#5/.88 5D5/.66',
'0B4/1.8 2G4/.84 3E5/1.86 5D5/.84',
'0C#5/2.59 3A4/.97 4.84A4/.93',
'0D5/1.77 2E5/.83 3F#5/1.79 5A5/.8',
'0E5/1.85 2C#5/.78 3E5/.86 4F#5/.81 5G5/.77',
'0F#5/2.25 2.77A5/.25 3B5/1.74 5A5/.77',
'0F#5/1.73 2E5/.77 3D5/1.8 5C5/.77',
'0B4/1.78 2D5/.86 3G5/1.88 5A5/.69',
'0G5/1.71 2E5/.8 3D5/1.71 5Bb4/.77',
'0A4/1.6 2D5/.82 3E5/1.84 5C#5/.74',
'0D5/3.75 5A4/.7']
import re
for b,phrase in enumerate(mel):
    for item in phrase.split():
        i,key,d=re.fullmatch(r'([.0-9]+)([A-G][#b]?\d)/([.0-9]+)',item).groups()
        vol=.133 if i=='0' else .116 if i=='3' else .097
        if float(d)<.4:vol=.065
        note('fl',6*b+float(i),key,float(d),vol*(585/freq(key))**.28,-.045)
# Antiphonal celesta and a lower string answer
for at,key in [(0,'A5'),(3,'D6'),(6,'A5'),(21,'E5'),(22,'A5'),(23,'C#6'),(24,'B5'),
               (45,'E5'),(46,'G5'),(47,'A5'),(48,'D6'),(51,'A5'),(60,'D6'),(66,'C6'),(72,'B5'),
               (78,'Bb5'),(84,'A5'),(90,'F#5'),(91,'A5'),(92,'D6'),(93.5,'A5')]:
    note('bell',at,key,2.6,.046,.45)
for at,key,d in [(48,'A3',2.8),(51,'D4',2.8),(54,'C#4',2.8),(57,'A3',2.6),(60,'B3',2.8),
                 (63,'F#4',2.8),(66,'D4',2.8),(69,'A3',2.8),(72,'G3',2.8),(75,'B3',2.8),
                 (78,'Bb3',2.8),(81,'G3',2.8),(84,'A3',5.6),(90,'D4',3.7)]:
    note('bow',at,key,d,.055,.36)

# Middle section: the bell takes the tune from the whistle. Low woodwind answers.
def reed(at,key,dur,level,pan):
    d=dur*.25
    t=tt(d+.091)
    f=freq(key)
    ph=tau*f*np.cumsum(1-.008*np.exp(-t/.021)+.0022*att(t,.22)*np.sin(31*t))/S
    x=np.sin(ph)+.39*np.sin(3*ph+.1)+.096*np.sin(2*ph)+.15*np.sin(5*ph-.65)+.04*np.sin(7*ph)
    y=gate(t,d,.028,.091)*(.84+.17*np.exp(-t*13))*x
    place(groups['fl'],at*.25,y,level,pan)
def chime(at,key,dur,level,pan):
    note('bell',at,key,dur,level*.85,pan)
    note('harp',at,key,dur,level*.6,pan)
    note('bow',at,key,dur,level*.3,pan)
def phrase(b,text,voice,base,pan=0):
    for item in text.split():
        start,nn,len8=re.fullmatch(r'([.0-9]+)([A-G][#b]?\d)/([.0-9]+)',item).groups()
        onset=b*6+float(start)
        lev=base*(1 if start in ['0','3'] else .82)
        if voice=='reed':reed(onset,nn,float(len8),lev,pan)
        elif voice=='chime':chime(onset,nn,float(len8),lev,pan)
        else:note(voice,onset,nn,float(len8),lev,pan)
middle=[
'B1 F#2 F#3 B3 D4 F#4','F#2 C#3 A3 C#4 E4 F#4','G2 D3 G3 B3 D4 F#4','D2 A2 F#3 A3 D4 A4',
'E2 B2 G3 B3 D4 F#4','B1 F#2 F#3 B3 D4 F#4','G2 D3 G3 B3 D4 E4','A1 E2 G3 A3 C#4 E4',
'G2 D3 G3 B3 D4 A4','A2 E3 A3 C#4 E4 A4','F#2 C#3 A3 C#4 E4 F#4','B1 F#2 F#3 B3 D4 A4',
'E2 B2 G3 B3 D4 G4','C2 G2 E3 G3 C4 E4','A1 E2 E3 A3 D4 G4','A1 E2 G3 A3 C#4 E4']
bridge=[
'0F#5/2.2 3D5/1.3 5B4/.8','0C#5/2.6 3A4/1.5 5C#5/.7','0B4/1.72 2D5/.8 3A4/1.68 5G4/.8','0F#4/3.9 4A4/.8 5D5/.76',
'0E5/2.56 3G5/1.72 5F#5/.73','0D5/2.5 3B4/1.2 5D5/.72','0B4/1.68 2A4/.87 3G4/1.74 5B4/.81','0C#5/3.62 4E5/.8 5C#5/.72',
'0D5/1.7 2B4/.76 3G4/1.64 5B4/.78','0E5/2.2 3C#5/1.6 5E5/.7','0F#5/1.67 2E5/.84 3C#5/2.09','0D5/2.4 3B4/1.34 5A4/.71',
'0G4/1.76 2B4/.9 3E5/1.79 5F#5/.74','0G5/2.67 3E5/1.33 5C5/.8','0D5/2.7 3E5/1.68 5D5/.78','0C#5/2.3 3A4/.98 4.75A4/.95']
for b,row in enumerate(middle+bars[8:],16):
    at=b*6
    root,alt,*cc=row.split()
    note('bass',at,root,2.73,.123)
    if b!=31:
        note('bass',at+3,alt,2.07,.082)
    for k in range(3):
        if b==38:
            note('bow',at,cc[k],2.8,.042,[-.52,.44,.21][k])
            note('bow',at+3,['E3','G3','C#4'][k],2.8,.044,[-.52,.44,.21][k])
        else:
            note('bow',at,cc[k],5.72 if b!=31 else 3.1,.032 if b<24 else .044,[-.52,.44,.21][k])
    # Spare harp backing through the middle, then a rolling figure on the final refrain.
    for i,k in enumerate([0,1,3,2,1,2] if b%2 else [0,2,1,3,2,1]):
        if (b<20 and i in [2,4]) or (b in (31,39) and i>2):continue
        noteset=cc if b!=38 or i<3 else ['E3','G3','C#4','E4']
        note('harp',at+i+.014*(i%3),noteset[k],1.6,[.072,.06,.045,.065,.049,.048][i],-.31)
    if 16<=b<24:
        phrase(b,bridge[b-16],'chime',.114,.24)
        answer=['3F#4/1.72 5D4/.76','0E4/3.25','2G4/.76 3F#4/1.6 5E4/.69','0D4/2.26',
                '0B3/1.76 2D4/.72 3E4/1.9','0F#4/2.22 3D4/1.5','0G3/2.7 3B3/2','0E4/2.64']
        phrase(b,answer[b-16],'reed',.092,-.23)
    elif b<32:
        phrase(b,bridge[b-16],'reed',.101,-.17)
        if b in [24,25,26,27,28,29,30]:
            note('bell',at+3,['B5','A5','E5','F#5','G5','C6','A5'][b-24],1.96,.043,.42)
    else:
        phrase(b,mel[b-24],'fl',.116,-.06)
        harm=['0F#4/1.68 2G4/.77 3A4/1.8 5F#4/.66','0A4/2.35 3G4/2.56',
              '0D4/2.67 3F#4/1.65 5E4/.81','0D4/2.47 3A3/1.62 5C4/.72',
              '0D4/2.36 3B3/2.7','0Bb3/2.37 3G3/2.25','0F#4/2.5 3G4/1.63 5E4/.76','0F#4/3.28']
        phrase(b,harm[b-32],'reed',.063,.34)
    if 20<=b<=30 or 32<=b<=38:
        kit(at,'thum',.068)
        kit(at+3,'toc',.036,.24)
        for i in [1,2,3,4,5]:
            kit(at+i+.016,'sh',.014 if i!=5 else .024,-.23)
        if b in [23,27,30,35]:kit(at+5.5,'toc',.024,.23)
    if b in [24,28,32,36]:note('bell',at,'D6' if b!=28 else 'B5',2.32,.048,.42)
for offset,key in [(0,'D5'),(.8,'F#5'),(1.55,'A5'),(2.3,'D6'),(3.5,'A5')]:
    note('bell',39*6+offset,key,1.94,.043,.38)
# Dotted echoes and a bandlimited, circular room keep the end of the phrase alive over bar 1.
m=sum(groups.values())
m+=.13*np.roll(groups['fl'][:,::-1],int(.375*S),axis=0)+.052*np.roll(groups['fl'],int(.75*S),axis=0)
m+=.104*np.roll(groups['harp'][:,::-1],int(.25*S),axis=0)
music=master(space(m,1.34,.21))
write('../Music/01-Bellwater',music*.66)

"""Embers Under Stone • A minor • 4/4 • 100 BPM • 32 bars"""
from score import Song,octv
s=Song(100,4,32,5782)
voicings={
'Am':'A1 E2 E3 A3 C4 E4', 'G':'G2 D3 G3 B3 D4 G4',
'F':'F2 C3 F3 A3 C4 F4','Em':'E2 B2 G3 B3 E4 G4',
'Dm':'D2 A2 F3 A3 D4 F4','E':'E2 B2 G#3 B3 D4 E4',
'Bb':'Bb1 F2 F3 Bb3 D4 F4','C':'C2 G2 G3 C4 E4 G4',
'C/E':'E2 G2 G3 C4 E4 G4','G/B':'B1 D2 G3 B3 D4 G4',
'F/A':'A1 E2 F3 A3 C4 F4','Am/E':'E2 A2 A3 C4 E4 A4',
'Bm7b5':'B1 F2 A3 B3 D4 F4'
}
changes=('Am G F Em Dm Am/E Bb E   Am C F E Dm Bb Bm7b5 E '
         'F C/E Dm Am F/A G/B Am/E E   Am G F Em Dm Bb E Am').split()
home=[
'A3:2 B3 C4:2 E4:2 -','D4:3 B3:2 G3 A3 B3',
'C4:2 A3 F3:2 C4 F4 E4','B3:4 - B3 E4 G4',
'F4:2 E4 D4:2 A3 C4 D4','E4:3 C4:2 A3 -:2',
'Bb3:1.5 D4:0.5 F4 D4:2 Bb3 F3:2','G#3:3 B3:2 E4 -:2']
forge=[
'A4:2 B4 C5:2 E5:2 -','G5:2 E5 C5:2 G4 E4 G4',
'F4:3 A4:1.5 C5:0.5 F5:3','E5:3 B4 G#4:2 - B4',
'D5:1.5 C5:0.5 A4 D5:2 F5 E5 D5','Bb4:2 F4 Bb4:2 D5 F5:2',
'F5:2 D5 B4:2 A4 D5 F5','E5:5 - B4 G#4']
cool=[
'A4:3 C5:2 A4 G4 F4','G4:4 E4:2 -:2',
'D4:2 F4 A4 C5:2 D5:2','E5:4 C5:2 - A4',
'F4:2 G4 A4:2 C5 F5:2','D5:3 B4:2 A4 G4 D4',
'E4:2 A4 C5 E5:2 A4 C5','B4:3 G#4:2 E4 -:2']
returning=home[:4]+['D4:2 F4 A4:2 F4 E4 D4','Bb3:2 D4 F4:2 D4 Bb3 D4',
                    'E4:3 D4 B3:2 G#3:2','A3:5 -:3']
for b,(ch,line) in enumerate(zip(changes,home+forge+cool+returning,strict=True)):
    root,alt,*c=voicings[ch].split()
    lift=16<=b<24
    forge_on=8<=b<16 or b>=24
    if b<8:
        s.melody(b,line,'viola',.107,.067,leg=.855)
    elif b<16:
        s.melody(b,line,'reed',.113,.06)
        s.melody(b,line,'horn',.058,-.19,'answer',shift=-1,leg=.76)
    elif b<24:
        s.melody(b,line,'fl',.116,-.066)
        if b%2:
            replies=['-:4 G3 C4 E4:2','-:4 A3:2 E4:2','-:3 D4 G4:2 B4:2','-:2 B3 E4 G#4:2 B4:2']
            s.melody(b,replies[(b-17)//2],'viola',.068,.21,'answer')
    else:
        s.melody(b,line,'horn',.118,-.12)
        s.melody(b,line,'wire',.079,.29,'answer',shift=1)
        if b in (24,25,28,29,30):s.melody(b,line,'fl',.042,-.29,'answer',shift=1)
    s.pad(b,c[:3],.041 if lift else .032)
    if lift:
        s.note(b,0,'bass',root,3.21,.143,0,'bass')
        s.note(b,4,'bass',alt,2.15,.102,0,'bass')
        for j,k in enumerate([0,1,2,3,2,1,3,2]):
            s.note(b,j,'harp',c[k],1.52,.074 if j%2==0 else .051,-.4)
        s.note(b,0,'mallet',c[3],2.45,.067,.31)
        if b>=20:
            s.hit(b,0,'tom',.079,-.2,119)
            s.hit(b,3,'tom',.059,.19,172)
            s.hit(b,6,'rim',.032,.29,724)
        continue
    # Forge strokes mark 3+3+2. The bright wire answers the low pizzicato.
    for j,k in [(0,root),(3,alt),(6,root)]:
        if b==31 and j>0:break
        s.note(b,j,'pluck',k,1.85 if j==0 else 1.32,.128 if j==0 else .102,0,'bass')
        s.hit(b,j,'tom',.108 if j==0 else .069,(j-3)*.045,106 if j==0 else 156 if j==3 else 127)
        s.note(b,j,'short',c[1 if j==3 else 0],.97,.076,-.24)
    fig=[(1,1),(2,2),(4,3),(5,2),(7,1)] if b%2==0 else [(1,2),(2,1),(4,0),(5,1),(7,2)]
    if b in (7,15,31):fig=fig[:2]
    for j,k in fig:
        key=octv(c[k],1) if j in (2,5) else c[k]
        s.note(b,j,'wire',key,.92,.083 if j in (2,5) else .050,.37)
    if b%2==1 and b!=31:s.hit(b,3,'bronze',.029,.31,660 if b%4==1 else 523)
    if forge_on and b!=31:
        for j in (1,2,4,5,7):s.hit(b,j,'brush',.017 if j!=7 else .022,-.39)
        if b<30:
            s.note(b,5,'short',c[2],.6,.057,-.32)
            s.note(b,7,'short',c[1],.62,.048,.16)
    if b in (3,7,11,15,27,30):
        for j,hz in enumerate((242,197,151)):
            s.hit(b,6.5+.5*j,'tom',.053+.006*j,-.21+.18*j,hz)
    if b==31:
        for j,key in enumerate(['E4','C4','A3','E3']):
            s.note(b,4+j,'wire',key,.89,.074,-.3+.18*j)
s.finish('03-Sunken-Kiln',.698,[('tune',1.5,.128),('figures',1,.1),('answer',2,.138)],(1.29,.21),(.88,.78))

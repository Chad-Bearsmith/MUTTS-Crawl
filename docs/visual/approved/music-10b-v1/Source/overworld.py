"""Beyond the Mill Road • D major • 4/4 • 120 BPM • 40 bars"""
from score import Song,octv
s=Song(120,4,40,4035)
# Bass, alternate bass, string voicing and high pluck.
c={
'D':'D2 A2 F#3 A3 D4 F#4', 'D/F':'F#2 A2 A3 D4 F#4 A4',
'A/C':'C#2 E2 A3 C#4 E4 A4', 'A':'A1 E2 G3 A3 C#4 E4',
'Bm':'B1 F#2 F#3 B3 D4 F#4','F#m':'F#2 C#3 A3 C#4 F#4 A4',
'G':'G2 D3 G3 B3 D4 G4', 'Em':'E2 B2 G3 B3 E4 G4',
'C':'C2 G2 G3 C4 E4 G4', 'Bb':'Bb1 F2 F3 Bb3 D4 F4',
'Am':'A1 E2 G3 C4 E4 A4','Gm':'G2 D3 G3 Bb3 D4 G4',
}
chords=('D A/C Bm F#m G D/F Em A   D A/C Bm Am G Gm D A '
        'Bm F#m G D Em Bm C A   G A F#m Bm Em C G A '
        'D A/C Bm Am G Bb A D').split()
a=[
'D4:1.5 E4:0.5 F#4 A4:3 F#4 E4',
'E4:2 A3:1.5 B3:0.5 C#4:2 E4:2',
'F#4:1.5 E4:0.5 D4 F#4 B4:3 A4',
'C#5:2 A4:3 F#4 E4 C#4',
'D4:2 G4:2 B4:1.5 A4:0.5 G4 E4',
'F#4:3 A4 D5:2 C#5 A4',
'B4:1.5 A4:0.5 G4 E4 F#4:2 G4:2',
'E4:4 - A3 B3 C#4']
a2=[a[0],'E4:2 C#4 E4 A4:3 C#5',
'B4:1.5 A4:0.5 F#4:2 D4 F#4 A4 B4',
'C5:3 A4 E4:2 G4:2','B4:3 D5 B4:2 A4 G4',
'Bb4:2 G4:2 D4:3 E4','F#4:1.5 A4:0.5 D5:2 A4 F#4 E4 D4',
'C#4:4 - E4 F#4 A4']
bridge=[
'B4:4 F#4:2 D4:2','C#4:2 E4 F#4 A4:3 F#4',
'G4:3 A4 B4:2 D5:2','A4:4 F#4:2 -:2',
'E4 G4 B4:3 A4 G4 E4','F#4:2 D4 F#4 B4:3 D5',
'C5:1.5 B4:0.5 G4:2 E4:2 G4:2','A4:4 -:2 C#5 E5',
'D5:3 B4 A4 G4 B4:2','C#5:3 A4 G4:2 E4:2',
'F#4:1.5 A4:0.5 C#5:2 E5:2 C#5 A4','B4:3 D5 F#5:2 D5 B4',
'G4 B4 E5:3 D5 B4 G4','C5:3 E5 G5:2 E5:2',
'D5:1.5 B4:0.5 A4 G4 D5:2 B4:2','C#5:3 E5 A4:2 - A3']
closing=[a[0],a2[1],a2[2],a2[3],'B4:1.5 A4:0.5 G4 B4 D5:2 B4 G4',
'Bb4:3 D5 F5:2 D5 Bb4','A4:2 G4 E4 C#4:2 E4:2','D4:4 - A3 B3 C#4']
answer=[
'-:4 A4:2 D5:2','C#5:3 B4 A4:3 -','-:4 F#5:2 D5:2','C5:2 E4:2 A4:3 -',
'B3:2 D4:2 G4:2 -:2','-:2 D4 F4 G4:2 D4:2','E4:4 B3:2 E4:2','G4:3 E4 C#4:2 -:2']
assert len(chords)==40
for b,(ch,tune) in enumerate(zip(chords,a+a2+bridge+closing,strict=True)):
    root,fifth,*v=c[ch].split()
    hill=16<=b<24
    end=b%8==7
    full=8<=b<16 or 24<=b<39
    if b<8:
        s.melody(b,tune,'horn',.116,-.072)
    elif b<16:
        s.melody(b,tune,'fl',.112,.074,shift=1)
        s.melody(b,answer[b-8],'horn',.061,-.224,'answer')
    elif hill:
        s.melody(b,tune,'reed',.108,.08)
        if b%2==1:
            s.melody(b,['-:4 C#5 E5 F#5:2','-:3 A4 D5 E5 F#5:2',
                    '-:4 F#5:2 B5:2','-:2 G5:2 E5:2 -:2'][(b-17)//2],
                    'bell',.06,-.32,'answer')
    elif b<32:
        s.melody(b,tune,'viola',.099,-.034)
        s.melody(b,tune,'fl',.037,.256,'answer')
    else:
        s.melody(b,tune,'horn',.121,-.048)
        s.melody(b,tune,'fl',.047,.28,'answer',shift=1 if b in (32,33,34,35,39) else 0)
    # Keep the walking fifth but vary the anacrusis into each long phrase.
    s.note(b,0,'bass',root,2.7,.144,0,'bass')
    s.note(b,4,'bass',fifth if not hill else root,2.16,.107,0,'bass')
    if b%4 in (1,2) and not hill:s.note(b,3,'bass',root,.66,.079,0,'bass')
    if not hill and b!=39:
        s.note(b,6,'bass',root,1.1,.096,0,'bass')
        if end:s.note(b,7,'bass',fifth,.75,.081,0,'bass')
    s.pad(b,v[:3],.032 if not full else .042)
    pattern=([0,2,1,3,2,1,3,1],[0,1,2,1,3,2,1,2],[0,2,1,2,3,1,2,1])[b%3]
    for j,k in enumerate(pattern):
        if b==39 and j>3:break
        s.note(b,j,'harp',v[k],1.37,(.075 if j%3==0 else .054)*(.98 if hill else .84),-.46+.09*k)
    if not hill and b!=39:
        for j in ([1,3,4,6] if b%2==0 else [1,2.5,4,7]):
            for k in (0,2):s.note(b,j,'short',v[k],.59,.037 if full else .031,.36)
        s.hit(b,0,'thum',.085)
        s.hit(b,4,'thum',.062)
        for j in (2,6):s.hit(b,j,'snare',.043 if full else .031,.12)
        for j in (1,3,5,7):s.hit(b,j,'brush',.024 if j==7 else .017,-.24)
        if b%4==3:
            for j,h in enumerate((221,165,125)):
                s.hit(b,6.5+.5*j,'tom',.047+.008*j,.25-.19*j,h)
        if b in (8,24,32):s.hit(b,0,'ride',.045,.28)
    if b==39:
        for j,k in enumerate(('D5','A4','F#4','D4')):
            s.note(b,j,'bell',k,1.49,.053,.32,'answer')
    if b in (0,4,12,28,32,36):s.note(b,0,'bell',octv(v[2],1),2,.034,.33,'answer')

s.finish('01-Overworld',.686,[('tune',1.5,.123),('answer',2,.088),('figures',1,.09)],(1.31,.19),(1,.78))

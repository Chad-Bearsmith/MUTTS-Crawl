"""Bells Below the Tide • D minor with Dorian color • 3/4 • 80 BPM • 32 bars"""
from score import Song
s=Song(80,3,32,7006)
h={
'Dm':'D2 A2 A3 D4 F4 A4', 'C':'C2 G2 G3 C4 E4 G4',
'G/B':'B1 D2 G3 B3 D4 G4','Bb':'Bb1 F2 F3 Bb3 D4 A4',
'A':'A1 E2 G3 A3 C#4 E4', 'Am':'A1 E2 G3 A3 C4 E4',
'Gm':'G2 D3 G3 Bb3 D4 F4','F':'F2 C3 A3 C4 F4 A4',
'F/A':'A1 C2 A3 C4 F4 A4','Eb':'Eb2 Bb2 G3 Bb3 Eb4 G4',
'Em':'E2 B2 G3 B3 D4 E4','D/A':'A1 D2 F3 A3 D4 F4',
'C/E':'E2 G2 G3 C4 E4 G4','G':'G2 D3 G3 B3 D4 G4',
}
seq=('Dm C G/B Bb Gm D/A Em A  Dm Am Bb F/A Gm Eb D/A A '
     'F C/E Dm Am Bb G/B C A   Dm C G/B Bb Gm D/A A Dm').split()
# The answering note belongs to the next bar. The reeds have room to breathe.
verse=['D4:2 E4 F4 A4:2','G4:3 E4:2 -','D4:1.5 B3:0.5 G3:2 B3 D4',
       'F4:4 - D4','Bb3:2 D4 F4 G4:2','A4:3 F4 E4 D4',
       'B3:2 - D4 E4 G4','E4:3 C#4:2 -']
tunes=verse+[
'D5:2 E5 F5 A5:2','G5:2 E5:2 C5 A4','Bb4:1.5 C5:0.5 D5:2 A4:2',
'C5:4 - A4','G4:2 Bb4:2 D5:2','Eb5:2 D5 Bb4 G4:2',
'A4:2 D5 F5 E5 D5','C#5:4 -:2',
'A4:3 C5 F5:2','E5:2 C5:2 G4:2','A4:1.5 F4:0.5 D4:2 F4 A4',
'C5:4 -:2','D5:3 F5 A5:2','G5:2 D5:2 B4:2',
'C5:1.5 E5:0.5 G5:2 E5 C5','C#5:3 A4:2 -']+verse[:4]+[
'G4:2 F4 D4 Bb3:2','A3:1.5 D4:0.5 F4:2 E4 D4',
'C#4:2 E4:2 G4 E4','D4:3 -:3']
answers=['-:4 F5:2','E5:3 -:3','-:4 G5:2','F5:2 D5:2 -:2',
         '-:4 Bb4:2','A4:2 -:4','-:4 B4:2','A4:2 E5:2 -:2']
counter=['F4:4 -:2','E4:2 -:4','D4:3 F4:2 -','C4:4 -:2',
         'Bb3:3 D4:3','G3:2 Bb3:2 Eb4:2','F4:4 -:2','E4:2 - A3 C#4 E4']
for b,(ch,phrase) in enumerate(zip(seq,tunes,strict=True)):
    base,alt,*v=h[ch].split()
    if b<8 or b>=24:
        s.melody(b,phrase,'reed',.111 if b<8 else .105,-.09,leg=.89)
        if b<8:s.melody(b,answers[b],'bell',.071,.37,'answer')
        if b>=24 and b<31:
            s.melody(b,phrase,'mallet',.044,.32,'answer',shift=1)
    elif b<16:
        s.melody(b,phrase,'fl',.115,-.11)
        s.melody(b,counter[b-8],'viola',.056,.225,'answer')
    else:
        s.melody(b,phrase,'viola',.102,.044)
        if b<20:s.melody(b,phrase,'bell',.047,-.36,'answer')
        else:s.melody(b,phrase,'fl',.048,-.22,'answer')
    if b in [0,8,16,24,31]:
        s.note(b,0,'tower',['D4','D4','F4','A3','D4'][[0,8,16,24,31].index(b)],3.4,.098,-.25,'figures')
    if b in [3,7,11,15,21,23,27]:
        s.note(b,3.5,'tower',v[2],2.45,.054,.4)
    # Small ripples. Leave the third beat open in the first phrase.
    fig=[(0,0),(1,1),(2,2),(3.5,3)] if b<8 else [(0,0),(1,1),(2,2),(3,3),(4,2),(5,1)]
    if b%4==2:fig=[(0,1),(1,0),(2.5,1),(3,2),(4,3)]
    if b in [7,15,23,31]:fig=[(0,0),(1,1),(2,2)]
    if 16<=b<20:fig=[(0,0),(2,1),(4,2),(5,3)]
    for t,k in fig:
        s.note(b,t,'harp',v[k],1.31,.073 if t in (0,2,4) else .055,.05+.1*k)
    s.pad(b,v[:3],.037 if b<8 else .043)
    if 8<=b<31:s.note(b,.05,'air',v[2],5.45,.039,-.33,'strings')
    s.note(b,0,'bass',base,3.18,.146,0,'bass')
    if b<31 and b%4!=3:s.note(b,3 if b<16 else 4,'bass',alt,1.7,.091,0,'bass')
    if 8<=b<16 or 20<=b<31:
        s.hit(b,0,'tom',.077,-.06,115)
        s.hit(b,2,'brush',.019,-.28)
        if b%2==0:s.hit(b,4.5,'rim',.028,.34,662)
        elif b!=15:s.hit(b,4,'tom',.042,.22,169)
    if b in (4,12,20,28):
        for j,key in enumerate((v[1],v[2],v[3])):
            s.note(b,4+j*.5,'mallet',key,1.76,.052,-.28)
# A delayed answer at two different subdivisions gives the illusion of depth.
s.finish('02-Flooded-Belfry',.662,[('tune',1.5,.20),('tune',3,.069),('figures',1,.137),('answer',2,.19)],(2.24,.315),(.94,.65))

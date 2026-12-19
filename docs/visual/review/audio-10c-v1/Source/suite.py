"""MUTTS Crawl 10c. Eight steps per 4/4 bar. All sounds synthesized here.
Run python Source/suite.py in the submission to render all four WAV files.
"""
import sys
from score import Song, OUT, octv, sound
from instruments import S, place, space, write, master, rng, freq
import numpy as np
import combat

# Bass, fifth and upper voicing. Keep the bell note clear of the horn.
VOICES = {
    'Dm':'D2 A2 F3 A3 D4 F4', 'EbD':'D2 A2 G3 Bb3 Eb4 G4',
    'Eb':'Eb2 Bb2 G3 Bb3 Eb4 G4', 'Bb':'Bb1 F2 F3 Bb3 D4 F4',
    'A':'A1 E2 E3 A3 C#4 G4', 'Gm':'G1 D2 G3 Bb3 D4 G4',
    'FC':'C2 F2 F3 A3 C4 F4', 'F':'F2 C3 F3 A3 C4 F4',
    'C':'C2 G2 G3 C4 E4 G4', 'Am':'A1 E2 E3 A3 C4 E4',
    'DmA':'A1 E2 F3 A3 D4 F4', 'Eo':'E2 Bb2 G3 Bb3 D4 G4',
    'DF':'F#2 A2 F#3 A3 D4 F#4','D':'D2 A2 F#3 A3 D4 F#4',
    'G':'G2 D3 G3 B3 D4 G4','Bm':'B1 F#2 F#3 B3 D4 F#4',
}

class Score(Song):
    def note(self,b,i,v,k,d,a,pan=0,group='figures'):
        # Reuse the original bright lead, transient-heavy bass and horn section.
        t=(self.bar*b+i)*self.step+rng.uniform(-.0018,.0018)
        if v in ('brass','lead','low'):
            x=combat.voice(v,freq(k),self.step*d)
        else:
            x=sound(v,freq(k),self.step*d)
        if v in ('lead','bell','fl','brass'):
            a*=min(1.055,(550/freq(k))**.26)
        place(self.parts[group],t,x,a*rng.uniform(.97,1.03),pan)

    def drum(self,b,i,name,amp,pan=0,hz=136):
        x=combat.drum(name,hz)
        place(self.parts['kit'],(b*8+i)*self.step+.001,x,amp,pan)

    def punch(self,b,i,chord,level,d=.74):
        for k,p in zip(chord,(-.46,.38,.04)):
            self.note(b,i,'brass',k,d,level,p,'answer')

    def mix(self):
        g=self.parts
        theme=g['tune']+g['answer']
        body=theme+g['figures']+g['strings']
        body+=.124*np.roll(g['tune'][:,::-1],round(1.5*self.step*S),axis=0)
        body+=.085*np.roll(g['figures'][:,::-1],round(.75*self.step*S),axis=0)
        wet=space(body+.20*g['kit'],.88,.165)
        return master(wet+.80*g['bass']+.83*g['kit'])

    def end(self,name,length,tail,gain):
        # One-shots have spare bars on each side, never circular tails.
        a=self.mix()
        start=round((8*self.step-.009)*S)
        out=a[start:start+round(length*S)].copy()
        out[:128]*=np.linspace(0,1,128)[:,None]**2
        n=round(S*tail)
        out[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
        write(str(OUT/name),out*gain)


# The Warden of the Deep · D minor. The first call turns Bellwater backwards.
opening=[
'A4:2 -:0.5 F4:0.5 E4 D4:3 A3',
'Bb3:1.5 D4:0.5 Eb4:2 G4:1.5 F4:0.5 Eb4 D4',
'F4:2 -:0.5 D4:0.5 C4 Bb3:2 D4 F4',
'E4:3 C#4 A3:2 C#4 E4',
'A4:2 -:0.5 F4:0.5 E4 D4:2 F4 A4',
'C5:2 A4:1.5 F4:0.5 G4 A4:2 F4',
'Bb4:1.5 A4:0.5 G4:2 D4 G4 Bb4 D5',
'C#5:2 A4 E4 G4:1.5 F4:0.5 E4 C#4']
hook=[
'D5:1.5 A4:0.5 D5 F5:2 E5 D5 A4',
'Bb4:1.5 D5:0.5 F5 G5:2 F5:0.5 E5:0.5 D5:2',
'C5 F5 A5:2 G5:1.5 F5:0.5 E5 C5',
'G5:3 E5:0.5 D5:0.5 C5:2 - C5',
'Bb4 D5 G5:1.5 A5:0.5 Bb5:2 A5 G5',
'A5:2 F5:1.5 E5:0.5 D5:2 F5 A5',
'G5:1.5 Eb5:0.5 Bb4:2 G4 Bb4 D5 Eb5',
'E5:3 C#5:0.5 D5:0.5 E5 G5 F5 E5']
second=[
'D5:1.5 A4:0.5 D5 F5:2 A5 G5 F5',
'G5:1.5 Bb4:0.5 Eb5 G5:2 F5:0.5 Eb5:0.5 D5 Eb5',
'F5:2 C5 F5 A5:2 G5 F5',
'E5:2 C#5 E5 A4:3 A4',
'Bb4 D5 G5:1.5 A5:0.5 Bb5:2 A5 G5',
'F5:3 D5:0.5 C5:0.5 Bb4:2 D5 F5',
'G5 E5 D5 Bb4 G4:1.5 Bb4:0.5 D5 G5',
'E5:2 C#5:1.5 A4:0.5 E4:2 -:2']
bridge=[
'A4:3 C5 D5:1.5 C5:0.5 A4 G4',
'E4:4 - E4 A4 B4',
'C5:1.5 Bb4:0.5 A4 F4 D4:3 F4',
'G4:3 A4 Bb4:2 D5 C5',
'A4:3 F4 E4 D4:2 F4',
'G4 C5 E5:3 D5 C5 G4',
'Bb4:2 Eb5:2 D5:2 Bb4 G4',
'A4:3 C#5:2 E5:1.5 -:1.5']
rise=[
'D5:3 G4 Bb4 D5 G5:2','G5:2 F5 Eb5 Bb4:2 G4 Bb4',
'F5:2 D5 Bb4 D5 F5 A5 Bb5','A5:3 F5 C5:2 F5 A5',
'Bb5:2 A5 G5 D5:1.5 F5:0.5 G5 Bb5',
'A5:2 F#5:2 D5:2 A4 D5',
'F5:1.5 D5:0.5 Bb4 D5 F5:1.5 G5:0.5 A5 Bb5',
'A5:3 G5:0.5 E5:0.5 C#5 E5 G5 A5']
last=[
'A4:2 -:0.5 F4:0.5 E4 D4:2 A3 D4',
'Bb4:2 -:0.5 G4:0.5 F4 Eb4:2 Bb3 Eb4',
'D4 F4 Bb4:2 A4:2 F4 D4',
'E4:1.5 A3:0.5 C#4 E4 G4 F4 E4 C#4',
'D4:2 G4 Bb4 D5:2 C5 Bb4',
'G4:2 Eb4 Bb3 Eb4:2 F4 G4',
'A4:3 D5:0.5 E5:0.5 F5:1.5 E5:0.5 D5 A4',
'C#5:2 A4 E4 G4:1.5 F4:0.5 E4 C#4']
chords=('Dm EbD Bb A Dm FC Gm A  Dm Bb F C Gm DmA Eb A  Dm Eb F A Gm Bb Eo A  '
        'F Am Bb Gm Dm C Eb A  Gm Eb Bb F Gm DF Bb A  Dm Bb F C Gm DmA Eb A  '
        'Dm Eb Bb A Gm Eb DmA A').split()

def boss():
    s=Score(160,4,56,103230)
    phrases=opening+hook+second+bridge+rise+hook+last
    assert len(chords)==len(phrases)==s.bars
    for b,(ch,phrase) in enumerate(zip(chords,phrases)):
        root,fifth,*v=VOICES[ch].split()
        end=b%8==7
        quiet=24<=b<32
        half=32<=b<36
        call=b<8 or b>=48
        # Change the soloist and register instead of adding permanent layers.
        if call:
            s.melody(b,phrase,'brass',.143,-.055,leg=.86)
            if b in [0,1,4,5,48,49,52,53,54,55]:
                s.melody(b,phrase,'brass',.087,.18,'answer',-1,.81)
            # A low open fifth under the first call fades as the horns rise.
            if b in (0,4,48,52):
                s.note(b,0,'tower',octv(root,1),6.2,.14,.12,'strings')
                s.note(b,0,'air',fifth,6.6,.084,-.48,'strings')
                s.note(b,0,'air',octv(root,1),6.7,.089,.44,'strings')
            if b%4==2:
                for t,k in zip((3.5,4,5,6),('D4','Bb3','G3','D3')):
                    s.note(b,t,'short',k,.46,.075,.22)
        elif quiet:
            s.melody(b,phrase,'fl' if b<28 else 'viola',.147,.04,leg=.985)
        elif 32<=b<40:
            s.melody(b,phrase,'brass',.139,-.07,shift=-1,leg=.96)
            if b>=36:s.melody(b,phrase,'fl',.079,.23,'answer')
        else:
            s.melody(b,phrase,'lead',.119,.04,leg=.865)
            if b>=40:
                s.melody(b,phrase,'brass',.072,-.24,'answer',-1,.84)
        # D pedal in the first two measures. The last sixteenth anticipates the change.
        pattern=[(0,0,1.26),(1.5,2,.71),(2.5,1,.36),(3,0,.85),(4,2,.78),(5,1,.74),(6,0,.84),(7,1,.62)]
        if b%2:pattern=[(0,0,.86),(1,1,.77),(2,2,.82),(3,0,.81),(4,0,1.28),(5.5,1,.44),(6,2,.72),(7,1,.72)]
        if call:pattern=[(0,0,1.25),(1.5,0,.45),(2,2,.82),(3,0,.61),(4,0,1.35),(5.5,0,.42),(6,2,.7),(7,1,.65)]
        if quiet or half:pattern=[(0,0,2.75),(3,1,.83),(4,2,1.7),(6,1,.81),(7,2,.65)]
        for i,key,d in pattern:
            if (end and i>=5) or (b==24 and i<3):continue
            s.note(b,i,'pluck' if quiet else 'low',[root,fifth,octv(root,1)][key],d,.145 if key else .172,0,'bass')
        if end:
            for j,k in enumerate(['A2','G2','E2','C#2']):
                s.note(b,5+.75*j,'low',k,.62,.135,0,'bass')
        # The walking strings give way to harp and bells for eight measures.
        if quiet or half or 16<=b<24 or 40<=b<48:
            s.pad(b,v[:3],.047 if quiet or half else .031)
        if quiet:
            for j,n in enumerate([0,2,1,3,2,1]):
                s.note(b,[0,1,2,3,5,6][j],'harp',v[n],1.57,.091,-.38)
            s.note(b,0,'bell',phrase.split()[0].split(':')[0],3,.058,.38)
        else:
            indices=[0,2,1,2,3,2,1,2] if b%2==0 else [2,1,0,1,3,2,1,0]
            for i,j in enumerate(indices):
                if end and i>=6:continue
                if half and i%2:continue
                s.note(b,i,'short',v[j],.66,(.078 if i%2==0 else .052),.44 if i%2 else -.47)
                if b in (2,6,10,18,22,38,46,50,54) and i in (4,5,6,7):
                    s.note(b,i+.5,'short',v[(j+1)%3],.35,.045,-.22)
            if call and b%4 in (0,1):
                for t in (0,1.5,3,6):s.punch(b,t,v,.058,.57)
            elif 8<=b<24:
                for t in ([0,3] if b%2==0 else [1.5,4]):s.punch(b,t,v,.048,.88)
            if b in [0,8,16,32,40,48,54]:
                s.note(b,0,'tower','D4' if ch=='Dm' else v[1],3.8,.087,.32)
        percussion(s,b,quiet,half,end)
    write(str(OUT/'01-Warden-of-the-Deep'),s.mix()*.507)


def percussion(s,b,quiet,half,end):
    if not b%8 or b in (4,36,52):
        s.drum(b,0,'crash',.046 if quiet else .091,.33)
    if quiet and b<28:
        if b%2==0:s.drum(b,0,'tom',.128,-.27,89)
        return
    if quiet or half:
        kicks=[0,3.5,6]
        snares=[4]
    else:
        kicks=[0,1.5,3,4,6.5] if b%2==0 else [0,2.5,4,5.5]
        snares=[2,6]
    for i in kicks:
        if not end or i<5:s.drum(b,i,'kick',.18 if i in (0,4) else .143)
    for i in snares:
        if not end or i<5:s.drum(b,i,'snare',.151,-.09)
    for i in range(5 if end else 8):
        if quiet and i%2==0:continue
        s.drum(b,i,'open' if i==7 and b%4==1 else 'hat',.042 if i%2 else .028,.36)
    if b%8 in (0,4) and not quiet:
        for j,i in enumerate((0,1.5,3)):
            s.drum(b,i,'tom',.107,.25-.2*j,[116,100,84][j])
    if b%4==3:
        if end:
            for j,i in enumerate((5,5.5,6,7,7.5)):
                s.drum(b,i,'tom',.12,.43-j*.2,[196,171,143,123,91][j])
            s.drum(b,6.5,'snare',.104,-.15)
        else:
            for j,i in enumerate((6.5,7,7.5)):
                s.drum(b,i,'tom',.114,.24-j*.28,[175,142,106][j])
    elif b%4==1:
        s.drum(b,5.5,'snare',.046,.1)


# The entry cue is three beats of dominant preparation. Launch the fight
# at 1.125 seconds, under the short reverb tail of the last flourish.
def entrance():
    s=Score(160,4,4,9263)
    s.drum(1,0,'kick',.21)
    s.drum(1,0,'crash',.093,.27)
    s.note(1,0,'low','Bb1',1.28,.162,0,'bass')
    s.punch(1,0,['F3','Bb3','D4'],.111,1.26)
    s.note(1,0,'brass','D5',1.18,.146,-.03,'tune')
    s.note(1,1.5,'low','A1',3.42,.194,0,'bass')
    s.punch(1,1.5,['E3','A3','C#4'],.094,2.9)
    s.note(1,1.5,'brass','C#5',1.65,.143,.04,'tune')
    for i,k in enumerate(['E4','G4','A4','C#5','E5','G5','A5']):
        s.note(1,2.5+i*.5,'lead',k,.38,.113,.3-.1*i,'answer')
    for i,t in enumerate([0,1,1.5,3,4,4.5,5,5.5]):
        s.drum(1,t,'snare' if i in (1,3,6) else 'tom',.048 if i==1 else .141,.36-.105*i,184-i*12)
    s.end('02-To-Arms',1.45,.35,.52)

def victory():
    s=Score(150,4,5,14454)
    for b in (1,2):
        s.drum(b,0,'crash',.089,.29)
        s.drum(b,0,'kick',.208)
    # D major, in the same register as the call in Steel on the Water.
    for t,ch,k,d in [(0,'D','D4',1.12),(1.5,'D','E4',.42),(2,'D','F#4',.77),
                      (3,'G','B4',1.56),(5,'A','A4',1.33),(6.5,'A','C#5',1.17),(8,'D','D5',4.65)]:
        root,_,*chord=VOICES[ch].split()
        s.punch(1,t,chord,.085,d)
        s.note(1,t,'brass',k,d,.17,-.09,'tune')
        s.note(1,t,'lead',octv(k,1 if t<3 else 0),d*.93,.068,.21,'tune')
        if t!=1.5:s.note(1,t,'low',root,d,.177,0,'bass')
    for t in [0,1,2,3,4.5,5,6,6.5,7,7.5]:
        s.drum(1,t,'snare',.141 if t in (0,2,3,5,6.5) else .05,-.12)
    for j,k in enumerate(['D5','F#5','A5','D6','A5','F#5']):
        s.note(2,.5*j,'bell',k,2,.072,-.3+.14*j)
    s.note(2,3.5,'bell','D6',3.2,.092,.12)
    s.pad(2,['A3','D4','F#4','A4'],.063,4.67)
    s.end('03-Victory',3.72,.77,.455)

def clear():
    # A four-bar homecoming. The upper chime answers rather than doubling
    # the last note. Keep the full tail for a transition back into town.
    s=Score(132,4,7,9822)
    for b,(phrase,ch) in enumerate(zip([
        'D4:1.5 E4:0.5 F#4 A4:3 B4 C#5',
        'D5:2 B4 A4 G4:2 F#4 E4',
        'F#4 A4 D5:2 C#5:1.5 B4:0.5 A4 C#5',
        'D5:5 -:3'],['D','G','DF','D']),1):
        s.melody(b,phrase,'horn',.148,-.11,leg=.91)
        s.melody(b,phrase,'fl',.086,.14,shift=1 if b==1 else 0,leg=.97)
        root,fifth,*v=VOICES[ch].split()
        a=4 if b==3 else 5 if b==4 else 8
        s.pad(b,v[:3],.061,a)
        s.note(b,0,'bass',root,min(3.42,a),.166,0,'bass')
        if b<3:s.note(b,4,'bass',fifth,2.9,.126,0,'bass')
        if b==3:
            s.pad(b,['E3','G3','C#4'],.064,4,4)
            s.note(b,4,'bass','A1',3.84,.168,0,'bass')
        for j,tone in enumerate([0,1,2,3,1,2,3,2]):
            if j>=a and b==4:break
            k=VOICES['A'].split()[2+tone] if b==3 and j>=4 else v[tone]
            s.note(b,j,'harp',k,1.71,.093,(-1)**j*.4)
        if b in (1,4):
            s.drum(b,0,'crash',.063,.34)
            s.note(b,0,'tower','D4',3.79,.079,.27)
        if b<4:
            s.drum(b,0,'kick',.13)
            for t in (2,6):
                s.drum(b,t,'snare',.085 if b!=3 else .116,-.13)
            for t in (1,3,5,7):s.drum(b,t,'hat',.022,.2)
        else:
            s.note(b,0,'brass','A4',4.23,.063,-.32,'answer')
            s.note(b,0,'bass','D3',3.15,.091,.09,'bass')
    for j,k in enumerate(['G5','F#5','E5','D5']):
        s.note(2,j*1.5,'bell',k,1.45,.057,.32,'answer')
    for j,k in enumerate(['D5','F#5','A5','E6','D6']):
        s.note(4,1+j*.5,'bell',k,2.15,.067,-.31+j*.17)
    s.end('04-Dungeon-Clear',7.85,.88,.505)

if __name__=='__main__':
    if '--cues' not in sys.argv:
        boss()
    entrance()
    victory()
    clear()


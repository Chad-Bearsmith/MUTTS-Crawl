"""Render the 10c audio audition, using only approved stills and sound references."""
from pathlib import Path
import hashlib
import sys
import subprocess as sp
import numpy as np
from scipy.io import wavfile

base=Path(__file__).resolve().parent
approved=base.parents[1]/'approved'
downloads=Path(sys.argv[1] if len(sys.argv)>1 else '/workspace/shared/downloads')
out=downloads/'Batch-10c-v1'
listen=out/'Listen'
ui=downloads/'UI-Review-v2'
music=out/'Music'
a=approved/'music-10a-v1'/'Music'
b=approved/'music-10b-v1'/'Music'
pulse=approved/'pulse-10a-v2'/'Effects'/'B'
s=32000
def read(path):
    rate,x=wavfile.read(path)
    assert rate==s and x.dtype==np.int16
    if x.ndim==1: x=x[:,None]
    return x.astype(float)/32768

def compose():
    mix=np.zeros((57*s,2))
    def put(t,src,gain=.87,seconds=None,fade=0,attack=0):
        x=read(src)[:round(seconds*s) if seconds else None]*gain
        if fade:
            n=round(fade*s)
            x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))[:,None]**2
        if attack:
            n=round(attack*s)
            x[:n]*=np.sin(np.linspace(0,np.pi/2,n))[:,None]**2
        start=round(t*s)
        mix[start:start+len(x)]+=x
    put(0,b/'01-Overworld.wav',seconds=4.07,fade=.29,attack=.025)
    put(4,music/'02-To-Arms.wav')
    put(5.125,a/'02-Combat.wav',seconds=6.425,fade=.145)
    put(11.525,music/'03-Victory.wav')
    put(15.5,b/'03-Sunken-Kiln.wav',seconds=4.85,fade=.33,attack=.035)
    put(20.25,music/'02-To-Arms.wav')
    put(21.375,music/'01-Warden-of-the-Deep.wav',seconds=24.03,fade=.16)
    put(45.375,music/'04-Dungeon-Clear.wav')
    put(53,a/'01-Bellwater.wav',seconds=4,fade=.58,attack=.10)
    for t,name in [(3.53,'02-Confirm'),(7.52,'04-Impact'),(10.96,'04-Impact'),
                   (24.34,'05-Defend'),(29.53,'04-Impact'),(37.52,'06-Recovery'),(44.83,'04-Impact')]:
        put(t,pulse/(name+'.wav'),gain=.58)
    print('Mix peak',20*np.log10(abs(mix).max()),'dBFS')
    assert np.max(abs(mix))<.96
    return np.rint(mix*32767).astype('<i2').tobytes()

scenes=[('Travel',4),('Combat-Palette-2',11.5),('Sunken-Kiln-Explore',4.75),
        ('Combat-Palette-4',25.125),('Sunken-Kiln-Explore',7.625),('Town',4)]
def export():
    cmd=['ffmpeg','-nostdin','-nostats','-loglevel','error','-y']
    pcm=['-f','s16le','-ar',str(s),'-ac','2','-i','pipe:0']
    mp3=['-c:a','libmp3lame','-b:a','192k','-metadata','album=MUTTS Crawl • Boss Music and Musical Transitions']
    for i,path in enumerate(sorted(music.glob('*.wav'))):
        filters=['-af','afade=t=out:st=83.64:d=0.36'] if i==0 else []
        sp.run(cmd+['-i',path]+filters+mp3+['-metadata','title='+path.stem[3:].replace('-',' '),listen/(path.stem+'.mp3')],check=True)
    data=compose()
    sp.run(cmd+pcm+mp3+['-metadata','title=Scene Preview',listen/'05-Scene-Preview.mp3'],input=data,check=True)
    stills=[]
    manifest=(base.parent/'ui-v2'/'SHA256SUMS').read_text()
    for name,d in scenes:
        path=ui/'Frames'/(name+'.png')
        sha=hashlib.sha256(path.read_bytes()).hexdigest()
        assert sha in manifest
        stills+=['-threads','1','-loop','1','-framerate','8','-t',str(d),'-i',path]
    join=''.join(f'[{i}:v]' for i in range(len(scenes)))+'concat=n=6:v=1:a=0[film]'
    sp.run(cmd+stills+pcm+['-filter_complex',join,'-map','[film]','-map','6:a','-r','8',
            '-c:v','libx264','-preset','medium','-tune','stillimage','-threads','3','-crf','12',
            '-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',
            listen/'05-Scene-Preview.mp4'],input=data,check=True)

if __name__=='__main__':export()

"""Source and delivery checks. Requires FFmpeg, NumPy, SciPy."""
import base64
import re
import json
from scipy import signal
from mix import np, read, music, approved, out, pulse, a, s, ui, sp, listen

def db(v): return 20*np.log10(v)
def rms(x):return np.sqrt(np.mean(x*x))
def level(path):
    log=sp.run(['ffmpeg','-nostats','-hide_banner','-i',path,'-af','ebur128=peak=true','-f','null','-'],
               stderr=sp.PIPE,text=True,check=True).stderr.split('Summary:')[-1]
    return [float(re.search(r'\b%s:\s+([-\d.]+)'%v,log)[1]) for v in ['I','Peak']]

def check():
    lines=['MUTTS Crawl · Batch 10c v1 · Master and export checks',
           '32 kHz · stereo · 16-bit PCM. Small speaker estimate uses a 250–7000 Hz mono bandpass.','']
    masters=sorted(music.glob('*.wav'))
    assert len(masters)==4
    for i,(path,duration) in enumerate(zip(masters,[84,1.45,3.72,7.85])):
        assert path.read_bytes()==(approved/'music-10c-v1'/'Music'/path.name).read_bytes()
        x=read(path)
        assert x.shape==(round(duration*s),2)
        loud,peak=level(path)
        assert -17.1<=loud<=-16.4 and peak<=-3
        mono=x.mean(axis=1)
        small=signal.sosfilt(signal.butter(2,[250,7000],btype='bandpass',fs=s,output='sos'),mono)
        delta=db(rms(mono)/rms(x))
        assert delta>-.75
        lines.extend([f'{path.stem} · {len(x)} frames · {duration} s · {loud} LUFS · {peak} dBTP',
                      f'  Level change in mono {delta:.2f} dB, speaker estimate {db(rms(small)/rms(x)):.2f} dB.',
                      f'  WAV {path.stat().st_size/2**20:.2f} MiB. Decoded stereo float PCM {x.size*4/2**20:.2f} MiB.'])
        if not i:
            dif=np.abs(x[0]-x[-1])
            centile=np.percentile(np.abs(np.diff(x,axis=0)),99,axis=0)
            assert np.all(dif<centile)
            bars=[db(rms(span)) for span in np.split(x,14)]
            lines.extend([f'  Left/right sample steps at wrap {dif[0]:.5f} / {dif[1]:.5f}, 99th percentiles {centile[0]:.5f} / {centile[1]:.5f}.',
                          f'  Four-bar RMS range {min(bars):.2f} to {max(bars):.2f} dBFS.'])
        else:
            assert not x[0].any() and not x[-1].any()
            lines.append('  First and last frames silent.')
        lines.append('')
    for path in [a/'02-Combat.wav',masters[0]]:
        end=read(masters[1]).copy()
        start=round(1.125*s)
        end[start:]+=read(path)[:len(end)-start]
        assert abs(end).max()<.8
        lines.append(f'Intro plus {path.stem} at frame {start} · {db(abs(end).max()):.2f} dBFS sample peak.')
    for file in sorted(listen.iterdir()):
        sp.run(['ffmpeg','-v','error','-xerror','-nostats','-i',file,'-f','null','-'],check=True)
        details=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',file]))['streams']
        aud=next(v for v in details if v['codec_type']=='audio')
        dur=[84,1.45,3.72,7.85,57][int(file.name[:2])-1]
        assert abs(float(aud['duration'])-dur)<.12 and aud['channels']==2
        if file.suffix=='.mp4':
            vid=next(v for v in details if v['codec_type']=='video')
            assert (vid['width'],vid['height'],int(vid['nb_frames']))==(960,540,456)
            assert float(vid['duration'])==57
            loud,peak=level(file)
            assert peak<-1
            lines.append(f'Video · 960×540 · 57 seconds · {loud} LUFS · {peak} dBTP.')
    page=(out/'Review'/'Listening-Room.html').read_text()
    data=json.loads(page.split('getElementById(id), data=',1)[1].split('\nconst tr=',1)[0])
    assert len(data['audio'])==11 and len(data['images'])==3
    for blob,path in zip(data['audio'],masters+[a/'02-Combat.wav']+sorted(pulse.glob('*.wav'))):
        assert base64.b64decode(blob)==path.read_bytes()
    for blob,name in zip(data['images'],['Combat-Palette-4','Combat-Palette-2','Sunken-Kiln-Explore']):
        assert base64.b64decode(blob)==(ui/'Frames'/(name+'.png')).read_bytes()
    lines.extend(['All five MP3s and the MP4 decoded without errors. Four rebuilt masters are byte-identical.',
                  'Player embeds five matching WAV tracks, six matching Pulse cues and three unchanged UI v2 stills.'])
    report='\n'.join(lines)+'\n'
    (out/'Review'/'Audio-Checks.txt').write_text(report)
    print(report)
if __name__=='__main__':check()

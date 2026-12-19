"""Package the isolated 10c listening room. Nothing is fetched at playback."""
from mix import base, music, ui, out, a, pulse
import base64, hashlib, json

tracks=[
    ['Warden of the Deep','D Minor · 160 BPM · Loop','Sunken Kiln',84,0],
    ['To Arms','160 BPM · 3 Beats + Tail','Windmill Hills',1.45,1],
    ['Victory','D Major · 150 BPM · Fanfare','Windmill Hills',3.72,1],
    ['Dungeon Clear','D Major · 132 BPM · Fanfare','Sunken Kiln',7.85,2],
    ['Steel on the Water','Approved · 150 BPM · Loop','Windmill Hills',51.2,1],
]
images=['Combat-Palette-4','Combat-Palette-2','Sunken-Kiln-Explore']
def encode(path):
    blob=path.read_bytes()
    if path.suffix=='.png':
        assert hashlib.sha256(blob).hexdigest() in (base.parent/'ui-v2'/'SHA256SUMS').read_text()
    return base64.b64encode(blob).decode()
audio=[*sorted(music.glob('*.wav')),a/'02-Combat.wav',*sorted(pulse.glob('*.wav'))]
assert len(audio)==11
payload=dict(tracks=tracks,images=[encode(ui/'Frames'/(key+'.png')) for key in images],
             audio=list(map(encode,audio)),names=[p.stem[3:] for p in audio[5:]])
(out/'Review'/'Listening-Room.html').write_text((base/'room.html').read_text().replace('__PAYLOAD__',json.dumps(payload)))

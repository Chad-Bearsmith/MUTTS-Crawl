"""Original cue scores. A uses a soft hollow lead and bell echoes.
B uses fast tracker-style pitch tables, triangle bass, pulse and clocked noise.
"""
from voices import Sound,grit

def crystal():
    # Two octave registers of the same little reed, fast enough for repeated movement.
    s=Sound(.106)
    s.tone(0,.024,[74,79,81],'hollow',.86,9,tail=.004)
    s.tone(.022,.069,[85,86],'hollow',1,26,tail=.019)
    s.tone(.022,.062,74,'triangle',.38,22)
    yield s

    s=Sound(.355)
    for j,(k,g) in enumerate([(69,.78),(81,.91),(86,1.06)]):
        s.tone(.035*j,.135,k,'glass',g,19,pan=(j-1)*.12)
        s.tone(.035*j,.063,k-12,'hollow',.36,16)
    s.tone(.078,.117,93,'glass',.26,27,pan=.12)
    s.echo(.062,[.24,.085])
    yield s

    s=Sound(.184)
    s.tone(0,.049,79,'hollow',.91,10)
    s.tone(.047,.115,[74,72,70,69],'hollow',1,19,tail=.017)
    s.tone(.047,.083,57,'triangle',.44,17)
    yield s

    # Short shell crack, second lower pitched attack and a tight downward drum slide.
    s=Sound(.294)
    s.put(0,grit(.06,[6100,9800,12000,7000,5400],(920,6900),31,84),.56)
    s.tone(.002,.056,[90,81,67,58,50,46],'thin',.81,25,tick=.005)
    s.put(.024,grit(.138,[7700,6300,5100,3700,3100,2600,2100],(280,3900),24,154),.76)
    s.tone(.021,.187,[66,58,53,49,45,43,41,40,39,38],'knock',1.65,16)
    s.tone(.067,.077,[59,52,49,42,39],'square',.6,32)
    s.echo(.063,[.105])
    yield s

    s=Sound(.426)
    s.put(0,grit(.046,[12200,7400,4600],(1900,7400),48,371),.43)
    s.tone(.001,.075,[68,64,59,55],'knock',1.1,29)
    s.tone(.001,.14,[76,79,81],'coin',.9,18)
    s.tone(.049,.23,[87,88,88,89,90],'coin',.71,15,pan=.15)
    s.tone(.05,.172,78,'glass',.5,20,pan=-.16)
    s.echo(.068,[.19,.06])
    yield s

    # Two ripples a fifth apart resolve together. Avoid the third for both scene keys.
    s=Sound(.948)
    for j,k in enumerate([62,69,74,76,69,76,81,86]):
        g=[.78,.9,1,.94,.74,.86,.96,1][j]
        s.tone(j*.052,.181,k,'glass',g,14,pan=(-1)**j*.24)
        s.tone(j*.052,.102,k-12,'triangle',.31,14)
    for j,k in enumerate([81,86,93]):
        s.tone(.436+.032*j,.326,k,'glass',.51-.09*j,9,pan=(j-1)*.18,vib=.085,tail=.047)
    s.echo(.081,[.25,.095])
    yield s

def pulse():
    s=Sound(.079)
    s.tone(0,.027,[86,83],'thin',.88,6,tail=.004)
    s.tone(.026,.043,81,'square',1,22,tail=.009)
    yield s

    s=Sound(.255)
    for j,(k,d) in enumerate([(74,.036),(76,.036),(81,.036),(86,.097)]):
        s.tone(.036*j,d,k,'thin',.94,6 if j<3 else 17,tail=.005)
    s.tone(.111,.116,74,'triangle',.44,19)
    yield s

    s=Sound(.155)
    s.tone(0,.118,[79,79,76,74,72,69,67,65,64,62,61,57],'square',1,9,tick=.009)
    s.tone(.008,.124,[66,64,60,55,50,47],'triangle',.55,11,tick=.018)
    yield s

    s=Sound(.221)
    for j,(at,vol,key) in enumerate([(0,1,83),(.053,.86,71),(.106,.45,59)]):
        s.put(at,grit(.084,[13600,9300,6600,5700,4200,3000,2300,1900],(380,5750),29,119+j),vol*.72)
        s.tone(at,.085,[key-i for i in (0,7,13,18,24,26,29,31)],'square',vol,19,tick=.006)
        s.tone(at,.11,[key-i for i in (18,23,26,30,34,37,39)],'triangle',1.52*vol,15,tick=.007)
    yield s

    s=Sound(.29)
    s.put(0,grit(.04,[13000,9600,6500],(1650,7200),43,892),.37)
    s.tone(.001,.084,[62,57,55,50],'triangle',1.16,24)
    s.tone(.002,.055,[81,93,81,93,81,93],'thin',.84,13)
    for j in range(3):
        s.tone(.06+j*.061,.059,[88,88,95,95,88,95,95],'square',.77*(.46**j),11)
        s.tone(.06+j*.061,.056,76,'triangle',.45*(.5**j),14)
    yield s

    s=Sound(.71)
    for j,k in enumerate([62,69,76,81,67,74,81,86,69,76,86,93]):
        s.tone(.034*j,.034,k,'thin',1-.015*j,6,pan=(-1)**j*.13,tail=.004)
        s.tone(.034*j,.062,k-12,'triangle',.79,16)
    s.tone(.412,.171,[86,86,88,88,86,86,88,88,86],'square',.68,10,tick=.012,tail=.029)
    s.echo(.068,[.215,.102])
    yield s

if __name__=='__main__':
    for bank,sounds,levels in [('A',crystal(),[-22,-19,-21,-15,-17,-19]),('B',pulse(),[-23,-20,-22,-15,-18,-20])]:
        for i,sound in enumerate(sounds):sound.render(bank,i,levels[i])

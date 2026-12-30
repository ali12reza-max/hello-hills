# Makes ../sounds/*.mp3 and ../sounds.js: recorded instruments, every fourth half tone, one file for each.
# From the Fluid soundfont (CC BY 3.0) as rendered by github.com/gleitz/midi-js-soundfonts.  usage: make-sounds.py <work folder> <rush folder>
import sys,os,json,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
W,R=sys.argv[1:3];SR=32000;U='https://raw.githubusercontent.com/gleitz/midi-js-soundfonts/gh-pages/FluidR3_GM/%s-mp3/%s.mp3'
NM=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];name=lambda m:NM[m%12]+str(m//12-1)
LEAD=dict(fife='piccolo',bassoon='bassoon',koto='koto',accordion='accordion',flute='flute',fiddle='fiddle',brass='trumpet',reed='clarinet',oboe='oboe',bell='celesta',gamelan='vibraphone',erhu='violin',synth='acoustic_grand_piano',pluck='banjo',oud='acoustic_guitar_nylon',sitar='sitar',pan='pan_flute',kalimba='kalimba',steel='steel_drums')
os.makedirs(W,exist_ok=True);os.makedirs(R+'/sounds',exist_ok=True)
def note(a,bend=0):
    i,m,sec=a;f=f'{W}/{i}-{m}.mp3'
    if not os.path.exists(f):subprocess.run(['curl','-sSf','--retry','3','-m','40','-o',f,U%(i,name(m))],check=True)
    y=np.frombuffer(subprocess.run(['ffmpeg','-loglevel','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
    if np.abs(y).max()<.004: # outside the instrument: bend the nearest note it has
        if bend:return None
        for d in(4,8,12,16,20,24,28):
            for q in((m-d) if m>70 else (m+d),):
                z=note((i,q,sec),1)
                if z is not None:x=2**((m-q)/12);y=np.interp(np.arange(int(len(z)/x))*x,np.arange(len(z)),z).astype(np.float32);break
            else:continue
            break
    elif bend:return y
    k=int(np.argmax(np.abs(y)>np.abs(y).max()*.03));y=y[max(0,k-int(.004*SR)):][:int(sec*SR)];n=int(sec*SR);y=np.pad(y,(0,n-len(y)));y[-2400:]*=np.linspace(1,0,2400);e=np.sqrt(np.mean(y[:int(.35*SR)]**2));return y/e*.13
def build(out,parts):
    seq=[np.zeros(int(.4*SR))];tab={};t=.4
    for key,inst,ms,sec in parts:
        tab[key]=[ms[0],len(ms),round(t,3),sec+.05]
        for m in ms:seq+=[np.clip(note((inst,m,sec)),-.95,.95),np.zeros(int(.05*SR))];t+=sec+.05
    y=np.concatenate(seq).astype(np.float32);subprocess.run(['ffmpeg','-y','-loglevel','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k',f'{R}/sounds/{out}.mp3'],input=y.tobytes(),check=True)
    return out,{'first':round(int(np.argmax(np.abs(y)>.1))/SR,4),**tab}
jobs=[(k,[('n',v,list(range(54,95,4)),2.3)]) for k,v in LEAD.items()]+[('band',[('bass','acoustic_bass',list(range(28,53,4)),1.2),('chord','acoustic_guitar_steel',list(range(48,77,4)),1.2),('choir','choir_aahs',list(range(48,77,4)),2.8),('taiko','taiko_drum',[48],1.4)])]
with ThreadPoolExecutor(12) as ex:list(ex.map(note,[(i,m,s) for _,p in jobs for _,i,ms,s in p for m in ms]))
with ThreadPoolExecutor(4) as ex:o=dict(ex.map(lambda j:build(*j),jobs))
open(R+'/sounds.js','w').write('// Made by setup/make-sounds.py. For each set: lowest note, how many (4 half tones apart), start and length of a slot in seconds\nexport const SOUNDS='+json.dumps(o,separators=(',',':'))+';\n')
open(R+'/sounds/README.txt','w').write('Instruments from the Fluid soundfont (FluidR3_GM) by Frank Wen, Creative Commons Attribution 3.0, rendered by github.com/gleitz/midi-js-soundfonts. Cut with setup/make-sounds.py.\n')
print(len(o))

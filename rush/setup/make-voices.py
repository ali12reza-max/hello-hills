# Makes ../voices/*.mp3 and ../voices.js: the sung words of the old songs, and single syllables for all other tunes.
# usage: make-voices.py <folder with kokoro.onnx, voices.bin, thorsten/> <songs.json> <output folder>
# Voices: Kokoro (Apache 2.0) and Thorsten (CC0). A spoken line is cut into its syllables with the
# lengths the voice model reports, then every syllable is set on its note with the WORLD vocoder.
import sys,json,re,subprocess,os,numpy as np,onnx,onnxruntime as ort,pyworld as pw,soundfile as sf
D,SJ,OUT=sys.argv[1:4];SR=24000;FP=.005
VOW=set('aeiouyæøɐɑɒɔəɚɛɜɝɤɨɪɯʊʌœAIOWYᵻᵊ')
def session(path,op):
    q=path+'.dur.onnx'
    if not os.path.exists(q):
        m=onnx.load(path);n=[n for n in m.graph.node if n.op_type==op][0];m.graph.output.append(onnx.ValueInfoProto(name=n.output[0]));onnx.save(m,q)
    return ort.InferenceSession(q,providers=['CPUExecutionProvider'])
K=None;V=None;T=None
def vocab():
    import kokoro_onnx;return json.load(open(os.path.join(os.path.dirname(kokoro_onnx.__file__),'config.json')))['vocab']
VOC=vocab()
def speak(line,voice,speed):
    """line: list of syllables (IPA); returns audio at SR and for each syllable [start, vowel start, vowel end, end] in seconds"""
    global K,V,T
    chars=[];own=[]
    for i,(sy,gap) in enumerate(line):
        for c in sy:chars.append(c);own.append(i)
        if gap:chars.append(' ');own.append(i)
    if voice=='thorsten':
        T=T or session(D+'/thorsten/de_DE-thorsten-medium.onnx','Ceil');mp=json.load(open(D+'/thorsten/de_DE-thorsten-medium.onnx.json'))['phoneme_id_map']
        ids=[1,0];who=[-1,-1]
        for c,o in zip(chars+['.'],own+[len(line)]):ids+=mp[c]+[0];who+=[(o,c)]*2
        ids.append(2);who.append(-1)
        a,d=T.run(None,{'input':np.array([ids],np.int64),'input_lengths':np.array([len(ids)],np.int64),'scales':np.array([.3,1/speed,.3],np.float32)});a=a.squeeze();d=d.squeeze()*256/22050
        a=np.interp(np.arange(int(len(a)*SR/22050))*22050/SR,np.arange(len(a)),a)
    else:
        K=K or session(D+'/kokoro.onnx','Round');V=V or np.load(D+'/voices.bin')
        bad=[c for c in chars if c not in VOC];assert not bad,bad
        ids=[0]+[VOC[c] for c in chars]+[VOC['.'],0];who=[-1]+[(o,c) for o,c in zip(own,chars)]+[(len(line),'.'),-1]
        a,d=K.run(None,{'tokens':np.array([ids],np.int64),'style':V[voice][len(ids)-2].astype(np.float32).reshape(1,-1),'speed':np.array([speed],np.float32)});a=a.squeeze();d=d.squeeze();d=d/d.sum()*len(a)/SR
    t=np.concatenate([[0],np.cumsum(d)])
    if voice!='thorsten':t=np.maximum(0,t-.075) # Kokoro reports its times three frames late
    seg=[]
    for i in range(len(line)):
        ix=[j for j,w in enumerate(who) if w!=-1 and w[0]==i and w[1]!=' '];vx=[j for j in ix if who[j][1] in VOW] or ix
        v=[vx[0]];
        for j in ix:
            if j>v[-1] and (who[j][1] in VOW or who[j][1] in 'ː̃_ˌˈ'):v.append(j)
        seg.append([t[ix[0]],t[v[0]],t[v[-1]+1],t[ix[-1]+1]])
    return a.astype(np.float64),seg
def sing(line,notes,voice,speed=.8,shift=0,det=0,late=0):
    """notes: for each syllable a list of (start s, midi, length s); returns (first sample time, audio)"""
    a,seg=speak(line,voice,speed);f0,t=pw.harvest(a,SR,60,600,FP*1000);f0=pw.stonemask(a,f0,t,SR);sp=pw.cheaptrick(a,f0,t,SR);ap=pw.d4c(a,f0,t,SR);N=len(f0);pwr=10*np.log10(sp.sum(1)+1e-12)
    for s in seg: # leave out the silence that belongs to the last sounds
        i,j=int(s[1]/FP),max(int(s[2]/FP),int(s[1]/FP)+4);j=min(j,N-1);e=pwr[i:j];top=e.max();w=np.where(e>top-13)[0];s[1]=(i+w[0])*FP if (w[0]*FP)<.06 else s[1];tail=s[3]-s[2];s[2]=(i+w[-1]+1)*FP;s[3]=s[2]+tail if tail>.005 else s[2]
    t0=notes[0][0][0]-.35;end=notes[-1][-1][0]+notes[-1][-1][2]+.15;F=int((end-t0)/FP);src=np.full(F,-1.);tgt=np.zeros(F);gain=np.zeros(F);must=np.zeros(F,bool)
    for i,(s,ns) in enumerate(zip(seg,notes)):
        T0=ns[0][0];T1=ns[-1][0]+ns[-1][2];room=lambda i:.13 if i==0 else max(.05,min(.13,.34*notes[i-1][-1][2]));con=min(room(i),s[1]-s[0])
        if i+1<len(seg):
            nx=notes[i+1][0][0]-min(room(i+1),seg[i+1][1]-seg[i+1][0]);T1=min(T1,nx) if nx>T0+.06 else T1
        coda=min(.09,s[3]-s[2],(T1-T0)*.35);vs,ve=s[1],max(s[1]+.03,s[2]);h=min(.05,(ve-vs)*.35,(T1-T0-coda)*.3)
        xs=[T0-con,T0,T0+h,T1-coda-h,T1-coda,T1];ys=[max(s[0],s[1]-con*1.7),vs,vs+h,ve-h,ve,ve+coda]
        k=np.arange(max(0,int((T0-con-t0)/FP)),min(F,int((T1-t0)/FP)));x=k*FP+t0;src[k]=np.interp(x,xs,ys)
        q=np.zeros(len(k));
        for st,m,l in ns:q[x>=st-.03]=m
        q[q==0]=ns[0][1];mine=x>=T0-.045;tgt[k[mine]]=q[mine];must[k]=(x>=T0+.01)&(x<=T1-coda-.01)
        lv=np.percentile(sp[int(vs/FP):max(int(ve/FP),int(vs/FP)+2)].sum(1),70)**.5;g=np.minimum(1,(x-(T0-con))/.015+.05)*np.minimum(1,(T1-x)/.03);gain[k]=g/max(lv,1e-9)
    ok=src>=0;last=0
    for j in range(F): # a gliding pitch
        if tgt[j]==0:tgt[j]=last or 0
        last=tgt[j]
    first=tgt[tgt>0][0];tgt[tgt==0]=first;w=np.hanning(15);w/=w.sum();m=np.convolve(np.pad(tgt,7,'edge'),w,'valid')
    age=np.zeros(F)
    for j in range(1,F):age[j]=age[j-1]+FP if abs(tgt[j]-tgt[j-1])<.01 and ok[j] else 0
    x=np.arange(F)*FP;m=m+np.clip((age-.22)/.3,0,1)*.28*np.sin(2*np.pi*5.4*x)+.05*np.sin(2*np.pi*1.7*x+1)
    p=np.clip(src/FP,0,N-1.001);i0=p.astype(int);fr=(p-i0)[:,None];S=np.exp(np.log(sp[i0])*(1-fr)+np.log(sp[i0+1])*fr);A=ap[i0]*(1-fr)+ap[i0+1]*fr
    voiced=(f0[i0]>0)|must;A[must]=np.minimum(A[must],np.linspace(.02,.45,A.shape[1])[None]);hz=440*2**((m+shift+det/100-69)/12)*voiced*ok
    S=S*(gain[:,None]**2)+1e-16;S[~ok]=1e-16;y=pw.synthesize(hz.astype(np.float64),np.ascontiguousarray(S),np.ascontiguousarray(A),SR,FP*1000);return t0+late,y
def syl(txt):
    out=[]
    for w in txt.split():
        q=w.split('-')
        for i,s in enumerate(q):out.append((s,i==len(q)-1))
    return out
# words as syllables in IPA; a number after = says how many notes the syllable is held for
W={
'us':('am_puck','af_heart',[
 'jˈæŋ-ki dˈu-dəl wˈɛnt tu tˈWn ə','ɹˈId-ɪŋ ˈɔn ə pˈO-ni','stˈʌk ə fˈɛ-ðəɹ ˈɪn hɪz hˈæt ænd','kˈɔld ɪt mˌæ-kə-ɹˈO-ni','jˈæŋ-ki dˈu-dəl kˈip ɪt ˈʌp','jˈæŋ-ki dˈu-dəl dˈæn-di','mˈInd ðə mjˈu-zɪk ˈænd ðə stˈɛp ænd','wˈɪð ðə ɡˈɜɹlz bi hˈæn-di']),
'gb':('bm_george','bf_emma',[
 'ə-lˈæs mI lˈʌv=2 ju dˈu mi ɹˈɒŋ=2 tu kˈɑst mi ˈɒf=2 dɪs-kˈɜ-tjəs-li','ænd ˈI hæv lˈʌ=2-vɪd ju sˌO lˈɒŋ=2 dɪ-lˈIt-ɪŋ ˈɪn jɔ=2 kˈʌm-pə-ni','ɡɹˈin-slivz=2 wɒz ˈɔl mI ʤˈY=3','ɡɹˈin=2-slivz=2 wɒz mI dɪ-lˈIt','ɡɹˈin-slivz=2 wɒz mI hˈɑt ɒv ɡˈOld=2','ænd hˈu bʌt mI lˈA-di ɡɹˈin-slivz']),
'jp':('jf_alpha','jf_gongitsune',[
 'sa-kɯ-ɾa sa-kɯ-ɾa','ja-jo-i no so-ɾa=2 wa','mi-wa-ta-sɯ ka-ɡi=2-ɾi','ka-sɯ-mi ka kɯ-mo=2 ka','ni-o-i zo i-zɯ=2-ɾɯ','i-za-ja i-za-ja','mi-ni jɯ=2-kan=2']),
'de':('thorsten','thorsten',[
 'fʁˈɔø-də ʃˈøː-nɜ ɡˈœ-tɜ fˈʊŋ-kən','tˈɔx-tɜ ˈaʊs ə-lˈyː-zi-ʊm','vˈiːɾ bə-tʁˈeː-tən fˈɔø-ɜ tʁˈʊŋ-kən','hˈɪm-lɪ-ʃə dˈaɪn hˈaɪ-lɪç-tuːm','dˈaɪ-nə tsˈaʊ-bɜ bˈɪn-dən=2 vˈiː-dɜ','vˈas diː=2 mˈoː-də ʃtʁˈɛŋ ɡə-tˈaɪlt','ˈa-lə mˈɛn-ʃən vˈɛɾ-dən bʁˈyː-dɜ','voː dˈaɪn zˈanf-tɜ flˈyː-ɡəl vˈaɪlt']),
'mx':('em_alex','ef_dora',[
 'la kˌu-ka-ɾˈa-ʧa la kˌu-ka-ɾˈa-ʧa','ja nˈo pwˈe-ðe kˌa-mi-nˈaɾ','poɾ-ke nˈo tjˈe-ne poɾ-ke le fˈal-ta','ˈu-na pˈa-ta pˌa-ɾan-dˈaɾ']),
'ca':('ff_siwis','ff_siwis',[
 'a-lu-ˈɛ-tə ʒɑ̃-tˈij a-lu-ˈɛ-tə','a-lu-ˈɛ-tə ʒə tə ply-mə-ʁˈe','a-lu-ˈɛ-tə ʒɑ̃-tˈij a-lu-ˈɛ-tə','a-lu-ˈɛ-tə ʒə tə ply-mə-ʁˈe']),
'cn':('zf_xiaobei','zf_xiaoxiao',[
 'xau i two mei li tɤ=2 mwo li=2 xwa','xau i two mei li tɤ=2 mwo li=2 xwa','fən faŋ mei li=2 man ʈʂɨ ja','jou ɕjaŋ=2 jou pai=2 ɻən ɻən=2 kʰwa','ɻaŋ=2 wo lai ʨjaŋ=2 ni ʈʂai=2 ɕja','sʊŋ kei=2 pje=2 ɻən=2 ʨja mwo li xwa=2 mwo=2 li=2 xwa']),
}
def build(c,song,only=None):
    st=60/song['bpm']/4;notes=[[t*st,n+60,l*st*.97] for t,n,l in song['notes']];v1,v2,lines=W[c];male=v1[1:2]=='m' or v1=='thorsten'
    L=song['len']*st;PAD=.4;mix=np.zeros(int((L+1.2)*SR));k=0;chk=[]
    if c=='ca':
        for q in notes[len(notes)//2:]:q[1]-=12
    mean=lambda v:55 if v[1:2]=='m' or v=='thorsten' else 67
    M=sum(q[1]*q[2] for q in notes)/sum(q[2] for q in notes)
    for li,ln in enumerate(lines):
        S=[];cnt=[]
        for s,g in syl(ln):
            a,_,n=s.partition('=');S.append((a,g));cnt.append(int(n or 1))
        G=[]
        for n in cnt:G.append([tuple(x) for x in notes[k:k+n]]);k+=n
        assert all(G),(c,li,'more syllables than notes')
        for v,vol,det,late in((v1,1,0,0),(v2,.55,7,.014)):
            o,y=sing(S,G,v,shift=round((mean(v)-M)/12)*12,det=det,late=late);i=int((o+PAD)*SR);y=y*vol
            if i<0:y=y[-i:];i=0
            m=min(len(y),len(mix)-i);mix[i:i+m]+=y[:m]
            if not det:chk.append((li,i/SR,(i+m)/SR))
    assert k==len(notes),(c,'notes left',len(notes)-k)
    return mix,PAD,L
def master(y):
    # even out the loudness, then a soft limit
    e=np.sqrt(np.convolve(y*y,np.ones(2400)/2400,'same'))+1e-6;top=np.percentile(e,85);y=y*np.clip((top/e)**.5,.4,1.8);y=y/np.percentile(np.abs(y),99.5);y=np.tanh(y*1.1);return y*.85
def save(name,y):
    sf.write('/tmp/v.wav' if False else OUT+'/'+name+'.wav',y,SR);subprocess.run(['ffmpeg','-y','-loglevel','error','-i',OUT+'/'+name+'.wav','-ac','1','-b:a','48k',OUT+'/'+name+'.mp3'],check=True)
    return int(np.argmax(np.abs(y)>.1))/SR
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);songs=json.load(open(SJ));todo=(sys.argv[4].split(',') if len(sys.argv)>4 else [*W,'bank']);meta={}
    for c in todo:
        if c=='bank':
            mix=[];list_=[];slot=1.25;SY=[('la','lɑ'),('na','nɑ'),('hey','hˈA'),('oh','ˈO'),('ya','jɑ')];P=[60,65,70,75]
            for nm,ip in SY:
                for m in P:
                    y=np.zeros(int(slot*SR))
                    for v,vol,d,off in(('af_heart',1,0,0),('af_bella',.6,8,0),('am_michael',.5,-6,-12)):
                        o,z=sing([(ip,True)]*5,[[(j*2.,m,1.05)] for j in range(5)],v,shift=off,det=d);a=int((4-.12-o)*SR);z=z[a:a+len(y)]*vol;y[:len(z)]+=z
                    y*=np.minimum(1,np.arange(len(y))/200)*np.minimum(1,(len(y)-np.arange(len(y)))/2000);mix.append(y/np.sqrt(np.mean(y[4000:16000]**2))*.16)
            meta[c]={'first':save(c,np.clip(np.concatenate([np.zeros(int(.4*SR))]+mix),-.95,.95)),'pad':.4,'slot':slot,'on':.12,'syl':[a for a,_ in SY],'pitch':P};continue
        y,pad,L=build(c,songs[c]);meta[c]={'first':save(c,master(y)),'pad':pad,'len':L}
    json.dump(meta,open(OUT+'/meta-'+todo[0]+'.json','w'));print(meta)

import numpy as np,subprocess,re,json
def B(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af','highpass=f=300,highpass=f=300,lowpass=f=4500','-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
v,s,m=B('vol.wav'),B('sfxbus.wav'),B('mus.wav')
W=json.loads(re.search(r'WORDS=(\[\[.*?\]\])',open('../proj/src/words.js').read())[1])
r=lambda a,x,y:20*np.log10(np.sqrt((a[int(x*48e3):int(y*48e3)]**2).mean())+1e-7)
bad=[(round(a,2),w,round(r(v,a,b)-r(s,a,b),1)) for a,b,w in W if r(v,a,b)-r(s,a,b)<2.5]
print(len(W),'music gap',np.median([r(v,a,b)-r(m,a,b) for a,b,w in W]));print(bad)

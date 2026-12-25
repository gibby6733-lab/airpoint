// node snap.js out.jpg cols t1 t2 ...   (contact sheet; negative = shot index midpoint)
const {chromium}=require('playwright'),fs=require('fs'),{execSync}=require('child_process');
(async()=>{const [,,out,cols,...ts]=process.argv;const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message.slice(0,400)));p.on('console',m=>m.type()=='error'&&console.log(m.text().slice(0,300)));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForFunction('window.__ready',null,{timeout:60000});
const st=await p.evaluate('window.__starts'),D=await p.evaluate('window.__dur');let L=ts.map(q=>{if(!String(q).includes(":"))return q;const [i,f]=q.split(":").map(Number);return st[i]+((st[i+1]??D)-st[i])*f});if(ts[0]=='mid'){const [a,z]=[+ts[1],+ts[2]];L=st.map((s,i)=>s+((st[i+1]??D)-s)*(+ts[3]||.6)).slice(a,z)}
const d=fs.mkdtempSync(require('os').tmpdir()+'/sn-');let k=0;const t0=Date.now();for(const t of L){await p.evaluate(t=>window.__renderAt(+t),t);await p.screenshot({path:`${d}/${String(k++).padStart(3,'0')}.jpg`,type:'jpeg',quality:85})}
console.log(out,(Date.now()-t0)/L.length,'ms/frame');await b.close();execSync(`ffmpeg -y -v error -i ${d}/%03d.jpg -vf "scale=300:-1,tile=${cols}x${Math.ceil(L.length/cols)}" -frames:v 1 ${out}`)})()

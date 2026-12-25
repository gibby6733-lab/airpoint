// node render.js startFrame endFrame out.mp4
const {chromium}=require('playwright'),{spawn}=require('child_process');
(async()=>{const [,,a,z,out]=process.argv;const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files']});
const p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+process.cwd()+'/proj/index.html');await p.waitForFunction('window.__ready',null,{timeout:120000});
const f=spawn('ffmpeg',['-y','-v','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','-','-c:v','libx264','-preset','veryfast','-crf','14','-pix_fmt','yuv420p','-threads','1',out],{stdio:['pipe','inherit','inherit']});
for(let i=+a;i<+z;i++){await p.evaluate(t=>window.__renderAt(t),i/30);const j=await p.screenshot({type:'jpeg',quality:95});if(!f.stdin.write(j))await new Promise(r=>f.stdin.once('drain',r));if(i%60==0)console.log(i,Date.now())}
f.stdin.end();await new Promise(r=>f.on('close',r));await b.close();console.log('DONE',out)})()

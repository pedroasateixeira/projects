const { chromium } = require('playwright');
const fs=require('fs');
const FPS=30, DUR=15, N=FPS*DUR;
const dir='/tmp/claude-0/s/396794597719/scratchpad/v/frames/';
fs.mkdirSync(dir,{recursive:true});
const only=process.argv[2]?process.argv[2].split(',').map(Number):null; // tempos para prévia
(async()=>{
  const b=await chromium.launch();
  const W=only?1:4;
  const frames=only?only.map(t=>Math.round(t*FPS)):[...Array(N).keys()];
  await Promise.all([...Array(W)].map(async(_,w)=>{
    const ctx=await b.newContext({viewport:{width:1080,height:1920},deviceScaleFactor:1});
    const p=await ctx.newPage(); await p.goto('http://localhost:8766/video.html'); await p.evaluate(()=>window.ready);
    for(let k=w;k<frames.length;k+=W){
      const f=frames[k]; await p.evaluate(t=>setT(t),f/FPS);
      await p.screenshot({path:dir+(only?'p_':'f_')+String(f).padStart(4,'0')+(only?'.png':'.jpg'),...(only?{}:{type:'jpeg',quality:94})});
    }
    await ctx.close();
  }));
  await b.close();
})();

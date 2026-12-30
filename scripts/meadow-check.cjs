// Run from pet-app with Node and Playwright installed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:900,height:550}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    await page.addInitScript(()=>{
      let original;
      Object.defineProperty(window,'CatController',{
        get(){return original},
        set(v){original={...v,create(...args){
          const c=v.create(...args),update=c.update;
          window.testPet=c;
          c.update=(...params)=>{
            const p=update(...params);
            return window.testEdge ? {...p,x:window.testEdge,y:700} : p;
          };
          return c;
        }}}
      });
    });
    await page.goto(pathToFileURL(path.resolve(__dirname,'../index.html')).href+'#/avatar');
    await page.waitForSelector('.outdoor');
    for(const x of [1278,2]){
      await page.evaluate(x=>{window.testEdge=x;window.testPet.trigger('sleep')},x);
      await page.waitForTimeout(1450);
      const margin=await page.evaluate(()=>{
        const c=document.querySelector('#petCanvas'),{width:w,height:h}=c;
        const px=c.getContext('2d').getImageData(0,0,w,h).data;
        let gap=Infinity;
        for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(px[(y*w+x)*4+3]>20)
          gap=Math.min(gap,x,y,w-x-1,h-y-1);
        return gap;
      });
      assert.ok(Number.isFinite(margin)&&margin>3,'Pet must be visible with transparent padding');
    }
    await page.reload();await page.waitForSelector('.outdoor');
    let wins=0;
    for(const [mode,x,y] of [['chase',750,345],['toss',125,388],['chase',58,430]]){
      if(x===58)await page.setViewportSize({width:390,height:844});
      await page.click('[data-outing='+mode+']');await page.mouse.click(x,y);
      await page.waitForFunction(n=>AvatarRoom.debug().wins===n,++wins,{timeout:7000});
    }
    await page.click('.scene-pick');await page.waitForSelector('.landscape',{state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('Both edges, outdoor games, mobile layout and room switch passed');
  }finally{await browser.close()}
})();

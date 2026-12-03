// Local, offline canvas regression. Sample the drawn marker, not the toolbar percentage.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { createServer } from "vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const server = await createServer({root, mode:"android", server:{host:"127.0.0.1",port:0}, logLevel:"error"});
let browser;
try {
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage({viewport:{width:412,height:915},isMobile:true,hasTouch:true});
  await page.route("**/*", route => /^(http:\/\/127\.0\.0\.1:|blob:|data:)/.test(route.request().url()) && route.request().method()!=="POST" ? route.continue() : route.abort());
  await page.goto(server.resolvedUrls.local[0]+"?target=android&compatView=canvas");
  await page.waitForFunction(()=>Boolean(window.__imageStudioDebug?.getState));
  await page.getByRole("button",{name:"画布",exact:true}).click();
  await page.evaluate(async()=>{
    function fixture(bg,ink) {
      const c=document.createElement("canvas"); c.width=1000;c.height=700;
      const ctx=c.getContext("2d");ctx.fillStyle=bg;ctx.fillRect(0,0,1000,700);
      ctx.fillStyle=ink;ctx.fillRect(450,300,100,100);return c.toDataURL();
    }
    const task=fixture("#dd2222","#00ff00"), ref=fixture("#2244dd","#ff00ff");
    const original=await (await fetch(ref)).blob();
    const s=window.__imageStudioDebug.getState();
    for(const [k,v] of Object.entries({mode:"edit",tool:"pan",isRunning:false,jobsTotal:0,batchResults:[],resultGridOpen:false,
      currentImage:{id:"task",previewUrl:task,mode:"edit",createdAt:1}, sources:[{name:"blue.png",path:"",previewUrl:task,imageBlob:original}]}))s.setField(k,v);
  });
  const canvas=page.locator(".android-stage-host canvas").first();
  async function marker(reference=false){
    return canvas.evaluate((c, reference)=>{
      const {width:w,height:h}=c, d=c.getContext("2d").getImageData(0,0,w,h).data;
      let l=w,t=h,r=-1,b=-1;
      for(let i=0;i<d.length;i+=4){if((reference ? d[i]>220&&d[i+1]<35&&d[i+2]>220 : d[i+1]>220&&d[i]<35&&d[i+2]<35)&&d[i+3]>245){const p=i/4,x=p%w,y=Math.floor(p/w);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}}
      return {x:l,y:t,w:r-l+1,h:b-t+1};
    },reference);
  }
  async function settle(){await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));}
  await canvas.waitFor();for(let i=0;i<50 && (await marker()).w<1;i++)await page.waitForTimeout(70);
  const initial=await marker(); assert.ok(initial.w>5,JSON.stringify(initial));
  const cdp=await page.context().newCDPSession(page);
  async function pinch(locator,observe){
    const box=await locator.boundingBox(),x=box.x+box.width/2,y=box.y+box.height/2;
    const samples=[];
    const touch=async(type,points)=>{await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:points.map(([id,dx])=>({id,x:x+dx,y}))});await settle();};
    await touch("touchStart",[[1,-28]]);
    await touch("touchStart",[[1,-28],[2,28]]);
    for(const span of [36,48,60,44]){await touch("touchMove",[[1,-span],[2,span]]);samples.push(await observe());}
    await touch("touchEnd",[]);
    samples.push(await observe());return samples;
  }
  const sizes=await pinch(canvas,async()=>(await marker()).w);
  console.log("task marker pixels",initial,sizes);
  assert.ok(sizes[0]>initial.w && sizes[1]>sizes[0] && sizes[2]>sizes[1] && sizes[3]<sizes[2] && Math.abs(sizes[4]-sizes[3])<=2,"pinch/lift changed rendered bounds");
  await page.getByRole("button",{name:"重置视图",exact:true}).click();await settle();
  assert.deepEqual(await marker(),initial,"reset must restore drawn image position and dimensions");
  const rect=await canvas.boundingBox(), cx=rect.x+rect.width/2, cy=rect.y+rect.height/2;
  for(const [type,dx,dy] of [["touchStart",0,0],["touchMove",12,5],["touchMove",34,20],["touchEnd",0,0]]){
    await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{id:5,x:cx+dx,y:cy+dy}]});await settle();
  }
  const dragged=await marker();
  assert.ok(dragged.x>initial.x+15 && dragged.y>initial.y+8 && Math.abs(dragged.w-initial.w)<=1,"one-finger drag after zoom");
  await page.getByRole("button",{name:"重置视图",exact:true}).click();await settle();
  assert.deepEqual(await marker(),initial,"reset after pan");
  const src=page.getByTitle("双击查看参考图大图");
  const exit=page.getByRole("button",{name:"退出参考图",exact:true});
  const panel=page.locator(".android-canvas-stage-panel");
  async function doubleTap(){
    const b=await src.boundingBox(), x=b.x+b.width/2,y=b.y+b.height/2;
    await page.touchscreen.tap(x,y);
    await page.touchscreen.tap(x,y);
  }
  async function visibleMarker(ref){
    for(let i=0;i<50;i++){const m=await marker(ref);if(m.w>5)return m;await settle();}
    assert.fail("missing rendered "+(ref?"reference":"task")+" marker");
  }
  await page.setViewportSize({width:360,height:740});
  await src.tap();await settle();assert.equal(await exit.count(),0,"single tap must leave task visible");
  await page.waitForTimeout(380);
  const task=await page.evaluate(()=>window.__imageStudioDebug.getState().currentImage);
  for(const scenario of ["empty","task","completed","single","batch","failed","compare"]){
    await page.evaluate(({scenario,task})=>{
      const s=window.__imageStudioDebug.getState(), running=["single","batch"].includes(scenario);
      const fields={currentImage:scenario==="empty"?null:task,tool:"annotate",isRunning:running,
        jobsTotal:scenario==="single"?1:["empty","task","compare"].includes(scenario)?0:2,resultGridOpen:scenario==="completed",
        compareB:scenario==="compare"?task:null,jobGroupsByWorkspace:{},annotations:[{id:"keep",kind:"rect",color:"#111",x:5,y:5,width:10,height:10}],
        selectedAnnotationId:"keep",strokes:[{points:[5,5,10,10],size:4,erase:false}]};
      if(scenario==="failed")fields.jobGroupsByWorkspace={[s.activeWorkspaceId]:[{groupId:"g",createdAt:1,batchCount:2,apiMode:"images",slots:[{batchIndex:0,status:"failed"}]}]};
      Object.entries(fields).forEach(([k,v])=>s.setField(k,v));
    },{scenario,task});
    await settle();
    const snapshot=()=>page.evaluate(()=>{const s=window.__imageStudioDebug.getState();
      return [s.currentImage?.id,s.tool,s.annotations,s.strokes,s.maskDataURL,s.selectedAnnotationId,s.undoStack,s.redoStack];});
    const before=await snapshot();
    if(["single","batch","failed","completed"].includes(scenario))await panel.locator(".batch-grid-overlay").first().waitFor();
    if(scenario==="compare")await src.dblclick();else await doubleTap();
    await exit.waitFor({timeout:2500});
    const opened=await visibleMarker(true);
    assert.equal(await page.locator("dialog[open]").count(),0);
    assert.equal(await panel.locator(".batch-grid-overlay").count(),0);
    assert.equal(await marker().then(m=>m.w>0),false,"task must not show through");
    const bounds=await panel.boundingBox(),stage=await canvas.boundingBox(),header=await page.locator(".android-canvas-header").boundingBox(),back=await exit.boundingBox();
    assert.ok(stage.x>=bounds.x-1&&stage.y>=bounds.y-1&&stage.x+stage.width<=bounds.x+bounds.width+1&&stage.y+stage.height<=bounds.y+bounds.height+1);
    assert.ok(header.y+header.height<=bounds.y+1&&back.y>=bounds.y+bounds.height-1,"controls must not overlap header or stage");
    if(scenario==="empty"||scenario==="task"){
      const widths=await pinch(canvas,async()=>(await marker(true)).w);
      assert.ok(widths[2]>opened.w*1.8&&Math.abs(widths[4]-widths[3])<=2);
      await page.getByTitle("重置视图",{exact:true}).click();await settle();
      assert.deepEqual(await marker(true),opened);
      await page.getByTitle("放大画布",{exact:true}).click();await settle();assert.ok((await marker(true)).w>opened.w);
      await page.getByTitle("缩小画布",{exact:true}).click();await settle();assert.deepEqual(await marker(true),opened);
      const x=stage.x+stage.width/2,y=stage.y+stage.height/2;
      for(const [type,dx] of [["touchStart",0],["touchMove",15],["touchMove",35],["touchEnd",0]]){
        await cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{id:5,x:x+dx,y}]});await settle();
      }
      assert.ok((await marker(true)).x>opened.x+15);
      await page.keyboard.press("Delete"); await page.keyboard.press("Control+z");
      await page.getByTitle("重置视图",{exact:true}).click();await settle();assert.deepEqual(await marker(true),opened);
      await page.waitForTimeout(450); // The canvas suppresses accidental double taps immediately after a pinch.
      await page.touchscreen.tap(x,y);await page.touchscreen.tap(x,y);await settle();
      assert.ok((await marker(true)).w>opened.w*2,"canvas double tap zooms the original reference");
      await page.getByTitle("重置视图",{exact:true}).click();await settle();assert.deepEqual(await marker(true),opened);
      console.log(scenario,"reference marker pixels",opened.w,widths);
    }
    assert.deepEqual(await snapshot(),before,"viewing reference modified task editing state");
    if(scenario==="single"){
      await page.evaluate(task=>{const s=window.__imageStudioDebug.getState();s.setField("isRunning",false);s.setField("currentImage",{...task,id:"latest"});s.setField("canvasViewResetTick",s.canvasViewResetTick+1);},task);
      await settle();assert.deepEqual(await marker(true),opened,"background update displaced reference");
      await page.keyboard.press("Escape");
    } else await exit.click();
    await exit.waitFor({state:"detached"});
    if(["single","task"].includes(scenario))await visibleMarker(false);
    if(scenario==="single")assert.equal(await page.evaluate(()=>window.__imageStudioDebug.getState().currentImage.id),"latest");
    if(["completed","batch","failed"].includes(scenario))await panel.locator(".batch-grid-overlay").first().waitFor();
    if(scenario==="empty")assert.equal(await canvas.count(),0);
  }
  await page.evaluate(()=>window.__imageStudioDebug.getState().setField("sources",[{path:"",name:"invalid.png",previewUrl:"data:image/png,invalid"}]));
  await src.focus();await page.keyboard.press("Enter");
  await panel.getByRole("status").filter({hasText:"参考图加载失败"}).waitFor();
  await exit.click();
  console.log("inline reference regression passed");

  // Stub only the local test page's service bindings; no provider call or device credentials.
  await page.evaluate(()=>{
    window.go={backend:{Service:{GetStoredAPIKey:()=>"offline-fixture",ProbeUpstream:()=>({models:["fixture-text-a","fixture-text-b"]})}}};
    window.__imageStudioDebug.getState().openUpstreamConfig("app");
  });
  const preset=page.getByRole("button",{name:/FHL Responses 文本/});
  const form=page.getByRole("region",{name:"编辑上游配置"});
  await preset.click();await form.getByText("文本专用",{exact:true}).waitFor();
  assert.equal(await form.getByText("图像模型 ID",{exact:true}).count(),0);
  await form.getByRole("button",{name:"获取模型"}).click();
  const custom=form.getByPlaceholder("自定义模型 ID");
  await form.getByRole("combobox",{name:"选择文本模型"}).selectOption("fixture-text-b");
  assert.equal(await custom.inputValue(),"fixture-text-b");
  await custom.fill("fixture-custom");
  await form.getByRole("button",{name:"保存",exact:true}).click();
  await form.waitFor({state:"detached"});
  await page.evaluate(()=>window.__imageStudioDebug.getState().openUpstreamConfig("app"));
  await preset.click(); await custom.waitFor();assert.equal(await custom.inputValue(),"fixture-custom");
  await page.getByTitle("新建配置").click();
  await form.getByText("图像模型 ID",{exact:true}).waitFor();
  console.log("text profile: mocked list, selection, custom save/reopen and generation field passed");
} finally {await browser?.close();await server.close();}

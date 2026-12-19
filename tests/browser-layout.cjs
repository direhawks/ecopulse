/* Real browser regression checks; no dependency installation needed on GitHub Ubuntu runners. */
const {spawnSync} = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");
const dir = fs.mkdtempSync(path.join(os.tmpdir(),"ecopulse-layout-"));
try {
  const script = fs.readFileSync(path.join(__dirname,"..","ecopulse-card.js"),"utf8");
  const config = {
    language:"da",width:"auto",height:320,
    entities:{pv:{entity:"sensor.pv"},grid:{entity:"sensor.grid"},battery:[{entity:"sensor.output"}],home:{entity:"sensor.home"}},
    sensors:{battery_soc:"sensor.soc",price:"sensor.price",grid_status:"sensor.status",charging_speed:"sensor.rate",backup_reserve:"sensor.reserve",cell_temperature:"sensor.temp",charge_time:"sensor.charge",discharge_time:"sensor.discharge"},
    statistics:{solar_today:"sensor.solar1",solar_30d:"sensor.solar30",grid_today:"sensor.grid1",grid_30d:"sensor.grid30"}
  };
  const states = {"sensor.pv":0,"sensor.grid":214,"sensor.output":207,"sensor.home":207,"sensor.soc":69,"sensor.price":1.83,"sensor.status":"NET OK","sensor.rate":500,"sensor.reserve":70,"sensor.temp":28,"sensor.charge":"01:25","sensor.discharge":"02:30","sensor.solar1":0.07,"sensor.solar30":229.37,"sensor.grid1":12.19,"sensor.grid30":639.31};
  const page = `<!doctype html><meta charset="utf-8"><style>body{margin:0;font:14px system-ui;background:#30343b}#column{width:490px}</style>
<div id="column"><ecopulse-card id="card"></ecopulse-card></div><pre id="result">PENDING</pre>
<script>${script}</script>
<script>
const cfg=${JSON.stringify(config)}, states=${JSON.stringify(states)};
const el=document.querySelector("#card"),col=document.querySelector("#column");
const ok=(condition,message)=>{if(!condition)throw Error(message)};
function dimensions(width,height,manual=false,lang="da",stats=cfg.statistics,extra={}){
  col.style.width=width+"px";
  el.setConfig({...cfg,language:lang,width:manual?width:"auto",height,statistics:stats,...extra});
  el.hass={states:Object.fromEntries(Object.entries(states).map(([id,state])=>[id,{state:String(state)}]))};
  const root=el.shadowRoot,card=root.querySelector("ha-card"),stage=root.querySelector(".stage"),m=stage.getScreenCTM();
  ok(Math.abs(card.getBoundingClientRect().width-width)<1,"Incorrect card width: "+width);
  ok(Math.abs(card.getBoundingClientRect().height-height)<1,"Incorrect card height: "+height);
  ok(m && m.a>0 && Math.abs(m.a-m.d)<0.001,"Distorted or hidden artwork");
  return {root,card,stage,scale:m.a};
}
try{
  let d=dimensions(490,320);
  ok(d.scale>=0.53,"Artwork too small in the reported layout: "+d.scale);
  ok(getComputedStyle(d.root.querySelector(".stat-row")).flexDirection==="row","Statistics should sit side by side");
  ok(d.card.scrollHeight<=d.card.clientHeight+1,"Unexpected scrolling in 490×320 card");
  ok(d.root.querySelector('[data-flow="grid"]').getAttribute("d")==="M76.3 181H406.7","Grid direction wrong");
  col.style.width="610px";
  ok(Math.abs(d.card.getBoundingClientRect().width-610)<1,"Auto width not responding to container resize");
  d=dimensions(320,420);
  ok(getComputedStyle(d.root.querySelector(".stat-row")).flexDirection==="column","Statistics should stack in a narrow column");
  ok(d.card.scrollHeight<=d.card.clientHeight+1,"Unexpected narrow-card scroll");
  d=dimensions(760,420,true,"en");
  col.style.width="500px";
  ok(Math.abs(d.card.getBoundingClientRect().width-760)<1,"Explicit width unexpectedly adapted");
  dimensions(1200,240,true);
  dimensions(280,160,true); // very small cards may scroll, but artwork must remain visible and uniform
  d=dimensions(490,280,false,"da",{});
  ok(!d.root.querySelector(".stat-row"),"Unconfigured statistics must be hidden");
  // Check editor auto/manual and inversion controls in actual DOM, without HA backend.
  const editor=document.createElement("ecopulse-card-editor");
  document.body.append(editor);editor.setConfig(cfg);
  ok(!editor.querySelector('[data-input="width"]'),"Manual width field unexpectedly visible");
  let next;editor.addEventListener("config-changed",e=>next=e.detail.config);
  const mode=editor.querySelector('[data-input="width_mode"]');
  mode.value="manual";mode.dispatchEvent(new Event("change"));
  ok(next.width===760&&editor.querySelector('[data-input="width"]'),"Manual width selection failed");
  const toggle=editor.querySelector('[data-checkbox="entities.grid.invert_state_values"]');
  ok(toggle.checked,"Default grid inversion not checked");
  toggle.checked=false;toggle.dispatchEvent(new Event("change"));
  ok(next.entities.grid.invert_state_values===false,"Grid inversion toggle was not saved");
  const textBox=editor.querySelector('[data-input="text_scale"]');
  textBox.value="115";textBox.dispatchEvent(new Event("change"));
  ok(next.text_scale===115,"Text size control did not save");
  const iconBox=editor.querySelector('[data-input="icon_scale"]');
  iconBox.value="90";iconBox.dispatchEvent(new Event("change"));
  ok(next.icon_scale===90,"Icon size control did not save");
  editor.remove();
  // User's reference layout, with more vertical space and independent scaling.
  // DOM bounds are used instead of markup-only assertions to catch collisions.
  const rect=(root,sel)=>root.querySelector(sel).getBoundingClientRect();
  const separated=(a,b)=>a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1;
  for(const lang of ["da","en"]){
    for(const text_scale of [75,100,125]){
      for(const icon_scale of [75,100,125]){
        d=dimensions(430,426,false,lang,cfg.statistics,{text_scale,icon_scale});
        const r=d.root, q=sel=>rect(r,sel);
        const font=parseFloat(getComputedStyle(r.querySelector('[data-label="home-value"]')).fontSize);
        ok(Math.abs(font-24*text_scale/100)<0.1,"Font scale not independent");
        const icon=r.querySelector('[data-icon="battery"]').transform.baseVal.consolidate().matrix.a;
        ok(Math.abs(icon-1.05*icon_scale/100)<0.011,"Icon scale not independent");
        ok(separated(q('[data-label="home-label"]'),q('[data-timer="charge"]')),"Home label overlaps charge timer");
        ok(separated(q('[data-label="home-label"]'),q('[data-timer="discharge"]')),"Home label overlaps discharge timer");
        ok(q('[data-timer="discharge"]').top-q('[data-label="output-label"]').bottom>=36*d.scale,"Output label needs at least 36 SVG units of breathing room above discharge timer");
        ok(Math.abs(q('[data-timer="charge"]').top-q('[data-timer="discharge"]').top)<0.1,"Timer boxes must remain vertically aligned");
        ok(separated(q('[data-icon="house"]'),q('[data-timer="charge"]')),"House overlaps charge timer");
        ok(separated(q('[data-icon="house"]'),q('[data-timer="discharge"]')),"House overlaps discharge timer");
        const house=r.querySelector('[data-icon="house"]'), homeFlow=r.querySelector('[data-flow="home"]');
        const roof=new DOMPoint(0,-23).matrixTransform(house.transform.baseVal.consolidate().matrix);
        const homeEnd=homeFlow.getPointAtLength(homeFlow.getTotalLength());
        ok(Math.abs(homeEnd.x-roof.x)<0.01&&Math.abs(homeEnd.y-roof.y)<0.02,"Home flow disconnected from scaled roof");
        ok(separated(q('[data-icon="battery"]'),q('[data-label="output-value"]')),"Battery overlaps output value");
        ok(separated(q('[data-icon="house"]'),q('[data-label="home-value"]')),"House overlaps home value");
        for(const y of [30,57,84])ok(separated(q('[data-detail-label="'+y+'"]'),q('[data-detail-value="'+y+'"]')),"Detail labels overlap: "+lang+"/"+text_scale+"/"+y);
        const flow=r.querySelector('[data-flow="grid"]');
        const end=flow.getPointAtLength(flow.getTotalLength());
        const battery=r.querySelector('[data-icon="battery"]');
        ok(Math.abs(end.x-battery.transform.baseVal.consolidate().matrix.e)<0.01,"Grid flow disconnected from scaled icon");
        ok(d.card.scrollHeight<=d.card.clientHeight+1,"Unexpected scrolling in reference layout");
      }
    }
  }
  d=dimensions(490,460);
  // All 16 independent targets dispatch the documented HA more-info action.
  let events=[];
  document.addEventListener("hass-action",e=>events.push(e));
  const targets=Object.fromEntries([...d.root.querySelectorAll("[data-sensor]")].map(node=>[node.getAttribute("data-sensor"),node]));
  const expected={solar:"sensor.pv",grid:"sensor.grid",battery_soc:"sensor.soc",output:"sensor.output",home:"sensor.home",
    price:"sensor.price",grid_status:"sensor.status",charging_speed:"sensor.rate",backup_reserve:"sensor.reserve",cell_temperature:"sensor.temp",
    charge_time:"sensor.charge",discharge_time:"sensor.discharge",solar_today:"sensor.solar1",solar_30d:"sensor.solar30",grid_today:"sensor.grid1",grid_30d:"sensor.grid30"};
  ok(Object.keys(targets).length===16,"Missing or duplicate sensor action targets");
  for(const [key,entity] of Object.entries(expected)){
    const target=targets[key], bounds=target.getBoundingClientRect();
    ok(target.getAttribute("role")==="button" && target.getAttribute("tabindex")==="0","Not keyboard accessible: "+key);
    const hit=d.root.elementFromPoint(bounds.left+bounds.width/2,bounds.top+bounds.height/2);
    ok(hit?.closest("[data-sensor]")===target,"Sensor is obscured: "+key);
    hit.dispatchEvent(new MouseEvent("click",{bubbles:true,composed:true,cancelable:true}));
    const event=events.at(-1);
    ok(event.detail.config.entity===entity&&event.detail.config.tap_action.action==="more-info"&&event.detail.action==="tap"&&event.bubbles&&event.composed,"Wrong HA action: "+key);
  }
  ok(events.length===16,"Duplicate or lost click events");
  targets.home.focus();
  for(const key of ["Enter"," "])targets.home.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,composed:true,cancelable:true}));
  ok(events.length===18&&events.at(-1).detail.config.entity==="sensor.home","Keyboard does not open more-info");
  targets.home.dispatchEvent(new KeyboardEvent("keydown",{key:" ",repeat:true,bubbles:true,composed:true,cancelable:true}));
  ok(events.length===18,"Held key repeats the action");
  el.hass={states:Object.fromEntries(Object.entries({...states,"sensor.home":209}).map(([id,state])=>[id,{state:String(state)}]))};
  ok(d.root.activeElement===targets.home,"Focus or sensor target replaced on sensor refresh");
  // Exercise the real CSS animation timeline while values update repeatedly.
  const update=(changes)=>{el.hass={states:Object.fromEntries(Object.entries({...states,...changes}).map(([id,state])=>[id,{state:String(state)}]))}};
  update({"sensor.pv":100});
  const stage=d.root.querySelector(".stage"), card=d.root.querySelector("ha-card");
  const flows=Object.fromEntries(["solar","grid","home"].map(key=>[key,d.root.querySelector('[data-flow="'+key+'"]')]));
  const animations=Object.fromEntries(Object.entries(flows).map(([key,path])=>[key,path.getAnimations()[0]]));
  for(const [key,animation] of Object.entries(animations)){
    ok(animation,"Missing CSS animation: "+key);
    animation.currentTime=530;
  }
  const mutations=new MutationObserver(()=>{});
  mutations.observe(card,{subtree:true,childList:true});
  for(let i=0;i<30;i++){
    update({"sensor.pv":100+i,"sensor.home":210+i,"sensor.grid":220+i,"sensor.output":210+i,"sensor.soc":70+i/10,
      "sensor.status":i%2?"NET OK":"offline","sensor.price":1.9+i/100,"sensor.rate":510+i,
      "sensor.reserve":70+i/10,"sensor.temp":28+i/10,"sensor.charge":"01:"+i,"sensor.discharge":"02:"+i,
      "sensor.solar1":2+i,"sensor.solar30":300+i,"sensor.grid1":3+i,"sensor.grid30":600+i});
    ok(d.root.querySelector(".stage")===stage&&d.root.querySelector("ha-card")===card,"Card/diagram replaced by live update");
    for(const [key,path] of Object.entries(flows)){
      ok(d.root.querySelector('[data-flow="'+key+'"]')===path,"Flow element replaced: "+key);
      ok(path.getAnimations()[0]===animations[key]&&animations[key].currentTime>=530,"Flow animation restarted: "+key);
    }
    ok(d.root.activeElement===targets.home,"Keyboard focus lost on repeated refresh");
  }
  ok(mutations.takeRecords().length===0,"Live updates detached/recreated DOM children");
  mutations.disconnect();
  ok(d.root.querySelector('[data-label="home-value"]').textContent.includes("239"),"Home value did not update");
  ok(d.root.querySelector('[data-sensor="solar_today"]').textContent.includes("31"),"Statistic did not update");
  update({"sensor.pv":0,"sensor.grid":-200,"sensor.output":"unavailable"});
  ok(!d.root.querySelector('[data-flow="solar"]')&&d.root.querySelector('[data-flow-slot="solar"]')===flows.solar,"Inactive solar slot removed");
  ok(getComputedStyle(flows.solar).display==="none","Inactive solar still visible");
  ok(d.root.querySelector('[data-flow="grid"]')===flows.grid&&flows.grid.getAttribute("d")==="M406.7 181H76.3","Grid direction failed during live refresh");
  ok(flows.grid.getAnimations()[0]===animations.grid&&flows.home.getAnimations()[0]===animations.home,"Other flows restarted when solar stopped/direction changed");
  ok(d.root.querySelector('[data-sensor="output"]').getAttribute("data-entity")==="sensor.home","Output fallback target not updated live");
  update({"sensor.pv":100,"sensor.grid":214});
  ok(d.root.querySelector('[data-flow="solar"]')===flows.solar&&flows.solar.getAnimations().length===1,"Solar did not resume on same path");
  ok(flows.home.getAnimations()[0]===animations.home,"Home restarted when solar resumed");
  ok(d.root.querySelector('[data-sensor="output"]').getAttribute("data-entity")==="sensor.output","Output target did not recover");
  el.setConfig({...cfg,language:"da",width:"auto",height:460,statistics:cfg.statistics});
  ok(d.root.querySelector(".stage")===stage,"Identical config unexpectedly recreated diagram");
  d=dimensions(490,460,false,"da",cfg.statistics,{animate_flows:false});
  ok(d.root.querySelector('[data-flow="grid"]').getAnimations().length===0,"Disabled animation ignored");
  d=dimensions(490,460,false,"en",{}, {sensors:{}});
  ok(!d.root.querySelector('[data-sensor="price"]')&&!d.root.querySelector('[data-sensor="discharge_time"]'),"Unconfigured sensor is clickable");
  ok(!d.root.querySelector('[data-sensor="solar_today"]'),"Unconfigured statistic is clickable");
  d=dimensions(490,460,false,"en",cfg.statistics, {entities:{...cfg.entities,battery:[]}});
  ok(d.root.querySelector('[data-sensor="output"]').getAttribute("data-entity")==="sensor.home","Output fallback opens wrong sensor");
  document.querySelector("#result").textContent="ECO_LAYOUT_PASS";
}catch(e){document.querySelector("#result").textContent="ECO_LAYOUT_FAIL: "+e.message;}
</script>`;
  fs.writeFileSync(path.join(dir,"layout.html"),page);
  const chrome = process.env.CHROME_BIN || ["google-chrome","google-chrome-stable","chromium","chromium-browser"].find(x=>spawnSync("which",[x],{stdio:"ignore"}).status===0);
  assert.ok(chrome,"Chrome or Chromium is required for browser tests");
  const args=["--headless","--disable-gpu","--no-sandbox","--disable-dev-shm-usage","--no-first-run","--user-data-dir="+path.join(dir,"profile"),"--window-size=1280,900","--dump-dom","file://"+path.join(dir,"layout.html")];
  const result=spawnSync(chrome,args,{encoding:"utf8",timeout:60000,maxBuffer:4*1024*1024});
  const report=result.stdout?.match(/<pre id="result">([^<]+)<\/pre>/)?.[1];
  assert.equal(result.status,0,result.stderr);
  assert.equal(report,"ECO_LAYOUT_PASS",report || result.stderr);
  console.log("Browser layout: six sizes, 18 scale combinations, connections, label spacing, 16 sensor actions, 30 live refreshes with uninterrupted animation timelines and editor controls passed.");
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}

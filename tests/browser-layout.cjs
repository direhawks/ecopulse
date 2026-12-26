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
  const layers=root.querySelectorAll(".stage-wrap > svg.stage");
  ok(layers.length===3 && layers[1].classList.contains("ep-lines"),"Missing isolated flow layer");
  for(const layer of layers){
    const t=layer.getScreenCTM();
    ok(["a","d","e","f"].every(k=>Math.abs(t[k]-m[k])<.001),"Misaligned SVG layers");
  }
  return {root,card,stage:root.querySelector(".stage-wrap"),scale:m.a};
}
try{
  let d=dimensions(490,320);
  const gridPath=d.root.querySelector('[data-flow="grid"]');
  const lineLayer=gridPath.ownerSVGElement;
  ok(getComputedStyle(d.root.querySelector(".ep-devices")).zIndex==="1","Flows may obscure foreground devices");
  ok(lineLayer.classList.contains("ep-lines") && !lineLayer.querySelector("text,image,[data-entity]"),"Moving layer contains static artwork");
  ok(getComputedStyle(lineLayer).pointerEvents==="none","Flow layer intercepts sensor actions");
  const animation=gridPath.getAnimations()[0];
  for (const [key,time] of [["charge","01:24"],["discharge","02:29"],["charge","00:59"]]) {
    el.hass={states:{...el.hass.states,["sensor."+key]:{state:time}}};
    ok(d.root.querySelector('[data-timer="'+key+'"] text:last-child').textContent===time,"Stale "+key);
    ok(d.root.querySelector('[data-flow="grid"]')===gridPath && gridPath.getAnimations()[0]===animation,"Timer restarted flow");
  }
  const update = changes => {
    const readings = {...el.hass.states};
    for (const [key,value] of Object.entries(changes)) readings["sensor."+key]={state:String(value)};
    el.hass={states:readings};
  };
  const flow = id => d.root.querySelector('[data-flow="'+id+'"]');
  update({pv:57,grid:423,home:411,output:411,charge:"12 t 45 m"});
  const paths=["solar","grid","home"].map(flow);
  const animations=paths.map(path=>path.getAnimations()[0]);
  ok(animations.every(Boolean),"Expected three active animations");
  for (let i=0;i<10;i++) {
    update({pv:58+i,grid:424+i,home:412+i,output:412+i,charge:"12 t "+(44-i)+" m",grid1:4.08+i});
    update({grid:425+i,home:413+i,output:413+i});
    paths.forEach((path,j)=>ok(path.isConnected && path.getAnimations()[0]===animations[j],"Mixed readings restarted flow "+j));
  }
  ok(d.stage.textContent.includes("434") && d.stage.textContent.includes("12 t 35 m"),"Stale mixed readings");
  update({pv:0,grid:-220});
  ok(!flow("solar") && flow("grid").getAttribute("d")==="M406.7 181H76.3","Wrong live flow state");
  ok(flow("home").getAnimations()[0]===animations[2],"Other paths interrupted home");
  update({grid:0,home:"unavailable"});
  const tracks=d.stage.querySelectorAll(".flow-track");
  ok(tracks.length===3 && !d.stage.querySelector(".flow-active"),"Idle connections must show only their tracks");
  for (const track of tracks) {
    const css=getComputedStyle(track);
    ok(track.getTotalLength()>0 && css.stroke!=="none" && Number(css.opacity)>0 && css.visibility==="visible" && css.display!=="none","Invisible idle track");
  }
  update(states);
  d=dimensions(490,320);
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
  const menu=cmd=>editor.shadowRoot.querySelector('[data-cmd="'+cmd+'"]').click();
  let next;editor.addEventListener("config-changed",e=>next=e.detail.config);
  const resize=(key,value)=>{
    const slider=editor.shadowRoot.querySelector('[data-dimension="'+key+'"]');
    slider.value=value;slider.dispatchEvent(new Event("input"));
    ok(slider.previousElementSibling.textContent===value+" px","Missing live pixel value");
    el.setConfig(next);
  };
  col.style.width="600px";
  resize("height",460);
  ok(next.width==="auto","Changing height disabled automatic width");
  resize("width",430);
  const diagram=el.shadowRoot.querySelector(".stage");
  const baseline=diagram.getScreenCTM().a;
  const statsHeight=el.shadowRoot.querySelector(".stat-row").getBoundingClientRect().height;
  const pathBefore=el.shadowRoot.querySelector('[data-flow="grid"]');
  resize("height",241);resize("width",225);
  const matrix=diagram.getScreenCTM();
  ok(Math.abs(matrix.a-matrix.d)<0.001 && Math.abs(matrix.a/baseline-.5)<.04,"Uneven or missing diagram scaling");
  ok(el.shadowRoot.querySelector('[data-flow="grid"]')===pathBefore,"Sizing restarted animations");
  ok(Math.abs(el.shadowRoot.querySelector(".stat-row").getBoundingClientRect().height/statsHeight-.5)<.05,"Statistics did not scale");
  const frame=el.shadowRoot.querySelector("ha-card");
  ok(frame.offsetWidth===225 && frame.offsetHeight===241,"Incorrect physical card dimensions");
  resize("width",800);ok(frame.offsetWidth===600,"Card wider than column");
  menu("autoWidth");ok(next.width==="auto"&&next.height===241,"Auto width changed height");
  menu("resetSize");ok(!next.scale_card && next.height===460 && next.width==="auto","Reset failed");
  menu("scope:all");menu("panel:card");
  resize("width",490);
  ok(next.width===490,"Manual width selection failed");
  const toggle=editor.shadowRoot.querySelector('[data-checkbox="entities.grid.invert_state_values"]');
  ok(toggle.checked,"Default grid inversion not checked");
  toggle.checked=false;toggle.dispatchEvent(new Event("change"));
  ok(next.entities.grid.invert_state_values===false,"Grid inversion toggle was not saved");
  menu("back");menu("panel:sizes");
  const textBox=editor.shadowRoot.querySelector('[data-input="text_scale"]');
  textBox.value="115";textBox.dispatchEvent(new Event("change"));
  ok(next.text_scale===115,"Text size control did not save");
  const iconBox=editor.shadowRoot.querySelector('[data-input="icon_scale"]');
  iconBox.value="90";iconBox.dispatchEvent(new Event("change"));
  ok(next.icon_scale===90,"Icon size control did not save");
  const change=(key,v)=>{
    const target=editor.shadowRoot.querySelector('[data-input="'+key+'"]');
    target.value=v;target.dispatchEvent(new Event("change"));
  };
  menu("back");menu("panel:surface");
  change("appearance.background","#445566");change("appearance.opacity","35");
  menu("back");menu("panel:space");change("appearance.margin_left","12");
  menu("back");menu("back");menu("fold:power");menu("scope:gridPower");menu("panel:colors");
  change("styles.gridPower.value_color","#ff0077");
  menu("back");menu("panel:sizes");change("styles.gridPower.icon_scale","120");
  ok(next.styles.gridPower.icon_scale===120 && next.icon_scale===90,"Icon inheritance");
  el.setConfig({...next,width:"auto"});
  const live=el.shadowRoot, paint=q=>getComputedStyle(live.querySelector(q));
  ok(paint("ha-card").opacity==="1" && (paint("ha-card").backgroundImage.includes("0.35") || paint("ha-card").backgroundImage.includes("35%")),"Surface opacity");
  ok(paint(".panel-bg").fillOpacity==="1" && getComputedStyle(el).paddingLeft==="12px","Margin or opacity isolation");
  ok(paint('[data-reading="gridPower"]').fill==="rgb(255, 0, 119)","Grid colour");
  ok(live.querySelector('[data-icon="grid"]').getAttribute("transform").includes("scale(1.38)"),"Individual icon");
  menu("reset:styles.gridPower.icon_scale");
  ok(next.styles.gridPower.icon_scale==null && next.icon_scale===90,"Reset to parent");
  menu("back");menu("panel:rules");menu("add");
  el.setConfig(next);
  ok(paint('[data-reading="gridPower"]').fill==="rgb(121, 199, 255)","Rule override");
  menu("back");menu("panel:entity");
  ok(editor.shadowRoot.querySelector("ha-entity-picker").value==="sensor.grid","Sensor mapping");
  menu("back");menu("panel:icon");change("styles.gridPower.icon","mdi:transmission-tower");
  el.setConfig(next);
  ok(live.querySelector('[data-icon="grid"] ha-icon').getAttribute("icon")==="mdi:transmission-tower","Custom icon");
  menu("back");menu("back");menu("scope:all");menu("panel:background");
  const slider=editor.shadowRoot.querySelector('[data-range="appearance.panel_opacity"]');
  slider.value="43";slider.dispatchEvent(new Event("input"));
  el.setConfig(next);
  ok(paint(".panel-bg").fillOpacity==="0.43" && paint(".stage").opacity==="1","Independent panel fill");
  slider.dispatchEvent(new Event("change"));
  menu("back");menu("panel:copy");menu("clear");
  ok(!next.appearance && !next.icon_scale && next.styles.gridPower.icon,"Global reset erased an override");
  menu("back");menu("panel:flow");
  const corner=editor.shadowRoot.querySelector('[data-range="appearance.flow_radius"]');
  ok(corner.value==="5","Missing default path radius");
  for(const radius of [0,9,3]){
    corner.value=String(radius);
    corner.dispatchEvent(new Event("input"));
    el.setConfig(next);
    ok(next.appearance.flow_radius===radius,"Radius not saved");
    for(const id of ["solar","house"]){
      const path=live.querySelector('[data-line="'+id+'"] .flow-track');
      ok((path.getAttribute("d").match(/A/g)||[]).length===(radius?(id==="solar"?2:1):0),"Corner count");
      ok(Math.abs(path.getPointAtLength(path.getTotalLength()).x-(id==="solar"?455:260))<0.01,"Endpoint moved");
    }
  }
  corner.dispatchEvent(new Event("change"));
  menu("reset:appearance.flow_radius");
  ok(next.appearance.flow_radius==null,"Radius reset failed");
  // Drive the real renderer through the public ThemePulse clock contract.
  let tick=null,subscriptions=0;
  const setRate=rate=>{
    el.pulseFrameClock={rate,subscribe(fn,max){
      ok(max===120 && !tick,"Duplicate or uncapped flow clock");
      tick=fn;subscriptions++;
      return ()=>{tick=null};
    }};
    el.dispatchEvent(new Event("pulse-clock-change"));
  };
  setRate(15);
  for(const name of ["Nordlys","Ravglas","Iskrystal","Signal","Silkebånd","Perler","Kredsløb","Ekko","Lysbro","Stjernestøv"]){
    const option=editor.shadowRoot.querySelector('[data-input="appearance.effect"] option[value="'+name+'"]');
    ok(option && option.textContent===name,"Missing unnumbered effect "+name);
    change("appearance.effect",name);
    update({pv:335,grid:-80,home:400});
    el.setConfig(next);
    const canvases=[...live.querySelectorAll("canvas[data-kind]")];
    ok(canvases.length===3 && !!tick,"Expected a shared clock for "+name);
    const snapshots=()=>canvases.map(c=>{
      const pixels=c.getContext("2d").getImageData(0,0,c.width,c.height).data;
      ok(pixels.some(v=>v>0),"Empty strip "+name);
      return c.toDataURL();
    });
    const before=snapshots();
    tick(performance.now()+1000/15);
    ok(snapshots().every((s,i)=>s!==before[i]),"Frozen pattern "+name);
    const count=subscriptions;
    update({pv:324,home:402});
    ok(subscriptions===count && live.querySelector("canvas[data-kind]")===canvases[0],"Reading restarted "+name);
  }
  setRate(0);ok(!tick,"Static flow still running");
  setRate(120);ok(!!tick,"High refresh clock missing");
  update({pv:0,grid:0,home:0});
  ok(!tick && !live.querySelector("canvas[data-kind]") && live.querySelectorAll(".flow-track").length===3,"Idle flow leak");
  delete el.pulseFrameClock;
  el.dispatchEvent(new Event("pulse-clock-change"));
  change("appearance.effect","Laser");
  change("styles.solarPower.effect","Neonrør");
  change("styles.gridPower.effect","LED-strip");
  change("styles.housePower.dash_color","#fe6789");
  menu("back");menu("panel:card");
  for(const name of ["ion","steam","ice","kyoto","miami","forest","moon","voltage","sorbet","eclipse"]){
    change("theme",name);
    ok(next.theme===name && next.styles.gridPower.effect==="LED-strip","Theme lost path setting");
    el.setConfig({...next,styles:{...next.styles,gridPower:{effect:"LED-strip"}}});
    update({pv:335,grid:80,home:400,soc:63});
    const images=live.querySelectorAll("[data-icon] image");
    ok(images.length===4 && [...images].every(im=>im.getAttribute("href").startsWith("data:image/webp;base64,")),"Missing 3D icons "+name);
    const path=live.querySelector('[data-flow="grid"]');
    ok(live.querySelectorAll(".ep-effect").length===3 && path.querySelectorAll("path").length===4,"Missing animated tracks");
    ok(live.querySelector('[data-flow="home"] [stroke="#fe6789"]'),"Theme replaced dash colour");
    update({pv:0,soc:68,home:395});
    ok(live.querySelector('[data-reading="batteryLevel"]').textContent==="68%","Battery reading stale");
    ok(live.querySelector('[data-flow="grid"]')===path && !live.querySelector('[data-flow="solar"]'),"Flow interruption");
    ok(live.querySelectorAll(".flow-track").length===3,"Missing idle track");
  }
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
        const solarTrack=r.querySelector('[data-line="solar"] .flow-track');
        const point=(path,at,x,y)=>{const p=path.getPointAtLength(at);return Math.hypot(p.x-x,p.y-y)<0.04;};
        // Sample straight legs from their own ends, independent of browser arc-length approximation.
        const endAt=solarTrack.getTotalLength();
        const solarEnd=solarTrack.getPointAtLength(endAt);
        ok(point(solarTrack,5,260,128),"Solar start not vertical");
        for(const at of [32,100,184])
          ok(Math.abs(solarTrack.getPointAtLength(at).y-134)<0.01,"Solar crossbar not horizontal");
        ok(Math.abs(solarEnd.y-(201-45*icon))<0.02 && solarEnd.y-139>=3,"Solar endpoint misaligned "+[solarEnd.x,solarEnd.y,icon,solarTrack.getAttribute("d")]);
        ok(point(solarTrack,endAt-2.5,455,solarEnd.y-2.5),"Solar end not vertical");
        ok(point(homeFlow,homeFlow.getTotalLength()-18,260,roof.y-18),"Home leg not vertical "+homeFlow.getAttribute("d"));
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
  ok(d.root.activeElement?.getAttribute("data-sensor")==="home","Focus lost on sensor refresh");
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
  console.log("Browser layout: six sizes, 18 scale combinations, connections, label spacing, 16 sensor actions and editor controls passed.");
} finally {
  fs.rmSync(dir,{recursive:true,force:true});
}

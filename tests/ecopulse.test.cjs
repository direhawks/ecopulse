/* EcoPulse tests. Run with: node --test tests/*.test.cjs */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function setup() {
  const elements = new Map();
  class Element {
    constructor() {this.isConnected = true;this.innerHTML="";}
    attachShadow() {this.shadowRoot = {innerHTML:"",addEventListener(){}};}
    querySelectorAll() {return [];}
    dispatchEvent() {}
  }
  const context = {
    HTMLElement: Element,
    customElements: {get: (name) => elements.get(name), define: (name, value) => elements.set(name,value)},
    window: {customCards: []},
    Intl,
  };
  const src = fs.readFileSync(path.join(__dirname, "..", "ecopulse-card.js"),"utf8");
  vm.runInNewContext(src, context, {filename: "ecopulse-card.js", timeout: 5000});
  return {Card: elements.get("ecopulse-card"),Editor:elements.get("ecopulse-card-editor"),customCards:context.window.customCards};
}
const base = {
  type: "custom:ecopulse-card",
  language: "da",
  width: 760,
  height: 420,
  entities: {pv:{entity:"sensor.pv"},grid:{entity:"sensor.grid",invert_state_values:true},
    battery:[{entity:"sensor.batt"}],home:{entity:"sensor.home"}},
  sensors: {battery_soc:"sensor.soc",price:"sensor.price",grid_status:"sensor.status"}
};
function render(Card, config=base, states={}) {
  const card=new Card();card.setConfig(config);
  card.hass={states:Object.fromEntries(Object.entries(states).map(([id,state])=>[id,{state:String(state)}]))};
  return card.shadowRoot.innerHTML;
}
const demo={"sensor.pv":1000,"sensor.grid":469,"sensor.batt":455,"sensor.home":455,
  "sensor.soc":74,"sensor.price":2.02,"sensor.status":"GRID OK","sensor.solar1":2.84};

test("standalone card and editor register without Compact Power Card",()=>{
  const {Card,Editor,customCards}=setup();
  assert.ok(Card);assert.ok(Editor);assert.equal(customCards[0].type,"ecopulse-card");
});

test("Danish and English translate all visible built-in labels",()=>{
  const {Card,Editor}=setup();
  const da=render(Card,{...base,language:"da"},demo);
  const en=render(Card,{...base,language:"en"},demo);
  assert.match(da,/AKTUEL ELPRIS/);assert.match(da,/HUSFORBRUG/);
  assert.match(en,/ELECTRICITY PRICE/);assert.match(en,/HOME CONSUMPTION/);
  assert.match(en,/GRID IMPORT/);assert.match(en,/CHARGING/);assert.match(en,/DISCHARGING/);
  const e=new Editor();e.open="stats";e.setConfig({...base,language:"en"});
  assert.match(e.shadowRoot.innerHTML,/Solar production today/);e.scope="all";e.panel="card";e.render();assert.match(e.shadowRoot.innerHTML,/Language/);
  assert.doesNotMatch(e.shadowRoot.innerHTML,/Solproduktion i dag/);
});

test("battery display reads actual SOC, not backup reserve",()=>{
  const {Card}=setup();
  const html=render(Card,base,{...demo,"sensor.soc":21});
  assert.match(html,/>21%<\/text>/);assert.match(html,/ECOFLOW/);
  assert.doesNotMatch(html,/>70%<\/text>/);
  const missing=render(Card,base,{"sensor.pv":0});
  assert.doesNotMatch(missing,/>74%<\/text>/);
});

test("energy statistic groups hide when unconfigured, even if sensor values exist",()=>{
  const {Card}=setup();
  const none=render(Card,base,demo);
  assert.doesNotMatch(none,/class="stat-row"/);
  const partial=render(Card,{...base,statistics:{solar_today:"sensor.solar1"}},demo);
  assert.match(partial,/SOLPRODUKTION/);
  assert.doesNotMatch(partial,/FORBRUG FRA ELNET/);
  assert.doesNotMatch(partial,/Seneste 30 dage/);
  assert.match(partial,/2,84/);
});

test("energy statistics show both groups with independent day and month sensors",()=>{
  const {Card}=setup();
  const c={...base,language:"en",statistics:{solar_today:"sensor.solar1",
    solar_30d:"sensor.solar2",grid_today:"sensor.grid1",grid_30d:"sensor.grid2"}};
  const html=render(Card,c,{...demo,"sensor.solar2":66,"sensor.grid1":4,"sensor.grid2":120});
  assert.match(html,/SOLAR PRODUCTION/);assert.match(html,/GRID CONSUMPTION/);
  assert.match(html,/Last 30 days/);assert.match(html,/66.00/);assert.match(html,/120.00/);
});

test("manual size never stretches the SVG, including extreme dimensions",()=>{
  const {Card}=setup();
  for(const [w,h] of [[760,420],[430,800],[1200,240],[170,160],[2500,1200]]) {
    const html=render(Card,{...base,width:w,height:h},demo);
    assert.ok(html.includes("--ep-width:"+w+"px"));
    assert.ok(html.includes("--ep-height:"+h+"px"));
    assert.ok(html.includes('viewBox="0 0 520 422"'));
    assert.ok(html.includes('preserveAspectRatio="xMidYMid meet"'));
    assert.ok(html.includes('class="stage-wrap"'));
    assert.ok(html.includes('class="stage"'));
  }
});

test("flow direction follows the original EcoFlow grid sign convention",()=>{
  const {Card}=setup();
  const incoming=render(Card,{...base,language:"en"},demo);
  assert.match(incoming,/GRID IMPORT/);
  assert.match(incoming,/data-flow="grid"[^>]+d="M76.3 181H406.7"/);
  const exportFlow=render(Card,{...base,language:"en"},{...demo,"sensor.grid":-469});
  assert.match(exportFlow,/GRID EXPORT/);
  assert.match(exportFlow,/data-flow="grid"[^>]+d="M406.7 181H76.3"/);
});

test("no old custom card registration or remote assets",()=>{
  const src=fs.readFileSync(path.join(__dirname,"..","ecopulse-card.js"),"utf8");
  assert.doesNotMatch(src,/customElements\.define\(["']compact-power-card/);
  assert.doesNotMatch(src,/https?:\/\/(?!example\.com)/);
  assert.match(src,/show_logo/);
});


test("migrates nested optional labels and does not misreport missing solar as zero",()=>{
 const {Card}=setup();
 const c={...base,sensors:{},entities:{...base.entities,battery_labels:[{entity:"sensor.temp",icon:"mdi:heat-wave"}],devices:[{entity:"sensor.time",icon:"mdi:battery-positive"}]}};
 const html=render(Card,c,{"sensor.temp":23.7,"sensor.time":"12:30"});
 assert.match(html,/23,7/);assert.match(html,/12:30/);assert.doesNotMatch(html,/data-flow="solar"/);
});

test("auto width tracks the parent column; numeric widths remain fixed",()=>{
  const {Card,Editor}=setup();
  for(const width of ["auto",undefined]) {
    const html=render(Card,{...base,width},demo);
    assert.match(html,/--ep-width:100%;--ep-height:420px;--ep-text-scale:1/);
  }
  assert.match(render(Card,{...base,width:490},demo),/--ep-width:490px/);
  const editor=new Editor();editor.scope="all";editor.panel="card";editor.setConfig({...base,width:"auto",language:"en"});
  assert.match(editor.shadowRoot.innerHTML,/Automatic \(column width\)/);
  assert.match(editor.shadowRoot.innerHTML,/Auto · 430 px/);
  assert.match(editor.shadowRoot.innerHTML,/Invert grid sensor sign/);
  editor.setConfig({...base,width:490});
  assert.match(editor.shadowRoot.innerHTML,/data-dimension="width"[^>]+value="490"/);
});

test("reported live case: positive AC-input, zero solar and 207 W home",()=>{
  const {Card}=setup();
  const states={...demo,"sensor.grid":214,"sensor.pv":0,"sensor.home":207,"sensor.batt":207,"sensor.soc":69};
  const conf={...base,entities:{...base.entities,grid:{entity:"sensor.grid"}}};
  const html=render(Card,conf,states);
  assert.match(html,/NETIMPORT/);
  assert.match(html,/>Reserve<\/text>/);
  assert.doesNotMatch(html,/Backupreserve/);
  assert.match(render(Card,{...base,language:"en"},demo),/>Backup reserve<\/text>/);
  assert.match(html,/data-label="grid-value"[^>]*>214 /);
  assert.match(html,/data-flow="grid"[^>]+d="M76.3 181H406.7"/);
  assert.match(html,/data-flow="home"[^>]+d="M406.7 222H265A5 5 0 0 0 260 227V279.4"/);
  assert.doesNotMatch(html,/data-flow="solar"/);
  // Respect an explicitly configured export-positive sensor.
  conf.entities.grid.invert_state_values=false;
  assert.match(render(Card,conf,{...states,"sensor.grid":-214}),/NETIMPORT/);
  assert.match(render(Card,conf,states),/NETEKSPORT/);
  assert.match(render(Card,conf,states),/data-flow="grid"[^>]+d="M406.7 181H76.3"/);
  const idle=render(Card,conf,{...states,"sensor.grid":0});
  assert.doesNotMatch(idle,/data-flow="grid"/);
  assert.doesNotMatch(idle,/NETIMPORT|NETEKSPORT/);
});

test("independent typography and device size settings are bounded and localized",()=>{
  const {Card,Editor}=setup();
  let html=render(Card,{...base,text_scale:120,icon_scale:75},demo);
  assert.match(html,/--ep-text-scale:1.2"/);
  assert.match(html,/data-icon="battery"[^>]+scale\(0.79\)/);
  assert.match(html,/data-icon="house"[^>]+scale\(0.83\)/);
  assert.match(html,/data-flow="grid"[^>]+d="M69.92 181H418.66"/);
  html=render(Card,{...base,text_scale:200,icon_scale:1},demo);
  assert.match(html,/--ep-text-scale:1.25"/);
  assert.match(html,/data-icon="battery"[^>]+scale\(0.79\)/);
  html=render(Card,{...base,text_scale:"invalid",icon_scale:"invalid"},demo);
  assert.match(html,/--ep-text-scale:1"/);
  assert.match(html,/data-icon="battery"[^>]+scale\(1.05\)/);
  const editor=new Editor();editor.scope="all";editor.panel="sizes";
  editor.setConfig({...base,language:"da",text_scale:110,icon_scale:90});
  assert.match(editor.shadowRoot.innerHTML,/Tekststørrelse/);
  assert.match(editor.shadowRoot.innerHTML,/Ikonstørrelse/);
  assert.match(editor.shadowRoot.innerHTML,/data-input="text_scale" type="number" min="75" max="125" step="5" value="110"/);
  editor.setConfig({...base,language:"en"});
  assert.match(editor.shadowRoot.innerHTML,/Text size/);
  assert.match(editor.shadowRoot.innerHTML,/Icon size/);
});

test("house is lowered and timer boxes have a clear output-label gap",()=>{
  const {Card}=setup();
  const html=render(Card,{...base,language:"en"},demo);
  assert.match(html,/data-icon="house" transform="translate\(260 308\)/);
  assert.match(html,/data-label="home-value" x="260" y="373"/);
  assert.match(html,/data-label="home-label" x="260" y="396"/);
  assert.match(html,/data-timer="charge" transform="translate\(66 354\)/);
  assert.match(html,/data-timer="discharge" transform="translate\(350 354\)/);
});

test("configured sensors have accessible click targets, missing sensors do not",()=>{
  const {Card}=setup();
  const html=render(Card,{...base,statistics:{solar_today:"sensor.solar1"}},demo);
  for(const [key,entity] of [["solar","sensor.pv"],["grid","sensor.grid"],["battery_soc","sensor.soc"],["output","sensor.batt"],["home","sensor.home"],["price","sensor.price"],["grid_status","sensor.status"],["solar_today","sensor.solar1"]]){
    assert.ok(html.includes('data-sensor="'+key+'" data-entity="'+entity+'" role="button" tabindex="0"'));
  }
  assert.doesNotMatch(html,/data-sensor="charge_time"|data-sensor="grid_today"/);
  const fallback=render(Card,base,{...demo,"sensor.batt":"unavailable"});
  assert.match(fallback,/data-sensor="output" data-entity="sensor.home"/);
});

test("All tracks stay visible while only active flows animate on live updates", () => {
  const {Card} = setup();
  const card = new Card();
  card.setConfig(base);
  for (const [value, count] of [[6,3],[5,0],[4.9,0],[0,0],[-5,0],[-6,1],["unknown",0],[8,3],["unavailable",0]]) {
    card.hass = {states:Object.fromEntries(["sensor.pv","sensor.grid","sensor.home"].map(id => [id,{state:String(value)}]))};
    const html = card.shadowRoot.innerHTML;
    assert.equal((html.match(/class="flow-track"/g) || []).length, 3);
    assert.equal((html.match(/data-flow="/g) || []).length, count);
    if (value === -6) assert.match(html,/data-flow="grid"/);
  }
});

test("3D artwork and animated paths are opt-in and independent",()=>{
  const {Card}=setup();
  assert.equal(render(Card,base,demo),render(Card,{...base,theme:"dark"},demo));
  assert.doesNotMatch(render(Card,base,demo),/class="ep-effect"|data:image\/webp/);
  const effects=["Laser","LED-strip","Neonrør","Kometer","Datapakker","Plasma","Togskinner","Morse","Lyskæde","Fotonstråler"];
  for (const effect of effects) {
    const config={...base,appearance:{effect}};
    const html=render(Card,config,demo);
    assert.equal((html.match(/class="ep-effect"/g)||[]).length,3,effect);
    assert.match(html,/animation:travel/);
    const idle=render(Card,config,{"sensor.pv":"unknown","sensor.grid":-5,"sensor.home":0});
    assert.doesNotMatch(idle,/data-flow=/);
    assert.equal((idle.match(/class="flow-track"/g)||[]).length,3);
  }
  const styles={gridPower:{track_color:"#123456",dash_color:"#abcdef",effect:"Laser"}};
  const exportFlow=render(Card,{...base,styles},{...demo,"sensor.grid":-214});
  assert.match(exportFlow,/stroke="#123456"/);
  assert.match(exportFlow,/M406.7 181H76.3[^>]+stroke="#abcdef"/);
  assert.doesNotMatch(render(Card,{...base,styles:{gridPower:{effect:"invalid",dash_color:"bad-colour"}}},demo),/bad-colour|class="ep-effect"/);
});

test("House and solar use identical quarter turns for tracks and all animated layers",()=>{
  const {Card}=setup();
  for(const effect of ["classic","Laser","LED-strip","Neonrør","Kometer","Datapakker","Plasma","Togskinner","Morse","Lyskæde","Fotonstråler"]){
    const html=render(Card,{...base,appearance:{effect}},demo);
    for(const [id,d] of [["house","M406.7 222H265A5 5 0 0 0 260 227V279.4"],["solar","M260 123V129A5 5 0 0 0 265 134H450A5 5 0 0 1 455 139V153.75"]]){
      const group=html.split('<g data-line="'+id+'">')[1].split('</g>')[0];
      const paths=[...group.matchAll(/ d="([^"]+)"/g)];
      assert.ok(paths.length>=2,effect);
      for(const path of paths) assert.equal(path[1],d,effect);
    }
  }
});

test("Path radius is independent of panel corners, clamped and safe at maximum battery size",()=>{
  const {Card}=setup();
  for(const [input,r] of [[-1,0],[0,0],[3,3],[9,9],[99,9],["invalid",5]]){
    const html=render(Card,{...base,icon_scale:125,appearance:{radius:32,flow_radius:input,effect:"Kometer"}},demo);
    for(const id of ["solar","house"]){
      const group=html.split('<g data-line="'+id+'">')[1].split('</g>')[0];
      const paths=[...group.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]);
      assert.ok(paths.length>1 && paths.every(d=>d===paths[0]));
      const d=paths[0];
      if(!r) assert.equal(d,id==="solar"?"M260 123V134H455V142.05":"M394.74 222H260V272.12");
      else {
        assert.equal(d.split("A"+r+" "+r+" ").length-1,id==="solar"?2:1);
        if(id==="solar"){
          const [start,end]=[...d.matchAll(/V([0-9.]+)/g)].map(m=>Number(m[1]));
          assert.ok(start>123 && end>start+2*r);
        }
      }
    }
  }
});

test("lightweight patterns follow the existing power threshold and per-line colour",()=>{
  const {Card}=setup();
  for(const effect of ["Nordlys","Ravglas","Iskrystal","Signal","Silkebånd","Perler","Kredsløb","Ekko","Lysbro","Stjernestøv"]){
    const config={...base,styles:{gridPower:{effect,dash_color:"#abcdef"}}};
    const html=render(Card,config,demo);
    assert.ok(html.includes('data-kind="'+effect+'" data-ink="#abcdef"'));
    assert.equal((html.match(/<canvas /g)||[]).length,1);
    assert.doesNotMatch(render(Card,config,{...demo,"sensor.grid":5}),/<canvas /);
  }
});

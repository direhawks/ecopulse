/* EcoPulse: standalone Home Assistant energy-flow card.
 * Copyright (c) 2026 EcoPulse contributors. MIT license.
 */
(() => {
  "use strict";

  const TRANSLATIONS = {
    da: {
      solar: "Solceller", grid: "Elnet", netImport: "NETIMPORT", netExport: "NETEKSPORT",
      home: "HUSFORBRUG", output: "ECOFLOW OUTPUT", price: "AKTUEL ELPRIS",
      gridOk: "NET OK", gridOffline: "NET AFBRUDT", unavailable: "Ikke tilgængelig",
      chargeSpeed: "Ladehastighed", reserve: "Reserve", temperature: "Temperatur",
      chargeTime: "OPLADNING", dischargeTime: "AFLADNING", charge: "Opladning",
      discharge: "Afladning", solarProduction: "SOLPRODUKTION", gridConsumption: "FORBRUG FRA ELNET",
      today: "I dag", last30: "Seneste 30 dage", batteryLevel: "Batteriniveau",
      lang: "Sprog", width: "Kortets bredde (px)", widthMode: "Bredde", autoWidth: "Automatisk (kolonnebredde)", manualWidth: "Manuel (px)", invertGrid: "Vend elnettets fortegn", height: "Kortets højde (px)", textScale: "Tekststørrelse (%)", iconScale: "Ikonstørrelse (%)",
      settings: "EcoPulse-indstillinger", powerEntities: "Effektsensorer",
      accessorySensors: "Supplerende sensorer", energyStats: "Energistatistik (kWh)",
      panelSettings: "Visning", gridPower: "Elnettets effekt", solarPower: "Solcelleeffekt",
      batteryOutput: "EcoFlow-effekt", housePower: "Husforbrug",
      priceSensor: "Elpris", gridStatus: "Netstatus", chargeRate: "Ladehastighed",
      backupReserve: "Reserve", cellTemp: "Batteritemperatur",
      chargeTimer: "Opladningstid", dischargeTimer: "Afladningstid",
      solarToday: "Solproduktion i dag", solar30: "Solproduktion, 30 dage",
      gridToday: "Netforbrug i dag", grid30: "Netforbrug, 30 dage",
      showLogo: "Vis EcoFlow-logo", showFlows: "Animér energiflow",
      theme: "Farvetema", themeDark: "Mørkt", themeLight: "Lyst",
      note: "Bredden kan følge kolonnen eller angives i pixel. Højden angives i pixel. Ikke-valgte energisensorer skjules.",
      statusUnknown: "NETSTATUS UKENDT"
    },
    en: {
      solar: "Solar", grid: "Grid", netImport: "GRID IMPORT", netExport: "GRID EXPORT",
      home: "HOME CONSUMPTION", output: "ECOFLOW OUTPUT", price: "ELECTRICITY PRICE",
      gridOk: "GRID OK", gridOffline: "GRID OFFLINE", unavailable: "Unavailable",
      chargeSpeed: "Charging speed", reserve: "Backup reserve", temperature: "Temperature",
      chargeTime: "CHARGING", dischargeTime: "DISCHARGING", charge: "Charging",
      discharge: "Discharging", solarProduction: "SOLAR PRODUCTION", gridConsumption: "GRID CONSUMPTION",
      today: "Today", last30: "Last 30 days", batteryLevel: "Battery level",
      lang: "Language", width: "Card width (px)", widthMode: "Width", autoWidth: "Automatic (column width)", manualWidth: "Manual (px)", invertGrid: "Invert grid sensor sign", height: "Card height (px)", textScale: "Text size (%)", iconScale: "Icon size (%)",
      settings: "EcoPulse settings", powerEntities: "Power sensors",
      accessorySensors: "Additional sensors", energyStats: "Energy statistics (kWh)",
      panelSettings: "Appearance", gridPower: "Grid power", solarPower: "Solar power",
      batteryOutput: "EcoFlow power", housePower: "Home consumption",
      priceSensor: "Electricity price", gridStatus: "Grid status", chargeRate: "Charging speed",
      backupReserve: "Backup reserve", cellTemp: "Battery temperature",
      chargeTimer: "Time to charge", dischargeTimer: "Time to discharge",
      solarToday: "Solar production today", solar30: "Solar production, 30 days",
      gridToday: "Grid consumption today", grid30: "Grid consumption, 30 days",
      showLogo: "Show EcoFlow logo", showFlows: "Animate energy flow",
      theme: "Color theme", themeDark: "Dark", themeLight: "Light",
      note: "Width can follow the dashboard column or be set in pixels. Height is set in pixels. Unconfigured energy sensors are hidden.",
      statusUnknown: "GRID STATUS UNKNOWN"
    }
  };

  const FIELDS = [
    ["entities.pv.entity", "solarPower", "power"],
    ["entities.grid.entity", "gridPower", "power"],
    ["entities.battery.0.entity", "batteryOutput", "power"],
    ["entities.home.entity", "housePower", "power"],
    ["sensors.battery_soc", "batteryLevel", "extra"],
    ["sensors.price", "priceSensor", "extra"],
    ["sensors.grid_status", "gridStatus", "extra"],
    ["sensors.charging_speed", "chargeRate", "extra"],
    ["sensors.backup_reserve", "backupReserve", "extra"],
    ["sensors.cell_temperature", "cellTemp", "extra"],
    ["sensors.charge_time", "chargeTimer", "extra"],
    ["sensors.discharge_time", "dischargeTimer", "extra"],
    ["statistics.solar_today", "solarToday", "stats"],
    ["statistics.solar_30d", "solar30", "stats"],
    ["statistics.grid_today", "gridToday", "stats"],
    ["statistics.grid_30d", "grid30", "stats"]
  ];

  const escapeHtml = (v) => String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");

  // Use native Home Assistant actions, with no external requests or service calls.
  const sensorAttrs = (key, entity, label) => typeof entity === "string" && entity.trim()
    ? ' data-sensor="' + escapeHtml(key) + '" data-entity="' + escapeHtml(entity) + '" role="button" tabindex="0" aria-label="' + escapeHtml(label) + '"'
    : "";
  const sensorHit = (key, entity, label, x, y, width, height) => {
    const attrs = sensorAttrs(key, entity, label);
    return attrs ? '<rect class="sensor-hit" x="' + x + '" y="' + y + '" width="' + width + '" height="' + height + '" rx="6"' + attrs + '/>' : "";
  };

  const getPath = (object, path) => path.split(".").reduce((o, key) => o?.[key], object);
  const putPath = (obj, path, value) => {
    const parts = path.split(".");
    let node = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i], nextIsIndex = /^\d+$/.test(parts[i + 1]);
      if (node[part] == null) node[part] = nextIsIndex ? [] : {};
      node = node[part];
    }
    node[parts[parts.length - 1]] = value;
  };
  const cleanNumber = (value) => {
    if (value === null || value === undefined || value === "" || value === "unknown" || value === "unavailable") return null;
    const n = Number(String(value).replace(",", "."));
    return Number.isFinite(n) ? n : null;
  };
  const actualState = (hass, entity) => entity && hass?.states?.[entity]?.state !== undefined
    ? hass.states[entity].state : null;
  const numberOf = (hass, entity) => cleanNumber(actualState(hass, entity));
  const languageOf = (c) => c?.language === "en" ? "en" : "da";
  const nf = (n, lang, decimals = 0) => n === null
    ? "–" : new Intl.NumberFormat(lang === "da" ? "da-DK" : "en-GB", {maximumFractionDigits: decimals, minimumFractionDigits: decimals}).format(n);
  const powerText = (n, lang) => n === null ? "–" : nf(Math.abs(n), lang, Math.abs(n) < 10 && n !== 0 ? 1 : 0);
  const energyText = (n, lang) => nf(n, lang, 2);
  const stringValue = (hass, id, fallback = "–") => {
    const state = actualState(hass, id);
    return state === null || state === "unknown" || state === "unavailable" || state === "" ? fallback : String(state);
  };

  // Map legacy YAML labels onto explicit EcoPulse sensor fields for easy migration.
  // Identify optional sensors by their configured MDI icons, not entity IDs.
  const legacySensor = (c, category) => {
    const gridLabels = c?.entities?.grid?.labels || [];
    const batteryLabels = c?.entities?.battery_labels || c?.battery_labels || [];
    const devices = c?.entities?.devices || c?.devices || [];
    const groups = {
      price: [gridLabels, /cash|currency|money/i],
      grid_status: [gridLabels, /lightning|transmission|grid/i],
      charging_speed: [batteryLabels, /speedometer/i],
      backup_reserve: [batteryLabels, /brake-alert|shield/i],
      cell_temperature: [batteryLabels, /heat-wave|thermometer/i],
      charge_time: [devices, /battery-positive/i],
      discharge_time: [devices, /battery-negative/i]
    };
    const [items, pattern] = groups[category] || [[], /a^/];
    return Array.isArray(items) ? items.find(item => pattern.test(item?.icon || ""))?.entity : undefined;
  };
  const sensorId = (c, key) => c?.sensors?.[key] ?? legacySensor(c, key);

  // Independent percentage controls. Bound the range to keep the visual
  // anchors and adjacent labels within the fixed SVG coordinate system.
  const scalePercent = (value) => {
    const n = cleanNumber(value);
    return n === null ? 100 : Math.min(125, Math.max(75, n));
  };
  const decimal = (n) => Number(n.toFixed(2));

  const CARD_CSS = [
    ":host{display:block;box-sizing:border-box;min-width:0;}",
    "ha-card{box-sizing:border-box;display:flex;flex-direction:column;gap:10px;position:relative;container-type:inline-size;container-name:ecopulse;",
    "width:var(--ep-width);height:var(--ep-height);padding:10px 9px;overflow:auto;",
    "border-radius:18px;border:1px solid var(--ep-border);color:var(--ep-fg);",
    "background:linear-gradient(145deg,var(--ep-top),var(--ep-bottom));box-shadow:0 12px 30px #00000023;}",
    "ha-card.dark{--ep-top:#2c3037;--ep-bottom:#13171c;--ep-fg:#e9eef4;--ep-muted:#9ca6b2;--ep-border:#414a53;",
    "--ep-panel:#11161b;--ep-panel-border:#414a53;--ep-grid:#79c7ff;--ep-battery:#9fe8b7;}",
    "ha-card.light{--ep-top:#f4f6f8;--ep-bottom:#e2e8ee;--ep-fg:#202e3a;--ep-muted:#586978;--ep-border:#b4c1ce;",
    "--ep-panel:#ffffff;--ep-panel-border:#c3ced8;--ep-grid:#157ab8;--ep-battery:#14895a;}",
    "ha-card:has(.scaled-body){max-width:100%;margin-inline:auto;}",
    ".scaled-body{display:flex;flex-direction:column;flex:1 1 0;min-height:0;gap:inherit;container:ecopulse / inline-size}",
    ".scaled-body .stage-wrap{min-height:0}",
    ".stage-wrap{flex:1 1 0;min-height:min(200px,42cqw);min-width:0;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;overflow:hidden;}",
    ".stage{font-family:system-ui,sans-serif;width:100%;height:100%;min-height:0;max-height:100%;display:block;overflow:hidden;}",
    ".muted{fill:var(--ep-muted);font-family:system-ui,sans-serif;font-size:calc(12px * var(--ep-text-scale));letter-spacing:.15px;}",
    ".value{fill:var(--ep-fg);font-family:system-ui,sans-serif;font-weight:650;font-size:calc(20px * var(--ep-text-scale));}.home-value{font-size:calc(24px * var(--ep-text-scale));}.detail-value{fill:var(--ep-fg);font-family:system-ui,sans-serif;font-weight:650;font-size:calc(17px * var(--ep-text-scale));}",
    ".stat-row{display:flex;gap:6px;flex:0 0 auto;min-height:0;min-width:0;}",
    "@container ecopulse (max-width:365px){.stat-row{flex-direction:column}.stat-group{width:100%;flex:auto}}",
    "@container ecopulse (max-width:260px){.stat-cells{flex-wrap:wrap;gap:4px}.stat-cell{flex:1 1 80px}.stat-value{font-size:calc(15px * var(--ep-text-scale))}}",
    ".stat-group{box-sizing:border-box;flex:1 1 0;min-width:0;background:#ffffff07;border:1px solid var(--ep-panel-border);",
    "padding:6px 7px;border-radius:10px;}",
    ".light .stat-group{background:#ffffffa8;}",
    ".stat-head{font-size:calc(10px * var(--ep-text-scale));font-weight:650;letter-spacing:.55px;margin-bottom:4px;}",
    ".stat-head.solar{color:#d8b06d}.stat-head.grid{color:var(--ep-grid)}",
    ".stat-cells{display:flex;gap:6px;}",
    ".stat-cell{min-width:0;flex:1 1 0;}",
    ".stat-label{color:var(--ep-muted);font-size:calc(10px * var(--ep-text-scale));line-height:1.2;}",
    ".stat-value{font-size:calc(clamp(14px,3.8cqw,20px) * var(--ep-text-scale));font-weight:650;line-height:1.25;letter-spacing:-.3px;overflow-wrap:anywhere;}",
    ".stat-value small{font-size:calc(10px * var(--ep-text-scale));font-weight:400}.stat-value.solar{color:#dfb974}.stat-value.grid{color:var(--ep-grid)}",
    ".flow-track{fill:none;stroke-width:6;stroke-linecap:round;opacity:.22}",
    ".flow-active{fill:none;stroke-width:3;stroke-linecap:round;stroke-dasharray:6 21;animation:ep-flow 1.65s linear infinite;}",
    ".no-motion .flow-active{animation:none;stroke-dasharray:none}",
    "@media(prefers-reduced-motion:reduce){.flow-active{animation:none;stroke-dasharray:none}}",
    "@keyframes ep-flow{to{stroke-dashoffset:-54}}",
    ".screen-text{font:650 13px system-ui,sans-serif;}",
    ".status{font:650 11px system-ui,sans-serif;font-size:calc(11px * var(--ep-text-scale));}",
    // Scale all explicit SVG text sizes, including W/percent units. The
    // integrated EcoFlow screen and brand lettering stay inside their icon.
    ...[9,10,11,12,13,15,17,21,23,25].map(n => '.stage [font-size="' + n + '"]{font-size:calc(' + n + 'px * var(--ep-text-scale));}'),
    ".device-art{--ep-text-scale:1;}",
    ".panel-bg{fill:var(--ep-panel);stroke:var(--ep-panel-border);stroke-width:1.5}",
    ".value-accent{fill:var(--ep-grid)}.battery-accent{fill:var(--ep-battery)}",
    ".stage .padded{paint-order:stroke;stroke-width:.4}",
    ".sensor-hit{fill:transparent;stroke:transparent;stroke-width:1.5;pointer-events:all;}",
    "[data-entity]{cursor:pointer;touch-action:manipulation;}",
    ".sensor-hit:hover,.sensor-hit:focus-visible{fill:#ffffff09;stroke:var(--ep-muted);outline:none;}",
    ".stat-cell[data-entity]:focus-visible{outline:2px solid var(--ep-muted);outline-offset:2px;border-radius:4px;}",
    ".stat-cell[data-entity]:hover .stat-value{text-decoration:underline;text-underline-offset:2px;}",
    ".empty-data{color:var(--ep-muted)}"
  ].join("");


  const bounded = (n, fallback, min=0, max=100) =>
    cleanNumber(n) === null ? fallback : Math.min(max, Math.max(min, cleanNumber(n)));
  const hex = s => typeof s === "string" && /^#[\da-f]{6}$/i.test(s) ? s : "";
  const paint = (color, opacity) => `color-mix(in srgb, ${color} ${bounded(opacity,100)}%, transparent)`;
  const device = {solarPower:"solar",gridPower:"grid",batteryOutput:"battery",housePower:"house"};
  const groups = {power:"powerEntities",extra:"accessorySensors",stats:"energyStats"};
  const styleOf = (c,group,key) => ({...c.styles?.all,...c.styles?.[group],...c.styles?.[key]});
  const entityFor = (c,path) => path.startsWith("sensors.") ? sensorId(c,path.slice(8)) :
    path==="entities.battery.0.entity" && !Array.isArray(c.entities?.battery) ?
      c.entities?.battery?.entity : getPath(c,path);
  const embeddedIcon = src => typeof src==="string" && src.length<5600000 && /^data:image\/(?:png|jpeg|gif|svg\+xml|webp);base64,[A-Za-z0-9+/]+=*$/.test(src);
  const epIconFormats = {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',webp:'image/webp'};
  const epIconAccept = [...new Set(Object.values(epIconFormats))].join(',');
  const epIconHelp = t=>t('PNG, JPG, GIF, SVG eller WebP · maks. 4 MB','PNG, JPG, GIF, SVG or WebP · max. 4 MB');

  async function readIcon(file,t) {
    const extension = file.name.split('.').pop().toLowerCase();
    const type = !file.type || file.type==='application/octet-stream' || file.type==='image/jpg'
      ? epIconFormats[extension] : file.type;
    if (file.size > 4 * 1024 * 1024 || !Object.values(epIconFormats).includes(type)) {
      throw Error(epIconHelp(t));
    }
    const blob = file.type===type ? file : file.slice(0,file.size,type);
    let url;
    try {
      const image = new Image();
      // Canvas freezes animation at one frame. Preserve GIF frames and SVG vectors.
      if (type==='image/gif' || type==='image/svg+xml') {
        const source = await new Promise((resolve,reject)=>{
          const reader = new FileReader();
          reader.onload = ()=>resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        if (epIconType(source)!=='image') throw Error();
        image.src = source;
        await image.decode();
        return source;
      }
      url = URL.createObjectURL(blob);
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      const side = units(iconSize,96,96,epIconRange[1]);
      const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/png');
    } catch {
      throw Error(t('Billedet kunne ikke læses.', 'Unable to read this image.'));
    } finally { if (url) URL.revokeObjectURL(url); }
  }
  const localIcon = src => typeof src==="string" && /^\/local\/(?!.*\.\.)[\w./ -]+\.(png|jpe?g|gif|svg|webp)$/i.test(src);
  const mdiIcon = src => typeof src==="string" && /^mdi:[a-z0-9-]+$/.test(src);

  // The card, panel fills and their contents have independent alpha channels.
  function appearance(c) {
    const s=c.appearance || {}, rules=[];
    const css=(selector,body)=>rules.push(selector+"{"+body+"}");
    if (hex(s.background) || s.opacity != null) {
      const stop = name => paint(hex(s.background) || "var(--ep-"+name+")",s.opacity);
      css("ha-card","background:linear-gradient(145deg,"+stop("top")+","+stop("bottom")+")");
    }
    const px=k=>bounded(s[k],0,0,64)+"px";
    const sides=["top","right","bottom","left"];
    if (sides.some(k=>s["margin_"+k]!=null))
      css(":host","padding:"+sides.map(k=>px("margin_"+k)).join(" "));
    for(const [key,property] of Object.entries({radius:"border-radius",gap:"gap",padding_x:"padding-inline",padding_y:"padding-block",border_width:"border-width"}))
      if(s[key]!=null) css("ha-card",property+":"+px(key));
    if(hex(s.border)) css("ha-card","border-color:"+s.border);
    for(const [id,selector] of Object.entries({price:".panel-bg:first-of-type",details:".panel-bg:nth-of-type(2)",charge:"[data-timer=charge] rect",discharge:"[data-timer=discharge] rect"})){
      const custom=hex(s[id+"_color"]),alpha=s[id+"_opacity"];
      if(custom) css(".stage "+selector,"fill:"+custom);
      if(alpha!=null) css(".stage "+selector,"fill-opacity:"+bounded(alpha,100)/100);
    }
    const stats=c.styles?.stats || {};
    if(hex(stats.solar_heading)) css(".stat-head.solar","color:"+stats.solar_heading);
    if(hex(stats.grid_heading)) css(".stat-head.grid","color:"+stats.grid_heading);
    if(stats.heading_size!=null) css(".stat-head","font-size:"+bounded(stats.heading_size,10,6,36)+"px");
    if(s.shadow===false) css("ha-card","box-shadow:none");
    if(s.min_height!=null) css("ha-card","min-height:"+bounded(s.min_height,0,0,1200)+"px");
    if(s.panel_radius!=null) {
      css(".stat-group","border-radius:"+px("panel_radius"));
      css(".panel-bg,[data-timer] rect","rx:"+px("panel_radius"));
    }
    if(s.stat_gap!=null) css(".stat-row,.stat-cells","gap:"+px("stat_gap"));
    if(s.panel_padding!=null) css(".stat-group","padding:"+px("panel_padding"));
    if(hex(s.panel_border)) {
      css(".panel-bg,[data-timer] rect","stroke:"+s.panel_border);
      css(".stat-group","border-color:"+s.panel_border);
    }
    if(hex(s.panel_color)) css(".panel-bg,[data-timer] rect","fill:"+s.panel_color);
    if(s.panel_opacity!=null) css(".panel-bg,[data-timer] rect","fill-opacity:"+bounded(s.panel_opacity,100)/100);
    if(hex(s.panel_color)||s.panel_opacity!=null)
      css("ha-card .stat-group","background:"+paint(hex(s.panel_color)||"var(--ep-panel)",s.panel_opacity));
    if(s.track_opacity!=null) css(".flow-track","opacity:"+bounded(s.track_opacity,22)/100);
    if(s.flow_opacity!=null) css(".flow-active","opacity:"+bounded(s.flow_opacity,100)/100);
    if(s.flow_width!=null) css(".flow-active","stroke-width:"+bounded(s.flow_width,3,1,8));
    if(s.track_width!=null) css(".flow-track","stroke-width:"+bounded(s.track_width,6,1,12));
    if(s.speed!=null) css(".flow-active","animation-duration:"+bounded(s.speed,1650,300,6000)+"ms");
    return rules.join("");
  }

  // Apply sensor overrides before comparing SVG slots, keeping live paths mounted.
  function decorate(root,c,hass) {
    if(!c.styles || !root.querySelector) return;
    for(const [path,key,group] of FIELDS) {
      const s=styleOf(c,group,key);
      const value=root.querySelector('[data-reading="'+key+'"]');
      const label=root.querySelector('[data-caption="'+key+'"]');
      const raw=numberOf(hass,entityFor(c,path));
      const rule=Array.isArray(s.rules) && s.rules.find(r=>r && hex(r.color) && raw!==null &&
        (r.min==null || raw>=r.min) && (r.max==null || raw<=r.max));
      for(const [node,kind] of [[value,"value"],[label,"label"]]) {
        if(!node) continue;
        const color=hex(kind==="value" && rule?.color)||hex(s[kind+"_color"]);
        if(color) node.style[group==="stats"?"color":"fill"]=color;
        if(s[kind+"_size"]!=null) {
          node.style.fontSize=bounded(s[kind+"_size"],14,6,36)+"px";
          if(key==="batteryLevel") node.setAttribute("data-fit-width","58");
          if(group==="power") node.setAttribute("data-fit-width",key==="solarPower"?"124":"156");
        }
        if(s.text_opacity!=null) node.style.opacity=bounded(s.text_opacity,100)/100;
        if(kind==="label" && typeof s.name==="string" && s.name.trim()) {
          node.textContent=s.name;
          if(group==="power" && !node.hasAttribute("data-fit-width"))
            node.setAttribute("data-fit-width",key==="solarPower"?"124":"156");
        }
        if(group!=="stats" && (s.offset_x || s.offset_y))
          node.style.transform=`translate(${bounded(s.offset_x,0,-40,40)}px,${bounded(s.offset_y,0,-40,40)}px)`;
      }
      if(group==="stats" && value) {
        const cell=value.parentElement;
        for(const side of ["top","right","bottom","left"])
          if(s["margin_"+side]!=null) cell.style.setProperty("margin-"+side,bounded(s["margin_"+side],0,0,64)+"px");
      }
      const id=device[key];
      if(!id) continue;
      const icon=root.querySelector('[data-icon="'+id+'"]');
      if(!icon) continue;
      if(s.icon_opacity!=null) icon.style.opacity=bounded(s.icon_opacity,100)/100;
      const tint=hex(s.icon_color);
      const src=s.icon;
      if(localIcon(src)||embeddedIcon(src)||mdiIcon(src)) {
        const [x,y,w,h]={solar:[0,-13,74,48],grid:[-7,0,44,52],battery:[0,0,92,90],house:[-25,-23,50,52]}[id];
        const box=`x="${x}" y="${y}" width="${w}" height="${h}"`;
        icon.innerHTML=!mdiIcon(src)?`<image ${box} href="${escapeHtml(src)}"/>`:
          `<foreignObject ${box}><div style="display:grid;place-items:center;height:100%;color:${tint||"var(--ep-fg)"};--mdc-icon-size:${Math.min(w,h)}px"><ha-icon icon="${src}"></ha-icon></div></foreignObject>`;
      } else if(tint) {
        const part=icon.querySelector(id==="battery"?"rect": "path");
        part.style[id==="grid"?"stroke":"fill"]=tint;
      }
      if(hex(s.line_color)) root.querySelectorAll('[data-line="'+id+'"] path').forEach(p=>p.style.stroke=s.line_color);
    }
  }


  function flowPath(id, path, watts, color, animatedPath = path) {
    const track = '<path class="flow-track" stroke="' + color + '" d="' + path + '"/>';
    if (!Number.isFinite(watts) || watts <= 5) return track;
    return track +
      '<path data-flow="' + id + '" class="flow-active" stroke="' + color +
      '" d="' + animatedPath + '"/>';
  }

  function svgView(c, hass, lang) {
    const t = TRANSLATIONS[lang];
    const rawSolar = numberOf(hass, c?.entities?.pv?.entity);
    const solar = rawSolar === null ? null : Math.max(0, rawSolar * (c?.entities?.pv?.invert_state_values ? -1 : 1));
    const rawGrid = numberOf(hass, c?.entities?.grid?.entity);
    // EcoFlow AC-input readings are positive on import. Match EcoCard's
    // normalized sign: negative = import, positive = export.
    // Explicit false still supports sensors that already report negative imports.
    const grid = rawGrid === null ? null : rawGrid * (c?.entities?.grid?.invert_state_values !== false ? -1 : 1);
    const house = numberOf(hass, c?.entities?.home?.entity);
    const batteryEntry = Array.isArray(c?.entities?.battery) ? c.entities.battery[0] : c?.entities?.battery;
    const batteryOutput = numberOf(hass, batteryEntry?.entity);
    const output = batteryOutput ?? house;
    const outputEntity = batteryOutput !== null ? batteryEntry?.entity :
      house !== null ? c?.entities?.home?.entity : batteryEntry?.entity || c?.entities?.home?.entity;
    const percentage = numberOf(hass, sensorId(c, "battery_soc"));
    const validSoc = percentage === null ? null : Math.max(0, Math.min(100, percentage));
    const pctColor = validSoc === null ? "#8ba6a2" : validSoc <= 20 ? "#ef8884" : validSoc <= 40 ? "#efd083" : "#98ecc0";
    const price = numberOf(hass, sensorId(c, "price"));
    const reserve = numberOf(hass, sensorId(c, "backup_reserve"));
    const rate = numberOf(hass, sensorId(c, "charging_speed"));
    const temperature = numberOf(hass, sensorId(c, "cell_temperature"));
    const chargeTime = stringValue(hass, sensorId(c, "charge_time"));
    const dischargeTime = stringValue(hass, sensorId(c, "discharge_time"));
    const statusState = stringValue(hass, sensorId(c, "grid_status"), "").toLowerCase();
    const statusOk = /^(grid ok|net ok|online|on|connected|true|ok)$/.test(statusState);
    const statusBad = /^(offline|off|disconnected|grid fail|net afbrudt|false)$/.test(statusState);
    const hasStatus = Boolean(sensorId(c, "grid_status"));
    const gridStatus = !hasStatus ? t.statusUnknown :
      statusOk ? t.gridOk : statusBad ? t.gridOffline : statusState ? stringValue(hass, sensorId(c, "grid_status")) : t.statusUnknown;
    // Keep icon centers fixed while rerouting each connection to its scaled
    // edge. SVG paths and icons therefore remain connected at every setting.
    const icons = key => scalePercent(styleOf(c,"power",key).icon_scale ?? c.icon_scale) / 100;
    const solarScale = decimal(1.05 * icons("solarPower"));
    const gridScale = decimal(1.15 * icons("gridPower"));
    const batteryScale = decimal(1.05 * icons("batteryOutput"));
    const houseScale = decimal(1.1 * icons("housePower"));
    const gridStart = decimal(45 + 22 * gridScale + 6);
    const batteryLeft = decimal(455 - 46 * batteryScale);
    const batteryTop = decimal(200 - 45 * batteryScale);
    const houseRoof = decimal(308 - 26 * houseScale);
    const lineSolar = "M260 123V130Q260 137 270 137H455V" + decimal(batteryTop + 1);
    const lineGrid = "M" + gridStart + " 181H" + batteryLeft;
    const reverseGrid = "M" + batteryLeft + " 181H" + gridStart;
    const lineHome = "M" + batteryLeft + " 222H280Q260 222 260 " + houseRoof;
    const batteryNum = validSoc !== null ? nf(validSoc, lang, validSoc % 1 ? 1 : 0) + "%" : "–";
    const logo = c.show_logo === false ? "" : '<text x="38" y="20" text-anchor="middle" fill="#e1e9ed" font-size="9" font-style="italic" font-weight="800" letter-spacing=".15">ECOFLOW</text>';
    const solarTxt = powerText(solar, lang);
    const houseTxt = powerText(house, lang);
    const outputTxt = powerText(output, lang);
    const gridTxt = (grid > 0 ? "← " : "") + powerText(grid, lang);
    const activeStatusColor = statusBad ? "#f49b96" : statusOk ? "#9fe2b3" : "#dfc38d";
    return [
      '<svg class="stage" viewBox="0 0 520 422" preserveAspectRatio="xMidYMid meet" role="group" aria-label="', escapeHtml(t.settings), '">',
      '<defs>',
      '<linearGradient id="epMetal" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#89939e"/><stop offset=".25" stop-color="#414b56"/><stop offset=".7" stop-color="#242b33"/><stop offset="1" stop-color="#5a6773"/></linearGradient>',
      '<linearGradient id="epPanel" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#536c82"/><stop offset="1" stop-color="#1b2b3b"/></linearGradient>',
      '<linearGradient id="epHouse" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#9bbba9"/><stop offset="1" stop-color="#4c7b65"/></linearGradient>',
      '<filter id="epShadow"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-opacity=".35"/></filter>',
      '</defs>',
      '<rect class="panel-bg" x="5" y="7" width="177" height="94" rx="11"/>',
      '<circle cx="18" cy="25" r="4" fill="', activeStatusColor, '"/>',
      '<text data-fit-width="143" data-label="status" x="29" y="30" class="status" fill="', activeStatusColor, '" data-reading="gridStatus">', escapeHtml(gridStatus), '</text>',
      '<text data-fit-width="158" x="15" y="56" class="muted" data-caption="priceSensor">', escapeHtml(t.price), '</text>',
      '<text data-fit-width="158" x="15" y="83" class="value" data-reading="priceSensor">', price === null ? "–" : nf(price, lang, 2), ' <tspan font-size="11" font-weight="400">DKK/kWh</tspan></text>',
      '<rect class="panel-bg" x="315" y="7" width="200" height="94" rx="11"/>',
      '<text data-detail-label="30" x="325" y="30" class="muted" data-caption="chargeRate">', escapeHtml(t.chargeSpeed), '</text>',
      '<text data-detail-label="57" x="325" y="57" class="muted" data-caption="backupReserve">', escapeHtml(t.reserve), '</text>',
      '<text data-detail-label="84" x="325" y="84" class="muted" data-caption="cellTemp">', escapeHtml(t.temperature), '</text>',
      '<g text-anchor="end" class="detail-value"><text data-detail-value="30" x="506" y="30" data-reading="chargeRate">', rate === null ? "–" : nf(rate, lang), ' <tspan font-size="10">W</tspan></text>',
      '<text data-detail-value="57" x="506" y="57" data-reading="backupReserve">', reserve === null ? "–" : nf(reserve, lang, 1), ' <tspan font-size="10">%</tspan></text>',
      '<text data-detail-value="84" x="506" y="84" data-reading="cellTemp">', temperature === null ? "–" : nf(temperature, lang, 1), ' <tspan font-size="10">°C</tspan></text></g>',
      '<text x="260" y="25" text-anchor="middle" font-size="21" font-weight="650" fill="#c6a86a" data-reading="solarPower">', solarTxt, ' <tspan font-size="12">W</tspan></text>',
      '<g data-icon="solar" transform="translate(260 71) scale(' + solarScale + ') translate(-37 -11)" filter="url(#epShadow)">',
      '<path d="M5 0 44-12 69 9 25 24Z" fill="url(#epPanel)" stroke="#8999a8"/>',
      '<path d="M19-4 44 18M31-8 57 13M13 8 57-5M21 18 65 5" stroke="#91a5b8" stroke-width=".8" fill="none"/>',
      '<path d="M25 24v11m27-19v11" stroke="#8c959f" stroke-width="3"/></g>',
      '<text x="260" y="117" text-anchor="middle" class="muted" data-caption="solarPower">', escapeHtml(t.solar.toUpperCase()), '</text>',
      '<g data-line="solar">', flowPath("solar", lineSolar, solar, "#dbb56a"), '</g>',
      '<g data-line="grid">', flowPath("grid", lineGrid, Math.abs(grid), "#69bfff", grid > 0 ? reverseGrid : lineGrid), '</g>',
      '<g data-line="house">', flowPath("home", lineHome, house, "#8ae6af"), '</g>',
      '<g data-icon="grid" transform="translate(45 181) scale(' + gridScale + ') translate(-15 -26)" filter="url(#epShadow)" stroke="#a2c2d7" stroke-width="2.7" fill="none" stroke-linejoin="round">',
      '<path d="M15 0 0 52M15 0l15 52M-3 15h36M-7 29h44M5 29l20 16M25 29 5 45M2 45h26"/></g>',
      '<text data-label="grid-value" x="8" y="253" font-size="25" fill="var(--ep-grid)" font-weight="650" data-reading="gridPower">', gridTxt,
      ' <tspan font-size="13">W</tspan></text>',
      '<text x="10" y="273" class="muted" data-caption="gridPower">', escapeHtml(grid === null || grid === 0 ? t.grid.toUpperCase() : grid < 0 ? t.netImport : t.netExport), '</text>',
      '<g data-icon="battery" class="device-art" transform="translate(455 200) scale(' + batteryScale + ') translate(-46 -45)" filter="url(#epShadow)">',
      '<path d="M0 10 16 0 92 0 76 10Z" fill="#89939d"/>',
      '<path d="M76 10 92 0V79L76 90Z" fill="#232d35"/>',
      '<rect y="10" width="76" height="80" rx="6" fill="url(#epMetal)" stroke="#68737d"/>',
      logo,
      '<rect x="7" y="23" width="62" height="38" rx="4" fill="#07181b" stroke="#6b857d"/>',
      '<text x="38" y="44" text-anchor="middle" font-size="17" font-weight="650" fill="', pctColor, '" data-reading="batteryLevel">', escapeHtml(batteryNum), '</text>',
      '<rect x="13" y="50" width="48" height="5" rx="2" fill="#30473f"/>',
      '<rect x="14" y="51" width="', validSoc === null ? 0 : (46 * validSoc / 100).toFixed(2), '" height="3" rx="1" fill="', pctColor, '"/>',
      '<path d="M12 67H64M12 72H64M12 77H64" stroke="#111a20" stroke-width="2"/>',
      '<circle cx="38" cy="83" r="2" fill="#a0e9b5"/></g>',
      '<text data-label="output-value" x="512" y="289" text-anchor="end" font-size="23" fill="var(--ep-battery)" font-weight="650" data-reading="batteryOutput">',
      outputTxt, ' <tspan font-size="12">W</tspan></text>',
      '<text data-label="output-label" x="512" y="310" text-anchor="end" class="muted" data-caption="batteryOutput">', escapeHtml(t.output), '</text>',
      '<g data-icon="house" transform="translate(260 308) scale(' + houseScale + ') translate(0 -3)" filter="url(#epShadow)">',
      '<path d="M-25 0 0-23 25 0H19V29H-19V0Z" fill="url(#epHouse)" stroke="#9abda7"/>',
      '<path d="M-5 12H5V29H-5Z" fill="#243930"/>',
      '<rect x="-15" y="5" width="7" height="8" rx="1" fill="#d0edc8"/><rect x="8" y="5" width="7" height="8" rx="1" fill="#d0edc8"/>',
      '</g>',
      '<text data-label="home-value" x="260" y="373" text-anchor="middle" class="value home-value" data-reading="housePower">', houseTxt,
      ' <tspan font-size="12">W</tspan></text>',
      '<text data-fit-width="168" data-label="home-label" x="260" y="396" text-anchor="middle" class="muted" data-caption="housePower">', escapeHtml(t.home), '</text>',
      '<g data-timer="charge" transform="translate(66 354)"><rect width="104" height="59" rx="9" fill="#13211d" stroke="#3b5f4b"/>',
      '<text data-fit-width="92" x="52" y="20" text-anchor="middle" font-size="11" fill="#91d3aa" data-caption="chargeTimer">', escapeHtml(t.chargeTime), '</text>',
      '<text data-fit-width="92" x="52" y="44" text-anchor="middle" font-size="15" font-weight="600" fill="#91d3aa" data-reading="chargeTimer">', escapeHtml(chargeTime), '</text></g>',
      '<g data-timer="discharge" transform="translate(350 354)"><rect width="104" height="59" rx="9" fill="#261b20" stroke="#6a424d"/>',
      '<text data-fit-width="92" x="52" y="20" text-anchor="middle" font-size="11" fill="#e7a4aa" data-caption="dischargeTimer">', escapeHtml(t.dischargeTime), '</text>',
      '<text data-fit-width="92" x="52" y="44" text-anchor="middle" font-size="15" font-weight="600" fill="#e7a4aa" data-reading="dischargeTimer">', escapeHtml(dischargeTime), '</text></g>',
      // Invisible hit areas cover each icon, its value and label or the whole
      // relevant row. Every configured entity has exactly one independent target.
      sensorHit("grid_status", sensorId(c, "grid_status"), t.gridStatus, 5, 7, 177, 36),
      sensorHit("price", sensorId(c, "price"), t.priceSensor, 5, 43, 177, 58),
      sensorHit("charging_speed", sensorId(c, "charging_speed"), t.chargeRate, 315, 7, 200, 36),
      sensorHit("backup_reserve", sensorId(c, "backup_reserve"), t.backupReserve, 315, 43, 200, 27),
      sensorHit("cell_temperature", sensorId(c, "cell_temperature"), t.cellTemp, 315, 70, 200, 31),
      sensorHit("solar", c?.entities?.pv?.entity, t.solarPower, 190, 0, 120, 124),
      sensorHit("grid", c?.entities?.grid?.entity, t.gridPower, 0, 140, 160, 143),
      sensorHit("battery_soc", sensorId(c, "battery_soc"), t.batteryLevel, 390, 137, 130, 125),
      sensorHit("output", outputEntity, t.batteryOutput, 350, 262, 170, 65),
      sensorHit("home", c?.entities?.home?.entity, t.housePower, 174, 267, 172, 147),
      sensorHit("charge_time", sensorId(c, "charge_time"), t.chargeTimer, 66, 354, 104, 59),
      sensorHit("discharge_time", sensorId(c, "discharge_time"), t.dischargeTimer, 350, 354, 104, 59),
      '</svg>'
    ].join("");
  }

  function statsPanel(c, hass, lang) {
    const t = TRANSLATIONS[lang];
    const all = [
      {id: "solar", label: t.solarProduction, cells: [["solar_today", t.today], ["solar_30d", t.last30]]},
      {id: "grid", label: t.gridConsumption, cells: [["grid_today", t.today], ["grid_30d", t.last30]]}
    ];
    const statKeys = Object.fromEntries(FIELDS.filter(f=>f[2]==="stats").map(([path,key])=>[path.slice(11),key]));
    const panels = all.map(group => {
      const cells = group.cells.filter(([key]) => Boolean(c.statistics?.[key]));
      if (!cells.length) return "";
      return '<section class="stat-group"><div class="stat-head ' + group.id + '">' + escapeHtml(group.label) + '</div>' +
        '<div class="stat-cells">' + cells.map(([key, title]) =>
          '<div class="stat-cell"' + sensorAttrs(key, c.statistics[key], group.label + " — " + title) + '><div class="stat-label" data-caption="' + statKeys[key] + '">' + escapeHtml(title) + '</div>' +
          '<div class="stat-value ' + group.id + '" data-reading="' + statKeys[key] + '">' +
          energyText(numberOf(hass, c.statistics[key]), lang) +
          ' <small>kWh</small></div></div>'
        ).join("") + '</div></section>';
    }).filter(Boolean);
    return panels.length ? '<div class="stat-row">' + panels.join("") + '</div>' : "";
  }

  const mountedCards = new Set();
  const cardPixels = (n,d) => Number.isFinite(Number(n)) && Number(n)>0 ? Math.round(Number(n)) : d;

  class EcoPulseCard extends HTMLElement {
    static getStubConfig() {
      return {type: "custom:ecopulse-card", language: "da", width: "auto", height: 460, text_scale: 100, icon_scale: 100,
        entities: {pv: {}, grid: {}, home: {}, battery: [{}]}};
    }
    static getConfigElement() { return document.createElement("ecopulse-card-editor"); }
    static getGridOptions() { return {columns: 12, min_columns: 6}; }
    constructor() {
      super();
      this.attachShadow({mode: "open"});
      this.shadowRoot.addEventListener("click", event => this._sensorAction(event));
      this.shadowRoot.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") this._sensorAction(event);
      });
      this._config = EcoPulseCard.getStubConfig();
      this._hass = null;
      this._lastSnapshot = "";
    }
    setConfig(c) {
      if (!c || (c.entities !== undefined && typeof c.entities !== "object"))
        throw new Error("EcoPulse: 'entities' must be an object");
      const next = {...EcoPulseCard.getStubConfig(), ...c};
      // Slider preview must not recreate running flow animations.
      const frame=this.shadowRoot.querySelector?.("ha-card");
      if(frame && next.scale_card && this._config.scale_card) {
        const {height,width,...rest}=next;
        const {height:oldH,width:oldW,...oldRest}=this._config;
        if(JSON.stringify(rest)===JSON.stringify(oldRest)){
          this._config=next;
          frame.style.setProperty("--ep-width",width==="auto"?"100%":cardPixels(width,760)+"px");
          frame.style.setProperty("--ep-height",cardPixels(height,460)+"px");
          this._observeSize();
          return;
        }
      }
      this._config=next;
      this._lastSnapshot = "";
      this._render();
    }
    set hass(h) {
      this._hass = h;
      this._render();
    }
    get hass() { return this._hass; }
    connectedCallback() {
      mountedCards.add(this);
      this._render();
      this._observeSize();
      this._fitText();
    }
    disconnectedCallback() {
      mountedCards.delete(this);
      this._resize?.disconnect();
    }
    _observeSize() {
      this._resize?.disconnect();
      if (!this.isConnected || !this._config.scale_card || !this.shadowRoot.querySelector) return;
      const frame=this.shadowRoot.querySelector("ha-card");
      const content=frame?.querySelector(".scaled-body");
      if (!content) return;
      // Use one zoom for the diagram and statistics. The SVG retains its aspect ratio.
      const fit=()=>{
        const css=getComputedStyle(frame);
        const w=frame.clientWidth-parseFloat(css.paddingLeft)-parseFloat(css.paddingRight);
        const h=frame.clientHeight-parseFloat(css.paddingTop)-parseFloat(css.paddingBottom);
        if(w<=0 || h<=0) return;
        const zoom=Math.max(.15,Math.min(w/410,h/438));
        content.style.zoom=String(zoom);
      };
      fit();
      this._resize=new ResizeObserver(fit);
      this._resize.observe(frame);
    }
    getCardSize() { return Math.max(1, Math.ceil((Number(this._config.height) || 460) / 50)); }

    _sensorAction(event) {
      const target = event.target?.closest?.("[data-entity]");
      const entity = target?.getAttribute("data-entity");
      if (!entity) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      this.dispatchEvent(new CustomEvent("hass-action", {
        bubbles: true,
        composed: true,
        detail: {config: {entity, tap_action: {action: "more-info"}}, action: "tap"}
      }));
    }

    _render() {
      if (!this.shadowRoot || !this._config) return;
      const c = this._config, lang = languageOf(c);
      // Dimensions are user-defined. The SVG viewBox scales uniformly (meet),
      // so even very wide/tall cards never distort the visual components.
      const width = c.width == null || c.width === "auto" ? "100%" : cardPixels(c.width, 760) + "px";
      const height = cardPixels(c.height, 460);
      const relevant = FIELDS.map(([path]) => {
        let entity = getPath(c, path);
        if (!entity && path === "entities.battery.0.entity") entity = c.entities?.battery?.entity;
        if (!entity && path.startsWith("sensors.")) entity = sensorId(c, path.slice(8));
        return [entity, entity ? this._hass?.states?.[entity]?.state : null];
      });
      const snapshot = JSON.stringify(relevant);
      if (snapshot === this._lastSnapshot) return;
      const live = this._lastSnapshot && this.shadowRoot.querySelector?.(".stage");
      this._lastSnapshot = snapshot;
      if (live) {
        // With unchanged configuration each SVG child has a fixed slot.
        // Each flow keeps its slot even when its paths are switched off.
        const template = document.createElement("template");
        template.innerHTML = svgView(c, this._hass, lang) + statsPanel(c, this._hass, lang);
        decorate(template.content,c,this._hass);
        const next = template.content.firstElementChild;
        const values = template.content.querySelectorAll(".stat-value");
        const current = this.shadowRoot.querySelectorAll(".stat-value");
        if (live.childElementCount === next.childElementCount && current.length === values.length) {
          Array.from(next.children).forEach((node, i) => {
            const previous = live.children[i];
            if (!previous.isEqualNode(node)) previous.replaceWith(node);
          });
          values.forEach((value, i) => {
            if (!current[i].isEqualNode(value)) current[i].replaceWith(value);
          });
          this._fitText();
          return;
        }
      }
      const theme = c.theme === "light" ? "light" : "dark";
      const move = c.animate_flows === false ? "no-motion" : "";
      const html = '<style>' + CARD_CSS + appearance(c) + '</style>' +
        '<ha-card class="' + theme + " " + move + '" style="--ep-width:' + width + ';--ep-height:' + height + 'px;--ep-text-scale:' + scalePercent(c.text_scale) / 100 + '">' +
        (c.scale_card ? '<div class="scaled-body">' : '') +
        '<div class="stage-wrap">' + svgView(c, this._hass, lang) + '</div>' + statsPanel(c, this._hass, lang) +
        (c.scale_card ? '</div>' : '') + '</ha-card>';
      const focused = this.shadowRoot.activeElement?.getAttribute("data-sensor");
      this.shadowRoot.innerHTML = html;
      decorate(this.shadowRoot,c,this._hass);
      this._observeSize();
      this._fitText();
      if (focused) {
        const match = Array.from(this.shadowRoot.querySelectorAll("[data-sensor]")).find(node => node.getAttribute("data-sensor") === focused);
        match?.focus({preventScroll: true});
      }
    }

    _fitLabel(node, available) {
      if (!node || available <= 0) return;
      const width = node.getComputedTextLength();
      if (width > available) {
        const font = parseFloat(getComputedStyle(node).fontSize);
        node.style.fontSize = (font * available / width) + "px";
      }
    }

    _fitText() {
      const root = this.shadowRoot;
      if (!root?.querySelectorAll || !this.isConnected) return;
      // Font scaling is independent; only individual labels that would exceed
      // their reserved slot are reduced. Use actual rendered glyph widths.
      for (const node of root.querySelectorAll("[data-fit-width]"))
        this._fitLabel(node, Number(node.getAttribute("data-fit-width")));
      for (const label of root.querySelectorAll("[data-detail-label]")) {
        const value = root.querySelector('[data-detail-value="' + label.getAttribute("data-detail-label") + '"]');
        if (!value) continue;
        const available = Number(value.getAttribute("x")) - value.getComputedTextLength() -
          Number(label.getAttribute("x")) - 7;
        this._fitLabel(label, available);
      }
    }
  }

  const EDITOR_CSS = `
    :host{display:block;width:100%;min-width:0;container:editor / inline-size}
    *{box-sizing:border-box;min-width:0}
    [hidden]{display:none!important}
    section{
      color-scheme:light dark;
      --fg:light-dark(#192e40,#eaf0f6);--sub:light-dark(#50677b,#a4b4c6);
      --bg:light-dark(#f3f6fc,#19232e);--field:light-dark(#fff,#101923);
      --edge:light-dark(#c2cedb,#364555);--link:light-dark(#006a58,#7cdec5);
      --chosen:color-mix(in srgb,var(--link) 14%,var(--field));--danger:light-dark(#ad3137,#ffaaaa);
      font:500 13px/1.35 system-ui,-apple-system,sans-serif;
      color:var(--fg);background:var(--bg);border:1px solid var(--edge);
      border-radius:16px;padding:16px;display:grid;grid-template-columns:minmax(0,1fr);gap:14px;
      --surface:color-mix(in srgb,var(--field) 58%,var(--bg));--hair:color-mix(in srgb,var(--edge) 62%,transparent);
      overflow-wrap:anywhere
    }
    section[data-theme=dark]{color-scheme:dark}
    section[data-theme=light]{color-scheme:light}
    h3{margin:5px 0 0;padding-top:12px;border-top:1px solid var(--edge);font-size:13px;font-weight:650}
    label,small{font-size:12px;color:var(--sub)}
    label{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;align-content:end}
    select,input,button,textarea{
      display:block;max-width:100%;margin:0;font:500 13px/1.3 system-ui,-apple-system,sans-serif;
      padding:7px 8px;min-height:36px;border:1px solid var(--edge);border-radius:8px;
      background:var(--field);color:var(--fg);accent-color:var(--link)
    }
    select,input,textarea{width:100%}
    input::placeholder,textarea::placeholder{color:var(--sub);opacity:.85}
    textarea{font:12px/1.4 ui-monospace,monospace;resize:vertical}
    button,select,input[type=color],input[type=range],input[type=checkbox]{cursor:pointer}
    button{font-weight:550;touch-action:manipulation}
    button:disabled{opacity:.52;cursor:default}
    button:not(:disabled):hover,button[aria-pressed=true],.tabs button[aria-pressed=true]{color:var(--link);background:var(--chosen)}
    :focus-visible{outline:2px solid var(--link);outline-offset:1px}
    ha-icon{--mdc-icon-size:18px;display:inline-flex;flex:none;width:18px;height:18px;pointer-events:none}
    .kicker{font-size:12px;font-weight:650;line-height:1.5;color:var(--sub);padding-inline-start:2px}
    .groupblock{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}
    .titlebar button,.subtop,.leaf,.folder button,.back,.stitle{display:flex;align-items:center;justify-content:center;gap:7px}
    .back,.subtop{color:var(--link)}
    .subtop,.back{justify-content:flex-start}
    .back{background:none;border:none;padding:0 6px;min-height:30px;font-weight:600;justify-self:start;margin-left:-3px}
    .subtop{padding:11px 12px;text-align:left;background:var(--surface)}
    .subtop span,.goto span:nth-child(2),.leaf span{flex:1}
    .subtop ha-icon:last-child,.goto>ha-icon:last-child,.leaf>ha-icon:last-child{color:var(--sub);width:16px;height:16px}
    .list,.tree{border:1px solid var(--hair);border-radius:12px;overflow:hidden;background:var(--surface)}
    .list>*+*,.node+.node{border-top:1px solid var(--hair)}
    .goto{display:flex;align-items:center;gap:11px;min-height:45px;padding:9px 13px;color:var(--fg);font-size:13.5px;font-weight:540;user-select:none;transition:background .13s}
    .goto{width:100%;background:transparent;text-align:left;border-radius:0;border-left:none;border-right:none;border-bottom:0}
    .goto:first-child{border-top:0}
    .area{display:grid;grid-template-columns:minmax(0,1fr);gap:11px}
    .area h3:first-child{margin:0;border-top:0;padding:0}
    .titlebar,.folder,.identity{display:flex;align-items:center;gap:8px}
    .titlebar,.folder{justify-content:space-between}
    .folder{padding:4px 8px 4px 4px;gap:2px}
    .folder button{background:transparent;border:none;min-height:39px}
    .folder button:first-child{flex:1;justify-content:flex-start;text-align:left;gap:9px;font-weight:600}
    .folder button:first-child ha-icon{color:var(--sub)}
    .folder button:first-child ha-icon:nth-child(2){color:var(--link);width:20px;height:20px}
    .folder button:last-child{font-size:12px;color:var(--sub);min-height:32px}
    .opened .folder{background:var(--chosen)}
    .opened .folder button{color:var(--link)}
    .leaves{margin:6px 10px 6px 21px;position:relative;padding-left:17px}
    .leaves:before{content:'';position:absolute;left:0;top:0;bottom:19px;width:1px;background:var(--edge)}
    .leaf{position:relative;background:transparent;border:0;text-align:left;gap:10px;padding:7px 8px;min-height:38px;width:100%}
    .leaf:before{content:'';position:absolute;left:-17px;top:50%;width:14px;height:1px;background:var(--edge)}
    .goto>ha-icon:first-child,.leaf:not(.add)>ha-icon:first-child,.identity>ha-icon,.stitle ha-icon{color:var(--link)}
    .stitle{justify-content:flex-start;font-size:16px;gap:9px;letter-spacing:-.3px}
    .stitle ha-icon{height:20px;width:20px}
    .identity{gap:11px;padding:3px 1px}
    .identity>ha-icon{--mdc-icon-size:24px;background:var(--chosen);padding:10px;width:44px;height:44px;border-radius:12px}
    .identity small{font-size:11px;font-weight:550;display:block;margin-bottom:1px}
    .identity strong{font-size:17px;letter-spacing:-.45px;font-weight:640}

    .dimensions{display:grid;gap:9px;padding:12px;border:1px solid var(--hair);border-radius:12px;background:var(--surface)}
    .dimensions summary{cursor:pointer;font-weight:650;color:var(--link)}
    .dimensions label{display:grid;grid-template-columns:1fr auto;align-items:center;margin-top:8px}
    .dimensions output{font-variant-numeric:tabular-nums;color:var(--fg)}
    .dimensions input{grid-column:1/-1;padding:0;min-height:28px}
    .dimensions .tools{margin-top:8px}
    .scale{display:grid;grid-template-columns:1fr 72px 34px;gap:6px;align-items:center}
    .scale span{grid-column:1/-1;color:var(--sub);font-size:12px}
    .two,.tools{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;align-items:end}
    .check{display:flex;align-items:center;gap:8px}.check input{width:20px;min-height:20px}
    .restore{color:var(--link);font-size:17px}
    .rule{padding:10px;border:1px solid var(--edge);border-radius:10px;display:grid;gap:6px}
    ha-entity-picker{display:block;width:100%}
    @container editor (max-width:320px){.two,.tools{grid-template-columns:1fr}.folder button:last-child span{display:none}}
  `;

  class EcoPulseCardEditor extends HTMLElement {
    constructor(){
      super();
      this.attachShadow({mode:"open"});
      this.scope="";
      this.panel="";
      this.open="";
      this._config=EcoPulseCard.getStubConfig();
    }
    connectedCallback(){this.render();}
    set hass(h){
      this._hass=h;
      this.shadowRoot.querySelectorAll?.("ha-entity-picker").forEach(el=>el.hass=h);
    }
    get hass(){return this._hass;}
    _previewWidth(){
      const card=[...mountedCards].reverse().find(el=>el.offsetWidth &&
        JSON.stringify(el._config.entities)===JSON.stringify(this._config.entities));
      return card?.shadowRoot.querySelector("ha-card")?.offsetWidth || this.clientWidth || 430;
    }
    setConfig(c){
      if(this.ready && JSON.stringify(c)===JSON.stringify(this._config)) return;
      this._config=JSON.parse(JSON.stringify(c||EcoPulseCard.getStubConfig()));
      this.render();
    }
    _change(path,value,refresh=true){
      const next=JSON.parse(JSON.stringify(this._config));
      if(path==="entities.battery.0.entity" && next.entities?.battery && !Array.isArray(next.entities.battery))
        path="entities.battery.entity";
      putPath(next,path,value);
      this._commit(next,refresh);
    }
    _commit(next,refresh=true){
      this._config=JSON.parse(JSON.stringify(next));
      this.dispatchEvent(new CustomEvent("config-changed",{detail:{config:this._config},bubbles:true,composed:true}));
      if(refresh) this.render();
    }
    render(){
      if(!this.isConnected) return;
      const root=this.shadowRoot,c=this._config,lang=languageOf(c),t=TRANSLATIONS[lang];
      const tr=(da,en)=>lang==="da"?da:en, esc=escapeHtml;
      const icon=name=>`<ha-icon icon="mdi:${name}" aria-hidden="true"></ha-icon>`;
      const button=(cmd,label,cls="",attrs="")=>`<button type="button" class="${cls}" data-cmd="${cmd}" ${attrs}>${label}</button>`;
      const link=(cmd,label,symbol,cls="goto")=>button(cmd,icon(symbol)+"<span>"+esc(label)+"</span>"+icon("chevron-right"),cls);
      const scope=this.scope,all=scope==="all",field=FIELDS.find(f=>f[1]===scope),group=field?.[2]||scope;
      const title=all?tr("Hele kortet","Whole card"):t[field?.[1]||groups[group]];
      const home=tr("Grupper og sensorer","Groups and sensors");
      const labels={
        card:["card-outline",tr("Kortets indstillinger","Card settings")],
        surface:["invert-colors",tr("Kortets baggrund","Card background")],
        entity:["form-textbox",tr("Navn og entitet","Name and entity")],
        icon:["image-outline",tr("Ikon og billede","Icon and image")],
        background:["format-color-fill",tr("Panelbaggrund og opacitet","Panel background and opacity")],
        sizes:["format-size",tr("Tekst- og ikonstørrelse","Text and icon sizes")],
        colors:["palette-outline",tr("Faste farver","Base colours")],
        rules:["palette-swatch-outline",tr("Tilstande og grænseværdier","States and thresholds")],
        flow:["transmission-tower",tr("Strømforbindelser","Power paths")],
        space:["border-outside",tr("Form, afstand og marginer","Shape, spacing and margins")],
        copy:["content-copy",all?tr("Nulstil fælles stil","Reset global style"):tr("Kopiér eller nulstil stil","Copy or reset style")]
      };
      const list=keys=>keys.length?'<div class="list">'+keys.map(k=>link("panel:"+k,labels[k][1],labels[k][0])).join("")+'</div>':"";
      const back=name=>button("back",icon("arrow-left")+"<span>"+esc(name)+"</span>","back");
      const tree=()=>link("scope:all",tr("Kort og fælles indstillinger","Card and defaults"),"card-outline","subtop")+
        `<div class="kicker">${home}</div><div class="tree">`+Object.entries(groups).map(([id,k])=>{
          const open=this.open===id;
          const items=FIELDS.filter(f=>f[2]===id).map(([,key])=>link("scope:"+key,c.styles?.[key]?.name||t[key],"gauge","leaf")).join("");
          return `<div class="node ${open?"opened":""}"><div class="folder">`+
            button("fold:"+id,icon(open?"chevron-down":"chevron-right")+icon(open?"folder-open-outline":"folder-outline")+"<span>"+t[k]+"</span>","",`aria-expanded="${open}"`)+
            button("scope:"+id,icon("tune-variant")+"<span>"+tr("Redigér","Edit")+"</span>","",`aria-label="${tr("Redigér","Edit")} ${t[k]}"`)+
            "</div>"+(open?'<div class="leaves">'+items+'</div>':"")+"</div>";
        }).join("")+"</div>";
      const hasLabel=scope!=="batteryLevel" && scope!=="gridStatus";
      const hasIcon=all || scope==="power" || !!device[scope];
      const menu=()=>back(home)+`<div class="identity">${icon(all?"card-outline":field?"gauge":"layers-outline")}<div><small>${all?"EcoPulse":field?t[groups[group]]:tr("Gruppe","Group")}</small><strong>${title}</strong></div></div>`+
        list(all?["card","surface"]:field?["entity",...(hasIcon?["icon"]:[])]:[])+
        `<div class="groupblock"><div class="kicker">${tr("Udseende","Appearance")}</div>`+
        list([...(all?["background"]:[]),"sizes","colors","rules",...(all?["flow"]:[]),"space","copy"])+"</div>";
      const prefix="styles."+scope+".",effective=styleOf(c,group,scope);
      const val=p=>p.startsWith(prefix)?effective[p.slice(prefix.length)]:getPath(c,p);
      const reset=p=>button("reset:"+p,"↺","restore",`aria-label="${tr("Nulstil","Reset")} ${p}" ${getPath(c,p)==null?"disabled":""}`);
      const num=(p,label,d,min=0,max=64,step=1)=>{
        const n=bounded(val(p),d,min,max);
        return `<div class="scale"><span>${label}</span><input aria-label="${label}" type="range" min="${min}" max="${max}" step="${step}" value="${n}" data-range="${p}"><input aria-label="${label}" data-input="${p}" type="number" min="${min}" max="${max}" step="${step}" value="${n}">${reset(p)}</div>`;
      };
      const color=(p,label,d)=>`<div class="scale"><span>${label}</span><input aria-label="${label}" data-input="${p}" type="color" value="${hex(val(p))||d}"><input aria-label="Hex" data-hex="${p}" value="${hex(val(p))||d}" maxlength="7">${reset(p)}</div>`;
      const toggle=(p,label,d=true)=>`<label class="check"><input type="checkbox" data-checkbox="${p}" ${(getPath(c,p)??d)?"checked":""}>${label}</label>`;
      const select=(p,label,v,options)=>`<label>${label}<select data-input="${p}">${Object.entries(options).map(([k,l])=>`<option value="${k}" ${v===k?"selected":""}>${l}</option>`).join("")}</select></label>`;
      const text=(p,label,placeholder)=>`<label>${label}<input data-input="${p}" value="${esc(getPath(c,p))}" placeholder="${esc(placeholder)}"></label>`;
      const auto=c.width==null||c.width==="auto",a="appearance.",opacity=tr("Opacitet (%)","Opacity (%)");
      const dimensions=()=>{
        const slider=(key,label,value,min,max)=>
          '<label>'+label+'<output>'+(key==="width"&&auto?"Auto · ":"")+value+' px</output>'+
          '<input type="range" data-dimension="'+key+'" min="'+Math.min(min,value)+'" max="'+Math.max(max,value)+'" value="'+value+'"></label>';
        return '<details class="dimensions" '+(this.quickOpen!==false?'open':'')+'><summary>'+tr("Hele kortets størrelse","Whole card size")+'</summary>'+
          slider("height",tr("Højde","Height"),cardPixels(c.height,460),160,1200)+
          slider("width",tr("Bredde","Width"),cardPixels(c.width,this._previewWidth()),180,1600)+
          '<div class="tools">'+button("autoWidth",t.autoWidth)+button("resetSize",tr("Nulstil størrelse","Reset size"))+'</div></details>';
      };
      const margins=p=>"<h3>"+tr("Ydre marginer i px","Outer margins in px")+"</h3>"+["top","right","bottom","left"].map((k,i)=>num(p+"margin_"+k,tr(["Top","Højre","Bund","Venstre"],["Top","Right","Bottom","Left"])[i],0)).join("");
      const rules=Array.isArray(effective.rules)?effective.rules:[];
      const content=()=>{
        switch(this.panel){
          case "card":return select("language",t.lang,lang,{da:"Dansk",en:"English"})+
            select("theme",t.theme,c.theme||"dark",{dark:t.themeDark,light:t.themeLight})+
            dimensions()+toggle("show_logo",t.showLogo)+toggle("animate_flows",t.showFlows)+
            toggle("entities.grid.invert_state_values",t.invertGrid)+`<small>${t.note}</small>`;
          case "entity":return (scope==="gridStatus"||scope==="batteryLevel"?"":text(prefix+"name",tr("Navn","Name"),title))+
            `<ha-entity-picker data-entity="${field[0]}"></ha-entity-picker>`+
            (scope==="solarPower"?toggle("entities.pv.invert_state_values",tr("Vend solcellernes fortegn","Invert solar sign"),false):"");
          case "surface":return color(a+"background",tr("Baggrund","Background"),"#2c3037")+num(a+"opacity",opacity,100,0,100)+
            color(a+"border",tr("Kant","Border"),"#414a53")+num(a+"border_width",tr("Kantbredde","Border width"),1,0,12)+toggle(a+"shadow",tr("Skygge","Shadow"));
          case "background":return color(a+"panel_color",tr("Paneler","Panels"),"#11161b")+num(a+"panel_opacity",opacity,100,0,100)+color(a+"panel_border",tr("Kant","Border"),"#414a53")+
            [["price",t.price,"#11161b"],["details",t.accessorySensors,"#11161b"],["charge",t.chargeTime,"#13211d"],["discharge",t.dischargeTime,"#261b20"]].map(([key,title,d])=>
              "<h3>"+title+"</h3>"+color(a+key+"_color",tr("Baggrund","Background"),hex(c.appearance?.panel_color)||d)+num(a+key+"_opacity",opacity,c.appearance?.panel_opacity??100,0,100)).join("");
          case "sizes":return (scope==="stats"?num(prefix+"heading_size",tr("Overskrift (px)","Heading (px)"),10,6,36):"")+(all?num("text_scale",t.textScale,100,75,125,5):"")+
            num(prefix+"value_size",tr("Værdi (px)","Value (px)"),17,6,36)+
            (hasLabel?num(prefix+"label_size",tr("Sekundær tekst (px)","Secondary text (px)"),12,6,36):"")+
            (hasIcon?num(all?"icon_scale":prefix+"icon_scale",t.iconScale,scalePercent(c.icon_scale),75,125,5):"")+
            `<small>${tr("↺ gendanner automatisk størrelse eller den nedarvede værdi.","↺ restores automatic sizing or the inherited value.")}</small>`;
          case "colors":return (scope==="stats"?color(prefix+"solar_heading",t.solarProduction,"#d8b06d")+color(prefix+"grid_heading",t.gridConsumption,"#79c7ff"):"")+color(prefix+"value_color",tr("Værdi","Value"),"#e9eef4")+(hasLabel?color(prefix+"label_color",tr("Sekundær tekst","Secondary text"),"#9ca6b2"):"")+
            num(prefix+"text_opacity",tr("Tekst · ","Text · ")+opacity,100,0,100)+
            (hasIcon?color(prefix+"icon_color",tr("Ikon","Icon"),"#a2c2d7")+num(prefix+"icon_opacity",tr("Ikon · ","Icon · ")+opacity,100,0,100):"")+
            (hasIcon&&scope!=="batteryOutput"?color(prefix+"line_color",tr("Forbindelse","Connection"),"#69bfff"):"");
          case "icon":return '<label>'+tr("Vælg billede","Choose image")+'<input type="file" accept="'+epIconAccept+'"></label><small>'+epIconHelp(tr)+'</small><small role="alert"></small>'+
            (embeddedIcon(val(prefix+"icon"))?tr("Eget billede valgt","Custom image selected"):text(prefix+"icon",tr("Ikon eller lokal billedsti","Icon or local image path"),"mdi:solar-power"))+
            `<small>mdi:… · /local/… (PNG, JPG, GIF, SVG, WebP)</small>`+
            (scope==="batteryOutput"?`<small>${tr("Et eget ikon erstatter også batteriets display.","A custom icon also replaces the battery display.")}</small>`:"")+reset(prefix+"icon");
          case "flow":return num(a+"track_opacity",tr("Grundlinje · ","Track · ")+opacity,22,0,100)+num(a+"flow_opacity",tr("Aktivitet · ","Activity · ")+opacity,100,0,100)+
            num(a+"track_width",tr("Grundlinjens bredde","Track width"),6,1,12)+num(a+"flow_width",tr("Stregbredde","Dash width"),3,1,8)+num(a+"speed",tr("Varighed (ms)","Duration (ms)"),1650,300,6000,50);
          case "space":return all?num(a+"radius",tr("Hjørneradius","Corner radius"),18)+num(a+"min_height",tr("Min. højde","Min height"),0,0,1200)+
            num(a+"padding_x",tr("Indvendigt · vandret","Horizontal padding"),9)+num(a+"padding_y",tr("Indvendigt · lodret","Vertical padding"),10)+
            num(a+"gap",tr("Afstand til statistik","Statistics gap"),10)+num(a+"stat_gap",tr("Mellemrum i statistik","Statistics spacing"),6)+
            num(a+"panel_padding",tr("Indvendig afstand i statistik","Statistics padding"),6)+num(a+"panel_radius",tr("Panelernes hjørner","Panel corners"),10)+margins(a):
            group==="stats"?margins(prefix):num(prefix+"offset_x",tr("Tekst · vandret","Text · horizontal"),0,-40,40)+num(prefix+"offset_y",tr("Tekst · lodret","Text · vertical"),0,-40,40);
          case "rules":return `<small>${tr("Første match på sensorens rå talværdi bestemmer farven. Tom grænse er ubegrænset.","First matching raw numeric reading sets the colour. Blank limits are open.")}</small>`+
            rules.map((r,i)=>`<div class="rule"><div class="two">${["min","max"].map(k=>`<label>${k}<input type="number" step="any" data-rule="${i}" data-key="${k}" value="${esc(r[k])}"></label>`).join("")}</div><input aria-label="${tr("Farve","Colour")}" type="color" data-rule="${i}" data-key="color" value="${hex(r.color)||"#79c7ff"}">${button("remove:"+i,tr("Fjern","Remove"))}</div>`).join("")+button("add",tr("Tilføj regel","Add rule"))+reset(prefix+"rules");
          case "copy":return (all?"":button("copy",tr("Kopiér stil","Copy style"))+button("paste",tr("Indsæt stil","Paste style"),"",this.clip?"":"disabled"))+
            button("clear",all?tr("Nulstil fælles stil","Reset global style"):tr("Nulstil stil","Reset style"));
        }
      };


      const page=!scope?dimensions()+tree():!this.panel?menu():back(title)+`<div class="stitle">${icon(labels[this.panel][0])}<strong>${labels[this.panel][1]}</strong></div><div class="area">${content()}</div>`;
      root.innerHTML=`<style>${EDITOR_CSS}</style><section>${page}</section>`;
      this.ready=true;
      const each=(q,fn)=>root.querySelectorAll?.(q).forEach(fn);
      each(".dimensions",box=>box.ontoggle=()=>{
        if(!box.isConnected) return;
        this.quickOpen=box.open;
        if(box.open && this._config.width==="auto"){
          const range=box.querySelector('[data-dimension="width"]');
          range.value=this._previewWidth();
          range.previousElementSibling.textContent="Auto · "+range.value+" px";
        }
      });
      each("[data-dimension]",el=>{
        const update=()=>{
          const key=el.dataset.dimension, n=Number(el.value);
          el.previousElementSibling.textContent=n+" px";
          if(this._config[key]!==n || !this._config.scale_card)
            this._commit({...this._config,scale_card:true,[key]:n},false);
        };
        el.oninput=el.onchange=update;
      });
      each("[data-cmd]",el=>el.onclick=()=>{
        const [cmd,arg]=el.dataset.cmd.split(":");
        switch(cmd){
          case "autoWidth":return this._change("width","auto");
          case "resetSize":{
            const {scale_card,width,height,...rest}=this._config;
            return this._commit({...rest,width:"auto",height:460});
          }
          case "fold":this.open=this.open===arg?"":arg;break;
          case "scope":this.scope=arg;break;
          case "panel":this.panel=arg;break;
          case "back":if(this.panel)this.panel="";else this.scope="";break;
          case "reset":return this._change(arg,undefined);
          case "add":return this._change(prefix+"rules",[...rules,{color:"#79c7ff"}]);
          case "remove":return this._change(prefix+"rules",rules.filter((_,i)=>i!==Number(arg)));
          case "copy":{
            const {name,icon,...style}=effective;
            this.clip=style;break;
          }
          case "paste":return this._change("styles."+scope,{...c.styles?.[scope],...this.clip});
          case "clear":{
            const {name}=c.styles?.[scope]||{};
            if(all) {
              delete c.appearance;delete c.text_scale;delete c.icon_scale;
            }
            return this._change("styles."+scope,field?{name}:undefined);
          }
        }
        this.render();
        const focus=cmd==="fold" ? root.querySelector('[data-cmd="fold:'+arg+'"]') : root.querySelector(".back, .subtop");
        focus?.focus({preventScroll:true});
      });
      each('input[type=file]',el=>el.onchange=async()=>{
        const file=el.files?.[0];
        if(!file) return;
        try {
          const image=await readIcon(file,tr);
          if(el.isConnected) this._change(prefix+"icon",image);
        } catch(error) {
          if(el.isConnected) root.querySelector('[role=alert]').textContent=error.message;
        }
      });
      each("[data-rule]",el=>el.onchange=()=>{
        const list=rules.map(r=>({...r}));
        list[el.dataset.rule][el.dataset.key]=el.type==="color"?el.value:cleanNumber(el.value);
        this._change(prefix+"rules",list);
      });
      each("[data-range],[data-hex]",el=>{
        const target=root.querySelector('[data-input="'+(el.dataset.range||el.dataset.hex)+'"]');
        el.oninput=()=>{
          if(el.type==="range"||hex(el.value)) target.value=el.value;
          if(el.type==="range") this._change(el.dataset.range,Number(el.value),false);
        };
        el.onchange=()=>{
          if(el.type!=="range"&&!hex(el.value)){el.value=target.value;return;}
          if(el.type==="range" && getPath(this._config,el.dataset.range)===Number(el.value)){
            this.render();return;
          }
          target.value=el.value;target.onchange();
        };
      });
      each("[data-input]",el=>el.onchange=()=>{
        const p=el.dataset.input;
        let value=el.value.trim();
        if(el.type==="number"&&value!=="") value=Math.round(bounded(value,1,Number(el.min),Number(el.max||10000)));
        if(p===prefix+"icon"&&value&&!localIcon(value)&&!mdiIcon(value)){
          el.setCustomValidity(tr("Brug mdi: eller /local/","Use mdi: or /local/"));el.reportValidity();return;
        }
        this._change(p,value===""?undefined:value);
      });
      each("[data-checkbox]",el=>el.onchange=()=>this._change(el.dataset.checkbox,el.checked));
      each("ha-entity-picker",el=>{
        const path=el.dataset.entity;
        if(this._hass) el.hass=this._hass;
        el.value=entityFor(c,path)||"";
        el.addEventListener("value-changed",e=>{
          const id=e.detail?.value||"";
          if(id!==(entityFor(this._config,path)||""))this._change(path,id,false);
        });
      });
    }
  }

  if (!customElements.get("ecopulse-card")) customElements.define("ecopulse-card", EcoPulseCard);
  if (!customElements.get("ecopulse-card-editor")) customElements.define("ecopulse-card-editor", EcoPulseCardEditor);
  window.customCards = window.customCards || [];
  if (!window.customCards.some(card => card.type === "ecopulse-card")) {
    window.customCards.push({type: "ecopulse-card",name: "EcoPulse",
      description: "Energy-flow dashboard with EcoFlow monitoring and Danish / English labels",
      preview: true});
  }
})();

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
      chargeSpeed: "Ladehastighed", reserve: "Backupreserve", temperature: "Temperatur",
      chargeTime: "OPLADNING", dischargeTime: "AFLADNING", charge: "Opladning",
      discharge: "Afladning", solarProduction: "SOLPRODUKTION", gridConsumption: "FORBRUG FRA ELNET",
      today: "I dag", last30: "Seneste 30 dage", batteryLevel: "Batteriniveau",
      lang: "Sprog", width: "Kortets bredde (px)", widthMode: "Bredde", autoWidth: "Automatisk (kolonnebredde)", manualWidth: "Manuel (px)", invertGrid: "Vend elnettets fortegn", height: "Kortets højde (px)", textScale: "Tekststørrelse (%)", iconScale: "Ikonstørrelse (%)",
      settings: "EcoPulse-indstillinger", powerEntities: "Effektsensorer",
      accessorySensors: "Supplerende sensorer", energyStats: "Energistatistik (kWh)",
      panelSettings: "Visning", gridPower: "Elnettets effekt", solarPower: "Solcelleeffekt",
      batteryOutput: "EcoFlow-effekt", housePower: "Husforbrug",
      priceSensor: "Elpris", gridStatus: "Netstatus", chargeRate: "Ladehastighed",
      backupReserve: "Backupreserve", cellTemp: "Batteritemperatur",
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
    ".flow-idle{display:none;}",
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

  function flowPath(id, path, active, color, animatedPath = path) {
    return '<path class="flow-track" stroke="' + color + '" d="' + path + '"/>' +
      '<path' + (active ? ' data-flow="' + id + '"' : '') + ' data-flow-slot="' + id +
      '" class="' + (active ? "flow-active" : "flow-idle") + '" stroke="' + color +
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
    const icons = scalePercent(c.icon_scale) / 100;
    const solarScale = decimal(1.05 * icons);
    const gridScale = decimal(1.15 * icons);
    const batteryScale = decimal(1.05 * icons);
    const houseScale = decimal(1.1 * icons);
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
    const flowGrid = grid !== null && grid !== 0;
    const solarTxt = powerText(solar, lang);
    const houseTxt = powerText(house, lang);
    const outputTxt = powerText(output, lang);
    const gridTxt = (grid < 0 ? "→ " : grid > 0 ? "← " : "") + powerText(grid, lang);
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
      '<text data-fit-width="143" data-label="status" x="29" y="30" class="status" fill="', activeStatusColor, '">', escapeHtml(gridStatus), '</text>',
      '<text data-fit-width="158" x="15" y="56" class="muted">', escapeHtml(t.price), '</text>',
      '<text data-fit-width="158" x="15" y="83" class="value">', price === null ? "–" : nf(price, lang, 2), ' <tspan font-size="11" font-weight="400">DKK/kWh</tspan></text>',
      '<rect class="panel-bg" x="315" y="7" width="200" height="94" rx="11"/>',
      '<text data-detail-label="30" x="325" y="30" class="muted">', escapeHtml(t.chargeSpeed), '</text>',
      '<text data-detail-label="57" x="325" y="57" class="muted">', escapeHtml(t.reserve), '</text>',
      '<text data-detail-label="84" x="325" y="84" class="muted">', escapeHtml(t.temperature), '</text>',
      '<g text-anchor="end" class="detail-value"><text data-detail-value="30" x="506" y="30">', rate === null ? "–" : nf(rate, lang), ' <tspan font-size="10">W</tspan></text>',
      '<text data-detail-value="57" x="506" y="57">', reserve === null ? "–" : nf(reserve, lang, 1), ' <tspan font-size="10">%</tspan></text>',
      '<text data-detail-value="84" x="506" y="84">', temperature === null ? "–" : nf(temperature, lang, 1), ' <tspan font-size="10">°C</tspan></text></g>',
      '<text x="260" y="25" text-anchor="middle" font-size="21" font-weight="650" fill="#c6a86a">', solarTxt, ' <tspan font-size="12">W</tspan></text>',
      '<g data-icon="solar" transform="translate(260 71) scale(' + solarScale + ') translate(-37 -11)" filter="url(#epShadow)">',
      '<path d="M5 0 44-12 69 9 25 24Z" fill="url(#epPanel)" stroke="#8999a8"/>',
      '<path d="M19-4 44 18M31-8 57 13M13 8 57-5M21 18 65 5" stroke="#91a5b8" stroke-width=".8" fill="none"/>',
      '<path d="M25 24v11m27-19v11" stroke="#8c959f" stroke-width="3"/></g>',
      '<text x="260" y="117" text-anchor="middle" class="muted">', escapeHtml(t.solar.toUpperCase()), '</text>',
      flowPath("solar", lineSolar, solar > 0, "#dbb56a"),
      flowPath("grid", lineGrid, flowGrid, "#69bfff", grid > 0 ? reverseGrid : lineGrid),
      flowPath("home", lineHome, house !== null && house > 0, "#8ae6af"),
      '<g data-icon="grid" transform="translate(45 181) scale(' + gridScale + ') translate(-15 -26)" filter="url(#epShadow)" stroke="#a2c2d7" stroke-width="2.7" fill="none" stroke-linejoin="round">',
      '<path d="M15 0 0 52M15 0l15 52M-3 15h36M-7 29h44M5 29l20 16M25 29 5 45M2 45h26"/></g>',
      '<text data-label="grid-value" x="8" y="253" font-size="25" fill="var(--ep-grid)" font-weight="650">', gridTxt,
      ' <tspan font-size="13">W</tspan></text>',
      '<text x="10" y="273" class="muted">', escapeHtml(grid === null || grid === 0 ? t.grid.toUpperCase() : grid < 0 ? t.netImport : t.netExport), '</text>',
      '<g data-icon="battery" class="device-art" transform="translate(455 200) scale(' + batteryScale + ') translate(-46 -45)" filter="url(#epShadow)">',
      '<path d="M0 10 16 0 92 0 76 10Z" fill="#89939d"/>',
      '<path d="M76 10 92 0V79L76 90Z" fill="#232d35"/>',
      '<rect y="10" width="76" height="80" rx="6" fill="url(#epMetal)" stroke="#68737d"/>',
      logo,
      '<rect x="7" y="23" width="62" height="38" rx="4" fill="#07181b" stroke="#6b857d"/>',
      '<text x="38" y="44" text-anchor="middle" font-size="17" font-weight="650" fill="', pctColor, '">', escapeHtml(batteryNum), '</text>',
      '<rect x="13" y="50" width="48" height="5" rx="2" fill="#30473f"/>',
      '<rect x="14" y="51" width="', validSoc === null ? 0 : (46 * validSoc / 100).toFixed(2), '" height="3" rx="1" fill="', pctColor, '"/>',
      '<path d="M12 67H64M12 72H64M12 77H64" stroke="#111a20" stroke-width="2"/>',
      '<circle cx="38" cy="83" r="2" fill="#a0e9b5"/></g>',
      '<text data-label="output-value" x="512" y="289" text-anchor="end" font-size="23" fill="var(--ep-battery)" font-weight="650">',
      outputTxt, ' <tspan font-size="12">W</tspan></text>',
      '<text data-label="output-label" x="512" y="310" text-anchor="end" class="muted">', escapeHtml(t.output), '</text>',
      '<g data-icon="house" transform="translate(260 308) scale(' + houseScale + ') translate(0 -3)" filter="url(#epShadow)">',
      '<path d="M-25 0 0-23 25 0H19V29H-19V0Z" fill="url(#epHouse)" stroke="#9abda7"/>',
      '<path d="M-5 12H5V29H-5Z" fill="#243930"/>',
      '<rect x="-15" y="5" width="7" height="8" rx="1" fill="#d0edc8"/><rect x="8" y="5" width="7" height="8" rx="1" fill="#d0edc8"/>',
      '</g>',
      '<text data-label="home-value" x="260" y="373" text-anchor="middle" class="value home-value">', houseTxt,
      ' <tspan font-size="12">W</tspan></text>',
      '<text data-fit-width="168" data-label="home-label" x="260" y="396" text-anchor="middle" class="muted">', escapeHtml(t.home), '</text>',
      '<g data-timer="charge" transform="translate(66 354)"><rect width="104" height="59" rx="9" fill="#13211d" stroke="#3b5f4b"/>',
      '<text data-fit-width="92" x="52" y="20" text-anchor="middle" font-size="11" fill="#91d3aa">', escapeHtml(t.chargeTime), '</text>',
      '<text data-fit-width="92" x="52" y="44" text-anchor="middle" font-size="15" font-weight="600" fill="#91d3aa">', escapeHtml(chargeTime), '</text></g>',
      '<g data-timer="discharge" transform="translate(350 354)"><rect width="104" height="59" rx="9" fill="#261b20" stroke="#6a424d"/>',
      '<text data-fit-width="92" x="52" y="20" text-anchor="middle" font-size="11" fill="#e7a4aa">', escapeHtml(t.dischargeTime), '</text>',
      '<text data-fit-width="92" x="52" y="44" text-anchor="middle" font-size="15" font-weight="600" fill="#e7a4aa">', escapeHtml(dischargeTime), '</text></g>',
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
    const panels = all.map(group => {
      const cells = group.cells.filter(([key]) => Boolean(c.statistics?.[key]));
      if (!cells.length) return "";
      return '<section class="stat-group"><div class="stat-head ' + group.id + '">' + escapeHtml(group.label) + '</div>' +
        '<div class="stat-cells">' + cells.map(([key, title]) =>
          '<div class="stat-cell"' + sensorAttrs(key, c.statistics[key], group.label + " — " + title) + '><div class="stat-label">' + escapeHtml(title) + '</div>' +
          '<div class="stat-value ' + group.id + '">' +
          energyText(numberOf(hass, c.statistics[key]), lang) +
          ' <small>kWh</small></div></div>'
        ).join("") + '</div></section>';
    }).filter(Boolean);
    return panels.length ? '<div class="stat-row">' + panels.join("") + '</div>' : "";
  }

  // Sensor updates have the same DOM structure. Patch only differing attributes
  // and text in place; never detach an unchanged SVG path or reset its CSS animation.
  // The flow slots remain present even when inactive, so other paths stay mounted.
  function patchLiveChildren(current, next, dirty) {
    const oldNodes = Array.from(current.childNodes);
    const newNodes = Array.from(next.childNodes);
    if (oldNodes.length !== newNodes.length ||
        oldNodes.some((node, i) => node.nodeType !== newNodes[i].nodeType ||
          node.nodeName !== newNodes[i].nodeName)) {
      // Only a changed local subtree needs replacing; ordinary sensor values
      // never change the structure of the chart.
      current.replaceChildren(...newNodes.map(node => node.cloneNode(true)));
      dirty.add(null);
      return;
    }
    for (let i = 0; i < oldNodes.length; i++) {
      const node = oldNodes[i], fresh = newNodes[i];
      if (node.nodeType === 3) {
        if (node.nodeValue !== fresh.nodeValue) {
          node.nodeValue = fresh.nodeValue;
          const text = node.parentElement?.closest("text");
          if (text) dirty.add(text);
        }
      } else if (node.nodeType === 1) {
        for (const attr of Array.from(node.attributes)) {
          // Fitted label sizes are calculated on the live DOM, not in markup.
          if (attr.name !== "style" && !fresh.hasAttribute(attr.name))
            node.removeAttribute(attr.name);
        }
        for (const attr of fresh.attributes) {
          if (node.getAttribute(attr.name) !== attr.value)
            node.setAttribute(attr.name, attr.value);
        }
        patchLiveChildren(node, fresh, dirty);
      }
    }
  }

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
      this._lastConfigKey = "";
    }
    setConfig(c) {
      if (!c || (c.entities !== undefined && typeof c.entities !== "object"))
        throw new Error("EcoPulse: 'entities' must be an object");
      this._config = {...EcoPulseCard.getStubConfig(), ...c};
      this._render();
    }
    set hass(h) {
      this._hass = h;
      this._render();
    }
    get hass() { return this._hass; }
    connectedCallback() { this._render(); this._fitText(); }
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
      const dimension = (value, fallback) => {
        const n = Number(value);
        return Number.isFinite(n) && n > 0 ? Math.round(n) : fallback;
      };
      const width = c.width == null || c.width === "auto" ? "100%" : dimension(c.width, 760) + "px";
      const height = dimension(c.height, 460);
      const relevant = FIELDS.map(([path]) => {
        let entity = getPath(c, path);
        if (!entity && path === "entities.battery.0.entity") entity = c.entities?.battery?.entity;
        if (!entity && path.startsWith("sensors.")) entity = sensorId(c, path.slice(8));
        return [entity, entity ? this._hass?.states?.[entity]?.state : null];
      });
      const configKey = JSON.stringify(c);
      const snapshot = JSON.stringify([configKey, relevant]);
      if (snapshot === this._lastSnapshot) return;
      this._lastSnapshot = snapshot;
      const theme = c.theme === "light" ? "light" : "dark";
      const move = c.animate_flows === false ? "no-motion" : "";
      const content = '<div class="stage-wrap">' + svgView(c, this._hass, lang) + '</div>' +
        statsPanel(c, this._hass, lang);
      const liveCard = this.shadowRoot.querySelector?.("ha-card");
      if (liveCard && this._lastConfigKey === configKey) {
        const template = document.createElement("template");
        template.innerHTML = content;
        const dirty = new Set();
        patchLiveChildren(liveCard, template.content, dirty);
        if (dirty.size) this._fitText(dirty.has(null) ? undefined : dirty);
        return;
      }
      this._lastConfigKey = configKey;
      const html = '<style>' + CARD_CSS + '</style>' +
        '<ha-card class="' + theme + " " + move + '" style="--ep-width:' + width + ';--ep-height:' + height + 'px;--ep-text-scale:' + scalePercent(c.text_scale) / 100 + '">' +
        content + '</ha-card>';
      const focused = this.shadowRoot.activeElement?.getAttribute("data-sensor");
      this.shadowRoot.innerHTML = html;
      this._fitText();
      if (focused) {
        const match = Array.from(this.shadowRoot.querySelectorAll("[data-sensor]")).find(node => node.getAttribute("data-sensor") === focused);
        match?.focus({preventScroll: true});
      }
    }

    _fitText(dirty) {
      const root = this.shadowRoot;
      if (!root?.querySelectorAll || !this.isConnected) return;
      // Font scaling is independent; only individual labels that would exceed
      // their reserved slot are reduced. Use actual rendered glyph widths.
      const fit = (node, available) => {
        if (!node || available <= 0) return;
        node.style.fontSize = "";
        const width = node.getComputedTextLength();
        if (width > available) {
          const font = parseFloat(getComputedStyle(node).fontSize);
          node.style.fontSize = (font * available / width) + "px";
        }
      };
      for (const node of root.querySelectorAll("[data-fit-width]"))
        if (!dirty || dirty.has(node)) fit(node, Number(node.getAttribute("data-fit-width")));
      for (const label of root.querySelectorAll("[data-detail-label]")) {
        const value = root.querySelector('[data-detail-value="' + label.getAttribute("data-detail-label") + '"]');
        if (!value || (dirty && !dirty.has(label) && !dirty.has(value))) continue;
        const available = Number(value.getAttribute("x")) - value.getComputedTextLength() -
          Number(label.getAttribute("x")) - 7;
        fit(label, available);
      }
    }
  }

  const EDITOR_CSS = [
    ":host{display:block;color:var(--primary-text-color);font-family:var(--paper-font-body1_-_font-family,system-ui)}",
    ".section{font-size:13px;font-weight:650;margin:17px 0 7px;border-bottom:1px solid var(--divider-color,#aaa5);padding-bottom:5px}",
    ".row{display:flex;align-items:center;gap:10px;margin:10px 0}",
    ".row>*{flex:1;min-width:0}.row>label{flex:0 0 48%;font-size:12px}",
    "input,select{box-sizing:border-box;border:1px solid var(--divider-color,#8a929b);background:var(--card-background-color,#fff);color:var(--primary-text-color,#222);border-radius:7px;padding:8px;width:100%;}",
    "ha-entity-picker{display:block;width:100%}.note{font-size:12px;opacity:.7;line-height:1.4;margin-top:12px}"
  ].join("");

  class EcoPulseCardEditor extends HTMLElement {
    constructor() {super(); this._config = EcoPulseCard.getStubConfig(); this._hass = null;}
    setConfig(c) {this._config = JSON.parse(JSON.stringify(c || EcoPulseCard.getStubConfig()));this.render();}
    set hass(h) {this._hass = h; if (!this.querySelectorAll("ha-entity-picker").length) this.render(); else this.querySelectorAll("ha-entity-picker").forEach(p => {p.hass=h;});}
    get hass() {return this._hass;}
    connectedCallback(){this.render();}
    _change(path, value) {
      const next = JSON.parse(JSON.stringify(this._config));
      if (path === "language" || path === "theme" || path === "width" || path === "height" ||
          path === "show_logo" || path === "animate_flows") next[path] = value;
      else putPath(next, path, value);
      this._config = next;
      this.dispatchEvent(new CustomEvent("config-changed", {detail:{config:next},bubbles:true,composed:true}));
      if (path === "language" || path === "width") this.render();
    }
    render() {
      if (!this.isConnected) return;
      const c=this._config, t=TRANSLATIONS[languageOf(c)];
      const section = (name) => '<div class="section">' + escapeHtml(name) + '</div>';
      const textInput = (path, label, value, type = "text") =>
        '<div class="row"><label for="' + path + '">' + escapeHtml(label) +
        '</label><input id="' + path + '" data-input="' + path + '" type="' + type +
        '" value="' + escapeHtml(value) + '"></div>';
      const scaleInput = (path, label) =>
        '<div class="row"><label for="' + path + '">' + escapeHtml(label) +
        '</label><input id="' + path + '" data-input="' + path +
        '" type="number" min="75" max="125" step="5" value="' + scalePercent(c[path]) + '"></div>';
      const choices = '<div class="row"><label>' + t.lang +
        '</label><select data-input="language"><option value="da"' +
        (languageOf(c) === "da" ? " selected" : "") + '>Dansk</option><option value="en"' +
        (languageOf(c) === "en" ? " selected" : "") + '>English</option></select></div>' +
        '<div class="row"><label>' + t.theme +
        '</label><select data-input="theme"><option value="dark"' +
        (c.theme !== "light" ? " selected" : "") + '>' + t.themeDark + '</option><option value="light"' +
        (c.theme === "light" ? " selected" : "") + '>' + t.themeLight + '</option></select></div>';
      const toggle = (path, label, fallback) =>
        '<div class="row"><label>' + escapeHtml(label) + '</label><input data-checkbox="' +
        path + '" type="checkbox"' + ((getPath(c,path) ?? fallback) ? " checked" : "") + '></div>';
      let markup = '<style>' + EDITOR_CSS + '</style>' + section(t.panelSettings) + choices +
        '<div class="row"><label for="width-mode">' + t.widthMode + '</label><select id="width-mode" data-input="width_mode">' +
        '<option value="auto"' + (c.width == null || c.width === "auto" ? " selected" : "") + '>' + t.autoWidth + '</option>' +
        '<option value="manual"' + (c.width != null && c.width !== "auto" ? " selected" : "") + '>' + t.manualWidth + '</option></select></div>' +
        (c.width == null || c.width === "auto" ? "" : textInput("width", t.width, c.width, "number")) +
        textInput("height", t.height, c.height ?? 460, "number") +
        scaleInput("text_scale", t.textScale) + scaleInput("icon_scale", t.iconScale) +
        toggle("show_logo", t.showLogo, true) + toggle("animate_flows", t.showFlows, true);
      for (const [group, title] of [["power",t.powerEntities],["extra",t.accessorySensors],["stats",t.energyStats]]) {
        markup += section(title);
        if (group === "power") markup += toggle("entities.grid.invert_state_values", t.invertGrid, true);
        for (const [path, key, grp] of FIELDS) if (grp === group) {
          markup += '<div class="row"><label>' + escapeHtml(t[key]) +
            '</label><ha-entity-picker data-entity="' + path + '"></ha-entity-picker></div>';
        }
      }
      markup += '<p class="note">' + escapeHtml(t.note) + '</p>';
      this.innerHTML = markup;
      this.querySelectorAll("ha-entity-picker").forEach(p => {
        const path = p.getAttribute("data-entity");
        p.hass = this._hass;
        p.value = getPath(c,path) ?? (path.startsWith("sensors.") ? sensorId(c,path.slice(8)) : "") ?? "";
        p.addEventListener("value-changed", event => this._change(path,event.detail?.value || ""));
      });
      this.querySelectorAll("[data-input]").forEach(el => {
        el.addEventListener("change", event => {
          const path = event.currentTarget.getAttribute("data-input");
          if (path === "width_mode") {
            this._change("width", event.currentTarget.value === "auto" ? "auto" : 760);
            return;
          }
          if (path === "text_scale" || path === "icon_scale") {
            const value = scalePercent(event.currentTarget.value);
            event.currentTarget.value = value;
            this._change(path,value);
            return;
          }
          const value = path === "width" || path === "height"
            ? Math.round(Number(event.currentTarget.value)) : event.currentTarget.value;
          this._change(path,value);
        });
      });
      this.querySelectorAll("[data-checkbox]").forEach(el =>
        el.addEventListener("change",event =>
          this._change(event.currentTarget.getAttribute("data-checkbox"),Boolean(event.currentTarget.checked))));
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
# EcoPulse

**A premium energy dashboard for Home Assistant.** Animated EcoFlow power paths, a battery display, and optional energy statistics in a compact Titanium card.

![EcoPulse Titanium preview](assets/ecopulse-preview.svg)

*Illustrative screenshot generated from the EcoPulse SVG renderer with example sensor readings. Live values come from your Home Assistant entities.*

## Features

- Solar → EcoFlow, grid ↔ EcoFlow, EcoFlow → home energy-flow visualization.
- Connection lines always remain visible. Activity markers disappear at 5 W or below and when readings are unavailable. Grid flow uses absolute watts and follows import/export direction.
- EcoFlow battery display with optional SoC (%) sensor and a styled EcoFlow wordmark.
- Four optional **kWh sensors**: solar today / last 30 days, grid today / last 30 days. Unconfigured values and empty groups are hidden.
- **Automatic column width or fixed width in pixels**, with a manually configured height. Graphics scale uniformly without distortion. Statistics sit side by side where space permits.
- Danish / English labels and independent text/icon size (75–125%), selectable in the Home Assistant visual editor. The integrated EcoFlow display and wordmark scale with the battery icon.
- Tap or keyboard-activate any configured sensor (including battery level, power, timers and each energy statistic) to open the native Home Assistant more-info dialog.
- Dark/light appearance, reduced-motion support, optional flow animation.

## 3D themes and power paths

**Card and defaults → Power paths → Corner radius** adjusts all three bends. Choose 0 for sharp corners or 1–9 for rounded turns. The default of 5 matches v1.4.1. In YAML use `appearance.flow_radius`.

The default dark card, light option and classic dashes remain unchanged. No migration is required.

- **Card and defaults → Card settings → Theme** offers Ionstation, Dampværk, Isfjord, Kyoto, Miami 2086, Skovly, Månebase, Højspænding, Solsorbet and Blodmåne. The 40 rendered WebP icons are bundled with the card. Custom icons still take priority.
- **Card and defaults → Power paths** lets you select a shared effect or override solar, grid and home separately. Each has a track colour and an activity colour. Reset a colour to follow the theme. Only the base track remains at 5 W or below and when readings are unavailable.
- The effects are Laser, LED-strip, Neonrør, Kometer, Datapakker, Plasma, Togskinner, Morse, Lyskæde and Fotonstråler. Theme changes preserve these choices.
- Ten additional effects use reusable patterns: Nordlys, Ravglas, Iskrystal, Signal, Silkebånd, Perler, Kredsløb, Ekko, Lysbro and Stjernestøv. Classic remains the default. Choose a pattern under **Power paths** or set it per connection.
- In ThemePulse 1.6.5 or later, choose **Ydeevne → Brugerdefineret → EcoPulse** for a per-browser limit up to 120 FPS. Try 15 or 30 FPS on a tablet. The display and browser determine the actual frame rate. The patterns share a clock, keep their travel speed at lower rates and stop when hidden or idle.

## Visual editor

**Whole card size** provides live height and width sliders in pixels. Dragging width sets a fixed target capped by the available column. Automatic width keeps your height. The diagram and statistics scale together without stretching. Reset size restores automatic width, 460 px height and the original layout. Existing cards keep their layout until a slider is used.

Open **Card and defaults** to edit the card surface, panel fills, margins, padding, corners, text, icons and flow lines. Background opacity changes the fill only. Existing dashboards keep their current appearance without a configuration migration.

- Expand one of the three sensor groups to choose a sensor, or select **Edit** to set group defaults. Individual settings override group settings, which override card defaults. Use ↺ to restore the inherited or built-in value.
- Use the colour picker or a hex value. Numeric rules use the first matching inclusive range of the raw sensor reading, before grid inversion. Empty limits are open.
- The four device illustrations can use MDI icons, local paths under `/local/` or uploaded PNG, JPEG, GIF, SVG and WebP files up to 4 MB. A custom battery image replaces its integrated display. Prefer local paths for large files.
- Keep icon scales between 75% and 125%. Text offsets and custom font sizes can overlap on the fixed diagram. Check the preview after changing them.

## Configuration

Copy `ecopulse-card.js` to Home Assistant's `/config/www/` folder and add **`/local/ecopulse-card.js`** as a dashboard JavaScript resource (or add `direhawks/ecopulse` as a custom HACS repository in the Dashboard category and install EcoPulse). Then add a card of type `custom:ecopulse-card`. Select sensors and language in the visual editor.

```yaml
type: custom:ecopulse-card
language: da  # or en
theme: dark
width: auto  # or a number in pixels
height: 460
text_scale: 100  # percent, 75–125
icon_scale: 100  # percent, 75–125
entities:
  pv:
    entity: sensor.solar_power
  grid:
    entity: sensor.ecoflow_ac_input_power
    invert_state_values: true  # default: positive AC input means grid import
  battery:
    - entity: sensor.ecoflow_output_power
  home:
    entity: sensor.ecoflow_ac_output_power
sensors:
  battery_soc: sensor.battery_percentage_sensor
  price: sensor.electricity_price
  grid_status: sensor.ecoflow_grid_status
  charging_speed: number.ecoflow_ac_charging_speed
  backup_reserve: number.ecoflow_backup_reserve
  cell_temperature: sensor.ecoflow_cell_temperature
  charge_time: sensor.ecoflow_correct_charge_time
  discharge_time: sensor.ecoflow_correct_discharge_time
statistics:
  solar_today: sensor.solar_kwh_today
  solar_30d: sensor.solar_kwh_last_30_days
  grid_today: sensor.grid_kwh_today
  grid_30d: sensor.grid_kwh_last_30_days
```

Replace the example sensor IDs with your own; remove optional sensor lines entirely if unused. The kWh entities must already represent the relevant time periods; EcoPulse only displays their values.

For EcoFlow AC-input sensors reporting positive watts during import, keep grid inversion enabled (the default). Turn it off if your grid sensor already reports negative import and positive export. With automatic width, the card follows its Home Assistant column; height remains manual. Existing explicit heights are preserved; increase the height by around 40–60 px if more vertical space is desired. Start with about 430–460 px height when displaying all four statistics.

MIT License. EcoPulse is an independent Home Assistant card and is not affiliated with EcoFlow.

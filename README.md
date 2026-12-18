# EcoPulse

**A premium energy dashboard for Home Assistant.** Animated EcoFlow power paths, a battery display, and optional energy statistics in a fully user-sized Titanium card.

![EcoPulse Titanium preview](assets/ecopulse-preview.svg)

*Illustrative screenshot generated from the EcoPulse SVG renderer with example sensor readings. Live values come from your Home Assistant entities.*

## Features

- Solar → EcoFlow, grid ↔ EcoFlow, EcoFlow → home energy-flow visualization.
- EcoFlow battery display with optional SoC (%) sensor and a styled EcoFlow wordmark.
- Four optional **kWh sensors**: solar today / last 30 days, grid today / last 30 days. Unconfigured values and empty groups are hidden.
- **Fixed card width and height in pixels**. Internal graphics scale uniformly without distortion. Home Assistant's parent dashboard column can still constrain where a card is positioned.
- Danish / English labels, selectable in the Home Assistant visual editor.
- Dark/light appearance, reduced-motion support, optional flow animation.

## Configuration

Copy `ecopulse-card.js` to Home Assistant's `/config/www/` folder and add **`/local/ecopulse-card.js`** as a dashboard JavaScript resource (or install through HACS after the first release). Then add a card of type `custom:ecopulse-card`. Select sensors and language in the visual editor.

```yaml
type: custom:ecopulse-card
language: da  # or en
theme: dark
width: 760
height: 420
entities:
  pv:
    entity: sensor.total_solar_input
  grid:
    entity: sensor.sommerhus_ecoflow_ac_input_power
    invert_state_values: true
  battery:
    - entity: sensor.sommerhus_ecoflow_output_power
  home:
    entity: sensor.sommerhus_ecoflow_ac_output_power
sensors:
  battery_soc: sensor.YOUR_BATTERY_PERCENTAGE_SENSOR
  price: sensor.energi_data_service
  grid_status: sensor.ecoflow_grid_status
  charging_speed: number.sommerhus_ecoflow_ac_charging_speed
  backup_reserve: number.sommerhus_ecoflow_backup_reserve
  cell_temperature: sensor.ef_d30040_cell_temperature
  charge_time: sensor.ecoflow_correct_charge_time
  discharge_time: sensor.ecoflow_correct_discharge_time
statistics:
  solar_today: sensor.YOUR_SOLAR_KWH_TODAY
  solar_30d: sensor.YOUR_SOLAR_KWH_LAST_30_DAYS
  grid_today: sensor.YOUR_GRID_KWH_TODAY
  grid_30d: sensor.YOUR_GRID_KWH_LAST_30_DAYS
```

Replace the example sensor IDs with your own; remove optional sensor lines entirely if unused. The kWh entities must already represent the relevant time periods; EcoPulse only displays their values.

**Development status:** pre-release. Changes are staged for review before merging to `main`.

MIT License. EcoPulse is an independent Home Assistant card and is not affiliated with EcoFlow.

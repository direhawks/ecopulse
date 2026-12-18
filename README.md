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

Copy `ecopulse-card.js` to Home Assistant's `/config/www/` folder and add **`/local/ecopulse-card.js`** as a dashboard JavaScript resource (or add `direhawks/ecopulse` as a custom HACS repository in the Dashboard category and install EcoPulse). Then add a card of type `custom:ecopulse-card`. Select sensors and language in the visual editor.

```yaml
type: custom:ecopulse-card
language: da  # or en
theme: dark
width: 760
height: 420
entities:
  pv:
    entity: sensor.solar_power
  grid:
    entity: sensor.ecoflow_ac_input_power
    invert_state_values: true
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
  solar_30d: sensor.solar_kwh_last_30_DAYS
  grid_today: sensor.grid_kwh_today
  grid_30d: sensor.grid_kwh_last_30_DAYS
```

Replace the example sensor IDs with your own; remove optional sensor lines entirely if unused. The kWh entities must already represent the relevant time periods; EcoPulse only displays their values.

**Initial release:** v1.0.0 — live Home Assistant validation pending.

MIT License. EcoPulse is an independent Home Assistant card and is not affiliated with EcoFlow.

# homebridge-ha-zero

Zero-config **Home Assistant → Apple HomeKit** dynamic platform plugin for Homebridge.

## Features
- **Auto-discovers Home Assistant** on your local network (`127.0.0.1:8123`, `homeassistant.local:8123`, etc.) or connects to any custom URL
- **Auto-maps entities** to HomeKit: lights (brightness, color temperature, HS color), switches, input booleans, fans, thermostats, locks, covers/garage doors, sensors, binary sensors, and cameras
- **Smart filtering** hides noisy diagnostic/coil sensors by default
- **Room sync** from Home Assistant Areas
- **Homebridge UI support** via `config.schema.json` (no manual JSON editing required)

## Installation

### Via Homebridge UI
Search for **`homebridge-ha-zero`** in the Homebridge **Plugins** tab and click **Install**.

### Via Terminal
```bash
npm install homebridge-ha-zero
```
*(Or inside `/var/lib/homebridge` from GitHub: `npm install github:qwer8qaz8/homebridge-ha-zero`)*

## Configuration
1. In Home Assistant, open **Profile → Security → Long-Lived Access Tokens** and create a token.
2. Open **Home Assistant Auto-Bridge → Settings** in Homebridge, enter your Home Assistant URL (for example `http://192.168.86.36:8123`) and your Long-Lived Access Token, and restart Homebridge.

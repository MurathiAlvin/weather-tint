Weather & Tint
A Manifest V3 browser extension that displays live local weather via the Open-Meteo API and lets you apply persistent background tints to webpages.

Features
- Live local weather (temperature, feels-like, humidity, wind speed, and conditions) with °C / °F toggle
- Persistent color and unit settings via `chrome.storage.local`
- Deep-page CSS tinting and reset via `chrome.scripting`

Installation
- **Chrome / Brave / Edge:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select this folder.
- **Firefox:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `manifest.json`.

const tempEl = document.getElementById("weather-temp");
const descEl = document.getElementById("weather-desc");
const extraEl = document.getElementById("weather-extra");
const unitSelect = document.getElementById("unitSelect");
const colorPicker = document.getElementById("colorPicker");

const weatherCodes = {
  0: "Clear sky",
  1: "Mainly clear",
  2: "Partly cloudy",
  3: "Overcast",
  45: "Foggy",
  51: "Light drizzle",
  61: "Light rain",
  63: "Moderate rain",
  65: "Heavy rain",
  80: "Rain showers",
  95: "Thunderstorm"
};

let currentCoords = { lat: -1.0333, lon: 37.0693, label: "(Thika)" };
const appliedCssByTab = new Map();

function buildTintCss(hexColor) {
  return `
    html, body, main, article, section {
      background-color: ${hexColor} !important;
    }
  `;
}

async function fetchWeather(lat, lon, unit, label = "") {
  try {
    const unitParam = unit === "fahrenheit" ? "&temperature_unit=fahrenheit" : "";
    const symbol = unit === "fahrenheit" ? "°F" : "°C";
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m${unitParam}`;

    const res = await fetch(url);
    const data = await res.json();
    const current = data.current;

    const temp = current.temperature_2m;
    const feelsLike = current.apparent_temperature;
    const humidity = current.relative_humidity_2m;
    const wind = current.wind_speed_10m;
    const condition = weatherCodes[current.weather_code] || "Cloudy / Variable";

    tempEl.textContent = `${temp}${symbol}`;
    descEl.textContent = `${condition} • Wind ${wind} km/h ${label}`;
    extraEl.textContent = `Feels like ${feelsLike}${symbol} • Humidity ${humidity}%`;
  } catch (err) {
    tempEl.textContent = "Error";
    descEl.textContent = "Could not fetch weather.";
    extraEl.textContent = "";
  }
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id ? tab : null;
}

async function applyDeepTint(color) {
  const tab = await getActiveTab();
  if (!tab) return;

  const previousCss = appliedCssByTab.get(tab.id);
  if (previousCss) {
    await chrome.scripting.removeCSS({
      target: { tabId: tab.id },
      css: previousCss
    }).catch(() => {});
  }

  const nextCss = buildTintCss(color);
  await chrome.scripting.insertCSS({
    target: { tabId: tab.id },
    css: nextCss
  });
  appliedCssByTab.set(tab.id, nextCss);

  await chrome.storage.local.set({ savedColor: color });
}

async function resetDeepTint() {
  const tab = await getActiveTab();
  if (!tab) return;

  const previousCss = appliedCssByTab.get(tab.id);
  if (previousCss) {
    await chrome.scripting.removeCSS({
      target: { tabId: tab.id },
      css: previousCss
    }).catch(() => {});
    appliedCssByTab.delete(tab.id);
  }
}

// Load saved preferences first, then fetch weather
chrome.storage.local.get(["savedColor", "tempUnit"], (saved) => {
  if (saved.savedColor) {
    colorPicker.value = saved.savedColor;
  }
  const unit = saved.tempUnit || "celsius";
  unitSelect.value = unit;

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      currentCoords = {
        lat: pos.coords.latitude,
        lon: pos.coords.longitude,
        label: ""
      };
      fetchWeather(currentCoords.lat, currentCoords.lon, unitSelect.value, currentCoords.label);
    },
    () => {
      fetchWeather(currentCoords.lat, currentCoords.lon, unitSelect.value, currentCoords.label);
    },
    { timeout: 5000 }
  );
});

unitSelect.addEventListener("change", async () => {
  const unit = unitSelect.value;
  await chrome.storage.local.set({ tempUnit: unit });
  fetchWeather(currentCoords.lat, currentCoords.lon, unit, currentCoords.label);
});

document.querySelectorAll(".swatch").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const color = btn.dataset.color;
    colorPicker.value = color;
    await applyDeepTint(color);
  });
});

document.getElementById("applyBtn").addEventListener("click", async () => {
  await applyDeepTint(colorPicker.value);
});

document.getElementById("resetBtn").addEventListener("click", async () => {
  await resetDeepTint();
});
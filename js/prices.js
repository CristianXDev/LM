const CACHE_KEY = "dolar_data_cache";
const CACHE_TIME = 10 * 60 * 1000; // 10 minutos en milisegundos

function formatVE(value, decimals = 2) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "0,00";
  return new Intl.NumberFormat("es-VE", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

// Fetch exchange rate data and cache
async function fetchData() {
  const cached = localStorage.getItem(CACHE_KEY);
  const now = Date.now();

  if (cached) {
    try {
      const parsedCache = JSON.parse(cached);
      if (now - parsedCache.timestamp < CACHE_TIME && parsedCache.data) {
        renderUI(parsedCache.data);
        return;
      }
    } catch {
      localStorage.removeItem(CACHE_KEY);
    }
  }

  try {
    const urls = [
      "https://ve.dolarapi.com/v1/dolares/oficial",
      "https://ve.dolarapi.com/v1/dolares/paralelo",
      "https://ve.dolarapi.com/v1/euros/oficial",
      "https://ve.dolarapi.com/v1/euros/paralelo",
    ];

    const [uOfi, uPara, eOfi, ePara] = await Promise.all(
      urls.map((url) => fetch(url).then((res) => res.json()))
    );

    const allData = { uOfi, uPara, eOfi, ePara };

    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({
        timestamp: now,
        data: allData,
      })
    );

    renderUI(allData);
  } catch (error) {
    console.error("Error al obtener datos:", error);
  }
}

// Render UI with rates
function renderUI(data) {
  updateElement("usd-oficial", data.uOfi);
  updateElement("usd-paralelo", data.uPara);
  updateElement("eur-oficial", data.eOfi);
  updateElement("eur-paralelo", data.ePara);
}

// Update a single element with value and trend
function updateElement(id, info) {
  const valEl = document.getElementById(id);
  const trendContainer = document.getElementById(`trend-${id}`);

  if (valEl && info && typeof info.promedio === "number") {
    valEl.textContent = `${formatVE(info.promedio)} Bs`;

    if (trendContainer) {
      const textSpan = trendContainer.querySelector(".mono");
      trendContainer.classList.remove("trend-up", "trend-down", "trend-neutral");

      if (info.cambio > 0) {
        trendContainer.classList.add("trend-up");
        textSpan.innerHTML = `<i class='bx bx-trending-up'></i> ${Math.abs(info.porcentaje)}%`;
      } else if (info.cambio < 0) {
        trendContainer.classList.add("trend-down");
        textSpan.innerHTML = `<i class='bx bx-trending-down'></i> ${Math.abs(info.porcentaje)}%`;
      } else {
        trendContainer.classList.add("trend-neutral");
        textSpan.textContent = "Estable";
      }
    }
  }
}

document.addEventListener("DOMContentLoaded", fetchData);

// calculator.js — Calculadora de conversión LiveMonitor
(function () {
  const CACHE_KEY = "dolar_data_cache";
  const CACHE_TIME = 10 * 60 * 1000;

  const CURRENCY_META = {
    uOfi: { label: "Dólar BCV", symbol: "$", code: "USD" },
    uPara: { label: "Dólar Paralelo", symbol: "$", code: "USD" },
    eOfi: { label: "Euro BCV", symbol: "€", code: "EUR" },
    ePara: { label: "Euro Paralelo", symbol: "€", code: "EUR" },
  };

  let rates = null;
  let lastUpdated = null;
  let activeKey = "uOfi";
  let lastEdited = "foreign"; // "foreign" | "bs"

  const elSelect = document.getElementById("calcCurrencySelect");
  const elSymbol = document.getElementById("calcForeignSymbol");
  const elForeignInput = document.getElementById("calcForeignInput");
  const elBsInput = document.getElementById("calcBsInput");
  const elResetBtn = document.getElementById("calcResetBtn");
  const elForeignBackspace = document.getElementById("calcForeignBackspace");
  const elBsBackspace = document.getElementById("calcBsBackspace");
  const elForeignCopy = document.getElementById("calcForeignCopy");
  const elBsCopy = document.getElementById("calcBsCopy");
  const elStatusBar = document.getElementById("calcStatusBar");

  const eqElements = {
    uOfi: document.getElementById("eq-uOfi"),
    uPara: document.getElementById("eq-uPara"),
    eOfi: document.getElementById("eq-eOfi"),
    ePara: document.getElementById("eq-ePara"),
  };

  function formatNumber(value, decimals = 2) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "0,00";
    return new Intl.NumberFormat("es-VE", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }

  function parseInput(raw) {
    if (!raw) return 0;
    let s = String(raw).trim().replace(/[^\d.,]/g, "");
    if (!s) return 0;

    const hasDot = s.includes(".");
    const hasComma = s.includes(",");

    if (hasDot && hasComma) {
      if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else {
        s = s.replace(/,/g, "");
      }
    } else if (hasDot) {
      if (/^\d{1,3}(\.\d{3})+$/.test(s)) {
        s = s.replace(/\./g, "");
      }
    } else if (hasComma) {
      if (/^\d{1,3}(,\d{3})+$/.test(s)) {
        s = s.replace(/,/g, "");
      } else {
        s = s.replace(",", ".");
      }
    }

    const n = parseFloat(s);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  async function loadRates() {
    const now = Date.now();
    const cached = localStorage.getItem(CACHE_KEY);

    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (now - parsed.timestamp < CACHE_TIME && parsed.data) {
          rates = parsed.data;
          lastUpdated = parsed.timestamp;
          onRatesReady();
          return;
        }
      } catch {
        localStorage.removeItem(CACHE_KEY);
      }
    }

    try {
      if (elStatusBar) {
        elStatusBar.textContent = "Actualizando tasas...";
      }

      const urls = [
        "https://ve.dolarapi.com/v1/dolares/oficial",
        "https://ve.dolarapi.com/v1/dolares/paralelo",
        "https://ve.dolarapi.com/v1/euros/oficial",
        "https://ve.dolarapi.com/v1/euros/paralelo",
      ];

      const [uOfi, uPara, eOfi, ePara] = await Promise.all(
        urls.map((url) => fetch(url).then((res) => res.json()))
      );

      rates = { uOfi, uPara, eOfi, ePara };
      lastUpdated = now;

      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ timestamp: now, data: rates })
      );

      onRatesReady();
    } catch (error) {
      console.error("Error cargando tasas en calculadora:", error);
      if (elStatusBar) {
        elStatusBar.textContent = "Error al obtener tasas. Recarga para reintentar.";
      }
    }
  }

  function getRateValue(key) {
    return rates?.[key]?.promedio || 0;
  }

  function onRatesReady() {
    recalculate("foreign");
    updateStatusBar();
  }

  function updateStatusBar(customMessage) {
    if (!elStatusBar) return;
    if (customMessage) {
      elStatusBar.textContent = customMessage;
      return;
    }

    const rate = getRateValue(activeKey);
    const meta = CURRENCY_META[activeKey];
    if (!rate) {
      elStatusBar.textContent = "— —";
      return;
    }

    const timeStr = lastUpdated
      ? new Date(lastUpdated).toLocaleTimeString("es-VE", {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "";

    elStatusBar.textContent = `1 ${meta.code} (${meta.label}) = ${formatNumber(rate)} Bs${timeStr ? ` · Act. ${timeStr}` : ""}`;
  }

  function updateEquivalencies(bsAmount) {
    Object.keys(CURRENCY_META).forEach((key) => {
      const el = eqElements[key];
      const rate = getRateValue(key);
      if (!el) return;
      if (!rate || bsAmount === 0) {
        el.textContent = `0,00 ${CURRENCY_META[key].symbol}`;
      } else {
        const converted = bsAmount / rate;
        el.textContent = `${formatNumber(converted)} ${CURRENCY_META[key].symbol}`;
      }
    });
  }

  function recalculate(source = lastEdited) {
    if (!rates) return;
    lastEdited = source;

    const activeRate = getRateValue(activeKey);
    if (!activeRate) return;

    let bsAmount = 0;

    if (source === "foreign") {
      const foreignAmount = parseInput(elForeignInput?.value || "0");
      bsAmount = foreignAmount * activeRate;
      if (elBsInput) {
        elBsInput.value = foreignAmount === 0 && !elForeignInput?.value ? "" : formatNumber(bsAmount);
      }
    } else {
      bsAmount = parseInput(elBsInput?.value || "0");
      const foreignAmount = bsAmount / activeRate;
      if (elForeignInput) {
        elForeignInput.value = bsAmount === 0 && !elBsInput?.value ? "" : formatNumber(foreignAmount);
      }
    }

    updateEquivalencies(bsAmount);
    updateStatusBar();
  }

  function setCurrency(key) {
    if (!CURRENCY_META[key]) return;
    activeKey = key;
    if (elSymbol) {
      elSymbol.textContent = CURRENCY_META[key].symbol;
    }
    if (elSelect && elSelect.value !== key) {
      elSelect.value = key;
    }
    recalculate(lastEdited);
  }

  function handleBackspace(inputEl, source) {
    if (!inputEl) return;
    const current = inputEl.value.trim();
    if (!current) return;
    const next = current.slice(0, -1);
    inputEl.value = next;
    recalculate(source);
    inputEl.focus();
  }

  async function handleCopy(text, btn) {
    const clean = (text || "").trim();
    if (!clean) return;
    try {
      await navigator.clipboard.writeText(clean);
      if (btn) {
        const icon = btn.querySelector("i");
        const prevClass = icon?.className;
        if (icon) icon.className = "bx bx-check";
        btn.classList.add("copied");
        setTimeout(() => {
          if (icon && prevClass) icon.className = prevClass;
          btn.classList.remove("copied");
        }, 1200);
      }
      updateStatusBar(`Copiado: ${clean}`);
      setTimeout(() => updateStatusBar(), 1800);
    } catch {
      updateStatusBar("No se pudo copiar al portapapeles");
      setTimeout(() => updateStatusBar(), 1800);
    }
  }

  function resetCalculator() {
    if (elForeignInput) elForeignInput.value = "1,00";
    recalculate("foreign");
    updateStatusBar("Calculadora reiniciada");
    setTimeout(() => updateStatusBar(), 1500);
  }

  function bindEvents() {
    elSelect?.addEventListener("change", (e) => {
      setCurrency(e.target.value);
    });

    elForeignInput?.addEventListener("input", () => {
      recalculate("foreign");
    });

    elBsInput?.addEventListener("input", () => {
      recalculate("bs");
    });

    elForeignInput?.addEventListener("blur", () => {
      const val = parseInput(elForeignInput.value);
      elForeignInput.value = val ? formatNumber(val) : "0,00";
    });

    elBsInput?.addEventListener("blur", () => {
      const val = parseInput(elBsInput.value);
      elBsInput.value = val ? formatNumber(val) : "0,00";
    });

    elResetBtn?.addEventListener("click", resetCalculator);
    elForeignBackspace?.addEventListener("click", () =>
      handleBackspace(elForeignInput, "foreign")
    );
    elBsBackspace?.addEventListener("click", () =>
      handleBackspace(elBsInput, "bs")
    );

    elForeignCopy?.addEventListener("click", () =>
      handleCopy(
        `${elForeignInput?.value || "0,00"} ${CURRENCY_META[activeKey].symbol}`,
        elForeignCopy
      )
    );
    elBsCopy?.addEventListener("click", () =>
      handleCopy(`${elBsInput?.value || "0,00"} Bs`, elBsCopy)
    );

    document.querySelectorAll(".eq-row[data-eq-key]").forEach((row) => {
      row.addEventListener("click", () => {
        const key = row.getAttribute("data-eq-key");
        const val = eqElements[key]?.textContent || "";
        if (val) handleCopy(val);
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!elForeignInput || !elBsInput) return;
    bindEvents();
    loadRates();
  });
})();

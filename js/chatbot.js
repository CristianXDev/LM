class LiveMonitorChatbot {
  constructor() {
    this.isOpen = false;
    this.isRecording = false;
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.exchangeRates = null;

    this.conversationHistory = [];
    this.maxHistory = 10;

    this.currentMimeType = "";
    this.recordStartTime = 0;

    this.init();
  }

  init() {
    if (!document.getElementById("chatbotToggle")) return;
    this.bindEvents();
    this.loadExchangeRates();
    this.loadHistory();
    this.addWelcomeMessage();
  }

  bindEvents() {
    document
      .getElementById("chatbotToggle")
      ?.addEventListener("click", () => this.toggleChat());
    document
      .getElementById("chatbotClose")
      ?.addEventListener("click", () => this.closeChat());
    document
      .getElementById("chatbotClear")
      ?.addEventListener("click", () => this.clearChat());
    document
      .getElementById("chatbotSend")
      ?.addEventListener("click", () => this.sendMessage());
    document
      .getElementById("chatbotInput")
      ?.addEventListener("keypress", (e) => {
        if (e.key === "Enter") this.sendMessage();
      });
    document
      .getElementById("chatbotAudio")
      ?.addEventListener("click", () => this.toggleRecording());

    document.querySelectorAll(".chatbot-chip").forEach((chip) => {
      chip.addEventListener("click", () => {
        const prompt = chip.getAttribute("data-prompt");
        if (!prompt) return;
        const input = document.getElementById("chatbotInput");
        if (input) {
          input.value = prompt;
          this.sendMessage();
        }
      });
    });
  }

  toggleChat() {
    this.isOpen = !this.isOpen;
    const container = document.querySelector(".chatbot-container");
    if (!container) return;
    if (this.isOpen) {
      container.classList.add("chat-open");
      setTimeout(() => {
        document.getElementById("chatbotInput")?.focus();
      }, 250);
    } else {
      container.classList.remove("chat-open");
    }
  }

  closeChat() {
    this.isOpen = false;
    document.querySelector(".chatbot-container")?.classList.remove("chat-open");
  }

  clearChat() {
    this.conversationHistory = [];
    localStorage.removeItem("chatbot_history");
    const messagesContainer = document.getElementById("chatbotMessages");
    if (messagesContainer) {
      messagesContainer.innerHTML = "";
    }
    this.addMessage(
      "Conversación reiniciada. ¿En qué tasa o conversión te puedo ayudar?",
      "bot"
    );
  }

  formatNumber(value, decimals = 2) {
    if (typeof value !== "number" || !Number.isFinite(value)) return "0,00";
    return new Intl.NumberFormat("es-VE", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  }

  parseLocaleNumber(raw) {
    if (!raw) return NaN;
    let s = String(raw).trim().replace(/\s+/g, "");

    const hasDot = s.includes(".");
    const hasComma = s.includes(",");

    if (hasDot && hasComma) {
      // El último separador determina el decimal (1.000,50 vs 1,000.50)
      if (s.lastIndexOf(",") > s.lastIndexOf(".")) {
        s = s.replace(/\./g, "").replace(",", ".");
      } else {
        s = s.replace(/,/g, "");
      }
    } else if (hasDot) {
      // Si es patrón de miles (ej: 1.000 o 12.500.000), quitar los puntos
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

    return parseFloat(s);
  }

  normalizeText(text) {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();
  }

  async loadExchangeRates() {
    const CACHE_KEY = "dolar_data_cache";
    const cached = localStorage.getItem(CACHE_KEY);
    const now = Date.now();

    if (cached) {
      try {
        const parsedCache = JSON.parse(cached);
        if (now - parsedCache.timestamp < 10 * 60 * 1000 && parsedCache.data) {
          this.exchangeRates = parsedCache.data;
          return;
        }
      } catch (e) {
        console.warn("Cache inválido en chatbot, recargando...");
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

      this.exchangeRates = { uOfi, uPara, eOfi, ePara };

      localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({
          timestamp: now,
          data: this.exchangeRates,
        })
      );
    } catch (error) {
      console.error("Error loading exchange rates:", error);
    }
  }

  getRatesContext() {
    if (!this.exchangeRates) return "No hay datos de tasas disponibles.";

    const { uOfi, uPara, eOfi, ePara } = this.exchangeRates;

    return [
      "TASAS ACTUALES (VES por unidad):",
      `- Dólar Oficial (BCV): ${uOfi?.promedio ? this.formatNumber(uOfi.promedio) : "N/A"} Bs`,
      `- Dólar Paralelo: ${uPara?.promedio ? this.formatNumber(uPara.promedio) : "N/A"} Bs`,
      `- Euro Oficial (BCV): ${eOfi?.promedio ? this.formatNumber(eOfi.promedio) : "N/A"} Bs`,
      `- Euro Paralelo: ${ePara?.promedio ? this.formatNumber(ePara.promedio) : "N/A"} Bs`,
    ].join("\n");
  }

  saveHistory() {
    localStorage.setItem(
      "chatbot_history",
      JSON.stringify(this.conversationHistory.slice(-this.maxHistory))
    );
  }

  loadHistory() {
    const saved = localStorage.getItem("chatbot_history");
    if (saved) {
      try {
        this.conversationHistory = JSON.parse(saved);
      } catch {
        this.conversationHistory = [];
      }
    }
  }

  addToHistory(role, content) {
    this.conversationHistory.push({ role, content });
    this.saveHistory();
  }

  isDirectConversionQuery(message) {
    const norm = this.normalizeText(message);
    const hasNumber = /\d/.test(norm);
    const hasCurrency =
      /\b(bs|ves|bolivar|bolivares|usd|dolar|dolares|eur|euro|euros|bcv|oficial|paralelo)\b|\$|€/.test(
        norm
      );
    return hasNumber && hasCurrency;
  }

  async sendMessage() {
    const input = document.getElementById("chatbotInput");
    if (!input) return;
    const message = input.value.trim();

    if (!message) return;

    this.addMessage(message, "user");
    this.addToHistory("user", message);
    input.value = "";

    if (!this.exchangeRates) {
      await this.loadExchangeRates();
    }

    // Para conversiones numéricas exactas, respondemos con cálculo preciso local
    // (evita errores de dirección Bs -> USD/EUR y garantiza formato 1.000,00)
    if (this.isDirectConversionQuery(message)) {
      const localResult = this.calculateConversion(message);
      if (localResult && !localResult.startsWith("¿")) {
        this.addMessage(localResult, "bot");
        this.addToHistory("assistant", localResult);
        return;
      }
    }

    this.showTypingIndicator();

    try {
      const response = await this.getGroqResponse(message);
      this.hideTypingIndicator();
      this.addMessage(response, "bot");
      this.addToHistory("assistant", response);
    } catch (error) {
      this.hideTypingIndicator();
      const fallbackResponse = this.calculateConversion(message);
      this.addMessage(fallbackResponse, "bot");
      this.addToHistory("assistant", fallbackResponse);
    }
  }

  async getGroqResponse(userMessage) {
    const ratesContext = this.getRatesContext();

    const systemPrompt = `Eres el asistente financiero de LiveMonitor, especializado en tasas de cambio de Venezuela.

${ratesContext}

REGLAS OBLIGATORIAS:
- Responde de forma concisa y profesional (máximo 3 líneas).
- Formato numérico venezolano: usa PUNTO para miles y COMA para decimales (ej: 1.000,00 Bs).
- Para convertir de USD o EUR a Bolívares (Bs): MULTIPLICA el monto por la tasa.
- Para convertir de Bolívares (Bs) a USD o EUR: DIVIDE el monto entre la tasa.
- Indica siempre la tasa utilizada (Oficial BCV o Paralelo).
- Si la pregunta es ambigua, pide aclaración breve.`;

    const messages = [
      { role: "system", content: systemPrompt },
      ...this.conversationHistory.slice(-6),
      { role: "user", content: userMessage },
    ];

    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages }),
    });

    if (!response.ok) throw new Error("API request failed");

    const data = await response.json();
    return data.reply || "No pude generar una respuesta.";
  }

  calculateConversion(message) {
    if (!this.exchangeRates) {
      return "Sin datos de tasas disponibles. Intenta de nuevo en unos segundos.";
    }

    const { uOfi, uPara, eOfi, ePara } = this.exchangeRates;
    const rates = {
      dolarOficial: uOfi?.promedio || 0,
      dolarParalelo: uPara?.promedio || 0,
      euroOficial: eOfi?.promedio || 0,
      euroParalelo: ePara?.promedio || 0,
    };

    const norm = this.normalizeText(message);

    const isOficial = /\b(oficial|bcv)\b/.test(norm);
    const isParalelo = /\b(paralelo|monitor|calle|mercado)\b/.test(norm);

    const amountMatch = norm.match(/(\d+(?:[.,]\d+)*)/);

    // Consultas de valor sin monto
    if (!amountMatch) {
      if (/\b(dolar|usd)\b|\$/.test(norm)) {
        if (isOficial)
          return `Dólar Oficial (BCV): ${this.formatNumber(rates.dolarOficial)} Bs`;
        if (isParalelo)
          return `Dólar Paralelo: ${this.formatNumber(rates.dolarParalelo)} Bs`;
        return `USD Oficial: ${this.formatNumber(rates.dolarOficial)} Bs\nUSD Paralelo: ${this.formatNumber(rates.dolarParalelo)} Bs`;
      }
      if (/\b(euro|eur)\b|€/.test(norm)) {
        if (isOficial)
          return `Euro Oficial (BCV): ${this.formatNumber(rates.euroOficial)} Bs`;
        if (isParalelo)
          return `Euro Paralelo: ${this.formatNumber(rates.euroParalelo)} Bs`;
        return `EUR Oficial: ${this.formatNumber(rates.euroOficial)} Bs\nEUR Paralelo: ${this.formatNumber(rates.euroParalelo)} Bs`;
      }
      if (/(tasa|tasas|precio|valor|hoy|actual|cuanto)/.test(norm)) {
        return [
          `USD Oficial: ${this.formatNumber(rates.dolarOficial)} Bs`,
          `USD Paralelo: ${this.formatNumber(rates.dolarParalelo)} Bs`,
          `EUR Oficial: ${this.formatNumber(rates.euroOficial)} Bs`,
          `EUR Paralelo: ${this.formatNumber(rates.euroParalelo)} Bs`,
        ].join("\n");
      }
      return "Indica un monto y moneda. Ej: '1.000 Bs a dólares' o '10 USD a Bs oficial'.";
    }

    const amount = this.parseLocaleNumber(amountMatch[1]);
    if (isNaN(amount) || amount < 0) {
      return "No pude interpretar el monto. Ej: '1.000 Bs a dólares'.";
    }

    const formattedAmount = this.formatNumber(amount);

    const bsRegex = /\b(bs\.?|bss\.?|ves|bolivar|bolivares)\b/;
    const usdRegex = /\b(dolar|dolares|usd|dollar|dollars)\b|\$/;
    const eurRegex = /\b(euro|euros|eur)\b|€/;

    // Patrones explícitos de dirección ("X <origen> a/en <destino>")
    const hasToBs =
      /\b(a|en|para)\s+(bs\.?|bss\.?|ves|bolivar|bolivares)\b/.test(norm);
    const hasToUsd =
      /\b(a|en|para)\s+(un\s+|los\s+)?(dolar|dolares|usd|\$)/.test(norm);
    const hasToEur =
      /\b(a|en|para)\s+(un\s+|los\s+)?(euro|euros|eur|€)/.test(norm);

    const hasBsFirst =
      new RegExp(
        `${amountMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*(bs\\.?|bss\\.?|ves|bolivar|bolivares)\\b`
      ).test(norm) ||
      /\b(de|desde)\s+(bs\.?|bss\.?|ves|bolivar|bolivares)\b/.test(norm);

    const hasUsdFirst =
      new RegExp(
        `(\\$\\s*)?${amountMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*(dolar|dolares|usd|\\$)`
      ).test(norm) ||
      /\$\s*\d/.test(norm) ||
      /\b(de|desde)\s+(dolar|dolares|usd)\b/.test(norm);

    const hasEurFirst =
      new RegExp(
        `(€\\s*)?${amountMatch[1].replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*(euro|euros|eur|€)`
      ).test(norm) ||
      /€\s*\d/.test(norm) ||
      /\b(de|desde)\s+(euro|euros|eur)\b/.test(norm);

    const hasBs = bsRegex.test(norm);
    const hasUsd = usdRegex.test(norm);
    const hasEur = eurRegex.test(norm);

    // 1. Conversión DESDE Bolívares hacia USD o EUR
    if (
      hasBsFirst ||
      (hasBs && (hasToUsd || hasToEur)) ||
      (hasBs && !hasToBs && !hasUsdFirst && !hasEurFirst)
    ) {
      const targetEur = hasToEur || (hasEur && !hasUsd);
      const targetUsd = hasToUsd || (hasUsd && !hasEur);

      if (targetEur && !targetUsd) {
        if (isOficial) {
          return `${formattedAmount} Bs = ${this.formatNumber(amount / rates.euroOficial)} € (Euro Oficial)`;
        }
        if (isParalelo) {
          return `${formattedAmount} Bs = ${this.formatNumber(amount / rates.euroParalelo)} € (Euro Paralelo)`;
        }
        return [
          `${formattedAmount} Bs equivalen a:`,
          `• ${this.formatNumber(amount / rates.euroOficial)} € (Oficial)`,
          `• ${this.formatNumber(amount / rates.euroParalelo)} € (Paralelo)`,
        ].join("\n");
      }

      if (targetUsd && !targetEur) {
        if (isOficial) {
          return `${formattedAmount} Bs = ${this.formatNumber(amount / rates.dolarOficial)} $ (Dólar Oficial)`;
        }
        if (isParalelo) {
          return `${formattedAmount} Bs = ${this.formatNumber(amount / rates.dolarParalelo)} $ (Dólar Paralelo)`;
        }
        return [
          `${formattedAmount} Bs equivalen a:`,
          `• ${this.formatNumber(amount / rates.dolarOficial)} $ (Oficial)`,
          `• ${this.formatNumber(amount / rates.dolarParalelo)} $ (Paralelo)`,
        ].join("\n");
      }

      // Si solo dijo "1.000 Bs" o "1.000 bs a monedas", mostrar todas
      if (isOficial) {
        return [
          `${formattedAmount} Bs (Tasa Oficial):`,
          `• ${this.formatNumber(amount / rates.dolarOficial)} USD`,
          `• ${this.formatNumber(amount / rates.euroOficial)} EUR`,
        ].join("\n");
      }
      if (isParalelo) {
        return [
          `${formattedAmount} Bs (Tasa Paralelo):`,
          `• ${this.formatNumber(amount / rates.dolarParalelo)} USD`,
          `• ${this.formatNumber(amount / rates.euroParalelo)} EUR`,
        ].join("\n");
      }
      return [
        `${formattedAmount} Bs equivalen a:`,
        `• USD Oficial: ${this.formatNumber(amount / rates.dolarOficial)} $`,
        `• USD Paralelo: ${this.formatNumber(amount / rates.dolarParalelo)} $`,
        `• EUR Oficial: ${this.formatNumber(amount / rates.euroOficial)} €`,
        `• EUR Paralelo: ${this.formatNumber(amount / rates.euroParalelo)} €`,
      ].join("\n");
    }

    // 2. Conversión cruzada USD -> EUR
    if (hasUsdFirst && hasToEur) {
      const rateUsd = isParalelo ? rates.dolarParalelo : rates.dolarOficial;
      const rateEur = isParalelo ? rates.euroParalelo : rates.euroOficial;
      const label = isParalelo ? "Paralelo" : "Oficial";
      const bsVal = amount * rateUsd;
      return `${formattedAmount} USD = ${this.formatNumber(bsVal / rateEur)} EUR (${label})`;
    }

    // 3. Conversión cruzada EUR -> USD
    if (hasEurFirst && hasToUsd) {
      const rateUsd = isParalelo ? rates.dolarParalelo : rates.dolarOficial;
      const rateEur = isParalelo ? rates.euroParalelo : rates.euroOficial;
      const label = isParalelo ? "Paralelo" : "Oficial";
      const bsVal = amount * rateEur;
      return `${formattedAmount} EUR = ${this.formatNumber(bsVal / rateUsd)} USD (${label})`;
    }

    // 4. Conversión DESDE Euro hacia Bolívares
    if (hasEur && !hasUsd) {
      if (isOficial) {
        return `${formattedAmount} EUR = ${this.formatNumber(amount * rates.euroOficial)} Bs (Oficial)`;
      }
      if (isParalelo) {
        return `${formattedAmount} EUR = ${this.formatNumber(amount * rates.euroParalelo)} Bs (Paralelo)`;
      }
      return [
        `${formattedAmount} EUR equivalen a:`,
        `• ${this.formatNumber(amount * rates.euroOficial)} Bs (Oficial)`,
        `• ${this.formatNumber(amount * rates.euroParalelo)} Bs (Paralelo)`,
      ].join("\n");
    }

    // 5. Conversión DESDE Dólar hacia Bolívares (default)
    if (isOficial) {
      return `${formattedAmount} USD = ${this.formatNumber(amount * rates.dolarOficial)} Bs (Oficial)`;
    }
    if (isParalelo) {
      return `${formattedAmount} USD = ${this.formatNumber(amount * rates.dolarParalelo)} Bs (Paralelo)`;
    }
    return [
      `${formattedAmount} USD equivalen a:`,
      `• ${this.formatNumber(amount * rates.dolarOficial)} Bs (Oficial)`,
      `• ${this.formatNumber(amount * rates.dolarParalelo)} Bs (Paralelo)`,
    ].join("\n");
  }

  showTypingIndicator() {
    const messagesContainer = document.getElementById("chatbotMessages");
    if (!messagesContainer) return;
    this.hideTypingIndicator();
    const indicator = document.createElement("div");
    indicator.className = "message message-bot typing-indicator";
    indicator.id = "typingIndicator";
    indicator.innerHTML = "<span></span><span></span><span></span>";
    messagesContainer.appendChild(indicator);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  hideTypingIndicator() {
    const indicator = document.getElementById("typingIndicator");
    if (indicator) indicator.remove();
  }

  addMessage(text, sender) {
    const messagesContainer = document.getElementById("chatbotMessages");
    if (!messagesContainer) return;
    const messageDiv = document.createElement("div");
    messageDiv.className = `message message-${sender}`;
    messageDiv.textContent = text;

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  addAudioMessage(audioBlob, duration) {
    const messagesContainer = document.getElementById("chatbotMessages");
    if (!messagesContainer) return;
    const messageDiv = document.createElement("div");
    messageDiv.className = "message message-user message-audio-wrapper";

    const audioContainer = document.createElement("div");
    audioContainer.className = "audio-message";

    const icon = document.createElement("i");
    icon.className = "bx bx-microphone audio-icon";

    const audio = document.createElement("audio");
    audio.controls = true;
    audio.src = URL.createObjectURL(audioBlob);

    const durationSpan = document.createElement("span");
    durationSpan.className = "audio-duration";
    durationSpan.textContent = this.formatDuration(duration);

    audioContainer.appendChild(icon);
    audioContainer.appendChild(audio);
    audioContainer.appendChild(durationSpan);
    messageDiv.appendChild(audioContainer);

    messagesContainer.appendChild(messageDiv);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  addWelcomeMessage() {
    const messagesContainer = document.getElementById("chatbotMessages");
    if (!messagesContainer) return;
    if (messagesContainer.children.length > 0) return;

    this.addMessage(
      "Hola, soy el asistente de LiveMonitor. Pregúntame por las tasas actuales o convierte entre Bs, USD y EUR.",
      "bot"
    );
  }

  getSupportedMimeType() {
    const types = [
      "audio/webm;codecs=opus",
      "audio/mp4",
      "audio/ogg;codecs=opus",
      "audio/webm",
    ];
    return types.find((type) => MediaRecorder.isTypeSupported(type)) || "";
  }

  async toggleRecording() {
    const audioBtn = document.getElementById("chatbotAudio");
    const indicator = document.getElementById("recordingIndicator");

    if (!this.isRecording) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
        });

        this.currentMimeType = this.getSupportedMimeType();
        const options = this.currentMimeType
          ? { mimeType: this.currentMimeType }
          : undefined;
        this.mediaRecorder = new MediaRecorder(stream, options);
        this.audioChunks = [];

        this.mediaRecorder.ondataavailable = (event) => {
          this.audioChunks.push(event.data);
        };

        this.mediaRecorder.onstop = async () => {
          const durationSeconds = (Date.now() - this.recordStartTime) / 1000;

          const audioBlob = new Blob(this.audioChunks, {
            type: this.currentMimeType || "audio/webm",
          });
          const fileExtension = this.currentMimeType.includes("mp4")
            ? "m4a"
            : "webm";

          this.addAudioMessage(audioBlob, durationSeconds);

          this.showTypingIndicator();
          try {
            const transcription = await this.transcribeAudio(
              audioBlob,
              fileExtension
            );
            this.hideTypingIndicator();
            this.addMessage(transcription, "user");
            this.addToHistory("user", transcription);

            if (this.isDirectConversionQuery(transcription)) {
              const localResult = this.calculateConversion(transcription);
              this.addMessage(localResult, "bot");
              this.addToHistory("assistant", localResult);
            } else {
              this.showTypingIndicator();
              const response = await this.getGroqResponse(transcription);
              this.hideTypingIndicator();
              this.addMessage(response, "bot");
              this.addToHistory("assistant", response);
            }
          } catch (error) {
            console.error("Fallo en el flujo de voz:", error);
            this.hideTypingIndicator();
            this.addMessage(
              "No se pudo procesar el audio. Intenta de nuevo o escribe tu consulta.",
              "bot"
            );
          }

          stream.getTracks().forEach((track) => track.stop());
        };

        this.mediaRecorder.start();
        this.recordStartTime = Date.now();

        this.isRecording = true;
        audioBtn?.classList.add("recording");
        indicator?.classList.add("active");
      } catch (error) {
        console.error("Error accessing microphone:", error);
        this.addMessage(
          "No se pudo acceder al micrófono. Verifica los permisos del navegador.",
          "bot"
        );
      }
    } else {
      this.mediaRecorder?.stop();
      this.isRecording = false;
      audioBtn?.classList.remove("recording");
      indicator?.classList.remove("active");
    }
  }

  async transcribeAudio(audioBlob, fileExtension = "webm") {
    const formData = new FormData();
    formData.append("file", audioBlob, `audio.${fileExtension}`);
    formData.append("model", "whisper-large-v3");
    formData.append("language", "es");
    formData.append("temperature", "0.0");

    const response = await fetch("/api/transcribe", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || "Transcription failed");
    }

    const data = await response.json();
    return data.text || "No se pudo transcribir el audio.";
  }

  formatDuration(seconds) {
    if (isNaN(seconds) || seconds < 0) seconds = 0;
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }
}

document.addEventListener("DOMContentLoaded", () => {
  new LiveMonitorChatbot();
});

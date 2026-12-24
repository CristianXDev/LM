# LiveMonitor (LM)

Aplicación web de seguimiento financiero en tiempo real para consultar las tasas de cambio del **Dólar (USD)** y **Euro (EUR)** frente al **Bolívar (VES)** —tanto oficial (BCV) como paralelo— con un asistente de IA integrado por texto y voz.

![Vista previa de LiveMonitor](https://github.com/user-attachments/assets/ddb57ba5-1119-4d3f-88d4-5fc77aaeaf7d)

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)](https://developer.mozilla.org/docs/Web/HTML)
[![Bootstrap](https://img.shields.io/badge/Bootstrap-5-7952B3?style=flat-square&logo=bootstrap&logoColor=white)](https://getbootstrap.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/docs/Web/JavaScript)
[![Groq](https://img.shields.io/badge/Groq-AI%20%2F%20Whisper-111827?style=flat-square)](https://groq.com/)
[![Vercel](https://img.shields.io/badge/Deploy-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://lm-beige-two.vercel.app/)
[![Versión](https://img.shields.io/badge/Versi%C3%B3n-0.2-blue?style=flat-square)](https://lm-beige-two.vercel.app/)

---

## ¿Qué hace?

LiveMonitor combina un frontend estático ligero con funciones serverless en Vercel para ofrecer datos actualizados y asistencia conversacional:

- **Monitoreo en vivo**: Consulta en paralelo las tasas de USD y EUR (oficial y paralelo) desde `ve.dolarapi.com` y las almacena en `localStorage` (`dolar_data_cache`) durante 10 minutos para optimizar peticiones.
- **Indicadores de tendencia**: Muestra la variación porcentual y la dirección de cambio (`trend-up`, `trend-down`, `trend-neutral`) junto a cada tasa.
- **Chatbot IA con soporte de voz**: Asistente interactivo (`LiveMonitorChatbot`) conectado a Groq (`/api/chat` con `llama-3.1-8b-instant`) que inyecta el contexto actual de las tasas, guarda los últimos 10 mensajes en `localStorage` (`chatbot_history`) y transcribe notas de voz mediante `/api/transcribe`.
- **Contacto directo vía WhatsApp**: Formulario (`contactForm`) que construye y abre un enlace `wa.me` con los datos del mensaje prellenados.
- **Interfaz responsiva y animada**: Diseño con Bootstrap 5, tipografías Geist/Geist Mono, iconos de Bootstrap Icons, animaciones AOS y canvas decorativo.

## Requisitos y stack

| Capa | Herramienta | Uso práctico |
| :--- | :--- | :--- |
| Frontend | HTML5, CSS3, JavaScript (Vanilla) | Interfaz, consumo de APIs, caché en `localStorage` y grabación de audio |
| UI y estilos | Bootstrap 5, Bootstrap Icons, AOS, Geist / Geist Mono | Layout responsivo, iconografía, tipografía y animaciones al desplazarse |
| Datos de tasas | DolarAPI (`ve.dolarapi.com`) | Obtención de tasas oficiales y paralelas de USD y EUR en bolívares |
| Backend / Serverless | Vercel Functions (`api/chat.js`, `api/transcribe.js`) | Proxy seguro hacia Groq usando `process.env.GROQ_API_KEY` |
| Inteligencia Artificial | Groq API (`llama-3.1-8b-instant` + Audio Transcriptions) | Respuestas del chatbot con contexto de tasas y transcripción de voz (Edge Runtime) |
| Contacto | WhatsApp (`wa.me`) | Redirección con mensaje prellenado desde el formulario de contacto |

## Instalación local

```bash
git clone https://github.com/CristianXDev/LM.git
cd LM
```

Las funciones serverless en `api/` requieren una clave de API de Groq configurada como variable de entorno:

```env
GROQ_API_KEY=tu_clave_de_groq
```

Si deseas probar únicamente el frontend estático (tasas y formulario de WhatsApp), puedes servir la carpeta con cualquier servidor local, por ejemplo:

```bash
npx serve .
```

Para ejecutar también los endpoints del chatbot (`/api/chat` y `/api/transcribe`) en local, utiliza Vercel CLI:

```bash
npx vercel dev
```

> El proyecto se encuentra desplegado en producción en [[https://lm-demo-ui.vercel.app/](https://lm-demo-ui.vercel.app/)](https://lm-demo-ui.vercel.app/).

## Rutas y endpoints principales

| Ruta | Método | Descripción |
| :--- | :--- | :--- |
| `/` | `GET` | Interfaz principal (`index.html`) con tasas en vivo, chatbot y formulario de contacto |
| `/api/chat` | `POST` | Envía el historial de mensajes a Groq (`llama-3.1-8b-instant`) y devuelve la respuesta (`reply`) |
| `/api/transcribe` | `POST` | Endpoint en Edge Runtime que reenvía audio a Groq (`/openai/v1/audio/transcriptions`) y devuelve `{ text }` |

## Estructura destacada

```text
LM/
├── api/
│   ├── chat.js              # Función serverless para chat con Groq (llama-3.1-8b-instant)
│   └── transcribe.js        # Función Edge para transcripción de audio con Groq
├── css/
│   └── style.css            # Estilos personalizados y variables de diseño
├── img/
│   └── logo.svg             # Logotipo de LiveMonitor
├── js/
│   ├── chatbot.js           # Lógica del chatbot IA (historial, contexto de tasas y voz)
│   ├── contact-whatsapp.js  # Envío del formulario de contacto vía WhatsApp
│   ├── main.js              # Navbar, animación del canvas y manejadores de UI
│   └── prices.js            # Fetch a DolarAPI, caché en localStorage y renderizado de tasas
├── media/
│   └── cat.webm             # Recurso multimedia del sitio
└── index.html               # Página principal de la aplicación
```

## Autor

Desarrollado por **CristianXDev** — [LinkedIn](https://www.linkedin.com/in/cristianxdev).

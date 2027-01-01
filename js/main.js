// Navbar scroll & custom overlay menu (inspired by clean numbered panel design)
const navbar = document.getElementById("navbar");
const menuToggle = document.getElementById("navMenuToggle");
const menuClose = document.getElementById("navMenuClose");
const menuOverlay = document.getElementById("navOverlay");
const escBtn = document.getElementById("navEscBtn");

function updateNavbarState() {
  if (!navbar) return;
  if (window.scrollY > 30) {
    navbar.classList.add("scrolled");
  } else {
    navbar.classList.remove("scrolled");
  }
}

let menuIconTimer = null;

function swapMenuIcon(isOpen) {
  const icon = menuToggle?.querySelector("i");
  if (!menuToggle || !icon) return;

  window.clearTimeout(menuIconTimer);
  menuToggle.classList.add("is-switching");

  menuIconTimer = window.setTimeout(() => {
    icon.classList.toggle("bx-menu-alt-left", !isOpen);
    icon.classList.toggle("bx-x", isOpen);
    menuToggle.classList.remove("is-switching");
  }, 130);
}

function openMenu() {
  if (!menuOverlay) return;
  menuOverlay.classList.add("open");
  menuOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("nav-open");
  menuToggle?.setAttribute("aria-expanded", "true");
  menuToggle?.setAttribute("aria-label", "Cerrar menú");
  swapMenuIcon(true);
}

function closeMenu() {
  if (!menuOverlay) return;
  menuOverlay.classList.remove("open");
  menuOverlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("nav-open");
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Abrir menú");
  swapMenuIcon(false);
}

window.addEventListener("scroll", updateNavbarState, { passive: true });
updateNavbarState();

menuToggle?.addEventListener("click", () => {
  if (menuOverlay?.classList.contains("open")) {
    closeMenu();
  } else {
    openMenu();
  }
});

menuClose?.addEventListener("click", closeMenu);
escBtn?.addEventListener("click", closeMenu);

menuOverlay?.addEventListener("click", (e) => {
  if (e.target === menuOverlay) {
    closeMenu();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuOverlay?.classList.contains("open")) {
    closeMenu();
  }
});

menuOverlay?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

// Subtle, luminous sweeping wave canvas for the Hero
// Respects light mode (bright/clean) and dark mode (deep/refined)
const canvas = document.getElementById("hero-canvas");

if (canvas) {
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let dpr = 1;
  let animTime = 0;
  let rafId = null;

  function isDarkMode() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  function resizeCanvas() {
    const header = document.getElementById("header");
    if (!header) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = header.clientWidth;
    height = header.clientHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function drawWaveRibbon(options) {
    const {
      baseY,
      amp1,
      amp2,
      freq1,
      freq2,
      speed,
      phase,
      fillStyle,
      blurPx,
      thickness,
    } = options;

    ctx.save();
    if (blurPx) ctx.filter = `blur(${blurPx}px)`;
    ctx.beginPath();

    const steps = 48;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = -80 + t * (width + 160);
      const y =
        baseY +
        Math.sin(t * Math.PI * freq1 + animTime * speed + phase) * amp1 +
        Math.cos(t * Math.PI * freq2 - animTime * speed * 0.65 + phase * 1.2) *
          amp2;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const x = -80 + t * (width + 160);
      const y =
        baseY +
        thickness +
        Math.sin(t * Math.PI * freq1 + animTime * speed + phase + 0.5) *
          (amp1 * 0.78) +
        Math.cos(t * Math.PI * freq2 - animTime * speed * 0.65 + phase) *
          (amp2 * 0.8);
      ctx.lineTo(x, y);
    }

    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }

  function renderFrame() {
    animTime += 0.0055;
    const dark = isDarkMode();

    // Clean, bright base in light mode; subtle obsidian base in dark mode
    ctx.fillStyle = dark ? "#0d0d10" : "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Ribbon 1 — soft sweeping diagonal band (more visible yet airy)
    const grad1 = ctx.createLinearGradient(0, height * 0.08, width, height * 0.88);
    if (dark) {
      grad1.addColorStop(0, "rgba(255, 255, 255, 0.06)");
      grad1.addColorStop(0.48, "rgba(155, 158, 182, 0.22)");
      grad1.addColorStop(1, "rgba(255, 255, 255, 0.04)");
    } else {
      grad1.addColorStop(0, "rgba(20, 20, 28, 0.04)");
      grad1.addColorStop(0.46, "rgba(128, 132, 152, 0.34)");
      grad1.addColorStop(1, "rgba(215, 218, 230, 0.1)");
    }
    drawWaveRibbon({
      baseY: height * 0.26,
      thickness: height * 0.29,
      amp1: height * 0.1,
      amp2: height * 0.045,
      freq1: 1.35,
      freq2: 2.2,
      speed: 0.85,
      phase: 0.5,
      fillStyle: grad1,
      blurPx: 38,
    });

    // Ribbon 2 — crisp flowing accent wave crest
    const grad2 = ctx.createLinearGradient(width * 0.08, height * 0.18, width * 0.92, height * 0.8);
    if (dark) {
      grad2.addColorStop(0, "rgba(110, 112, 140, 0.08)");
      grad2.addColorStop(0.5, "rgba(200, 202, 222, 0.24)");
      grad2.addColorStop(1, "rgba(50, 50, 68, 0.06)");
    } else {
      grad2.addColorStop(0, "rgba(95, 100, 118, 0.07)");
      grad2.addColorStop(0.5, "rgba(78, 82, 100, 0.24)");
      grad2.addColorStop(1, "rgba(185, 188, 204, 0.08)");
    }
    drawWaveRibbon({
      baseY: height * 0.42,
      thickness: height * 0.2,
      amp1: height * 0.085,
      amp2: height * 0.048,
      freq1: 1.65,
      freq2: 2.6,
      speed: 1.1,
      phase: 2.2,
      fillStyle: grad2,
      blurPx: 32,
    });

    // Soft bottom fade into next section
    const bottomFade = ctx.createLinearGradient(0, height * 0.72, 0, height);
    if (dark) {
      bottomFade.addColorStop(0, "rgba(13, 13, 16, 0)");
      bottomFade.addColorStop(1, "rgba(13, 13, 16, 1)");
    } else {
      bottomFade.addColorStop(0, "rgba(255, 255, 255, 0)");
      bottomFade.addColorStop(1, "rgba(255, 255, 255, 1)");
    }
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, height * 0.72, width, height * 0.3);

    rafId = requestAnimationFrame(renderFrame);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("lm-theme-change", () => {
    if (!rafId) renderFrame();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    } else if (!document.hidden && !rafId) {
      rafId = requestAnimationFrame(renderFrame);
    }
  });

  renderFrame();
}

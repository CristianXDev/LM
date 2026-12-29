// Navbar scroll & mobile menu behavior
const navbar = document.getElementById("navbar");
const collapseNav = document.getElementById("navbarNav");
let isScrolled = false;

function updateNavbarState() {
  if (!navbar) return;
  const isHomeHero = document.body.classList.contains("home-page");

  if (!isHomeHero) {
    navbar.classList.add("scrolled");
    isScrolled = true;
    return;
  }

  if (window.scrollY > 50) {
    if (!isScrolled) {
      navbar.classList.add("scrolled");
      isScrolled = true;
    }
  } else if (!collapseNav || !collapseNav.classList.contains("show")) {
    navbar.classList.remove("scrolled");
    isScrolled = false;
  }
}

window.addEventListener("scroll", updateNavbarState, { passive: true });
updateNavbarState();

if (collapseNav && navbar) {
  collapseNav.addEventListener("show.bs.collapse", () => {
    navbar.classList.add("scrolled");
    isScrolled = true;
    const icon = navbar.querySelector(".toggler-icon");
    if (icon) icon.className = "bx bx-x toggler-icon";
  });
  collapseNav.addEventListener("hide.bs.collapse", () => {
    const icon = navbar.querySelector(".toggler-icon");
    if (icon) icon.className = "bx bx-menu toggler-icon";
  });
  collapseNav.addEventListener("hidden.bs.collapse", () => {
    if (window.scrollY <= 50 && document.body.classList.contains("home-page")) {
      navbar.classList.remove("scrolled");
      isScrolled = false;
    }
  });
  // Close mobile menu when clicking a nav link
  collapseNav.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      if (collapseNav.classList.contains("show") && window.bootstrap) {
        const instance = window.bootstrap.Collapse.getInstance(collapseNav);
        instance?.hide();
      }
    });
  });
}

// Hero atmospheric sweeping wave canvas (inspired by smooth flowing mesh gradient,
// keeping LiveMonitor's monochrome palette)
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

  function drawWaveBand(options) {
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
    } = options;

    ctx.save();
    if (blurPx) {
      ctx.filter = `blur(${blurPx}px)`;
    }
    ctx.beginPath();
    ctx.moveTo(-80, -80);
    ctx.lineTo(width + 80, -80);

    const steps = 48;
    for (let i = steps; i >= 0; i--) {
      const t = i / steps;
      const x = -80 + t * (width + 160);
      const y =
        baseY +
        Math.sin(t * Math.PI * freq1 + animTime * speed + phase) * amp1 +
        Math.cos(t * Math.PI * freq2 - animTime * speed * 0.65 + phase * 1.3) *
          amp2;
      ctx.lineTo(x, y);
    }

    ctx.closePath();
    ctx.fillStyle = fillStyle;
    ctx.fill();
    ctx.restore();
  }

  function renderFrame() {
    animTime += 0.006;
    const dark = isDarkMode();

    // Base fill transitioning softly from deep dark top to page background at bottom
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    if (dark) {
      bgGrad.addColorStop(0, "#050507");
      bgGrad.addColorStop(0.52, "#111116");
      bgGrad.addColorStop(0.84, "#1b1b22");
      bgGrad.addColorStop(1, "#0d0d10");
    } else {
      bgGrad.addColorStop(0, "#0b0b0e");
      bgGrad.addColorStop(0.38, "#1c1c23");
      bgGrad.addColorStop(0.68, "#5c5c68");
      bgGrad.addColorStop(0.88, "#d8d8df");
      bgGrad.addColorStop(1, "#ffffff");
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle sweeping silk wave 1 (deep obsidian arch)
    const grad1 = ctx.createLinearGradient(0, height * 0.05, width, height * 0.72);
    if (dark) {
      grad1.addColorStop(0, "rgba(255, 255, 255, 0.06)");
      grad1.addColorStop(0.5, "rgba(180, 180, 196, 0.09)");
      grad1.addColorStop(1, "rgba(30, 30, 38, 0.02)");
    } else {
      grad1.addColorStop(0, "rgba(10, 10, 14, 0.96)");
      grad1.addColorStop(0.55, "rgba(38, 38, 48, 0.85)");
      grad1.addColorStop(1, "rgba(96, 96, 110, 0.5)");
    }
    drawWaveBand({
      baseY: height * 0.56,
      amp1: height * 0.14,
      amp2: height * 0.05,
      freq1: 1.45,
      freq2: 2.3,
      speed: 0.9,
      phase: 0.6,
      fillStyle: grad1,
      blurPx: 38,
    });

    // Sweeping luminous silk ribbon (creates the signature flowing light crest from the reference)
    const crestGrad = ctx.createRadialGradient(
      width * (0.36 + Math.sin(animTime * 0.5) * 0.08),
      height * (0.58 + Math.cos(animTime * 0.4) * 0.04),
      width * 0.05,
      width * 0.45,
      height * 0.6,
      width * 0.75
    );
    if (dark) {
      crestGrad.addColorStop(0, "rgba(220, 220, 232, 0.22)");
      crestGrad.addColorStop(0.42, "rgba(120, 120, 138, 0.12)");
      crestGrad.addColorStop(1, "rgba(13, 13, 16, 0)");
    } else {
      crestGrad.addColorStop(0, "rgba(245, 245, 248, 0.45)");
      crestGrad.addColorStop(0.45, "rgba(140, 140, 155, 0.26)");
      crestGrad.addColorStop(1, "rgba(15, 15, 20, 0)");
    }
    drawWaveBand({
      baseY: height * 0.74,
      amp1: height * 0.11,
      amp2: height * 0.06,
      freq1: 1.7,
      freq2: 2.8,
      speed: 1.15,
      phase: 2.1,
      fillStyle: crestGrad,
      blurPx: 50,
    });

    // Deep foreground top-right curve for dramatic contrast
    const topCurve = ctx.createLinearGradient(width * 0.2, 0, width, height * 0.6);
    if (dark) {
      topCurve.addColorStop(0, "rgba(5, 5, 8, 0.92)");
      topCurve.addColorStop(0.65, "rgba(18, 18, 24, 0.78)");
      topCurve.addColorStop(1, "rgba(38, 38, 48, 0.3)");
    } else {
      topCurve.addColorStop(0, "rgba(8, 8, 10, 0.95)");
      topCurve.addColorStop(0.55, "rgba(22, 22, 28, 0.85)");
      topCurve.addColorStop(1, "rgba(55, 55, 65, 0.22)");
    }
    drawWaveBand({
      baseY: height * 0.36,
      amp1: height * 0.13,
      amp2: height * 0.04,
      freq1: 1.2,
      freq2: 2.1,
      speed: 0.7,
      phase: 3.8,
      fillStyle: topCurve,
      blurPx: 44,
    });

    // Soft atmospheric bottom wash merging into the next section
    const bottomWash = ctx.createLinearGradient(0, height * 0.62, 0, height);
    if (dark) {
      bottomWash.addColorStop(0, "rgba(13, 13, 16, 0)");
      bottomWash.addColorStop(0.7, "rgba(13, 13, 16, 0.65)");
      bottomWash.addColorStop(1, "rgba(13, 13, 16, 1)");
    } else {
      bottomWash.addColorStop(0, "rgba(255, 255, 255, 0)");
      bottomWash.addColorStop(0.6, "rgba(255, 255, 255, 0.55)");
      bottomWash.addColorStop(1, "rgba(255, 255, 255, 1)");
    }
    ctx.fillStyle = bottomWash;
    ctx.fillRect(0, height * 0.58, width, height * 0.44);

    rafId = requestAnimationFrame(renderFrame);
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("lm-theme-change", () => {
    if (!rafId) renderFrame();
  });

  // Pause rendering when tab is hidden to save battery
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

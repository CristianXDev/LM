// Theme management (light / dark) with smooth transition
(function () {
  const THEME_KEY = "lm_theme_preference";

  function getPreferredTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  function applyTheme(theme, animate = false) {
    const html = document.documentElement;
    if (animate) {
      html.classList.add("theme-transitioning");
      window.setTimeout(() => {
        html.classList.remove("theme-transitioning");
      }, 450);
    }

    html.setAttribute("data-theme", theme);
    updateToggleButtons(theme);
    window.dispatchEvent(new CustomEvent("lm-theme-change", { detail: { theme } }));
  }

  function updateToggleButtons(theme) {
    const isDark = theme === "dark";
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      const icon = btn.querySelector("i");
      const label = btn.querySelector("[data-theme-label]");

      if (icon) {
        icon.className = isDark ? "bx bx-sun" : "bx bx-moon";
      }
      if (label) {
        label.textContent = isDark ? "Claro" : "Oscuro";
      }
      btn.setAttribute(
        "aria-label",
        isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"
      );
      btn.setAttribute("title", isDark ? "Modo claro" : "Modo oscuro");
    });
  }

  function toggleTheme() {
    const current =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "dark"
        : "light";
    const next = current === "dark" ? "light" : "dark";
    localStorage.setItem(THEME_KEY, next);
    applyTheme(next, true);
  }

  // Expose helper
  window.LMTheme = {
    get: () => document.documentElement.getAttribute("data-theme") || "light",
    set: (theme) => {
      localStorage.setItem(THEME_KEY, theme);
      applyTheme(theme, true);
    },
    toggle: toggleTheme,
  };

  // Initial sync without animation
  applyTheme(getPreferredTheme(), false);

  document.addEventListener("DOMContentLoaded", () => {
    updateToggleButtons(getPreferredTheme());
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", toggleTheme);
    });
  });
})();

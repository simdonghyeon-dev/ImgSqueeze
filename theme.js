(() => {
  const storageKey = "imgsqueeze-theme";
  const validModes = ["auto", "light", "dark"];
  let mode = "auto";

  function readMode() {
    try {
      const saved = localStorage.getItem(storageKey);
      return validModes.includes(saved) ? saved : "auto";
    } catch {
      return "auto";
    }
  }

  function applyTheme() {
    const hour = new Date().getHours();
    const period = hour >= 6 && hour < 11 ? "morning"
      : hour >= 11 && hour < 17 ? "day"
      : hour >= 17 && hour < 20 ? "evening" : "night";
    const theme = mode === "auto" ? period : mode === "light" ? "day" : "night";
    document.documentElement.dataset.theme = theme;

    const select = document.getElementById("themeSelect");
    const description = document.getElementById("themeDescription");
    if (select) select.value = mode;
    if (description) {
      const labels = { morning: "아침", day: "낮", evening: "저녁", night: "밤" };
      description.textContent = mode === "auto"
        ? `기기 시간 기준 · ${labels[theme]} 배경`
        : `${mode === "light" ? "라이트" : "다크"} 테마로 고정되어 있습니다.`;
    }
  }

  mode = readMode();
  applyTheme();
  document.addEventListener("DOMContentLoaded", () => {
    applyTheme();
    document.getElementById("themeSelect").addEventListener("change", (event) => {
      mode = validModes.includes(event.target.value) ? event.target.value : "auto";
      try {
        localStorage.setItem(storageKey, mode);
      } catch {
        // Storage may be unavailable; the current page still keeps the choice.
      }
      applyTheme();
    });
  });
  setInterval(applyTheme, 30_000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) applyTheme();
  });
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey || event.key === null) {
      mode = readMode();
      applyTheme();
    }
  });
})();

(() => {
  const periods = [
    { start: 0, theme: "midnight" },
    { start: 4, theme: "dawn" },
    { start: 6, theme: "sunrise" },
    { start: 9, theme: "morning" },
    { start: 12, theme: "day" },
    { start: 15, theme: "afternoon" },
    { start: 18, theme: "evening" },
    { start: 21, theme: "night" },
  ];

  function applyTheme() {
    const hour = new Date().getHours();
    const period = periods.filter((item) => hour >= item.start).pop();
    // Always follow local time, including for visitors with an old saved preference.
    document.documentElement.dataset.theme = period.theme;
  }

  applyTheme();
  setInterval(applyTheme, 30_000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) applyTheme();
  });
})();

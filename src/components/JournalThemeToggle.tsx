import { Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";

export function JournalThemeToggle() {
  const [light, setLight] = useState(false);

  useEffect(() => {
    try {
      setLight(localStorage.getItem("two-of-us-theme") === "light");
    } catch {
      // The switch still works when browser storage is unavailable.
    }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.journalTheme = light ? "light" : "night";
  }, [light]);

  function toggle() {
    const next = !light;
    setLight(next);
    try {
      localStorage.setItem("two-of-us-theme", next ? "light" : "night");
    } catch {
      // Keep the current page theme even if the preference cannot be saved.
    }
  }

  return (
    <button
      type="button"
      className="journal-theme-toggle"
      aria-label={light ? "切换夜色主题" : "切换亮色主题"}
      title={light ? "切换夜色主题" : "切换亮色主题"}
      onClick={toggle}
    >
      {light ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
    </button>
  );
}

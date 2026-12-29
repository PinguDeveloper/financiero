import { useEffect, useState } from "react";
import { Icon } from "./Icon";

export function ThemeToggle() {
  const [light, setLight] = useState(false);
  useEffect(() => setLight(document.documentElement.dataset.theme === "light"), []);

  function toggle() {
    const next = light ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("tema", next);
    } catch {
      /* sem armazenamento: vale só nesta visita */
    }
    setLight(!light);
  }

  return (
    <button type="button" onClick={toggle} aria-label={light ? "Usar tema escuro" : "Usar tema claro"} className="rounded-xl border border-surface-border bg-surface-raised p-2.5 text-ink">
      <Icon name={light ? "moon" : "sun"} />
    </button>
  );
}

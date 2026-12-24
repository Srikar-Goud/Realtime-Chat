import { flushSync } from "react-dom";
import { useThemeStore } from "../store/useThemeStore";

let transitioning = false;

export function toggleAppearance(origin) {
  if (transitioning) return;
  const { theme, setTheme, reduceMotion } = useThemeStore.getState();
  const apply = () => flushSync(() => setTheme(theme === "light" ? "dark" : "light"));
  if (
    !origin ||
    !document.startViewTransition ||
    reduceMotion ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return apply();

  const root = document.documentElement;
  const rect = origin.getBoundingClientRect();
  root.style.setProperty(
    "--source",
    `${rect.left + rect.width / 2}px ${rect.top + rect.height * 0.65}px`,
  );
  root.classList.add("talkly-theme-transition");
  transitioning = true;
  try {
    const change = document.startViewTransition(apply);
    change.ready.catch(() => {}); // Snapshots can be skipped in hidden tabs.
    change.finished.then(cleanup, cleanup);
  } catch {
    cleanup();
    apply();
  }

  function cleanup() {
    transitioning = false;
    root.classList.remove("talkly-theme-transition");
    root.style.removeProperty("--source");
  }
}

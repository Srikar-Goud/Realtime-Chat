import { Moon, Sun } from "lucide-react";
import { useThemeStore } from "../store/useThemeStore";
import { toggleAppearance } from "../lib/appearance";

export default function AppearanceToggle({ lamp = false }) {
  const light = useThemeStore((s) => s.theme === "light");
  const label = light ? "Switch to dark mode" : "Switch to light mode";
  return (
    <button
      type="button"
      className={lamp ? "pendant" : "btn btn-circle btn-ghost talkly-mode-toggle"}
      aria-label={label}
      title={label}
      aria-pressed={!light}
      onClick={(e) => toggleAppearance(e.currentTarget)}
    >
      {lamp ? (
        <svg key={String(light)} viewBox="0 0 96 152" aria-hidden="true">
          <defs>
            <linearGradient id="shade">
              <stop stopColor="var(--ridge)" />
              <stop offset=".38" stopColor="var(--talkly-accent)" />
              <stop offset="1" stopColor="var(--ridge)" />
            </linearGradient>
          </defs>
          <path d="M48 -12V62" stroke="currentColor" strokeWidth="3" />
          <rect x="40" y="53" width="16" height="17" rx="5" fill="currentColor" />
          <path d="M73 91V132" stroke="currentColor" strokeWidth="2" strokeDasharray="2 1" />
          <circle cx="73" cy="135" r="5" fill="url(#shade)" />
          <path d="M9 96Q15 63 48 61Q81 63 87 96Z" fill="url(#shade)" />
          <ellipse cx="48" cy="96" rx="39" ry="6" fill="var(--ridge)" />
          <ellipse cx="48" cy="96" rx="35" ry="4" fill="oklch(var(--wa))" />
          <path className="bulb" d="M36 96a12 12 0 0 0 24 0Z" fill="oklch(var(--wa))" />
        </svg>
      ) : light ? (
        <Moon size={21} />
      ) : (
        <Sun size={21} />
      )}
    </button>
  );
}

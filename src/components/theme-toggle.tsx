"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useLocale } from "./locale-provider";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const { t } = useLocale();

  return (
    <button
      type="button"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label={t.toggleTheme}
      title={t.toggleTheme}
      className="grid size-9 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-fill hover:text-foreground"
    >
      {/* CSS picks the icon, so server and client markup always match. */}
      <Moon aria-hidden className="size-4.5 dark:hidden" />
      <Sun aria-hidden className="hidden size-4.5 dark:block" />
    </button>
  );
}

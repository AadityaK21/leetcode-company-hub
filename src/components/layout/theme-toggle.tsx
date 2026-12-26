"use client";

import { Moon, Sun } from "lucide-react";
import { useThemeSwitch } from "@/hooks/use-theme-switch";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, switchTheme } = useThemeSwitch();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="Switch between light and dark"
      onClick={(e) => switchTheme(resolvedTheme === "dark" ? "light" : "dark", e.currentTarget)}
    >
      <Sun className="size-4 animate-turn-in dark:hidden" />
      <Moon className="hidden size-4 animate-turn-in dark:block" />
    </Button>
  );
}

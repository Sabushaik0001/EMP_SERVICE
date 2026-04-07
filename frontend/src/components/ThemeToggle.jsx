import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../theme";
import { Button } from "./ui/button";

export default function ThemeToggle() {
  const { theme, toggle } = useTheme();
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggle}
      aria-label="Toggle theme"
      className="relative overflow-hidden"
      title={theme === "dark" ? "Switch to light" : "Switch to dark"}
    >
      <Sun className={`h-4 w-4 transition-all ${theme === "dark" ? "scale-0 rotate-90" : "scale-100 rotate-0"} text-amber-400`} />
      <Moon className={`absolute h-4 w-4 transition-all ${theme === "dark" ? "scale-100 rotate-0" : "scale-0 -rotate-90"} text-primary`} />
    </Button>
  );
}

import { Settings, Palette, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useTheme, ThemeType } from "@/contexts/ThemeContext";

const THEMES: { id: ThemeType; name: string; description: string; colors: string[] }[] = [
  {
    id: "premium",
    name: "Premium Gold",
    description: "Warm & luxurious",
    colors: ["hsl(38 75% 55%)", "hsl(350 50% 75%)", "hsl(15 45% 88%)"],
  },
  {
    id: "royal",
    name: "Royal Purple",
    description: "Elegant & regal",
    colors: ["hsl(270 60% 50%)", "hsl(300 50% 60%)", "hsl(280 30% 90%)"],
  },
  {
    id: "serene",
    name: "Serene Teal",
    description: "Calm & peaceful",
    colors: ["hsl(170 55% 45%)", "hsl(195 60% 55%)", "hsl(150 30% 90%)"],
  },
];

const ThemeSettings = () => {
  const { theme, setTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" title="Theme Settings">
          <Settings className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-2">
          <Palette className="h-4 w-4" />
          Choose Theme
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <div className="p-2 space-y-2">
          {THEMES.map((t) => (
            <button
              key={t.id}
              onClick={() => setTheme(t.id)}
              className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                theme === t.id
                  ? "border-primary bg-primary/10"
                  : "border-border hover:border-primary/50 hover:bg-muted"
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="font-medium">{t.name}</span>
                {theme === t.id && <Check className="h-4 w-4 text-primary" />}
              </div>
              <p className="text-xs text-muted-foreground mb-2">{t.description}</p>
              <div className="flex gap-1">
                {t.colors.map((color, i) => (
                  <div
                    key={i}
                    className="w-6 h-6 rounded-full border border-white/20"
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </button>
          ))}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ThemeSettings;

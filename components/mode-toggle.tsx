"use client";

import { Menu as MenuPrimitive } from "@base-ui/react/menu";
import { Monitor, Moon, Palette, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const THEMES = ["light", "dark", "system"] as const;

type Theme = (typeof THEMES)[number];

const subscribeToHydration = () => () => {};

const THEME_DETAILS: Record<
  Theme,
  {
    icon: typeof Sun;
    label: string;
  }
> = {
  light: { icon: Sun, label: "Light" },
  dark: { icon: Moon, label: "Dark" },
  system: { icon: Monitor, label: "System" },
};

/** The chosen theme, read as "system" until the page has hydrated. */
function useCurrentTheme() {
  const { setTheme, theme } = useTheme();
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const currentTheme: Theme =
    isHydrated && THEMES.includes(theme as Theme) ? (theme as Theme) : "system";

  return { currentTheme, setTheme };
}

// The menu row's order, which reads from "follow the device" to the two fixed
// choices.
const MENU_THEMES: readonly Theme[] = ["system", "light", "dark"];

/**
 * The theme as one menu row: its name, then the three choices as icons in a
 * segmented control. Each icon is still a menu radio item, so the arrow keys
 * reach it and a screen reader hears its name.
 */
export function ThemeMenuItems() {
  const { currentTheme, setTheme } = useCurrentTheme();

  return (
    <div className="flex items-center gap-2 py-1 pr-1 pl-2 text-sm">
      <Palette aria-hidden="true" className="size-4 text-muted-foreground" />
      <span className="mr-auto">Theme</span>
      <MenuPrimitive.RadioGroup
        aria-label="Theme"
        className="flex gap-0.5 rounded-full bg-muted p-0.5"
        onValueChange={setTheme}
        value={currentTheme}
      >
        {MENU_THEMES.map((theme) => {
          const { icon: Icon, label } = THEME_DETAILS[theme];

          return (
            <MenuPrimitive.RadioItem
              aria-label={label}
              className="grid size-7 cursor-default place-items-center rounded-full text-muted-foreground outline-hidden transition-colors select-none data-checked:bg-background data-checked:text-foreground data-checked:shadow-xs dark:data-checked:bg-foreground/15 data-highlighted:text-foreground data-highlighted:ring-2 data-highlighted:ring-ring/50"
              closeOnClick={false}
              key={theme}
              title={label}
              value={theme}
            >
              <Icon aria-hidden="true" className="size-4" />
            </MenuPrimitive.RadioItem>
          );
        })}
      </MenuPrimitive.RadioGroup>
    </div>
  );
}

export function ModeToggle({ className }: { className?: string }) {
  const { currentTheme, setTheme } = useCurrentTheme();
  const currentIndex = THEMES.indexOf(currentTheme);
  const nextTheme = THEMES[(currentIndex + 1) % THEMES.length]!;
  const currentDetails = THEME_DETAILS[currentTheme];
  const nextDetails = THEME_DETAILS[nextTheme];
  const ThemeIcon = currentDetails.icon;

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            aria-label={`${currentDetails.label} theme. Switch to ${nextDetails.label} theme`}
            className={className}
            onClick={() => setTheme(nextTheme)}
            size="icon"
            type="button"
            variant="ghost"
          />
        }
      >
        <ThemeIcon
          aria-hidden="true"
          className="transition-transform duration-200"
        />
      </TooltipTrigger>
      <TooltipContent>
        {currentDetails.label} theme · Next: {nextDetails.label}
      </TooltipContent>
    </Tooltip>
  );
}

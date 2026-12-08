"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";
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

/** The theme as a choice of three, for a menu such as the account's. */
export function ThemeMenuItems() {
  const { currentTheme, setTheme } = useCurrentTheme();

  return (
    <DropdownMenuGroup>
      <DropdownMenuLabel>Theme</DropdownMenuLabel>
      <DropdownMenuRadioGroup onValueChange={setTheme} value={currentTheme}>
        {THEMES.map((theme) => {
          const { icon: Icon, label } = THEME_DETAILS[theme];

          return (
            <DropdownMenuRadioItem
              closeOnClick={false}
              key={theme}
              value={theme}
            >
              <Icon aria-hidden="true" />
              {label}
            </DropdownMenuRadioItem>
          );
        })}
      </DropdownMenuRadioGroup>
    </DropdownMenuGroup>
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

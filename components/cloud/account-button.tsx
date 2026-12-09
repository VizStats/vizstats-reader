"use client";

import { Cloud, LogIn, LogOut } from "lucide-react";

import { useCloud } from "@/components/cloud/cloud-layer";
import { ModeToggle, ThemeMenuItems } from "@/components/mode-toggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// Where the button sits: the tab strip, or a phone's dock.
const SIZES = {
  dock: { account: "size-8", signIn: "h-8 px-3" },
  header: { account: "mb-0.5 size-9", signIn: "mb-0.5 h-8 px-3" },
};

// At the top, signed out, the theme sits beside Sign in; it appears with it,
// so the strip never shifts. A phone keeps its theme in the dock.
function HeaderThemeToggle() {
  return <ModeToggle className="mb-0.5 size-8 shrink-0 rounded-full" />;
}

/**
 * Signing in, which only matters for documents kept in the cloud. Signed
 * out it is a labelled Sign in button, so it reads as one beside the icon
 * buttons; signed in, the account's picture opens the cloud documents and
 * signing out. At the top, signed out or in a build without a cloud, the
 * theme button sits beside it; signed in, the theme is in the account menu.
 */
export function AccountButton({
  placement = "header",
}: {
  placement?: keyof typeof SIZES;
}) {
  const sizes = SIZES[placement];
  const cloud = useCloud();

  const isHeader = placement === "header";

  if (!cloud) {
    return isHeader ? <HeaderThemeToggle /> : null;
  }

  if (cloud.isLoading) {
    return null;
  }

  if (!cloud.isSignedIn) {
    return (
      <div className="flex shrink-0 items-center gap-1">
        {isHeader ? <HeaderThemeToggle /> : null}
        <Button
          className={cn("shrink-0 gap-1.5 rounded-full", sizes.signIn)}
          onClick={cloud.signIn}
          size="sm"
          title="Sign in to keep documents in the cloud"
          type="button"
          variant="secondary"
        >
          <LogIn aria-hidden="true" />
          Sign in
        </Button>
      </div>
    );
  }

  const { viewer } = cloud;
  const label = viewer?.name ?? viewer?.email ?? "Your account";
  const initial = label.trim().charAt(0).toUpperCase() || "?";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label={`Account: ${label}`}
            className={cn("shrink-0 rounded-full p-0", sizes.account)}
            size="icon-sm"
            title={label}
            type="button"
            variant="ghost"
          />
        }
      >
        {viewer?.image ? (
          // A Google profile picture, from Google's own address.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt=""
            className="size-6 rounded-full"
            referrerPolicy="no-referrer"
            src={viewer.image}
          />
        ) : (
          <span className="grid size-6 place-items-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
            {initial}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex flex-col gap-0.5">
            <span className="truncate text-sm font-medium text-foreground">
              {viewer?.name ?? "Signed in"}
            </span>
            {viewer?.email ? (
              <span className="truncate text-xs font-normal">
                {viewer.email}
              </span>
            ) : null}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={cloud.openLibrary}>
          <Cloud aria-hidden="true" />
          Cloud documents…
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {/* Signed in, the theme lives here rather than in the dock. */}
        <ThemeMenuItems />
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={cloud.signOut}>
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

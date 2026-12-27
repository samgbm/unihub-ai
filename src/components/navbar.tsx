import Link from "next/link";
import { LanguageToggle } from "./language-toggle";
import { SearchTrigger } from "./search-trigger";
import { SystemStatus } from "./system-status";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/80 backdrop-blur-xl backdrop-saturate-150">
      <nav className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4 sm:gap-3 sm:px-6">
        <Link
          href="/"
          className="mr-auto rounded-sm text-base font-semibold tracking-tight whitespace-nowrap"
        >
          UniHub AI
        </Link>
        <SystemStatus />
        <SearchTrigger />
        <LanguageToggle />
        <ThemeToggle />
      </nav>
    </header>
  );
}

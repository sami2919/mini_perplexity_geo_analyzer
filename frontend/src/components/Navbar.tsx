"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import * as Separator from "@radix-ui/react-separator";

const NAV_LINKS = [
  { href: "/", label: "Search" },
  { href: "/visibility", label: "Visibility" },
  { href: "/analytics", label: "Analytics" },
] as const;

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="fixed top-0 inset-x-0 z-50 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur-md">
      <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 font-semibold text-zinc-100 hover:text-white transition-colors"
        >
          <span className="text-violet-400">✦</span>
          <span>mini perplexity</span>
          <span className="hidden sm:inline-block text-[10px] font-medium tracking-widest uppercase text-zinc-500 bg-zinc-800 px-1.5 py-0.5 rounded">
            GEO
          </span>
        </Link>

        {/* Nav links */}
        <nav className="flex items-center gap-0.5">
          {NAV_LINKS.map((link, i) => (
            <span key={link.href} className="flex items-center">
              {i > 0 && (
                <Separator.Root
                  orientation="vertical"
                  className="mx-1 h-4 w-px bg-zinc-800"
                />
              )}
              <Link
                href={link.href}
                className={[
                  "px-3 py-1.5 rounded-md text-sm transition-colors",
                  pathname === link.href
                    ? "bg-zinc-800 text-zinc-100"
                    : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/60",
                ].join(" ")}
              >
                {link.label}
              </Link>
            </span>
          ))}
        </nav>
      </div>
    </header>
  );
}

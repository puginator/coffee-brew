"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { usePathname } from "next/navigation";
import { useAuthState } from "@/components/auth/useAuthState";
import {
  BREW_LOG_UPDATED_EVENT,
  listBrewLogs,
  type BrewLogEntry,
} from "@/lib/brewLog";
import { buildSeedRecipes } from "@/lib/data/legacy";
import { summarizeCardProgress } from "@/lib/cards";
import {
  ALL_COLLECTIBLE_CARDS,
  summarizeCollectibleProgress,
} from "@/lib/collectibles";
import styles from "@/styles/shell.module.css";

const navItems = [
  { href: "/", label: "Library" },
  { href: "/collection", label: "Collection" },
  { href: "/studio", label: "Studio" },
  { href: "/studio/new", label: "New Card" },
  { href: "/log", label: "Brew Log" },
  { href: "/profile", label: "Passport" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const { user, isLoading } = useAuthState();
  const [logs, setLogs] = useState<BrewLogEntry[]>([]);

  const seedDeck = useMemo(() => buildSeedRecipes(), []);

  useEffect(() => {
    if (isLoading) return;
    let ignore = false;

    const refresh = () => {
      void listBrewLogs(Boolean(user))
        .then((entries) => {
          if (!ignore) setLogs(entries);
        })
        .catch(() => {
          if (!ignore) setLogs([]);
        });
    };

    refresh();
    window.addEventListener(BREW_LOG_UPDATED_EVENT, refresh);
    return () => {
      ignore = true;
      window.removeEventListener(BREW_LOG_UPDATED_EVENT, refresh);
    };
  }, [isLoading, user]);

  const holoCount = useMemo(
    () =>
      seedDeck.filter(
        (recipe) => summarizeCardProgress(recipe, logs).isHolo,
      ).length,
    [logs, seedDeck],
  );

  const collectiblesUnlocked = useMemo(
    () =>
      ALL_COLLECTIBLE_CARDS.filter(
        (card) => summarizeCollectibleProgress(card, logs).isUnlocked,
      ).length,
    [logs],
  );

  return (
    <header className={styles.header}>
      <div className={styles.headerInner}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandCrest} aria-hidden="true">
            <svg viewBox="0 0 36 36" width="32" height="32">
              <circle cx="18" cy="18" r="16" fill="#231811" stroke="#d4a24c" strokeWidth="1.8" />
              <circle
                cx="18"
                cy="18"
                r="12.5"
                fill="none"
                stroke="#d4a24c"
                strokeWidth="0.9"
                strokeDasharray="2 2"
              />
              <ellipse
                cx="18"
                cy="18"
                rx="5.2"
                ry="7.5"
                transform="rotate(-18 18 18)"
                fill="#f6c945"
              />
              <path
                d="M15.8 11.4 C19.4 15.6, 16.6 20.4, 20.2 24.6"
                stroke="#231811"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </svg>
          </span>
          <span className={styles.brandText}>
            <strong>Coffee Brew Lab</strong>
            <span>Brew League Cards · Series 01</span>
          </span>
        </Link>

        <nav className={styles.nav} aria-label="Primary">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={clsx(
                styles.navLink,
                pathname === item.href && styles.navLinkActive,
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href="/collection"
            className={clsx(
              styles.holoPill,
              collectiblesUnlocked > 0 && styles.holoPillLit,
            )}
            title="View your Origin & Process Collection"
          >
            ✦ {collectiblesUnlocked}/{ALL_COLLECTIBLE_CARDS.length}
          </Link>
          <Link
            href="/profile"
            className={clsx(
              styles.holoPill,
              holoCount > 0 && styles.holoPillLit,
            )}
            title="View your Brew League Collector Passport"
          >
            ★ {holoCount}/{seedDeck.length}
          </Link>
        </nav>
      </div>
    </header>
  );
}

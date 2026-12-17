"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarCheck,
  Users,
  PhoneCall,
  Tray,
  BookOpenText,
  MagnifyingGlass,
  SignOut,
  QrCode,
  List,
  X,
  SidebarSimple,
} from "@phosphor-icons/react";
import type { Icon } from "@phosphor-icons/react";
import { logout } from "@/app/(auth)/actions";
import { discardQueueForLogout } from "@/lib/offlineQueue";
import { openCommandPalette } from "@/components/CommandPalette";
import { useSidebar } from "@/components/AppShell";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useT } from "@/lib/i18n/provider";
import type { MessageKey } from "@/lib/i18n/messages";

/** Sign out, first wiping the offline queue (patient data must not outlive the session). */
async function logoutAndClearQueue() {
  if (await discardQueueForLogout()) await logout();
}

const noopSubscribe = () => () => {};
/** "⌘K" on Apple platforms; server and first client render use "Ctrl K" (no hydration mismatch). */
function useModKeyLabel() {
  const apple = useSyncExternalStore(
    noopSubscribe,
    () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent),
    () => false,
  );
  return { search: apple ? "⌘K" : "Ctrl K", toggle: apple ? "⌘B" : "Ctrl+B" };
}

const NAV_ITEMS: { href: string; label: MessageKey; short?: MessageKey; icon: Icon }[] = [
  { href: "/today", label: "shell.nav.today", icon: CalendarCheck },
  { href: "/patients", label: "shell.nav.patients", icon: Users },
  { href: "/scan", label: "shell.nav.scan", short: "shell.nav.scan.short", icon: QrCode },
  { href: "/calls", label: "shell.nav.calls", short: "shell.nav.calls.short", icon: PhoneCall },
  { href: "/documents", label: "shell.nav.documents", short: "shell.nav.documents.short", icon: Tray },
  { href: "/opd", label: "shell.nav.opd", short: "shell.nav.opd.short", icon: BookOpenText },
];
const MOBILE_NAV_ITEMS = NAV_ITEMS.filter((item) => item.href !== "/scan");

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function BrandMark() {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/logo-80.jpg"
      alt="Dantseva"
      width={36}
      height={36}
      className="h-9 w-9 shrink-0 rounded-xl object-cover"
    />
  );
}

function initials(name: string): string {
  const parts = name.replace(/^dr\.?\s+/i, "").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function MenuBody({
  pathname,
  clinicName,
  userName,
  isDoctor,
  onClose,
  onNavigate,
  firstLinkRef,
  hideSearch,
  collapsed = false,
  onToggleCollapse,
  callBadge,
}: {
  pathname: string;
  clinicName: string;
  userName: string;
  isDoctor: boolean;
  onClose?: () => void;
  onNavigate?: () => void;
  firstLinkRef?: React.Ref<HTMLAnchorElement>;
  hideSearch?: boolean;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  callBadge?: React.ReactNode;
}) {
  const keys = useModKeyLabel();
  const t = useT();
  const callBadgeId = useId();
  return (
    <>
        <div className={`flex items-center gap-3 pb-4 pt-5 ${collapsed ? "justify-center" : "justify-between px-5"}`}>
          <Link href="/today" onClick={onNavigate} className="flex min-w-0 items-center gap-3 rounded-xl min-h-11 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]">
            <BrandMark />
            <div className={`min-w-0 ${collapsed ? "sr-only" : ""}`}>
              <p className="text-[16px] font-semibold tracking-tight text-[var(--color-foreground)]">Dantseva</p>
              <p className="truncate text-[12px] text-[var(--color-charcoal)]">{clinicName}</p>
            </div>
          </Link>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("shell.nav.closeMenu")}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--color-charcoal)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-2)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--color-foreground)]"
            >
              <X size={20} aria-hidden />
            </button>
          )}
        </div>

        {!hideSearch && !collapsed && (
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            openCommandPalette();
          }}
          className="mx-4 flex min-h-11 items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-surface-1)] px-3 text-left text-[13px] text-[var(--color-charcoal)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-strong)]"
        >
          <MagnifyingGlass size={16} aria-hidden />
          <span className="flex-1">{t("shell.nav.findPatient")}</span>
          <kbd className="rounded-md bg-[var(--color-background)] px-1.5 py-0.5 text-xs font-medium">{keys.search}</kbd>
        </button>
        )}

        <nav className={`mt-5 flex flex-1 flex-col gap-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`} aria-label={t("shell.nav.primary")}>
          {NAV_ITEMS.map(({ href, label: labelKey, icon: Icon }, i) => {
            const label = t(labelKey);
            const active = isActive(pathname, href);
            return (
              <Link
                key={href}
                ref={i === 0 ? firstLinkRef : undefined}
                href={href}
                prefetch={true}
                onClick={onNavigate}
                aria-label={label}
                aria-describedby={href === "/calls" && callBadge ? callBadgeId : undefined}
                aria-current={active ? "page" : undefined}
                title={collapsed ? label : undefined}
                className={`group/link relative flex min-h-12 items-center rounded-full text-[15px] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
                  collapsed ? "justify-center" : "gap-3 px-3"
                } ${
                  active
                    ? "bg-[var(--color-ds-mist)] font-semibold text-[var(--color-foreground)]"
                    : "text-[var(--color-charcoal)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-2)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--color-foreground)]"
                }`}
              >
                <Icon size={20} weight={active ? "fill" : "regular"} aria-hidden />
                <span className={collapsed ? "sr-only" : "min-w-0 flex-1 leading-snug"}>{label}</span>
                {href === "/calls" && callBadge && <span id={callBadgeId} className="contents">{callBadge}</span>}
              </Link>
            );
          })}
        </nav>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-expanded={!collapsed}
            aria-label={collapsed ? t("shell.nav.expand") : t("shell.nav.collapse")}
            title={t(collapsed ? "shell.nav.expandTitle" : "shell.nav.collapseTitle", { shortcut: keys.toggle })}
            className={`mx-3 mt-2 flex min-h-11 items-center rounded-xl text-[13px] text-[var(--color-charcoal)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-2)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--color-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] ${
              collapsed ? "justify-center" : "gap-3 px-3"
            }`}
          >
            <SidebarSimple size={20} weight={collapsed ? "fill" : "regular"} aria-hidden />
            {!collapsed && <span>{t("shell.nav.collapseLabel")}</span>}
          </button>
        )}

        <div className={collapsed ? "px-2 pt-2" : "px-3 pt-2"}>
          <LanguageSwitcher variant={collapsed ? "icon" : "row"} placement="top" align="start" />
        </div>

        <div className={`m-3 flex items-center rounded-2xl bg-[var(--color-surface-1)] ${collapsed ? "flex-col gap-2 p-2" : "gap-3 p-3"}`}>
          <span
            aria-hidden
            title={collapsed ? userName : undefined}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-ds-mist)] text-[12px] font-semibold text-[var(--color-foreground)]"
          >
            {initials(userName)}
          </span>
          <div className={`min-w-0 flex-1 ${collapsed ? "hidden" : ""}`}>
            <p className="truncate text-[13px] font-medium text-[var(--color-foreground)]">{userName}</p>
            <p className="text-[12px] text-[var(--color-charcoal)]">{isDoctor ? t("shell.nav.role.doctor") : t("shell.nav.role.staff")}</p>
          </div>
          <form action={logoutAndClearQueue}>
            <button
              type="submit"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-[var(--color-charcoal)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-2)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--color-foreground)]"
              aria-label={t("shell.nav.signOut")}
              title={t("shell.nav.signOut")}
            >
              <SignOut size={18} aria-hidden />
            </button>
          </form>
        </div>
    </>
  );
}

export function AppTopBar({
  clinicName,
  userName,
  isDoctor,
  callBadge,
}: {
  clinicName: string;
  userName: string;
  isDoctor: boolean;
  /** Server-rendered (Suspense-wrapped) overdue badge for the Call queue link. */
  callBadge?: React.ReactNode;
}) {
  const pathname = usePathname();
  const { collapsed, toggle } = useSidebar();
  const keys = useModKeyLabel();
  const t = useT();
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const close = useCallback(() => {
    setOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  // Esc closes; page scroll is locked and the page behind is inert while the menu is open.
  useEffect(() => {
    if (!open) return;
    firstLinkRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Page behind the menu must not take focus or be read by assistive tech.
    const behind = document.querySelectorAll("main, nav.fixed");
    behind.forEach((el) => el.setAttribute("inert", ""));
    window.addEventListener("keydown", onKey);
    // Desktop has no menu panel; close so inert/scroll-lock don't outlive it.
    const mq = window.matchMedia("(min-width: 768px)");
    const onWide = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
      document.body.style.overflow = prevOverflow;
      behind.forEach((el) => el.removeAttribute("inert"));
    };
  }, [open, close]);

  return (
    <>
      <header className="print:hidden sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[var(--color-border)] bg-[var(--color-background)] px-3 md:justify-end md:px-6">
        <div className="flex min-w-0 items-center gap-3 md:hidden">
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t("shell.nav.openMenu")}
            aria-expanded={open}
            aria-controls="app-menu"
            title={t("shell.nav.menu")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-ds-mist)] text-[var(--color-foreground)] transition-colors"
          >
            <List size={22} weight="bold" aria-hidden />
          </button>
          <Link href="/today" className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]">
            <BrandMark />
            <span className="truncate text-[17px] font-semibold tracking-tight text-[var(--color-foreground)]">Dantseva</span>
            <span className="hidden truncate text-[13px] text-[var(--color-charcoal)] sm:inline">· {clinicName}</span>
          </Link>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={openCommandPalette}
            className="hidden min-h-11 w-72 items-center gap-2 rounded-full border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-left text-[13px] text-[var(--color-charcoal)] transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:border-[var(--color-border-strong)] md:flex"
          >
            <MagnifyingGlass size={16} aria-hidden />
            <span className="flex-1">{t("shell.nav.findPatient")}</span>
            <kbd className="rounded-md bg-[var(--color-surface-2)] px-1.5 py-0.5 text-xs font-medium">{keys.search}</kbd>
          </button>
          <button
            type="button"
            onClick={openCommandPalette}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-[var(--color-charcoal)] [@media(hover:hover)_and_(pointer:fine)]:hover:bg-[var(--color-surface-2)] [@media(hover:hover)_and_(pointer:fine)]:hover:text-[var(--color-foreground)] md:hidden"
            aria-label={t("shell.nav.findPatientShort")}
          >
            <MagnifyingGlass size={21} aria-hidden />
          </button>
          {isDoctor ? (
            <Link
              href="/settings"
              aria-label={t("settings.profile.title")}
              title={t("settings.profile.title")}
              aria-current={isActive(pathname, "/settings") ? "page" : undefined}
              className="flex size-11 items-center justify-center rounded-full bg-[var(--color-ds-mist)] text-[12px] font-semibold text-[var(--color-foreground)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] aria-[current=page]:ring-2 aria-[current=page]:ring-[var(--color-primary)]"
            >
              {initials(userName)}
            </Link>
          ) : (
            <span
              aria-hidden
              title={userName}
              className="hidden size-9 items-center justify-center rounded-full bg-[var(--color-ds-mist)] text-[12px] font-semibold text-[var(--color-foreground)] sm:flex"
            >
              {initials(userName)}
            </span>
          )}
        </div>
      </header>

      {/* Slide-in menu */}
      <div
        aria-hidden
        onClick={close}
        className={`fixed inset-0 z-40 md:hidden print:hidden bg-[rgb(4_34_44/0.4)] transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        id="app-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t("shell.nav.mainMenu")}
        aria-hidden={!open}
        inert={!open}
        className={`fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col md:hidden print:hidden border-r border-[var(--color-border)] bg-[var(--color-background)] transition-transform duration-200 ease-[var(--ease-out)] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <MenuBody
          pathname={pathname}
          clinicName={clinicName}
          userName={userName}
          isDoctor={isDoctor}
          onClose={close}
          onNavigate={() => setOpen(false)}
          firstLinkRef={firstLinkRef}
          callBadge={callBadge}
        />
      </aside>

      {/* Permanent sidebar on desktop */}
      <aside
        aria-label={t("shell.nav.mainMenu")}
        data-collapsed={collapsed}
        className="app-sidebar group/sb fixed inset-y-0 left-0 z-30 hidden flex-col overflow-x-hidden border-r border-[var(--color-border)] bg-[var(--color-background)] print:hidden md:flex"
      >
        <MenuBody
          pathname={pathname}
          clinicName={clinicName}
          userName={userName}
          isDoctor={isDoctor}
          hideSearch
          collapsed={collapsed}
          onToggleCollapse={toggle}
          callBadge={callBadge}
        />
      </aside>
    </>
  );
}

export function AppBottomNav() {
  const pathname = usePathname();
  const t = useT();
  return (
    <nav
      aria-label={t("shell.nav.primary")}
      className="print:hidden fixed inset-x-0 bottom-0 z-20 flex h-[var(--mobile-nav-height)] border-t border-[var(--color-border)] bg-[var(--color-background)] px-1 pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      {MOBILE_NAV_ITEMS.map(({ href, label, short, icon: Icon }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            prefetch={true}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 px-0.5 text-center text-xs leading-tight ${
              active ? "font-semibold text-[var(--color-foreground)]" : "text-[var(--color-charcoal)]"
            }`}
          >
            <span
              className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                active ? "bg-[var(--color-ds-mist)]" : ""
              }`}
            >
              <Icon size={21} weight={active ? "fill" : "regular"} aria-hidden />
            </span>
            {t(short ?? label)}
          </Link>
        );
      })}
    </nav>
  );
}

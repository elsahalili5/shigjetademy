import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { BookOpen, Building2, ChevronDown, CircleHelp, Menu, MessageCircle, MonitorPlay, ShieldCheck, X } from "lucide-react";
import wordmark from "#/assets/brand/shigjetademy-wordmark.png"
import { Link } from '@tanstack/react-router'
import { LanguageSwitch } from '#/components/LanguageSwitch'
import { useMessages } from '#/lib/i18n'
import { useAuth } from '#/modules/auth/hooks/use-auth'
import { navMessages } from './Nav.messages'

type NavMessages = (typeof navMessages)['en']

const getResourceGroups = (m: NavMessages) => [
  {
    title: m.learn,
    links: [
      { href: "/live-demo", label: m.liveDemo, hint: m.liveDemoHint, icon: MonitorPlay },
      { href: "/guide", label: m.guide, hint: m.guideHint, icon: BookOpen },
      { href: "/resources", label: m.faq, hint: m.faqHint, icon: CircleHelp },
    ],
  },
  {
    title: m.company,
    links: [
      { href: "/about", label: m.about, hint: m.aboutHint, icon: Building2 },
      { href: "/contact", label: m.contact, hint: m.contactHint, icon: MessageCircle },
      { href: "/security", label: m.security, hint: m.securityHint, icon: ShieldCheck },
    ],
  },
];

const getLinks = (m: NavMessages) => [
  { href: "/platform", label: m.platform },
  { href: "/solutions", label: m.solutions },
  { href: "/resources", label: m.resources, groups: getResourceGroups(m) },
  { href: "/pricing", label: m.pricing },
];

const navLinkClass =
  "relative whitespace-nowrap px-1.5 py-2.5 text-[1.099rem] font-semibold text-on-navy/78 no-underline transition-colors duration-200 after:absolute after:right-1.5 after:bottom-0.5 after:left-1.5 after:h-0.5 after:scale-x-0 after:rounded-xs after:bg-kraft after:transition-transform after:duration-[260ms] after:ease-out after:content-[''] hover:text-white hover:after:scale-x-50 aria-[current=page]:text-white aria-[current=page]:after:scale-x-100 group-data-solid/nav:text-ink-2 group-data-solid/nav:hover:text-ink group-data-solid/nav:aria-[current=page]:text-ink";

/* Tabs: haze blocks over the panel's corners, with concave curves (the ::before/::after notches)
   where they meet the navy. Once the bar is solid they dissolve into it. */
const tab =
  "relative flex h-(--nav-h) items-center gap-1.5 bg-haze transition-colors duration-[260ms] before:pointer-events-none before:absolute before:size-(--notch) before:transition-opacity before:duration-200 before:content-[''] after:pointer-events-none after:absolute after:size-(--notch) after:transition-opacity after:duration-200 after:content-[''] group-data-solid/nav:bg-transparent group-data-solid/nav:before:opacity-0 group-data-solid/nav:after:opacity-0";
const notchLeft =
  "before:bg-[radial-gradient(circle_at_100%_100%,transparent_calc(var(--notch)-0.5px),var(--haze)_var(--notch))] after:bg-[radial-gradient(circle_at_100%_100%,transparent_calc(var(--notch)-0.5px),var(--haze)_var(--notch))]";
const notchRight =
  "before:bg-[radial-gradient(circle_at_0_100%,transparent_calc(var(--notch)-0.5px),var(--haze)_var(--notch))] after:bg-[radial-gradient(circle_at_0_100%,transparent_calc(var(--notch)-0.5px),var(--haze)_var(--notch))]";

export function Nav() {
  const m = useMessages(navMessages);
  const LINKS = getLinks(m);
  const auth = useAuth();
  const isSignedIn = auth.status === 'authenticated';
  const [open, setOpen] = useState(false);
  // A dropdown closes once one of its pages is picked, and stays closed until the pointer leaves it
  const [isDropdownDismissed, setIsDropdownDismissed] = useState(false);

  const handleDropdownPick = (event: MouseEvent<HTMLAnchorElement>) => {
    // Focus inside the dropdown would keep it open, so the picked link lets go of it
    event.currentTarget.blur();
    setIsDropdownDismissed(true);
  };
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);


  // Signing out keeps the visitor on the page they are reading
  const handleLogout = async () => {
    setOpen(false);
    await auth.logout();
  };

  return (
    // The nav sits on the first navy panel of every page. At the top it reads as part of the panel:
    // logo and actions live in light tabs cut into the panel's corners, links sit white on the navy.
    // Once the page scrolls (or the menu opens) it becomes one floating light bar.
    <header
      className="group/nav pointer-events-none fixed top-(--frame) right-(--frame) left-(--frame) z-50 *:pointer-events-auto"
      data-solid={scrolled || open || undefined}
    >
      <div className="relative grid h-(--nav-h) grid-cols-[1fr_auto_1fr] items-start rounded-[22px] transition-[background-color,box-shadow,height] duration-[260ms] ease-out group-data-solid/nav:bg-[color-mix(in_srgb,var(--haze)_88%,transparent)] group-data-solid/nav:shadow-[0_1px_2px_rgba(20,42,61,0.08),0_18px_36px_-24px_rgba(20,42,61,0.45)] group-data-solid/nav:backdrop-blur-[14px] group-data-solid/nav:backdrop-saturate-[1.4] group-data-solid/nav:[--nav-h:64px] max-[1000px]:grid-cols-[1fr_auto]">
        {/* Light tab cut into the top-left corner of the navy panel */}
        <div
          className={`${tab} ${notchLeft} justify-self-start rounded-br-(--notch) pr-7 pl-(--gutter) before:top-0 before:left-full after:top-full after:left-0 max-[1000px]:pr-[22px]`}
        >
          <Link
            className="flex items-center gap-2.5 font-display text-[1.22rem] font-bold tracking-[-0.02em] text-ink no-underline max-[640px]:text-[1.08rem]"
            to="/home"
            aria-label={m.home}
            onClick={() => setOpen(false)}
          >
            <img
              className="block h-[42px] w-auto max-[640px]:h-[34px]"
              src={wordmark}
              alt="Shigjetademy"
              width={168}
              height={42}
            />
          </Link>
        </div>

        {/* Links: white on the navy, the current page underlined in kraft */}
        <nav className="flex h-(--nav-h) items-center gap-[clamp(8px,2vw,28px)] max-[1000px]:hidden" aria-label={m.main}>
          {LINKS.map((l) =>
            l.groups ? (
              <div
                key={l.href}
                className="group/dd relative"
                data-dismissed={isDropdownDismissed || undefined}
                onPointerLeave={() => setIsDropdownDismissed(false)}
              >
                <Link to={l.href} activeOptions={{ exact: true }} className={`${navLinkClass} inline-flex items-center gap-1`}>
                  {l.label}
                  <ChevronDown
                    size={15}
                    strokeWidth={2.2}
                    className="transition-transform duration-200 ease-out group-focus-within/dd:rotate-180 group-hover/dd:rotate-180 group-data-dismissed/dd:rotate-0!"
                    aria-hidden="true"
                  />
                </Link>
                {/* pt bridges the gap so the menu stays open while the pointer travels to it */}
                <div className="invisible absolute top-full left-1/2 -translate-x-1/2 translate-y-1 pt-3 opacity-0 blur-[2px] transition-[opacity,translate,filter,visibility] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-focus-within/dd:visible group-focus-within/dd:translate-y-0 group-focus-within/dd:opacity-100 group-focus-within/dd:blur-none group-hover/dd:visible group-hover/dd:translate-y-0 group-hover/dd:opacity-100 group-hover/dd:blur-none group-data-dismissed/dd:invisible! group-data-dismissed/dd:opacity-0!">
                  <div className="grid w-[min(42rem,calc(100vw-48px))] grid-cols-2 rounded-[20px] bg-haze p-2 shadow-[0_1px_2px_rgba(20,42,61,0.08),0_24px_48px_-20px_rgba(20,42,61,0.5)]">
                    {l.groups.map((group) => (
                      <div key={group.title} role="group" aria-label={group.title} className="grid content-start gap-0.5 p-1 not-first:border-l not-first:border-rule not-first:pl-2">
                        <span className={MENU_GROUP_HEADING_CLASS} aria-hidden="true">
                          {group.title}
                        </span>
                        <ul className="grid gap-0.5">
                          {group.links.map((link) => (
                            <li key={link.href}>
                              <Link
                                to={link.href}
                                activeOptions={{ exact: true }}
                                className="group/item flex items-center gap-3 rounded-xl p-2.5 text-ink no-underline transition-colors duration-150 hover:bg-mist focus-visible:bg-mist"
                                onClick={handleDropdownPick}
                              >
                                <span className="grid size-10 flex-none place-items-center rounded-[11px] bg-green-wash text-green-deep transition-colors duration-150 group-hover/item:bg-white group-aria-[current=page]/item:bg-green-deep group-aria-[current=page]/item:text-white">
                                  <link.icon size={19} strokeWidth={1.8} aria-hidden="true" />
                                </span>
                                <span className="grid min-w-0 leading-tight">
                                  <span className="text-[1.05rem] font-semibold">{link.label}</span>
                                  <span className="mt-0.5 text-[0.9rem] text-ink-3">{link.hint}</span>
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Link key={l.href} to={l.href} activeOptions={{ exact: true }} className={navLinkClass}>
                {l.label}
              </Link>
            ),
          )}
        </nav>

        {/* Matching tab in the top-right corner */}
        <div
          className={`${tab} ${notchRight} justify-self-end rounded-bl-(--notch) pr-(--gutter) pl-[22px] before:top-0 before:right-full after:top-full after:right-0 max-[1000px]:pl-3.5`}
        >
          <div className="mr-1.5 max-[1000px]:hidden max-[1279px]:hidden">
            <LanguageSwitch />
          </div>
          <div className="mr-1 hidden min-[1001px]:max-[1279px]:block">
            <LanguageSwitch variant="compact" />
          </div>
          <NavAccountLinks isSignedIn={isSignedIn} onLogout={handleLogout} />
          <button
            type="button"
            className="hidden size-11 place-items-center rounded-full bg-transparent text-ink transition-transform duration-150 ease-out active:scale-[0.94] max-[1000px]:grid"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? m.closeMenu : m.openMenu}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? (
              <X size={22} strokeWidth={1.75} />
            ) : (
              <Menu size={22} strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      {/* Tablet and phone: links move into a sheet under the bar */}
      <div
        id="mobile-menu"
        className="hidden max-[1000px]:mt-2 max-[1000px]:grid max-[1000px]:gap-0.5 max-[1000px]:rounded-[22px] max-[1000px]:bg-haze max-[1000px]:px-5 max-[1000px]:pt-2 max-[1000px]:pb-5 max-[1000px]:shadow-[0_1px_2px_rgba(20,42,61,0.08),0_24px_48px_-24px_rgba(20,42,61,0.5)] [&[hidden]]:hidden!"
        hidden={!open}
      >
        {LINKS.map((l) =>
          l.groups ? (
            <MobileMenuGroup key={l.href} label={l.label} groups={l.groups} onNavigate={() => setOpen(false)} />
          ) : (
            <Link
              key={l.href}
              to={l.href}
              activeOptions={{ exact: true }}
              onClick={() => setOpen(false)}
              className={MOBILE_TOP_LINK_CLASS}
            >
              {l.label}
            </Link>
          ),
        )}
        <LanguageSwitch variant="menu" />
        <MenuAccountLinks isSignedIn={isSignedIn} onLogout={handleLogout} onNavigate={() => setOpen(false)} />
      </div>
    </header>
  );
}

const MENU_GROUP_HEADING_CLASS = "px-2.5 pt-1.5 pb-1 font-data text-[0.75rem] tracking-[0.08em] text-ink-3 uppercase";

const MOBILE_TOP_LINK_CLASS = "border-b border-rule px-1 py-3.5 font-display text-[1.35rem] font-semibold no-underline aria-[current=page]:text-green-deep";

interface MobileMenuGroupProps {
  label: string;
  groups: ReturnType<typeof getResourceGroups>;
  onNavigate: () => void;
}

/** A menu entry in the phone menu that opens to show its pages, like the dropdown on desktop */
function MobileMenuGroup({ label, groups, onNavigate }: MobileMenuGroupProps) {
  const [isOpen, setIsOpen] = useState(false);
  const listId = `mobile-menu-${label.toLowerCase().replace(/\W+/g, "-")}`;
  return (
    <div className="grid border-b border-rule">
      <button
        type="button"
        aria-expanded={isOpen}
        aria-controls={listId}
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center justify-between bg-transparent px-1 py-3.5 text-left font-display text-[1.35rem] font-semibold text-ink"
      >
        {label}
        <ChevronDown size={20} strokeWidth={2} aria-hidden="true" className={`text-ink-2 transition-transform duration-200 ease-out motion-reduce:transition-none ${isOpen ? "rotate-180" : ""}`} />
      </button>
      <div
        id={listId}
        className={`grid transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        inert={!isOpen}
      >
        <div className="grid gap-3 overflow-hidden pb-2">
          {groups.map((group) => (
            <div key={group.title} role="group" aria-label={group.title} className="grid gap-0.5">
              <span className={MENU_GROUP_HEADING_CLASS} aria-hidden="true">
                {group.title}
              </span>
              {group.links.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  activeOptions={{ exact: true }}
                  onClick={onNavigate}
                  className="group/item flex items-center gap-3 rounded-xl py-2 pr-1 pl-1 text-ink no-underline"
                >
                  <span className="grid size-10 flex-none place-items-center rounded-[11px] bg-green-wash text-green-deep group-aria-[current=page]/item:bg-green-deep group-aria-[current=page]/item:text-white">
                    <link.icon size={19} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <span className="grid min-w-0 leading-tight">
                    <span className="text-[1.08rem] font-semibold">{link.label}</span>
                    <span className="mt-0.5 text-[0.9rem] text-ink-3">{link.hint}</span>
                  </span>
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const DESKTOP_LINK_CLASS =
  "inline-flex min-h-11 shrink-0 whitespace-nowrap items-center gap-[7px] rounded-full px-3.5 text-[1.065rem] font-semibold text-ink no-underline transition-[background-color,scale] duration-200 ease-out hover:bg-mist-deep active:scale-[0.97] max-[1000px]:hidden [&_svg]:text-green-deep";

interface NavAccountLinksProps {
  isSignedIn: boolean;
  onLogout: () => Promise<void>;
}

/** Log in and Sign up for visitors; Log out and the dashboard once signed in */
function NavAccountLinks({ isSignedIn, onLogout }: NavAccountLinksProps) {
  const m = useMessages(navMessages);
  if (isSignedIn) {
    return (
      <>
        <button type="button" className={`${DESKTOP_LINK_CLASS} cursor-pointer bg-transparent`} onClick={() => void onLogout()}>
          {m.logOut}
        </button>
        <Link className="button button--primary ml-1.5 min-h-11 shrink-0 gap-1.5 px-4.5 whitespace-nowrap text-[1.065rem] max-[1000px]:hidden" to="/dashboard">
          {m.dashboard}
        </Link>
      </>
    );
  }
  return (
    <>
      <Link className={DESKTOP_LINK_CLASS} to="/login">
        {m.logIn}
      </Link>
      <Link className="button button--primary ml-1.5 min-h-11 shrink-0 gap-1.5 px-4.5 whitespace-nowrap text-[1.065rem] max-[1000px]:hidden" to="/signup">
        {m.signUp}
      </Link>
    </>
  );
}

interface MenuAccountLinksProps extends NavAccountLinksProps {
  onNavigate: () => void;
}

/** The phone menu's pair of account buttons, matching the bar's */
function MenuAccountLinks({ isSignedIn, onLogout, onNavigate }: MenuAccountLinksProps) {
  const m = useMessages(navMessages);
  if (isSignedIn) {
    return (
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button type="button" className="button button--ghost" onClick={() => void onLogout()}>
          {m.logOut}
        </button>
        <Link className="button button--primary" to="/dashboard" onClick={onNavigate}>
          {m.dashboard}
        </Link>
      </div>
    );
  }
  return (
    <div className="mt-3 grid grid-cols-2 gap-2.5">
      <Link className="button button--ghost" to="/login" onClick={onNavigate}>
        {m.logIn}
      </Link>
      <Link className="button button--primary" to="/signup" onClick={onNavigate}>
        {m.signUp}
      </Link>
    </div>
  );
}

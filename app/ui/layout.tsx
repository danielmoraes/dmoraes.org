/**
 * The only page shell. Every route renders through this so type, measure, and
 * theme stay identical across the site.
 */
import type { Handle, RemixNode } from "remix/ui";
import { css } from "remix/ui";
import { Moon, Sun } from "lucide-static";

import { routes } from "../routes.ts";

export interface LayoutProps {
  children?: RemixNode;
  /** Appended to the site name in <title>. Omit on the home page. */
  title?: string;
  description?: string;
  /** Absolute path of the current page, used for the canonical URL. */
  path?: string;
  /**
   * Path of this page's standalone `.md` sibling, if it has one (e.g.
   * `/posts/foo.md`) — rendered as a discovery `<link>`. Content
   * negotiation (see app/utils/negotiate.ts) already serves Markdown from
   * the canonical URL without this; it's a complementary discovery path
   * for agents that follow links rather than send an Accept header.
   */
  markdownHref?: string;
}

const SITE_NAME = "Daniel Bastos Moraes";
const SITE_URL = "https://dmoraes.org";
/** Also used by PersonSchema's JSON-LD `description` — one accurate sentence, not two. */
export const DEFAULT_DESCRIPTION =
  "Daniel Bastos Moraes works at Form Factory, leading the engineering team building headless commerce for enterprise brands. Previously computer vision at Samsung Research, and a Master of Computer Science at Unicamp.";

// Outfit for body and UI, Newsreader for h1, JetBrains Mono for code, dates, and
// labels. Self-hosted latin subsets in public/fonts/ (re-check the content with
// `grep -rhoP '[^\x00-\x7F]' content/ app/` before adding non-latin text).
//
// One row per face, driving the preload links and both @font-face rules.
// Filenames carry a content hash because router.tsx pins fonts/ `immutable`.
// `ascent`, `descent`, and `sizeAdjust` come from `npx fontpie` and size the
// local fallback like the webfont, so the swap doesn't shift layout. Outfit's
// are narrowed a further 1.5%, measured against this site's own prose.
const FONT_FACES = [
  {
    family: "Outfit",
    weight: 400,
    href: "/fonts/outfit-400.71f028fd.woff2",
    preload: true,
    fallback: { local: "Arial", ascent: "101.36%", descent: "26.35%", sizeAdjust: "98.66%" },
  },
  {
    family: "Outfit",
    weight: 500,
    href: "/fonts/outfit-500.fc9bff94.woff2",
    preload: true,
    fallback: { local: "Arial", ascent: "101.11%", descent: "26.29%", sizeAdjust: "98.90%" },
  },
  {
    family: "Outfit",
    weight: 600,
    href: "/fonts/outfit-600.8cfe15c2.woff2",
    fallback: { local: "Arial Bold", ascent: "107.61%", descent: "27.98%", sizeAdjust: "92.93%" },
  },
  {
    family: "Newsreader",
    weight: 600,
    href: "/fonts/newsreader-600.f0a562e8.woff2",
    preload: true,
    fallback: {
      local: "Times New Roman Bold",
      ascent: "71.67%",
      descent: "25.84%",
      sizeAdjust: "102.56%",
    },
  },
  {
    family: "JetBrains Mono",
    weight: 400,
    href: "/fonts/jetbrains-mono-400.14425ba9.woff2",
    fallback: { local: "Courier New", ascent: "102.02%", descent: "30%", sizeAdjust: "99.98%" },
  },
  {
    family: "JetBrains Mono",
    weight: 500,
    href: "/fonts/jetbrains-mono-500.cb182fee.woff2",
    fallback: { local: "Courier New", ascent: "102.02%", descent: "30%", sizeAdjust: "99.98%" },
  },
];

// Single source of truth for --bg in both themes, so the theme-color meta
// (colors the mobile browser chrome) can't drift from the page background —
// see THEME_TOKENS_CSS and the two theme scripts below.
const THEME_COLOR_LIGHT = "#fffcf0";
const THEME_COLOR_DARK = "#100f0f";

export function Layout(handle: Handle<LayoutProps>) {
  return () => {
    let {
      children,
      title,
      description = DEFAULT_DESCRIPTION,
      path = "/",
      markdownHref,
    } = handle.props;
    let fullTitle = title ? `${title} — ${SITE_NAME}` : SITE_NAME;

    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          {/* Default is light, matching THEME_TOKENS_CSS's root. The init
              script below corrects it (to the OS preference or a stored
              override) before first paint — must stay before that script in
              document order so the script can find it. */}
          <meta name="theme-color" id="theme-color-meta" content={THEME_COLOR_LIGHT} />
          {/* Blocking, before any paint: reads the stored theme choice and
              stamps it on <html>, and syncs the theme-color meta above, so
              there is no flash of the wrong theme or browser chrome color.
              Silent no-op if a visitor never touched the toggle — the OS
              media query still drives it. */}
          <script innerHTML={THEME_INIT_SCRIPT} />
          <style innerHTML={THEME_TOKENS_CSS} />
          {/* Without a preload, the browser only discovers a font once it parses
              the CSSOM rule that needs it. `crossOrigin` is required even
              though the fonts are same-origin: without it the browser fetches
              the file twice and the preload is wasted. */}
          {FONT_FACES.filter((face) => face.preload).map((face) => (
            <link
              key={face.href}
              rel="preload"
              as="font"
              type="font/woff2"
              href={face.href}
              crossOrigin="anonymous"
            />
          ))}
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
          {/* iOS ignores rel="icon" for home-screen bookmarks — needs its own
              PNG. Not theme-mirrored either, same reasoning as the favicon:
              square (iOS applies its own corner mask), regenerate by
              rendering the mark at 512px+ and downsizing, see AGENTS.md. */}
          <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
          <title>{fullTitle}</title>
          <meta name="description" content={description} />
          <link rel="canonical" href={`${SITE_URL}${path}`} />
          <meta property="og:title" content={fullTitle} />
          <meta property="og:description" content={description} />
          <meta property="og:url" content={`${SITE_URL}${path}`} />
          <meta property="og:type" content="website" />
          <meta property="og:image" content={`${SITE_URL}/og-image.png`} />
          <link rel="alternate" type="application/atom+xml" title={SITE_NAME} href="/feed.xml" />
          <link
            rel="alternate"
            type="application/rss+xml"
            title={SITE_NAME}
            href={routes.rss.href()}
          />
          {markdownHref && <link rel="alternate" type="text/markdown" href={markdownHref} />}
          {/* Vercel Web Analytics' plain-script integration, not the
              @vercel/analytics React package — this site has no client
              hydration to hang a component on. Vercel serves this path
              automatically once Web Analytics is enabled on the project. */}
          <script defer src="/_vercel/insights/script.js" />
        </head>
        <body mix={bodyStyle}>
          <main mix={mainStyle}>{children}</main>
          <Footer />
          {/* Runs after the footer above it exists in the DOM. Not a Remix
              clientEntry on purpose — this is the only interactive thing on
              the site, and hydrating the whole UI runtime for one button
              would cost far more than it's worth. */}
          <script innerHTML={THEME_TOGGLE_SCRIPT} />
        </body>
      </html>
    );
  };
}

/** Contact and RSS only. Posts and Quotes live in the home page's nav instead. */
function Footer() {
  return () => (
    <footer mix={footerStyle}>
      <a href="https://twitter.com/danielmoraes" target="_blank" rel="noopener noreferrer">
        @danielmoraes
      </a>
      <MailLink />
      <a href="https://github.com/danielmoraes" target="_blank" rel="noopener noreferrer">
        GitHub
      </a>
      <a href="https://linkedin.com/in/danielbmoraes" target="_blank" rel="noopener noreferrer">
        LinkedIn
      </a>
      <a href={routes.rss.href()}>RSS</a>
      <button id="theme-toggle" type="button" aria-label="Toggle theme" mix={themeToggleStyle}>
        <span class="icon-sun" innerHTML={resizeIcon(Sun)} />
        <span class="icon-moon" innerHTML={resizeIcon(Moon)} />
      </button>
    </footer>
  );
}

/**
 * Assembled at render time so the address is not a literal in the HTML source.
 * Stops the dumbest scrapers; anyone determined still gets it.
 */
function MailLink() {
  return () => {
    let user = "daniel";
    let host = "dmoraes.org";
    return <a href={`mailto:${user}@${host}`}>Email</a>;
  };
}

/** Lucide icons ship at 24x24; this button wants them small and unlabeled. */
function resizeIcon(svg: string): string {
  return svg.replace('width="24"', 'width="16"').replace('height="24"', 'height="16"');
}

/**
 * Theme tokens, defined on <html> rather than through the `css` mixin so a
 * plain attribute selector can override them — the mixin scopes styles to a
 * generated class on <body>, which a `<head>`-run script can't reach before
 * <body> exists.
 *
 * Three layers, in order: system preference by default, `data-theme="dark"`
 * or `="light"` overrides it either direction once a visitor picks one.
 */
// Same latin unicode-range Google Fonts itself serves this subset under —
// keeps a future non-latin character (see the comment above FONT_FACES) from
// silently rendering as tofu instead of falling through the stack.
const LATIN_UNICODE_RANGE =
  "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD";

const FONT_FACE_CSS = FONT_FACES.map(
  ({ family, weight, href, fallback }) => `
@font-face {
  font-family: "${family}";
  font-style: normal;
  font-weight: ${weight};
  font-display: fallback;
  src: url("${href}") format("woff2");
  unicode-range: ${LATIN_UNICODE_RANGE};
}
@font-face {
  font-family: "${family} Fallback";
  font-style: normal;
  font-weight: ${weight};
  src: local("${fallback.local}");
  ascent-override: ${fallback.ascent};
  descent-override: ${fallback.descent};
  line-gap-override: 0%;
  size-adjust: ${fallback.sizeAdjust};
}`,
).join("");

// Flexoki (https://stephango.com/flexoki). Shared by the OS-preference and
// manual-override rules below. Every text color clears WCAG AA on --bg, but
// light --muted misses it on --surface, so text on a surface uses --text.
const DARK_TOKENS = `
  --bg: ${THEME_COLOR_DARK};
  --surface: #1c1b1a;
  --text: #cecdc3;
  --muted: #878580;
  --accent: #e8705f;
  --accent-hover: #f89a8a;
  --accent-wash: rgba(232, 112, 95, 0.22);
  --rule: #282726;
  --rule-strong: #343331;
`;

const THEME_TOKENS_CSS = `
${FONT_FACE_CSS}

/* Cross-document View Transitions: a light cross-fade between full page
   navigations (this site has no client-side routing — every link is a real
   navigation, see AGENTS.md). Both the outgoing and incoming page need this
   rule for the browser to animate the pair, which every page gets for free
   since they all render through this same Layout. Pure CSS, no JS, no
   opt-out needed for unsupported browsers — they just navigate normally.
   Deliberately no custom ::view-transition-* rules: the UA default is
   already a simple fade, which is the "minimal" version of this. */
@view-transition {
  navigation: auto;
}

html {
  --sans: "Outfit", "Outfit Fallback", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  --serif: "Newsreader", "Newsreader Fallback", Georgia, "Times New Roman", serif;
  --mono: "JetBrains Mono", "JetBrains Mono Fallback", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --bg: ${THEME_COLOR_LIGHT};
  --surface: #f2f0e5;
  --text: #100f0f;
  --muted: #6f6e69;
  --accent: #af3029;
  --accent-hover: #942822;
  --accent-wash: rgba(175, 48, 41, 0.14);
  --rule: #e6e4d9;
  --rule-strong: #dad8ce;
}
@media (prefers-color-scheme: dark) {
  html:not([data-theme="light"]) {${DARK_TOKENS}}
}
html[data-theme="dark"] {${DARK_TOKENS}}

::selection { background: var(--accent-wash); color: var(--text); }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }

/* Icon swap follows the same three layers — CSS-only, so it resolves before
   paint with no script needed beyond the attribute set above. */
#theme-toggle .icon-moon { display: none; }
@media (prefers-color-scheme: dark) {
  html:not([data-theme="light"]) #theme-toggle .icon-sun { display: none; }
  html:not([data-theme="light"]) #theme-toggle .icon-moon { display: block; }
}
html[data-theme="dark"] #theme-toggle .icon-sun { display: none; }
html[data-theme="dark"] #theme-toggle .icon-moon { display: block; }
html[data-theme="light"] #theme-toggle .icon-sun { display: block; }
html[data-theme="light"] #theme-toggle .icon-moon { display: none; }
`.trim();

// Both scripts below render via `innerHTML`, not `<script>{code}</script>` —
// JSX text children get HTML-escaped (`&&` -> `&amp;&amp;`), which corrupts
// real JavaScript. `innerHTML` renders the string verbatim.
const THEME_INIT_SCRIPT = `
(function () {
  var stored = null
  try {
    stored = localStorage.getItem('theme')
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored)
    }
  } catch (e) {}

  // Keeps mobile browser chrome (the theme-color meta) matching the page,
  // including the case a stored choice overrides the OS preference — a
  // plain \`media\` attribute on the meta tag can't express that override.
  var media = window.matchMedia('(prefers-color-scheme: dark)')
  function syncThemeColor() {
    var meta = document.getElementById('theme-color-meta')
    if (!meta) return
    var dark = stored === 'dark' || (stored !== 'light' && media.matches)
    meta.setAttribute('content', dark ? '${THEME_COLOR_DARK}' : '${THEME_COLOR_LIGHT}')
  }
  syncThemeColor()
  // Only OS-driven when there's no stored override, same cascade as the CSS.
  media.addEventListener('change', function () {
    if (stored !== 'light' && stored !== 'dark') syncThemeColor()
  })
})()
`.trim();

const THEME_TOGGLE_SCRIPT = `
(function () {
  var button = document.getElementById('theme-toggle')
  if (!button) return

  // The icon itself is CSS-only (see THEME_TOKENS_CSS) — this only needs to
  // flip the attribute, persist it, and keep the accessible label honest.
  function current() {
    var attr = document.documentElement.getAttribute('data-theme')
    if (attr === 'light' || attr === 'dark') return attr
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  }

  function updateLabel() {
    var target = current() === 'dark' ? 'light' : 'dark'
    button.setAttribute('aria-label', 'Switch to ' + target + ' theme')
    button.title = button.getAttribute('aria-label')
  }

  function syncThemeColor() {
    var meta = document.getElementById('theme-color-meta')
    if (meta) meta.setAttribute('content', current() === 'dark' ? '${THEME_COLOR_DARK}' : '${THEME_COLOR_LIGHT}')
  }

  button.addEventListener('click', function () {
    var next = current() === 'dark' ? 'light' : 'dark'
    document.documentElement.setAttribute('data-theme', next)
    try {
      localStorage.setItem('theme', next)
    } catch (e) {}
    updateLabel()
    syncThemeColor()
  })

  updateLabel()
})()
`.trim();

const bodyStyle = css({
  margin: 0,
  padding: "0 24px",
  background: "var(--bg)",
  color: "var(--text)",
  font: "400 1.0625rem/1.72 var(--sans)",
  WebkitFontSmoothing: "antialiased",
  MozOsxFontSmoothing: "grayscale",
  textRendering: "optimizeLegibility",
});

const mainStyle = css({
  maxWidth: "38rem",
  margin: "0 auto",
  paddingTop: "5.5rem",
  "@media (max-width: 480px)": { paddingTop: "3.5rem" },

  "& h1": {
    fontFamily: "var(--serif)",
    margin: "0 0 0.9rem",
    fontSize: "2.125rem",
    lineHeight: 1.15,
    fontWeight: 600,
    letterSpacing: "-0.025em",
    "@media (max-width: 480px)": { fontSize: "1.875rem" },
  },
  "& h2": {
    margin: "2.25rem 0 0.75rem",
    fontSize: "1.375rem",
    lineHeight: 1.35,
    fontWeight: 500,
    letterSpacing: "-0.015em",
  },
  "& h3": {
    margin: "1.75rem 0 0.5rem",
    fontSize: "1.0625rem",
    fontWeight: 600,
  },
  "& p": { margin: "0 0 1.15rem" },
  "& a": {
    color: "var(--accent)",
    fontWeight: 500,
    textDecoration: "underline",
    textUnderlineOffset: "3px",
    textDecorationThickness: "1px",
    textDecorationColor: "color-mix(in srgb, var(--accent) 40%, transparent)",
    transition: "color 0.18s ease, text-decoration-color 0.18s ease",
  },
  "& a:hover": {
    color: "var(--accent-hover)",
    textDecorationColor: "var(--accent-hover)",
  },
  "& ul, & ol": { margin: "0 0 1.15rem", paddingLeft: "1.35rem" },
  "& li": { margin: "0 0 0.4rem" },
  "& li::marker": { color: "var(--muted)" },
  "& blockquote": {
    margin: "1.5rem 0",
    paddingLeft: "1.15rem",
    borderLeft: "2px solid var(--rule-strong)",
    color: "var(--muted)",
  },
  "& blockquote > :last-child": { marginBottom: 0 },
  "& code": {
    padding: "0.12em 0.32em",
    borderRadius: "3px",
    background: "var(--surface)",
    color: "var(--text)",
    fontFamily: "var(--mono)",
    fontSize: "0.875em",
  },
  "& pre": {
    overflowX: "auto",
    margin: "1.5rem 0",
    padding: "0.9rem 1.1rem",
    border: "1px solid var(--rule)",
    borderRadius: "6px",
    background: "var(--surface)",
    fontSize: "0.8125rem",
    lineHeight: 1.6,
  },
  "& pre code": { padding: 0, background: "none", fontSize: "inherit" },
  "& hr": { margin: "2.5rem 0", border: 0, borderTop: "1px solid var(--rule)" },
  "& img": { maxWidth: "100%", height: "auto" },
});

const footerStyle = css({
  maxWidth: "38rem",
  margin: "4rem auto 0",
  padding: "1.75rem 0 3rem",
  borderTop: "1px solid var(--rule)",
  display: "flex",
  alignItems: "center",
  flexWrap: "wrap",
  gap: "1.25rem",
  fontSize: "0.875rem",
  // No text-decoration at rest, on purpose — the border-bottom (present but
  // transparent) is what animates on hover. text-decoration-color barely
  // transitions across browsers; border-color does it smoothly.
  "& a": {
    color: "var(--muted)",
    textDecoration: "none",
    borderBottom: "1px solid transparent",
    paddingBottom: "1px",
    transition: "color 0.18s ease, border-color 0.18s ease",
  },
  "& a:hover": {
    color: "var(--text)",
    borderColor: "var(--accent)",
  },
});

const themeToggleStyle = css({
  appearance: "none",
  display: "inline-flex",
  alignItems: "center",
  border: 0,
  padding: 0,
  marginLeft: "auto",
  background: "transparent",
  color: "var(--muted)",
  cursor: "pointer",
  transition: "color 0.18s ease",
  "&:hover": { color: "var(--text)" },
  "& svg": { display: "block" },
});

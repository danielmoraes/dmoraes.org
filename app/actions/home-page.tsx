import { css } from "remix/ui";

import { Layout } from "../ui/layout.tsx";
import { DevordSchema } from "../ui/devord-schema.tsx";
import { PersonSchema } from "../ui/person-schema.tsx";
import { SiteNav } from "../ui/site-nav.tsx";

/**
 * Mirrors the JSX below for the text/markdown representation (see
 * app/utils/negotiate.ts). Kept as a separate hand-written constant rather
 * than generated from the JSX — the JSX is deliberately untouched beyond
 * the two section headings and the Devord line, so the carefully-tuned bio
 * copy carries minimal risk of a rendering regression. Update both when the
 * bio copy changes.
 */
export const HOME_MARKDOWN = `# Daniel Bastos Moraes

## Now

I work at [Form Factory](https://formfactory.dev), where I lead the engineering team building headless commerce for enterprise brands.

I also run [Devord](https://devord.com), a small custom software development company — reach out if you have a project.

On the side, I like working on personal open source projects, reading, and spending time with my wife and two kids.

## Background

I've spent 17+ years writing software: computer vision at [Samsung Research](https://research.samsung.com/srbr) and [HOOBOX](https://hoobox.one), then a decade of frontend and full-stack work across marketplaces, finance, streaming, and health. Along the way I did a [Master of Computer Science](https://scholar.google.com/citations?user=HIV5H5sAAAAJ&hl=en) at Unicamp on machine learning, in the [Recod lab](https://recod.ai/). Long before that, I built games and websites nobody remembers.
`;

export function HomePage() {
  return () => (
    <Layout>
      <PersonSchema />
      <DevordSchema />
      <h1>Daniel Bastos Moraes</h1>

      <SiteNav current="home" />

      <h2 mix={sectionLabelStyle}>Now</h2>

      <p>
        I work at{" "}
        <a href="https://formfactory.dev" target="_blank" rel="noopener noreferrer">
          Form Factory
        </a>
        , where I lead the engineering team building headless commerce for enterprise brands.
      </p>

      <p>
        I also run{" "}
        <a href="https://devord.com" target="_blank" rel="noopener noreferrer">
          Devord
        </a>
        , a small custom software development company — reach out if you have a project.
      </p>

      <p>
        On the side, I like working on personal open source projects, reading, and spending time
        with my wife and two kids.
      </p>

      <h2 mix={sectionLabelStyle}>Background</h2>

      <p>
        I've spent 17+ years writing software: computer vision at{" "}
        <a href="https://research.samsung.com/srbr" target="_blank" rel="noopener noreferrer">
          Samsung Research
        </a>{" "}
        and{" "}
        <a href="https://hoobox.one" target="_blank" rel="noopener noreferrer">
          HOOBOX
        </a>
        , then a decade of frontend and full-stack work across marketplaces, finance, streaming, and
        health. Along the way I did a{" "}
        <a
          href="https://scholar.google.com/citations?user=HIV5H5sAAAAJ&hl=en"
          target="_blank"
          rel="noopener noreferrer"
        >
          Master of Computer Science
        </a>{" "}
        at Unicamp on machine learning, in the{" "}
        <a href="https://recod.ai/" target="_blank" rel="noopener noreferrer">
          Recod lab
        </a>
        . Long before that, I built games and websites nobody remembers.
      </p>
    </Layout>
  );
}

// Overrides the layout's global h2 style — same reasoning as PostsIndexPage's
// yearStyle: a section label should read as a quiet marker, not a headline.
// Still a real <h2> for the heading structure, just styled to recede.
const sectionLabelStyle = css({
  color: "var(--muted)",
  fontFamily: "var(--mono)",
  fontSize: "0.75rem",
  fontWeight: 500,
  letterSpacing: "0.06em",
  textTransform: "uppercase",
  margin: "2.5rem 0 0.6rem",
});

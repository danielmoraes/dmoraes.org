import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { loadPosts } from "../data/posts.ts";
import { router } from "../router.tsx";
import { routes } from "../routes.ts";

const ORIGIN = "http://localhost";

function fetchPath(path: string, headers?: HeadersInit): Promise<Response> {
  return router.fetch(new Request(ORIGIN + path, { headers }));
}

describe("home", () => {
  it("renders the bio and the link row", async () => {
    let response = await fetchPath(routes.home.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.match(body, /I work at/);
    assert.match(body, /Form Factory/);
    assert.match(body, /two kids/);
  });

  it("never links to the resume", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());
    assert.equal(body.includes("/r/"), false);
  });
});

describe("quotes", () => {
  it("is reachable and carries the quotes", async () => {
    let response = await fetchPath(routes.quotes.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.match(body, /Linus Torvalds/);
  });

  it("is linked next to Posts on the home page, not from the footer", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());
    let footer = /<footer[^>]*>.*?<\/footer>/s.exec(body)?.[0] ?? "";

    assert.match(body, /href="\/quotes"/);
    assert.equal(footer.includes("/quotes"), false);
  });
});

describe("site nav", () => {
  it("shows all three sections everywhere, current one not a link", async () => {
    let home = await fetchPath(routes.home.href()).then((response) => response.text());
    let posts = await fetchPath(routes.posts.index.href()).then((response) => response.text());
    let quotes = await fetchPath(routes.quotes.href()).then((response) => response.text());

    // Every page names all three sections by label...
    for (let body of [home, posts, quotes]) {
      assert.match(body, />Home</);
      assert.match(body, />Posts</);
      assert.match(body, />Quotes</);
    }

    // ...but the current one is marked, not linked.
    assert.match(home, /aria-current="page">Home</);
    assert.equal(home.includes('href="/"'), false);
    assert.match(home, /href="\/posts"/);
    assert.match(home, /href="\/quotes"/);

    assert.match(posts, /aria-current="page">Posts</);
    assert.equal(posts.includes('href="/posts"'), false);
    assert.match(posts, /href="\/"/);
    assert.match(posts, /href="\/quotes"/);

    assert.match(quotes, /aria-current="page">Quotes</);
    assert.equal(quotes.includes('href="/quotes"'), false);
    assert.match(quotes, /href="\/"/);
    assert.match(quotes, /href="\/posts"/);
  });

  it("appears once per page — no separate 'back' link", async () => {
    let body = await fetchPath(routes.quotes.href()).then((response) => response.text());
    assert.equal(/←/.test(body), false);
  });

  it("also appears on pages that aren't one of the three sections, with none marked current", async () => {
    let notFound = await fetchPath("/nope").then((response) => response.text());
    let privacy = await fetchPath(routes.privacy.href()).then((response) => response.text());
    let about = await fetchPath(routes.about.href()).then((response) => response.text());
    let contact = await fetchPath(routes.contact.href()).then((response) => response.text());

    for (let body of [notFound, privacy, about, contact]) {
      assert.match(body, /href="\/"/);
      assert.match(body, /href="\/posts"/);
      assert.match(body, /href="\/quotes"/);
      assert.equal(body.includes("aria-current"), false);
    }
  });
});

describe("theme toggle", () => {
  it("sets the theme attribute before any styling, to avoid a flash of the wrong theme", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());

    let scriptIndex = body.indexOf("data-theme");
    let styleIndex = body.indexOf("<style");

    assert.equal(scriptIndex > -1, true);
    assert.equal(styleIndex > -1, true);
    assert.equal(scriptIndex < styleIndex, true);
  });

  it("renders the toggle button on every page", async () => {
    let body = await fetchPath(routes.quotes.href()).then((response) => response.text());
    assert.match(body, /id="theme-toggle"/);
  });
});

describe("feeds, sitemap, and robots.txt", () => {
  it("serves an Atom feed", async () => {
    let response = await fetchPath(routes.feed.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /atom\+xml/);
    assert.match(body, /<feed xmlns="http:\/\/www\.w3\.org\/2005\/Atom">/);
  });

  it("serves an RSS feed with every post and no resume", async () => {
    let response = await fetchPath(routes.rss.href());
    let body = await response.text();
    let posts = await loadPosts();

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Content-Type"), "application/rss+xml; charset=utf-8");
    assert.equal(response.headers.get("Cache-Control"), "public, max-age=3600, s-maxage=86400");
    assert.equal(body.match(/<item>/g)?.length, posts.length);
    for (let post of posts) {
      assert.equal(body.includes(`<link>https://dmoraes.org/posts/${post.slug}</link>`), true);
    }
    assert.equal(body.includes("/r/"), false);
  });

  it("advertises both feeds in <head> and links RSS last in the footer", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());
    let footer = /<footer[^>]*>.*?<\/footer>/s.exec(body)?.[0] ?? "";
    let labels = [...footer.matchAll(/<a [^>]*>([^<]*)<\/a>/g)].map((match) => match[1]!.trim());

    assert.match(
      body,
      /<link rel="alternate" type="application\/atom\+xml"[^>]*href="\/feed\.xml"/,
    );
    assert.match(
      body,
      /<link rel="alternate" type="application\/rss\+xml" title="Daniel Bastos Moraes" href="\/rss\.xml"/,
    );
    assert.deepEqual(labels, ["@danielmoraes", "Email", "GitHub", "LinkedIn", "RSS"]);
    assert.match(footer, /href="\/rss\.xml"/);
  });

  it("serves a sitemap with every public page and post, but not the resume", async () => {
    let response = await fetchPath(routes.sitemap.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.equal(response.headers.get("Content-Type"), "application/xml; charset=utf-8");
    assert.match(body, /<loc>https:\/\/dmoraes\.org\/<\/loc>/);
    assert.match(body, /<loc>https:\/\/dmoraes\.org\/quotes<\/loc>/);
    for (let post of await loadPosts()) {
      assert.equal(body.includes(`<loc>https://dmoraes.org/posts/${post.slug}</loc>`), true);
    }
    assert.match(body, /<loc>https:\/\/dmoraes\.org\/posts<\/loc>/);
    assert.match(body, /<loc>https:\/\/dmoraes\.org\/about<\/loc>/);
    assert.match(body, /<loc>https:\/\/dmoraes\.org\/contact<\/loc>/);
    assert.match(body, /<loc>https:\/\/dmoraes\.org\/privacy<\/loc>/);
    assert.equal(body.includes("/r/"), false);
  });

  it("points robots.txt at the sitemap without mentioning the resume", async () => {
    let response = await fetchPath("/robots.txt");
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.match(body, /^Sitemap: https:\/\/dmoraes\.org\/sitemap\.xml$/m);
    assert.equal(body.includes("/r/"), false);
    assert.equal(body.includes("Disallow"), false);
  });
});

describe("markdown content negotiation", () => {
  it("serves markdown instead of HTML when asked, with Vary: Accept on both", async () => {
    let markdown = await fetchPath(routes.home.href(), { Accept: "text/markdown" });
    let html = await fetchPath(routes.home.href());

    assert.match(markdown.headers.get("Content-Type") ?? "", /text\/markdown/);
    assert.match(await markdown.text(), /^# Daniel Bastos Moraes/);
    assert.match(markdown.headers.get("Vary") ?? "", /Accept/);

    assert.match(html.headers.get("Content-Type") ?? "", /text\/html/);
    assert.match(html.headers.get("Vary") ?? "", /Accept/);
  });

  it("responds on quotes and posts too, not just home", async () => {
    let quotes = await fetchPath(routes.quotes.href(), { Accept: "text/markdown" });
    let posts = await fetchPath(routes.posts.index.href(), { Accept: "text/markdown" });

    assert.match(await quotes.text(), /^# Quotes/);
    assert.match(await posts.text(), /^# Posts/);
  });

  it("406s when markdown is explicitly the only acceptable type it can't produce", async () => {
    let response = await fetchPath(routes.home.href(), { Accept: "application/pdf" });
    assert.equal(response.status, 406);
  });

  it("is not fooled by a real browser Accept header into serving markdown", async () => {
    let chrome =
      "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8";
    let response = await fetchPath(routes.home.href(), { Accept: chrome });
    assert.match(response.headers.get("Content-Type") ?? "", /text\/html/);
  });
});

describe(".md sibling routes", () => {
  it("serve markdown unconditionally on quotes and posts, regardless of Accept", async () => {
    let quotes = await fetchPath(routes.quotesMarkdown.href(), { Accept: "text/html" });
    let postsIndex = await fetchPath(routes.posts.indexMarkdown.href(), { Accept: "text/html" });
    let post = await fetchPath(
      routes.posts.showMarkdown.href({ slug: "stop-putting-off-your-decisions" }),
    );

    for (let response of [quotes, postsIndex, post]) {
      assert.match(response.headers.get("Content-Type") ?? "", /text\/markdown/);
    }
    assert.match(await post.text(), /^# Stop putting off your decisions/);
  });

  it("404s a post .md sibling for an unknown slug", async () => {
    let response = await fetchPath(routes.posts.showMarkdown.href({ slug: "no-such-post" }));
    assert.equal(response.status, 404);
  });

  it("is advertised from the HTML page via Link header and <link rel=alternate>, only where a sibling exists", async () => {
    let posts = await fetchPath(routes.posts.index.href());
    let body = await posts.text();

    assert.match(posts.headers.get("Link") ?? "", /rel="alternate"; type="text\/markdown"/);
    assert.match(body, /rel="alternate" type="text\/markdown" href="\/posts\.md"/);

    // Home has no .md sibling — nothing to advertise.
    let home = await fetchPath(routes.home.href());
    assert.equal(home.headers.has("Link"), false);
  });
});

describe("not found", () => {
  it("gives agents a real 404 with a recoverable markdown body", async () => {
    let response = await fetchPath("/this-page-does-not-exist", { Accept: "text/markdown" });
    let body = await response.text();

    assert.equal(response.status, 404);
    assert.match(response.headers.get("Content-Type") ?? "", /text\/markdown/);
    assert.match(body, /\/this-page-does-not-exist/);
    assert.match(body, /\[Home\]\(\/\)/);
    assert.match(body, /\[Posts\]\(\/posts\)/);
  });

  it("styles the HTML 404 like the rest of the site", async () => {
    let response = await fetchPath("/this-page-does-not-exist");
    let body = await response.text();

    assert.equal(response.status, 404);
    assert.match(body, /id="theme-toggle"/);
    assert.match(body, /href="\/posts"/);
  });

  it("leaves the resume route's 404 untouched — still bare and identical either way", async () => {
    let response = await fetchPath("/r/wrong-token.pdf");
    assert.equal(response.status, 404);
    assert.equal(await response.text(), "Not Found");
  });
});

describe("privacy page", () => {
  it("is reachable with real content, not part of SiteNav or the footer", async () => {
    let response = await fetchPath(routes.privacy.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.equal(body.length > 500, true);
    assert.match(body, /Vercel Web Analytics/);

    let footer = /<footer[^>]*>.*?<\/footer>/s.exec(body)?.[0] ?? "";
    assert.equal(footer.includes("/privacy"), false);
  });
});

describe("about page", () => {
  it("is reachable with real content, not part of SiteNav or the footer", async () => {
    let response = await fetchPath(routes.about.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.equal(body.length > 500, true);
    assert.match(body, /Unicamp/);

    let footer = /<footer[^>]*>.*?<\/footer>/s.exec(body)?.[0] ?? "";
    assert.equal(footer.includes("/about"), false);
  });

  it("serves markdown too, and doesn't carry Devord JSON-LD (not mentioned there beyond prose)", async () => {
    let markdown = await fetchPath(routes.about.href(), { Accept: "text/markdown" });
    let html = await fetchPath(routes.about.href());
    let htmlBody = await html.text();

    assert.match(await markdown.text(), /^# About/);
    assert.equal(htmlBody.includes('"name":"Devord"'), false);
  });
});

describe("contact page", () => {
  it("is reachable with real content, not part of SiteNav or the footer", async () => {
    let response = await fetchPath(routes.contact.href());
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.equal(body.length > 500, true);
    assert.match(body, /contact@devord\.com/);

    let footer = /<footer[^>]*>.*?<\/footer>/s.exec(body)?.[0] ?? "";
    assert.equal(footer.includes("/contact"), false);
  });

  it("serves markdown too, and carries Devord's Organization JSON-LD", async () => {
    let markdown = await fetchPath(routes.contact.href(), { Accept: "text/markdown" });
    let html = await fetchPath(routes.contact.href());
    let htmlBody = await html.text();

    assert.match(await markdown.text(), /^# Contact/);
    assert.match(htmlBody, /"@type":"Organization"/);
    assert.match(htmlBody, /"name":"Devord"/);
    assert.match(htmlBody, /"email":"contact@devord\.com"/);
    assert.match(htmlBody, /"contactType":"sales"/);
    assert.match(htmlBody, /"@type":"PostalAddress"/);
    assert.match(htmlBody, /"postalCode":"01311-000"/);
    assert.match(htmlBody, /"addressCountry":"BR"/);
  });
});

describe("structured data and metadata", () => {
  it("carries Person JSON-LD on the home page, not Organization", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());

    assert.match(body, /"@type":"Person"/);
    assert.match(body, /"name":"Daniel Bastos Moraes"/);
  });

  it("also carries Devord's Organization JSON-LD on the home page, since Devord is mentioned there", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());

    assert.match(body, /"@type":"Organization"/);
    assert.match(body, /"name":"Devord"/);
    assert.match(body, /Devord/);
  });

  it("does not put Devord's JSON-LD on pages that don't mention Devord", async () => {
    let quotes = await fetchPath(routes.quotes.href()).then((response) => response.text());
    let posts = await fetchPath(routes.posts.index.href()).then((response) => response.text());

    for (let body of [quotes, posts]) {
      assert.equal(body.includes('"name":"Devord"'), false);
    }
  });

  it("has an og:image", async () => {
    let body = await fetchPath(routes.home.href()).then((response) => response.text());
    assert.match(body, /property="og:image" content="https:\/\/dmoraes\.org\/og-image\.png"/);
  });
});

describe("llms.txt", () => {
  it("is reachable and names when to use the site", async () => {
    let response = await fetchPath("/llms.txt");
    let body = await response.text();

    assert.equal(response.status, 200);
    assert.match(body, /When to use this site/);
  });
});

import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { renderRssFeed } from "./feeds.ts";

describe("renderRssFeed", () => {
  it("renders channel metadata and an escaped item", () => {
    let xml = renderRssFeed([
      {
        slug: "a-post",
        title: `Q&A: <b> "it's" fine`,
        date: "2013-06-24",
        body: "Fish & **chips**",
      },
    ]);
    let channel = xml.slice(0, xml.indexOf("<item>"));

    assert.match(xml, /<rss version="2\.0" xmlns:atom="http:\/\/www\.w3\.org\/2005\/Atom">/);
    assert.match(channel, /<title>Daniel Bastos Moraes<\/title>/);
    assert.match(channel, /<link>https:\/\/dmoraes\.org\/<\/link>/);
    assert.match(channel, /<description>[^<]+<\/description>/);
    assert.match(channel, /<language>en<\/language>/);
    assert.match(
      channel,
      /<atom:link rel="self" type="application\/rss\+xml" href="https:\/\/dmoraes\.org\/rss\.xml"\/>/,
    );

    assert.match(xml, /<title>Q&amp;A: &lt;b&gt; &quot;it&apos;s&quot; fine<\/title>/);
    assert.match(xml, /<link>https:\/\/dmoraes\.org\/posts\/a-post<\/link>/);
    assert.match(xml, /<guid isPermaLink="true">https:\/\/dmoraes\.org\/posts\/a-post<\/guid>/);
    assert.match(xml, /<pubDate>Mon, 24 Jun 2013 00:00:00 GMT<\/pubDate>/);
    // The body is HTML inside XML, so its own entities are escaped a second time.
    assert.match(
      xml,
      /<description>&lt;p&gt;Fish &amp;amp; &lt;strong&gt;chips&lt;\/strong&gt;&lt;\/p&gt;\s*<\/description>/,
    );
  });
});

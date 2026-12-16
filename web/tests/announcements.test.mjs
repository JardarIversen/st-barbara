import assert from "node:assert/strict";
import test from "node:test";
import { rankAnnouncements, announcementTeaser } from "../src/lib/announcements.ts";

const now = new Date("2026-11-10T12:00:00Z");
const notice = (fields) => ({
  _id: fields.title,
  slug: fields.title,
  status: "active",
  priority: "normal",
  publishedAt: "2026-11-08T10:00:00Z",
  body: [],
  ...fields,
});

test("something to attend or do outranks a report that merely expires soon", () => {
  const ranked = rankAnnouncements(
    [
      notice({ title: "collection", appliesUntil: "2026-11-15T23:00:00Z" }),
      notice({
        title: "trip",
        appliesUntil: "2026-11-15T23:00:00Z",
        relatedEvents: [{ title: "Messe", slug: "messe" }],
      }),
    ],
    now,
  );
  assert.deepEqual(ranked.map((item) => item.title), ["trip", "collection"]);
});

test("priority set by the editor outranks recency", () => {
  const ranked = rankAnnouncements(
    [
      notice({ title: "new" }),
      notice({
        title: "urgent",
        priority: "urgent",
        publishedAt: "2026-10-25T10:00:00Z",
      }),
    ],
    now,
  );
  assert.equal(ranked[0].title, "urgent");
});

test("cards use the summary, not the article or its Polish parallel text", () => {
  const body = [{ children: [{text: "Long article"}] }, {children: [{text: "Po polsku"}]}];
  assert.deepEqual(announcementTeaser({summary: "  Pick up\n wafers. ", body}), {text: "Pick up wafers.", field: "summary"});
  assert.deepEqual(announcementTeaser({body}), {text: "Long article", field: "body"});
  assert.equal(announcementTeaser({body: []}).text, "");
});

test("the 160-character limit includes the ellipsis and does not cut ordinary words", () => {
  const teaser = (summary) => announcementTeaser({summary, body: []}).text;
  assert.equal(teaser("a".repeat(160)), "a".repeat(160));
  assert.equal(teaser("x".repeat(156) + " next word"), "x".repeat(156) + "…");
  assert.equal(teaser("x".repeat(159) + " next word"), "x".repeat(159) + "…");
  assert.equal(teaser("😀".repeat(161)), "😀".repeat(159) + "…");
  const body = [{ children: [{text: "abc ".repeat(100)}] }];
  assert.ok(Array.from(announcementTeaser({body}).text).length <= 160);
});

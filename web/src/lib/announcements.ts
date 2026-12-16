import type { Announcement } from "@/sanity/types";

export const MAX_TEASER_LENGTH = 160;

// Show a complete short paragraph when an older notice has no editorial summary.
// Neither generating nor shortening a teaser changes the text on the detail page.
export function announcementTeaser(item: Pick<Announcement, "summary" | "body">) {
  const field = item.summary?.trim() ? "summary" : "body";
  const value = field === "summary" ? item.summary : item.body?.flatMap((block) =>
    "children" in block
      ? [(block.children as Array<{ text?: string }>).map((span) => span.text ?? "").join("").trim()]
      : [],
  ).find(Boolean);
  const text = (value ?? "").replace(/\s+/gu, " ").trim();
  const chars = Array.from(text);
  if (chars.length <= MAX_TEASER_LENGTH) return { text, field };
  const prefix = chars.slice(0, MAX_TEASER_LENGTH - 1).join("");
  const wholeWords = /\s/u.test(chars[MAX_TEASER_LENGTH - 1])
    ? prefix : prefix.replace(/\s+\S*$/u, "");
  return { text: wholeWords.trimEnd() + "…", field };
}

export function rankAnnouncements(items: Announcement[], now = new Date()) {
  const nowMs = now.getTime();

  function score(item: Announcement) {
    const mentioned = new Date(item.lastMentionedAt ?? item.publishedAt).getTime();
    const daysSinceMention = Math.max(0, (nowMs - mentioned) / 86_400_000);
    const recency = Math.max(0, 30 - daysSinceMention);
    const daysRemaining = item.appliesUntil
      ? (new Date(item.appliesUntil).getTime() - nowMs) / 86_400_000
      : Number.POSITIVE_INFINITY;
    // An end date only counts as a deadline when there is something to do before it:
    // a report, such as last Sunday's collection, also ends but asks nothing of the reader.
    const actionable = Boolean(
      item.eventStartsAt ||
        item.registrationDeadline ||
        item.relatedEvents?.length ||
        item.links?.length,
    );
    const deadline = !actionable
      ? 0
      : daysRemaining <= 7
        ? 20
        : daysRemaining <= 30
          ? 10
          : 0;
    const priority =
      item.priority === "urgent" ? 40 : item.priority === "important" ? 20 : 0;
    return recency + deadline + priority + (actionable ? 10 : 0);
  }

  return items.toSorted((a, b) => {
    const relevance = score(b) - score(a);
    if (relevance) return relevance;
    return new Date(b.lastMentionedAt ?? b.publishedAt).getTime()
      - new Date(a.lastMentionedAt ?? a.publishedAt).getTime();
  });
}

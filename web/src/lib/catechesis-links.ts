import type { PortableTextBlock } from "next-sanity";
import { SITE_URL } from "./site.ts";

function standaloneLink(block: PortableTextBlock) {
  if (block._type !== "block" || block.style !== "normal") return null;
  const spans = (block.children ?? []).filter(
    (child) => "text" in child && String(child.text).trim(),
  );
  if (spans.length !== 1) return null;
  const span = spans[0] as { text: string; marks?: string[] };
  const link = (
    block.markDefs as
      | Array<{ _key: string; _type: string; href?: string; blank?: boolean }>
      | undefined
  )?.find((def) => def._type === "link" && span.marks?.includes(def._key));
  return link?.href
    ? {
        key: block._key ?? link._key,
        label: span.text.trim(),
        href: link.href,
        blank: link.blank,
      }
    : null;
}

// Only promote links we can positively identify. A standalone contact or reference
// link is still editorial text, not automatically a call to action.
export function catechesisLinks(blocks: PortableTextBlock[]) {
  type Link = NonNullable<ReturnType<typeof standaloneLink>>;
  const introduction: PortableTextBlock[] = [];
  const forms: Link[] = [];
  const stories: Link[] = [];
  for (const block of blocks) {
    const link = standaloneLink(block);
    const url = link && URL.parse(link.href, SITE_URL);
    if (url && link && url.protocol === "https:" &&
        ((url.hostname === "forms.cloud.microsoft" && url.pathname.startsWith("/Pages/ResponsePage.aspx")) ||
         (url.hostname === "forms.office.com" && /^\/(?:r\/|Pages\/ResponsePage\.aspx)/i.test(url.pathname)))) {
      forms.push(link);
    } else if (url && link && url.origin === SITE_URL && /^\/(?:nb\/|en\/)?innlegg\/[^/]+\/?$/.test(url.pathname)) {
      stories.push(link);
    } else {
      introduction.push(block);
    }
  }
  return { introduction, forms, stories };
}

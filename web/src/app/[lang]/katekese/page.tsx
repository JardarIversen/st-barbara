import { getTranslations } from "@/i18n/server";
import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { toPlainText } from "next-sanity";
import { catechesisLinks } from "@/lib/catechesis-links";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import ContentLanguage from "@/components/content-language";
import PortableContent from "@/components/portable-content";
import { splitPortableSections } from "@/lib/portable-sections";
import { getArticleByPagePath } from "@/sanity/data";
import { shareMetadata } from "@/lib/share";
import CatechesisProgram from "@/components/catechesis-program";
import { connection } from "next/server";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, t } = await getTranslations();
  const content = await getArticleByPagePath("/katekese");
  const title = content?.title ?? t("Katekese");
  return {
    title,
    description: content?.summary,
    ...shareMetadata(locale, { title, image: content?.mainImage }),
  };
}

export default async function KatekesePage() {
  await connection();
  const { t } = await getTranslations();
  const content = await getArticleByPagePath("/katekese");
  if (!content) notFound();
  const { introduction, sections } = splitPortableSections(content.body);
  const originalBody = content.originalFields?.includes("body");
  const { introduction: prose, forms, stories } = catechesisLinks(introduction);

  return (
    <>
      <div className="mx-auto max-w-6xl px-5 py-10 lg:py-12">
        <h1 className="font-display text-4xl font-medium leading-tight text-foreground sm:text-5xl">
          <ContentLanguage original={content.originalFields?.includes("title")}>
            {content.title}
          </ContentLanguage>
        </h1>
        <div className="mt-4 max-w-2xl">
          <PortableContent
            value={prose}
            original={originalBody}
          />
        </div>
        {forms.length > 0 && (
          <section aria-labelledby="registration-heading" className="mt-8">
            <h2 id="registration-heading" className="font-display text-2xl font-semibold text-foreground">
              {t("Påmelding")}
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {forms.map((form) => (
                <a key={form.key} href={form.href}
                  target={form.blank ? "_blank" : undefined}
                  rel={form.blank ? "noopener noreferrer" : undefined}
                  className={cn(buttonVariants({ variant: "outline" }), "h-auto min-h-control-lg max-w-full whitespace-normal py-2")}>
                  <ContentLanguage original={originalBody}>{form.label}</ContentLanguage>
                </a>
              ))}
            </div>
          </section>
        )}

        {content.catechesis ? (
          <CatechesisProgram program={content.catechesis} />
        ) : (
          <div className="mt-12 grid gap-px overflow-hidden rounded-sm border border-border bg-border sm:grid-cols-2">
            {sections.map(({ heading, body }) => (
              <section
                key={heading._key}
                className="min-w-0 bg-background p-6 [overflow-wrap:anywhere] sm:p-8"
              >
                <h2 className="font-display text-2xl font-semibold text-foreground">
                  <ContentLanguage original={originalBody}>
                    {toPlainText([heading])}
                  </ContentLanguage>
                </h2>
                <div className="mt-4 text-sm">
                  <PortableContent value={body} original={originalBody} />
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      <section className="border-t border-border bg-muted">
        <div className="mx-auto max-w-6xl px-5 py-16">
          <h2 className="font-display text-4xl font-medium text-foreground">
            {" "}
            {t("Fra katekeseåret")}{" "}
          </h2>
          {stories.length > 0 && (
            <ul className="my-6 space-y-2">
              {stories.map((story) => (
                <li key={story.key}>
                  <a href={story.href} target={story.blank ? "_blank" : undefined}
                    rel={story.blank ? "noopener noreferrer" : undefined}
                    className="focus-ring rounded-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-current">
                    <ContentLanguage original={originalBody}>{story.label}</ContentLanguage>
                  </a>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 max-w-2xl text-muted-foreground">
            {" "}
            {t(
              "Våren 2026 mottok 5 barn sin første hellige kommunion, og 8 unge ble fermet av biskop Fredrik.",
            )}{" "}
          </p>
          <div className="mt-10 grid gap-6 sm:grid-cols-2">
            <figure>
              <div className="relative aspect-[3/2] overflow-hidden rounded-sm border border-border">
                <Image
                  src="/images/forstekommunion-2026.jpg"
                  alt={t("Førstekommunionsbarna på kirketrappen, mai 2026")}
                  fill
                  sizes="(min-width: 640px) 45vw, 90vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs text-muted-foreground">
                {" "}
                {t("Første kommunion, mai 2026")}{" "}
              </figcaption>
            </figure>
            <figure>
              <div className="relative aspect-[3/2] overflow-hidden rounded-sm border border-border">
                <Image
                  src="/images/konfirmasjon-2026.jpg"
                  alt={t("Konfirmantene med biskop Fredrik, mai 2026")}
                  fill
                  sizes="(min-width: 640px) 45vw, 90vw"
                  className="object-cover"
                />
              </div>
              <figcaption className="mt-2 text-xs text-muted-foreground">
                {" "}
                {t("Konfirmasjon med biskop Fredrik, mai 2026")}{" "}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>
    </>
  );
}

"use client";

import { useId, useState, useSyncExternalStore } from "react";
import {
  Ban,
  CalendarClock,
  Clock3,
  FileText,
  Languages,
  MapPin,
  MapPinned,
} from "lucide-react";
import { useTranslations } from "@/i18n/client";
import Link from "@/i18n/link";
import {
  LANGUAGE_LABELS,
  calendarDayGroups,
  formatCalendarDate,
  formatCalendarTime,
  isDateOnlyRange,
  laterAgendaFields,
  shortAgendaMessage,
  todayInOslo,
  type CalendarListItem,
} from "@/lib/calendar";
import ContentLanguage from "./content-language";
import { Button } from "./ui/button";
import styles from "./later-agenda.module.css";

export default function LaterAgenda({ items }: { items: CalendarListItem[] }) {
  const { locale } = useTranslations();
  return (
    <div className={styles.list} data-locale={locale}>
      {calendarDayGroups(items).map(([date, rows]) => {
        const noon = `${date}T12:00:00Z`;
        const sunday = new Date(noon).getUTCDay() === 0;
        const heading = `later-${date}`;
        return (
          <section
            key={date}
            id={`day-${date}`}
            className={styles.group}
            data-agenda-date={date}
            data-sunday={sunday || undefined}
          >
            <h3 id={heading}>
              <time dateTime={date}>
                {formatCalendarDate(noon, false, locale)}
              </time>
            </h3>
            <ul aria-labelledby={heading}>
              {rows.map((item) => (
                <LaterRow key={item.id} item={item} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function LaterRow({ item }: { item: CalendarListItem }) {
  const { locale, t } = useTranslations();
  const { title, venues, language } = laterAgendaFields(item);
  const cancelled = item.status === "cancelled";
  const postponed = item.status === "postponed";
  const change = cancelled ? "Avlyst" : postponed ? "Utsatt" : item.changeLabel;
  const ChangeIcon = cancelled
    ? Ban
    : change === "Annet sted"
      ? MapPinned
      : change === "Endret tid"
        ? Clock3
        : CalendarClock;
  const note = item.announcements?.length
    ? undefined
    : item.publicNote || (item.eventType !== "mass" ? item.summary : undefined);
  const end =
    item.endsAt && todayInOslo(new Date(item.endsAt)) !== item.dateKey
      ? item.endsAt
      : undefined;
  return (
    <li
      data-cancelled={cancelled || undefined}
      data-alert={cancelled || postponed || undefined}
    >
      <span className={styles.time}>
        {isDateOnlyRange(item) ? (
          t("Flere dager")
        ) : (
          <time dateTime={item.startsAt}>
            {formatCalendarTime(item.startsAt, locale)}
          </time>
        )}
      </span>
      <Link className={`${styles.title} focus-ring`} href={item.href}>
        <ContentLanguage original={item.titleOriginal}>{title}</ContentLanguage>
      </Link>
      {change && (
        <span className={`${styles.pair} ${styles.change}`}>
          <ChangeIcon aria-hidden />
          {t(change)}
        </span>
      )}
      <div className={styles.facts}>
        <span className={`${styles.pair} ${styles.place}`}>
          <MapPin aria-hidden />
          <span>
            <span className="sr-only">{t("Sted")}: </span>
            {venues.length
              ? venues.map(({ name, locality }, i) => (
                  <span className={styles.venue} key={i} translate="no">
                    {name}
                    {locality && (
                      <span className={styles.town}>, {locality}</span>
                    )}
                  </span>
                ))
              : t("Ikke oppgitt")}
          </span>
        </span>
        {language && (
          <span className={`${styles.pair} ${styles.language}`}>
            <Languages aria-hidden />
            <span className="sr-only">{t("Språk")}: </span>
            <span>{t(LANGUAGE_LABELS[language] ?? "Annet språk")}</span>
          </span>
        )}
      </div>
      {Boolean(item.announcements?.length) && (
        <div className={styles.notices}>
          {item.announcements?.map((a) => (
            <Link
              key={a.slug}
              className={`${styles.pair} ${styles.notice} focus-ring`}
              href={`/kunngjoringer/${a.slug}`}
            >
              <FileText aria-hidden />
              <span>
                <ContentLanguage original={a.originalFields?.includes("title")}>
                  {a.title}
                </ContentLanguage>
              </span>
            </Link>
          ))}
        </div>
      )}
      {(end || (note && note !== item.title)) && (
        <div className={styles.note}>
          {end && (
            <span>
              {t("Til")} {formatCalendarDate(end, false, locale)}
            </span>
          )}
          {note && note !== item.title && (
            <Description text={note} original={item.noteOriginal} />
          )}
        </div>
      )}
    </li>
  );
}

// Before hydration (or without JavaScript) leave the whole note readable.
const subscribe = () => () => {};
function Description({ text, original }: { text: string; original?: boolean }) {
  const { t } = useTranslations();
  const id = useId();
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const [expanded, setExpanded] = useState(false);
  const brief = shortAgendaMessage(text);
  if (!ready || brief === text)
    return (
      <p>
        <ContentLanguage original={original}>{text}</ContentLanguage>
      </p>
    );
  const shown = expanded ? text : brief;
  // Keep the control with a short closing phrase, never on a line by itself.
  const ending = shown.match(/(?:^|\s)((?:\S+\s+){0,2}\S+)$/u)?.[1] ?? "";
  const last = original
    ? ""
    : expanded && ending.length <= 20
      ? ending
      : (shown.match(/(?:^|\s)((?:kl\. )?\S{1,18})$/u)?.[1] ?? "");
  const body = shown.slice(0, shown.length - last.length);
  return (
    <p id={id}>
      <ContentLanguage original={original}>{body}</ContentLanguage>
      <span className={styles.finish}>
        {last}
        <Button
          type="button"
          variant="link"
          size="xs"
          aria-controls={id}
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? t("Vis mindre") : t("Vis mer")}
        </Button>
      </span>
    </p>
  );
}

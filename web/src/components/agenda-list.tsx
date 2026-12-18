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
  addDays,
  calendarDayGroups,
  formatCalendarDate,
  formatCalendarTime,
  formatShortDate,
  isDateOnlyRange,
  agendaFields,
  shortAgendaMessage,
  todayInOslo,
  type CalendarListItem,
} from "@/lib/calendar";
import ContentLanguage from "./content-language";
import { Button } from "./ui/button";
import styles from "./agenda-list.module.css";

type AgendaView = "overview" | "calendar" | "changes";

export default function AgendaList({
  items,
  today,
  from,
  view = "overview",
}: {
  items: CalendarListItem[];
  today: string;
  from?: string;
  view?: AgendaView;
}) {
  const { locale, t } = useTranslations();
  const tomorrow = addDays(today, 1);
  const relativeDay = (date: string) =>
    date === today ? t("I dag") : date === tomorrow ? t("I morgen") : undefined;
  // The changes box summarises the same days. Don't duplicate navigation anchors.
  if (view === "changes")
    return (
      <div className={`${styles.list} ${styles.summary}`} data-locale={locale}>
        <ul className={styles.group}>
          {items.map((item) => (
            <AgendaRow
              key={item.id}
              item={item}
              view={view}
              day={item.dateKey}
              dateLabel={
                relativeDay(item.dateKey) ??
                formatShortDate(item.startsAt, locale)
              }
            />
          ))}
        </ul>
      </div>
    );
  return (
    <div className={styles.list} data-locale={locale}>
      {calendarDayGroups(items, from).map(([date, rows]) => {
        const noon = `${date}T12:00:00Z`;
        const sunday = new Date(noon).getUTCDay() === 0;
        const heading = `agenda-${date}`;
        const relative = relativeDay(date);
        return (
          <section
            key={date}
            id={`day-${date}`}
            className={styles.group}
            data-agenda-date={date}
            data-sunday={sunday || undefined}
          >
            <h3 id={heading}>
              {relative && <span>{relative} · </span>}
              <time dateTime={date}>
                {formatCalendarDate(noon, false, locale)}
              </time>
            </h3>
            <ul aria-labelledby={heading}>
              {rows.map((item) => (
                <AgendaRow key={item.id} item={item} day={date} view={view} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

export function AgendaLanguage({ language }: { language?: string }) {
  const { t } = useTranslations();
  if (!language) return null;
  return (
    <span className={`${styles.pair} ${styles.language}`}>
      <Languages aria-hidden />
      <span className="sr-only">{t("Språk")}: </span>
      <span>{t(LANGUAGE_LABELS[language] ?? "Annet språk")}</span>
    </span>
  );
}

export function AgendaChange({
  item,
}: {
  item: Pick<CalendarListItem, "status" | "changeLabel">;
}) {
  const { t } = useTranslations();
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
  if (!change) return null;
  return (
    <span
      data-alert={cancelled || postponed || undefined}
      className={`${styles.pair} ${styles.change}`}
    >
      <ChangeIcon aria-hidden />
      {t(change)}
    </span>
  );
}

function AgendaRow({
  item,
  day,
  view,
  dateLabel,
}: {
  item: CalendarListItem;
  day: string;
  view: AgendaView;
  dateLabel?: string;
}) {
  const { locale, t } = useTranslations();
  const { title, venues, language } = agendaFields(item);
  const cancelled = item.status === "cancelled";
  // Keep details alongside the programme link in the full calendar.
  const note =
    view === "overview" && item.announcements?.length
      ? undefined
      : item.publicNote ||
        (item.eventType !== "mass" ? item.summary : undefined);
  const end =
    item.endsAt && todayInOslo(new Date(item.endsAt)) !== item.dateKey
      ? item.endsAt
      : undefined;
  const time = (
    <span className={styles.time}>
      {isDateOnlyRange(item) ? (
        <span className="block text-xs leading-4">{t("Flere dager")}</span>
      ) : (
        <time dateTime={item.startsAt}>
          {formatCalendarTime(item.startsAt, locale)}
        </time>
      )}
    </span>
  );
  return (
    <li data-cancelled={cancelled || undefined}>
      {dateLabel ? (
        <span className={styles.when}>
          <span>{dateLabel}</span>
          {time}
        </span>
      ) : (
        time
      )}
      <Link className={`${styles.title} focus-ring`} href={item.href}>
        <ContentLanguage original={item.titleOriginal}>{title}</ContentLanguage>
      </Link>
      <AgendaChange item={item} />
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
        <AgendaLanguage language={language} />
      </div>
      {view !== "changes" && Boolean(item.announcements?.length) && (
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
              {item.dateKey < day &&
                `${t("Fra")} ${formatCalendarDate(item.startsAt, false, locale)} · `}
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

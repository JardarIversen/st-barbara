import assert from "node:assert/strict";
import test from "node:test";
import { laterAgendaFields, shortAgendaMessage } from "../src/lib/calendar.ts";

const mass = { title: "Midnattsmesse", eventType: "mass", places: [] };

test("Later displays Norwegian for a Mass without a language, without changing the source", () => {
  assert.equal(laterAgendaFields(mass).language, "nb");
  assert.equal(mass.language, undefined);
  assert.equal(laterAgendaFields({ ...mass, language: "pl" }).language, "pl");
  assert.equal(
    laterAgendaFields({ ...mass, language: "other" }).language,
    "other",
  );
  assert.equal(
    laterAgendaFields({
      ...mass,
      title: "Christmas party",
      eventType: "social",
    }).language,
    undefined,
  );
});

test("Later keeps languages in either locale's title ahead of the default", () => {
  for (const [title, language] of [
    ["Engelsk messe", "en"],
    ["Polish Mass", "pl"],
    ["Julemesse på engelsk", "en"],
    ["Evening Mass in Spanish", "es"],
  ]) {
    assert.equal(laterAgendaFields({ ...mass, title }).language, language);
  }
  assert.deepEqual(
    laterAgendaFields({
      ...mass,
      eventType: "other",
      title: "Ortodoks julegudstjeneste på ukrainsk",
    }),
    { title: "Ortodoks julegudstjeneste", venues: [], language: "uk" },
  );
});

test("Later separates venues without repeating towns or guessing church names", () => {
  const places = [
    { name: "Rjukan kirke", locality: "Rjukan" },
    { name: "Mo kirke", locality: "Dalen" },
    { name: "Notodden" },
  ];
  const row = laterAgendaFields({ ...mass, title: "Messe på Rjukan", places });
  assert.equal(row.title, "Messe");
  assert.deepEqual(row.venues, [
    { name: "Rjukan kirke", locality: undefined },
    { name: "Mo kirke", locality: "Dalen" },
    { name: "Notodden", locality: undefined },
  ]);
  const party = laterAgendaFields({
    ...mass,
    title: "Juletrefest på Raumyr skole",
    eventType: "social",
  });
  assert.equal(party.title, "Juletrefest");
  assert.equal(party.venues[0].name, "Raumyr skole");
});

test("Short notes keep their second sentence, including replacement venues", () => {
  for (const note of [
    "Familiemessen kl. 13.00 utgår. Julefest på Raumyr skole erstatter kirkekaffen.",
    "The Family Mass at 13:00 is cancelled. A Christmas party at Raumyr School replaces coffee after Mass.",
  ])
    assert.equal(shortAgendaMessage(note), note);
});

test("Long notes break after the message, not inside an abbreviation or time", () => {
  for (const note of [
    "Erstattes av julemesse på engelsk kl. 18.00 og midnattsmesse kl. 23.00.",
    "Replaced by Christmas Mass in English at 18:00 and Midnight Mass at 23:00.",
    "Messen feires i stedet i St. Barbara kirke kl. 11.00.",
  ])
    assert.equal(
      shortAgendaMessage(
        note +
          " More information about the programme and other services is available on the website.",
      ),
      note,
    );
  const long = "En lang beskrivelse uten punktum ".repeat(10);
  const brief = shortAgendaMessage(long);
  assert.ok(brief.length <= 120);
  assert.ok(brief.endsWith("…"));
  assert.ok(long.startsWith(brief.slice(0, -1) + " "));
});

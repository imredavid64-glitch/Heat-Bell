import { describe, expect, it } from "vitest";
import {
  MAX_RECENT,
  MAX_SAVED,
  addSaved,
  apiQuery,
  checklistFor,
  cleanProfile,
  pageHref,
  parseSpec,
  parseSpecFromParams,
  pushRecent,
  removeSaved,
  sanitizePrefs,
  sanitizeSaved,
  isSaved,
  specFromSeed,
  specId,
  specParams,
  type SchoolSpec,
} from "@/lib/schoolSpec";
import { SEED_SCHOOLS } from "@/data/schools";
import { SCHOOL } from "./helpers";

const spec: SchoolSpec = {
  name: "Green Hill School",
  place: "Khulna, Bangladesh",
  lat: 22.8456,
  lon: 89.5403,
  cc: "BD",
  profile: { ...SCHOOL, name: "Green Hill School", cooledClassrooms: true },
};

describe("parseSpec / specParams", () => {
  it("round-trips a full spec through URL parameters", () => {
    const back = parseSpecFromParams(specParams(spec));
    expect(back).toEqual(spec);
  });

  it("p=- means no outdoor periods, while no p keeps the typical day", () => {
    const none = parseSpec({ lat: "10", lon: "20", p: "-" });
    expect(none?.profile.outdoorPeriods).toEqual([]);
    const typical = parseSpec({ lat: "10", lon: "20" });
    expect(typical?.profile.outdoorPeriods.length).toBeGreaterThan(0);
  });

  it("rejects missing or out-of-range coordinates", () => {
    expect(parseSpec({})).toBeNull();
    expect(parseSpec({ lat: "91", lon: "0" })).toBeNull();
    expect(parseSpec({ lat: "0", lon: "181" })).toBeNull();
    expect(parseSpec({ lat: "abc", lon: "0" })).toBeNull();
  });

  it("ignores a bad time range and bad periods instead of failing", () => {
    const s = parseSpec({ lat: "1", lon: "2", start: "25:00", end: "14:00", p: ["Lunch,12:00,11:00,0", "PE,09:00,10:00,1"] });
    expect(s?.profile.start).toBe("08:00");
    expect(s?.profile.outdoorPeriods).toEqual([{ name: "PE", start: "09:00", end: "10:00", vigorous: true }]);
  });

  it("strips characters that could break the URL format or markup from names", () => {
    const s = parseSpec({ lat: "1", lon: "2", name: "<b>A,B;C|D</b>" });
    expect(s?.name).not.toMatch(/[<>,;|]/);
  });

  it("caps the number of periods", () => {
    const many = Array.from({ length: 20 }, (_, i) => `P${i},0${i % 9}:00,0${i % 9}:30,0`);
    expect(parseSpec({ lat: "1", lon: "2", p: many })?.profile.outdoorPeriods.length).toBeLessThanOrEqual(6);
  });
});

describe("ids and links", () => {
  it("demo schools link to /s/<id>, custom ones to /check with the whole spec", () => {
    const seed = specFromSeed(SEED_SCHOOLS[0]);
    expect(pageHref(seed)).toBe(`/s/${SEED_SCHOOLS[0].id}`);
    expect(pageHref(seed, { day: "2027-01-02" })).toContain("day=2027-01-02");
    expect(pageHref(spec)).toMatch(/^\/check\?/);
    expect(apiQuery(seed)).toBe(`school=${SEED_SCHOOLS[0].id}`);
    expect(apiQuery(spec)).toContain("lat=22.8456");
  });

  it("saving the same school twice replaces it", () => {
    expect(specId(spec)).toBe(specId({ ...spec, lat: 22.8461 }));
  });
});

describe("saved list", () => {
  it("add, detect, remove", () => {
    const list = addSaved([], spec, 5);
    expect(list).toHaveLength(1);
    expect(isSaved(list, spec)).toBe(true);
    expect(addSaved(list, spec, 9)).toHaveLength(1);
    expect(removeSaved(list, list[0].id)).toEqual([]);
  });

  it("caps at MAX_SAVED", () => {
    let list = [] as ReturnType<typeof addSaved>;
    for (let i = 0; i < MAX_SAVED + 5; i++) list = addSaved(list, { ...spec, name: `S${i}` });
    expect(list).toHaveLength(MAX_SAVED);
    expect(list[0].name).toBe(`S${MAX_SAVED + 4}`);
  });

  it("sanitizeSaved drops bad entries, dedupes, and accepts an export wrapper", () => {
    const good = addSaved([], spec, 7)[0];
    const raw = [good, good, { nope: 1 }, null, { ...good, lat: 500, name: "Bad" }, "x"];
    expect(sanitizeSaved(raw)).toHaveLength(1);
    expect(sanitizeSaved({ saved: raw })).toHaveLength(1);
    expect(sanitizeSaved("garbage")).toEqual([]);
    expect(sanitizeSaved(undefined)).toEqual([]);
  });

  it("an imported entry cannot smuggle an invalid profile", () => {
    const good = addSaved([], spec)[0];
    const evil = { ...good, name: "Evil", profile: { ...good.profile, start: "99:99" } };
    expect(sanitizeSaved([evil])).toEqual([]);
  });
});

describe("cleanProfile", () => {
  it("requires end after start", () => {
    expect(cleanProfile({ start: "10:00", end: "09:00" })).toBeNull();
    expect(cleanProfile({ start: "09:00", end: "10:00" })).not.toBeNull();
  });
  it("cooledClassrooms is only true for exactly true", () => {
    expect(cleanProfile({ start: "08:00", end: "14:00", cooledClassrooms: "true" })?.cooledClassrooms).toBe(false);
    expect(cleanProfile({ start: "08:00", end: "14:00", cooledClassrooms: true })?.cooledClassrooms).toBe(true);
  });
});

describe("recents and prefs", () => {
  it("most recent first, no duplicates, capped", () => {
    let list = [] as ReturnType<typeof pushRecent>;
    for (let i = 0; i < MAX_RECENT + 3; i++) list = pushRecent(list, { id: `a${i}`, name: `A${i}`, href: "/x" }, i);
    expect(list).toHaveLength(MAX_RECENT);
    expect(list[0].id).toBe(`a${MAX_RECENT + 2}`);
    list = pushRecent(list, { id: list[3].id, name: "again", href: "/x" }, 99);
    expect(list[0].name).toBe("again");
    expect(list).toHaveLength(MAX_RECENT);
  });

  it("sanitizePrefs keeps only valid values", () => {
    expect(sanitizePrefs({ lang: "bn", notifyAt: 3 })).toEqual({ lang: "bn", notifyAt: 3 });
    expect(sanitizePrefs({ lang: "xx", notifyAt: 9 })).toEqual({});
    expect(sanitizePrefs({ notifyAt: 2.5 })).toEqual({});
    expect(sanitizePrefs(null)).toEqual({});
  });
});

describe("checklistFor", () => {
  it("grows with the risk level", () => {
    expect(checklistFor(0).length).toBeLessThan(checklistFor(2).length);
    expect(checklistFor(4).length).toBeGreaterThanOrEqual(checklistFor(3).length);
    expect(checklistFor(4).some((c) => c.id === "decide")).toBe(true);
    expect(checklistFor(0).some((c) => c.id === "decide")).toBe(false);
  });
});

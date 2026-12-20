// Per-scene visual direction. Everything here is presentation only: the narration text lives in
// script.json and the numbers shown are the ones in the screenshots or in the narration itself.
// Coordinates are in the 1920x1080 screenshot space. `at` is either a regex matched against the
// narrated words (the highlight appears when that word is spoken) or a fraction of the scene.

export type At = string | number;

export type Hl = {
  x: number;
  y: number;
  w: number;
  h: number;
  at: At;
  label?: string;
  dur?: number;
  round?: boolean;
  spot?: boolean; // dim everything else while shown (default true)
  color?: string;
};

export type Card = {
  at: At;
  text?: string;
  value?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  label?: string;
  color?: string;
};

export type Focus = [scale: number, cx: number, cy: number];

export type Visual = {
  tag: string;
  url: string;
  focus: [Focus, Focus];
  hl: Hl[];
  cards: Card[];
};

const LOW = "#4caf50";
const MOD = "#f6b73c";
const HIGH = "#ff8a3d";
const SEV = "#ef5350";
const FIRE = "#ff7a2f";
const ICE = "#7cc4ff";

export const visuals: Record<string, Visual> = {
  intro: {
    tag: "Overview",
    url: "heat-bell.vercel.app",
    focus: [[1, 0.5, 0.5], [1.42, 0.37, 0.5]],
    hl: [
      { x: 300, y: 458, w: 1070, h: 77, at: "pick", label: "Any school on Earth", dur: 3.4 },
      { x: 300, y: 556, w: 632, h: 160, at: "forecast", label: "Location, school day or replay", dur: 3.6 },
      { x: 300, y: 750, w: 700, h: 190, at: "tells", label: "Why it matters", dur: 3.6 },
    ],
    cards: [
      { at: "forecast", text: "Hourly forecast + air quality", color: ICE },
      { at: "stress", text: "Heat stress children really feel", color: HIGH },
      { at: "tells", text: "What to change, today", color: FIRE },
    ],
  },
  replay: {
    tag: "The problem",
    url: "heat-bell.vercel.app/replay",
    focus: [[1.12, 0.45, 0.4], [1.32, 0.52, 0.5]],
    hl: [
      { x: 240, y: 370, w: 1440, h: 322, at: "closed", label: "Dhaka, five hot days", dur: 3.4 },
      { x: 1297, y: 370, w: 383, h: 322, at: "never", label: "The 42 °C rule stayed silent", dur: 3.8 },
      { x: 400, y: 400, w: 120, h: 292, at: "risk", label: "Heat Bell warned every day", dur: 4.2 },
    ],
    cards: [
      { at: "thirty", value: 33, suffix: " M", label: "students out of school", color: FIRE },
      { at: "forty", value: 42, suffix: " °C", label: "the single rule", color: MOD },
      { at: "never", value: 0, suffix: " of 5", label: "days the rule fired", color: SEV },
      { at: "risk", value: 5, suffix: " of 5", label: "days high risk outdoors", color: HIGH },
    ],
  },
  focus: {
    tag: "The science",
    url: "heat-bell.vercel.app/replay",
    focus: [[1, 0.5, 0.4], [1.28, 0.5, 0.3]],
    hl: [
      { x: 240, y: 335, w: 1440, h: 108, at: "index", label: "Heat index + WBGT, every hour", dur: 4.6 },
      { x: 240, y: 105, w: 1440, h: 210, at: "bengali", label: "The alert, already in Bengali", dur: 3.4 },
    ],
    cards: [
      { at: "index", value: 43, suffix: " °C", label: "max heat index that day", color: SEV },
      { at: "globe", value: 34.1, decimals: 1, suffix: " °C", label: "wet-bulb globe temperature", color: HIGH },
      { at: "bengali", text: "Severe, in Bengali", color: SEV },
    ],
  },
  school: {
    tag: "The actions",
    url: "heat-bell.vercel.app/s/dhaka-mirpur",
    focus: [[1.08, 0.5, 0.3], [1.28, 0.5, 0.68]],
    hl: [
      { x: 240, y: 337, w: 700, h: 49, at: "saved", label: "Search or saved list", dur: 2.8 },
      { x: 240, y: 405, w: 1440, h: 150, at: "PE", label: "Today's level", dur: 3 },
      { x: 240, y: 860, w: 1440, h: 120, at: "suggests", label: "Action, with its reason", dur: 5 },
    ],
    cards: [
      { at: "search", text: "Any school, search or saved", color: ICE },
      { at: "why", text: "Every action says why", color: FIRE },
      { at: "slot", text: "PE: no safe slot today", color: SEV },
      { at: "fifty", text: "Air quality limit: 151", color: HIGH },
    ],
  },
  whatif: {
    tag: "What if",
    url: "heat-bell.vercel.app/s/dhaka-mirpur",
    focus: [[1, 0.5, 0.4], [1.26, 0.5, 0.38]],
    hl: [
      { x: 240, y: 335, w: 1440, h: 90, at: "slide", label: "Slide PE to another time", dur: 2.6 },
      { x: 240, y: 432, w: 1440, h: 126, at: "level", label: "The level updates live", dur: 2.4 },
      { x: 1216, y: 494, w: 149, h: 49, at: "best", label: "Best slot", dur: 2.6, round: true },
    ],
    cards: [
      { at: "slide", text: "Slide a lesson to another time", color: ICE },
      { at: "level", text: "Watch the level change", color: MOD },
      { at: "best", text: "Or ask for the best slot", color: LOW },
    ],
  },
  bn: {
    tag: "Six languages",
    url: "heat-bell.vercel.app/s/dhaka-mirpur?lang=bn",
    focus: [[1, 0.5, 0.35], [1.26, 0.45, 0.36]],
    hl: [
      { x: 240, y: 190, w: 800, h: 58, at: "six", label: "Six alert languages", dur: 2.6 },
      { x: 240, y: 365, w: 1440, h: 180, at: "templates", label: "Fixed templates", dur: 3.2 },
      { x: 240, y: 577, w: 1440, h: 53, at: "machine", label: "Labelled as a machine draft", dur: 3.6 },
    ],
    cards: [
      { at: "six", value: 6, label: "alert languages", color: FIRE },
      { at: "copied", text: "Numbers and times are copied", color: ICE },
      { at: "machine", text: "Machine drafts, and it says so", color: MOD },
    ],
  },
  hi: {
    tag: "Printable",
    url: "heat-bell.vercel.app/s/delhi-rohini?lang=hi",
    focus: [[1, 0.5, 0.3], [1.3, 0.45, 0.32]],
    hl: [
      { x: 240, y: 153, w: 800, h: 58, at: "here", label: "Delhi", dur: 2, },
      { x: 240, y: 318, w: 1440, h: 60, at: "hindi", label: "Notice in Hindi", dur: 3.4 },
    ],
    cards: [
      { at: "here", text: "Delhi, in Hindi", color: FIRE },
      { at: "printed", text: "Print for the noticeboard", color: ICE },
    ],
  },
  map: {
    tag: "District view",
    url: "heat-bell.vercel.app/map",
    focus: [[1, 0.5, 0.5], [1.36, 0.5, 0.68]],
    hl: [
      { x: 434, y: 628, w: 56, h: 56, at: "coloured", round: true, spot: false, color: LOW },
      { x: 489, y: 695, w: 56, h: 56, at: "coloured", round: true, spot: false, color: LOW },
      { x: 1070, y: 785, w: 56, h: 56, at: "coloured", round: true, spot: false, color: LOW },
      { x: 1241, y: 652, w: 56, h: 56, at: "coloured", round: true, spot: false, color: HIGH },
      { x: 1298, y: 675, w: 56, h: 56, at: "coloured", round: true, spot: false, color: HIGH },
      { x: 1428, y: 716, w: 56, h: 56, at: "coloured", round: true, spot: false, color: MOD },
      { x: 1215, y: 628, w: 190, h: 130, at: "first", label: "Act here first", dur: 3.2, round: true, color: SEV },
    ],
    cards: [
      { at: "coloured", text: "Every school, coloured by risk", color: HIGH },
      { at: "first", text: "Most at risk, first", color: SEV },
    ],
  },
  my: {
    tag: "My schools",
    url: "heat-bell.vercel.app/my",
    focus: [[1, 0.5, 0.4], [1.3, 0.32, 0.5]],
    hl: [
      { x: 240, y: 286, w: 1440, h: 108, at: "ranked", label: "Worst first", dur: 3 },
      { x: 258, y: 538, w: 436, h: 60, at: "five", label: "Five-day outlook", dur: 2.8 },
      { x: 258, y: 608, w: 436, h: 36, at: "calmest", label: "Calmest day", dur: 3 },
    ],
    cards: [
      { at: "ranked", text: "Ranked worst first", color: SEV },
      { at: "five", value: 5, suffix: "-day outlook", color: HIGH },
      { at: "calmest", text: "Plus the calmest day", color: LOW },
      { at: "account", text: "In your browser, no account", color: ICE },
    ],
  },
  log: {
    tag: "Heat log",
    url: "heat-bell.vercel.app/log",
    focus: [[1, 0.5, 0.45], [1.25, 0.6, 0.75]],
    hl: [
      { x: 240, y: 323, w: 1440, h: 501, at: "records", label: "What the school did", dur: 3.2 },
      { x: 1196, y: 869, w: 454, h: 48, at: "export", label: "Export for the district", dur: 3.4 },
    ],
    cards: [
      { at: "records", text: "What the school did", color: FIRE },
      { at: "export", text: "Export CSV for the district", color: ICE },
    ],
  },
  outro: {
    tag: "How it works",
    url: "heat-bell.vercel.app/about",
    focus: [[1, 0.5, 0.35], [1.3, 0.5, 0.6]],
    hl: [
      { x: 240, y: 274, w: 1440, h: 401, at: "^no$", label: "Plain functions, no model", dur: 4.4 },
      { x: 240, y: 696, w: 1440, h: 330, at: "physics", label: "Physics tested against references", dur: 4.4 },
    ],
    cards: [
      { at: "^no$", text: "No AI model at runtime", color: FIRE },
      { at: "same", text: "Same inputs, same advice", color: ICE },
      { at: "claude", text: "Claude Code, under our direction", color: MOD },
      { at: "hundred", value: 107, label: "tests: physics and replay", color: LOW },
    ],
  },
};

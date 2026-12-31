"use strict";

const ACCESS = {
  wheelchair: "Wheelchair access",
  "accessible-toilet": "Accessible toilet",
  parking: "Parking"
};
const SPORTS = [...new Set(VENUES.map(v => v.sport))];
const AREAS = [...new Set(VENUES.map(v => v.area))].sort();
const money = n => "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const titleCase = s => s.charAt(0).toUpperCase() + s.slice(1);
const distinct = values => [...new Set(values)];

const sportWords = {
  Badminton: /\b(badminton|shuttle(?:cock)?)\b/,
  Football: /\b(football|soccer|futsal)\b/,
  Swimming: /\b(swim(?:ming)?|pool)\b/,
  Basketball: /\b(basketball|hoops)\b/,
  Cricket: /\bcricket\b/,
  Tennis: /\btennis\b/,
  "Rugby": /\brugby\b/,
  "Archery": /\barchery\b/,
  "Shooting": /\bshooting\b/,
  "Running": /\brunning\b/,
  "Volleyball": /\bvolleyball\b/,
  "Table Tennis": /\btable[ -]tennis\b/,
  "Hockey": /\bhockey\b/,
  "Golf": /\bgolf\b/,
  "Boxing": /\bboxing\b/,
  "Kabaddi": /\bkabaddi\b/,
  "Yoga": /\byoga\b/,
  "Cycling": /\bcycling\b/,
  "Athletics": /\bathletics\b/,
  "Chess": /\bchess\b/,
  "Squash": /\bsquash\b/,
  "Pickleball": /\bpickleball\b/,
  "Skating": /\bskating\b/,
  "Wrestling": /\bwrestling\b/,
  "Judo": /\bjudo\b/,
  "Karate": /\bkarate\b/,
  "Taekwondo": /\btaekwondo\b/,
  "Fencing": /\bfencing\b/,
  "Gymnastics": /\bgymnastics\b/,
  "Weightlifting": /\bweightlifting\b/,
  "Powerlifting": /\bpowerlifting\b/,
  "Rowing": /\browing\b/,
  "Canoeing": /\bcanoeing\b/,
  "Kayaking": /\bkayaking\b/,
  "Sailing": /\bsailing\b/,
  "Surfing": /\bsurfing\b/,
  "Handball": /\bhandball\b/,
  "Netball": /\bnetball\b/,
  "Baseball": /\bbaseball\b/,
  "Softball": /\bsoftball\b/,
  "Sepak Takraw": /\bsepak[ -]takraw\b/,
  "Kho Kho": /\bkho[ -]kho\b/,
  "Billiards": /\bbilliards\b/,
  "Snooker": /\bsnooker\b/,
  "Darts": /\bdarts\b/,
  "Climbing": /\bclimbing\b/,
  "Triathlon": /\btriathlon\b/,
  "Equestrian": /\bequestrian\b/,
  "Ultimate Frisbee": /\bultimate[ -]frisbee\b/,
  "Disc Golf": /\bdisc[ -]golf\b/
};
const accessWords = {
  wheelchair: /\b(wheel\s*chair(?:s)?|step[ -]free|ramp(?:s)?)\b/,
  "accessible-toilet": /\b(?:(?:accessible|adapted|disabled|wheelchair[ -]accessible)\s+)?(?:toilets?|restrooms?|washrooms?|bathrooms?)\b/,
  parking: /\b(?:car\s*)?parking\b/
};

// A small vocabulary for the translated examples and common local terms.
// This is deliberately independent of the currently selected interface language.
const localTerms = {
  badminton: ["బ్యాడ్మింటన్", "बैडमिंटन"], football: ["ఫుట్‌బాల్", "ఫుట్బాల్", "फ़ुटबॉल", "फुटबॉल"],
  cricket: ["క్రికెట్", "क्रिकेट"], swimming: ["ఈత", "స్విమ్మింగ్", "तैराकी", "स्विमिंग"],
  basketball: ["బాస్కెట్‌బాల్", "బాస్కెట్బాల్", "बास्केटबॉल"], tennis: ["టెన్నిస్", "टेनिस"],
  volleyball: ["వాలీబాల్", "वॉलीबॉल"], "table tennis": ["టేబుల్ టెన్నిస్", "टेबल टेनिस"],
  morning: ["ఉదయం", "सुबह"], afternoon: ["మధ్యాహ్నం", "दोपहर"], evening: ["సాయంత్రం", "शाम"],
  wheelchair: ["వీల్‌చైర్", "వీల్ చైర్", "व्हीलचेयर", "व्हीलचेअर"],
  toilet: ["శౌచాలయం", "शौचालय"], parking: ["పార్కింగ్", "पार्किंग"],
  budget: ["బడ్జెట్", "बजट"], free: ["ఉచితం", "मुफ़्त", "मुफ्त"],
  rupees: ["రూపాయలు", "रुपये", "रुपए"], km: ["కి.మీ.", "కి.మీ", "కిలోమీటర్", "కిలోమీటర్లు", "कि.मी.", "किमी", "किलोमीटर"]
};
const termMap = new Map(Object.entries(localTerms).flatMap(([key, values]) => values.map(value => [value, key])));
const termPattern = new RegExp([...termMap.keys()].sort((a,b) => b.length - a.length)
  .map(term => term.replaceAll(".", "\\.")).join("|"), "gu");
function normalizeTerms(text) {
  return text.replace(/[०-९౦-౯]/gu, digit => String(digit.charCodeAt(0) % 16 - 6))
    .replace(termPattern, term => " " + termMap.get(term) + " ");
}


// A field is overridden only when that field is recognised. Never drop an
// unrelated accessibility selection just because a different one was typed.
function interpret(text, form = {}) {
  const q = normalizeTerms(text).toLowerCase().replace(/['’]/g, "").replace(/(\d),(?=\d)/g, "$1")
    .replace(/\s+/g, " ").trim();
  const rawBudget = String(form.budget ?? "").trim();
  const limit = rawBudget === "" ? null : Number(rawBudget);
  const prefs = {
    sports: [...(form.sports || [])],
    budget: Number.isFinite(limit) && limit > 0 ? limit : null,
    area: form.area || "", timing: form.timing || "", access: [...(form.access || [])]
  };
  const notes = [], parsed = [];
  const negated = match => /\b(?:not|no|except|avoid|without|dont (?:want|need)|do not (?:want|need)) (?:a |an |the |any |in )?$/
    .test(q.slice(0, match.index)) || /^ (?:access )?(?:is )?not (?:needed|required)/.test(q.slice(match.index + match[0].length));
  const requested = [];
  function read(word, pattern, category, list) {
    const match = q.match(pattern);
    if (!match) return;
    if (negated(match)) {
      notes.push(titleCase(word) + " was negated. Use the " + category + " filter to choose an alternative.");
    } else list.push(word);
  }

  // Avoid broadening a known but unavailable sport into all sports.
  const unavailable = q.match(/\b(ice hockey|water polo|curling|biathlon|skiing|snowboarding|luge|bobsleigh)\b/);
  if (unavailable && !negated(unavailable)) requested.push(titleCase(unavailable[0]));
  for (const [sport, pattern] of Object.entries(sportWords)) {
    if (sport === "Tennis" && /table[ -]tennis/.test(q)) continue;
    if (sport === "Hockey" && q.includes("ice hockey")) continue;
    if (sport === "Golf" && /disc[ -]golf/.test(q)) continue;
    read(sport, pattern, "sport", requested);
  }
  if (requested.length) {
    prefs.sports = requested;
    parsed.push("sport");
  }

  // Mask complete measurements before every money pattern, including bare amounts.
  // The separator prevents an adjacent amount from joining the distance.
  const priceText = q.replace(/(?:\d+(?:\.\d+)?|\.\d+)\s*[-–]?\s*(?:kms?|kilomet(?:res?|ers?)|m|metres?|meters?|miles?|mi)\b/g, " | ");
  if (priceText !== q) {
    notes.push("Distance from town centre affects ranking only. No distance limit was applied.");
  }
  const amount = priceText.match(/(?:₹|\brs\.?|\binr|\bbudget\b(?: of| is)?|\bunder\b|\bbelow\b|\bup\s*to\b|\bwithin\b|\bmax(?:imum)?\b|\bless than\b|\bno more than\b)\s*[:=]?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k\b)?/)
    || priceText.match(/\b(\d+(?:\.\d+)?)\s*(k)?\s*(?:rupees?|rs\.?|inr|₹|\/month|per month|monthly|max\b)/)
    || priceText.match(/^\s*(\d+(?:\.\d+)?)\s*(k)?\s*$/)
    || priceText.match(/\b(\d{3,7}|\d+(?:\.\d+)?(?=k\b))\s*(k)?\b(?!\s*(?:am|pm)\b)/);
  if (amount) {
    const value = Number(amount[1]) * (amount[2] ? 1000 : 1);
    if (Number.isFinite(value) && value <= Number.MAX_SAFE_INTEGER) {
      prefs.budget = value;
      parsed.push("budget");
    } else notes.push("The amount was too large. Your budget field was kept.");
  } else if (/\bfree\b(?![ -](?:parking|access|toilet))/.test(q.replace(/\bstep[ -]free\b/g, ""))) {
    prefs.budget = 0;
    parsed.push("budget");
  }
  const places = [];
  for (const area of AREAS) {
    const pattern = new RegExp("\\b" + area.toLowerCase().replaceAll(" ", "\\s*") + "\\b");
    read(area, pattern, "area", places);
  }
  if (places.length) {
    prefs.area = places[0];
    parsed.push("area");
    if (places.length > 1) notes.push("One preferred area at a time. Using " + prefs.area + ".");
  }
  const times = [];
  read("morning", /\b(mornings?|early)\b/, "time", times);
  read("afternoon", /\b(afternoons?|noon|midday)\b/, "time", times);
  read("evening", /\b(evenings?|after work|after school|night)\b/, "time", times);
  if (times.length) {
    prefs.timing = times[0];
    parsed.push("time");
    if (times.length > 1) notes.push("One time at a time. Using " + prefs.timing + ".");
  }
  const needs = new Set(prefs.access);
  for (const [tag, pattern] of Object.entries(accessWords)) {
    const match = q.match(pattern);
    if (!match) continue;
    if (negated(match)) {
      notes.push("'No " + ACCESS[tag].toLowerCase() + "' is not supported. Tick the box to require it. Your checkbox selection was kept.");
    } else {
      needs.add(tag);
      parsed.push(ACCESS[tag]);
    }
  }
  prefs.access = [...needs];
  if (q && !parsed.length && !notes.length) notes.push("No keywords recognised. Try a listed sport or use the filters.");
  if (/\b(weekends?|weekdays?|mon(day)?|tue(sday)?|wed(nesday)?|thu(rsday)?|fri(day)?|sat(urday)?|sun(day)?)\b/.test(q)) {
    notes.push("Days are shown on each card. The time filter only checks morning, afternoon or evening.");
  }
  return { prefs, parsed, notes: distinct(notes) };
}

// Tool 1. Sports are alternatives. Accessibility needs are cumulative.
function filterDirectory(prefs, data) {
  return data.filter(v =>
    (!prefs.sports.length || prefs.sports.includes(v.sport)) &&
    (prefs.budget == null || v.fee <= prefs.budget) &&
    (!prefs.area || v.area === prefs.area) &&
    (!prefs.timing || v.slots.includes(prefs.timing)) &&
    prefs.access.every(tag => v.access.includes(tag))
  );
}

// Tool 2. Keep full precision for ordering. Round the displayed total only.
function rankSuitability(matches, originalPrefs) {
  const { budget, area } = originalPrefs;
  return matches.map(v => {
    const parts = {
      budget: budget == null || v.fee === 0 ? 35 :
        budget === 0 ? 0 : 35 * Math.max(0, 1 - v.fee / budget / 2),
      distance: 30 * Math.max(0, 1 - v.km / 20),
      beginner: v.beginner ? 20 : 0,
      area: !area || area === v.area ? 15 : 0
    };
    const total = Object.values(parts).reduce((sum, n) => sum + n, 0);
    const differences = [];
    if (area && area !== v.area) differences.push("Outside " + area);
    if (budget != null && v.fee > budget) differences.push(money(v.fee - budget) + " over your budget");
    if (originalPrefs.timing && !v.slots.includes(originalPrefs.timing)) {
      differences.push("No " + originalPrefs.timing + " slot");
    }
    return { ...v, total, score: Math.round(total), parts, differences };
  }).sort((a, b) => b.total - a.total || a.fee - b.fee || a.name.localeCompare(b.name)).slice(0, 3);
}

function describe(prefs) {
  return [
    prefs.sports.join(" or "), prefs.budget == null ? "" : "Up to " + money(prefs.budget),
    prefs.area, titleCase(prefs.timing), ...prefs.access.map(a => ACCESS[a])
  ].filter(Boolean);
}

function explainEmpty(prefs, data) {
  const subset = data.filter(v => !prefs.sports.length || prefs.sports.includes(v.sport));
  const sport = prefs.sports.join(" or ") || "sports";
  if (!subset.length) return "There are no " + sport + " programs in this demo directory.";
  const missing = prefs.access.filter(tag => !subset.some(v => v.access.includes(tag)));
  const needs = (missing.length ? missing : prefs.access).map(a => ACCESS[a]).join(" + ");
  return "No " + sport + " program lists " + needs + (missing.length ? "." : " together.") +
    " All your access requirements stayed in place.";
}

function recommend(text, form, data = VENUES) {
  const log = [];
  const record = (tool, input, output, reason) => log.push({ tool, input, output, reason, time: new Date() });
  const { prefs, parsed, notes } = interpret(text, form);
  const summary = describe(prefs);
  record("Interpret", 1, 1, [
    parsed.length ? "Text applied." : "",
    summary.join(" · ") || "No restrictions. All programs are eligible.",
    ...notes
  ].filter(Boolean).join(" "));
  let current = { ...prefs };
  let matches = filterDirectory(current, data);
  const exactCount = matches.length;
  record("Filter directory", data.length, exactCount, "Checked all requested criteria.");
  if (prefs.sports.length && !data.some(v => prefs.sports.includes(v.sport))) {
    const emptyReason = explainEmpty(prefs, data);
    record("Explain result", data.length, 0, emptyReason);
    return { prefs, summary, notes, parsed, log, exactCount, count: 0, relaxed: [], results: [], emptyReason };
  }
  const steps = [];
  if (prefs.area) steps.push(["All areas", { area: "" }]);
  if (prefs.budget > 0) {
    const cap = prefs.budget * 1.25;
    steps.push(["Budget +25% to " + money(cap), { budget: cap }]);
  }
  if (prefs.timing) steps.push(["All time slots", { timing: "" }]);
  if (prefs.budget != null) steps.push(["Budget limit removed", { budget: null }]);

  const relaxed = [];
  for (const [reason, patch] of steps) {
    if (matches.length) break;
    current = { ...current, ...patch };
    relaxed.push(reason);
    matches = filterDirectory(current, data);
    record("Filter directory", data.length, matches.length, "No matches. Retried with " + relaxed.join(" · ") + ".");
  }
  let results = [], emptyReason = "";
  if (matches.length) {
    results = rankSuitability(matches, prefs);
    record("Rank suitability", matches.length, results.length,
      "Scored cost, distance, beginner support and area against the original preferences.");
  } else {
    emptyReason = explainEmpty(prefs, data);
    record("Explain result", data.length, 0, emptyReason);
  }
  return { prefs, summary, notes, parsed, log, exactCount, count: matches.length, relaxed, results, emptyReason };
}

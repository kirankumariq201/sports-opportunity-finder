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
  Tennis: /\btennis\b/
};
const accessWords = {
  wheelchair: /\b(wheel\s*chair(?:s)?|step[ -]free|ramp(?:s)?)\b/,
  "accessible-toilet": /\b(?:(?:accessible|adapted|disabled|wheelchair[ -]accessible)\s+)?(?:toilets?|restrooms?|washrooms?|bathrooms?)\b/,
  parking: /\b(?:car\s*)?parking\b/
};

// A field is overridden only when that field is recognised. Never drop an
// unrelated accessibility selection just because a different one was typed.
function interpret(text, form = {}) {
  const q = text.toLowerCase().replace(/['’]/g, "").replace(/(\d),(?=\d)/g, "$1")
    .replace(/\s+/g, " ").trim();
  const prefs = {
    sports: [...(form.sports || [])],
    budget: form.budget == null || form.budget === "" ? null : Number(form.budget),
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
  const unavailable = q.match(/\b(table tennis|volleyball|hockey|rugby|golf|archery|boxing|kabaddi|yoga|cycling|running|athletics|chess|squash|pickleball|skating)\b/);
  if (unavailable && !negated(unavailable)) requested.push(titleCase(unavailable[0]));
  for (const [sport, pattern] of Object.entries(sportWords)) {
    if (sport === "Tennis" && q.includes("table tennis")) continue;
    read(sport, pattern, "sport", requested);
  }
  if (requested.length) {
    prefs.sports = requested;
    parsed.push("sport");
  }

  const amount = q.match(/(?:₹|\brs\.?|\binr|\bbudget(?: of| is)?|\bunder|\bbelow|\bup to|\bupto|\bwithin|\bmax(?:imum)?|\bless than|\bno more than)\s*[:=]?\s*(?:₹|rs\.?|inr)?\s*(\d+(?:\.\d+)?)\s*(k\b)?/)
    || q.match(/\b(\d+(?:\.\d+)?)\s*(k)?\s*(?:rupees?|rs\.?|inr|₹|\/month|per month|monthly|max\b)/)
    || q.match(/^\s*(\d+(?:\.\d+)?)\s*(k)?\s*$/)
    || q.match(/\b(\d{3,7}|\d+(?:\.\d+)?(?=k\b))\s*(k)?\b(?!\s*(?:km|metres?|meters?|am|pm)\b)/);
  if (amount) {
    prefs.budget = Number(amount[1]) * (amount[2] ? 1000 : 1);
    parsed.push("budget");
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
      notes.push("Check the " + ACCESS[tag] + " filter. Your checkbox selection was kept.");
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
  record("Interpret", 1, 1, (parsed.length ? "Text applied. " : "") +
    (summary.join(" · ") || "No restrictions. All programs are eligible."));
  let current = { ...prefs };
  let matches = filterDirectory(current, data);
  const exactCount = matches.length;
  record("Filter directory", data.length, exactCount, "Checked all requested criteria.");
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
    record("Explain result", 0, 0, emptyReason);
  }
  return { prefs, summary, notes, parsed, log, exactCount, count: matches.length, relaxed, results, emptyReason };
}

// Browser interface. Input text is never inserted into HTML or sent anywhere.
if (typeof document !== "undefined") setupFinder();

function setupFinder() {
  const byId = id => document.getElementById(id);
  const icon = id => '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>';
  const row = (type, text, cls = "") => '<div class="meta ' + cls + '">' + icon(type) + '<span>' + text + '</span></div>';
  const warning = (message, cls = "") => '<div class="notice ' + cls + '">' + icon("info") + '<div>' + message + '</div></div>';
  const positions = {
    Badminton: "0% 0%", Football: "50% 0%", Swimming: "100% 0%",
    Basketball: "0% 100%", Cricket: "50% 100%", Tennis: "100% 100%"
  };
  const query = byId("query");
  const fullHint = query.placeholder;
  const narrow = window.matchMedia("(max-width: 920px)");
  function hint() {
    query.placeholder = narrow.matches ? "Try “Badminton under ₹1,000”" : fullHint;
  }
  hint();
  narrow.addEventListener("change", hint);
  const filters = byId("filters");
  const popup = byId("popup");
  const saved = new Set();
  const storeKey = "sports-finder:saved-v1";
  let persistent = true;
  let run;
  try {
    const stored = JSON.parse(localStorage.getItem(storeKey) || "[]");
    for (const name of stored) if (VENUES.some(v => v.name === name)) saved.add(name);
  } catch { persistent = false; }

  for (const sport of SPORTS) byId("sportField").add(new Option(sport, sport));
  for (const area of AREAS) byId("area").add(new Option(area, area));
  const fee = v => v.fee === 0 ? "Free" : money(v.fee);
  const slots = v => v.slots.map(titleCase).join(" &amp; ");
  function saveButton(v) {
    const active = saved.has(v.name);
    return '<button class="save" data-save="' + VENUES.findIndex(item => item.name === v.name) +
      '" aria-label="Save ' + v.name + '" aria-pressed="' + active + '">' + icon("heart") + '</button>';
  }

  function card(v, i) {
    const needs = run.prefs.access;
    const reasons = [
      ...v.differences.map(d => row("info", d, "diff")),
      ...(v.beginner ? [row("check", "Beginner friendly", "matched")] : []),
      ...needs.map(a => row("check", ACCESS[a], "matched"))
    ];
    if (!reasons.length) reasons.push(row("sport", "Experienced players"));
    return '<article class="card" aria-label="Rank ' + (i + 1) + ', ' + v.name + '">' +
      '<div class="picture ' + v.sport.toLowerCase() + '" style="--pos:' + positions[v.sport] + '">' +
        '<span class="fit">' + icon("target") + v.score + '% match</span>' + saveButton(v) + '</div>' +
      '<div class="cardBody"><div class="sportLabel">' + v.sport + '</div><h3>' + v.name + '</h3>' +
      row("pin", v.area + ' &nbsp;·&nbsp; ' + v.km + ' km from centre', "place") +
      '<div class="schedule">' + row("calendar", v.days) + row("time", slots(v)) + reasons.join("") + '</div>' +
      '<div class="cardEnd"><div class="price"><strong>' + fee(v) + '</strong>' + (v.fee ? ' /month' : '') +
      '</div><button class="link" data-detail="' + i + '" aria-label="Why this match for ' + v.name +
        '">Why this match' + icon("arrow") + '</button></div></div></article>';
  }

  function updateLog() {
    byId("calls").textContent = run.log.length + " steps";
    byId("entries").innerHTML = run.log.map(entry =>
      '<li><time datetime="' + entry.time.toISOString() + '">' +
      entry.time.toLocaleTimeString("en-GB", { hour12: false }) + '</time><b>' + entry.tool +
      '</b><span aria-label="' + entry.input + ' in, ' + entry.output + ' out">' +
      entry.input + ' → ' + entry.output + '</span><div>' + entry.reason + '</div></li>'
    ).join("");
  }

  function refresh() {
    byId("clear").hidden = !query.value;
    document.querySelectorAll(".samples button").forEach(btn => {
      btn.setAttribute("aria-pressed", btn.textContent === query.value ? "true" : "false");
    });
    const budget = byId("budget");
    const invalid = !budget.validity.valid;
    byId("budgetError").hidden = !invalid;
    budget.setAttribute("aria-invalid", String(invalid));
    if (invalid) {
      byId("heading").textContent = "Check your budget";
      for (const id of ["intent", "count", "cards", "entries", "calls"]) byId(id).replaceChildren();
      byId("feedback").innerHTML = warning("Use a non-negative whole amount or leave the budget blank.");
      byId("announcement").textContent = "Invalid budget. Search paused.";
      return;
    }
    const fields = {
      sports: byId("sportField").value ? [byId("sportField").value] : [],
      area: byId("area").value,
      timing: byId("timing").value,
      budget: budget.value,
      access: Array.from(filters.querySelectorAll("input:checked"), el => el.value)
    };
    run = recommend(query.value, fields);
    const { results, count, summary, notes, relaxed, emptyReason, parsed } = run;
    const alternative = relaxed.length && count;
    byId("heading").textContent = !count ? "No suitable programs" : alternative ? "Closest alternatives" : "Top recommendations";
    byId("count").textContent = count ? results.length + " of " + count + (count === 1 ? " program" : " programs") : "";
    byId("intent").innerHTML = query.value.trim() && summary.length
      ? "<b>Searching for</b>" + summary.map(s => "<span>" + s + "</span>").join("") +
        (parsed.length ? '<button id="useFields" class="link">Use filters only</button>' : "") : "";
    byId("feedback").innerHTML = notes.map(note => warning(note, "neutral")).join("") +
      (relaxed.length ? warning("<b>No exact matches.</b> Tried " + relaxed.join(" → ") +
        ". Sport and accessibility stayed fixed.") : "");
    byId("cards").innerHTML = count ? results.map(card).join("") :
      '<div class="panel empty"><h3>No match in this directory</h3><p>' + emptyReason +
      '</p><button class="link" id="startOver">' + icon("back") + 'Start over</button></div>';
    byId("announcement").textContent = byId("heading").textContent + ". " +
      (count ? byId("count").textContent + ". " + results.map(v => v.name).join(", ") : emptyReason) +
      ". " + relaxed.join(". ");
    updateLog();
  }

  function show(title, content) {
    byId("dialogTitle").textContent = title;
    byId("dialogBody").innerHTML = content;
    if (!popup.open) popup.showModal();
    popup.scrollTop = 0;
  }
  function details(v) {
    const prefs = run.prefs, points = v.parts;
    const lines = [
      [prefs.budget == null ? "No budget limit" : "Budget of " + money(prefs.budget), points.budget, 35],
      [v.km + " km from town centre", points.distance, 30],
      [v.beginner ? "Beginner friendly" : "For experienced players", points.beginner, 20],
      [prefs.area ? "Preferred area · " + prefs.area : "No area preference", points.area, 15]
    ];
    const reasons = [v.sport + " in " + v.area + " · " + fee(v) + (v.fee ? "/month" : ""),
      v.days + " · " + slots(v)];
    if (prefs.budget != null && v.fee <= prefs.budget) {
      reasons.push(v.fee === prefs.budget ? "Exactly on budget" : money(prefs.budget - v.fee) + " below your budget");
    }
    if (prefs.timing && v.slots.includes(prefs.timing)) reasons.push(titleCase(prefs.timing) + " slot available");
    show(v.name, reasons.map(reason => row("check", reason)).join("") +
      v.differences.map(d => row("info", d, "diff")).join("") +
      '<h3>Accessibility</h3>' + (v.access.length ? v.access.map(tag =>
        row("check", ACCESS[tag] + (prefs.access.includes(tag) ? " · Required" : ""), "matched")
      ).join("") : "<p>No features listed.</p>") +
      '<h3>Match score</h3><div class="breakdown">' + lines.map(([label, n, max]) =>
        '<div><span>' + label + '</span><b>' + Number(n.toFixed(2)) + ' / ' + max + '</b></div>'
      ).join("") + '<div><span>Rounded total</span><span>' + v.score + ' / 100</span></div></div>' +
      '<p>Scores use the original preferences, including after a wider search. A match score is a ranking aid, not a probability.</p>');
  }
  function savedList() {
    const list = VENUES.filter(v => saved.has(v.name));
    show("Saved programs", list.length ? list.map(v =>
      '<div class="savedRow"><div><b>' + v.name + '</b><small>' + v.sport + ' · ' + v.area + ' · ' +
      fee(v) + (v.fee ? '/month' : '') + '</small><small>' + v.days + ' · ' + slots(v) +
      '</small><small>' + (v.access.map(a => ACCESS[a]).join(", ") || "No access features listed") +
      '</small></div>' + saveButton(v) + '</div>').join("") +
      '<p>' + (persistent ? "Saved on this browser." : "Only saved until this page closes.") +
      ' Your current search filters do not apply here.</p>' :
      '<p>Choose the bookmark on a recommendation to keep its fee, schedule and access details here.</p>');
  }
  function updateSaved() {
    byId("savedCount").textContent = saved.size;
    byId("savedCount").hidden = !saved.size;
    document.querySelectorAll("[data-save]").forEach(btn =>
      btn.setAttribute("aria-pressed", String(saved.has(VENUES[btn.dataset.save].name))));
  }
  byId("helpBtn").onclick = () => show("How it works",
    '<p>This demo uses 30 fictional programs in Visakhapatnam. All fees, access features and distances are illustrative.</p>' +
    '<h3>1. Tell us what matters</h3><p>Use the filters or type a request. Recognised keywords take priority for sport, area, budget and time. Type two sports to allow either one. Access needs add to checked boxes.</p>' +
    '<h3>2. Check every requirement</h3><p>When nothing fits, the finder tries all areas, then a 25% larger budget, then any time, then no budget cap. It stops at the first success. Sport and access needs stay fixed.</p>' +
    '<h3>3. Compare the top three</h3><p>Monthly fee contributes up to 35 points, distance from town centre 30, beginner support 20 and preferred area 15. These weights are design choices. Open “Why this match” to check a score.</p>' +
    '<p>The agent uses local keyword rules. Review the interpreted request above the results. No search text leaves this page.</p>');
  byId("close").onclick = () => popup.close();
  popup.addEventListener("click", e => {
    if (e.target !== popup) return;
    const box = popup.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) popup.close();
  });
  byId("saved").onclick = savedList;
  function reset() {
    query.value = "";
    filters.reset();
    refresh();
  }
  function goToResults() {
    byId("results").focus({ preventScroll: true });
    byId("results").scrollIntoView({ block: "start" });
  }
  document.addEventListener("click", event => {
    const btn = event.target.closest("button");
    if (!btn) return;
    if (btn.hasAttribute("data-detail")) details(run.results[btn.dataset.detail]);
    if (btn.hasAttribute("data-save")) {
      const name = VENUES[btn.dataset.save].name;
      if (saved.has(name)) saved.delete(name);
      else saved.add(name);
      try { localStorage.setItem(storeKey, JSON.stringify([...saved])); }
      catch { persistent = false; }
      if (popup.open) { savedList(); byId("close").focus(); }
      updateSaved();
      byId("announcement").textContent = name + (saved.has(name) ? " saved." : " removed.");
    }
    if (btn.id === "clear" || btn.id === "useFields") {
      query.value = "";
      refresh();
      query.focus();
    }
    if (btn.id === "reset" || btn.id === "startOver") {
      reset();
      if (btn.id === "startOver") query.focus();
    }
    if (btn.closest(".samples")) {
      query.value = query.value === btn.textContent ? "" : btn.textContent;
      refresh();
    }
  });
  byId("toggleFilters").onclick = () => {
    const open = byId("sidebar").classList.toggle("expanded");
    byId("toggleFilters").setAttribute("aria-expanded", String(open));
  };
  byId("toLog").onclick = () => {
    byId("trace").open = true;
    byId("trace").querySelector("summary").focus({ preventScroll: true });
    byId("trace").scrollIntoView({ block: "start" });
  };
  query.addEventListener("input", refresh);
  filters.addEventListener("input", refresh);
  for (const form of [filters, byId("search")]) form.onsubmit = e => {
    e.preventDefault();
    refresh();
    goToResults();
  };
  updateSaved();
  refresh();
}

const pptxgen = require("pptxgenjs");
const React = require("react");
const ReactDOMServer = require("react-dom/server");
const sharp = require("sharp");
const lu = require("react-icons/lu");
const path = require("path");
// Optional theme post-processor (was a local helper script); skipped when not available.
let applyTheme = async () => {};
try { ({ applyTheme } = require(process.env.APPLY_THEME_JS || "./apply_theme.js")); } catch (e) {}

const WORK = __dirname; // images (dots.png, fig-*.png, silk_b.png) sit next to this script
const OUT = process.argv[2] || path.resolve(__dirname, "SLIDE DECK.pptx");

const HEX = {
  ink: "0E1726", surface: "17233A", raised: "22314D", white: "FFFFFF", cream: "F4F1EA",
  gold: "E8B04A", teal: "2EC4B6", coral: "FF6B6B", peri: "8B9CF7", muted: "9AA8BD", dim: "5B6B84",
};
const THEME = {
  name: "Passkeys Ink",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: HEX.ink, lt1: HEX.white, dk2: HEX.surface, lt2: HEX.cream,
    accent1: HEX.gold, accent2: HEX.teal, accent3: HEX.coral, accent4: HEX.peri,
    accent5: HEX.muted, accent6: HEX.raised, hlink: HEX.teal, folHlink: HEX.peri,
  },
};
const HEAD = "Cambria";
const MONO = "Courier New";

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Why Passkey UX Varies Across Websites, and How FIDO Guidance Can Fix It";
pres.author = "Dev Singh Shekhawat, Neeraj Yadav, Arnav Goel";
pres.company = "Shiv Nadar University";
pres.subject = "Endsem presentation, 3 Dec 2026";
const C = pres.SchemeColor;
const COL = {
  ink: C.text1, surface: C.text2, white: C.background1, cream: C.background2,
  gold: C.accent1, teal: C.accent2, coral: C.accent3, peri: C.accent4, muted: C.accent5, raised: C.accent6,
};

const W = 13.333, M = 0.6, CW = W - 2 * M;

// ---------- layouts ----------
pres.defineSlideMaster({
  title: "TITLE_DARK",
  background: { color: COL.ink },
  objects: [],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: COL.ink },
  objects: [
    { placeholder: { options: { name: "kicker", type: "body", x: M, y: 0.3, w: 9, h: 0.32, fontSize: 11, bold: true, color: COL.gold, charSpacing: 3, margin: 0, valign: "middle" }, text: "" } },
    { placeholder: { options: { name: "title", type: "title", x: M, y: 0.62, w: CW, h: 0.8, fontFace: HEAD, fontSize: 30, bold: true, color: COL.cream, margin: 0, valign: "middle", align: "left" }, text: "" } },
    { text: { text: "Why Passkey UX Varies Across Websites, and How FIDO Guidance Can Fix It  ·  Endsem, 3 Dec 2026", options: { x: M, y: 7.02, w: 9, h: 0.3, fontSize: 9, color: COL.muted, margin: 0 } } },
  ],
  slideNumber: { x: 12.23, y: 7.02, w: 0.5, h: 0.3, fontSize: 9, color: COL.muted, align: "right", margin: 0 },
});

// ---------- helpers ----------
const iconCache = {};
async function icon(name, hex, px = 256) {
  const key = name + hex;
  if (iconCache[key]) return iconCache[key];
  const svg = ReactDOMServer.renderToStaticMarkup(React.createElement(lu[name], { color: "#" + hex, size: px }));
  const buf = await sharp(Buffer.from(svg)).resize(px, px).png().toBuffer();
  return (iconCache[key] = "image/png;base64," + buf.toString("base64"));
}
function shadow() { return { type: "outer", color: "000000", opacity: 0.35, blur: 8, offset: 2, angle: 90 }; }
function card(s, x, y, w, h, fill = COL.surface, name = "card", opts = {}) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill, width: 0 }, rectRadius: 0.12, shadow: opts.noShadow ? undefined : shadow(), objectName: name });
}
function t(s, text, o) { s.addText(text, Object.assign({ isTextBox: true, margin: 0, color: COL.cream, fontSize: 14, valign: "top" }, o)); }
async function iconCircle(s, name, x, y, d, circle, iconHex, objName = "icon") {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: circle }, line: { color: circle, width: 0 }, objectName: objName + " circle" });
  const p = d * 0.22;
  s.addImage({ data: await icon(name, iconHex), x: x + p, y: y + p, w: d - 2 * p, h: d - 2 * p, altText: name.replace("Lu", "") + " icon", objectName: objName });
}
function numCircle(s, label, x, y, d, fill, textColor = COL.ink, fs = 14) {
  s.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: "badge " + label });
  t(s, label, { x, y, w: d, h: d, align: "center", valign: "middle", bold: true, fontSize: fs, color: textColor });
}
function figCard(s, file, x, y, w, ratio, alt, pad = 0.12) {
  const iw = w - 2 * pad, ih = iw / ratio, h = ih + 2 * pad;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: COL.white }, line: { color: COL.white, width: 0 }, rectRadius: 0.1, shadow: shadow(), objectName: "figure card" });
  s.addImage({ path: path.join(WORK, file), x: x + pad, y: y + pad, w: iw, h: ih, altText: alt, objectName: "figure" });
  return h;
}
function arrow(s, x, y, w, h, color, flipH = false) {
  s.addShape(pres.shapes.LINE, { x, y, w, h, line: { color, width: 2, endArrowType: "triangle" }, flipH, objectName: "arrow" });
}
function pill(s, text, x, y, w, fill, textColor = COL.ink, fs = 10) {
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h: 0.32, fill: { color: fill }, line: { color: fill, width: 0 }, rectRadius: 0.16, objectName: "pill " + text });
  t(s, text, { x, y, w, h: 0.32, align: "center", valign: "middle", bold: true, fontSize: fs, color: textColor, charSpacing: 1 });
}
function content(section, kicker, title) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(kicker, { placeholder: "kicker" });
  s.addText(title, { placeholder: "title" });
  return s;
}
const chartText = { catAxisLabelColor: HEX.cream, valAxisLabelColor: HEX.muted, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontSize: 12, legendFontSize: 12, legendColor: HEX.cream };

(async () => {
  pres.addSection({ title: "Introduction" });
  // ================= 1. TITLE =================
  {
    const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Introduction" });
    t(s, "ENDSEM PRESENTATION  ·  3 DECEMBER 2026", { x: M, y: 0.5, w: 8, h: 0.35, fontSize: 12, bold: true, color: COL.gold, charSpacing: 4 });
    t(s, "Why Passkey UX Varies Across Websites, and How FIDO Guidance Can Fix It", { x: M, y: 0.88, w: 11.2, h: 1.5, fontFace: HEAD, fontSize: 40, bold: true });
    t(s, "Reproducing, correcting and explaining \u201CPasskeys in the Wild\u201D across 111 websites", { x: M, y: 2.42, w: 11.2, h: 0.42, fontSize: 18, color: COL.muted });
    const authors = [["Dev Singh Shekhawat", "2310110099"], ["Neeraj Yadav", "2310110199"], ["Arnav Goel", "2310110062"]];
    authors.forEach(([n, r], i) => {
      t(s, [{ text: n, options: { bold: true, fontSize: 15, color: COL.cream, breakLine: true } }, { text: "Roll No. " + r, options: { fontSize: 12, color: COL.muted } }], { x: M + i * 3.1, y: 2.98, w: 3.0, h: 0.6 });
    });
    t(s, "Department of Computer Science and Engineering  ·  Shiv Nadar University", { x: M, y: 3.6, w: 10, h: 0.3, fontSize: 12, color: COL.muted });
    s.addImage({ path: path.join(WORK, "dots.png"), x: M, y: 4.05, w: 11.72, h: 2.85, altText: "Dot matrix of all 111 sites by 27 factor codes from the baseline data", objectName: "dot-matrix art" });
    t(s, [
      { text: "Every dot is one site × factor code from the real 111-site data:  ", options: { color: COL.muted } },
      { text: "● full match  ", options: { color: COL.gold } }, { text: "● partial  ", options: { color: COL.teal } },
      { text: "● non-match  ", options: { color: COL.coral } }, { text: "● not applicable", options: { color: COL.muted } },
    ], { x: M, y: 6.97, w: CW, h: 0.3, fontSize: 10 });
    s.addNotes("[~30 s] Good morning. We are Dev, Neeraj and Arnav. Our project re-examines a SOUPS 2026 paper, Passkeys in the Wild, which measured how consistently 111 websites implement passkeys. The art behind the title is the actual dataset: each dot is one website's code on one factor. Gold is a full match with the FIDO guidelines, coral a non-match. You can already see that some rows are almost all gold and some are split, and that is the story of this talk.");
  }

  // ================= 4. TECHNICAL BACKGROUND =================
  {
    const s = content("Introduction", "01  ·  INTRODUCTION", "Passkeys: how they work, and the settings that vary");
    const nodes = [["LuFingerprint", "Authenticator", "Platform (Windows Hello, Touch ID), phone or security key. Holds the private key."],
      ["LuGlobe", "Browser · WebAuthn API", "Mediates create() and get(); can offer passkeys inside autofill."],
      ["LuServer", "Website (relying party)", "Sends options, stores the public key, verifies signed responses."]];
    const nw = 3.45, gap = (CW - 3 * nw) / 2;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (nw + gap);
      card(s, x, 1.65, nw, 1.75, COL.surface, "flow node");
      await iconCircle(s, nodes[i][0], x + 0.2, 1.8, 0.65, COL.raised, HEX.gold);
      t(s, nodes[i][1], { x: x + 1.0, y: 1.82, w: nw - 1.15, h: 0.6, fontSize: 15, bold: true, valign: "middle" });
      t(s, nodes[i][2], { x: x + 0.2, y: 2.55, w: nw - 0.4, h: 0.8, fontSize: 12.5, color: COL.muted });
      if (i < 2) {
        const ax = x + nw + 0.1, aw = gap - 0.2;
        arrow(s, ax, 2.3, aw, 0, HEX.teal);
        arrow(s, ax, 2.75, aw, 0, HEX.gold, true);
      }
    }
    t(s, [{ text: "Registration  ", options: { color: COL.teal, bold: true } }, { text: "navigator.credentials.create()", options: { fontFace: MONO, color: COL.cream } },
      { text: "        Sign-in  ", options: { color: COL.gold, bold: true } }, { text: "navigator.credentials.get()", options: { fontFace: MONO, color: COL.cream } }],
      { x: M, y: 3.55, w: CW, h: 0.35, fontSize: 13, align: "center" });
    const chips = [["authenticatorAttachment", true, "“platform” restricts registration to the device's own authenticator, blocking security keys and phones."],
      ["userVerification", true, "required / preferred / discouraged: must a PIN or biometric prove the user, not just the device?"],
      ["Discoverable credentials", false, "Usernameless login. Username-first login instead sends allowCredentials for one named account."],
      ["Conditional mediation", false, "Passkeys offered in the browser's autofill. Needs a pending request and server changes."]];
    const cw4 = (CW - 3 * 0.3) / 4;
    chips.forEach(([h, mono, d], i) => {
      const x = M + i * (cw4 + 0.3);
      card(s, x, 4.15, cw4, 2.2, COL.surface, "concept card");
      t(s, h, { x: x + 0.22, y: 4.32, w: cw4 - 0.44, h: 0.5, fontSize: mono ? 11.5 : 15, bold: true, color: COL.gold, fontFace: mono ? MONO : undefined, valign: "middle" });
      t(s, d, { x: x + 0.22, y: 4.88, w: cw4 - 0.44, h: 1.4, fontSize: 14, color: COL.cream });
    });
    s.addNotes("[~50 s] Passkeys are replacing passwords on major websites. A passkey is a public-key credential. Three parties are involved: the authenticator that holds the private key, the browser's WebAuthn API, and the website, called the relying party. Registration calls create, sign-in calls get. Four settings matter for our results. authenticatorAttachment set to platform blocks security keys and phones. userVerification decides whether a PIN or biometric is required. Discoverable credentials allow usernameless login, while username-first login asks for a name first. And conditional mediation shows passkeys in autofill.");
  }

  pres.addSection({ title: "Problem & motivation" });
  // ================= 2. PROBLEM =================
  {
    const s = content("Problem & motivation", "02  ·  PROBLEM STATEMENT & MOTIVATION", "Are passkey experiences consistent, and why not?");
    t(s, "PROBLEM", { x: M, y: 1.7, w: 3, h: 0.3, fontSize: 11, bold: true, color: COL.gold, charSpacing: 3 });
    t(s, "Every website integrates passkeys on its own, so users meet a different flow on every site. Ramat et al. measured this across 111 websites and reported moderate consistency and three clusters.", { x: M, y: 2.05, w: 5.7, h: 1.9, fontFace: HEAD, fontSize: 19, italic: true });
    t(s, "Do those conclusions hold up, and why do sites differ?", { x: M, y: 4.0, w: 5.7, h: 0.85, fontFace: HEAD, fontSize: 19, bold: true, color: COL.gold });
    card(s, M, 5.1, 5.7, 1.5, COL.surface, "objective card");
    t(s, [{ text: "OBJECTIVE", options: { fontSize: 11, bold: true, color: COL.teal, charSpacing: 3, breakLine: true } },
      { text: "Reproduce the study from its released data, correct it where the data show a defect, explain the variation, and propose fixes to the FIDO guidance.", options: { fontSize: 14, color: COL.cream } }],
      { x: M + 0.25, y: 5.25, w: 5.2, h: 1.25, paraSpaceAfter: 4 });
    const rqs = [
      ["RQ1", "Does it reproduce, and hold up?", "Does the original analysis reproduce from the released data, and does it survive cluster validation?"],
      ["RQ2", "Where do websites differ?", "On which of the 28 comparison factors do websites split the most?"],
      ["RQ3", "Why, and how do we fix it?", "What in the source guidance explains the split, and what would make implementations consistent?"],
    ];
    rqs.forEach(([n, h, d], i) => {
      const y = 1.7 + i * 1.7, x = 6.75;
      card(s, x, y, 5.98, 1.5, COL.surface, "RQ card");
      numCircle(s, n, x + 0.3, y + 0.35, 0.8, COL.gold, COL.ink, 14);
      t(s, h, { x: x + 1.35, y: y + 0.2, w: 4.4, h: 0.4, fontSize: 17, bold: true });
      t(s, d, { x: x + 1.35, y: y + 0.62, w: 4.4, h: 0.75, fontSize: 13.5, color: COL.muted });
    });
    s.addNotes("[~45 s] Passkeys replace passwords, but every website wires them up differently, so users see different setup, sign-in and deletion flows. Ramat et al. measured this and concluded that sites are moderately consistent and fall into three clusters. Our problem: are those conclusions actually supported by their own data, and if sites do differ, why? We framed three research questions: does it reproduce, where do sites differ, and why, with fixes. Our objective was to answer all three using only the authors' released data, plus one independent public dataset at the end.");
  }

  // ================= 3. BACKGROUND & MOTIVATION =================
  {
    const s = content("Problem & motivation", "03  ·  PROBLEM STATEMENT & MOTIVATION", "A published baseline that shapes how passkeys are judged");
    const stats = [["111", "websites from passkeys.directory, coded by hand"], ["28", "comparison factors: 23 from FIDO guidelines, 5 from open coding"], ["3", "clusters claimed: Standard 89, Selective 20, Experimental 2"], ["0.57", "mean pairwise distance, read as “moderate consistency”"]];
    const tw = (CW - 3 * 0.3) / 4;
    stats.forEach(([n, l], i) => {
      const x = M + i * (tw + 0.3);
      card(s, x, 1.7, tw, 2.25, COL.surface, "stat tile");
      t(s, n, { x: x + 0.25, y: 1.85, w: tw - 0.5, h: 1.0, fontFace: HEAD, fontSize: 54, bold: true, color: COL.gold });
      t(s, l, { x: x + 0.25, y: 2.9, w: tw - 0.5, h: 0.95, fontSize: 14, color: COL.muted });
    });
    t(s, "Why this matters", { x: M, y: 4.35, w: 6, h: 0.4, fontSize: 18, bold: true });
    const why = [["LuUsers", "Users meet different flows", "Inconsistent setup, sign-in and deletion confuse users and push them back to passwords."],
      ["LuBookOpen", "Guidance is the lever", "Sites build from FIDO, Google and Microsoft guidance. Where it is vague, implementations drift."],
      ["LuScale", "Claims steer decisions", "A study's headline numbers shape how guidance gets revised, so they must be reproducible and valid."]];
    const cw3 = (CW - 2 * 0.3) / 3;
    for (let i = 0; i < 3; i++) {
      const x = M + i * (cw3 + 0.3);
      await iconCircle(s, why[i][0], x, 4.95, 0.75, COL.raised, HEX.teal);
      t(s, why[i][1], { x: x + 0.95, y: 4.95, w: cw3 - 0.95, h: 0.4, fontSize: 16, bold: true });
      t(s, why[i][2], { x: x + 0.95, y: 5.4, w: cw3 - 0.95, h: 1.3, fontSize: 14, color: COL.muted });
    }
    s.addNotes("[~45 s] Some context. The original study hand-coded 111 websites on 28 factors, mostly taken from the FIDO Alliance design guidelines. They computed a distance between every pair of sites, got a mean of 0.57, called that moderate consistency, and clustered the sites into three groups. Why does this matter? Inconsistent flows confuse users. Guidance is the main lever for fixing that. And a published baseline like this steers how that guidance gets revised, so it has to be right.");
  }

  pres.addSection({ title: "Literature review" });
  // ================= 5. LITERATURE =================
  {
    const s = content("Literature review", "04  ·  LITERATURE REVIEW", "What we built on");
    const cards = [
      ["SOUPS 2026", COL.gold, "Ramat et al. — Passkeys in the Wild", "Coded 111 sites on 28 FIDO-derived factors (0–3 scale). RMS distance and average linkage gave 3 clusters (89/20/2) and “moderate consistency”.", "Our use: reproduce and audit it [1, 2]"],
      ["USENIX SECURITY 2026", COL.teal, "Jannett et al. — The State of Passkeys", "Captured each site's WebAuthn options, login modes and 50 server-side attack checks. Open data, Apache-2.0.", "Our use: link 87 of our sites to it [3, 4]"],
      ["GUIDELINES", COL.peri, "FIDO Passkey Central · Google · Microsoft · NIST", "Patterns labelled Required, Optional or Security-key, with flows and sample copy. Descriptive: no pass/fail criteria.", "Our use: trace every factor to its source [5–9]"],
      ["METHODS", COL.muted, "Cluster validation and statistics", "Silhouette (Rousseeuw), bootstrap Jaccard (Hennig), adjusted Rand index, Gower distance, Holm correction.", "Our use: test whether the clusters are real [12–17]"],
    ];
    const cw2 = (CW - 0.3) / 2;
    cards.forEach(([tag, tc, h, d, use], i) => {
      const x = M + (i % 2) * (cw2 + 0.3), y = 1.65 + Math.floor(i / 2) * 2.62;
      card(s, x, y, cw2, 2.42, COL.surface, "paper card");
      pill(s, tag, x + 0.25, y + 0.22, tag.length * 0.095 + 0.45, tc);
      t(s, h, { x: x + 0.25, y: y + 0.65, w: cw2 - 0.5, h: 0.4, fontSize: 16, bold: true });
      t(s, d, { x: x + 0.25, y: y + 1.07, w: cw2 - 0.5, h: 0.85, fontSize: 14, color: COL.muted });
      t(s, use, { x: x + 0.25, y: y + 1.95, w: cw2 - 0.5, h: 0.32, fontSize: 13, italic: true, color: COL.gold });
    });
    s.addNotes("[~50 s] Four bodies of work. First, Ramat et al., the paper we reproduce. Second, Jannett et al. at USENIX Security 2026, who measured what passkey sites actually send and accept at the protocol level and released the data; we linked 87 of our sites to it. Third, the guidance itself: FIDO's Passkey Central, Google, Microsoft and NIST. A key insight is that the FIDO patterns are descriptive, with no pass or fail criteria. Fourth, the standard statistics we used to check whether clusters are real: silhouette, bootstrap stability, adjusted Rand index and Holm correction.");
  }

  pres.addSection({ title: "Research gaps & novelty" });
  {
    const s = content("Research gaps & novelty", "05  ·  RESEARCH GAPS & NOVELTY", "What the original study left open, and what we add");
    t(s, "GAP IN EXISTING WORK", { x: M, y: 1.6, w: 5.2, h: 0.3, fontSize: 11, bold: true, color: COL.coral, charSpacing: 3 });
    t(s, "OUR NOVEL CONTRIBUTION", { x: 6.55, y: 1.6, w: 6.1, h: 0.3, fontSize: 11, bold: true, color: COL.teal, charSpacing: 3 });
    const gn = [
      ["Clusters reported without validation", "Three clusters and “moderate consistency” taken at face value", "First validation of the clusters", "Silhouette, bootstrap Jaccard, ARI, permutation null and 7 sensitivity conditions"],
      ["Factors never checked for redundancy", "28 factors treated as independent", "Duplicated factors found and corrected", "F09 ≡ F10 on 111/111 sites; rule-derived partials recoded → 27-factor baseline"],
      ["Measures where sites differ, not why", "No link from factors back to the guidance", "Every factor traced to its source", "FIDO, Google, Microsoft, NIST: six recurring reasons for the split"],
      ["UX walkthrough only, one coder", "No protocol view, no inter-rater statistics", "Linkage to protocol-level data (87 sites)", "Account-revealing login, UV inconsistency, and a second coding (κ)"],
    ];
    gn.forEach(([gh, gd, nh, nd], i) => {
      const y = 1.98 + i * 1.08;
      card(s, M, y, 5.35, 0.94, COL.surface, "gap card", { noShadow: true });
      t(s, [{ text: gh, options: { bold: true, color: COL.cream, breakLine: true } }, { text: gd, options: { color: COL.muted, fontSize: 12.5 } }], { x: M + 0.22, y, w: 4.95, h: 0.94, fontSize: 14.5, valign: "middle" });
      arrow(s, M + 5.45, y + 0.47, 0.42, 0, HEX.gold);
      card(s, 6.55, y, 6.18, 0.94, COL.raised, "novelty card", { noShadow: true });
      t(s, [{ text: nh, options: { bold: true, color: COL.teal, breakLine: true } }, { text: nd, options: { color: COL.cream, fontSize: 12.5 } }], { x: 6.77, y, w: 5.8, h: 0.94, fontSize: 14.5, valign: "middle" });
    });
    card(s, M, 6.35, CW, 0.5, COL.surface, "base banner", { noShadow: true });
    t(s, [{ text: "Foundation: ", options: { bold: true, color: COL.gold } }, { text: "an exact reproduction from the released data, with every discrepancy between paper, scripts and data documented.", options: { color: COL.cream } }], { x: M + 0.22, y: 6.35, w: CW - 0.44, h: 0.5, fontSize: 13.5, valign: "middle" });
    s.addNotes("[~50 s] Four gaps in the existing work, and what we add for each. One: the clusters and the consistency score were never validated; we are the first to test them with silhouette, bootstrap stability, a permutation null and seven sensitivity conditions. Two: the 28 factors were treated as independent; we found that two pairs count the same setting and built a corrected 27-factor baseline. Three: the study measures where sites differ but not why; we trace every factor to its guidance source. Four: it is a UX walkthrough by one team; we link 87 sites to independent protocol-level data. All of this rests on an exact reproduction.");
  }
  pres.addSection({ title: "Methodology" });
  // ================= 7. METHODOLOGY FLOW =================
  {
    const s = content("Methodology", "06  ·  METHODOLOGY", "Reproduce first, then correct, validate and explain");
    const steps = [
      ["Released data", "Zenodo: 111 sites × 28 factors, codes 0–3", COL.gold],
      ["Reproduce", "Authors' scripts unchanged + independent re-implementation", COL.gold],
      ["Audit", "Find duplicated factors and reporting artefacts", COL.gold],
      ["Baseline V1", "D1 merge, D2 recode, D3 scale by 2 → 27 factors", COL.gold],
      ["Consistency", "Per-factor agreement and normalized entropy", COL.teal],
      ["Validation", "Silhouette, bootstrap Jaccard, ARI, permutation null", COL.teal],
      ["Sensitivity", "10 conclusions tested under 7 conditions (S1–S7)", COL.teal],
      ["Source tracing", "Every factor mapped to FIDO, Google, Microsoft, NIST", COL.peri],
      ["Protocol linkage", "State of Passkeys data for 87 sites", COL.peri],
      ["Recommendations", "8 for FIDO, 3 for sites, audit-framework changes", COL.peri],
    ];
    const bw = 2.15, ga = (CW - 5 * bw) / 4, bh = 1.45, y1 = 1.7, y2 = 3.75;
    steps.forEach(([h, d, c], i) => {
      const row = i < 5 ? 0 : 1, col = row === 0 ? i : 9 - i;
      const x = M + col * (bw + ga), y = row === 0 ? y1 : y2;
      card(s, x, y, bw, bh, COL.surface, "step " + (i + 1));
      numCircle(s, String(i + 1), x + 0.15, y + 0.15, 0.42, c, COL.ink, 12);
      t(s, h, { x: x + 0.62, y: y + 0.15, w: bw - 0.67, h: 0.42, fontSize: 13.5, bold: true, valign: "middle" });
      t(s, d, { x: x + 0.15, y: y + 0.65, w: bw - 0.3, h: 0.75, fontSize: 12, color: COL.muted });
      if (row === 0 && i < 4) arrow(s, x + bw + 0.05, y + bh / 2, ga - 0.1, 0, HEX.dim);
      if (row === 1 && i < 9) arrow(s, x - ga + 0.05, y + bh / 2, ga - 0.1, 0, HEX.dim, true);
    });
    arrow(s, M + 4 * (bw + ga) + bw / 2, y1 + bh + 0.05, 0, y2 - y1 - bh - 0.1, HEX.dim);
    t(s, [{ text: "● ", options: { color: COL.gold } }, { text: "Reproduce & correct    ", options: { color: COL.muted } }, { text: "● ", options: { color: COL.teal } }, { text: "Analyse    ", options: { color: COL.muted } }, { text: "● ", options: { color: COL.peri } }, { text: "Explain & extend", options: { color: COL.muted } }], { x: M, y: 5.32, w: 6, h: 0.3, fontSize: 11 });
    t(s, "TOOLS & FRAMEWORKS", { x: M, y: 5.78, w: 4, h: 0.3, fontSize: 11, bold: true, color: COL.gold, charSpacing: 3 });
    const tools = ["Python 3", "pandas", "NumPy", "SciPy", "scikit-learn", "statsmodels", "matplotlib", "openpyxl", "tldextract", "pytest", "Git", "Zenodo API"];
    let tx = M;
    tools.forEach((tl) => {
      const w = tl.length * 0.075 + 0.32;
      s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: tx, y: 6.15, w, h: 0.4, fill: { color: COL.raised }, line: { color: COL.raised, width: 0 }, rectRadius: 0.2, objectName: "tool " + tl });
      t(s, tl, { x: tx, y: 6.15, w, h: 0.4, align: "center", valign: "middle", fontSize: 12, color: COL.cream });
      tx += w + 0.1;
    });
    s.addNotes("[~60 s] This is our process. Gold is reproduce and correct: we take the released data, run the authors' scripts unchanged and re-implement the pipeline independently, audit it, and build a corrected baseline. D1 merges two identical factors, D2 recodes partial codes that were assigned by rule, D3 divides by the theoretical maximum distance instead of the most extreme pair. Teal is analysis: per-factor consistency, cluster validation, and a sensitivity matrix of ten conclusions under seven conditions. Purple is explanation: tracing factors to guidance, linking protocol-level data, and recommendations. Everything is in Python with pinned versions and tests.");
  }

  // ================= 8. ARCHITECTURE =================
  {
    const s = content("Methodology", "07  ·  METHODOLOGY  ·  SYSTEM ARCHITECTURE", "One reproducible pipeline, from raw files to every number");
    const colY = 1.65;
    const cols = [[M, 3.2, "INPUTS", COL.gold], [4.35, 4.65, "PIPELINE  ·  one entry point", COL.teal], [9.55, 3.18, "OUTPUTS", COL.peri]];
    cols.forEach(([x, w, h, c]) => t(s, h, { x, y: colY, w, h: 0.32, fontSize: 11, bold: true, color: c, charSpacing: 3 }));
    const inputs = [["LuDatabase", "Zenodo release", "12 files · MD5 checksums · read-only data/raw"], ["LuGitBranch", "State of Passkeys artifacts", "RUB-NDS commit 7850bc9 · Apache-2.0"], ["LuBookOpen", "Guidance corpus", "FIDO · Google · Microsoft · NIST · W3C"]];
    for (let i = 0; i < 3; i++) {
      const y = 2.1 + i * 1.5;
      card(s, M, y, 3.2, 1.32, COL.surface, "input");
      await iconCircle(s, inputs[i][0], M + 0.18, y + 0.18, 0.5, COL.raised, HEX.gold);
      t(s, inputs[i][1], { x: M + 0.8, y: y + 0.18, w: 2.3, h: 0.5, fontSize: 14, bold: true, valign: "middle" });
      t(s, inputs[i][2], { x: M + 0.18, y: y + 0.76, w: 2.9, h: 0.5, fontSize: 12, color: COL.muted });
    }
    const mods = [["Reproduction harness", "authors' scripts in their own pinned environment"], ["Factor variants V0 · V1 · V2", "frozen baseline with checksums"], ["Distance engine", "RMS / 2 and Gower"], ["Clustering & validation", "linkages, silhouette, bootstrap, permutation"], ["Consistency & source tracing", "agreement, entropy, factor-to-guidance map"], ["Linkage module", "experiments/new-datasets, kept separate"]];
    mods.forEach(([h, d], i) => {
      const y = 2.1 + i * 0.66;
      card(s, 4.35, y, 4.65, 0.56, i === 5 ? COL.raised : COL.surface, "module", { noShadow: true });
      t(s, [{ text: h + "   ", options: { bold: true, color: COL.cream } }, { text: d, options: { color: COL.muted } }], { x: 4.55, y, w: 4.35, h: 0.56, fontSize: 12.5, valign: "middle" });
    });
    await iconCircle(s, "LuShieldCheck", 4.35, 6.1, 0.48, COL.teal, HEX.ink, "test icon");
    t(s, "21 regression tests guard the baseline", { x: 4.95, y: 6.1, w: 4.0, h: 0.48, fontSize: 13, bold: true, color: COL.teal, valign: "middle" });
    const outs = [["LuChartBar", "Tables I–VII & figures"], ["LuFileText", "Audit logs: DECISIONS, DEVIATIONS, FINDINGS"], ["LuScanSearch", "Linkage report & site-level CSVs"], ["LuGraduationCap", "Final paper (8 pages)"]];
    for (let i = 0; i < 4; i++) {
      const y = 2.1 + i * 1.12;
      card(s, 9.55, y, 3.18, 0.98, COL.surface, "output");
      await iconCircle(s, outs[i][0], 9.7, y + 0.22, 0.54, COL.raised, HEX.peri);
      t(s, outs[i][1], { x: 10.37, y, w: 2.25, h: 0.98, fontSize: 13, bold: true, valign: "middle" });
    }
    arrow(s, 3.88, 3.95, 0.4, 0, HEX.dim);
    arrow(s, 9.07, 3.95, 0.4, 0, HEX.dim);
    s.addNotes("[~45 s] The implemented system has three layers. Inputs: the Zenodo release, checksum-verified and read-only; the State of Passkeys artifacts pinned to a commit; and the guidance documents. The pipeline has one entry point that regenerates every number: a harness for the authors' scripts in their own environment, frozen factor variants, a distance engine, clustering and validation, consistency and source tracing, and a separate linkage module so the new-dataset work could be dropped without touching the baseline. Twenty-one regression tests guard the baseline. Outputs are the tables, figures, audit logs and the paper.");
  }

  pres.addSection({ title: "Results" });
  {
    const s = content("Results", "08  ·  DATASET & EVALUATION METRICS", "What we analysed, and how we judged it");
    t(s, "DATASETS", { x: M, y: 1.6, w: 5.6, h: 0.3, fontSize: 11, bold: true, color: COL.gold, charSpacing: 3 });
    const ds = [["LuDatabase", "Ramat et al. release [2]", "111 sites × 28 factors, codes 0–3 (full / partial / non-match / N/A). 12 files on Zenodo, MD5-verified, CC BY 4.0."],
      ["LuGitBranch", "State of Passkeys [3, 4]", "WebAuthn options, login modes and 50 server-side checks per site. 108 of our 111 sites listed, 87 fully evaluated."],
      ["LuListChecks", "2FA Passkeys Directory", "Community directory with listing history: 51 of 111 sites matched, used as a coverage check."],
      ["LuBookOpen", "Guidance corpus [5–9]", "FIDO Passkey Central, Google, Microsoft, NIST SP 800-63B-4, W3C WebAuthn L3."]];
    for (let i = 0; i < 4; i++) {
      const y = 1.98 + i * 1.2;
      card(s, M, y, 5.6, 1.08, COL.surface, "dataset card");
      await iconCircle(s, ds[i][0], M + 0.18, y + 0.24, 0.6, COL.raised, HEX.gold);
      t(s, [{ text: ds[i][1], options: { bold: true, color: COL.cream, fontSize: 14.5, breakLine: true } }, { text: ds[i][2], options: { color: COL.muted, fontSize: 12 } }], { x: M + 0.95, y: y + 0.06, w: 4.5, h: 0.96, valign: "middle" });
    }
    t(s, "EVALUATION METRICS", { x: 6.55, y: 1.6, w: 6, h: 0.3, fontSize: 11, bold: true, color: COL.teal, charSpacing: 3 });
    const hdr = (x) => ({ text: x, options: { bold: true, color: HEX.ink, fill: { color: HEX.teal }, fontSize: 12 } });
    const rows = [[hdr("Metric"), hdr("What it tests"), hdr("Pass mark")],
      ["Silhouette width", "Are clusters separated?", "≥ 0.25"],
      ["Bootstrap Jaccard", "Does a cluster survive resampling?", "≥ 0.75"],
      ["Permutation p", "Better than column-shuffled data?", "< 0.05, Holm"],
      ["Adjusted Rand index", "Do two partitions agree?", "≥ 0.8"],
      ["Per-factor agreement", "Share of site pairs coded alike", "≤ 0.60 = high variation"],
      ["Cohen's κ", "Agreement with an independent coding", "0.41–0.60 moderate, > 0.80 strong"]];
    const body = rows.map((r, i) => i === 0 ? r : r.map((c, j) => ({ text: c, options: { color: j === 0 ? HEX.cream : HEX.muted, bold: j === 0, fill: { color: i % 2 ? HEX.surface : HEX.raised }, fontSize: 12 } })));
    s.addTable(body, { x: 6.55, y: 1.98, w: 6.18, colW: [1.85, 2.48, 1.85], rowH: 0.52, fontFace: "Calibri", border: { type: "solid", pt: 0.5, color: HEX.ink }, valign: "middle", margin: 0.06 });
    t(s, "Pass marks were fixed before running the analysis. Clusters must also have at least six sites.", { x: 6.55, y: 5.75, w: 6.18, h: 0.5, fontSize: 12, italic: true, color: COL.muted });
    s.addNotes("[~50 s] Our data. The main dataset is the authors' own release: 111 websites coded on 28 factors, which we verified by checksum and never edited. For the extension we used the State of Passkeys artifacts from USENIX Security 2026, where 87 of our sites were fully evaluated at the protocol level, and the 2FA passkeys directory as a coverage check. Every factor was traced against the FIDO, Google, Microsoft, NIST and W3C guidance. On the right are the metrics and the pass marks we fixed in advance: silhouette at least 0.25, bootstrap Jaccard at least 0.75, permutation p below 0.05 after Holm correction, ARI at least 0.8, and agreement at most 0.60 marks a high-variation factor.");
  }
  {
    const s = content("Results", "09  ·  COMPARISON WITH THE ORIGINAL STUDY", "Ramat et al. versus our analysis, claim by claim");
    const H = (x, c) => ({ text: x, options: { bold: true, color: HEX.ink, fill: { color: c }, fontSize: 13 } });
    const rows = [
      ["Reproducibility", "Data and scripts released", "Reproduces exactly (bit-identical distances); 4 reporting issues found"],
      ["Factors", "28, treated as independent", "27: F09 ≡ F10 merged, rule-derived partials recoded"],
      ["Clusters", "3 clusters: 89 / 20 / 2", "Not supported: silhouette 0.217 < 0.25; k = 2 only isolates 2 outliers"],
      ["Consistency score", "0.57 = “moderate consistency”", "Restates feature prevalence: 0.19% from a column-shuffled null"],
      ["Why sites differ", "Not analysed", "6 recurring reasons traced to the guidance sources"],
      ["Scope", "UX walkthrough only", "+ protocol data for 87 sites: 39 / 40 username-first sites reveal accounts"],
      ["Coding reliability", "No inter-rater statistic", "κ = 0.47–0.89 against an independent coding of 4 factors"],
      ["“Selective” mechanism", "Not explained", "13 / 13 request platform-only registration: necessary, not sufficient"],
    ];
    const body = [[H("Aspect", HEX.gold), H("Ramat et al. (SOUPS 2026)", HEX.muted), H("Our analysis", HEX.teal)]].concat(rows.map((r, i) => r.map((c, j) => ({ text: c, options: { color: j === 2 ? HEX.cream : (j === 0 ? HEX.cream : HEX.muted), bold: j === 0, fill: { color: i % 2 ? HEX.raised : HEX.surface }, fontSize: 13 } }))));
    s.addTable(body, { x: M, y: 1.6, w: CW, colW: [2.3, 3.4, 6.43], rowH: 0.54, fontFace: "Calibri", border: { type: "solid", pt: 0.5, color: HEX.ink }, valign: "middle", margin: 0.08 });
    t(s, "Details on the next slides. Reproduction, linkage self-checks and the project timeline are in the backup slides.", { x: M, y: 6.55, w: CW, h: 0.35, fontSize: 12, italic: true, color: COL.muted });
    s.addNotes("[~55 s] This table is the comparison with the existing approach, claim by claim. The original analysis reproduces exactly, so the data and code are sound. But the 28 factors are not independent, the three clusters fail validation, and the 0.57 consistency score mostly restates how common each feature is. The original study did not ask why sites differ; we trace six reasons. And by adding protocol data we find differences a UX walkthrough cannot see, get an independent check of the coding, and confirm the mechanism behind the Selective cluster. The next slides show the evidence for each.");
  }
  // ================= 10. R2 REDUNDANT FACTORS =================
  {
    const s = content("Results", "10  ·  RESULT 1  ·  REDUNDANT FACTORS", "Two factor pairs count the same setting twice");
    figCard(s, "fig-000.png", 1.55, 1.6, 10.23, 2160 / 683, "Cross-tabulations: F09 and F10 identical; F20 and F21 partial codes follow F10 and F09 non-match");
    const cs = [["D1 · MERGE", COL.gold, "F09 HSK-Setup and F10 Cross-Device-Setup are identical on 111 of 111 sites: one WebAuthn setting counted twice."],
      ["D2 · RECODE", COL.gold, "F20 / F21 “partial” is assigned by rule when setup fails (32 of 35 cells), so it repeats F09 / F10."],
      ["EFFECT", COL.coral, "Clusters 89 / 20 / 2 become 105 / 4 / 2. The paper's middle “Selective” cluster dissolves."]];
    const cw3 = (CW - 0.6) / 3;
    cs.forEach(([h, c, d], i) => {
      const x = M + i * (cw3 + 0.3);
      card(s, x, 5.1, cw3, 1.65, COL.surface, "callout");
      t(s, h, { x: x + 0.25, y: 5.22, w: cw3 - 0.5, h: 0.32, fontSize: 12, bold: true, color: c, charSpacing: 2 });
      t(s, d, { x: x + 0.25, y: 5.56, w: cw3 - 0.5, h: 1.1, fontSize: 14, color: COL.cream });
    });
    s.addNotes("[~55 s] RQ1: does the original analysis hold up? These are cross-tabulations of the original codes. Panel a: security-key setup and cross-device setup are identical on all 111 sites. That is one WebAuthn choice, restricting registration to platform authenticators, counted twice. Panels b and c: the partial codes on the two usage factors appear exactly when setup fails, because the coding rule says so. So four columns largely encode one decision. Removing that duplication, the paper's middle cluster of 20 sites dissolves into 105, 4 and 2.");
  }

  // ================= 11. R3 NO CLUSTERS =================
  {
    const s = content("Results", "11  ·  RESULT 2  ·  CLUSTER VALIDATION", "No real clusters beyond two outlier sites");
    figCard(s, "silk_b.png", M, 1.65, 6.3, 909 / 544, "Silhouette versus k for the baseline, against a permutation null band");
    t(s, "Silhouette by number of clusters k (baseline V1). Dotted line: 0.25 threshold for real structure. Band: 500-permutation null.", { x: M, y: 5.95, w: 6.3, h: 0.6, fontSize: 11, color: COL.muted });
    const rows = [["0.217", "silhouette at k = 3, below the 0.25 bar for real structure"], ["k = 2", "best split (0.316) only isolates two outliers, LGTM and Tailscale"], ["0.069", "agreement (ARI) between average and complete linkage at k = 3"], ["0 / 92", "permutation p-values survive Holm correction"], ["0.19%", "gap between the mean distance and a column-shuffled null: it restates prevalence"]];
    rows.forEach(([n, l], i) => {
      const y = 1.65 + i * 1.0;
      card(s, 7.25, y, 5.48, 0.85, COL.surface, "stat row", { noShadow: true });
      t(s, n, { x: 7.45, y, w: 1.55, h: 0.85, fontFace: HEAD, fontSize: 24, bold: true, color: i === 3 ? COL.coral : COL.gold, valign: "middle" });
      t(s, l, { x: 9.05, y, w: 3.55, h: 0.85, fontSize: 13.5, color: COL.cream, valign: "middle" });
    });
    s.addNotes("[~55 s] Next we validated the clusters properly, which the original paper did not. The silhouette at three clusters is 0.217, below the usual 0.25 threshold. It peaks at k equals 2, but that split only separates two outlier sites. Average and complete linkage barely agree. Against criteria we fixed in advance, no cluster solution among the remaining 109 sites is robust, and none of 92 permutation tests survives Holm correction. Finally, the mean distance is within 0.19 percent of what you get by shuffling each column, so it summarizes how common each feature is, not how sites resemble each other.");
  }

  // ================= 12. R4 WHERE & WHY =================
  {
    const s = content("Results", "12  ·  RESULT 3  ·  WHERE AND WHY SITES DIFFER", "Sites split where the guidance is weak");
    figCard(s, "fig-001.png", M, 1.6, 5.35, 1431 / 1362, "Per-factor agreement in the baseline by journey stage", 0.1);
    t(s, [{ text: "11 of 27 factors", options: { bold: true, color: COL.gold } }, { text: " split sites roughly in half (agreement 0.45–0.59). Every widely implemented factor stays at 0.82 or above: core features converge.", options: { color: COL.cream } }], { x: 6.3, y: 1.6, w: 6.43, h: 0.9, fontSize: 15 });
    const rs = [["LuCircleSlash", "No guidance", "F13, F26, F16 have no FIDO pattern; re-authentication is left to each site"],
      ["LuLayers", "Optional or staged", "F06, F22: start in settings, add sign-up and apps later"],
      ["LuSplit", "Conflicting", "F02 priority vs parity; F04 link vs inline; F27 on-screen vs email"],
      ["LuWrench", "Engineering cost", "F18 autofill needs server work; F22 needs asset links and an app release"],
      ["LuBuilding2", "Site policy & sector", "F06 sign-up: identity providers 83% vs finance 7% (Holm p = 0.040)"],
      ["LuHistory", "Dated guidance", "F03 rests on 2022 security-key patterns written before passkeys"]];
    for (let i = 0; i < 6; i++) {
      const y = 2.6 + i * 0.7;
      await iconCircle(s, rs[i][0], 6.3, y + 0.05, 0.5, COL.raised, HEX.gold);
      t(s, [{ text: rs[i][1], options: { bold: true, color: COL.cream, breakLine: true } }, { text: rs[i][2], options: { color: COL.muted, fontSize: 12.5 } }], { x: 6.95, y, w: 5.78, h: 0.66, fontSize: 14, valign: "middle" });
    }
    s.addNotes("[~60 s] RQ2 and RQ3. Instead of one distance number we measured agreement factor by factor. Core features like the delete option or fallback login are near-universal. But 11 of 27 factors split sites roughly in half, things like education, autofill, mobile app support and re-authentication. Tracing each to its source, six reasons recur: no guidance at all, guidance that is optional or staged, guidance that conflicts between FIDO and Google, real engineering cost, site policy by sector, and dated security-key guidance from 2022. Only the sector difference survives correction, so these are likely reasons, not proven causes.");
  }

  // ================= 13. LOGIN MODE =================
  {
    const s = content("Results", "13  ·  RESULT 4  ·  PROTOCOL LINKAGE (87 SITES)", "Username-first passkey login reveals which accounts exist");
    card(s, M, 1.65, 6.6, 4.65, COL.surface, "chart card");
    s.addChart(pres.charts.BAR, [
      { name: "Reveals whether account exists", labels: ["Username-first (40)", "Usernameless (40)", "2nd factor only (7)"], values: [39, 0, 0] },
      { name: "Does not", labels: ["Username-first (40)", "Usernameless (40)", "2nd factor only (7)"], values: [1, 40, 7] },
    ], Object.assign({ x: M + 0.15, y: 1.75, w: 6.3, h: 4.45, barDir: "col", barGrouping: "stacked", chartColors: [HEX.coral, HEX.teal], showValue: true, dataLabelPosition: "ctr", dataLabelColor: HEX.ink, dataLabelFormatCode: "0;;;", showLegend: true, legendPos: "b", valGridLine: { color: HEX.raised, size: 0.5 }, catGridLine: { style: "none" }, valAxisMaxVal: 40, valAxisMajorUnit: 10, showTitle: true, title: "Linked sites by passkey login mode", titleColor: HEX.cream, titleFontSize: 14, titleFontFace: "+mn-lt", barGapWidthPct: 60 }, chartText));
    t(s, "Data: Jannett et al. [3], 87 sites linked to ours. The evidence is the mechanism plus the 39 / 0 split, not a statistical test.", { x: M, y: 6.38, w: 6.6, h: 0.45, fontSize: 11, color: COL.muted });
    t(s, "39 / 40", { x: 7.6, y: 1.6, w: 5.1, h: 0.85, fontFace: HEAD, fontSize: 50, bold: true, color: COL.coral });
    t(s, "username-first sites reveal whether an account exists", { x: 7.6, y: 2.45, w: 5.1, h: 0.4, fontSize: 15, color: COL.cream });
    t(s, "0 / 47", { x: 7.6, y: 2.95, w: 5.1, h: 0.85, fontFace: HEAD, fontSize: 50, bold: true, color: COL.teal });
    t(s, "of all other linked sites do", { x: 7.6, y: 3.8, w: 5.1, h: 0.4, fontSize: 15, color: COL.cream });
    card(s, 7.6, 4.4, 5.13, 1.15, COL.raised, "privacy card", { noShadow: true });
    t(s, [{ text: "11 sites", options: { bold: true, color: COL.coral } }, { text: " hide accounts at password login but reveal them at passkey login: adding passkeys weakened privacy.", options: { color: COL.cream } }], { x: 7.8, y: 4.45, w: 4.8, h: 1.05, fontSize: 14, valign: "middle" });
    t(s, [{ text: "Mechanism: ", options: { bold: true, color: COL.gold } }, { text: "for an unknown username the site answers differently, e.g. an empty allowCredentials list, and an attacker can observe that. No existing factor captures it.", options: { color: COL.muted } }], { x: 7.6, y: 5.7, w: 5.13, h: 1.1, fontSize: 13.5 });
    s.addNotes("[~55 s] Now the new part of the final paper. The 28 factors only describe what a user sees. Jannett et al. measured what each site sends at the protocol level, and 87 of our sites are in their data. The strongest finding: sites split evenly between username-first and usernameless passkey login. Of the 40 username-first sites, 39 reveal whether an account exists; none of the other 47 do. It is mechanical: an unknown username gets a different response. On 11 sites the password login hides this but the passkey login leaks it. We deliberately report counts and do not name the sites.");
  }

  // ================= 14. UV + SERVER =================
  {
    const s = content("Results", "14  ·  RESULT 5  ·  PROTOCOL LINKAGE", "User verification and server checks vary too");
    t(s, "User verification is set inconsistently", { x: M, y: 1.6, w: 5.9, h: 0.4, fontSize: 17, bold: true });
    s.addChart(pres.charts.BAR, [
      { name: "Required", labels: ["Login", "Registration"], values: [41, 45] },
      { name: "Preferred", labels: ["Login", "Registration"], values: [29, 31] },
      { name: "Discouraged", labels: ["Login", "Registration"], values: [5, 3] },
      { name: "Not set", labels: ["Login", "Registration"], values: [10, 8] },
    ], Object.assign({ x: M, y: 2.0, w: 5.9, h: 2.2, barDir: "bar", barGrouping: "stacked", chartColors: [HEX.gold, HEX.peri, HEX.coral, HEX.dim], showValue: true, dataLabelPosition: "ctr", dataLabelColor: HEX.ink, showLegend: true, legendPos: "b", valGridLine: { style: "none" }, catGridLine: { style: "none" }, valAxisHidden: true, barGapWidthPct: 45 }, chartText));
    const uv = [["18", "sites ask for different levels at registration and at login"], ["35 / 67", "passwordless sites do not require UV at login, so a passkey is one possession factor"], ["6 / 34", "tested sites that require UV still accept responses without it"]];
    uv.forEach(([n, l], i) => {
      const y = 4.35 + i * 0.8;
      t(s, n, { x: M, y, w: 1.45, h: 0.7, fontFace: HEAD, fontSize: 22, bold: true, color: COL.gold, valign: "middle" });
      t(s, l, { x: M + 1.5, y, w: 4.4, h: 0.7, fontSize: 13.5, color: COL.cream, valign: "middle" });
    });
    card(s, 6.85, 1.6, 5.88, 5.2, COL.surface, "server card");
    t(s, "Server-side checks have gaps", { x: 7.1, y: 1.75, w: 5.4, h: 0.4, fontSize: 17, bold: true });
    t(s, "Jannett et al.'s result [3], shown for our 64 tested sites, not our own finding", { x: 7.1, y: 2.12, w: 5.4, h: 0.32, fontSize: 12, italic: true, color: COL.muted });
    const gl = ["User-presence flag off", "Reused / foreign challenge", "Wrong clientData.type", "Credential ID overwrite", "Wrong origin", "Wrong RP ID hash", "Bad signature"];
    s.addChart(pres.charts.BAR, [{ name: "Sites accepting it", labels: gl.slice().reverse(), values: [18, 15, 7, 7, 5, 4, 2].reverse() }],
      Object.assign({ x: 7.0, y: 2.45, w: 5.6, h: 3.2, barDir: "bar", chartColors: [HEX.coral], showValue: true, dataLabelPosition: "outEnd", dataLabelColor: HEX.cream, showLegend: false, valGridLine: { style: "none" }, catGridLine: { style: "none" }, valAxisHidden: true, valAxisMaxVal: 21, barGapWidthPct: 35 }, chartText));
    t(s, [{ text: "36 of 64", options: { fontFace: HEAD, fontSize: 24, bold: true, color: COL.coral } }, { text: "   accept at least one response they should reject; gaps do not depend on cluster (p = 0.13)", options: { fontSize: 13, color: COL.cream } }], { x: 7.1, y: 5.75, w: 5.45, h: 0.95, valign: "middle" });
    s.addNotes("[~55 s] Two more protocol-level differences. User verification, meaning whether a PIN or biometric is required: 45 sites require it at registration, 31 prefer it, the rest discourage or omit it, and 18 sites use different levels at registration and login. 35 of 67 passwordless sites don't require it at login. On the right, and this is Jannett et al.'s security result that we only re-sliced for our sites: 36 of 64 tested sites accept at least one manipulated response, most often with the user-presence flag off or a reused challenge. We include it because a UX walkthrough cannot see this kind of difference.");
  }

  pres.addSection({ title: "Conclusion" });
  // ================= 17. CONCLUSIONS & FUTURE WORK =================
  {
    const s = content("Conclusion", "15  ·  CONCLUSION & FUTURE DIRECTIONS", "Make the guidance testable, and audit beyond the interface");
    const f = [["Reproduces exactly.", "The data and code are sound as released."], ["Two central quantities don't hold.", "Clusters rest on one duplicated setting; the distance summary restates prevalence."], ["Sites differ where guidance is weak.", "Missing, optional, dated or conflicting sources explain the split factors."], ["Some differences are invisible to UX audits.", "Account-revealing login only shows up at the protocol level."]];
    f.forEach(([h, d], i) => {
      const y = 1.65 + i * 1.28;
      numCircle(s, String(i + 1), M, y + 0.05, 0.55, COL.gold, COL.ink, 15);
      t(s, [{ text: h, options: { bold: true, fontFace: HEAD, fontSize: 18, color: COL.cream, breakLine: true } }, { text: d, options: { fontSize: 14, color: COL.muted } }], { x: M + 0.8, y, w: 5.75, h: 1.15 });
    });
    card(s, 7.45, 1.65, 5.28, 5.1, COL.surface, "future card");
    t(s, "WHAT SHOULD CHANGE", { x: 7.7, y: 1.82, w: 4.8, h: 0.3, fontSize: 11, bold: true, color: COL.gold, charSpacing: 3 });
    const rc = [["FIDO", COL.gold, "Testable MUST / SHOULD criteria; passkey-era security-key guidance"], ["Sites", COL.teal, "Don't reveal accounts; consistent, server-checked user verification"], ["Audits", COL.peri, "Code each behaviour on its own; pair UX coding with protocol checks"]];
    rc.forEach(([h, c, d], i) => {
      const y = 2.22 + i * 0.68;
      pill(s, h, 7.7, y + 0.13, 0.95, c, COL.ink, 11);
      t(s, d, { x: 8.8, y, w: 3.8, h: 0.6, fontSize: 13, color: COL.cream, valign: "middle" });
    });
    t(s, "FUTURE DIRECTIONS", { x: 7.7, y: 4.4, w: 4.8, h: 0.3, fontSize: 11, bold: true, color: COL.teal, charSpacing: 3 });
    const fw = [["LuUsers", "Developer survey to confirm the reasons"], ["LuMonitor", "Re-code across browsers, with inter-rater statistics"], ["LuChartBar", "Population-scale check with the FidentiKit census"], ["LuHistory", "Track sites over time against versioned guidance"]];
    for (let i = 0; i < 4; i++) {
      const y = 4.75 + i * 0.5;
      await iconCircle(s, fw[i][0], 7.7, y + 0.04, 0.4, COL.raised, HEX.teal);
      t(s, fw[i][1], { x: 8.25, y, w: 4.35, h: 0.48, fontSize: 13, color: COL.cream, valign: "middle" });
    }
    s.addNotes("[~45 s] To conclude. The original analysis reproduces exactly. But its clusters depend on one duplicated setting and fail validation, and its distance summary restates prevalence. Sites differ where the guidance is missing, optional, dated or conflicting, so making FIDO's guidance testable is the most direct fix. And some of the most consequential differences are invisible to a UX walkthrough. Limitations: we used only released data, one browser snapshot, and the reasons are inferences. What should change: FIDO should make its patterns testable and update the security-key guidance, sites should stop revealing accounts and check user verification on the server, and audits should pair interface coding with protocol checks. Future directions: a developer survey, multi-browser coding, population-scale validation, and tracking sites over time.");
  }

  pres.addSection({ title: "References" });
  // ================= 18. REFERENCES =================
  {
    const s = content("References", "16  ·  REFERENCES", "References and resources");
    const refs = [
      "[1] B. Ramat, D. Kartchner, M. Clark, K. Seamons. Passkeys in the wild: A systematic study of FIDO2 user experience consistency across websites. SOUPS 2026.",
      "[2] Ramat et al. Passkeys in the wild: Data and analysis scripts. Zenodo, doi:10.5281/zenodo.20709272 (CC BY 4.0).",
      "[3] L. Jannett, A. Mayer, M. Westers, V. Mladenov, C. Mainka, J. Schwenk. The state of passkeys. USENIX Security 2026.",
      "[4] RUB-NDS. State of Passkeys artifacts, GitHub, commit 7850bc9 (Apache-2.0).",
      "[5] FIDO Alliance. Design guidelines, Passkey Central.",
      "[6] Google. Passkeys user interface design; Communicating passkeys.",
      "[7] Microsoft. Design guidelines for passkeys.",
      "[8] NIST SP 800-63B-4. Authentication and authenticator management, 2025.",
      "[9] W3C. Web Authentication Level 3.",
      "[10] web.dev. Sign in with a passkey through form autofill.",
      "[11] Chrome for Developers. WebAuthn Signal API, 2024.",
      "[12] P. J. Rousseeuw. Silhouettes. J. Comput. Appl. Math. 20, 1987.",
      "[13] C. Hennig. Cluster-wise assessment of cluster stability. CSDA 52, 2007.",
      "[14] L. Hubert, P. Arabie. Comparing partitions. J. Classification 2, 1985.",
      "[15] S. Holm. A simple sequentially rejective multiple test procedure. Scand. J. Stat. 6, 1979.",
      "[16] J. C. Gower. A general coefficient of similarity. Biometrics 27, 1971.",
      "[17] L. Kaufman, P. J. Rousseeuw. Finding Groups in Data. Wiley, 1990.",
    ];
    const half = 9;
    [refs.slice(0, half), refs.slice(half)].forEach((col, ci) => {
      t(s, col.map((r, i) => ({ text: r, options: { breakLine: i < col.length - 1 } })), { x: M + ci * 4.5, y: 1.6, w: 4.3, h: 4.75, fontSize: 12, color: COL.cream, paraSpaceAfter: 6 });
    });
    t(s, "Tools: Python 3 · pandas · NumPy · SciPy · scikit-learn · statsmodels · matplotlib · openpyxl · tldextract · pytest · Git", { x: M, y: 6.35, w: 8.7, h: 0.4, fontSize: 11, color: COL.muted });
    card(s, 9.75, 1.6, 2.98, 5.15, COL.surface, "thanks card");
    s.addImage({ path: path.join(WORK, "dots.png"), x: 9.95, y: 1.85, w: 2.58, h: 2.58 * 864 / 3552, altText: "Dot matrix motif", objectName: "dot art small" });
    t(s, "Thank you", { x: 9.95, y: 2.75, w: 2.58, h: 0.8, fontFace: HEAD, fontSize: 32, bold: true, color: COL.gold });
    t(s, "Questions?", { x: 9.95, y: 3.5, w: 2.58, h: 0.5, fontFace: HEAD, fontSize: 22, italic: true });
    t(s, [{ text: "Dev Singh Shekhawat", options: { breakLine: true } }, { text: "Neeraj Yadav", options: { breakLine: true } }, { text: "Arnav Goel", options: { breakLine: true } }, { text: "Dept. of CSE, Shiv Nadar University", options: { color: COL.muted, fontSize: 11 } }], { x: 9.95, y: 4.4, w: 2.6, h: 1.6, fontSize: 13, color: COL.cream, paraSpaceAfter: 3 });
    s.addNotes("[~15 s] These are our references: the original paper and its data, the State of Passkeys paper and artifacts, the FIDO, Google, Microsoft, NIST and W3C guidance, and the statistics papers behind our validation. Thank you, we're happy to take questions. Likely questions: why not visit the sites ourselves (we deliberately used only released data); is the enumeration result statistical (no, it rests on the mechanism); and did we use AI tools (answer per the university policy).");
  }

  pres.addSection({ title: "Backup" });
  // ================= 16. CONTRIBUTIONS & RECOMMENDATIONS =================
  {
    const s = content("Backup", "BACKUP  ·  CONTRIBUTIONS & RECOMMENDATIONS", "What we contribute, and what should change");
    t(s, "What we contributed", { x: M, y: 1.6, w: 4.6, h: 0.4, fontSize: 17, bold: true });
    const cons = ["Exact reproduction, with every discrepancy between paper, scripts and data documented", "A minimal-deviation baseline: 27 factors, validated, 7 sensitivity analyses", "Per-factor consistency and a source trace of all 28 factors", "A linkage to protocol data that finds variation the factors miss"];
    for (let i = 0; i < 4; i++) {
      const y = 2.2 + i * 1.1;
      await iconCircle(s, "LuCheck", M, y + 0.05, 0.45, COL.teal, HEX.ink, "check");
      t(s, cons[i], { x: M + 0.65, y, w: 3.95, h: 1.0, fontSize: 14, color: COL.cream });
    }
    const recs = [["8 for the FIDO guidelines", COL.gold, "Testable MUST/SHOULD criteria · passkey-era security-key guidance · an account-security-events pattern · a specified passkey card · Signal API instead of manual cleanup · resolve conflicts with Google and Microsoft · implementation checklists · named rollout levels", 1.7],
      ["3 for sites, at protocol level", COL.teal, "Don't reveal accounts (usernameless login, identical responses) · consistent user verification, checked on the server · a conformance-tested WebAuthn library with negative tests", 1.5],
      ["For factor-based audits", COL.peri, "Code each behaviour on its own · document a source for every factor · split deletion notices and record session age · report re-authentication as one policy · add login mode and UV, paired with protocol checks", 1.7]];
    let y = 1.6;
    recs.forEach(([h, c, d, hh]) => {
      card(s, 5.6, y, 7.13, hh, COL.surface, "rec card");
      t(s, h, { x: 5.85, y: y + 0.15, w: 6.6, h: 0.35, fontSize: 15, bold: true, color: c });
      t(s, d, { x: 5.85, y: y + 0.52, w: 6.65, h: hh - 0.6, fontSize: 14, color: COL.cream });
      y += hh + 0.18;
    });
    s.addNotes("[~50 s] Our contributions: an exact reproduction with every discrepancy documented, a corrected and validated baseline, a factor-by-factor consistency analysis traced to the guidance, and the protocol-level linkage. The recommendations follow from the reasons. For FIDO, chief among them: make patterns testable with MUST and SHOULD criteria, update the 2022 security-key guidance, and add a pattern for account security events. For sites: don't reveal accounts, apply user verification consistently, and use a tested server library. For researchers: code each behaviour independently and pair interface coding with protocol checks.");
  }

  // ================= 9. R1 REPRODUCTION =================
  {
    const s = content("Backup", "BACKUP  ·  REPRODUCTION DETAIL", "The original analysis reproduces exactly");
    const st = [["Bit-identical", "independent distance matrix vs the authors'"], ["89 / 20 / 2", "same three clusters, same members"], ["28 / 28", "overall implementation rates match"], ["0.57 · 0.56 · 0.55", "mean · median · mode recovered"]];
    const tw = (CW - 0.9) / 4;
    for (let i = 0; i < 4; i++) {
      const x = M + i * (tw + 0.3);
      card(s, x, 1.7, tw, 1.95, COL.surface, "stat tile");
      await iconCircle(s, "LuCheck", x + 0.22, 1.88, 0.45, COL.teal, HEX.ink, "check");
      t(s, st[i][0], { x: x + 0.22, y: 2.42, w: tw - 0.44, h: 0.6, fontFace: HEAD, fontSize: i === 3 ? 22 : 26, bold: true, color: COL.cream, valign: "middle" });
      t(s, st[i][1], { x: x + 0.22, y: 3.05, w: tw - 0.44, h: 0.5, fontSize: 13, color: COL.muted });
    }
    t(s, "…and four reporting issues the reproduction exposed", { x: M, y: 3.95, w: CW, h: 0.4, fontSize: 18, bold: true });
    const iss = [["Ceiling rounding", "12 of 84 Table 3 cells print one point high (44/89 = 49.4% shown as 50%)."], ["Undefined shown as 0%", "6 all-not-applicable cells; the Experimental average of 34 is 43.2 over defined factors."], ["Fragile mode", "0.55 is the most frequent exact distance; rounding to two decimals gives 0.51."], ["One-pair scale", "The 0–1 range is set by a single pair of sites (raw RMS 1.806 becomes 1)."]];
    for (let i = 0; i < 4; i++) {
      const x = M + i * (tw + 0.3);
      card(s, x, 4.5, tw, 2.0, COL.surface, "issue card");
      await iconCircle(s, "LuTriangleAlert", x + 0.22, 4.68, 0.45, COL.raised, HEX.coral, "alert");
      t(s, iss[i][0], { x: x + 0.8, y: 4.68, w: tw - 0.95, h: 0.45, fontSize: 15, bold: true, valign: "middle" });
      t(s, iss[i][1], { x: x + 0.22, y: 5.28, w: tw - 0.44, h: 1.35, fontSize: 14, color: COL.muted });
    }
    s.addNotes("[backup] RQ1, reproduction detail. The reproduction is exact. Our independent distance matrix is bit-identical to theirs, the 89, 20, 2 clusters come back with the same members, and all 28 implementation rates and the summary statistics match. With one two-line stub for an unused import, their scripts regenerate their workbooks byte for byte. We also found four reporting issues: a ceiling function that rounds 12 cells up, undefined cells printed as zero, a mode that depends on how you round, and a 0 to 1 scale anchored to a single extreme pair of sites.");
  }

  // ================= 15. WHAT LINKAGE ADDS =================
  {
    const s = content("Backup", "BACKUP  ·  LINKAGE SELF-CHECKS", "The linkage tests our mechanism and our coding");
    t(s, "Platform-only registration: necessary, not sufficient", { x: M, y: 1.6, w: 5.9, h: 0.4, fontSize: 17, bold: true });
    const gx = M + 2.0, gy = 2.55, cwid = 1.9, ch = 1.15;
    t(s, "Coded as blocking roaming (Selective)", { x: gx, y: 2.05, w: cwid, h: 0.48, fontSize: 11.5, color: COL.muted, align: "center", valign: "bottom" });
    t(s, "Coded as allowing (Standard)", { x: gx + cwid + 0.1, y: 2.05, w: cwid, h: 0.48, fontSize: 11.5, color: COL.muted, align: "center", valign: "bottom" });
    t(s, [{ text: "Sends ", options: {} }, { text: "platform", options: { fontFace: MONO, color: COL.gold } }], { x: M, y: gy, w: 1.9, h: ch, fontSize: 13, color: COL.cream, valign: "middle" });
    t(s, "Does not", { x: M, y: gy + ch + 0.1, w: 1.9, h: ch, fontSize: 13, color: COL.cream, valign: "middle" });
    const cells = [[13, COL.gold, COL.ink], [12, COL.peri, COL.ink], [0, COL.raised, COL.muted], [62, COL.surface, COL.cream]];
    cells.forEach(([v, f, tc], i) => {
      const x = gx + (i % 2) * (cwid + 0.1), y = gy + Math.floor(i / 2) * (ch + 0.1);
      card(s, x, y, cwid, ch, f, "cell", { noShadow: true });
      t(s, String(v), { x, y, w: cwid, h: ch, fontFace: HEAD, fontSize: 36, bold: true, color: tc, align: "center", valign: "middle" });
    });
    t(s, "All 13 linked Selective sites request authenticatorAttachment: platform, but so do 12 sites coded as allowing roaming keys (Fisher p = 5 × 10⁻⁹).", { x: M, y: 5.1, w: 5.9, h: 0.75, fontSize: 13, color: COL.muted });
    t(s, "Independent second coding of four factors", { x: 6.85, y: 1.6, w: 5.88, h: 0.4, fontSize: 17, bold: true });
    s.addChart(pres.charts.BAR, [{ name: "Cohen's kappa", labels: ["F13 Setup-Authentication", "F09 HSK-Setup", "F12 Multicreation", "F18 Autofill-Feature"], values: [0.47, 0.61, 0.66, 0.89] }],
      Object.assign({ x: 6.75, y: 2.05, w: 6.0, h: 2.85, barDir: "bar", chartColors: [HEX.teal], showValue: true, dataLabelPosition: "outEnd", dataLabelColor: HEX.cream, dataLabelFormatCode: "0.00", showLegend: false, valGridLine: { style: "none" }, catGridLine: { style: "none" }, valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 1, barGapWidthPct: 40 }, chartText));
    t(s, "Cohen's κ against Jannett et al.'s coding (different team, time and client). F13's moderate κ fits its dependence on session age.", { x: 6.85, y: 5.0, w: 5.88, h: 0.75, fontSize: 13, color: COL.muted });
    card(s, M, 5.95, CW, 0.85, COL.raised, "honesty banner", { noShadow: true });
    await iconCircle(s, "LuScale", M + 0.2, 6.1, 0.55, COL.gold, HEX.ink, "scale icon");
    t(s, [{ text: "Honest statistics: ", options: { bold: true, color: COL.gold } }, { text: "of 65 association tests in the linkage, only 1 survives Holm correction. We treat the associations as descriptive; the enumeration result rests on its mechanism.", options: { color: COL.cream } }], { x: M + 0.95, y: 5.95, w: CW - 1.15, h: 0.85, fontSize: 14, valign: "middle" });
    s.addNotes("[backup] The linkage also lets us check our own claims. Left: every linked Selective site does restrict registration to platform authenticators, which supports our explanation of the duplicated factors. But 12 sites we coded as allowing security keys send the same setting, so it is necessary, not sufficient, perhaps because of a separate security-key path or configuration changes over time. Right: a second team's coding agrees strongly on autofill and moderately on re-authentication, which addresses the missing inter-rater statistics. And to be transparent, only one of 65 association tests survives correction.");
  }

  // ================= 6. TIMELINE =================
  {
    const s = content("Backup", "BACKUP  ·  PROJECT TIMELINE", "From one paper to our final paper in seven phases");
    const ph = [["Literature & hypotheses", "Studied Ramat et al.; framed six audit hypotheses (H1–H6)"],
      ["Data acquisition", "12 Zenodo files, MD5-verified, kept read-only"],
      ["Reproduction", "Ran the authors' scripts; re-implemented the pipeline"],
      ["Corrected baseline", "Merged and recoded factors; froze V1 with 21 tests"],
      ["Validation", "Silhouette, bootstrap, permutation, 7 sensitivity runs"],
      ["Explanation", "Traced factors to guidance; recommendations; paper"],
      ["Dataset linkage", "Joined State of Passkeys (87 sites); final paper"],
      ["3 Dec", "Endsem presentation"]];
    const x0 = 1.15, x1 = 12.2, step = (x1 - x0) / 7, ly = 4.2;
    s.addShape(pres.shapes.LINE, { x: x0, y: ly, w: x1 - x0, h: 0, line: { color: HEX.raised, width: 3 }, objectName: "timeline axis" });
    ph.forEach(([h, d], i) => {
      const cx = x0 + i * step, last = i === 7, up = i % 2 === 0;
      const lw = 2.7, lx = Math.min(Math.max(cx - lw / 2, M), W - M - lw);
      s.addShape(pres.shapes.LINE, { x: cx, y: up ? 3.7 : ly + 0.3, w: 0, h: up ? 0.25 : 0.15, line: { color: HEX.dim, width: 1 }, objectName: "tick" });
      if (last) await0();
      numCircle(s, last ? "★" : String(i + 1), cx - 0.27, ly - 0.27, 0.54, last ? COL.teal : COL.gold, COL.ink, last ? 16 : 14);
      const ty = up ? 2.4 : 4.72;
      t(s, [{ text: (last ? "" : "PHASE " + (i + 1) + "  ") , options: { fontSize: 10, color: COL.muted, bold: true, charSpacing: 2, breakLine: true } },
        { text: h, options: { fontSize: 15, bold: true, color: last ? COL.teal : COL.cream, breakLine: true } },
        { text: d, options: { fontSize: 12.5, color: COL.muted } }],
        { x: lx, y: ty, w: lw, h: 1.3, align: lx === cx - lw / 2 ? "center" : (lx === M ? "left" : "right"), valign: up ? "bottom" : "top" });
    });
    t(s, "Each phase leaves an audit trail: DECISIONS, DEVIATIONS and FINDINGS logs, a frozen baseline with checksums, and regression tests.", { x: M, y: 6.3, w: CW, h: 0.4, fontSize: 13, italic: true, color: COL.muted, align: "center" });
    s.addNotes("[backup] Our work ran in seven phases. We started from the paper and six audit hypotheses, for example that two factors were duplicates. We downloaded and verified the data, reproduced the analysis two ways, built a corrected baseline protected by 21 regression tests, validated the clusters, explained the variation by tracing every factor to its guidance, and finally linked an independent protocol-level dataset, which produced this final paper. [Presenter: add your semester dates to each phase if the panel expects them.]");
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
function await0() {}

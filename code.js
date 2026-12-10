"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));

  // src/copy.ts
  var COLLECTION = "Product Collection";
  function collectionKey(handle) {
    return `${COLLECTION} \xB7 ${handle.trim().toLowerCase()}`;
  }
  var SECTIONS = [
    "Ticker",
    "Main HP Banner",
    "Popular Purchases",
    "3 Up Cards",
    "Product Spotlight",
    "Midpage Banner",
    "Bottom Banner"
  ];
  var OLD_SECTIONS = {
    Announcement: "Ticker",
    Hero: "Main HP Banner",
    "Image & Text": "3 Up Cards",
    "Featured Collection": "Midpage Banner",
    "Image Overlay": "Bottom Banner"
  };
  var POSITIONS = {
    "3 Up Cards": ["left", "center", "right"],
    "Bottom Banner": ["left", "right"]
  };
  function positionField(section, field) {
    const order = POSITIONS[section];
    const m = field.match(/^card (\d+)\.(.+)$/);
    if (!order || !m) return field;
    const pos = order[Number(m[1]) - 1];
    return pos ? `${pos}.${m[2]}` : field;
  }
  var FIELD_ALIASES = {
    heading: "headline",
    title: "headline",
    subheadline: "subheading",
    subtitle: "subheading",
    subline: "subheading",
    "ticker message": "body",
    "body text": "body",
    copy: "body",
    "call to action": "cta",
    button: "cta",
    "cta 1": "cta",
    "section heading": "headline",
    "second cta": "cta 2",
    "second call to action": "cta 2",
    "cta 2 text": "cta 2"
  };
  function normalizeField(label) {
    var _a;
    let s = label.toLowerCase().replace(/[.:\-–]+/g, " ").replace(/\s+/g, " ").trim();
    let prefix = "";
    const bare = s.match(/^(card|tile|tab|slide|banner) (\d+)$/);
    if (bare) return `${bare[1]} ${bare[2]}.${bare[1] === "tile" ? "label" : "headline"}`;
    const m = s.match(/^(card|tile|tab|slide|banner) (\d+) (.+)$/);
    const pos = s.match(/^(left|center|centre|right) (.+)$/);
    if (m) {
      prefix = `${m[1]} ${m[2]}.`;
      s = m[3];
    } else if (pos) {
      prefix = `${pos[1] === "centre" ? "center" : pos[1]}.`;
      s = pos[2];
    }
    s = s.replace(/^(card|banner) (?=\S)/, "");
    return prefix + ((_a = FIELD_ALIASES[s]) != null ? _a : s);
  }
  function parseLayerName(name) {
    var _a;
    if (!name.startsWith("#")) return null;
    const body = name.slice(1).trim();
    const dot = body.indexOf(".");
    if (dot <= 0 || dot === body.length - 1) return null;
    const section = body.slice(0, dot).trim();
    const field = normalizeField(body.slice(dot + 1));
    const coll = section.match(/^product collection\s*·\s*(\S.*)$/i);
    if (coll) return { section: collectionKey(coll[1]), field };
    if (Object.keys(OLD_SECTIONS).some((s) => s.toLowerCase() === section.toLowerCase())) return null;
    const known = (_a = SECTIONS.find((s) => s.toLowerCase() === section.toLowerCase())) != null ? _a : section;
    return { section: known, field: positionField(known, field) };
  }
  function marketOfName(name) {
    const ca = /\bCA\b/.test(name) || /\bcanad(a|ian)\b/i.test(name) || /\bswissgear\.ca\b/i.test(name) || name.includes("\u{1F1E8}\u{1F1E6}");
    const us = /\bUS\b/.test(name) || /\bUSA\b/i.test(name) || /\bswissgear\.com\b/i.test(name) || name.includes("\u{1F1FA}\u{1F1F8}");
    if (ca === us) return null;
    return ca ? "CA" : "US";
  }
  function marketOfChain(names) {
    for (const n of names) {
      const m = marketOfName(n);
      if (m) return m;
    }
    return "US";
  }

  // src/log.ts
  var MONTH = /^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{1,2}), (\d{4}) (\d{1,2}:\d{2} [AP]M)$/;
  function shortWhen(when) {
    const m = MONTH.exec(when.trim());
    return m ? `${m[1].slice(0, 3)} ${m[2]}, ${m[3]} \xB7 ${m[4]}` : when;
  }
  var join = (items) => items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
  function copyLines(changed) {
    var _a, _b;
    const byMarket = /* @__PURE__ */ new Map();
    for (const c of changed) {
      const k = (_a = c.market) != null ? _a : "";
      const list = (_b = byMarket.get(k)) != null ? _b : [];
      if (!list.includes(c.section)) list.push(c.section);
      byMarket.set(k, list);
    }
    return [...byMarket].map(([m, s]) => `Copy${m ? ` ${m}` : ""}: ${s.join(", ")}`);
  }
  function mockLine(pictures, markets, placeholders) {
    const where = markets.length ? ` (${join([...new Set(markets)])})` : "";
    const grey = placeholders === 0 ? "" : placeholders === pictures ? `. ${pictures === 1 ? "It is a grey placeholder" : "All are grey placeholders"}: the art is not in yet` : `. ${placeholders === 1 ? "1 is a grey placeholder" : `${placeholders} are grey placeholders`}: that art is not in yet`;
    return `Page mock: ${pictures} ${pictures === 1 ? "picture" : "pictures"}${where}${grey}.`;
  }
  function condense(text) {
    let m = new RegExp("^(?:Added|Changed) .*? from (.+?): (.*)\\.$", "s").exec(text);
    if (m) {
      const parts = m[2].split(/\), /).map((p) => p.replace(new RegExp("\\s*\\(.*$", "s"), "").trim());
      const changed = parts.map((p) => {
        const mm = /^(.*) · (US|CA)$/.exec(p);
        return mm ? { section: mm[1], market: mm[2] } : { section: p };
      });
      return { title: `Applied ${m[1]}`, lines: copyLines(changed) };
    }
    m = new RegExp("^Updated (\\d+) page mock images? from the art on the left: (.*)\\.$", "s").exec(text);
    if (m) {
      const markets = [...m[2].matchAll(/· (US|CA)\b/g)].map((x) => x[1]);
      return { title: "Updated the page mock", lines: [mockLine(Number(m[1]), markets, 0).replace(/^Page mock: /, "")] };
    }
    m = /^Renamed (\d+) names?/.exec(text);
    if (m) return { title: renameTitle(Number(m[1])), lines: [] };
    if (/^Renamed /.test(text)) return { title: renameTitle(1), lines: [] };
    return { title: text, lines: [] };
  }
  var renameTitle = (n) => `Fixed ${n === 1 ? "a layer name" : `${n} layer names`} so the plugin can read ${n === 1 ? "it" : "them"}`;
  function view(e) {
    var _a, _b;
    const body = e.title ? { title: e.title, lines: (_a = e.lines) != null ? _a : [] } : condense((_b = e.text) != null ? _b : "");
    return __spreadValues({ meta: `${shortWhen(e.when)} \xB7 ${e.who}` }, body);
  }

  // src/mock.ts
  var SLOT_PREFIX = "@";
  var norm = (s) => s.trim().toLowerCase().replace(/[\s_]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
  function slotKeys(name) {
    const t = name.trim();
    if (!t.startsWith(SLOT_PREFIX)) return [];
    return t.slice(SLOT_PREFIX.length).split(/[/|]/).map(norm).filter(Boolean);
  }
  function artName(name) {
    let s = name.trim();
    if (!s || s.startsWith(SLOT_PREFIX) || s.startsWith("#")) return null;
    let market = null;
    const end = s.match(/(?:[\s_·\-]+\(?|\()(US|CA)\)?\s*$/);
    if (end) {
      market = end[1];
      s = s.slice(0, end.index);
    }
    s = s.replace(/[\s_-]\d{2,5}x\d{2,5}(?=[\s_-]|$)/gi, "");
    const web = s.search(/_web_/i);
    if (web >= 0) s = s.slice(web + "_web_".length);
    const key = norm(s);
    return key ? { key, market } : null;
  }
  function rowNumber(sectionName) {
    const m = sectionName.trim().match(/^(\d{1,2})\b/);
    return m ? m[1].padStart(2, "0") : null;
  }
  var isMockName = (name) => /^\s*page mock\b/i.test(name);
  var isPlaceholderName = (name) => /^\s*placeholder\b/i.test(name);
  function planArt(slots, arts) {
    return slots.map((slot) => {
      const find = (market) => {
        for (const k of slot.keys) {
          const hit = arts.filter((a) => a.key === k && a.market === market);
          if (hit.length) return hit;
        }
        return [];
      };
      const own = find(slot.market);
      let any = own.length ? own : find(null);
      if (!any.length && slot.market === "CA") any = find("US");
      if (!any.length) return { kind: "no-art", slot };
      return { kind: "art", slot, art: any[0], others: any.length - 1 };
    });
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  }

  // src/code.ts
  var STAMP_KEY = "webcopy";
  var SETTINGS = ["notionToken"];
  var OLD_SETTINGS = ["claudeKey"];
  var CAMPAIGN_KEY = "webcopy_campaign";
  var NS = "swissgear_webcopy";
  var readData = (n, key) => n.getSharedPluginData(NS, key) || n.getPluginData(key);
  var writeData = (n, key, value) => n.setSharedPluginData(NS, key, value);
  if (false) figma.showUI(__html__, { width: 760, height: 640, themeColors: true });
  function copyLayers() {
    const out = [];
    for (const root of figma.currentPage.children) {
      if (root.type === "TEXT" && root.name.startsWith("#")) out.push(root);
      if ("findAll" in root)
        out.push(...root.findAll((n) => n.type === "TEXT" && n.name.startsWith("#")));
    }
    return out;
  }
  function marketOf(node) {
    const names = [];
    for (let p = node.parent; p && p.type !== "DOCUMENT"; p = p.parent) names.push(p.name);
    return marketOfChain(names);
  }
  async function loadFonts(node) {
    if (node.characters.length === 0) {
      if (node.fontName !== figma.mixed) await figma.loadFontAsync(node.fontName);
      return;
    }
    const fonts = node.getRangeAllFontNames(0, node.characters.length);
    await Promise.all(fonts.map((f) => figma.loadFontAsync(f)));
  }
  function owningInstance(node, propKey) {
    let p = node.parent;
    while (p) {
      if (p.type === "INSTANCE" && propKey in p.componentProperties) return p;
      p = p.parent;
    }
    return null;
  }
  async function setCopy(node, value) {
    var _a;
    if (node.characters === value) return "same";
    if (node.hasMissingFont) throw new Error("Missing font. Install it, then pull again.");
    const propKey = (_a = node.componentPropertyReferences) == null ? void 0 : _a.characters;
    if (propKey) {
      const inst = owningInstance(node, propKey);
      if (inst) {
        await loadFonts(node);
        inst.setProperties({ [propKey]: value });
        return "changed";
      }
    }
    await loadFonts(node);
    node.characters = value;
    return "changed";
  }
  var BOXES = /* @__PURE__ */ new Set(["FRAME", "INSTANCE", "COMPONENT", "COMPONENT_SET", "GROUP"]);
  var isBox = (n) => !!n && BOXES.has(n.type);
  var chainOf = (n) => {
    const c = [];
    for (let p = n; p; p = p.parent) c.unshift(p);
    return c;
  };
  function stepDown(chains, from) {
    var _a;
    const counts = /* @__PURE__ */ new Map();
    for (const c of chains) {
      const start = from ? c.indexOf(from) : c.findIndex((n) => n.type === "PAGE" || n.type === "SECTION");
      if (start < 0) continue;
      const next = c.slice(start + 1).find(isBox);
      if (next) counts.set(next, ((_a = counts.get(next)) != null ? _a : 0) + 1);
    }
    let best = null;
    for (const [n, k] of counts) if (!best || k > counts.get(best)) best = n;
    return best;
  }
  async function sectionFrames(sections) {
    const chains = /* @__PURE__ */ new Map();
    for (const s of sections) {
      const nodes = (await Promise.all(s.layerIds.map((id) => figma.getNodeByIdAsync(id)))).filter((n) => !!n);
      if (nodes.length) chains.set(s.section, nodes.map(chainOf));
    }
    const out = /* @__PURE__ */ new Map();
    for (const [section, mine] of chains) {
      const others = /* @__PURE__ */ new Set();
      for (const [other, cs] of chains) if (other !== section) for (const c of cs) for (const n of c) others.add(n.id);
      let depth = -1;
      while (mine.every((c) => c[depth + 1] && c[depth + 1] === mine[0][depth + 1])) depth++;
      let i = depth;
      while (i >= 0 && !isBox(mine[0][i]) && mine[0][i].type !== "PAGE" && mine[0][i].type !== "SECTION") i--;
      let node = i >= 0 && isBox(mine[0][i]) ? mine[0][i] : null;
      if (!node) node = stepDown(mine, null);
      while (node && others.has(node.id)) node = stepDown(mine, node);
      if (node && isBox(node)) out.set(section, node);
    }
    return out;
  }
  async function sendThumbs(sections) {
    const thumbs = {};
    for (const [section, node] of await sectionFrames(sections)) {
      try {
        const png = await node.exportAsync({ format: "PNG", constraint: { type: "WIDTH", value: 360 } });
        thumbs[section] = `data:image/png;base64,${figma.base64Encode(png)}`;
      } catch (e) {
      }
    }
    figma.ui.postMessage({ type: "thumbs", thumbs });
  }
  var ART_KEY = "webcopy-art";
  var ART_TYPES = ["FRAME", "GROUP", "INSTANCE", "COMPONENT", "RECTANGLE"];
  var ancestors = (n) => {
    const out = [];
    for (let p = n.parent; p && p.type !== "PAGE" && p.type !== "DOCUMENT"; p = p.parent) out.push(p);
    return out;
  };
  var inMock = (n) => isMockName(n.name) || ancestors(n).some((p) => isMockName(p.name));
  var shown = (n) => n.visible && ancestors(n).every((p) => !("visible" in p) || p.visible);
  var sectionNameOf = (n) => {
    var _a, _b;
    return (_b = (_a = ancestors(n).find((p) => p.type === "SECTION")) == null ? void 0 : _a.name) != null ? _b : null;
  };
  function slotNodes() {
    return figma.currentPage.findAll((n) => n.name.trimStart().startsWith(SLOT_PREFIX) && "fills" in n);
  }
  function fingerprint(node, slotWidth) {
    const parts = [String(Math.round(slotWidth))];
    const json = (v) => typeof v === "symbol" ? "mixed" : JSON.stringify(v != null ? v : null);
    const walk = (n, top) => {
      var _a;
      const a = n;
      if (!n.visible) return parts.push("hidden");
      parts.push([
        n.type,
        Math.round(n.width),
        Math.round(n.height),
        top ? 0 : Math.round(n.x),
        top ? 0 : Math.round(n.y),
        Math.round((_a = a.rotation) != null ? _a : 0),
        a.opacity,
        a.blendMode,
        a.isMask,
        json(a.fills),
        json(a.strokes),
        json(a.effects),
        json(a.cornerRadius),
        n.type === "TEXT" ? a.characters : ""
      ].join("|"));
      if ("children" in n) for (const c of n.children) walk(c, false);
    };
    walk(node, true);
    return hash(parts.join("\n"));
  }
  var imageHashOf = (n) => {
    var _a, _b;
    const fills = n.fills === figma.mixed ? [] : n.fills;
    return (_b = (_a = fills.find((f) => f.type === "IMAGE")) == null ? void 0 : _a.imageHash) != null ? _b : null;
  };
  function scanArt() {
    const slots = [];
    const artNodes = /* @__PURE__ */ new Map();
    const nodes = /* @__PURE__ */ new Map();
    for (const n of slotNodes()) {
      const keys2 = slotKeys(n.name);
      if (!keys2.length) continue;
      nodes.set(n.id, n);
      slots.push({ id: n.id, name: n.name.trim(), keys: keys2, market: marketOf(n) });
    }
    if (!slots.length) return [];
    const keys = new Set(slots.flatMap((s) => s.keys));
    const arts = [];
    for (const n of figma.currentPage.findAllWithCriteria({ types: ART_TYPES })) {
      const a = artName(n.name);
      if (!a || !keys.has(a.key) || !shown(n) || inMock(n)) continue;
      const section = sectionNameOf(n);
      artNodes.set(n.id, n);
      const placeholder = "findOne" in n && !!n.findOne((c) => isPlaceholderName(c.name));
      arts.push({ id: n.id, name: n.name, key: a.key, market: a.market, row: section ? rowNumber(section) : null, placeholder });
    }
    return planArt(slots, arts).map((p) => {
      const node = nodes.get(p.slot.id);
      const base = { slotId: p.slot.id, slot: p.slot.name, market: p.slot.market };
      if (p.kind === "no-art") return __spreadProps(__spreadValues({}, base), { artId: null, art: null, others: 0, row: null, current: false, placeholder: false });
      const art = artNodes.get(p.art.id);
      let saved = {};
      try {
        saved = JSON.parse(readData(node, ART_KEY) || "{}");
      } catch (e) {
        saved = {};
      }
      const current = saved.fp === fingerprint(art, node.width) && saved.image === imageHashOf(node);
      return __spreadProps(__spreadValues({}, base), { artId: p.art.id, art: p.art.name, others: p.others, row: p.art.row, current, placeholder: !!p.art.placeholder });
    });
  }
  async function setArt(slot, art) {
    var _a, _b;
    const width = Math.min(4096, Math.max(64, Math.round(slot.width * 2)));
    const bytes = await art.exportAsync({ format: "PNG", constraint: { type: "WIDTH", value: width } });
    const image = figma.createImage(bytes);
    const fills = slot.fills === figma.mixed ? [] : [...slot.fills];
    const i = fills.findIndex((f) => f.type === "IMAGE");
    const paint = { type: "IMAGE", imageHash: image.hash, scaleMode: "FILL" };
    const same = i >= 0 && fills[i].imageHash === image.hash;
    if (i >= 0) fills[i] = __spreadProps(__spreadValues({}, paint), { opacity: (_a = fills[i].opacity) != null ? _a : 1, visible: (_b = fills[i].visible) != null ? _b : true });
    else fills.push(paint);
    if (!same) slot.fills = fills;
    writeData(slot, ART_KEY, JSON.stringify({ fp: fingerprint(art, slot.width), image: image.hash, art: art.id }));
    return same ? "same" : "changed";
  }
  async function markRows(art) {
    var _a, _b, _c, _d;
    const sectionRow = /* @__PURE__ */ new Map();
    const sectionOfLayer = (name) => {
      var _a2, _b2, _c2;
      const raw = name.replace(/^#/, "").split(".")[0].trim();
      return ((_c2 = (_b2 = (_a2 = parseLayerName(name)) == null ? void 0 : _a2.section) != null ? _b2 : OLD_NAMES[raw.toLowerCase()]) != null ? _c2 : raw).toLowerCase();
    };
    for (const t of copyLayers()) {
      if (inMock(t)) continue;
      const sec = sectionNameOf(t);
      const row = sec ? rowNumber(sec) : null;
      if (row && !sectionRow.has(sectionOfLayer(t.name))) sectionRow.set(sectionOfLayer(t.name), row);
    }
    const anchors = [];
    for (const l of art) {
      const n = l.row ? await figma.getNodeByIdAsync(l.slotId) : null;
      if (n && l.row) anchors.push({ node: n, row: l.row });
    }
    for (const t of copyLayers()) {
      const row = sectionRow.get(sectionOfLayer(t.name));
      if (row && inMock(t)) anchors.push({ node: t, row });
    }
    const cols = /* @__PURE__ */ new Map();
    const rowsUnder = /* @__PURE__ */ new Map();
    const placed = [];
    for (const a of anchors) {
      const chain = [a.node, ...ancestors(a.node)];
      const r = chain.findIndex((p) => isMockName(p.name));
      if (r < 1) continue;
      const root = chain[r];
      const col = chain[r - 1];
      const c = (_a = cols.get(col.id)) != null ? _a : { root, col, rows: /* @__PURE__ */ new Map() };
      cols.set(col.id, c);
      for (const p of chain.slice(0, r - 1)) rowsUnder.set(p.id, ((_b = rowsUnder.get(p.id)) != null ? _b : /* @__PURE__ */ new Set()).add(a.row));
      placed.push({ a, chain: chain.slice(0, r - 1), c });
    }
    for (const { a, chain, c } of placed) {
      let box = a.node;
      for (const p of chain) if (((_c = rowsUnder.get(p.id)) == null ? void 0 : _c.size) === 1 && "absoluteBoundingBox" in p) box = p;
      const b = box.absoluteBoundingBox;
      if (b) c.rows.set(a.row, [...(_d = c.rows.get(a.row)) != null ? _d : [], b]);
    }
    const gap = (a, b) => Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width));
    const owner = /* @__PURE__ */ new Map();
    for (const c of cols.values())
      for (const n of c.root.children) {
        const nb = n.absoluteBoundingBox;
        const cb = c.col.absoluteBoundingBox;
        if (!/^row \d+$/i.test(n.name.trim()) || !nb || !cb) continue;
        const was = owner.get(n.id);
        if (!was || gap(nb, cb) < gap(nb, was.col.absoluteBoundingBox)) owner.set(n.id, c);
      }
    let moved = 0;
    for (const c of cols.values()) {
      const rootBox = "absoluteBoundingBox" in c.root ? c.root.absoluteBoundingBox : null;
      if (!rootBox) continue;
      for (const [row, boxes] of c.rows) {
        const top = Math.min(...boxes.map((b) => b.y));
        const bottom = Math.max(...boxes.map((b) => b.y + b.height));
        const circle = c.root.children.find((n) => n.name.trim().toLowerCase() === `row ${row}` && owner.get(n.id) === c);
        if (!circle) continue;
        const y = Math.round((top + bottom) / 2 - circle.height / 2 - rootBox.y);
        if (Math.abs(circle.y - y) > 1) {
          circle.y = y;
          moved++;
        }
      }
    }
    return moved;
  }
  var OLD_NAMES = Object.fromEntries(Object.entries(OLD_SECTIONS).map(([k, v]) => [k.toLowerCase(), v]));
  var LOG_KEY = "webcopy-log";
  var LOG_CARD = "Change log";
  var LOG_SHOWN = 10;
  function readLog() {
    try {
      return JSON.parse(readData(figma.currentPage, LOG_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }
  function guideCard() {
    const card = figma.currentPage.findOne((n) => n.type === "FRAME" && /^copy rules$/i.test(n.name.trim()));
    return card != null ? card : null;
  }
  async function textLook(node, at) {
    const texts = node && "findAll" in node ? node.findAll((n) => n.type === "TEXT") : [];
    const t = at === "first" ? texts[0] : texts[texts.length - 1];
    if (!t || !t.characters.length) return { font: { family: "Inter", style: at === "first" ? "Bold" : "Regular" }, size: 12, fills: [{ type: "SOLID", color: { r: 0, g: 0, b: 0 } }] };
    const i = at === "first" ? 0 : t.characters.length - 1;
    return {
      font: t.getRangeFontName(i, i + 1),
      size: t.getRangeFontSize(i, i + 1),
      fills: t.getRangeFills(i, i + 1)
    };
  }
  async function drawLog(entries) {
    var _a, _b;
    const rules = guideCard();
    let card = figma.currentPage.findOne((n) => n.type === "FRAME" && n.name === LOG_CARD);
    if (!card) {
      card = figma.createFrame();
      card.name = LOG_CARD;
      const parent = (_a = rules == null ? void 0 : rules.parent) != null ? _a : figma.currentPage;
      if (rules && "insertChild" in parent) {
        parent.insertChild(parent.children.indexOf(rules) + 1, card);
        if (!("layoutMode" in parent) || parent.layoutMode === "NONE") {
          card.x = rules.x + rules.width + 40;
          card.y = rules.y;
        }
      } else {
        const top = Math.min(0, ...figma.currentPage.children.map((n) => n.y));
        card.x = 0;
        card.y = top - 800;
      }
      card.fills = rules ? JSON.parse(JSON.stringify(rules.fills)) : [{ type: "SOLID", color: { r: 1, g: 1, b: 1 } }];
      if (rules) {
        card.strokes = JSON.parse(JSON.stringify(rules.strokes));
        card.strokeWeight = typeof rules.strokeWeight === "number" ? rules.strokeWeight : 1;
      }
      card.cornerRadius = rules && typeof rules.cornerRadius === "number" ? rules.cornerRadius : 0;
      card.layoutMode = "VERTICAL";
      card.primaryAxisSizingMode = "AUTO";
      card.counterAxisSizingMode = "FIXED";
      const pad = rules && rules.layoutMode !== "NONE" ? rules.paddingTop : 16;
      card.paddingTop = card.paddingBottom = card.paddingLeft = card.paddingRight = pad;
      card.itemSpacing = 12;
      card.resize((_b = rules == null ? void 0 : rules.width) != null ? _b : 440, card.height);
    }
    const title = await textLook(rules, "first");
    const body = await textLook(rules, "last");
    await Promise.all([figma.loadFontAsync(title.font), figma.loadFontAsync(body.font)]);
    const text = (chars, look, opacity = 1) => {
      const t = figma.createText();
      t.fontName = look.font;
      t.fontSize = look.size;
      t.fills = look.fills;
      t.opacity = opacity;
      t.characters = chars;
      return t;
    };
    const put = (parent, node) => {
      parent.appendChild(node);
      node.layoutAlign = "STRETCH";
      if (node.type === "TEXT") node.textAutoResize = "HEIGHT";
      return node;
    };
    const box = (name, gap) => {
      const f = figma.createFrame();
      f.name = name;
      f.fills = [];
      f.layoutMode = "VERTICAL";
      f.primaryAxisSizingMode = "AUTO";
      f.counterAxisSizingMode = "FIXED";
      f.itemSpacing = gap;
      return f;
    };
    for (const c of [...card.children]) c.remove();
    card.itemSpacing = Math.round(body.size);
    put(card, text(LOG_CARD, title));
    const strong = __spreadProps(__spreadValues({}, body), { font: title.font });
    for (const e of entries.slice(0, LOG_SHOWN)) {
      const v = view(e);
      const item = put(card, box(v.meta, Math.round(body.size / 4)));
      put(item, text(v.meta, body, 0.5));
      put(item, text(v.title, strong));
      for (const line of v.lines) put(item, text(line, body));
    }
    if (entries.length > LOG_SHOWN) put(card, text(`${entries.length - LOG_SHOWN} older entries are kept in the file.`, body, 0.5));
    writeData(card, LOG_LOOK_KEY, LOG_LOOK);
  }
  var LOG_LOOK_KEY = "webcopy-log-look";
  var LOG_LOOK = "3";
  async function refreshLogCard() {
    const card = figma.currentPage.findOne((n) => n.type === "FRAME" && n.name === LOG_CARD);
    if (!card || readData(card, LOG_LOOK_KEY) === LOG_LOOK) return;
    try {
      await drawLog(readLog());
    } catch (e) {
    }
  }
  async function addLog(when, title, lines) {
    var _a, _b;
    const who = (_b = (_a = figma.currentUser) == null ? void 0 : _a.name) != null ? _b : "Unknown user";
    const entries = [{ when, who, title, lines }, ...readLog()].slice(0, 500);
    writeData(figma.currentPage, LOG_KEY, JSON.stringify(entries));
    try {
      await drawLog(entries);
    } catch (e) {
      figma.notify(`Change saved in the log, but the Change log card could not update: ${String(e.message)}`);
    }
  }
  async function sendSettings() {
    var _a, _b;
    for (const k of OLD_SETTINGS) await figma.clientStorage.deleteAsync(k).catch(() => {
    });
    const settings = {};
    for (const k of SETTINGS) {
      try {
        settings[k] = (_a = await figma.clientStorage.getAsync(k)) != null ? _a : "";
      } catch (e) {
        settings[k] = "";
      }
    }
    let campaign = "";
    try {
      campaign = (_b = await figma.clientStorage.getAsync(CAMPAIGN_KEY)) != null ? _b : "";
    } catch (e) {
      campaign = "";
    }
    figma.ui.postMessage({ type: "settings", settings, campaign });
  }
  figma.ui.onmessage = async (msg) => {
    switch (msg.type) {
      case "load-settings": {
        await sendSettings();
        await refreshLogCard();
        break;
      }
      case "remember-campaign": {
        await figma.clientStorage.setAsync(CAMPAIGN_KEY, msg.id);
        break;
      }
      case "save-settings": {
        for (const k of SETTINGS) if (k in msg.settings) await figma.clientStorage.setAsync(k, msg.settings[k].trim());
        figma.notify("Settings saved on this computer");
        break;
      }
      case "scan": {
        const layers = copyLayers().map((n) => ({
          id: n.id,
          name: n.name,
          characters: n.characters,
          market: marketOf(n),
          stamp: readData(n, STAMP_KEY) || null
        }));
        figma.ui.postMessage({
          type: "scanned",
          layers,
          art: scanArt(),
          page: figma.currentPage.name
        });
        break;
      }
      case "apply": {
        const results = [];
        for (const f of msg.fills) {
          const node = await figma.getNodeByIdAsync(f.layerId);
          if (!node || node.type !== "TEXT") {
            results.push({ layerId: f.layerId, result: "error", error: "Layer not found" });
            continue;
          }
          try {
            const result = await setCopy(node, f.value);
            writeData(node, STAMP_KEY, f.stamp);
            results.push({ layerId: f.layerId, result });
          } catch (e) {
            results.push({ layerId: f.layerId, result: "error", error: String(e.message) });
          }
        }
        const changed = results.filter((r) => r.result === "changed").length;
        figma.notify(changed ? `Copy updated in ${changed} layers` : "No copy changed");
        figma.ui.postMessage({ type: "applied", results });
        break;
      }
      case "apply-art": {
        const results = [];
        for (const it of msg.items) {
          const [slot, art] = await Promise.all([figma.getNodeByIdAsync(it.slotId), figma.getNodeByIdAsync(it.artId)]);
          if (!slot || !("fills" in slot) || !art || !("exportAsync" in art)) {
            results.push({ slotId: it.slotId, result: "error", error: "Layer not found" });
            continue;
          }
          try {
            results.push({ slotId: it.slotId, result: await setArt(slot, art) });
          } catch (e) {
            results.push({ slotId: it.slotId, result: "error", error: String(e.message) });
          }
        }
        figma.ui.postMessage({ type: "art-applied", results });
        break;
      }
      case "mark-rows": {
        let moved = 0;
        try {
          moved = await markRows(scanArt());
        } catch (e) {
        }
        figma.ui.postMessage({ type: "rows-marked", moved });
        break;
      }
      case "rename": {
        let count = 0;
        for (const id of msg.layerIds) {
          const node = await figma.getNodeByIdAsync(id);
          if (node && node.type === "TEXT") {
            node.name = msg.name;
            count++;
          }
        }
        figma.notify(count === 1 ? `Renamed to ${msg.name}` : `Renamed ${count} layers to ${msg.name}`);
        figma.ui.postMessage({ type: "renamed", count });
        break;
      }
      case "log": {
        await addLog(msg.when, msg.title, msg.lines);
        break;
      }
      case "thumbs": {
        await sendThumbs(msg.sections);
        break;
      }
      case "select": {
        const nodes = (await Promise.all(msg.layerIds.map((id) => figma.getNodeByIdAsync(id)))).filter(
          (n) => !!n && "visible" in n
        );
        if (nodes.length) {
          figma.currentPage.selection = nodes;
          figma.viewport.scrollAndZoomIntoView(nodes);
        }
        break;
      }
    }
  };
  void sendSettings();
})();

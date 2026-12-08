"use strict";
(() => {
  // src/copy.ts
  function marketOfName(name) {
    const ca = /\bCA\b/.test(name) || /\bcanad(a|ian)\b/i.test(name);
    const us = /\bUS\b/.test(name) || /\bUSA\b/i.test(name);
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
  var LOG_KEY = "webcopy-log";
  var LOG_CARD = "Change log";
  var LOG_SHOWN = 25;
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
    const put = (parent, node, grow = "stretch") => {
      parent.appendChild(node);
      if (grow === "stretch") node.layoutAlign = "STRETCH";
      if (grow === "fill") node.layoutGrow = 1;
      if (node.type === "TEXT") {
        node.textAutoResize = "HEIGHT";
        if (typeof grow === "number") node.resize(grow, node.height);
      }
      return node;
    };
    const box = (name, dir, gap) => {
      const f = figma.createFrame();
      f.name = name;
      f.fills = [];
      f.layoutMode = dir;
      f.primaryAxisSizingMode = dir === "VERTICAL" ? "AUTO" : "FIXED";
      f.counterAxisSizingMode = dir === "VERTICAL" ? "FIXED" : "AUTO";
      f.itemSpacing = gap;
      return f;
    };
    const LABELS = ["Last edited by", "Last edited time"];
    const probe = text(LABELS[1], body);
    const labelWidth = Math.ceil(probe.width) + body.size;
    probe.remove();
    const prop = (label, value) => {
      const row = put(card, box(label, "HORIZONTAL", body.size));
      put(row, text(label, body, 0.5), labelWidth);
      put(row, text(value, body), "fill");
    };
    for (const c of [...card.children]) c.remove();
    card.itemSpacing = Math.round(body.size);
    put(card, text(LOG_CARD, title));
    const last = entries[0];
    if (last) {
      prop("Last edited by", last.who);
      prop("Last edited time", last.when);
    }
    for (const e of entries.slice(0, LOG_SHOWN)) {
      const item = put(card, box(e.when, "VERTICAL", Math.round(body.size / 4)));
      put(item, text(`${e.when} \xB7 ${e.who}`, body, 0.5));
      put(item, text(e.text, body));
    }
    if (entries.length > LOG_SHOWN) put(card, text(`${entries.length - LOG_SHOWN} older entries are kept in the file.`, body, 0.5));
  }
  async function addLog(when, text) {
    var _a, _b;
    const who = (_b = (_a = figma.currentUser) == null ? void 0 : _a.name) != null ? _b : "Unknown user";
    const entries = [{ when, who, text }, ...readLog()].slice(0, 500);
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
        await addLog(msg.when, msg.text);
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

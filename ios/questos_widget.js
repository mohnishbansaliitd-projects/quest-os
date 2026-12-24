// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-gray; icon-glyph: terminal;

/**
 * QuestOS v2 — iPhone 16 Home Screen & Lock Screen Widget (Scriptable)
 * Aesthetic: Opal x Are.na x Vestaboard x HabitKit (matte obsidian, 1px rules,
 *            monospace telemetry, zero circular gauges, zero emojis).
 *
 * Setup:
 *   1. Install Scriptable (free) from the iOS App Store.
 *   2. Copy this file into Scriptable as "QuestOS Widget".
 *   3. Update MAC_LAN_URL below (or pass a URL in the widget's Parameter field).
 *   4. Add a Small, Medium, Large Home Screen widget or Rectangular Lock Screen widget.
 */

const CONFIG = {
  // Replace with your Mac's LAN IP (run `ipconfig getifaddr en0` on Mac)
  MAC_LAN_URL: "http://192.168.1.42:8765",
  // Optional fallback URL when tapping the widget away from LAN (e.g. GitHub Pages PWA)
  FALLBACK_APP_URL: "http://192.168.1.42:8765",
  CACHE_FILENAME: "questos_widget_cache_v2.json",
  TIMEOUT_SECONDS: 5,
  REFRESH_MINUTES: 15,
};

// Opal x Are.na Obsidian Monochrome + 6 Disciplined Muted Pillar Accents
const PALETTE = {
  bg: "#08090C",
  surface: "#101218",
  surfaceElevated: "#151821",
  rule: "#232733",
  ruleStrong: "#323849",
  hinge: "#050608",
  textPrimary: "#F2F3F5",
  textSecondary: "#9DA3B0",
  textMuted: "#646B7A",
  // Muted pillar accents
  vitality: "#2EB88A",
  academics: "#7B8CFF",
  commitments: "#E5A93C",
  philosophy: "#D6C7A9",
  ai_fluency: "#A58BFF",
  joy_social: "#E07268",
  // HabitKit Dark OLED 5-level monochrome squares (0..4)
  heat: ["#161922", "#2B3140", "#555F75", "#9AA3B5", "#ECEFF5"],
};

const MODE_META = {
  normal: { label: "NORMAL", color: "#9DA3B0" },
  exam_crunch: { label: "EXAM-CRUNCH", color: "#7B8CFF" },
  travel: { label: "TRAVEL", color: "#E5A93C" },
  recovery: { label: "RECOVERY", color: "#2EB88A" },
};

const SEED_FALLBACK = {
  date: "2026-12-24",
  contextMode: "normal",
  momentumScore: 82,
  nextBlock: {
    title: "DSA Timed Set + Complexity Notes",
    startTime: "10:00",
    endTime: "11:30",
    durationMin: 90,
    anchored: false,
    pillar: "academics",
  },
  activeReminders: [
    {
      title: "Extra COL1101 Tutorial",
      date: "2026-12-26",
      startTime: "15:00",
      daysUntil: 2,
    },
  ],
  sunsets: [
    { code: "PL CAP", title: "PL Capital", daysRemaining: 38 },
    { code: "PROF", title: "Prof Research", daysRemaining: 38 },
    { code: "BSP", title: "BSP Term", daysRemaining: 97 },
  ],
  heatmap7d: [2, 3, 4, 3, 2, 4, 3],
  dailyPrompt: {
    text: "Concentrate every minute on doing what is in front of you with precise and genuine seriousness.",
    author: "Marcus Aurelius",
    lens: "stoicism",
  },
};

function resolveBaseUrl() {
  const param =
    typeof args !== "undefined" && args && typeof args.widgetParameter === "string"
      ? args.widgetParameter.trim()
      : "";
  if (param && /^https?:\/\//i.test(param)) {
    return param.replace(/\/+$/, "");
  }
  return CONFIG.MAC_LAN_URL.replace(/\/+$/, "");
}

function getCachePath(fm) {
  return fm.joinPath(fm.documentsDirectory(), CONFIG.CACHE_FILENAME);
}

function readCachedPayload() {
  try {
    const fm = FileManager.local();
    const path = getCachePath(fm);
    if (!fm.fileExists(path)) return null;
    const raw = fm.readString(path);
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_) {
    return null;
  }
}

function writeCachedPayload(payload) {
  try {
    const fm = FileManager.local();
    const path = getCachePath(fm);
    const wrapped = Object.assign({}, payload, {
      _cachedAt: new Date().toISOString(),
    });
    fm.writeString(path, JSON.stringify(wrapped));
  } catch (_) {
    // Ignore storage write failures in constrained widget extensions
  }
}

async function fetchWidgetData(baseUrl) {
  const endpoint = `${baseUrl}/api/widget`;
  try {
    const req = new Request(endpoint);
    req.timeoutInterval = CONFIG.TIMEOUT_SECONDS;
    req.headers = { Accept: "application/json" };
    const json = await req.loadJSON();
    if (json && typeof json === "object") {
      writeCachedPayload(json);
      return { data: normalizePayload(json), source: "LIVE" };
    }
  } catch (_) {
    // Graceful offline fallback below
  }

  const cached = readCachedPayload();
  if (cached) {
    return { data: normalizePayload(cached), source: "CACHE" };
  }

  return { data: normalizePayload(SEED_FALLBACK), source: "SEED" };
}

function normalizeMode(rawMode) {
  const key = String(rawMode || "normal")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
  return MODE_META[key] ? key : "normal";
}

function abbreviateSunset(item) {
  if (item && typeof item.code === "string" && item.code.trim()) {
    return item.code.trim().toUpperCase().slice(0, 7);
  }
  const raw = String((item && (item.label || item.title || item.name || item.id)) || "ARC").trim();
  const upper = raw.toUpperCase();
  if (upper.includes("PL") && upper.includes("CAP")) return "PL CAP";
  if (upper.includes("PROF")) return "PROF";
  if (upper.includes("BSP")) return "BSP";
  return upper.slice(0, 6);
}

function normalizeHeatmap7d(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return [0, 0, 0, 0, 0, 0, 0];
  }
  const slice = raw.slice(-7).map((entry) => {
    if (typeof entry === "number" && Number.isFinite(entry)) {
      if (entry > 4) return Math.min(4, Math.max(0, Math.round(entry / 25)));
      return Math.min(4, Math.max(0, Math.round(entry)));
    }
    if (entry && typeof entry === "object") {
      const lvl =
        entry.level !== undefined
          ? entry.level
          : entry.intensity !== undefined
          ? entry.intensity
          : entry.value !== undefined
          ? entry.value
          : entry.score !== undefined
          ? Math.round(Number(entry.score) / 25)
          : 0;
      const n = Number(lvl);
      return Number.isFinite(n) ? Math.min(4, Math.max(0, Math.round(n))) : 0;
    }
    return 0;
  });
  while (slice.length < 7) slice.unshift(0);
  return slice;
}

function normalizeReminders(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r) => {
      if (typeof r === "string") {
        return { title: r, daysUntil: 0, startTime: "", date: "" };
      }
      if (!r || typeof r !== "object") return null;
      const days = Number.isFinite(Number(r.daysUntil)) ? Number(r.daysUntil) : 0;
      return {
        title: String(r.title || r.label || "Upcoming Event").trim(),
        daysUntil: Math.max(0, Math.round(days)),
        startTime: String(r.startTime || r.time || "").trim(),
        date: String(r.date || "").trim(),
      };
    })
    .filter(Boolean);
}

function normalizeSunsets(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return SEED_FALLBACK.sunsets;
  }
  return raw.slice(0, 3).map((s) => {
    const daysRaw =
      s.daysRemaining !== undefined
        ? s.daysRemaining
        : s.daysLeft !== undefined
        ? s.daysLeft
        : s.days !== undefined
        ? s.days
        : 0;
    const days = Number.isFinite(Number(daysRaw)) ? Math.max(0, Math.round(Number(daysRaw))) : 0;
    return {
      code: abbreviateSunset(s),
      title: String(s.title || s.label || s.code || "Sunset").trim(),
      daysRemaining: days,
    };
  });
}

function normalizeNextBlock(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = String(raw.title || raw.name || "").trim();
  if (!title) return null;
  const startTime = String(raw.startTime || raw.start || raw.time || "").trim();
  const endTime = String(raw.endTime || raw.end || "").trim();
  const pillar = String(raw.pillar || "academics").trim().toLowerCase();
  return {
    title,
    startTime,
    endTime,
    durationMin: Number(raw.durationMin || raw.duration || 0) || 0,
    anchored: Boolean(raw.anchored),
    pillar: PALETTE[pillar] ? pillar : "academics",
  };
}

function normalizePrompt(raw) {
  if (typeof raw === "string" && raw.trim()) {
    return { text: raw.trim(), author: "QuestOS", lens: "stoicism" };
  }
  if (raw && typeof raw === "object") {
    const text = String(raw.text || raw.quote || raw.prompt || "").trim();
    if (text) {
      return {
        text,
        author: String(raw.author || raw.source || "Stoic Note").trim(),
        lens: String(raw.lens || "stoicism").trim(),
      };
    }
  }
  return SEED_FALLBACK.dailyPrompt;
}

function normalizePayload(raw) {
  const src = raw && typeof raw === "object" ? raw : SEED_FALLBACK;
  const scoreNum = Number(
    src.momentumScore !== undefined ? src.momentumScore : src.momentum !== undefined ? src.momentum : 0
  );
  return {
    date: String(src.date || new Date().toISOString().slice(0, 10)).slice(0, 10),
    contextMode: normalizeMode(src.contextMode || src.mode),
    momentumScore: Number.isFinite(scoreNum) ? Math.min(100, Math.max(0, Math.round(scoreNum))) : 0,
    nextBlock: normalizeNextBlock(src.nextBlock),
    activeReminders: normalizeReminders(src.activeReminders),
    sunsets: normalizeSunsets(src.sunsets),
    heatmap7d: normalizeHeatmap7d(src.heatmap7d),
    dailyPrompt: normalizePrompt(src.dailyPrompt),
  };
}

function formatDayTag(daysUntil) {
  if (daysUntil <= 0) return "TODAY";
  if (daysUntil === 1) return "1D";
  return `${daysUntil}D`;
}

function formatBlockWindow(block) {
  if (!block) return "OPEN WINDOW";
  if (block.startTime && block.endTime) return `${block.startTime}-${block.endTime}`;
  if (block.startTime) return block.startTime;
  if (block.durationMin) return `${block.durationMin}M`;
  return "NEXT";
}

function addHairline(parent, colorHex) {
  const line = parent.addStack();
  line.layoutHorizontally();
  line.size = new Size(0, 1);
  line.backgroundColor = new Color(colorHex || PALETTE.rule);
  line.addSpacer();
  return line;
}

function addModePill(parent, modeKey, compact) {
  const meta = MODE_META[modeKey] || MODE_META.normal;
  const pill = parent.addStack();
  pill.layoutHorizontally();
  pill.centerAlignContent();
  pill.backgroundColor = new Color(PALETTE.surfaceElevated);
  pill.cornerRadius = 4;
  pill.borderWidth = 1;
  pill.borderColor = new Color(meta.color, 0.55);
  pill.setPadding(compact ? 2 : 3, compact ? 5 : 7, compact ? 2 : 3, compact ? 5 : 7);

  const label = pill.addText(compact ? meta.label.slice(0, 6) : meta.label);
  label.font = Font.boldMonospacedSystemFont(compact ? 8 : 9);
  label.textColor = new Color(meta.color);
  label.lineLimit = 1;
  return pill;
}

function addSplitFlapPill(parent, sunset, compact) {
  const tile = parent.addStack();
  tile.layoutVertically();
  tile.backgroundColor = new Color(PALETTE.surface);
  tile.cornerRadius = 4;
  tile.borderWidth = 1;
  tile.borderColor = new Color(PALETTE.ruleStrong);
  tile.setPadding(compact ? 3 : 5, compact ? 5 : 7, compact ? 3 : 5, compact ? 5 : 7);

  const top = tile.addText(sunset.code);
  top.font = Font.boldMonospacedSystemFont(compact ? 7.5 : 8.5);
  top.textColor = new Color(PALETTE.textMuted);
  top.lineLimit = 1;

  tile.addSpacer(2);
  addHairline(tile, PALETTE.hinge);
  tile.addSpacer(2);

  const count = tile.addText(`${sunset.daysRemaining}D`);
  count.font = Font.boldMonospacedSystemFont(compact ? 11 : 13);
  count.textColor = new Color(PALETTE.textPrimary);
  count.lineLimit = 1;

  return tile;
}

function addHeatmapRow(parent, heatmap7d, squareSize, gap) {
  const row = parent.addStack();
  row.layoutHorizontally();
  row.centerAlignContent();
  row.spacing = gap || 3;

  for (let i = 0; i < heatmap7d.length; i += 1) {
    const level = heatmap7d[i];
    const sq = row.addStack();
    sq.size = new Size(squareSize, squareSize);
    sq.cornerRadius = 2;
    sq.backgroundColor = new Color(PALETTE.heat[level] || PALETTE.heat[0]);
    if (level === 0) {
      sq.borderWidth = 0.5;
      sq.borderColor = new Color(PALETTE.rule);
    }
  }
  return row;
}

function addLinearMomentumBar(parent, score, width) {
  const track = parent.addStack();
  track.layoutHorizontally();
  track.size = new Size(width, 3);
  track.cornerRadius = 1.5;
  track.backgroundColor = new Color(PALETTE.rule);

  const filledWidth = Math.max(4, Math.round((width * score) / 100));
  const fill = track.addStack();
  fill.size = new Size(filledWidth, 3);
  fill.cornerRadius = 1.5;
  fill.backgroundColor = new Color(PALETTE.textPrimary);
  track.addSpacer();
  return track;
}

function buildSmallWidget(widget, data, source) {
  widget.setPadding(12, 12, 12, 12);

  // Header: Mode pill + Momentum
  const header = widget.addStack();
  header.layoutHorizontally();
  header.centerAlignContent();
  addModePill(header, data.contextMode, true);
  header.addSpacer();
  const mom = header.addText(`M${data.momentumScore}`);
  mom.font = Font.boldMonospacedSystemFont(10);
  mom.textColor = new Color(PALETTE.textPrimary);

  widget.addSpacer(7);
  addHairline(widget, PALETTE.rule);
  widget.addSpacer(7);

  // Priority: Active advance reminder OR Next Timeline Block
  if (data.activeReminders.length > 0) {
    const rem = data.activeReminders[0];
    const rTag = widget.addText(`REMIND [${formatDayTag(rem.daysUntil)}]`);
    rTag.font = Font.boldMonospacedSystemFont(8.5);
    rTag.textColor = new Color(PALETTE.commitments);
    rTag.lineLimit = 1;

    widget.addSpacer(2);
    const rTitle = widget.addText(rem.title);
    rTitle.font = Font.mediumSystemFont(11.5);
    rTitle.textColor = new Color(PALETTE.textPrimary);
    rTitle.lineLimit = 2;
  } else {
    const bTag = widget.addText(
      data.nextBlock
        ? `${formatBlockWindow(data.nextBlock)} ${data.nextBlock.anchored ? "LOCK" : "FLEX"}`
        : "OPEN SCHEDULE"
    );
    bTag.font = Font.boldMonospacedSystemFont(8.5);
    bTag.textColor = new Color(
      data.nextBlock ? PALETTE[data.nextBlock.pillar] || PALETTE.textSecondary : PALETTE.textMuted
    );
    bTag.lineLimit = 1;

    widget.addSpacer(2);
    const bTitle = widget.addText(data.nextBlock ? data.nextBlock.title : "No scheduled block");
    bTitle.font = Font.mediumSystemFont(11.5);
    bTitle.textColor = new Color(PALETTE.textPrimary);
    bTitle.lineLimit = 2;
  }

  widget.addSpacer();

  // Compact Vestaboard sunset ticker
  const sunsetLine = data.sunsets
    .slice(0, 2)
    .map((s) => `${s.code} ${s.daysRemaining}D`)
    .join(" · ");
  const sText = widget.addText(sunsetLine);
  sText.font = Font.regularMonospacedSystemFont(8.5);
  sText.textColor = new Color(PALETTE.textSecondary);
  sText.lineLimit = 1;

  widget.addSpacer(5);

  // Bottom 7d HabitKit monochrome row + cache/live tag
  const foot = widget.addStack();
  foot.layoutHorizontally();
  foot.centerAlignContent();
  addHeatmapRow(foot, data.heatmap7d, 10, 3);
  foot.addSpacer();
  if (source !== "LIVE") {
    const srcTag = foot.addText(source);
    srcTag.font = Font.regularMonospacedSystemFont(7.5);
    srcTag.textColor = new Color(PALETTE.textMuted);
  }
}

function buildMediumWidget(widget, data, source) {
  widget.setPadding(12, 14, 12, 14);

  // Top bar
  const top = widget.addStack();
  top.layoutHorizontally();
  top.centerAlignContent();

  const brand = top.addText(`QUESTOS // ${data.date.slice(5)}`);
  brand.font = Font.boldMonospacedSystemFont(9.5);
  brand.textColor = new Color(PALETTE.textSecondary);

  top.addSpacer(8);
  addModePill(top, data.contextMode, false);
  top.addSpacer();

  const statusText = top.addText(
    source === "LIVE" ? `M ${data.momentumScore}` : `${source} · M ${data.momentumScore}`
  );
  statusText.font = Font.boldMonospacedSystemFont(9.5);
  statusText.textColor = new Color(PALETTE.textPrimary);

  widget.addSpacer(7);
  addHairline(widget, PALETTE.rule);
  widget.addSpacer(8);

  // Two-column layout
  const body = widget.addStack();
  body.layoutHorizontally();
  body.topAlignContent();

  // Left Column: Next Block + Advance Reminder
  const left = body.addStack();
  left.layoutVertically();

  const nextEyebrow = left.addText(
    data.nextBlock
      ? `NEXT · ${formatBlockWindow(data.nextBlock)} [${data.nextBlock.anchored ? "ANCHOR" : "FLEX"}]`
      : "NEXT · OPEN WINDOW"
  );
  nextEyebrow.font = Font.boldMonospacedSystemFont(8.5);
  nextEyebrow.textColor = new Color(
    data.nextBlock ? PALETTE[data.nextBlock.pillar] || PALETTE.textSecondary : PALETTE.textMuted
  );
  nextEyebrow.lineLimit = 1;

  left.addSpacer(3);
  const nextTitle = left.addText(
    data.nextBlock ? data.nextBlock.title : "Use gap matcher for a 45m sprint"
  );
  nextTitle.font = Font.semiboldSystemFont(12.5);
  nextTitle.textColor = new Color(PALETTE.textPrimary);
  nextTitle.lineLimit = 2;

  left.addSpacer(6);

  if (data.activeReminders.length > 0) {
    const rem = data.activeReminders[0];
    const remBox = left.addStack();
    remBox.layoutHorizontally();
    remBox.centerAlignContent();
    remBox.backgroundColor = new Color(PALETTE.surface);
    remBox.cornerRadius = 4;
    remBox.borderWidth = 1;
    remBox.borderColor = new Color(PALETTE.commitments, 0.55);
    remBox.setPadding(3, 6, 3, 6);

    const remLabel = remBox.addText(
      `[${formatDayTag(rem.daysUntil)}] ${rem.title}${rem.startTime ? ` ${rem.startTime}` : ""}`
    );
    remLabel.font = Font.regularMonospacedSystemFont(8.5);
    remLabel.textColor = new Color(PALETTE.commitments);
    remLabel.lineLimit = 1;
  } else {
    const promptLine = left.addText(data.dailyPrompt.text);
    promptLine.font = Font.regularSystemFont(9.5);
    promptLine.textColor = new Color(PALETTE.philosophy);
    promptLine.lineLimit = 2;
  }

  body.addSpacer(12);

  // Right Column: Vestaboard Sunsets + 7d Heatmap
  const right = body.addStack();
  right.layoutVertically();

  const sunsetRow = right.addStack();
  sunsetRow.layoutHorizontally();
  sunsetRow.spacing = 4;
  for (let i = 0; i < Math.min(3, data.sunsets.length); i += 1) {
    addSplitFlapPill(sunsetRow, data.sunsets[i], true);
  }

  right.addSpacer(8);

  const heatHeader = right.addStack();
  heatHeader.layoutHorizontally();
  heatHeader.centerAlignContent();
  const hLabel = heatHeader.addText("7D MOMENTUM");
  hLabel.font = Font.boldMonospacedSystemFont(8);
  hLabel.textColor = new Color(PALETTE.textMuted);

  right.addSpacer(4);
  addHeatmapRow(right, data.heatmap7d, 13, 3);
}

function buildLargeWidget(widget, data, source) {
  widget.setPadding(16, 16, 16, 16);

  // Top Header
  const top = widget.addStack();
  top.layoutHorizontally();
  top.centerAlignContent();

  const title = top.addText(`QUESTOS // ${data.date}`);
  title.font = Font.boldMonospacedSystemFont(10.5);
  title.textColor = new Color(PALETTE.textSecondary);

  top.addSpacer();
  addModePill(top, data.contextMode, false);
  top.addSpacer(6);

  const syncTag = top.addText(source);
  syncTag.font = Font.regularMonospacedSystemFont(8.5);
  syncTag.textColor = new Color(source === "LIVE" ? PALETTE.vitality : PALETTE.textMuted);

  widget.addSpacer(10);
  addHairline(widget, PALETTE.rule);
  widget.addSpacer(10);

  // Next Timeline Block Card
  const blockCard = widget.addStack();
  blockCard.layoutVertically();
  blockCard.backgroundColor = new Color(PALETTE.surface);
  blockCard.cornerRadius = 6;
  blockCard.borderWidth = 1;
  blockCard.borderColor = new Color(PALETTE.ruleStrong);
  blockCard.setPadding(10, 11, 10, 11);

  const blockMetaRow = blockCard.addStack();
  blockMetaRow.layoutHorizontally();
  blockMetaRow.centerAlignContent();

  const blockWindow = blockMetaRow.addText(
    data.nextBlock ? `NEXT BLOCK · ${formatBlockWindow(data.nextBlock)}` : "TIMELINE · OPEN WINDOW"
  );
  blockWindow.font = Font.boldMonospacedSystemFont(9);
  blockWindow.textColor = new Color(
    data.nextBlock ? PALETTE[data.nextBlock.pillar] || PALETTE.textSecondary : PALETTE.textMuted
  );

  blockMetaRow.addSpacer();
  const lockTag = blockMetaRow.addText(
    data.nextBlock ? (data.nextBlock.anchored ? "ANCHORED" : "FLEX") : "READY"
  );
  lockTag.font = Font.boldMonospacedSystemFont(8.5);
  lockTag.textColor = new Color(PALETTE.textMuted);

  blockCard.addSpacer(4);
  const blockTitle = blockCard.addText(
    data.nextBlock ? data.nextBlock.title : "No upcoming block logged. Open QuestOS to capture."
  );
  blockTitle.font = Font.semiboldSystemFont(14);
  blockTitle.textColor = new Color(PALETTE.textPrimary);
  blockTitle.lineLimit = 2;

  widget.addSpacer(10);

  // Advance Reminders Section
  const remHeader = widget.addText("ADVANCE REMINDERS");
  remHeader.font = Font.boldMonospacedSystemFont(8.5);
  remHeader.textColor = new Color(PALETTE.textMuted);
  widget.addSpacer(4);

  if (data.activeReminders.length > 0) {
    const shown = data.activeReminders.slice(0, 2);
    for (let i = 0; i < shown.length; i += 1) {
      const rem = shown[i];
      const row = widget.addStack();
      row.layoutHorizontally();
      row.centerAlignContent();
      row.backgroundColor = new Color(PALETTE.surface);
      row.cornerRadius = 4;
      row.borderWidth = 1;
      row.borderColor = new Color(PALETTE.commitments, 0.45);
      row.setPadding(5, 8, 5, 8);

      const badge = row.addText(`[${formatDayTag(rem.daysUntil)}]`);
      badge.font = Font.boldMonospacedSystemFont(9);
      badge.textColor = new Color(PALETTE.commitments);

      row.addSpacer(6);
      const rText = row.addText(
        `${rem.title}${rem.startTime ? ` · ${rem.startTime}` : ""}`
      );
      rText.font = Font.mediumSystemFont(11);
      rText.textColor = new Color(PALETTE.textPrimary);
      rText.lineLimit = 1;
      row.addSpacer();

      if (i < shown.length - 1) widget.addSpacer(4);
    }
  } else {
    const none = widget.addText("No 48h advance alerts queued.");
    none.font = Font.regularMonospacedSystemFont(9.5);
    none.textColor = new Color(PALETTE.textMuted);
  }

  widget.addSpacer(10);

  // Vestaboard Hard Sunsets
  const sunHeader = widget.addText("VESTABOARD SUNSETS");
  sunHeader.font = Font.boldMonospacedSystemFont(8.5);
  sunHeader.textColor = new Color(PALETTE.textMuted);
  widget.addSpacer(5);

  const sunsetRow = widget.addStack();
  sunsetRow.layoutHorizontally();
  sunsetRow.spacing = 6;
  for (let i = 0; i < Math.min(3, data.sunsets.length); i += 1) {
    addSplitFlapPill(sunsetRow, data.sunsets[i], false);
  }
  sunsetRow.addSpacer();

  widget.addSpacer(10);

  // 7-Day HabitKit Monochrome Momentum + Linear Rule
  const momRow = widget.addStack();
  momRow.layoutHorizontally();
  momRow.centerAlignContent();
  const momLabel = momRow.addText("RESILIENT MOMENTUM (7D)");
  momLabel.font = Font.boldMonospacedSystemFont(8.5);
  momLabel.textColor = new Color(PALETTE.textMuted);
  momRow.addSpacer();
  const momVal = momRow.addText(`${data.momentumScore} / 100`);
  momVal.font = Font.boldMonospacedSystemFont(10);
  momVal.textColor = new Color(PALETTE.textPrimary);

  widget.addSpacer(5);
  addLinearMomentumBar(widget, data.momentumScore, 280);
  widget.addSpacer(6);
  addHeatmapRow(widget, data.heatmap7d, 16, 5);

  widget.addSpacer();
  addHairline(widget, PALETTE.rule);
  widget.addSpacer(7);

  // Stoic Daily Prompt Footer
  const quote = widget.addText(`"${data.dailyPrompt.text}"`);
  quote.font = Font.regularSystemFont(10.5);
  quote.textColor = new Color(PALETTE.philosophy);
  quote.lineLimit = 2;

  widget.addSpacer(2);
  const author = widget.addText(`-- ${data.dailyPrompt.author.toUpperCase()}`);
  author.font = Font.regularMonospacedSystemFont(8);
  author.textColor = new Color(PALETTE.textMuted);
}

function buildLockScreenRectangular(widget, data) {
  widget.setPadding(2, 2, 2, 2);

  const modeLabel = (MODE_META[data.contextMode] || MODE_META.normal).label;
  const line1 = widget.addText(`[${modeLabel}] M:${data.momentumScore}`);
  line1.font = Font.boldMonospacedSystemFont(10);
  line1.lineLimit = 1;

  widget.addSpacer(1);

  let middleText = "OPEN WINDOW";
  if (data.activeReminders.length > 0) {
    const rem = data.activeReminders[0];
    middleText = `!${formatDayTag(rem.daysUntil)} ${rem.title}`;
  } else if (data.nextBlock) {
    middleText = `${data.nextBlock.startTime || "NEXT"} ${data.nextBlock.title}`;
  }
  const line2 = widget.addText(middleText);
  line2.font = Font.semiboldSystemFont(11.5);
  line2.lineLimit = 1;

  widget.addSpacer(1);

  const ticker = data.sunsets
    .slice(0, 3)
    .map((s) => `${s.code.split(" ")[0]} ${s.daysRemaining}D`)
    .join(" · ");
  const line3 = widget.addText(ticker);
  line3.font = Font.regularMonospacedSystemFont(9.5);
  line3.textOpacity = 0.8;
  line3.lineLimit = 1;
}

function buildLockScreenInline(widget, data) {
  const lead = data.activeReminders.length > 0
    ? `[${formatDayTag(data.activeReminders[0].daysUntil)}] ${data.activeReminders[0].title}`
    : data.nextBlock
    ? `${data.nextBlock.startTime || "NEXT"} ${data.nextBlock.title}`
    : `M:${data.momentumScore}`;
  const text = widget.addText(lead);
  text.font = Font.regularMonospacedSystemFont(11);
  text.lineLimit = 1;
}

async function createWidget() {
  const baseUrl = resolveBaseUrl();
  const { data, source } = await fetchWidgetData(baseUrl);

  const widget = new ListWidget();
  const family =
    typeof config !== "undefined" && config && config.widgetFamily
      ? config.widgetFamily
      : "medium";

  const isLockScreen =
    family === "accessoryRectangular" ||
    family === "accessoryInline" ||
    family === "accessoryCircular";

  if (!isLockScreen) {
    widget.backgroundColor = new Color(PALETTE.bg);
  }

  widget.url = baseUrl || CONFIG.FALLBACK_APP_URL;
  widget.refreshAfterDate = new Date(Date.now() + CONFIG.REFRESH_MINUTES * 60 * 1000);

  if (family === "accessoryRectangular") {
    buildLockScreenRectangular(widget, data);
  } else if (family === "accessoryInline") {
    buildLockScreenInline(widget, data);
  } else if (family === "small") {
    buildSmallWidget(widget, data, source);
  } else if (family === "large") {
    buildLargeWidget(widget, data, source);
  } else {
    buildMediumWidget(widget, data, source);
  }

  return widget;
}

// Entrypoint guarded so `node --check` and Node tooling stay clean
if (typeof ListWidget !== "undefined") {
  (async () => {
    const widget = await createWidget();
    if (typeof config !== "undefined" && config.runsInWidget) {
      Script.setWidget(widget);
    } else {
      await widget.presentMedium();
    }
    Script.complete();
  })();
}

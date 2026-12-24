/**
 * QuestOS v1 — Pure Inline SVG Data Visualizations
 * Zero external charting libraries. Dark-first Obsidian & Warm Porcelain aware.
 */

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC_MAP[c]);

function polarToCartesian(cx, cy, r, angleDeg) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeArc(cx, cy, r, startAngle, endAngle) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? '0' : '1';
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

/**
 * Semi-circular Gentler-Streak / Sweet-Spot Pace Arc.
 * Left (-90..-32deg): Under-engaged
 * Center (-32..+40deg): Sweet Spot (sustainable green band)
 * Right (+40..+90deg): Overheating / Burnout Risk
 */
export function renderSweetSpotArc(readiness, consistencyScore = 75) {
  const cx = 140;
  const cy = 124;
  const r = 92;
  const score = Math.max(0, Math.min(100, Number(readiness?.paceScore ?? 50)));
  // Map 0..100 -> -90..+90 degrees
  const pointerAngle = -90 + (score / 100) * 180;
  const orb = polarToCartesian(cx, cy, r, pointerAngle);

  const zoneColor = readiness?.tier === 'red'
    ? '#F43F5E'
    : readiness?.paceZone === 'overheating'
      ? '#F59E0B'
      : readiness?.paceZone === 'under'
        ? '#6366F1'
        : '#10B981';

  return `<svg class="sweet-arc-svg" viewBox="0 0 280 148" role="img" aria-label="Readiness pace arc: ${esc(readiness?.paceZoneLabel || 'Sweet Spot')}, score ${score}">
    <defs>
      <filter id="arcGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="3.5" result="blur"/>
        <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    <!-- Base track -->
    <path d="${describeArc(cx, cy, r, -90, 90)}" fill="none" stroke="var(--track-muted)" stroke-width="14" stroke-linecap="round"/>
    <!-- Left zone: Under-engaged -->
    <path d="${describeArc(cx, cy, r, -90, -32)}" fill="none" stroke="#6366F1" stroke-opacity="0.34" stroke-width="14" stroke-linecap="round"/>
    <!-- Center zone: Sweet Spot -->
    <path d="${describeArc(cx, cy, r, -28, 36)}" fill="none" stroke="#10B981" stroke-opacity="0.9" stroke-width="14" stroke-linecap="round" filter="url(#arcGlow)"/>
    <!-- Right zone: Overheating -->
    <path d="${describeArc(cx, cy, r, 40, 90)}" fill="none" stroke="#F43F5E" stroke-opacity="0.45" stroke-width="14" stroke-linecap="round"/>

    <!-- Indicator orb -->
    <circle cx="${orb.x.toFixed(2)}" cy="${orb.y.toFixed(2)}" r="11" fill="${zoneColor}" fill-opacity="0.28"/>
    <circle cx="${orb.x.toFixed(2)}" cy="${orb.y.toFixed(2)}" r="6.5" fill="#FFFFFF" stroke="${zoneColor}" stroke-width="3"/>

    <!-- Center numeric readout -->
    <text x="${cx}" y="90" text-anchor="middle" class="arc-kicker">${esc(String(readiness?.paceZoneLabel || 'SWEET SPOT').toUpperCase())}</text>
    <text x="${cx}" y="118" text-anchor="middle" class="arc-value">${Math.round(consistencyScore)}%</text>
    <text x="${cx}" y="135" text-anchor="middle" class="arc-sub">7d Consistency</text>

    <!-- Band labels -->
    <text x="26" y="140" text-anchor="start" class="arc-band-lbl">Under</text>
    <text x="254" y="140" text-anchor="end" class="arc-band-lbl">Overheat</text>
  </svg>`;
}

/**
 * Concentric glowing SVG Pillar Rings for the 5 signature pillars.
 */
export function renderPillarRings(pillarStats = [], size = 126) {
  const cx = size / 2;
  const cy = size / 2;
  const baseR = size * 0.44;
  const step = 8.5;
  const strokeW = 5.5;

  const rings = pillarStats.slice(0, 5).map((p, idx) => {
    const r = baseR - idx * step;
    const circ = 2 * Math.PI * r;
    const pct = Math.max(0.04, Math.min(1, (Number(p.pct) || 0) / 100));
    const dashOffset = circ * (1 - pct);
    const color = p.accentDark || '#10B981';
    return `
      <circle cx="${cx}" cy="${cy}" r="${r.toFixed(2)}" fill="none" stroke="${color}" stroke-opacity="0.16" stroke-width="${strokeW}"/>
      <circle cx="${cx}" cy="${cy}" r="${r.toFixed(2)}" fill="none" stroke="${color}" stroke-width="${strokeW}"
        stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${dashOffset.toFixed(2)}"
        transform="rotate(-90 ${cx} ${cy})"/>
    `;
  }).join('');

  return `<svg class="pillar-rings-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="Five concentric pillar progress rings">
    ${rings}
  </svg>`;
}

/**
 * 7d / 30d Mental Health & Burnout Readiness Trendline SVG.
 */
export function renderReadinessTrendSVG(series = []) {
  const w = 360;
  const h = 152;
  const padL = 26;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const plotW = w - padL - padR;
  const plotH = h - padT - padB;

  const withData = series.map((p, i) => ({ ...p, i })).filter((p) => p.hasData && p.readinessScore !== null);
  if (withData.length === 0) {
    return `<div class="chart-empty">Log a daily pulse to see your readiness trendline.</div>`;
  }

  const xOf = (idx) => padL + (series.length <= 1 ? plotW / 2 : (idx / (series.length - 1)) * plotW);
  const yOf = (val) => padT + (1 - Math.max(0, Math.min(100, val)) / 100) * plotH;

  const linePts = withData.map((p) => `${xOf(p.i).toFixed(1)},${yOf(p.readinessScore).toFixed(1)}`).join(' ');
  const firstX = xOf(withData[0].i).toFixed(1);
  const lastX = xOf(withData[withData.length - 1].i).toFixed(1);
  const baseY = (padT + plotH).toFixed(1);
  const areaPath = `M ${firstX},${baseY} L ${linePts.split(' ').join(' L ')} L ${lastX},${baseY} Z`;

  const tierColor = (tier) => (tier === 'red' ? '#F43F5E' : tier === 'amber' ? '#F59E0B' : '#10B981');

  const gridLines = [25, 50, 75].map((v) => {
    const y = yOf(v).toFixed(1);
    return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--border)" stroke-dasharray="3 4" stroke-width="1"/>
      <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" class="svg-axis">${v}</text>`;
  }).join('');

  const dots = withData.map((p) => {
    const showDot = series.length <= 14 || p.tier === 'red' || p.i === series.length - 1 || p.i % 4 === 0;
    if (!showDot) return '';
    return `<circle cx="${xOf(p.i).toFixed(1)}" cy="${yOf(p.readinessScore).toFixed(1)}" r="4" fill="${tierColor(p.tier)}" stroke="var(--surface)" stroke-width="2">
      <title>${esc(p.label)}: ${p.readinessScore} (${esc(p.tier)})</title>
    </circle>`;
  }).join('');

  const labelStep = series.length <= 7 ? 1 : Math.ceil(series.length / 6);
  const xLabels = series.map((p, i) => {
    if (i % labelStep !== 0 && i !== series.length - 1) return '';
    return `<text x="${xOf(i).toFixed(1)}" y="${h - 7}" text-anchor="middle" class="svg-axis">${esc(p.label)}</text>`;
  }).join('');

  return `<svg class="trend-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Readiness trendline">
    <defs>
      <linearGradient id="trendArea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#10B981" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#10B981" stop-opacity="0.01"/>
      </linearGradient>
    </defs>
    ${gridLines}
    <path d="${areaPath}" fill="url(#trendArea)"/>
    <polyline points="${linePts}" fill="none" stroke="#10B981" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    ${dots}
    ${xLabels}
  </svg>`;
}

/**
 * 5-Axis SVG Pentagon Pillar Balance Radar Chart.
 */
export function renderPillarBalanceRadarSVG(scores = []) {
  const cx = 150;
  const cy = 128;
  const maxR = 82;
  const n = Math.max(3, scores.length || 5);

  const rings = [0.33, 0.66, 1].map((frac) => {
    const pts = [];
    for (let i = 0; i < n; i += 1) {
      const ang = (360 / n) * i;
      const p = polarToCartesian(cx, cy, maxR * frac, ang);
      pts.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="none" stroke="var(--border-strong)" stroke-opacity="${frac === 1 ? '0.9' : '0.45'}" stroke-width="1"/>`;
  }).join('');

  const axes = scores.map((s, i) => {
    const ang = (360 / n) * i;
    const outer = polarToCartesian(cx, cy, maxR, ang);
    const lblPos = polarToCartesian(cx, cy, maxR + 24, ang);
    const anchor = lblPos.x < cx - 12 ? 'end' : lblPos.x > cx + 12 ? 'start' : 'middle';
    return `<line x1="${cx}" y1="${cy}" x2="${outer.x.toFixed(1)}" y2="${outer.y.toFixed(1)}" stroke="var(--border)" stroke-width="1"/>
      <text x="${lblPos.x.toFixed(1)}" y="${(lblPos.y + 4).toFixed(1)}" text-anchor="${anchor}" class="radar-label">${esc(s.shortName)}</text>`;
  }).join('');

  const polyPts = scores.map((s, i) => {
    const ang = (360 / n) * i;
    const frac = Math.max(0.12, Math.min(1, (Number(s.pct) || 0) / 100));
    const p = polarToCartesian(cx, cy, maxR * frac, ang);
    return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
  }).join(' ');

  const vertexDots = scores.map((s, i) => {
    const ang = (360 / n) * i;
    const frac = Math.max(0.12, Math.min(1, (Number(s.pct) || 0) / 100));
    const p = polarToCartesian(cx, cy, maxR * frac, ang);
    return `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.2" fill="${esc(s.accentDark || '#10B981')}" stroke="var(--surface)" stroke-width="1.8">
      <title>${esc(s.name)}: ${s.pct}%</title>
    </circle>`;
  }).join('');

  return `<svg class="radar-svg" viewBox="0 0 300 256" role="img" aria-label="Pillar balance radar chart">
    ${rings}
    ${axes}
    <polygon points="${polyPts}" fill="rgba(99,102,241,0.22)" stroke="#818CF8" stroke-width="2" stroke-linejoin="round"/>
    ${vertexDots}
  </svg>`;
}

/**
 * Horizontal tactile Time-of-Day Efficiency bars with slip chips.
 */
export function renderTimeSlotBarsHTML(slots = []) {
  return `<div class="slot-bars">${slots.map((s) => {
    const barColor = s.pct >= 75 ? '#10B981' : s.pct >= 45 ? '#F59E0B' : '#F43F5E';
    const slipChip = s.slipped > 0
      ? `<span class="slip-count-pill">${s.slipped} slip${s.slipped === 1 ? '' : 's'}</span>`
      : '';
    return `<div class="slot-bar-row">
      <div class="slot-bar-head">
        <span class="slot-bar-label">${esc(s.label)}</span>
        <span class="slot-bar-meta">${slipChip}<strong>${s.total > 0 ? `${s.pct}%` : '—'}</strong></span>
      </div>
      <div class="slot-bar-track">
        <span class="slot-bar-fill" style="width:${s.total > 0 ? Math.max(4, s.pct) : 0}%;background:${barColor};"></span>
      </div>
    </div>`;
  }).join('')}</div>`;
}

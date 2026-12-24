/**
 * QuestOS v4 — Crisp 1.5px Monochrome SVG Icon Set ("Living Sanctuary")
 * Golden-Hour Amber × Oxblood × Liquid Glass aesthetic.
 * ZERO emojis. ZERO cheesy neon badges.
 */

const PATHS = {
  // 5-Tab Navigation
  today: '<rect x="3.5" y="4.5" width="17" height="16" rx="2"/><path d="M3.5 9.5h17M8.5 2.5v3.5M15.5 2.5v3.5M8 14h8M8 17.2h5"/>',
  focus: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/><rect x="10.2" y="10.2" width="3.6" height="3.6" rx="0.6" fill="currentColor" stroke="none"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/>',
  rings: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="36 12"/><circle cx="12" cy="12" r="4.8" stroke-dasharray="20 8"/>',
  sliders: '<path d="M4 7.5h16M4 16.5h16"/><circle cx="9" cy="7.5" r="2.2" fill="currentColor" stroke="none"/><circle cx="15" cy="16.5" r="2.2" fill="currentColor" stroke="none"/>',
  journal: '<path d="M5 4.5A2 2 0 0 1 7 2.5h12v17H7a2 2 0 0 0-2 2v-17z"/><path d="M5 19.5A2 2 0 0 1 7 17.5h12M9.5 7.5h6M9.5 11.2h6M9.5 14.5h3.5"/>',
  arcs: '<rect x="3" y="4.5" width="18" height="15" rx="1.8"/><path d="M3 12h18M9 4.5v15M15 4.5v15"/>',
  system: '<path d="M4 7h16M4 12h16M4 17h16"/><rect x="7" y="5" width="3.2" height="4" rx="0.8" fill="currentColor" stroke="none"/><rect x="13.8" y="10" width="3.2" height="4" rx="0.8" fill="currentColor" stroke="none"/><rect x="9" y="15" width="3.2" height="4" rx="0.8" fill="currentColor" stroke="none"/>',

  // v4 Domain & Navigation Icons
  dumbbell: '<path d="M6.5 6.5v11M17.5 6.5v11M3 9v6M21 9v6M6.5 12h11"/>',
  graph: '<circle cx="12" cy="5.5" r="2.3"/><circle cx="6" cy="18" r="2.3"/><circle cx="18" cy="18" r="2.3"/><path d="M10.6 7.5L7.2 15.8M13.4 7.5l3.4 8.3M8.4 18h7.2"/>',
  briefcase: '<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M8.5 7V5.2A1.7 1.7 0 0 1 10.2 3.5h3.6a1.7 1.7 0 0 1 1.7 1.7V7M3.5 12.5h17"/>',
  book: '<path d="M2.5 4.5h5.8A3.7 3.7 0 0 1 12 8.2V19a3 3 0 0 0-3-3H2.5V4.5z"/><path d="M21.5 4.5h-5.8A3.7 3.7 0 0 0 12 8.2V19a3 3 0 0 1 3-3h6.5V4.5z"/>',
  tree: '<path d="M12 21v-7.5M12 13.5L8.5 10.5M12 12l3.5-2.5"/><path d="M12 3.5c-3.8 0-6.5 2.4-6.5 5.4 0 2.3 1.5 4.1 3.7 4.8.9.3 1.9.4 2.8.4s1.9-.1 2.8-.4c2.2-.7 3.7-2.5 3.7-4.8 0-3-2.7-5.4-6.5-5.4z"/>',
  'chevron-left': '<path d="M14.5 6L8.5 12l6 6"/>',
  'eye-off': '<path d="M9.9 5.2A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16.8 16.8 0 0 1-3.1 4.1M6.6 6.6C4.1 8.4 2.5 12 2.5 12s3.5 7 9.5 7a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2M3.5 3.5l17 17"/>',
  zap: '<polygon points="13 2.5 3.5 13.5 11.8 13.5 10.8 21.5 20.5 10.5 12.2 10.5 13 2.5"/>',
  // v5 Farmhouse Sanctuary Icons
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9v10.5h13V9"/><rect x="9.5" y="13.5" width="5" height="6"/>',
  droplet: '<path d="M12 3.2c0 0-6 6.4-6 10.6a6 6 0 0 0 12 0c0-4.2-6-10.6-6-10.6z"/>',
  heart: '<path d="M12 20.2s-7.2-4.4-7.2-10.1A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.2 3.3c0 5.7-7.2 10.1-7.2 10.1z"/>',
  wheat: '<path d="M12 21V7"/><path d="M12 9c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 9c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 13.5c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 13.5c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z"/>',
  barn: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5 9.8V20h14V9.8"/><path d="M8.5 20v-6.5h7V20M8.5 13.5l7 6.5M15.5 13.5l-7 6.5"/>',
  'panel-right': '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 4.5v15"/>',

  // Controls & Actions
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M17.5 6.5L6.5 17.5M6.5 6.5l11 11"/>',
  check: '<path d="M19.5 6.5L9.5 16.5 4.5 11.5"/>',
  'check-square': '<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 12.2l2.3 2.3 4.8-4.8"/>',
  play: '<polygon points="7.5 5 18.5 12 7.5 19 7.5 5"/>',
  pause: '<rect x="6.5" y="5" width="3.5" height="14" rx="0.8"/><rect x="14" y="5" width="3.5" height="14" rx="0.8"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  rotate: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 8.8"/><path d="M4.5 4.5v4.3h4.3"/>',
  refresh: '<path d="M19.5 11a7.5 7.5 0 1 0-2.2 5.3"/><path d="M19.5 4.8V11h-6.2"/>',
  undo: '<path d="M8.5 13.5L4 9l4.5-4.5"/><path d="M4 9h10.5a5.2 5.2 0 0 1 0 10.4H11"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="1.8"/><path d="M5 15H4a1.8 1.8 0 0 1-1.8-1.8V4.8A1.8 1.8 0 0 1 4 3h8.4A1.8 1.8 0 0 1 14.2 4.8V6"/>',
  download: '<path d="M12 4v11m0 0l-4-4m4 4l4-4"/><path d="M4.5 17v1.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V17"/>',
  upload: '<path d="M12 15V4m0 0L8 8m4-4l4 4"/><path d="M4.5 17v1.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V17"/>',
  trash: '<path d="M4.5 6.5h15M9.5 6.5V4.8A1.3 1.3 0 0 1 10.8 3.5h2.4a1.3 1.3 0 0 1 1.3 1.3v1.7M6.5 6.5l.8 12.2a1.5 1.5 0 0 0 1.5 1.3h6.4a1.5 1.5 0 0 0 1.5-1.3l.8-12.2"/>',
  edit: '<path d="M4 20h4L18.5 9.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 8.5l2 2"/>',
  send: '<path d="M4 12h15M13.5 6.5L19 12l-5.5 5.5"/>',

  // Theme & Audio
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>',
  moon: '<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.8 7.8 0 1 0 10 10z"/>',
  volume: '<path d="M11 5.5L6.2 9.2H3.5v5.6h2.7L11 18.5V5.5z"/><path d="M15.2 8.8a4.8 4.8 0 0 1 0 6.4M18.2 6a8.5 8.5 0 0 1 0 12"/>',
  'volume-off': '<path d="M11 5.5L6.2 9.2H3.5v5.6h2.7L11 18.5V5.5z"/><path d="M15.8 9.2l4.8 5.6M20.6 9.2l-4.8 5.6"/>',

  // Domain & Features
  camera: '<path d="M3.5 8.5A2 2 0 0 1 5.5 6.5h2.2l1.4-2h5.8l1.4 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9z"/><rect x="9.2" y="10.2" width="5.6" height="5.6" rx="2.8"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M4 16.5l4.8-4.8 3.6 3.6 2.8-2.8 4.8 4.8"/><rect x="14.5" y="8" width="2.2" height="2.2" rx="0.5" fill="currentColor" stroke="none"/>',
  lock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 14.5v2.5"/>',
  unlock: '<rect x="5" y="11" width="14" height="9.5" rx="2"/><path d="M8 11V8a4 4 0 0 1 7.6-1.6"/><path d="M12 14.5v2.5"/>',
  clock: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M12 7.5v5l3.2 2"/>',
  bell: '<path d="M6.5 10a5.5 5.5 0 0 1 11 0v4.2l1.5 2H5l1.5-2V10z"/><path d="M9.8 18.5a2.4 2.4 0 0 0 4.4 0"/>',
  detour: '<path d="M6 19V7.5A2.5 2.5 0 0 1 8.5 5H18"/><path d="M14.5 2.5L18 5l-3.5 2.5"/><path d="M6 13h6.5a2.5 2.5 0 0 1 2.5 2.5V19"/><path d="M12.5 16.5L15 19l2.5-2.5"/>',
  shield: '<path d="M12 3l7.2 2.8v5.5c0 4.6-3 8.1-7.2 9.7-4.2-1.6-7.2-5.1-7.2-9.7V5.8L12 3z"/>',
  'shield-check': '<path d="M12 3l7.2 2.8v5.5c0 4.6-3 8.1-7.2 9.7-4.2-1.6-7.2-5.1-7.2-9.7V5.8L12 3z"/><path d="M8.8 12l2.1 2.1 4.3-4.3"/>',
  sos: '<path d="M12 3.8L20.8 19.2H3.2L12 3.8z"/><path d="M12 9.5v4.4"/><rect x="11.2" y="15.8" width="1.6" height="1.6" fill="currentColor" stroke="none"/>',
  bolt: '<path d="M13 2.5L4.8 13.5H12l-1 8 8.2-11H12l1-8z"/>',
  compass: '<polygon points="12 3 19.5 12 12 21 4.5 12"/><path d="M9.5 14.5l1.5-4 4-1.5-1.5 4-4 1.5z"/>',
  scale: '<path d="M12 4v16M6 20h12M4.5 8h15"/><path d="M4.5 8l-2 5h4l-2-5zM19.5 8l-2 5h4l-2-5z"/>',
  feather: '<path d="M19.5 4.5c-4.5 0-9.5 3.5-12.2 8.5L5 19l6-2.3c5-2.7 8.5-7.7 8.5-12.2z"/><path d="M5 19l8.5-8.5"/>',
  doc: '<path d="M6.5 3h8l4 4v14h-12V3z"/><path d="M14.5 3v4h4M9.5 11.5h5.5M9.5 15h5.5M9.5 18h3.2"/>',
  calendar: '<rect x="3.5" y="4.5" width="17" height="16" rx="2"/><path d="M3.5 9.5h17M8 2.5v3.5M16 2.5v3.5"/>',
  terminal: '<path d="M5 7.5l4.8 4.5L5 16.5M12 16.5h7"/>',
  smartphone: '<rect x="6.5" y="2.8" width="11" height="18.4" rx="2.2"/><path d="M10.5 18h3"/>',
  shortcut: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><path d="M16.5 13v7M13 16.5h7"/>',
  link: '<path d="M10 13.5a4.2 4.2 0 0 0 6 0l2.5-2.5a4.2 4.2 0 0 0-6-6L11 6.5"/><path d="M14 10.5a4.2 4.2 0 0 0-6 0L5.5 13a4.2 4.2 0 0 0 6 6L13 17.5"/>',
  'external-link': '<path d="M14 4.5h5.5V10M19.5 4.5L11 13"/><path d="M18 14v4a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18V7.5A1.5 1.5 0 0 1 5.5 6H10"/>',
  flag: '<path d="M5.5 20.5V4M5.5 4h11l-2 4 2 4h-11"/>',
  'chevron-right': '<path d="M9.5 6L15.5 12l-6 6"/>',
  'chevron-down': '<path d="M6 9.5L12 15.5l6-6"/>',
  'arrow-right': '<path d="M5 12h14M13.5 6.5L19 12l-5.5 5.5"/>',
  layers: '<polygon points="12 4 20 8.5 12 13 4 8.5"/><path d="M4 12.5L12 17l8-4.5M4 16.5L12 21l8-4.5"/>',
  pulse: '<path d="M3 12h4l2.2-5.5 3.6 11L15 12h6"/>',
  eye: '<path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z"/><rect x="10.2" y="10.2" width="3.6" height="3.6" rx="1.8"/>',
  sparkles: '<path d="M12 3.5l1.4 5.1L18.5 10l-5.1 1.4L12 16.5l-1.4-5.1L5.5 10l5.1-1.4L12 3.5z"/><path d="M18.5 16l.6 2 2 .6-2 .6-.6 2-.6-2-2-.6 2-.6.6-2z"/>',
  cloud: '<path d="M6.8 18.5h10.8a3.8 3.8 0 0 0 .6-7.5A5.5 5.5 0 0 0 7.6 9.5a4.2 4.2 0 0 0-.8 9z"/>',
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1"/><rect x="13.5" y="3.5" width="7" height="7" rx="1"/><rect x="3.5" y="13.5" width="7" height="7" rx="1"/><rect x="13.5" y="13.5" width="7" height="7" rx="1"/>',
  home: '<path d="M3 10.5L12 3l9 7.5"/><path d="M5.5 9v10.5h13V9"/><rect x="9.5" y="13.5" width="5" height="6"/>',
  droplet: '<path d="M12 3.2c0 0-6 6.4-6 10.6a6 6 0 0 0 12 0c0-4.2-6-10.6-6-10.6z"/>',
  heart: '<path d="M12 20.2s-7.2-4.4-7.2-10.1A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.2 3.3c0 5.7-7.2 10.1-7.2 10.1z"/>',
  wheat: '<path d="M12 21V7"/><path d="M12 9c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 9c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4zM12 13.5c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4zM12 13.5c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4z"/>',
  barn: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5 9.8V20h14V9.8"/><path d="M8.5 20v-6.5h7V20M8.5 13.5l7 6.5M15.5 13.5l-7 6.5"/>',
  'panel-right': '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M14.5 4.5v15"/>',
};

export function icon(name, size = 16, className = '') {
  const body = PATHS[name] || PATHS.sparkles;
  const cls = className ? ` class="icon icon-${name} ${className}"` : ` class="icon icon-${name}"`;
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

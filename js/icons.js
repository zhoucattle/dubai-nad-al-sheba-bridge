// Thin-line SVG icon set for the V7 control deck (24x24 grid, stroke = currentColor).
const svg = (body) =>
  `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  // camera presets
  aerial: svg('<path d="M3 17c3-6 6-9 9-9s6 3 9 9"/><path d="M8.5 17c1.2-3 2.3-4.5 3.5-4.5s2.3 1.5 3.5 4.5"/><path d="M2 17h20"/><path d="M12 3v2.5M12 3l-1.6 1.6M12 3l1.6 1.6"/>'),
  drive: svg('<path d="M5 15l1.6-4.8A2 2 0 0 1 8.5 9h7a2 2 0 0 1 1.9 1.2L19 15"/><rect x="3.5" y="15" width="17" height="3.5" rx="1.2"/><path d="M6.5 18.5V20M17.5 18.5V20"/><circle cx="7.5" cy="16.7" r=".6"/><circle cx="16.5" cy="16.7" r=".6"/>'),
  ride: svg('<circle cx="6" cy="16" r="3.4"/><circle cx="18" cy="16" r="3.4"/><path d="M6 16l3.6-6.5h5.2L18 16M9.6 9.5L12 16h2.6M14 6.5h2.2"/>'),
  walk: svg('<circle cx="13" cy="4.5" r="1.6"/><path d="M11 21l2-6-2.6-2.5.9-4.5 3 2.6 2.6 1"/><path d="M9.8 13l-1.8 3.5-2.5 1"/><path d="M11.3 8.5L8.5 10l-1 3"/>'),
  skyline: svg('<path d="M3 21h18"/><path d="M5 21v-7h3v7M10 21V9l2-1.5L14 9v12M16 21v-9h3v9"/><path d="M12 7.5V3"/>'),
  masterplan: svg('<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>'),
  highway: svg('<path d="M9 3L5 21M15 3l4 18"/><path d="M12 4v2.5M12 10v3M12 16.5V20"/>'),
  mashrabiya: svg('<rect x="4" y="4" width="16" height="16" rx="1.5"/><path d="M12 4l4 4-4 4-4-4zM12 12l4 4-4 4-4-4zM4 12l4-4M20 12l-4-4M4 12l4 4M20 12l-4 4"/>'),
  west_view: svg('<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5L9 12l6.5 3.5"/><path d="M9 12h-4"/>'),
  east_view: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 8.5L15 12l-6.5 3.5"/><path d="M15 12h4"/>'),
  east_plaza: svg('<path d="M3 20h18M5 20v-3h14v3M7 17v-3h10v3M9 14v-3h6v3"/><circle cx="18.5" cy="5.5" r="2"/>'),
  dxbike: svg('<path d="M3 13a9 9 0 0 1 18 0"/><path d="M3 13h18v2H3z"/><circle cx="8" cy="18.5" r="2"/><circle cx="16" cy="18.5" r="2"/><path d="M8 18.5l2.5-3.5h3L16 18.5"/>'),
  // moods
  night: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><path d="M16.5 3.5l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/>'),
  sunset: svg('<path d="M3 18h18M6 21h12"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 6v3M4.9 10.9l1.8 1.3M19.1 10.9l-1.8 1.3"/>'),
  sunrise: svg('<path d="M3 18h18M6 21h12"/><path d="M7 18a5 5 0 0 1 10 0"/><path d="M12 9V3M9.5 5.5L12 3l2.5 2.5"/>'),
  maquette: svg('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12L4 7.5M12 12v9"/>'),
  // top actions
  specs: svg('<path d="M3 17L17 3l4 4L7 21H3z"/><path d="M13 7l1.5 1.5M10 10l1.5 1.5M7 13l1.5 1.5"/>'),
  dim: svg('<path d="M4 12h16M4 9v6M20 9v6"/><path d="M7.5 9.5L4 12l3.5 2.5M16.5 9.5L20 12l-3.5 2.5"/>'),
  gallery: svg('<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-7 8"/>'),
  hotspots: svg('<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/>'),
  orbit: svg('<ellipse cx="12" cy="12" rx="9.5" ry="4"/><path d="M12 8.5v7"/><circle cx="12" cy="12" r="1.3"/><path d="M19.6 9.4l1.6-1.1.3 1.9"/>'),
  music: svg('<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>'),
  globe: svg('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.8 3.8 5.8 3.8 9s-1.2 6.2-3.8 9c-2.6-2.8-3.8-5.8-3.8-9S9.4 5.8 12 3z"/>')
};

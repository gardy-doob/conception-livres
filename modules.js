/* moodbook — modules du livre de voyage : tampons, billet, météo, chiffres, stickers, sommaire, lieux, cartes.
   Repris du POC « livre de voyage » (mêmes rendus, mêmes thèmes). Les cartes utilisent MapLibre et les tuiles OpenFreeMap. */
(function(){
'use strict';
const THEMES = {
  pastel: { name: 'Pastel', page: '#ffffff', ink: '#24304a', muted: '#6b7290', accent: '#d9473b', accent2: '#4f6bb5',
    tfont: "'Bebas Neue',sans-serif", tw: 400, ttr: 'uppercase', tls: '0.02em',
    land: '#f3b6a6', outside: '#b9c8ec', tex: ['dots', '#93a8db'], water: '#b9c8ec', park: '#f7cbbe', building: '#eea795', buildingLine: '#e79a87',
    road: '#fde9e2', roadMajor: '#fff6f2', rail: '#e79a87', label: '#7a3b30', halo: '#f3b6a6', outline: '#e2806c', outlineW: 2.2, route: '#24304a' },
  menthe: { name: 'Menthe', page: '#ffffff', ink: '#33433f', muted: '#6c8580', accent: '#e7806b', accent2: '#2f7d6b',
    tfont: "'Inter',sans-serif", tw: 800, ttr: 'uppercase', tls: '0.04em',
    land: '#d3e6df', outside: '#ffffff', tex: ['none'], water: '#ffffff', park: '#2f7d6b', building: '#c4ddd4', buildingLine: '#b6d3c9',
    road: '#ffffff', roadMajor: '#ffffff', rail: '#a9c8be', label: '#3e6a60', halo: '#d3e6df', outline: '#2f7d6b', outlineW: 2.6, route: '#e7806b' },
  encre: { name: 'Encre bleue', page: '#ffffff', ink: '#24479a', muted: '#5a6fa8', accent: '#e5533f', accent2: '#24479a',
    tfont: "'Fraunces',serif", tw: 700, ttr: 'none', tls: '-0.01em',
    land: '#f2efe7', outside: '#e4dfd2', tex: ['hatch', '#cfc8b7'], water: '#cad8f0', park: '#e2e7ef', building: '#e9e5db', buildingLine: '#d6d0c2',
    road: '#5a7cc4', roadMajor: '#24479a', rail: '#24479a', label: '#24479a', halo: '#f2efe7', outline: '#24479a', outlineW: 1.8, roadScale: 0.55, route: '#e5533f' },
  rose: { name: 'Rose', page: '#ffffff', ink: '#2b2b33', muted: '#7a7480', accent: '#3f6fd6', accent2: '#e2683c',
    tfont: "'Fraunces',serif", tw: 700, ttr: 'none', tls: '-0.01em',
    land: '#f5bfd3', outside: '#f7f2ea', tex: ['dots', '#ecc9d6'], water: '#a8cbe9', park: '#8fcaa3', building: '#f0abc5', buildingLine: '#e99bb8',
    road: '#ffffff', roadMajor: '#ffffff', rail: '#d98aa8', label: '#7d2f50', halo: '#f5bfd3', outline: '#d9779c', outlineW: 2, route: '#3f6fd6' },
  indigo: { name: 'Indigo', page: '#ffffff', ink: '#2a2f86', muted: '#6e72a8', accent: '#f2a024', accent2: '#2a2f86',
    tfont: "'Fraunces',serif", tw: 600, ttr: 'none', tls: '-0.01em',
    land: '#353b9e', outside: '#f3f1ec', tex: ['dots', '#e2ddd0'], water: '#e9ecfb', park: '#2e3490', building: '#3b42a8', buildingLine: '#4249b0',
    road: '#5a61c2', roadMajor: '#8a90e0', rail: '#7a80d6', label: '#e4e6ff', halo: '#353b9e', outline: '#353b9e', outlineW: 3, route: '#f2a024' },
  carnet: { name: 'Carnet', page: '#ffffff', ink: '#22262d', muted: '#6f6a60', accent: '#b9532f', accent2: '#1f3a5f',
    tfont: "'Fraunces',serif", tw: 700, ttr: 'none', tls: '-0.01em',
    land: '#f3ecdf', outside: '#e9dfcb', tex: ['hatch', '#d6c7a9'], water: '#a9cdd8', park: '#cfd9a9', building: '#e3d3b6', buildingLine: '#d4c09c',
    road: '#fffaf2', roadMajor: '#fffaf2', roadCase: '#d6c6a6', rail: '#b9ab90', label: '#5c5547', halo: '#f3ecdf', outline: '#9b8b6c', outlineW: 1.6, route: '#b9532f' },
};
const ST=(function(){
// Stickers en français : style « die-cut » (contour blanc épais), couleurs vives.
// Tous dessinés en SVG ici ; le générateur `textSticker` permet aussi à l'utilisatrice d'en créer.

const OUT = 'stroke="#fff" stroke-width="14" stroke-linejoin="round"';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FONTS = { bebas: "'Bebas Neue',sans-serif", fredoka: "'Fredoka',sans-serif", script: "'Pacifico',cursive", serif: "'Fraunces',serif" };

function shapePath(shape, W, H) {
  switch (shape) {
    case 'pill': return `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="${(H - 20) / 2}"/>`;
    case 'rect': return `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="14"/>`;
    case 'ellipse': return `<ellipse cx="${W / 2}" cy="${H / 2}" rx="${W / 2 - 10}" ry="${H / 2 - 10}"/>`;
    case 'circle': return `<circle cx="${W / 2}" cy="${H / 2}" r="${Math.min(W, H) / 2 - 10}"/>`;
    case 'arch': return `<path d="M10 ${H - 10}V${W / 2} A${W / 2 - 10} ${W / 2 - 10} 0 0 1 ${W - 10} ${W / 2}V${H - 10}Z"/>`;
    case 'burst': { let d = ''; const n = 14, cx = W / 2, cy = H / 2; for (let i = 0; i < n * 2; i++) { const a = Math.PI * i / n, r = i % 2 ? .78 : 1; d += (i ? 'L' : 'M') + (cx + Math.cos(a) * (W / 2 - 10) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * (H / 2 - 10) * r).toFixed(1); } return `<path d="${d}Z"/>`; }
    case 'flower': { let d = ''; const n = 10, cx = W / 2, cy = H / 2; for (let i = 0; i <= 120; i++) { const a = Math.PI * 2 * i / 120, r = (Math.min(W, H) / 2 - 12) * (0.9 + 0.1 * Math.cos(a * n)); d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); } return `<path d="${d}Z"/>`; }
    case 'cloud': { const r = H / 3.2; return `<path d="M${r + 10} ${H - 12}a${r} ${r} 0 0 1 0-${r * 1.6} a${r * 1.1} ${r * 1.1} 0 0 1 ${W * .3} -${r * .7} a${r * 1.2} ${r * 1.2} 0 0 1 ${W * .36} ${r * .2} a${r} ${r} 0 0 1 ${W * .14} ${r * 1.4} a${r * .9} ${r * .9} 0 0 1 -${r * .2} ${r * .7}Z" />`; }
    case 'ticket': return `<path d="M10 10H${W - 10}V${H / 2 - 14}a14 14 0 0 0 0 28V${H - 10}H10V${H / 2 + 14}a14 14 0 0 0 0-28Z"/>`;
    case 'bubble': return `<path d="M24 10H${W - 24}a14 14 0 0 1 14 14V${H - 44}a14 14 0 0 1 -14 14H70l-26 22 4-22H24a14 14 0 0 1 -14-14V24a14 14 0 0 1 14-14Z"/>`;
    case 'heart': return `<path d="M${W / 2} ${H - 14}C${W * .1} ${H * .62} 8 ${H * .38} 12 ${H * .26}C20 6 ${W * .42} 8 ${W / 2} ${H * .3}C${W * .58} 8 ${W - 20} 6 ${W - 12} ${H * .26}C${W - 8} ${H * .38} ${W * .9} ${H * .62} ${W / 2} ${H - 14}Z"/>`;
    case 'star': { let d = ''; const cx = W / 2, cy = H / 2 + 6; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + Math.PI * i / 5, r = (i % 2 ? .45 : 1) * (Math.min(W, H) / 2 - 10); d += (i ? 'L' : 'M') + (cx + Math.cos(a) * r).toFixed(1) + ' ' + (cy + Math.sin(a) * r).toFixed(1); } return `<path d="${d}Z" stroke-linejoin="round"/>`; }
    case 'banner': return `<path d="M10 ${H * .25}H${W * .14}V12H${W * .86}V${H * .25}H${W - 10}L${W - 34} ${H / 2 + 6}L${W - 10} ${H * .75 + 6}H${W * .86}V${H - 12}H${W * .14}V${H * .75 + 6}H10L34 ${H / 2 + 6}Z"/>`;
    default: return `<rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="18"/>`;
  }
}

// Générateur : texte + forme + couleurs (+ texte circulaire optionnel)
function textSticker({ text, shape = 'pill', bg = '#ffd23f', fg = '#2b2b33', font = 'bebas', ring = '', layered = false, W, H }) {
  const lines = String(text).toUpperCase() === String(text) || font !== 'script' ? String(text).split('\n') : String(text).split('\n');
  const longest = Math.max(...lines.map(l => l.length), 1);
  W = W || (['circle', 'flower', 'star', 'heart', 'burst'].includes(shape) ? 260 : Math.max(220, Math.min(560, 70 + longest * 34)));
  H = H || (['circle', 'flower', 'star', 'heart', 'burst'].includes(shape) ? 260 : (shape === 'arch' ? 280 : (lines.length > 1 ? 190 : 140)));
  const ff = FONTS[font] || font;
  const inner = shape === 'arch' ? { y0: H * .45, h: H * .45 } : shape === 'bubble' ? { y0: 14, h: H - 60 } : { y0: 0, h: H };
  const maxW = (['circle', 'flower', 'burst', 'star', 'heart'].includes(shape) ? .58 : .78) * W;
  const fs = Math.min(inner.h * (lines.length > 1 ? .36 : .5), maxW / (longest * (font === 'bebas' ? .42 : .58)));
  const lh = fs * (font === 'script' ? 1.05 : .95);
  const top = inner.y0 + inner.h / 2 - (lines.length - 1) * lh / 2 + fs * .35;
  const txt = (dx, dy, fill) => lines.map((l, i) => `<text x="${W / 2 + dx}" y="${top + i * lh + dy}" text-anchor="middle" font-family="${ff}" font-weight="700" font-size="${fs.toFixed(1)}" fill="${fill}"${l.length > 3 && !['circle', 'flower', 'star', 'heart', 'burst'].includes(shape) ? ` textLength="${Math.min(maxW, l.length * fs * (font === 'bebas' ? .42 : .6)).toFixed(0)}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(l)}</text>`).join('');
  let body = '';
  if (shape === 'none') {
    // texte seul, contour blanc (comme « Chill out » / « OMG »)
    body = lines.map((l, i) => `<text x="${W / 2}" y="${top + i * lh}" text-anchor="middle" font-family="${ff}" font-weight="700" font-size="${fs.toFixed(1)}" fill="#fff" stroke="#fff" stroke-width="16" stroke-linejoin="round">${esc(l)}</text>`).join('');
    if (layered) ['#f9d54a', '#7bd389', '#5aa9e6', '#b388eb'].forEach((c, k) => { body += txt(0, (4 - k) * 4, c); });
    body += txt(0, 0, fg);
  } else {
    const sp = shapePath(shape, W, H);
    body = `<g ${OUT} fill="#fff">${sp}</g><g fill="${bg}">${sp}</g>`;
    if (ring) {
      const r = Math.min(W, H) / 2 - 30;
      body += `<path id="RID" d="M${W / 2 - r} ${H / 2}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 -${2 * r} 0" fill="none"/><text font-family="'Fredoka',sans-serif" font-weight="700" font-size="${(r * .2).toFixed(1)}" fill="${fg}" letter-spacing="3"><textPath href="#RID" startOffset="0">${esc((ring + ' · ').repeat(3))}</textPath></text>`;
      body = body.replace(/RID/g, 'r' + Math.random().toString(36).slice(2, 7));
    }
    if (layered) body += txt(4, 5, 'rgba(0,0,0,.18)');
    body += txt(0, 0, fg);
  }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 ${W + 16} ${H + 16}">${body}</svg>`, ratio: (W + 16) / (H + 16) };
}

// Icônes dessinées (viewBox 200 × 200)
const ICON = (inner, outline) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 220 220"><g fill="#fff" ${OUT}>${outline || inner.replace(/fill="[^"]*"/g, '')}</g>${inner}</svg>`;
const EYES = (x, y, s = 1) => `<circle cx="${x - 16 * s}" cy="${y}" r="${6 * s}" fill="#2b1d3a"/><circle cx="${x + 16 * s}" cy="${y}" r="${6 * s}" fill="#2b1d3a"/><circle cx="${x - 14 * s}" cy="${y - 2 * s}" r="${2 * s}" fill="#fff"/><circle cx="${x + 18 * s}" cy="${y - 2 * s}" r="${2 * s}" fill="#fff"/>`;
const SMILE = (x, y, s = 1) => `<path d="M${x - 14 * s} ${y}q${14 * s} ${16 * s} ${28 * s} 0" fill="none" stroke="#2b1d3a" stroke-width="${5 * s}" stroke-linecap="round"/>`;

const ICONS = {
  pomme: ICON(`<path d="M100 58c-22-14-62-10-66 32-4 40 26 86 50 84 8 0 10-4 16-4s8 4 16 4c24 2 54-44 50-84-4-42-44-46-66-32z" fill="#e8364a"/><path d="M100 58c2-16 10-28 24-34" fill="none" stroke="#5b3a1e" stroke-width="8" stroke-linecap="round"/><path d="M110 46c10-22 36-24 46-14-12 18-30 22-46 14z" fill="#3bb36b"/>${EYES(100, 106)}${SMILE(100, 124)}<ellipse cx="62" cy="96" rx="10" ry="16" fill="#fff" opacity=".35"/>`),
  coeur: ICON(`<path d="M100 172C40 130 18 100 22 68 26 34 70 22 100 58c30-36 74-24 78 10 4 32-18 62-78 104z" fill="#ef4f6b"/><path d="M48 64c4-12 16-20 28-18" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round" opacity=".7"/>`),
  etoile: ICON(`<path d="M100 18l24 52 56 6-42 38 12 56-50-30-50 30 12-56-42-38 56-6z" fill="#ffd23f" stroke="#f0a500" stroke-width="4" stroke-linejoin="round"/>${EYES(100, 104, .8)}${SMILE(100, 120, .8)}`),
  eclair: ICON(`<path d="M118 14L46 112h46l-16 76 78-106h-48z" fill="#ffd23f" stroke="#2b1d3a" stroke-width="6" stroke-linejoin="round"/><path d="M110 34l-38 54" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`),
  taxi: ICON(`<rect x="22" y="86" width="156" height="58" rx="18" fill="#ffc928" stroke="#2b1d3a" stroke-width="6"/><path d="M54 88l14-34h64l14 34z" fill="#ffc928" stroke="#2b1d3a" stroke-width="6" stroke-linejoin="round"/><path d="M68 84l8-22h20v22zM104 84V62h20l8 22z" fill="#bfe3ff" stroke="#2b1d3a" stroke-width="4"/><rect x="84" y="40" width="32" height="14" rx="4" fill="#fff" stroke="#2b1d3a" stroke-width="4"/><text x="100" y="51" text-anchor="middle" font-family="'Fredoka',sans-serif" font-weight="700" font-size="11" fill="#2b1d3a">TAXI</text><path d="M24 112h152" stroke="#2b1d3a" stroke-width="4" stroke-dasharray="8 6"/><circle cx="60" cy="146" r="18" fill="#2b1d3a"/><circle cx="140" cy="146" r="18" fill="#2b1d3a"/><circle cx="60" cy="146" r="7" fill="#ccc"/><circle cx="140" cy="146" r="7" fill="#ccc"/>`),
  hotdog: ICON(`<path d="M24 118c0-26 30-30 76-30s76 4 76 30c0 22-34 34-76 34s-76-12-76-34z" fill="#f4b860" stroke="#2b1d3a" stroke-width="6"/><rect x="18" y="94" width="164" height="30" rx="15" fill="#d9534f" stroke="#2b1d3a" stroke-width="6"/><path d="M36 108c12-10 20 10 32 0s20 10 32 0 20 10 32 0 20 10 32 0" fill="none" stroke="#ffd23f" stroke-width="6" stroke-linecap="round"/>`),
  bretzel: ICON(`<path d="M100 150C60 176 18 150 26 108 34 66 86 56 100 96 114 56 166 66 174 108c8 42-34 68-74 42zM62 150l76-70M138 150L62 80" fill="none" stroke="#2b1d3a" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="M100 150C60 176 18 150 26 108 34 66 86 56 100 96 114 56 166 66 174 108c8 42-34 68-74 42zM62 150l76-70M138 150L62 80" fill="none" stroke="#b86b2e" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/><g fill="#fff"><circle cx="50" cy="104" r="3"/><circle cx="150" cy="104" r="3"/><circle cx="74" cy="76" r="3"/><circle cx="128" cy="78" r="3"/><circle cx="100" cy="150" r="3"/></g>`, `<path d="M100 150C60 176 18 150 26 108 34 66 86 56 100 96 114 56 166 66 174 108c8 42-34 68-74 42zM62 150l76-70M138 150L62 80" fill="none" stroke="#fff" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>`),
  pizza: ICON(`<path d="M100 186L28 40q72-30 144 0z" fill="#ffd36b" stroke="#2b1d3a" stroke-width="6" stroke-linejoin="round"/><path d="M28 40q72-30 144 0l-8 16q-64-26-128 0z" fill="#d9894a"/><circle cx="84" cy="74" r="12" fill="#e2483a"/><circle cx="118" cy="98" r="12" fill="#e2483a"/><circle cx="96" cy="130" r="10" fill="#e2483a"/><circle cx="124" cy="66" r="5" fill="#4a9c3f"/>`),
  cafe: ICON(`<path d="M50 70h100l-10 106H60z" fill="#fff" stroke="#2b1d3a" stroke-width="6" stroke-linejoin="round"/><rect x="42" y="52" width="116" height="22" rx="8" fill="#3f6fd6" stroke="#2b1d3a" stroke-width="6"/><rect x="58" y="104" width="84" height="40" fill="#e8823a"/><text x="100" y="131" text-anchor="middle" font-family="'Fredoka',sans-serif" font-weight="700" font-size="20" fill="#fff">CAFÉ</text>`),
  appareil: ICON(`<rect x="22" y="58" width="156" height="104" rx="20" fill="#9b6cf0" stroke="#2b1d3a" stroke-width="6"/><rect x="64" y="40" width="50" height="24" rx="8" fill="#9b6cf0" stroke="#2b1d3a" stroke-width="6"/><circle cx="100" cy="110" r="34" fill="#fff" stroke="#2b1d3a" stroke-width="6"/><circle cx="100" cy="110" r="20" fill="#3c2a63"/><circle cx="92" cy="102" r="6" fill="#fff"/><rect x="142" y="70" width="20" height="12" rx="4" fill="#ffd23f"/>`),
  basket: ICON(`<circle cx="100" cy="100" r="76" fill="#f28a2e" stroke="#2b1d3a" stroke-width="6"/><path d="M24 100h152M100 24v152M46 46c30 30 30 78 0 108M154 46c-30 30-30 78 0 108" fill="none" stroke="#2b1d3a" stroke-width="5"/>`),
  flambeau: ICON(`<path d="M100 20c22 22 30 44 14 62-6 8-22 8-28 0-16-18-8-40 14-62z" fill="#ffb02e" stroke="#2b1d3a" stroke-width="5"/><path d="M100 46c8 10 10 20 4 28-2 3-6 3-8 0-6-8-4-18 4-28z" fill="#ffe680"/><path d="M68 90h64l-10 22H78z" fill="#f2c94c" stroke="#2b1d3a" stroke-width="5" stroke-linejoin="round"/><path d="M86 112h28l-6 70H92z" fill="#4fb3a3" stroke="#2b1d3a" stroke-width="5" stroke-linejoin="round"/>`),
  'gratte-ciel': ICON(`<rect x="78" y="40" width="44" height="146" fill="#7aa5e8" stroke="#2b1d3a" stroke-width="6"/><path d="M92 40V22h16v18M100 22V6" stroke="#2b1d3a" stroke-width="6" fill="none"/><rect x="30" y="92" width="44" height="94" fill="#f2a0c0" stroke="#2b1d3a" stroke-width="6"/><rect x="126" y="76" width="46" height="110" fill="#ffd23f" stroke="#2b1d3a" stroke-width="6"/><g fill="#fff"><rect x="86" y="54" width="10" height="10"/><rect x="104" y="54" width="10" height="10"/><rect x="86" y="76" width="10" height="10"/><rect x="104" y="76" width="10" height="10"/><rect x="86" y="98" width="10" height="10"/><rect x="104" y="98" width="10" height="10"/><rect x="38" y="104" width="10" height="10"/><rect x="56" y="104" width="10" height="10"/><rect x="38" y="126" width="10" height="10"/><rect x="134" y="90" width="10" height="10"/><rect x="152" y="90" width="10" height="10"/><rect x="134" y="112" width="10" height="10"/><rect x="152" y="112" width="10" height="10"/></g>`),
  'arc-en-ciel': ICON(`<g fill="none" stroke-width="16" stroke-linecap="round"><path d="M28 140a72 72 0 0 1 144 0" stroke="#ef4f6b"/><path d="M44 140a56 56 0 0 1 112 0" stroke="#ffb02e"/><path d="M60 140a40 40 0 0 1 80 0" stroke="#ffd23f"/><path d="M76 140a24 24 0 0 1 48 0" stroke="#4fb3a3"/></g><g fill="#bfe6ff" stroke="#2b1d3a" stroke-width="5"><path d="M10 160a20 20 0 0 1 30-22 22 22 0 0 1 40 10 16 16 0 0 1 -6 28H22a14 14 0 0 1 -12-16z"/><path d="M120 160a20 20 0 0 1 30-22 22 22 0 0 1 40 10 16 16 0 0 1 -6 28h-52a14 14 0 0 1 -12-16z"/></g>`),
  soleil: ICON(`<g stroke="#ffb02e" stroke-width="10" stroke-linecap="round">${Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<path d="M${100 + Math.cos(a) * 62} ${100 + Math.sin(a) * 62}L${100 + Math.cos(a) * 86} ${100 + Math.sin(a) * 86}"/>`; }).join('')}</g><circle cx="100" cy="100" r="50" fill="#ffd23f" stroke="#2b1d3a" stroke-width="5"/>${EYES(100, 94, .9)}${SMILE(100, 112, .9)}`, `<circle cx="100" cy="100" r="92"/>`),
  lunettes: ICON(`<path d="M20 76h160" stroke="#2b1d3a" stroke-width="8"/><path d="M26 76h64c0 30-8 48-34 48S26 104 26 76zM110 76h64c0 30-8 48-34 48s-30-20-30-48z" fill="#2fd38d" stroke="#2b1d3a" stroke-width="6"/><path d="M38 84h44c-2 18-8 28-22 28S38 100 38 84zM122 84h44c-2 18-8 28-22 28s-20-10-22-28z" fill="#1d2a2a"/><path d="M46 90l16 10M130 90l16 10" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`),
  ok: ICON(`<path d="M30 30h140a16 16 0 0 1 16 16v80a16 16 0 0 1 -16 16H90l-34 30 6-30H30a16 16 0 0 1 -16-16V46a16 16 0 0 1 16-16z" fill="#a78bfa" stroke="#5b3fbf" stroke-width="5"/><text x="100" y="110" text-anchor="middle" font-family="'Fredoka',sans-serif" font-weight="700" font-size="62" fill="#fff">OK</text>`),
  smiley: ICON(`<circle cx="100" cy="100" r="76" fill="#ffd23f" stroke="#f0a500" stroke-width="5"/>${EYES(100, 88, 1.2)}<path d="M66 116q34 36 68 0" fill="#e2483a" stroke="#2b1d3a" stroke-width="5" stroke-linejoin="round"/>`),
};

// Bibliothèque : textes en français
const TEXTS = [
  ['super', { text: 'SUPER !', shape: 'pill', bg: '#f9c9d9', fg: '#e23a5b' }],
  ['waouh', { text: 'WAOUH', shape: 'ellipse', bg: '#1f3fd6', fg: '#fff', ring: 'QUELLE VUE', W: 300, H: 200 }],
  ['trop-bien', { text: 'TROP BIEN', shape: 'tag', bg: '#ffd23f', fg: '#6a2fd6', font: 'fredoka' }],
  ['miam', { text: 'MIAM !', shape: 'burst', bg: '#ff8a3d', fg: '#fff', font: 'fredoka' }],
  ['cest-parti', { text: "C'EST PARTI !", shape: 'ticket', bg: '#3f6fd6', fg: '#fff' }],
  ['coup-de-coeur', { text: 'COUP DE\nCŒUR', shape: 'arch', bg: '#f7a8c4', fg: '#c2185b', font: 'fredoka', W: 220 }],
  ['inoubliable', { text: 'INOUBLIABLE', shape: 'pill', bg: '#8b5cf6', fg: '#ffe14d' }],
  ['oh-la-la', { text: 'Oh là là !', shape: 'cloud', bg: '#9be7c4', fg: '#1d6b52', font: 'script', W: 300, H: 170 }],
  ['bonjour-ny', { text: 'NEW\nYORK', shape: 'flower', bg: '#ffd23f', fg: '#2b2b33', ring: 'BONJOUR', font: 'fredoka' }],
  ['souriez', { text: 'SOURIEZ !', shape: 'none', fg: '#e85d9e', font: 'fredoka', layered: true }],
  ['tranquille', { text: 'Tranquille', shape: 'none', fg: '#f06aa8', font: 'script' }],
  ['bravo', { text: 'BRAVO !', shape: 'rect', bg: '#e5533f', fg: '#fff' }],
  ['ouf', { text: 'OUF !', shape: 'burst', bg: '#7bd389', fg: '#1d4d2b', font: 'fredoka' }],
  ['big-apple', { text: 'BIG\nAPPLE', shape: 'circle', bg: '#e8364a', fg: '#fff', ring: 'LA GROSSE POMME', font: 'fredoka' }],
  ['souvenirs', { text: 'SOUVENIRS', shape: 'banner', bg: '#4fb3a3', fg: '#fff', W: 380 }],
  ['jadore', { text: "J'ADORE", shape: 'heart', bg: '#ef4f6b', fg: '#fff', font: 'fredoka' }],
  ['quelle-vue', { text: 'QUELLE VUE !', shape: 'bubble', bg: '#c4b5fd', fg: '#3b1f8f', font: 'fredoka' }],
  ['magique', { text: 'MAGIQUE', shape: 'star', bg: '#ffd23f', fg: '#c2410c', font: 'fredoka' }],
  ['en-route', { text: 'EN ROUTE !', shape: 'pill', bg: '#2fd38d', fg: '#0d3b2a' }],
  ['a-refaire', { text: 'À REFAIRE !', shape: 'tag', bg: '#fbcfe8', fg: '#9d174d', font: 'fredoka' }],
];

const STICKERS = {};
TEXTS.forEach(([id, o]) => { STICKERS[id] = { id, label: o.text.replace('\n', ' '), group: 'Mots', ...textSticker(o) }; });
Object.entries(ICONS).forEach(([id, svg]) => { STICKERS[id] = { id, label: id, group: 'Dessins', svg, ratio: 1 }; });

function stickerSvg(el) {
  if (el.sticker?.custom) return textSticker(el.sticker.custom).svg;
  return STICKERS[el.sticker?.id]?.svg || STICKERS.coeur.svg;
}
function stickerRatio(st) { return st.custom ? textSticker(st.custom).ratio : (STICKERS[st.id]?.ratio || 1); }

return {stickerSvg,stickerRatio,textSticker,STICKERS};
})();
const MD=(function(){
// Extras : modules « vivants » qu'on ajoute au livre (cartes, trajet, météo, billet, tampons, chiffres, QR…)
// Chaque module est un élément de la planche, déplaçable/pivotable comme une photo, et modifiable via un petit formulaire.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const CATALOG = [
  { id: 'voyage', label: 'Voyage', themes: ['voyage'], items: [
    { id: 'quartier', icon: 'pin', name: 'Carte de quartier', desc: 'Double page : la carte du quartier, le focus avec ton parcours A-B-C et tes photos.', size: 'Double page' },
    { id: 'trajet', icon: 'plane', name: 'Mon trajet', desc: 'Départ, arrivée, zone géographique et orientation de l’avion.' },
    { id: 'itineraire', icon: 'route', name: 'Itinéraire', desc: 'Pose des épingles ou des petites voitures : la route se trace. Import d’un lien Google Maps.' },
    { id: 'meteo', icon: 'weather', name: 'Météo du jour', desc: 'Un picto météo et la température.' },
    { id: 'billet', icon: 'ticket', name: 'Billet souvenir', desc: 'Une carte d’embarquement avec tes villes et la date.' },
    { id: 'tampons', icon: 'stamp', name: 'Tampons', desc: 'Un tampon par quartier visité, façon passeport.' },
    { id: 'stats', icon: 'stats', name: 'Le voyage en chiffres', desc: 'Jours, kilomètres, photos, quartiers… calculés pour toi.' },
  ] },
  { id: 'souvenirs', label: 'Souvenirs', items: [
    { id: 'qr', icon: 'qr', name: 'QR code', desc: 'Vers une vidéo, une playlist ou un album en ligne : on le scanne dans le livre.' },
    { id: 'citation', icon: 'quote', name: 'Citation', desc: 'Une phrase marquante entre guillemets.' },
    { id: 'playlist', icon: 'music', name: 'Playlist du voyage', desc: 'Les chansons du voyage, avec un QR code vers la playlist.', soon: true },
    { id: 'mots', icon: 'chat', name: 'Le mot de chacun', desc: 'Chaque voyageur écrit son meilleur moment.', soon: true },
  ] },
  { id: 'famille', label: 'Famille', items: [
    { id: 'premiere-annee', icon: 'baby', name: 'Première année', desc: 'Les progrès mois par mois, répartis sur plusieurs doubles pages.', soon: true },
    { id: 'toise', icon: 'ruler', name: 'La toise', desc: 'La taille des enfants au fil des années.', soon: true },
  ] },
];

/* ---------------- météo ---------------- */
const WX = {
  soleil: ['Soleil', '<circle cx="50" cy="50" r="18" fill="#f2b632"/><g stroke="#f2b632" stroke-width="5" stroke-linecap="round">' + Array.from({ length: 8 }, (_, i) => { const a = i * Math.PI / 4; return `<path d="M${50 + Math.cos(a) * 28} ${50 + Math.sin(a) * 28}L${50 + Math.cos(a) * 38} ${50 + Math.sin(a) * 38}"/>`; }).join('') + '</g>'],
  eclaircies: ['Éclaircies', '<circle cx="38" cy="38" r="15" fill="#f2b632"/><path d="M30 74h44a14 14 0 0 0 0-28 20 20 0 0 0-38-4 13 13 0 0 0-6 32z" fill="#fff" stroke="#5b6b85" stroke-width="4"/>'],
  nuages: ['Nuageux', '<path d="M24 70h52a16 16 0 0 0 0-32 22 22 0 0 0-42-5 15 15 0 0 0-10 37z" fill="#fff" stroke="#5b6b85" stroke-width="4"/>'],
  pluie: ['Pluie', '<path d="M24 58h52a16 16 0 0 0 0-32 22 22 0 0 0-42-5 15 15 0 0 0-10 37z" fill="#fff" stroke="#5b6b85" stroke-width="4"/><g stroke="#4f86c6" stroke-width="5" stroke-linecap="round"><path d="M36 68l-4 12"/><path d="M52 68l-4 12"/><path d="M68 68l-4 12"/></g>'],
  orage: ['Orage', '<path d="M24 56h52a16 16 0 0 0 0-32 22 22 0 0 0-42-5 15 15 0 0 0-10 37z" fill="#fff" stroke="#5b6b85" stroke-width="4"/><path d="M52 60l-10 16h10l-6 14 16-20h-10l6-10z" fill="#f2b632"/>'],
  neige: ['Neige', '<path d="M24 56h52a16 16 0 0 0 0-32 22 22 0 0 0-42-5 15 15 0 0 0-10 37z" fill="#fff" stroke="#5b6b85" stroke-width="4"/><g fill="#7fb1e3"><circle cx="36" cy="72" r="4"/><circle cx="52" cy="80" r="4"/><circle cx="68" cy="72" r="4"/></g>'],
  vent: ['Vent', '<g stroke="#5b6b85" stroke-width="5" fill="none" stroke-linecap="round"><path d="M14 40h48a10 10 0 1 0-10-10"/><path d="M14 56h62a10 10 0 1 1-10 10"/><path d="M14 72h30"/></g>'],
  brouillard: ['Brouillard', '<g stroke="#8a96aa" stroke-width="5" stroke-linecap="round"><path d="M18 40h64"/><path d="M26 54h56"/><path d="M18 68h56"/></g>'],
};
/* ---------------- tampons ---------------- */
const STAMP_COLORS = ['#c0392b', '#24479a', '#2f7d6b', '#7d4bc4', '#b8862b', '#d35400'];

const FORMS = {
  weather: [['icon', 'Temps', 'select', Object.entries(WX).map(([k, v]) => [k, v[0]])], ['temp', 'Température', 'text'], ['label', 'Légende', 'text']],
  ticket: [['fromCode', 'Code départ (ex. CDG)', 'text'], ['from', 'Ville de départ', 'text'], ['toCode', 'Code arrivée (ex. JFK)', 'text'], ['to', 'Ville d’arrivée', 'text'], ['date', 'Date', 'date'], ['flight', 'Vol', 'text'], ['name', 'Passager·e', 'text']],
  stamp: [['text', 'Lieu', 'text'], ['sub', 'Date / mention', 'text'], ['color', 'Couleur', 'select', STAMP_COLORS.map(c => [c, c])]],
  stats: [['items', 'Chiffres (une ligne par chiffre : valeur | libellé)', 'textarea']],
  qr: [['url', 'Lien (vidéo, playlist, album…)', 'text'], ['label', 'Légende', 'text']],
};

function renderModule(e, ctx) {
  const d = e.data || {};
  if (e.type === 'weather') return `<div class="mod wx"><svg viewBox="0 0 100 100">${(WX[d.icon] || WX.soleil)[1]}</svg><b>${esc(d.temp || '18°C')}</b>${d.label ? `<span>${esc(d.label)}</span>` : ''}</div>`;
  if (e.type === 'ticket') return `<svg class="mod" viewBox="0 0 400 160" preserveAspectRatio="xMidYMid meet"><defs><clipPath id="tk${e.id}"><path d="M14 0H386a14 14 0 0 1 14 14V62a18 18 0 0 0 0 36V146a14 14 0 0 1-14 14H14A14 14 0 0 1 0 146V98a18 18 0 0 0 0-36V14A14 14 0 0 1 14 0z"/></clipPath></defs>
      <g clip-path="url(#tk${e.id})"><rect width="400" height="160" fill="#fff"/><rect width="400" height="34" fill="var(--accent)"/><rect x="300" y="34" width="100" height="126" fill="#f4efe7"/></g>
      <path d="M300 40V156" stroke="#bbb" stroke-dasharray="4 4"/>
      <text x="16" y="23" fill="#fff" font-family="Inter" font-weight="700" font-size="13" letter-spacing="2">CARTE D’EMBARQUEMENT</text><text x="384" y="23" fill="#fff" text-anchor="end" font-family="Inter" font-size="11">${esc(d.flight || 'MB 2026')}</text>
      <text x="22" y="92" font-family="'Bebas Neue',sans-serif" font-size="56" fill="#22262d">${esc(d.fromCode || 'CDG')}</text><text x="22" y="112" font-family="Inter" font-size="11" fill="#666">${esc(d.from || 'Paris')}</text>
      <text x="150" y="80" font-size="26" text-anchor="middle">✈</text>
      <text x="278" y="92" text-anchor="end" font-family="'Bebas Neue',sans-serif" font-size="56" fill="#22262d">${esc(d.toCode || 'JFK')}</text><text x="278" y="112" text-anchor="end" font-family="Inter" font-size="11" fill="#666">${esc(d.to || 'New York')}</text>
      <text x="22" y="140" font-family="Inter" font-size="10" fill="#888">PASSAGER·E</text><text x="22" y="152" font-family="Inter" font-weight="700" font-size="11" fill="#333">${esc(d.name || '')}</text>
      <text x="160" y="140" font-family="Inter" font-size="10" fill="#888">DATE</text><text x="160" y="152" font-family="Inter" font-weight="700" font-size="11" fill="#333">${esc(d.date ? new Date(d.date + 'T12:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '')}</text>
      <g fill="#333">${Array.from({ length: 26 }, (_, i) => `<rect x="${312 + i * 3}" y="${60 + (i % 3) * 2}" width="${i % 4 ? 1.4 : 2.4}" height="70"/>`).join('')}</g></svg>`;
  if (e.type === 'stamp') { const c = d.color || STAMP_COLORS[0], id = 'st' + e.id; const T = (d.text || 'NEW YORK').toUpperCase(), q = Math.min(1, 13 / Math.max(1, T.length)), fs = Math.round(Math.max(6.5, 20 * q) * 10) / 10, ls = Math.round(Math.max(.6, 3 * q) * 10) / 10; return `<svg class="mod stamp" viewBox="0 0 200 200"><g fill="none" stroke="${c}" opacity=".88"><circle cx="100" cy="100" r="92" stroke-width="5"/><circle cx="100" cy="100" r="80" stroke-width="2"/><circle cx="100" cy="100" r="50" stroke-width="2" stroke-dasharray="4 4"/></g>
      <path id="${id}a" d="M28 100a72 72 0 0 1 144 0" fill="none"/><path id="${id}b" d="M24 100a76 76 0 0 0 152 0" fill="none"/>
      <text font-family="Inter" font-weight="800" font-size="${fs}" letter-spacing="${ls}" fill="${c}" opacity=".88"><textPath href="#${id}a" startOffset="50%" text-anchor="middle">${esc(T)}</textPath></text>
      <text font-family="Inter" font-weight="600" font-size="14" letter-spacing="2" fill="${c}" opacity=".88"><textPath href="#${id}b" startOffset="50%" text-anchor="middle">${esc(d.sub || '')}</textPath></text>
      <text x="100" y="114" text-anchor="middle" font-size="38" fill="${c}" opacity=".88">✈</text></svg>`; }
  if (e.type === 'stats') { const items = String(d.items || '').split('\n').map(l => l.split('|').map(s => s.trim())).filter(x => x[0]); return `<div class="mod stats" style="grid-template-columns:repeat(${Math.min(items.length, 4) || 1},1fr)">${items.map(([v, l]) => `<div><b>${esc(v)}</b><span>${esc(l || '')}</span></div>`).join('')}</div>`; }
  if (e.type === 'qr') return `<div class="mod qrmod">${ctx.qrSvg(d.url || 'https://moodbook.app')}${d.label ? `<span>${esc(d.label)}</span>` : ''}</div>`;
  return '';
}

// Valeurs initiales intelligentes à partir du livre
function defaults(type, book, ctx) {
  const st = book.story || {}, from = book.depart?.from?.name || 'Paris';
  if (type === 'weather') return { icon: 'eclaircies', temp: '16°C', label: '' };
  if (type === 'ticket') return { fromCode: from.slice(0, 3).toUpperCase() === 'PAR' ? 'CDG' : from.slice(0, 3).toUpperCase(), from, toCode: 'JFK', to: 'New York', date: st.dates?.start || '', flight: 'AF 006', name: [book.owner, ...(st.travelers || []).slice(1).map(t => t.name).filter(Boolean)].join(', ') };
  if (type === 'stamp') return { text: ctx.sectionTitle || 'New York', sub: ctx.when || '', color: STAMP_COLORS[ctx.k % STAMP_COLORS.length || 0] };
  if (type === 'stats') {
    const days = st.dates?.start && st.dates?.end ? Math.round((new Date(st.dates.end) - new Date(st.dates.start)) / 864e5) + 1 : 10;
    return { items: `${days} | jours\n${(ctx.km || 5837).toLocaleString('fr-FR')} | km parcourus\n${ctx.photos || 0} | photos\n${book.sections.length} | quartiers` };
  }
  if (type === 'qr') return { url: '', label: 'Scanne-moi : la vidéo du voyage' };
  return {};
}
const SIZES = { weather: [40, 46], ticket: [130, 52], stamp: [46, 46], stats: [150, 34], qr: [40, 48] };

return {renderModule,FORMS,SIZES,defaults,CATALOG};
})();
const MP=(function(){
// Cartes réelles : tuiles vectorielles OpenStreetMap (OpenFreeMap) + contours Nominatim
const TILES = 'https://tiles.openfreemap.org/planet';
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const NOM = 'https://nominatim.openstreetmap.org/search';
const ATTR = '© OpenStreetMap · OpenFreeMap';

const MLAT = 110540;
const kx = lat => 111320 * Math.cos(lat * Math.PI / 180);
const offLL = (c, dx, dy) => [c[0] + dy / MLAT, c[1] + dx / kx(c[0])];
function focusRing(f) { const c = f.center, r = f.radius; return [offLL(c, -r, r), offLL(c, r, r), offLL(c, r, -r), offLL(c, -r, -r), offLL(c, -r, r)].map(p => [p[1], p[0]]); }
const FC = (features = []) => ({ type: 'FeatureCollection', features });
function bboxOf(g) { let a = [180, 90, -180, -90]; const w = c => { if (typeof c[0] === 'number') a = [Math.min(a[0], c[0]), Math.min(a[1], c[1]), Math.max(a[2], c[0]), Math.max(a[3], c[1])]; else c.forEach(w); }; w(g.coordinates); return a; }
function maskOf(g) { const outer = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]]; const holes = g.type === 'Polygon' ? [g.coordinates[0]] : g.coordinates.map(p => p[0]); return { type: 'Feature', geometry: { type: 'Polygon', coordinates: [outer, ...holes] } }; }

/* ---------------- Nominatim (1 req/s + cache) ---------------- */
let chain = Promise.resolve(); const mem = {};
function nominatim(params) {
  const url = NOM + '?' + new URLSearchParams({ format: 'jsonv2', 'accept-language': 'fr', ...params });
  const k = 'mb-nom:' + url;
  if (mem[k]) return Promise.resolve(mem[k]);
  try { const v = localStorage.getItem(k); if (v) return Promise.resolve(mem[k] = JSON.parse(v)); } catch (e) { }
  const p = chain.then(() => fetch(url).then(r => r.ok ? r.json() : []).catch(() => []))
    .then(j => { if (Array.isArray(j) && j.length) { mem[k] = j; try { localStorage.setItem(k, JSON.stringify(j)); } catch (e) { } } return j; });
  chain = p.then(() => new Promise(r => setTimeout(r, 1100)));
  return p;
}
const boundaryCache = {};
function boundary(q) {
  if (!q) return Promise.resolve(null);
  return boundaryCache[q] ||= nominatim({ q, polygon_geojson: 1, polygon_threshold: 0.0002, limit: 5 })
    .then(res => (res || []).find(x => x.geojson && /Polygon/.test(x.geojson.type))?.geojson || null);
}

/* ---------------- style ---------------- */
function texture(kind, color, bg) {
  const n = 24, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, n, n); g.fillStyle = color; g.strokeStyle = color;
  if (kind === 'dots') [[3, 4], [15, 2], [9, 11], [21, 13], [4, 19], [16, 21], [12, 6], [2, 12]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 1.1, 0, 7); g.fill(); });
  if (kind === 'hatch') { g.lineWidth = 1.2; for (let i = -n; i < 2 * n; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + n, n); g.stroke(); } }
  return g.getImageData(0, 0, n, n);
}
const NAME = ['coalesce', ['get', 'name:fr'], ['get', 'name:latin'], ['get', 'name']];
const zw = (stops, k = 1) => ['interpolate', ['exponential', 1.6], ['zoom'], ...stops.flatMap(([z, w]) => [z, w * k])];

function buildStyle(th, kind, iso) {
  const k = th.roadScale || 1;
  const major = ['match', ['get', 'class'], ['motorway', 'trunk', 'primary', 'secondary'], true, false];
  const minor = ['match', ['get', 'class'], ['tertiary', 'minor', 'service'], true, false];
  const nt = ['!=', ['get', 'brunnel'], 'tunnel'];
  const L = [
    { id: 'bg', type: 'background', paint: { 'background-color': th.land } },
    { id: 'landcover', type: 'fill', source: 'omt', 'source-layer': 'landcover', filter: ['match', ['get', 'class'], ['grass', 'wood'], true, false], paint: { 'fill-color': th.park, 'fill-opacity': .85 } },
    { id: 'park', type: 'fill', source: 'omt', 'source-layer': 'park', paint: { 'fill-color': th.park } },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': th.water } },
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': th.water, 'line-width': zw([[10, .6], [14, 2], [17, 6]]) } },
    { id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building', minzoom: 13, paint: { 'fill-color': th.building, 'fill-outline-color': th.buildingLine } },
  ];
  if (th.roadCase) L.push({ id: 'road-case', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['all', ['any', major, minor], nt], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': th.roadCase, 'line-width': zw([[11, .8], [14, 2.6], [16, 7], [18, 18]], k) } });
  L.push(
    { id: 'path', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 14, filter: ['all', ['match', ['get', 'class'], ['path', 'track'], true, false], nt], paint: { 'line-color': th.road, 'line-opacity': .8, 'line-width': zw([[14, .5], [17, 1.6]], k) } },
    { id: 'road-minor', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['all', minor, nt], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': th.road, 'line-width': zw([[11, .3], [13, .8], [14, 1.4], [16, 4.5], [18, 13]], k) } },
    { id: 'road-major', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['all', major, nt], layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': th.roadMajor, 'line-width': zw([[8, .5], [10, .9], [13, 2.2], [15, 6], [17, 16]], k) } },
    { id: 'rail', type: 'line', source: 'omt', 'source-layer': 'transportation', filter: ['all', ['==', ['get', 'class'], 'rail'], nt], paint: { 'line-color': th.rail, 'line-width': zw([[12, .6], [16, 1.6]]), 'line-dasharray': [3, 2] } },
  );
  const labels = [
    { id: 'water-name', type: 'symbol', source: 'omt', 'source-layer': 'water_name', layout: { 'text-field': NAME, 'text-font': ['Noto Sans Italic'], 'text-size': 12, 'text-letter-spacing': .15 }, paint: { 'text-color': th.label, 'text-halo-color': th.halo, 'text-halo-width': 1.2 } },
    { id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place', filter: ['match', ['get', 'class'], kind === 'focus' ? ['quarter', 'neighbourhood'] : ['suburb', 'quarter', 'neighbourhood'], true, false], layout: { 'text-field': NAME, 'text-font': ['Noto Sans Bold'], 'text-size': kind === 'focus' ? 10 : 9, 'text-transform': 'uppercase', 'text-letter-spacing': .25, 'text-max-width': 8 }, paint: { 'text-color': th.label, 'text-opacity': .65, 'text-halo-color': th.halo, 'text-halo-width': 1 } },
  ];
  if (kind === 'focus') labels.push({ id: 'road-name', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 14, layout: { 'symbol-placement': 'line', 'text-field': NAME, 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 14, 8.5, 17, 11.5] }, paint: { 'text-color': th.label, 'text-halo-color': th.halo, 'text-halo-width': 1.4 } });
  const mask = [{ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': iso ? th.page : th.outside, 'fill-opacity': 1 } }];
  if (!iso && th.tex[0] !== 'none') mask.push({ id: 'mask-tex', type: 'fill', source: 'mask', paint: { 'fill-pattern': 'tex' } });
  mask.push({ id: 'outline', type: 'line', source: 'mask', paint: { 'line-color': th.outline, 'line-width': th.outlineW } });
  const overlay = [
    { id: 'frect-fill', type: 'fill', source: 'frects', paint: { 'fill-color': th.accent, 'fill-opacity': .12 } },
    { id: 'frect', type: 'line', source: 'frects', paint: { 'line-color': th.accent, 'line-width': 2 } },
    { id: 'route-halo', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': kind === 'focus' ? 7 : 4, 'line-opacity': .85 } },
    { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': th.route, 'line-width': kind === 'focus' ? 3.4 : 2, 'line-dasharray': kind === 'flight' ? [2, 2] : [1, 0] } },
  ];
  const layers = iso ? [...L, ...labels, ...mask, ...overlay] : [...L, ...mask, ...overlay, ...labels];
  return {
    version: 8, glyphs: GLYPHS,
    sources: { omt: { type: 'vector', url: TILES, attribution: ATTR }, mask: { type: 'geojson', data: FC() }, frects: { type: 'geojson', data: FC() }, route: { type: 'geojson', data: FC() } },
    layers,
  };
}

/* ---------------- tracé « à la main » ---------------- */
// Courbe lissée (Catmull-Rom) passant par les points, avec un léger tremblé de crayon
function handDrawn(points, seed = 1) {
  if (points.length < 2) return [];
  const c = points[0], P = points.map(p => [(p[0] - c[0]) * kx(c[1]), (p[1] - c[1]) * MLAT]);
  const out = []; let s = seed;
  const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280 - .5;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), steps = Math.max(6, Math.min(40, Math.round(len / 15)));
    for (let t = 0; t < steps; t++) {
      const u = t / steps, u2 = u * u, u3 = u2 * u;
      const f = (a, b, cc, d) => .5 * ((2 * b) + (-a + cc) * u + (2 * a - 5 * b + 4 * cc - d) * u2 + (-a + 3 * b - 3 * cc + d) * u3);
      let x = f(p0[0], p1[0], p2[0], p3[0]), y = f(p0[1], p1[1], p2[1], p3[1]);
      const j = Math.min(6, len * .02); x += rnd() * j; y += rnd() * j;
      out.push([c[0] + x / kx(c[1]), c[1] + y / MLAT]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}
function arc(a, b, n = 64) { // grand cercle
  const toR = d => d * Math.PI / 180, toD = r => r * 180 / Math.PI;
  const [lo1, la1, lo2, la2] = [toR(a[0]), toR(a[1]), toR(b[0]), toR(b[1])];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
  return Array.from({ length: n + 1 }, (_, i) => { const f = i / n, A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(la1) * Math.cos(lo1) + B * Math.cos(la2) * Math.cos(lo2), y = A * Math.cos(la1) * Math.sin(lo1) + B * Math.cos(la2) * Math.sin(lo2), z = A * Math.sin(la1) + B * Math.sin(la2);
    return [toD(Math.atan2(y, x)), toD(Math.atan2(z, Math.hypot(x, y)))]; });
}
const LETTER = i => String.fromCharCode(65 + i);

/* ---------------- création d'une carte ---------------- */
// opts: { kind: 'zone'|'focus'|'flight', book, section, theme, interactive, pixelRatio }
function createMap(el, opts) {
  const { kind, book, section, theme: th } = opts;
  const iso = kind === 'zone' && section?.zone?.mode === 'city' && section.zone.isolate;
  const map = new maplibregl.Map({ container: el, style: buildStyle(th, kind === 'route' ? 'focus' : kind, iso), interactive: !!opts.interactive, attributionControl: { compact: true },
    pixelRatio: opts.pixelRatio || Math.max(2, devicePixelRatio || 1), fadeDuration: 0, center: [-73.99, 40.73], zoom: 12, preserveDrawingBuffer: false });
  map.on('styleimagemissing', e => { if (e.id === 'tex') map.addImage('tex', texture(th.tex[0], th.tex[1], th.outside), { pixelRatio: 2 }); });
  let markers = [];
  const setData = (id, d) => map.getSource(id)?.setData(d);
  const marker = (ll, html, cls) => { const m = document.createElement('div'); m.className = 'mk ' + cls; m.innerHTML = html; markers.push(new maplibregl.Marker({ element: m }).setLngLat(ll).addTo(map)); };
  async function update(fit = true) {
    if (!map.isStyleLoaded()) return;
    markers.forEach(m => m.remove()); markers = [];
    if (kind === 'flight') {
      const d = opts.trip || book.depart, a = [d.from.ll[1], d.from.ll[0]], b = [d.to.ll[1], d.to.ll[0]];
      const line = arc(a, b);
      setData('route', FC([{ type: 'Feature', geometry: { type: 'LineString', coordinates: line } }]));
      marker(a, `<b>${d.from.name}</b>`, 'city'); marker(b, `<b>${d.to.name}</b>`, 'city');
      if (fit) { if (d.frame) map.jumpTo({ center: d.frame.center, zoom: d.frame.zoom }); else map.fitBounds([[Math.min(a[0], b[0]) - 8, Math.min(a[1], b[1]) - 6], [Math.max(a[0], b[0]) + 8, Math.max(a[1], b[1]) + 10]], { padding: 10, animate: false }); }
      // avion au milieu du trajet, orienté dans le sens de la route (+ réglage manuel)
      const mid = line[Math.floor(line.length / 2)], nx = line[Math.floor(line.length / 2) + 1];
      const p1 = map.project(mid), p2 = map.project(nx), ang = Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180 / Math.PI + 45 + (d.planeRot || 0);
      marker(mid, `<span style="display:inline-block;transform:rotate(${ang.toFixed(0)}deg)">✈</span>`, 'plane');
      return;
    }
    if (kind === 'route') {
      const r = opts.route || { stops: [] }, pts = r.stops.map(x => [x.ll[1], x.ll[0]]);
      setData('route', FC(pts.length > 1 ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: handDrawn(pts, 3) } }] : []));
      const ic = { pin: '📍', car: '🚗', bike: '🚲', walk: '🚶', bus: '🚌', boat: '⛴️' }[r.marker || 'pin'];
      r.stops.forEach((x, i) => marker([x.ll[1], x.ll[0]], `<i>${ic}</i><b>${i + 1}</b>`, 'rstop'));
      if (fit) { if (r.frame) map.jumpTo({ center: r.frame.center, zoom: r.frame.zoom }); else if (pts.length) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); map.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: 40, animate: false, maxZoom: 15 }); } else map.jumpTo({ center: [-73.98, 40.75], zoom: 11.5 }); }
      return;
    }
    const f = section.focus, ring = focusRing(f);
    const pts = section.places.map(p => [p.ll[1], p.ll[0]]);
    const lines = [];
    if (pts.length > 1) lines.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: handDrawn(pts, 7) } });
    (section.strokes || []).forEach(s => s.length > 1 && lines.push({ type: 'Feature', geometry: { type: 'LineString', coordinates: s } }));
    setData('route', FC(lines));
    section.places.forEach((p, i) => marker([p.ll[1], p.ll[0]], LETTER(i), kind === 'focus' ? 'pt' : 'pt small'));
    if (kind === 'zone') {
      setData('frects', FC([{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [ring] } }]));
      const z = section.zone;
      if (z.mode === 'city' && z.q) {
        const g = await boundary(z.q);
        if (g) { setData('mask', FC([maskOf(g)])); if (fit) { const b = bboxOf(g); map.fitBounds([[b[0], b[1]], [b[2], b[3]]], { padding: z.isolate ? 6 : 16, animate: false }); } return; }
      }
      setData('mask', FC());
      if (fit) map.jumpTo({ center: z.frame.center, zoom: z.frame.zoom });
    } else {
      if (fit) map.fitBounds([ring[3], ring[1]], { padding: 0, animate: false });
    }
  }
  map.on('load', () => update(true));
  return { map, update, destroy: () => { markers.forEach(m => m.remove()); map.remove(); } };
}

return {createMap,LETTER,nominatim,boundary};
})();
window.MBModules=Object.assign({THEMES},ST,MD,MP);
})();

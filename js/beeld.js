/* Beeld: tekent verkeersborden en schematische verkeerssituaties als SVG,
   op basis van een korte beschrijving (het veld "beeld" in een examenvraag).
   Zie CLAUDE.md voor alle mogelijkheden. Coördinaten in scènes zijn in meters,
   met x naar rechts en y omhoog (noord). Richting h in graden: 0 = oost, 90 = noord. */
(function (global) {
  "use strict";

  const C = {
    red: "#c8102e", blue: "#0b4ea2", yellow: "#f6c400", grass: "#dfe8cf", asphalt: "#8d9095",
    sidewalk: "#d6d2c8", bike: "#c4705a", bikeOut: "#b9846f", dirt: "#cdb184", jij: "#1f5fbf",
    amber: "#ff9f1a", ink: "#1d1f23", white: "#ffffff", house: "#b9a48c", houseEdge: "#8b7763",
  };
  const KLEUR = {
    geel: "#e0a21b", groen: "#5b8c3a", rood: "#9b3d3d", paars: "#7a5aa6", blauwgroen: "#2f8c8c",
    grijs: "#8a8f96", wit: "#f2f2f2", zwart: "#3a3a3a", oranje: "#e07a1b", blauw: C.jij,
  };
  const RW = 3.5; // rijstrookbreedte
  const FONT = "'Fira Sans', system-ui, sans-serif";
  let uid = 0;

  const r2 = (n) => Math.round(n * 100) / 100;
  const X = (x) => r2(x);
  const Y = (y) => r2(-y);
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const kleur = (k, d) => (k ? KLEUR[k] || k : d);
  function rot(p, a) {
    const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  }
  const pts = (arr) => arr.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");

  /* ------------------------------------------------------------------ borden
     Alle bordfuncties tekenen in SVG-coördinaten (cx, cy) met breedte s. */
  function txt(x, y, t, size, fill, weight, extra) {
    return `<text x="${r2(x)}" y="${r2(y)}" dy="0.35em" font-family="${FONT}" font-size="${r2(size)}" ` +
      `font-weight="${weight || 700}" fill="${fill}" text-anchor="middle" ${extra || ""}>${esc(t)}</text>`;
  }

  function bord(code, cx, cy, s, val) {
    const r = s / 2;
    const id = "c" + ++uid;
    let o = "";
    switch (code) {
      case "A1": { // maximumsnelheid
        o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.red}" stroke="#333" stroke-width="${s * 0.01}"/>`;
        o += `<circle cx="${cx}" cy="${cy}" r="${r * 0.77}" fill="#fff"/>`;
        o += txt(cx, cy, val, s * (String(val).length > 2 ? 0.34 : 0.42), "#111");
        break;
      }
      case "A2": { // einde maximumsnelheid
        o += `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r * 0.97}"/></clipPath>`;
        o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" stroke="#222" stroke-width="${s * 0.025}"/>`;
        o += txt(cx, cy, val, s * (String(val).length > 2 ? 0.34 : 0.42), "#9a9a9a");
        for (let k = -2; k <= 2; k++) {
          const d = k * s * 0.07;
          o += `<line x1="${cx - r + d}" y1="${cy + r + d}" x2="${cx + r + d}" y2="${cy - r + d}" stroke="#111" stroke-width="${s * 0.025}" clip-path="url(#${id})"/>`;
        }
        break;
      }
      case "A4": { // adviessnelheid
        o += `<rect x="${cx - r}" y="${cy - r}" width="${s}" height="${s}" rx="${s * 0.08}" fill="${C.blue}" stroke="#fff" stroke-width="${s * 0.03}"/>`;
        o += txt(cx, cy, val, s * (String(val).length > 2 ? 0.36 : 0.46), "#fff");
        break;
      }
      case "zone":
      case "zone-einde": {
        const w = s * 0.9, h = s * 1.25;
        o += `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${s * 0.06}" fill="#fff" stroke="#222" stroke-width="${s * 0.03}"/>`;
        const ey = cy - h * 0.13;
        o += `<circle cx="${cx}" cy="${ey}" r="${s * 0.31}" fill="${code === "zone" ? C.red : "#bbb"}"/>`;
        o += `<circle cx="${cx}" cy="${ey}" r="${s * 0.24}" fill="#fff"/>`;
        o += txt(cx, ey, val, s * 0.24, code === "zone" ? "#111" : "#999");
        o += txt(cx, cy + h * 0.32, "ZONE", s * 0.17, code === "zone" ? "#111" : "#999");
        if (code === "zone-einde") {
          o += `<clipPath id="${id}"><rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${s * 0.06}"/></clipPath>`;
          for (let k = -2; k <= 2; k++) {
            const d = k * s * 0.08;
            o += `<line x1="${cx - w / 2 + d}" y1="${cy + h / 2 + d}" x2="${cx + w / 2 + d}" y2="${cy - h / 2 + d}" stroke="#111" stroke-width="${s * 0.018}" clip-path="url(#${id})"/>`;
          }
        }
        break;
      }
      case "B1":
      case "B2": {
        const d = r, d2 = r * 0.72;
        o += `<polygon points="${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}" fill="#fff" stroke="#333" stroke-width="${s * 0.015}"/>`;
        o += `<clipPath id="${id}"><polygon points="${cx},${cy - d2} ${cx + d2},${cy} ${cx},${cy + d2} ${cx - d2},${cy}"/></clipPath>`;
        o += `<polygon points="${cx},${cy - d2} ${cx + d2},${cy} ${cx},${cy + d2} ${cx - d2},${cy}" fill="${C.yellow}"/>`;
        if (code === "B2") {
          for (let k = -3; k <= 3; k++) {
            const off = k * d * 0.22;
            o += `<line x1="${cx - d + off}" y1="${cy + d}" x2="${cx + d + off}" y2="${cy - d}" stroke="#222" stroke-width="${s * 0.03}" clip-path="url(#${id})"/>`;
          }
        }
        break;
      }
      case "B3": case "J37": case "J-licht": case "J-drempel": case "J-kinderen": {
        const h = s * 0.87;
        const top = cy - h / 2, bot = cy + h / 2;
        o += `<polygon points="${cx - r},${bot} ${cx + r},${bot} ${cx},${top}" fill="${C.red}" stroke="#333" stroke-width="${s * 0.012}" stroke-linejoin="round"/>`;
        const k = 0.62, ib = bot - h * 0.12;
        o += `<polygon points="${cx - r * k},${ib} ${cx + r * k},${ib} ${cx},${ib - h * k}" fill="#fff"/>`;
        const sy = ib - h * k * 0.36;
        if (code === "B3") {
          o += `<rect x="${cx - s * 0.045}" y="${sy - s * 0.2}" width="${s * 0.09}" height="${s * 0.4}" fill="#000"/>`;
          o += `<rect x="${cx - s * 0.16}" y="${sy - s * 0.018}" width="${s * 0.32}" height="${s * 0.036}" fill="#000"/>`;
        } else if (code === "J37") {
          o += txt(cx, sy, "!", s * 0.36, "#000");
        } else if (code === "J-licht") {
          o += `<rect x="${cx - s * 0.07}" y="${sy - s * 0.17}" width="${s * 0.14}" height="${s * 0.34}" rx="${s * 0.03}" fill="#111"/>`;
          [["#e8221b", -0.105], ["#ffb000", 0], ["#25a94f", 0.105]].forEach(([c, dy]) => {
            o += `<circle cx="${cx}" cy="${sy + dy * s}" r="${s * 0.038}" fill="${c}"/>`;
          });
        } else if (code === "J-drempel") {
          o += `<path d="M ${cx - s * 0.2} ${sy + s * 0.08} Q ${cx} ${sy - s * 0.17} ${cx + s * 0.2} ${sy + s * 0.08} Z" fill="#000"/>`;
          o += `<rect x="${cx - s * 0.24}" y="${sy + s * 0.08}" width="${s * 0.48}" height="${s * 0.03}" fill="#000"/>`;
        } else if (code === "J-kinderen") {
          const fig = (fx, fy, sc) => `<circle cx="${fx}" cy="${fy - s * 0.12 * sc}" r="${s * 0.035 * sc}" fill="#000"/>` +
            `<path d="M ${fx} ${fy - s * 0.08 * sc} L ${fx} ${fy + s * 0.03 * sc} M ${fx} ${fy + s * 0.03 * sc} L ${fx - s * 0.04 * sc} ${fy + s * 0.12 * sc} M ${fx} ${fy + s * 0.03 * sc} L ${fx + s * 0.05 * sc} ${fy + s * 0.12 * sc} M ${fx - s * 0.05 * sc} ${fy - s * 0.04 * sc} L ${fx + s * 0.05 * sc} ${fy - s * 0.04 * sc}" stroke="#000" stroke-width="${s * 0.03 * sc}" stroke-linecap="round" fill="none"/>`;
          o += fig(cx - s * 0.07, sy + s * 0.02, 1.05) + fig(cx + s * 0.08, sy + s * 0.04, 0.85);
        }
        break;
      }
      case "B6": {
        const h = s * 0.87, top = cy - h / 2, bot = cy + h / 2;
        o += `<polygon points="${cx - r},${top} ${cx + r},${top} ${cx},${bot}" fill="${C.red}" stroke="#333" stroke-width="${s * 0.012}"/>`;
        const k = 0.62, it = top + h * 0.12;
        o += `<polygon points="${cx - r * k},${it} ${cx + r * k},${it} ${cx},${it + h * k}" fill="#fff"/>`;
        break;
      }
      case "B7": {
        const oct = (rr) => Array.from({ length: 8 }, (_, i) => {
          const a = Math.PI / 8 + (i * Math.PI) / 4;
          return `${r2(cx + rr * Math.cos(a))},${r2(cy + rr * Math.sin(a))}`;
        }).join(" ");
        o += `<polygon points="${oct(r * 1.04)}" fill="#fff" stroke="#333" stroke-width="${s * 0.01}"/>`;
        o += `<polygon points="${oct(r * 0.95)}" fill="${C.red}"/>`;
        o += txt(cx, cy, "STOP", s * 0.27, "#fff", 700, `textLength="${r2(s * 0.74)}" lengthAdjust="spacingAndGlyphs"`);
        break;
      }
      case "C1":
        o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.red}" stroke="#333" stroke-width="${s * 0.01}"/>`;
        o += `<circle cx="${cx}" cy="${cy}" r="${r * 0.77}" fill="#fff"/>`;
        break;
      case "C2":
        o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.red}" stroke="#333" stroke-width="${s * 0.01}"/>`;
        o += `<rect x="${cx - r * 0.72}" y="${cy - r * 0.17}" width="${r * 1.44}" height="${r * 0.34}" fill="#fff"/>`;
        break;
      case "D-rechts": case "D-links": case "D-rechtdoor": {
        o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.blue}" stroke="#fff" stroke-width="${s * 0.03}"/>`;
        const a = code === "D-rechts" ? 0 : code === "D-links" ? 180 : -90;
        o += `<g transform="translate(${cx} ${cy}) rotate(${a})"><path d="M ${-r * 0.55} ${-s * 0.07} L ${r * 0.1} ${-s * 0.07} L ${r * 0.1} ${-s * 0.18} L ${r * 0.6} 0 L ${r * 0.1} ${s * 0.18} L ${r * 0.1} ${s * 0.07} L ${-r * 0.55} ${s * 0.07} Z" fill="#fff"/></g>`;
        break;
      }
      case "E1": case "E2": {
        o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.red}" stroke="#333" stroke-width="${s * 0.01}"/>`;
        o += `<circle cx="${cx}" cy="${cy}" r="${r * 0.76}" fill="${C.blue}"/>`;
        const q = r * 0.76 / Math.SQRT2;
        o += `<line x1="${cx - q}" y1="${cy - q}" x2="${cx + q}" y2="${cy + q}" stroke="${C.red}" stroke-width="${s * 0.13}"/>`;
        if (code === "E2") o += `<line x1="${cx - q}" y1="${cy + q}" x2="${cx + q}" y2="${cy - q}" stroke="${C.red}" stroke-width="${s * 0.13}"/>`;
        break;
      }
      case "E4":
        o += `<rect x="${cx - r}" y="${cy - r}" width="${s}" height="${s}" rx="${s * 0.08}" fill="${C.blue}" stroke="#fff" stroke-width="${s * 0.03}"/>`;
        o += txt(cx, cy, "P", s * 0.62, "#fff");
        break;
      case "H1": case "H2": {
        const w = s * 1.9, h = s * 0.8;
        o += `<rect x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}" rx="${s * 0.06}" fill="${C.blue}" stroke="#333" stroke-width="${s * 0.01}"/>`;
        o += `<rect x="${cx - w / 2 + s * 0.05}" y="${cy - h / 2 + s * 0.05}" width="${w - s * 0.1}" height="${h - s * 0.1}" rx="${s * 0.04}" fill="none" stroke="#fff" stroke-width="${s * 0.025}"/>`;
        o += txt(cx, cy - h * 0.08, val || "Dorpsveen", h * 0.34, "#fff", 700);
        o += txt(cx, cy + h * 0.25, "Gem. Rivierland", h * 0.14, "#fff", 600);
        if (code === "H2") o += `<line x1="${cx - w / 2 + s * 0.1}" y1="${cy + h / 2 - s * 0.08}" x2="${cx + w / 2 - s * 0.1}" y2="${cy - h / 2 + s * 0.08}" stroke="${C.red}" stroke-width="${s * 0.09}"/>`;
        break;
      }
      case "L8": // doodlopende weg
        o += `<rect x="${cx - r}" y="${cy - r}" width="${s}" height="${s}" rx="${s * 0.08}" fill="${C.blue}" stroke="#fff" stroke-width="${s * 0.03}"/>`;
        o += `<rect x="${cx - s * 0.09}" y="${cy - s * 0.18}" width="${s * 0.18}" height="${s * 0.6}" fill="#fff"/>`;
        o += `<rect x="${cx - s * 0.3}" y="${cy - s * 0.34}" width="${s * 0.6}" height="${s * 0.16}" fill="${C.red}"/>`;
        break;
      default:
        o += `<rect x="${cx - r}" y="${cy - r}" width="${s}" height="${s}" fill="#eee" stroke="#c00"/>` + txt(cx, cy, code, s * 0.2, "#c00");
    }
    return o;
  }
  const BORD_BREED = { H1: 1.9, H2: 1.9, zone: 0.9, "zone-einde": 0.9 };
  const BORD_HOOG = { H1: 0.8, H2: 0.8, zone: 1.25, "zone-einde": 1.25 };

  /* -------------------------------------------------------- losse afbeeldingen */
  function svgWrap(vb, inner, cls, label) {
    return `<svg class="${cls || "beeld"}" viewBox="${vb.map(r2).join(" ")}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label || "afbeelding")}">${inner}</svg>`;
  }

  function enkelBord(spec) {
    const w = BORD_BREED[spec.code] || 1, h = BORD_HOOG[spec.code] || 1, p = 0.08;
    return svgWrap([-w / 2 - p, -h / 2 - p, w + 2 * p, h + 2 * p], bord(spec.code, 0, 0, 1, spec.waarde), "beeld bord", "verkeersbord");
  }

  function bordenRij(spec) {
    const n = spec.items.length, step = 1.3;
    let o = "";
    spec.items.forEach((it, i) => {
      const cx = step / 2 + i * step;
      o += bord(it.code, cx, 0.58, 0.95, it.waarde);
      o += txt(cx, 1.38, "ABCD"[i], 0.26, "#222", 700);
    });
    return svgWrap([0, 0, n * step, 1.62], o, "beeld borden", "verkeersborden");
  }

  function matrixTeken(kind, val, x, y, s) {
    let o = `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="${s * 0.06}" fill="#111" stroke="#555" stroke-width="${s * 0.02}"/>`;
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++)
      o += `<circle cx="${r2(x + i * s * 0.08)}" cy="${r2(y + j * s * 0.08)}" r="${r2(s * 0.011)}" fill="#2a2a2a"/>`;
    const sw = s * 0.08;
    if (kind === "kruis") {
      o += `<path d="M ${x - s * 0.3} ${y - s * 0.3} L ${x + s * 0.3} ${y + s * 0.3} M ${x + s * 0.3} ${y - s * 0.3} L ${x - s * 0.3} ${y + s * 0.3}" stroke="#ff2a2a" stroke-width="${sw}" stroke-linecap="round"/>`;
    } else if (kind === "snelheid") {
      o += `<circle cx="${x}" cy="${y}" r="${s * 0.36}" fill="none" stroke="#ff2a2a" stroke-width="${s * 0.06}"/>`;
      o += txt(x, y, val, s * (String(val).length > 2 ? 0.24 : 0.3), "#fff");
    } else if (kind === "pijl-links" || kind === "pijl-rechts") {
      const d = kind === "pijl-links" ? -1 : 1;
      o += `<path d="M ${x - d * s * 0.26} ${y - s * 0.26} L ${x + d * s * 0.22} ${y + s * 0.22}" stroke="#fff" stroke-width="${sw}" stroke-linecap="round"/>`;
      o += `<path d="M ${x + d * s * 0.3} ${y + s * 0.3} L ${x + d * s * 0.3} ${y + s * 0.02} L ${x + d * s * 0.02} ${y + s * 0.3} Z" fill="#fff"/>`;
    } else if (kind === "groen") {
      o += `<path d="M ${x} ${y - s * 0.3} L ${x} ${y + s * 0.12}" stroke="#2bd35a" stroke-width="${sw}" stroke-linecap="round"/>`;
      o += `<path d="M ${x - s * 0.2} ${y + s * 0.06} L ${x + s * 0.2} ${y + s * 0.06} L ${x} ${y + s * 0.32} Z" fill="#2bd35a"/>`;
    } else if (kind === "einde") {
      o += `<circle cx="${x}" cy="${y}" r="${s * 0.34}" fill="none" stroke="#fff" stroke-width="${s * 0.045}"/>`;
      o += `<path d="M ${x - s * 0.24} ${y + s * 0.24} L ${x + s * 0.24} ${y - s * 0.24}" stroke="#fff" stroke-width="${s * 0.045}"/>`;
    } else if (kind === "leeg") {
      // uit
    }
    return o;
  }
  function matrix(spec) {
    return svgWrap([-0.58, -0.58, 1.16, 1.16], matrixTeken(spec.teken, spec.waarde, 0, 0, 1), "beeld matrix", "matrixbord");
  }
  function matrixRij(spec) {
    const n = spec.items.length;
    let o = `<rect x="0" y="0.95" width="${n * 1.2 + 0.2}" height="0.1" fill="#666"/>`;
    spec.items.forEach((it, i) => {
      o += matrixTeken(it.teken, it.waarde, 0.7 + i * 1.2, 0.5, 0.9);
      if (it.label) o += txt(0.7 + i * 1.2, 1.32, it.label, 0.22, "#333", 600);
    });
    return svgWrap([0, -0.05, n * 1.2 + 0.2, spec.items.some((i) => i.label) ? 1.6 : 1.15], o, "beeld matrix", "matrixborden");
  }

  function lichtKast(x, y, s, lit, blink) {
    let o = `<rect x="${x - 0.3 * s}" y="${y - 0.9 * s}" width="${0.6 * s}" height="${1.8 * s}" rx="${0.12 * s}" fill="#1d1d1d" stroke="#000" stroke-width="${0.02 * s}"/>`;
    [["rood", "#ff2a1a", -0.55], ["geel", "#ffb000", 0], ["groen", "#25c25a", 0.55]].forEach(([k, c, dy]) => {
      const on = k === lit;
      o += `<circle cx="${x}" cy="${y + dy * s}" r="${0.2 * s}" fill="${on ? c : "#3a3a3a"}" stroke="#000" stroke-width="${0.015 * s}"/>`;
      if (on && blink) for (let a = 0; a < 360; a += 45) {
        const ra = (a * Math.PI) / 180, c1 = 0.27 * s, c2 = 0.4 * s;
        o += `<line x1="${r2(x + Math.cos(ra) * c1)}" y1="${r2(y + dy * s + Math.sin(ra) * c1)}" x2="${r2(x + Math.cos(ra) * c2)}" y2="${r2(y + dy * s + Math.sin(ra) * c2)}" stroke="${c}" stroke-width="${0.05 * s}"/>`;
      }
    });
    return o;
  }
  function verkeerslicht(spec) {
    return svgWrap([-0.55, -1.0, 1.1, 2.0], lichtKast(0, 0, 1, spec.licht, spec.knippert), "beeld licht", "verkeerslicht");
  }

  function lampje(spec) {
    const soort = spec.soort;
    let o = `<rect x="-0.85" y="-0.55" width="1.7" height="1.1" rx="0.1" fill="#151515" stroke="#444" stroke-width="0.02"/>`;
    if (soort === "abs") {
      const c = "#ffaa00";
      o += `<circle cx="0" cy="0" r="0.3" fill="none" stroke="${c}" stroke-width="0.055"/>`;
      o += `<path d="M -0.4 -0.22 A 0.46 0.46 0 0 0 -0.4 0.22 M 0.4 -0.22 A 0.46 0.46 0 0 1 0.4 0.22" fill="none" stroke="${c}" stroke-width="0.055"/>`;
      o += txt(0, 0, "ABS", 0.2, c);
    } else if (soort === "olie") {
      const c = "#ff3b30";
      o += `<path d="M -0.42 -0.02 L -0.2 -0.12 L 0.18 -0.12 L 0.5 -0.26 L 0.24 0.16 L -0.2 0.16 Z" fill="none" stroke="${c}" stroke-width="0.05" stroke-linejoin="round"/>`;
      o += `<path d="M -0.1 -0.12 L -0.1 -0.2 M -0.18 -0.2 L -0.02 -0.2" stroke="${c}" stroke-width="0.05"/>`;
      o += `<path d="M 0.56 -0.06 q 0.03 0.08 0 0.12 q -0.04 -0.04 0 -0.12" fill="${c}"/>`;
    } else if (soort === "temperatuur") {
      const c = "#ff3b30";
      o += `<path d="M 0 -0.34 L 0 0.08" stroke="${c}" stroke-width="0.07" stroke-linecap="round"/>`;
      o += `<circle cx="0" cy="0.14" r="0.09" fill="${c}"/>`;
      o += `<path d="M 0.02 -0.26 h 0.14 M 0.02 -0.16 h 0.14 M 0.02 -0.06 h 0.14" stroke="${c}" stroke-width="0.035"/>`;
      o += `<path d="M -0.42 0.32 q 0.105 -0.08 0.21 0 t 0.21 0 t 0.21 0 t 0.21 0" fill="none" stroke="${c}" stroke-width="0.04"/>`;
    } else if (soort === "koffie") {
      const c = "#ffaa00";
      o += `<path d="M -0.26 -0.08 L 0.2 -0.08 L 0.16 0.26 L -0.22 0.26 Z" fill="none" stroke="${c}" stroke-width="0.05" stroke-linejoin="round"/>`;
      o += `<path d="M 0.19 0 q 0.16 0 0.13 0.1 q -0.03 0.08 -0.16 0.06" fill="none" stroke="${c}" stroke-width="0.045"/>`;
      o += `<path d="M -0.1 -0.16 q -0.06 -0.08 0 -0.16 M 0.04 -0.16 q -0.06 -0.08 0 -0.16" fill="none" stroke="${c}" stroke-width="0.035"/>`;
    } else if (soort === "rijstrook") {
      const c = "#ffaa00";
      o += `<path d="M -0.5 0.38 L -0.3 -0.38 M 0.5 0.38 L 0.3 -0.38" stroke="${c}" stroke-width="0.05" stroke-dasharray="0.12 0.08"/>`;
      o += `<rect x="-0.17" y="-0.12" width="0.34" height="0.4" rx="0.06" fill="none" stroke="${c}" stroke-width="0.05"/>`;
      o += `<path d="M -0.12 -0.02 h 0.24" stroke="${c}" stroke-width="0.04"/>`;
    }
    return svgWrap([-0.9, -0.6, 1.8, 1.2], o, "beeld lampje", "dashboardlampje");
  }

  /* ----------------------------------------------------------- weggebruikers */
  const DIMS = {
    auto: [4.4, 1.9], bestelbus: [5.4, 2.05], vrachtwagen: [11.0, 2.55], bus: [12.0, 2.55], tram: [16.0, 2.65],
    fiets: [2.7, 0.9], brommer: [2.6, 0.95], tractor: [4.0, 2.2], ambulance: [5.6, 2.1], politie: [4.6, 1.95],
  };

  function voertuig(v, u) {
    const soort = v.soort || "auto";
    const [L, W] = DIMS[soort] || DIMS.auto;
    const col = v.jij ? C.jij : kleur(v.kleur, soort === "fiets" || soort === "brommer" ? "#2e7d32" : KLEUR.geel);
    const h = v.h || 0;
    let g = `<g transform="translate(${X(v.x)} ${Y(v.y)}) rotate(${r2(-h)})">`;
    const R = (x, y, w, hh, fill, rx, extra) =>
      `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(hh)}" rx="${r2(rx || 0)}" fill="${fill}" ${extra || ""}/>`;
    if (soort === "fiets" || soort === "brommer") {
      g += R(-L / 2, -0.18, L, 0.36, "#333", 0.14);
      g += `<ellipse cx="-0.1" cy="0" rx="0.58" ry="0.82" fill="${col}" stroke="#222" stroke-width="0.07"/>`;
      g += `<circle cx="0.05" cy="0" r="${soort === "brommer" ? 0.46 : 0.42}" fill="${soort === "brommer" ? "#555" : "#f1c9a5"}" stroke="#222" stroke-width="0.05"/>`;
      if (v.kijkt) g += `<path d="M 0.35 -0.75 A 0.85 0.85 0 0 0 0.35 0.75" fill="none" stroke="#d40000" stroke-width="0.14"/>`;
      if (v.kind) g += `<circle cx="-0.85" cy="0" r="0.26" fill="#f1c9a5" stroke="#222" stroke-width="0.05"/>`;
    } else if (soort === "tram") {
      g += R(-L / 2, -W / 2, L, W, "#e9d54a", 0.8, 'stroke="#222" stroke-width="0.09"');
      g += `<line x1="${-L / 6}" y1="${-W / 2}" x2="${-L / 6}" y2="${W / 2}" stroke="#555" stroke-width="0.12"/>`;
      g += `<line x1="${L / 6}" y1="${-W / 2}" x2="${L / 6}" y2="${W / 2}" stroke="#555" stroke-width="0.12"/>`;
      g += R(L / 2 - 1.1, -W / 2 + 0.25, 0.6, W - 0.5, "#45535e");
      g += R(-L / 2 + 0.5, -W / 2 + 0.25, 0.6, W - 0.5, "#45535e");
    } else if (soort === "vrachtwagen" || soort === "bus") {
      g += R(-L / 2, -W / 2, L, W, kleur(v.kleur, soort === "bus" ? "#3b8b8f" : "#8a8f96"), 0.35, 'stroke="#222" stroke-width="0.09"');
      if (soort === "vrachtwagen") {
        g += R(L / 2 - 2.3, -W / 2, 2.3, W, "#c9c9c9", 0.35, 'stroke="#222" stroke-width="0.09"');
        g += R(L / 2 - 0.75, -W / 2 + 0.2, 0.45, W - 0.4, "#45535e");
      } else {
        g += R(L / 2 - 0.8, -W / 2 + 0.2, 0.5, W - 0.4, "#45535e");
        for (let k = 0; k < 5; k++) {
          g += R(-L / 2 + 1 + k * 2, -W / 2 + 0.15, 1.5, 0.3, "#cfe3ea");
          g += R(-L / 2 + 1 + k * 2, W / 2 - 0.45, 1.5, 0.3, "#cfe3ea");
        }
      }
    } else if (soort === "tractor") {
      g += R(-L / 2 + 0.2, -W / 2 - 0.15, 1.5, 0.55, "#222");
      g += R(-L / 2 + 0.2, W / 2 - 0.4, 1.5, 0.55, "#222");
      g += R(L / 2 - 1.1, -W / 2 + 0.05, 0.9, 0.35, "#222");
      g += R(L / 2 - 1.1, W / 2 - 0.4, 0.9, 0.35, "#222");
      g += R(-L / 2 + 0.4, -W / 2 + 0.45, L - 0.6, W - 0.9, "#3f8f3a", 0.2, 'stroke="#222" stroke-width="0.08"');
      g += R(-L / 2 + 0.5, -0.55, 1.3, 1.1, "#cfe3ea", 0, 'stroke="#222" stroke-width="0.05"');
    } else {
      const body = soort === "ambulance" ? "#f4f4f4" : soort === "politie" ? "#f4f4f4" : col;
      g += R(-L / 2, -W / 2, L, W, body, 0.4, 'stroke="#1a1a1a" stroke-width="0.09"');
      g += R(L / 2 - 1.55, -W / 2 + 0.22, 0.65, W - 0.44, "#3b4752", 0.12);
      g += R(-L / 2 + 0.35, -W / 2 + 0.28, 0.45, W - 0.56, "#3b4752", 0.1);
      if (soort === "ambulance") {
        g += R(-L / 2, -0.25, L - 1.6, 0.5, "#e6c200");
        g += R(-0.6, -0.25, 1.2, 0.5, C.red) + R(-0.25, -0.6, 0.5, 1.2, C.red);
      }
      if (soort === "politie") {
        g += R(-L / 2, -0.22, L - 1.6, 0.44, "#1f4fbf");
        g += R(-L / 2 + 0.1, -W / 2 + 0.05, 0.4, 0.3, "#e85a1b") + R(-L / 2 + 0.1, W / 2 - 0.35, 0.4, 0.3, "#e85a1b");
      }
      if (v.zwaailicht) {
        g += `<circle cx="${L / 2 - 2.1}" cy="-0.35" r="0.3" fill="#2f6bff"/><circle cx="${L / 2 - 2.1}" cy="0.35" r="0.3" fill="#2f6bff"/>`;
        for (let a = 0; a < 360; a += 45) {
          const ra = (a * Math.PI) / 180;
          g += `<line x1="${r2(L / 2 - 2.1 + Math.cos(ra) * 0.9)}" y1="${r2(Math.sin(ra) * 0.9)}" x2="${r2(L / 2 - 2.1 + Math.cos(ra) * 1.4)}" y2="${r2(Math.sin(ra) * 1.4)}" stroke="#2f6bff" stroke-width="0.12"/>`;
        }
      }
      if (v.portier) g += `<line x1="${L / 2 - 1.7}" y1="${-W / 2}" x2="${L / 2 - 2.5}" y2="${-W / 2 - 1.1}" stroke="#1a1a1a" stroke-width="0.22" stroke-linecap="round"/>`;
      if (v.achteruit) {
        g += R(-L / 2 - 0.05, -W / 2 + 0.12, 0.28, 0.42, "#ffffff", 0, 'stroke="#555" stroke-width="0.05"') + R(-L / 2 - 0.05, W / 2 - 0.54, 0.28, 0.42, "#ffffff", 0, 'stroke="#555" stroke-width="0.05"');
        for (const sy of [-W / 2 + 0.33, W / 2 - 0.33]) for (const dy of [-0.35, 0, 0.35]) g += `<line x1="${-L / 2 - 0.35}" y1="${r2(sy + dy * 0.5)}" x2="${-L / 2 - 0.95}" y2="${r2(sy + dy * 1.6)}" stroke="#fff6b0" stroke-width="0.12"/>`;
      }
      if (v.alarm) {
        [[L / 2 - 0.15, -W / 2 + 0.12], [L / 2 - 0.15, W / 2 - 0.12], [-L / 2 + 0.15, -W / 2 + 0.12], [-L / 2 + 0.15, W / 2 - 0.12]].forEach(([sx, sy]) => {
          g += `<circle cx="${sx}" cy="${sy}" r="0.28" fill="${C.amber}" stroke="#7a4a00" stroke-width="0.05"/>`;
        });
      }
    }
    if (v.knipper === "L" || v.knipper === "R") {
      const sy = v.knipper === "L" ? -(W / 2 - 0.12) : W / 2 - 0.12;
      const yy = v.knipper === "L" ? -1 : 1;
      [L / 2 - 0.15, -L / 2 + 0.15].forEach((sx) => {
        g += `<circle cx="${sx}" cy="${sy}" r="0.3" fill="${C.amber}" stroke="#7a4a00" stroke-width="0.05"/>`;
        const sg = sx > 0 ? 1 : -1;
        [[0.55 * sg, 0], [0.4 * sg, 0.4 * yy], [0, 0.55 * yy]].forEach(([dx, dy]) => {
          g += `<line x1="${r2(sx + dx * 0.7)}" y1="${r2(sy + dy * 0.7)}" x2="${r2(sx + dx * 1.35)}" y2="${r2(sy + dy * 1.35)}" stroke="${C.amber}" stroke-width="0.12"/>`;
        });
      });
    }
    if (v.remlicht) {
      g += R(-L / 2 - 0.05, -W / 2 + 0.1, 0.25, 0.45, "#ff1a1a") + R(-L / 2 - 0.05, W / 2 - 0.55, 0.25, 0.45, "#ff1a1a");
    }
    g += `</g>`;
    if (v.jij) g += tagBox(v.x, v.y, "JIJ", u * 0.85, "#fff", C.jij, "#fff");
    else if (v.label) g += letterRond(v.x + (v.lx || 0), v.y + (v.ly || 0), v.label, u);
    return g;
  }

  function persoon(p, u) {
    let o = `<g transform="translate(${X(p.x)} ${Y(p.y)}) rotate(${r2(-(p.h || 0))})">`;
    const col = kleur(p.kleur, "#c0392b");
    const sc = p.kind ? 0.85 : 1.15;
    o += `<ellipse cx="0" cy="0" rx="${0.62 * sc}" ry="${0.95 * sc}" fill="${col}" stroke="#222" stroke-width="0.08"/>`;
    o += `<circle cx="0" cy="0" r="${0.46 * sc}" fill="#f1c9a5" stroke="#222" stroke-width="0.07"/>`;
    if (p.stok) o += `<line x1="0.3" y1="0.1" x2="1.4" y2="0.9" stroke="#fff" stroke-width="0.22"/><line x1="0.3" y1="0.1" x2="1.4" y2="0.9" stroke="#222" stroke-width="0.04"/>`;
    if (p.rollator) o += `<rect x="0.5" y="-0.55" width="0.7" height="1.1" fill="none" stroke="#555" stroke-width="0.12"/>`;
    o += `</g>`;
    if (p.label) o += tagBox(p.x, p.y + 1.6, p.label, u * 0.75);
    return o;
  }

  function dier(d) {
    const col = d.soort === "ree" ? "#9a6b3f" : "#7a5230";
    const L = d.soort === "ree" ? 1.5 : 0.9;
    let o = `<g transform="translate(${X(d.x)} ${Y(d.y)}) rotate(${r2(-(d.h || 0))})">`;
    o += `<ellipse cx="0" cy="0" rx="${L / 2}" ry="${L * 0.22}" fill="${col}" stroke="#222" stroke-width="0.05"/>`;
    o += `<circle cx="${L / 2 + 0.12}" cy="0" r="${L * 0.16}" fill="${col}" stroke="#222" stroke-width="0.05"/>`;
    o += `</g>`;
    return o;
  }

  function letterRond(x, y, t, u) {
    const r = 0.95 * u;
    return `<circle cx="${X(x)}" cy="${Y(y)}" r="${r2(r)}" fill="#fff" stroke="#111" stroke-width="${r2(0.14 * u)}"/>` +
      txt(X(x), Y(y), t, 1.25 * u, "#111", 700);
  }

  function tagBox(x, y, t, u, fill, bg, fg) {
    const fs = 1.05 * u;
    const w = String(t).length * fs * 0.56 + fs * 0.9, h = fs * 1.55;
    return `<rect x="${r2(X(x) - w / 2)}" y="${r2(Y(y) - h / 2)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(h * 0.3)}" fill="${bg || "#fff"}" stroke="${fg ? "#fff" : "#888"}" stroke-width="${r2(0.08 * u)}" fill-opacity="${bg ? 1 : 0.95}"/>` +
      txt(X(x), Y(y), t, fs, fg || "#222", bg ? 700 : 500);
  }

  function pijl(p, u, mid) {
    const P = p.pts;
    let d;
    if (P.length === 3) d = `M ${X(P[0][0])} ${Y(P[0][1])} Q ${X(P[1][0])} ${Y(P[1][1])} ${X(P[2][0])} ${Y(P[2][1])}`;
    else d = "M " + P.map((q) => `${X(q[0])} ${Y(q[1])}`).join(" L ");
    const w = (p.dun ? 0.14 : 0.2) * u * 1.0;
    const col = p.kleur || "#1b1b1b";
    return `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="0.8" stroke-width="${r2(w)}" stroke-dasharray="${r2(0.75 * u)} ${r2(0.4 * u)}" marker-end="url(#${mid})"/>`;
  }

  /* ----------------------------------------------------------- weg-elementen */
  function rect(x1, y1, x2, y2, fill, extra) {
    const x = Math.min(x1, x2), y = Math.max(y1, y2);
    return `<rect x="${X(x)}" y="${Y(y)}" width="${r2(Math.abs(x2 - x1))}" height="${r2(Math.abs(y2 - y1))}" fill="${fill}" ${extra || ""}/>`;
  }
  function lijn(a, b, stijl, kl, w) {
    const col = kl === "geel" ? C.yellow : "#fff";
    const sw = w || (stijl === "blok" ? 0.3 : 0.16);
    const dash = stijl === "onderbroken" ? 'stroke-dasharray="2 2"' : stijl === "blok" ? 'stroke-dasharray="0.9 0.7"' :
      stijl === "geel-onderbroken" ? 'stroke-dasharray="1 0.6"' : "";
    return `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" stroke="${col}" stroke-width="${sw}" ${dash}/>`;
  }
  // haaientanden: rij driehoeken van (x1,y) tot (x2,y) in een lokaal assenstelsel; punt = "omlaag|omhoog|links|rechts"
  function tanden(t) {
    let o = "";
    const w = 0.75, gap = 0.12, len = 1.15;
    const vert = t.punt === "links" || t.punt === "rechts";
    const a0 = vert ? Math.min(t.y1, t.y2) : Math.min(t.x1, t.x2);
    const a1 = vert ? Math.max(t.y1, t.y2) : Math.max(t.x1, t.x2);
    let a = a0 + 0.08;
    while (a + w <= a1 + 0.01) {
      let tri;
      if (t.punt === "omlaag") tri = [[a, t.y], [a + w, t.y], [a + w / 2, t.y - len]];
      else if (t.punt === "omhoog") tri = [[a, t.y], [a + w, t.y], [a + w / 2, t.y + len]];
      else if (t.punt === "links") tri = [[t.x, a], [t.x, a + w], [t.x - len, a + w / 2]];
      else tri = [[t.x, a], [t.x, a + w], [t.x + len, a + w / 2]];
      o += `<polygon points="${pts(tri)}" fill="#fff"/>`;
      a += w + gap;
    }
    return o;
  }
  function zebra(z) {
    let o = "";
    if (z.richting === "v") { // strepen verticaal, oversteek van boven naar beneden (weg loopt oost-west)
      for (let y = Math.min(z.y1, z.y2) + 0.2; y < Math.max(z.y1, z.y2) - 0.3; y += 1.0)
        o += rect(z.x1, y, z.x2, y + 0.55, "#fff");
    } else {
      for (let x = Math.min(z.x1, z.x2) + 0.2; x < Math.max(z.x1, z.x2) - 0.3; x += 1.0)
        o += rect(x, z.y1, x + 0.55, z.y2, "#fff");
    }
    return o;
  }
  function wegpijl(p) {
    // pijlmarkering op het wegdek, wijzend in richting h (graden), vorm: rechtdoor|links|rechts|rechtdoor-links|rechtdoor-rechts
    const s = p.s || 1;
    let shape = "";
    const shaft = (x2, y2) => `M 0 2.4 L 0 ${y2}`;
    const head = (x, y, ang) => {
      const a = (ang * Math.PI) / 180, hl = 0.9, hw = 0.55;
      const bx = x - Math.cos(a) * hl, by = y - Math.sin(a) * hl;
      const nx = -Math.sin(a) * hw, ny = Math.cos(a) * hw;
      return `<polygon points="${r2(x)},${r2(y)} ${r2(bx + nx)},${r2(by + ny)} ${r2(bx - nx)},${r2(by - ny)}" fill="#fff"/>`;
    };
    // lokaal: pijl wijst naar -y (SVG omhoog)
    let o = `<g transform="translate(${X(p.x)} ${Y(p.y)}) rotate(${r2(90 - (p.h == null ? 90 : p.h))}) scale(${s})">`;
    const vorm = p.vorm || "rechtdoor";
    o += `<path d="M 0 2.4 L 0 -1.3" stroke="#fff" stroke-width="0.28" fill="none"/>`;
    if (vorm.includes("rechtdoor")) o += head(0, -2.2, -90);
    else o = o.replace('L 0 -1.3"', 'L 0 -0.6"');
    if (vorm.includes("links")) o += `<path d="M 0 0.2 Q 0 -0.9 -1.0 -0.9" stroke="#fff" stroke-width="0.28" fill="none"/>` + head(-1.8, -0.9, 180);
    if (vorm.includes("rechts")) o += `<path d="M 0 0.2 Q 0 -0.9 1.0 -0.9" stroke="#fff" stroke-width="0.28" fill="none"/>` + head(1.8, -0.9, 0);
    o += `</g>`;
    return o;
  }

  function element(e, u, mid) {
    switch (e.el) {
      case "weg": return rect(e.x1, e.y1, e.x2, e.y2, C.asphalt);
      case "stoep": return rect(e.x1, e.y1, e.x2, e.y2, C.sidewalk);
      case "fietspad": return rect(e.x1, e.y1, e.x2, e.y2, C.bike);
      case "zand": return rect(e.x1, e.y1, e.x2, e.y2, C.dirt);
      case "gras": return rect(e.x1, e.y1, e.x2, e.y2, C.grass);
      case "vlak": return rect(e.x1, e.y1, e.x2, e.y2, kleur(e.kleur, "#a3a6aa"), e.rand ? `stroke="${e.rand}" stroke-width="0.12"` : "");
      case "veelhoek": return `<polygon points="${pts(e.pts)}" fill="${e.kleur === "weg" ? C.asphalt : kleur(e.kleur, C.asphalt)}"/>`;
      case "huis": return rect(e.x, e.y, e.x + (e.w || 7), e.y + (e.h || 6), C.house, `stroke="${C.houseEdge}" stroke-width="0.12"`);
      case "boom": return `<circle cx="${X(e.x)}" cy="${Y(e.y)}" r="${e.r || 1.8}" fill="#6f9a4a" stroke="#4d7232" stroke-width="0.15"/>`;
      case "heg": return rect(e.x1, e.y1, e.x2, e.y2, "#5e8a3c", 'stroke="#456b2b" stroke-width="0.12"');
      case "lijn": return lijn(e.a, e.b, e.stijl || "doorgetrokken", e.kleur, e.dikte);
      case "haaientanden": return tanden(e);
      case "zebra": return zebra(e);
      case "wegpijl": return wegpijl(e);
      case "wegtekst":
        return `<g transform="translate(${X(e.x)} ${Y(e.y)}) rotate(${r2(90 - (e.h == null ? 90 : e.h))})">` + txt(0, 0, e.tekst, e.grootte || 1.6, "#fff", 700) + `</g>`;
      case "rails":
        return lijn(e.a.map((v, i) => v + (i === 1 ? -0.72 : 0)), e.b.map((v, i) => v + (i === 1 ? -0.72 : 0)), "doorgetrokken", "#55595e", 0.16)
          .replace('stroke="#fff"', 'stroke="#55595e"') +
          lijn(e.a.map((v, i) => v + (i === 1 ? 0.72 : 0)), e.b.map((v, i) => v + (i === 1 ? 0.72 : 0)), "doorgetrokken", "#55595e", 0.16)
            .replace('stroke="#fff"', 'stroke="#55595e"');
      case "voertuig": return voertuig(e, u);
      case "persoon": return persoon(e, u);
      case "dier": return dier(e);
      case "bal":
        return `<circle cx="${X(e.x)}" cy="${Y(e.y)}" r="0.6" fill="#ff6b1a" stroke="#7a2b00" stroke-width="0.08"/>`;
      case "pijl": return pijl(e, u, mid);
      case "bord": return bord(e.code, X(e.x), Y(e.y), e.s || 2.8 * u, e.waarde);
      case "licht": return lichtKast(X(e.x), Y(e.y), e.s || 1.6 * u, e.licht, e.knippert);
      case "label": return tagBox(e.x, e.y, e.tekst, u * (e.klein ? 0.8 : 0.95));
      case "letter": return letterRond(e.x, e.y, e.tekst, u);
      case "plek": {
        const y0 = Math.min(e.y1, e.y2), y1 = Math.max(e.y1, e.y2);
        return rect(e.x1, y0, e.x2, y1, "none", `stroke="#111" stroke-width="0.14" stroke-dasharray="0.5 0.3"`) +
          letterRond((e.x1 + e.x2) / 2, (y0 + y1) / 2, e.tekst, u * 0.85);
      }
      case "maat": {
        const y = e.y;
        return `<line x1="${X(e.x1)}" y1="${Y(y)}" x2="${X(e.x2)}" y2="${Y(y)}" stroke="#222" stroke-width="0.12" marker-start="url(#${mid}s)" marker-end="url(#${mid}s)"/>` +
          tagBox((e.x1 + e.x2) / 2, y + 1.3, e.tekst, u * 0.7);
      }
      default: return "";
    }
  }

  /* ----------------------------------------------------------------- scènes */
  function defs(mid) {
    return `<defs><marker id="${mid}" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4.2" markerHeight="4.2" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#1b1b1b" fill-opacity="0.85"/></marker>` +
      `<marker id="${mid}s" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="#222"/></marker></defs>`;
  }
  function frame(vb, inner, label) {
    const [x0, y0, w, h] = vb;
    return svgWrap(vb, inner + `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="none" stroke="#999" stroke-width="${r2(w / 300)}"/>`, "beeld scene", label);
  }

  const ARM = { S: 0, E: 90, N: 180, W: 270, Z: 0, O: 90 };
  function armPos(arm, d, off) {
    const a = ARM[arm];
    return { p: rot([off == null ? RW / 2 : off, -d], a), h: 90 + a };
  }
  function armPad(arm, mv, d0, ext) {
    const a = ARM[arm], c = RW / 2;
    let P;
    if (mv === "rechtdoor") P = [[c, -d0], [c, ext]];
    else if (mv === "rechts") P = [[c, -d0], [c, -c], [ext, -c]];
    else if (mv === "links") P = [[c, -d0], [c, c], [-ext, c]];
    else return null;
    return P.map((q) => rot(q, a));
  }

  function kruispunt(s) {
    const ext = 30, view = s.zicht || 17, u = (2 * view) / 34;
    const mid = "m" + ++uid;
    const arms = s.armen || ["N", "E", "S", "W"];
    const zand = s.onverhard || [];
    const sw = s.stoepen === false ? 0 : 2.2;
    let o = defs(mid) + rect(-ext, -ext, ext, ext, C.grass);
    if (sw) {
      arms.forEach((arm) => {
        if (zand.includes(arm)) return;
        const a = ARM[arm];
        o += `<polygon points="${pts([[-RW - sw, 0], [RW + sw, 0], [RW + sw, -ext], [-RW - sw, -ext]].map((q) => rot(q, a)))}" fill="${C.sidewalk}"/>`;
      });
      o += rect(-RW - sw, -RW - sw, RW + sw, RW + sw, C.sidewalk);
    }
    arms.forEach((arm) => {
      const a = ARM[arm];
      o += `<polygon points="${pts([[-RW, 0], [RW, 0], [RW, -ext], [-RW, -ext]].map((q) => rot(q, a)))}" fill="${zand.includes(arm) ? C.dirt : C.asphalt}"/>`;
    });
    o += rect(-RW, -RW, RW, RW, C.asphalt);
    (s.fietspaden || []).forEach((arm) => { // fietspad langs de weg aan beide kanten van een arm, plus oversteek
      const a = ARM[arm];
      [[RW + sw + 0.6, RW + sw + 2.9], [-RW - sw - 2.9, -RW - sw - 0.6]].forEach(([q1, q2]) => {
        o += `<polygon points="${pts([[q1, -RW - sw], [q2, -RW - sw], [q2, -ext], [q1, -ext]].map((q) => rot(q, a)))}" fill="${C.bike}"/>`;
      });
    });
    if (s.tramrails) {
      const [a1, a2] = s.tramrails === "NS" ? [[-RW / 2, -ext], [-RW / 2, ext]] : [[-ext, -RW / 2], [ext, -RW / 2]];
      if (s.tramrails === "NS") {
        [-0.72, 0.72].forEach((dx) => { o += `<line x1="${X(-RW / 2 + dx)}" y1="${Y(-ext)}" x2="${X(-RW / 2 + dx)}" y2="${Y(ext)}" stroke="#55595e" stroke-width="0.16"/>`; });
      } else {
        [-0.72, 0.72].forEach((dy) => { o += `<line x1="${X(-ext)}" y1="${Y(-RW / 2 + dy)}" x2="${X(ext)}" y2="${Y(-RW / 2 + dy)}" stroke="#55595e" stroke-width="0.16"/>`; });
      }
    }
    arms.forEach((arm) => {
      if (zand.includes(arm) || s.geenMiddenstreep) return;
      const a = ARM[arm];
      for (let y = -RW - 1.5; y > -ext; y -= 4) {
        const p1 = rot([0, y], a), p2 = rot([0, y - 2], a);
        o += `<line x1="${X(p1[0])}" y1="${Y(p1[1])}" x2="${X(p2[0])}" y2="${Y(p2[1])}" stroke="#fff" stroke-width="0.15"/>`;
      }
    });
    (s.zebrapaden || []).forEach((arm) => {
      const a = ARM[arm];
      for (let x = -RW + 0.2; x < RW - 0.3; x += 1.0) {
        o += `<polygon points="${pts([[x, -RW - 1.0], [x + 0.55, -RW - 1.0], [x + 0.55, -RW - 4.0], [x, -RW - 4.0]].map((q) => rot(q, a)))}" fill="#fff"/>`;
      }
    });
    (s.haaientanden || []).forEach((h) => {
      const arm = typeof h === "string" ? h : h.arm;
      const afstand = typeof h === "string" ? ((s.zebrapaden || []).includes(arm) ? 4.6 : 0.6) : h.afstand || 0.6;
      const a = ARM[arm];
      let x = 0.1;
      while (x + 0.75 <= RW + 0.01) {
        const tri = [[x, -RW - afstand], [x + 0.75, -RW - afstand], [x + 0.375, -RW - afstand - 1.2]].map((q) => rot(q, a));
        o += `<polygon points="${pts(tri)}" fill="#fff"/>`;
        x += 0.87;
      }
    });
    (s.stopstrepen || []).forEach((arm) => {
      const a = ARM[arm];
      const p1 = rot([0, -RW - 0.8], a), p2 = rot([RW, -RW - 0.8], a);
      o += `<line x1="${X(p1[0])}" y1="${Y(p1[1])}" x2="${X(p2[0])}" y2="${Y(p2[1])}" stroke="#fff" stroke-width="0.5"/>`;
    });
    (s.extra || []).forEach((e) => { if (e.laag === "onder") o += element(e, u, mid); });
    (s.borden || []).forEach((b) => {
      const a = ARM[b.arm];
      const p = rot([(b.kant === "links" ? -1 : 1) * (RW + 2.9), -RW - (b.terug || 4.2)], a);
      o += bord(b.code, X(p[0]), Y(p[1]), b.s || 2.9 * u, b.waarde);
    });
    (s.lichten || []).forEach((l) => {
      const a = ARM[l.arm];
      const p = rot([RW + 2.4, -RW - 1.4], a);
      o += lichtKast(X(p[0]), Y(p[1]), 1.6 * u, l.licht, l.knippert);
    });
    // voertuigen
    const later = [];
    (s.voertuigen || []).forEach((v) => {
      let x = v.x, y = v.y, h = v.h;
      if (v.arm) {
        const ap = armPos(v.arm, v.d || 10, v.strook);
        x = ap.p[0]; y = ap.p[1]; h = ap.h;
      }
      const vv = Object.assign({}, v, { x, y, h });
      if (v.arm && v.beweging) {
        const L = (DIMS[v.soort || "auto"] || DIMS.auto)[0];
        const P = armPad(v.arm, v.beweging, (v.d || 10) - L / 2 - 0.6, view - 1.2);
        if (P) {
          if (v.strook != null) P[0] = rot([v.strook, -((v.d || 10) - L / 2 - 0.6)], ARM[v.arm]);
          o += pijl({ pts: P, dun: v.soort === "fiets" }, u, mid);
        }
      }
      later.push(vv);
    });
    (s.extra || []).forEach((e) => { if (e.laag !== "onder" && e.el !== "label") later.push(e); });
    later.forEach((v) => { o += v.el ? element(v, u, mid) : voertuig(v, u); });
    (s.extra || []).forEach((e) => { if (e.el === "label") o += element(e, u, mid); });
    if (s.label) o += tagBox(-view + s.label.length * 0.33 * u + 1.2 * u, view - 1.6 * u, s.label, u * 0.9);
    return frame([-view, -view, 2 * view, 2 * view], o, "kruispunt");
  }

  function rotonde(s) {
    const ext = 30, view = s.zicht || 25.5, u = (2 * view) / 40;
    const mid = "m" + ++uid;
    const Ri = 5.5, Ro = 11.0, Bi = 16.5, Bo = 19.0;
    const fp = s.fietspad || "geen";
    let o = defs(mid) + rect(-ext, -ext, ext, ext, C.grass);
    const ring = (r1, r2_, fill) => `<path d="M ${-r2_} 0 A ${r2_} ${r2_} 0 1 0 ${r2_} 0 A ${r2_} ${r2_} 0 1 0 ${-r2_} 0 Z M ${-r1} 0 A ${r1} ${r1} 0 1 1 ${r1} 0 A ${r1} ${r1} 0 1 1 ${-r1} 0 Z" fill="${fill}" fill-rule="evenodd"/>`;
    if (fp !== "geen") o += ring(Bi, Bo, fp === "voorrang" ? C.bike : C.bikeOut);
    ["N", "E", "S", "W"].forEach((arm) => {
      const a = ARM[arm];
      o += `<polygon points="${pts([[-RW, -Ro + 1], [RW, -Ro + 1], [RW, -ext], [-RW, -ext]].map((q) => rot(q, a)))}" fill="${C.asphalt}"/>`;
      o += `<polygon points="${pts([[-0.5, -Ro - 0.6], [0.5, -Ro - 0.6], [0.5, -Ro - 7], [-0.5, -Ro - 7]].map((q) => rot(q, a)))}" fill="#bfc8b0" stroke="#fff" stroke-width="0.1"/>`;
      const teeth = (x0, x1, y0, dir) => {
        let x = x0 + 0.1, r = "";
        while (x + 0.75 <= x1 + 0.01) {
          r += `<polygon points="${pts([[x, y0], [x + 0.75, y0], [x + 0.375, y0 + dir * 1.1]].map((q) => rot(q, a)))}" fill="#fff"/>`;
          x += 0.87;
        }
        return r;
      };
      if (fp === "voorrang") {
        o += `<polygon points="${pts([[-RW, -Bi], [RW, -Bi], [RW, -Bo], [-RW, -Bo]].map((q) => rot(q, a)))}" fill="${C.bike}"/>`;
        [-Bi + 0.15, -Bo - 0.15].forEach((yy) => {
          for (let xx = -RW; xx < RW; xx += 1.0) {
            const p1 = rot([xx, yy], a), p2 = rot([xx + 0.5, yy], a);
            o += `<line x1="${X(p1[0])}" y1="${Y(p1[1])}" x2="${X(p2[0])}" y2="${Y(p2[1])}" stroke="#fff" stroke-width="0.22"/>`;
          }
        });
        o += teeth(0, RW, -Bo - 0.5, -1);
        o += teeth(-RW, 0, -Bi + 0.5, 1);
      } else if (fp === "geenvoorrang") {
        [-1, 1].forEach((side) => {
          const xe = side * (RW + 0.5);
          for (let k = 0; k < 3; k++) {
            const yy = -Bi - 0.2 - k * 0.8;
            o += `<polygon points="${pts([[xe, yy], [xe, yy - 0.65], [xe + side * 1.1, yy - 0.325]].map((q) => rot(q, a)))}" fill="#fff"/>`;
          }
        });
      }
      if (s.haaientanden !== false) o += teeth(0, RW, -Ro - 0.4, -1);
      for (let y = -Ro - 8; y > -ext; y -= 4) {
        const p1 = rot([0, y], a), p2 = rot([0, y - 2], a);
        o += `<line x1="${X(p1[0])}" y1="${Y(p1[1])}" x2="${X(p2[0])}" y2="${Y(p2[1])}" stroke="#fff" stroke-width="0.13"/>`;
      }
    });
    o += ring(Ri, Ro, C.asphalt);
    o += `<circle cx="0" cy="0" r="${Ri + 1.0}" fill="none" stroke="#c9c9c9" stroke-width="0.4"/>`;
    o += `<circle cx="0" cy="0" r="${Ri}" fill="#b5cc95" stroke="#fff" stroke-width="0.15"/>`;
    // voertuigen: {ring: hoek, straal} of {x,y,h} of {arm,d}
    (s.voertuigen || []).forEach((v) => {
      let vv = Object.assign({}, v);
      if (v.ring != null) {
        const R = v.straal || (v.soort === "fiets" ? (Bi + Bo) / 2 : (Ri + Ro) / 2 + 0.3);
        const t = (v.ring * Math.PI) / 180;
        vv.x = R * Math.cos(t); vv.y = R * Math.sin(t);
        vv.h = v.ring + (v.tegenklok === false ? -90 : 90);
      } else if (v.arm) {
        const ap = armPos(v.arm, v.d || 20, v.strook);
        vv.x = ap.p[0]; vv.y = ap.p[1]; vv.h = v.uit ? ap.h + 180 : ap.h;
        if (v.uit) { const q = rot([-RW / 2, -(v.d || 14)], ARM[v.arm]); vv.x = q[0]; vv.y = q[1]; }
      }
      o += voertuig(vv, u);
    });
    (s.extra || []).forEach((e) => { o += element(e, u, mid); });
    if (s.label) o += tagBox(-view + s.label.length * 0.33 * u + 1.2 * u, view - 1.6 * u, s.label, u * 0.9);
    return frame([-view, -view, 2 * view, 2 * view], o, "rotonde");
  }

  /* weg: rechte weg oost-west. Rijstrook naar het oosten: y -3,5..0; naar het westen: 0..3,5 */
  function weg(s) {
    const bw = s.breedte || 40, bh = s.hoogte || 22;
    const u = bw / 40;
    const mid = "m" + ++uid;
    const x0 = -bw / 2, x1 = bw / 2, y0 = -bh / 2, y1 = bh / 2;
    const w0 = s.rijbaan ? s.rijbaan[0] : -RW, w1 = s.rijbaan ? s.rijbaan[1] : RW;
    let o = defs(mid) + rect(x0, y0, x1, y1, C.grass);
    const stoep = s.stoepen === undefined ? !s.landelijk : s.stoepen;
    let top = w1, bot = w0;
    (s.zijwegen || []).forEach((z) => {
      const b = z.breedte || 7;
      if (z.kant === "links") o += rect(z.x - b / 2, w1 - 0.1, z.x + b / 2, y1 + 1, z.zand ? C.dirt : C.asphalt);
      else o += rect(z.x - b / 2, y0 - 1, z.x + b / 2, w0 + 0.1, z.zand ? C.dirt : C.asphalt);
    });
    if (s.fietspad === "rechts" || s.fietspad === "beide") { o += rect(x0, bot - 2.4 - (stoep ? 0 : 1.2), x1, bot - (stoep ? 0 : 1.2), C.bike); bot -= 2.4 + (stoep ? 0 : 1.2); }
    if (s.fietspad === "links" || s.fietspad === "beide") { o += rect(x0, top + (stoep ? 0 : 1.2), x1, top + 2.4 + (stoep ? 0 : 1.2), C.bike); top += 2.4 + (stoep ? 0 : 1.2); }
    if (stoep) { o += rect(x0, top, x1, top + 2.6, C.sidewalk) + rect(x0, bot - 2.6, x1, bot, C.sidewalk); }
    o += rect(x0, w0, x1, w1, C.asphalt);
    (s.zijwegen || []).forEach((z) => {
      const b = z.breedte || 7;
      if (z.kant === "links") o += rect(z.x - b / 2, w1 - 0.1, z.x + b / 2, y1 + 1, z.zand ? C.dirt : C.asphalt);
      else o += rect(z.x - b / 2, y0 - 1, z.x + b / 2, w0 + 0.1, z.zand ? C.dirt : C.asphalt);
    });
    const gaps = (s.zijwegen || []).map((z) => [z.x - (z.breedte || 7) / 2 - 0.5, z.x + (z.breedte || 7) / 2 + 0.5]);
    const midden = s.middenstreep || "onderbroken";
    if (midden !== "geen") {
      const ym = s.middenY != null ? s.middenY : 0;
      if (midden === "doorgetrokken") o += lijn([x0, ym], [x1, ym], "doorgetrokken");
      else if (midden === "dubbel-onderbroken-rechts") { // aan de zuidkant (jouw kant, rijrichting oost) onderbroken
        o += lijn([x0, ym + 0.32], [x1, ym + 0.32], "doorgetrokken") + lijn([x0, ym - 0.32], [x1, ym - 0.32], "onderbroken");
      } else {
        for (let x = x0; x < x1; x += 4) {
          if (gaps.some(([a, b]) => x + 2 > a && x < b)) continue;
          o += lijn([x, ym], [x + 2, ym], "doorgetrokken", null, 0.15);
        }
      }
    }
    if (s.landelijk) {
      o += lijn([x0, w0 + 0.3], [x1, w0 + 0.3], "onderbroken", null, 0.1) + lijn([x0, w1 - 0.3], [x1, w1 - 0.3], "onderbroken", null, 0.1);
    }
    const lab = [];
    (s.elementen || []).forEach((e) => { if (e.el === "label") lab.push(e); else o += element(e, u, mid); });
    lab.forEach((e) => { o += element(e, u, mid); });
    if (s.label) o += tagBox(x0 + s.label.length * 0.33 * u + 1.2 * u, y1 - 1.6 * u, s.label, u * 0.9);
    return frame([x0, -y1, bw, bh], o, "weg");
  }

  /* snelweg: rijbaan naar het oosten met n stroken (van onder naar boven: rechts .. links) */
  function snelweg(s) {
    const bw = s.breedte || 44, bh = s.hoogte || 26;
    const u = bw / 44;
    const mid = "m" + ++uid;
    const n = s.stroken || 2;
    const x0 = -bw / 2, x1 = bw / 2, y0 = -bh / 2, y1 = bh / 2;
    const base = s.basis != null ? s.basis : -RW; // onderkant rechterstrook
    let o = defs(mid) + rect(x0, y0, x1, y1, C.grass);
    const top = base + n * RW;
    if (s.vluchtstrook) o += rect(x0, base - 3.0, x1, base, C.asphalt);
    o += rect(x0, base, x1, top, C.asphalt);
    if (s.invoegstrook) {
      const e = s.invoegstrook;
      o += `<polygon points="${pts([[x0, base - RW], [e.eind, base - RW], [e.eind + 10, base], [x0, base]])}" fill="${C.asphalt}"/>`;
      o += `<polygon points="${pts([[x0, base - RW - 10], [x0, base - RW - 5], [e.start - 6, base - RW], [e.start + 4, base - RW]])}" fill="${C.asphalt}"/>`;
      for (let x = e.start; x < e.eind; x += 1.6) o += lijn([x, base], [x + 0.8, base], "doorgetrokken", null, 0.3);
    }
    if (s.uitvoegstrook) {
      const e = s.uitvoegstrook;
      o += `<polygon points="${pts([[e.start - 10, base], [e.start, base - RW], [x1, base - RW], [x1, base]])}" fill="${C.asphalt}"/>`;
      for (let x = e.start; x < x1; x += 1.6) o += lijn([x, base], [x + 0.8, base], "doorgetrokken", null, 0.3);
    }
    o += rect(x0, top + 0.6, x1, top + 0.85, "#777");
    o += lijn([x0, top - 0.3], [x1, top - 0.3], "doorgetrokken", null, 0.13);
    if (!s.invoegstrook && !s.uitvoegstrook) o += lijn([x0, base + 0.3], [x1, base + 0.3], "doorgetrokken", null, 0.13);
    for (let k = 1; k < n; k++) for (let x = x0; x < x1; x += 9) o += lijn([x, base + k * RW], [x + 3, base + k * RW], "doorgetrokken", null, 0.15);
    const lab = [];
    (s.elementen || []).forEach((e) => { if (e.el === "label") lab.push(e); else o += element(e, u, mid); });
    lab.forEach((e) => { o += element(e, u, mid); });
    if (s.label) o += tagBox(x0 + s.label.length * 0.33 * u + 1.2 * u, y1 - 1.6 * u, s.label, u * 0.9);
    return frame([x0, -y1, bw, bh], o, "autosnelweg");
  }

  function scene(s) {
    const bw = s.breedte || 40, bh = s.hoogte || 24, u = bw / 40;
    const mid = "m" + ++uid;
    let o = defs(mid) + rect(-bw / 2, -bh / 2, bw / 2, bh / 2, C.grass);
    const lab = [];
    (s.elementen || []).forEach((e) => { if (e.el === "label") lab.push(e); else o += element(e, u, mid); });
    lab.forEach((e) => { o += element(e, u, mid); });
    return frame([-bw / 2, -bh / 2, bw, bh], o, "situatie");
  }

  function render(spec) {
    if (!spec) return "";
    try {
      switch (spec.type) {
        case "bord": return enkelBord(spec);
        case "borden": return bordenRij(spec);
        case "matrix": return matrix(spec);
        case "matrixrij": return matrixRij(spec);
        case "verkeerslicht": return verkeerslicht(spec);
        case "lampje": return lampje(spec);
        case "kruispunt": return kruispunt(spec);
        case "rotonde": return rotonde(spec);
        case "weg": return weg(spec);
        case "snelweg": return snelweg(spec);
        case "scene": return scene(spec);
        default: return `<div class="beeld-fout">Onbekend beeldtype: ${esc(spec.type)}</div>`;
      }
    } catch (e) {
      console.error(e);
      return `<div class="beeld-fout">Afbeelding kon niet worden getekend.</div>`;
    }
  }

  global.Beeld = { render, KLEUR };
})(typeof window !== "undefined" ? window : globalThis);

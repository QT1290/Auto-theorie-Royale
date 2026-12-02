/* Auto-theorie-Royale – oefenexamens auto (B). Statische app: alle gegevens blijven op dit apparaat (localStorage). */
(function () {
  "use strict";

  const OPSLAG = "auto-theorie-royale:v1";
  const DUUR = 30 * 60; // seconden
  const SLAAG = 44;

  const ONDERWERPEN = {
    "gebruik-weg": "Gebruik van de weg",
    "voorrang": "Voorrang en voor laten gaan",
    "bijzonder": "Bijzondere wegen, weggebruikers en manoeuvres",
    "veilig-rijden": "Veilig rijden en noodsituaties",
    "verkeerstekens": "Verkeerstekens en aanwijzingen",
    "verantwoord": "Verantwoord en milieubewust rijden",
    "wetgeving": "Wetgeving",
    "voertuig": "Voertuigkennis (incl. rijhulpsystemen)",
  };
  const VAARDIGHEDEN = { kennis: "Kennis", inzicht: "Inzicht", gevaarherkenning: "Gevaarherkenning" };
  const LETTERS = "ABCD";

  const $app = document.getElementById("app");
  let INDEX = null;
  const EXAMENS = {};
  let timerId = null;

  /* ------------------------------------------------------------ opslag */
  function leeg() { return { v: 1, pogingen: [], vragen: {}, lopend: null, oefen: {} }; }
  function laad() {
    try {
      const d = JSON.parse(localStorage.getItem(OPSLAG));
      if (d && d.v === 1) return Object.assign(leeg(), d);
    } catch (e) { /* leeg */ }
    return leeg();
  }
  let DB = laad();
  function bewaar() {
    try { localStorage.setItem(OPSLAG, JSON.stringify(DB)); } catch (e) { toast("Opslaan lukte niet op dit apparaat."); }
  }

  /* ------------------------------------------------------------ helpers */
  const esc = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const fmtTijd = (s) => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  const datum = (t) => new Date(t).toLocaleDateString("nl-NL", { day: "numeric", month: "short", year: "numeric" });
  const datumTijd = (t) => new Date(t).toLocaleString("nl-NL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  function toast(t) {
    let el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
    el.textContent = t; el.className = "toast toon";
    clearTimeout(el._t); el._t = setTimeout(() => (el.className = "toast"), 2600);
  }
  function ga(hash) { if (location.hash === hash) render(); else location.hash = hash; }
  function stopTimer() { if (timerId) { clearInterval(timerId); timerId = null; } }

  async function laadIndex() {
    if (INDEX) return INDEX;
    const r = await fetch("exams/index.json", { cache: "no-store" });
    if (!r.ok) throw new Error("index");
    INDEX = await r.json();
    return INDEX;
  }
  function examenInfo(id) {
    for (const rk of INDEX.reeksen) for (const ex of rk.examens) if (ex.id === id) return Object.assign({ reeks: rk }, ex);
    return null;
  }
  async function laadExamen(id) {
    if (EXAMENS[id]) return EXAMENS[id];
    await laadIndex();
    const info = examenInfo(id);
    if (!info) throw new Error("Examen niet gevonden");
    const r = await fetch("exams/" + info.bestand, { cache: "no-cache" });
    if (!r.ok) throw new Error("Examen kon niet worden geladen");
    const ex = await r.json();
    EXAMENS[id] = ex;
    return ex;
  }

  function vraagMeta(q) {
    const m = { onderwerp: q.onderwerp, vaardigheid: q.vaardigheid, tekst: q.vraag.slice(0, 140) };
    if (q.herhaalt && q.herhaalt.length) m.herhaalt = q.herhaalt;
    return m;
  }

  /* ------------------------------------------------------------ gedeelde stukken */
  function kop(titel, terug) {
    return `<header class="kop">
      ${terug ? `<a class="terug" href="${terug}" aria-label="Terug">←</a>` : `<span class="logo" aria-hidden="true">${logoSvg()}</span>`}
      <div class="kop-tekst"><div class="kop-titel">${esc(titel)}</div><div class="kop-sub">Theorie auto (B)</div></div>
      <a class="kop-link" href="#/voortgang">Voortgang</a>
    </header>`;
  }
  function logoSvg() {
    return `<svg viewBox="0 0 40 40" width="34" height="34"><rect width="40" height="40" rx="9" fill="#0b4ea2"/><circle cx="20" cy="20" r="13" fill="#c8102e"/><circle cx="20" cy="20" r="10" fill="#fff"/><text x="20" y="20" dy="0.35em" text-anchor="middle" font-family="Fira Sans, sans-serif" font-weight="700" font-size="12" fill="#111">B</text></svg>`;
  }
  function stats4() {
    return `<div class="stats4">
      <div><b>50</b><span>vragen</span></div><div><b>30</b><span>minuten</span></div>
      <div><b>${SLAAG}</b><span>goed = geslaagd</span></div><div><b>${50 - SLAAG}</b><span>fouten toegestaan</span></div></div>`;
  }
  function beeldHtml(q) {
    if (!q.beeld) return "";
    return `<figure class="beeld-wrap beeld-${esc(q.beeld.type)}">${window.Beeld.render(q.beeld)}</figure>`;
  }
  function vraagKop(nr, q, totaal) {
    return `<div class="vraag-kop"><span class="vraag-nr">Vraag ${nr}${totaal ? ` <small>van ${totaal}</small>` : ""}</span>
      <span class="vraag-cat">${esc(ONDERWERPEN[q.onderwerp] || q.onderwerp)}</span></div>
      ${q.situatie ? `<p class="situatie">Situatievraag – in het echte examen zie je hier een korte animatie.</p>` : ""}`;
  }
  function pogingenVan(id) { return DB.pogingen.filter((p) => p.examen === id); }

  /* ------------------------------------------------------------ streak */
  const dagSleutel = (t) => {
    const d = new Date(t);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  };
  const dagTerug = (n) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d; };
  function streakInfo() {
    const dagen = new Set(DB.pogingen.map((p) => dagSleutel(p.eind)));
    const vandaagGedaan = dagen.has(dagSleutel(dagTerug(0)));
    let huidig = 0;
    for (let n = vandaagGedaan ? 0 : 1; dagen.has(dagSleutel(dagTerug(n))); n++) huidig++;
    let langste = 0, run = 0, vorige = null;
    for (const k of [...dagen].sort()) {
      const d = new Date(k + "T12:00:00");
      run = vorige && Math.round((d - vorige) / 86400000) === 1 ? run + 1 : 1;
      langste = Math.max(langste, run);
      vorige = d;
    }
    const week = [];
    for (let n = 6; n >= 0; n--) {
      const d = dagTerug(n);
      week.push({ dag: d.toLocaleDateString("nl-NL", { weekday: "short" }).replace(".", "").slice(0, 2), gedaan: dagen.has(dagSleutel(d)), vandaag: n === 0 });
    }
    return { huidig, langste, vandaagGedaan, week, totaalDagen: dagen.size };
  }
  function vlamSvg(aan) {
    return `<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 2c.6 3.2-1.4 5-2.9 6.6C7.6 10.2 6 12 6 14.6A6 6 0 0 0 12 21a6 6 0 0 0 6-6.2c0-2.6-1.3-4.3-2.4-5.6-.3 1.4-1 2.4-2 2.9.5-3.4-.4-6.6-1.6-10.1z" fill="${aan ? "#ff7a00" : "#c3c8cf"}"/><path d="M12 13.2c.3 1.6-.7 2.4-1.3 3.1-.4.5-.7 1-.7 1.7a2 2 0 0 0 4 .1c0-1.2-.6-2-1.1-2.6-.1.5-.4.9-.8 1.1.2-1.3 0-2.4-.1-3.4z" fill="${aan ? "#ffd23f" : "#e3e6ea"}"/></svg>`;
  }
  function streakHtml(compact) {
    const st = streakInfo();
    const dagen = (n) => `${n} ${n === 1 ? "dag" : "dagen"}`;
    let msg;
    if (st.vandaagGedaan) msg = "Vandaag gedaan! Morgen weer een examen om je streak te verlengen.";
    else if (st.huidig > 0) msg = `Maak vandaag een examen om je streak van ${dagen(st.huidig)} te houden.`;
    else if (st.totaalDagen > 0) msg = "Je streak is onderbroken. Maak vandaag een examen en begin opnieuw.";
    else msg = "Maak vandaag je eerste examen en start je streak.";
    return `<section class="streak ${st.vandaagGedaan ? "aan" : st.huidig ? "half" : "uit"}${compact ? " compact" : ""}">
      <div class="st-kop">${vlamSvg(st.huidig > 0)}<div><div class="st-getal">${dagen(st.huidig)} op rij</div>
      <div class="st-msg">${msg}</div></div></div>
      <div class="st-week">${st.week.map((w) => `<div class="st-dag ${w.gedaan ? "ja" : ""} ${w.vandaag ? "nu" : ""}"><span></span><em>${w.dag}</em></div>`).join("")}</div>
      ${st.langste > 1 ? `<div class="st-record">Langste streak: ${dagen(st.langste)}</div>` : ""}
    </section>`;
  }

  /* ------------------------------------------------------------ startscherm */
  async function home() {
    stopTimer();
    try { await laadIndex(); } catch (e) {
      $app.innerHTML = kop("Auto-theorie-Royale") + `<main class="pagina"><div class="kaart"><h2>De examens konden niet worden geladen</h2><p>Controleer je internetverbinding en probeer het opnieuw.</p></div></main>`;
      return;
    }
    let lopend = "";
    if (DB.lopend) {
      const rest = (DB.lopend.deadline - Date.now()) / 1000;
      const info = examenInfo(DB.lopend.examen);
      if (rest > 0 && info) {
        const n = Object.keys(DB.lopend.antwoorden).length;
        lopend = `<a class="banner" href="#/bezig"><b>Je bent bezig met ${esc(info.titel)}</b><span>${n} van 50 beantwoord · nog ${fmtTijd(rest)}</span><span class="pijl">Ga verder →</span></a>`;
      } else if (info) {
        lopend = `<a class="banner" href="#/bezig"><b>De tijd van ${esc(info.titel)} is om</b><span>Lever in en bekijk je uitslag</span><span class="pijl">Uitslag →</span></a>`;
      }
    }
    let reeksen = "";
    for (const rk of INDEX.reeksen.slice().reverse()) {
      reeksen += `<section class="reeks"><div class="reeks-kop"><h2>${esc(rk.titel)}</h2><span>${esc(rk.omschrijving || "")}</span></div><div class="examens">`;
      for (const ex of rk.examens) {
        const ps = pogingenVan(ex.id);
        const best = ps.reduce((m, p) => Math.max(m, p.score), -1);
        const status = ps.length === 0 ? `<span class="badge nieuw">Nieuw</span>`
          : `<span class="badge ${best >= SLAAG ? "goed" : "fout"}">Beste: ${best}/50</span>`;
        reeksen += `<a class="examen-kaart" href="#/examen/${esc(ex.id)}">
          <div><div class="ex-titel">${esc(ex.titel)}</div><div class="ex-sub">${esc(ex.omschrijving || "50 vragen · 30 minuten")}</div>
          <div class="ex-meta">${ps.length ? `${ps.length}× gemaakt · laatste ${ps[ps.length - 1].score}/50` : "Nog niet gemaakt"}</div></div>${status}</a>`;
      }
      reeksen += `</div></section>`;
    }
    const zwak = zwaksteOnderwerpen(2);
    const fouten = foutVragen().length;
    const voortgang = DB.pogingen.length ? `<section class="kaart compact">
        <h2>Waar gaat het mis?</h2>
        ${zwak.length ? zwak.map((z) => balkRij(z.naam, z.fout, z.totaal)).join("") : "<p>Nog te weinig gegevens.</p>"}
        <div class="knoppen"><a class="knop licht" href="#/voortgang">Volledig overzicht</a>${fouten ? `<a class="knop licht" href="#/fouten">Oefen je fouten (${fouten})</a>` : ""}</div>
      </section>` : "";
    $app.innerHTML = kop("Auto-theorie-Royale") + `<main class="pagina">
      ${lopend}
      ${streakHtml(false)}
      <section class="intro"><h1>Oefenexamens theorie auto</h1><p class="lead">Net als bij het CBR: 50 vragen in één geheel, 30 minuten, geslaagd bij 44 goed.</p>${stats4()}</section>
      ${voortgang}
      ${reeksen}
      <p class="voet">Zelfgemaakt oefenmateriaal volgens de CBR-opzet (sinds april 2025) en de extra stof over rijhulpsystemen (sinds oktober 2026). Geen officiële CBR-vragen. Je resultaten blijven op dit apparaat.</p>
    </main>`;
  }

  /* ------------------------------------------------------------ examen-intro */
  async function examenIntro(id) {
    stopTimer();
    let ex;
    try { ex = await laadExamen(id); } catch (e) { return fout(e.message); }
    const info = examenInfo(id);
    const ps = pogingenVan(id);
    const bezigAnders = DB.lopend && DB.lopend.examen !== id;
    $app.innerHTML = kop(info.titel, "#/") + `<main class="pagina">
      <section class="intro"><div class="overline">${esc(info.reeks.titel)}</div><h1>${esc(info.titel)}</h1>
      <p class="lead">${esc(info.omschrijving || "Theorie-examen auto (rijbewijs B)")}</p>${stats4()}</section>
      <section class="kaart">
        <h2>Zo werkt het</h2>
        <ul class="lijst">
          <li>Je krijgt <b>50 meerkeuzevragen</b> en hebt <b>30 minuten</b>. Bij 44 of meer goed ben je geslaagd.</li>
          <li>Je mag heen en weer gaan tussen de vragen. Via <b>Overzicht</b> zie je welke vragen nog open staan.</li>
          <li>In de tekeningen ben jij de <b>blauwe auto met JIJ</b>. Stippellijnen met een pijl laten zien waar iemand naartoe wil. Oranje lampjes betekenen: richting aangeven.</li>
          <li>Bij situatievragen kies je <b>Remmen</b> (gevaar dichtbij), <b>Gas loslaten</b> (mogelijk gevaar) of <b>Niets</b> (geen gevaar).</li>
          <li>Na afloop bespreek je elke foute vraag, met uitleg en een ezelsbruggetje.</li>
        </ul>
        ${bezigAnders ? `<p class="let-op">Je bent nog bezig met een ander examen. Als je hier start, vervalt dat examen.</p>` : ""}
        <div class="knoppen"><button class="knop groot" id="start">${DB.lopend && DB.lopend.examen === id ? "Ga verder" : "Start examen"}</button>
        <a class="knop licht" href="#/preview/${esc(id)}">Alle vragen met antwoorden</a></div>
      </section>
      ${ps.length ? `<section class="kaart compact"><h2>Eerder gemaakt</h2>${ps.slice().reverse().map((p) => `<a class="poging-rij" href="#/uitslag/${p.id}"><span>${datumTijd(p.eind)}</span><b class="${p.geslaagd ? "groen" : "rood"}">${p.score}/50</b></a>`).join("")}</section>` : ""}
    </main>`;
    document.getElementById("start").onclick = () => {
      if (!(DB.lopend && DB.lopend.examen === id)) {
        DB.lopend = { examen: id, start: Date.now(), deadline: Date.now() + DUUR * 1000, antwoorden: {}, huidig: 0 };
        bewaar();
      }
      ga("#/bezig");
    };
  }

  /* ------------------------------------------------------------ examen maken */
  async function bezig() {
    if (!DB.lopend) return ga("#/");
    let ex;
    try { ex = await laadExamen(DB.lopend.examen); } catch (e) { return fout(e.message); }
    const L = DB.lopend;
    const info = examenInfo(L.examen);
    const n = ex.vragen.length;
    if (L.huidig >= n) L.huidig = n - 1;
    const q = ex.vragen[L.huidig];
    const gekozen = L.antwoorden[q.id];
    const beantwoord = Object.keys(L.antwoorden).length;
    $app.innerHTML = `<header class="examenbalk">
        <div class="eb-titel">${esc(info.titel)}</div>
        <div class="eb-timer" id="timer">--:--</div>
      </header>
      <div class="voortgangsbalk"><div style="width:${(100 * beantwoord) / n}%"></div></div>
      <main class="pagina examen">
        <article class="vraag-kaart">
          ${vraagKop(L.huidig + 1, q, n)}
          ${beeldHtml(q)}
          <p class="vraag-tekst">${esc(q.vraag)}</p>
          <div class="opties ${q.opties.length === 3 && q.opties.every((o) => o.length < 14) ? "inline" : ""}" role="radiogroup">
            ${q.opties.map((o, i) => `<button class="optie ${gekozen === i ? "gekozen" : ""}" data-i="${i}" role="radio" aria-checked="${gekozen === i}"><span class="letter">${LETTERS[i]}</span><span class="otekst">${esc(o)}</span></button>`).join("")}
          </div>
        </article>
      </main>
      <nav class="onderbalk">
        <button class="knop licht" id="vorige" ${L.huidig === 0 ? "disabled" : ""}>← Vorige</button>
        <button class="knop licht" id="overzicht">Overzicht <small>${beantwoord}/${n}</small></button>
        ${L.huidig === n - 1 ? `<button class="knop" id="inleveren">Inleveren</button>` : `<button class="knop" id="volgende">Volgende →</button>`}
      </nav>
      <div class="modal" id="modal" hidden></div>`;
    $app.querySelectorAll(".optie").forEach((b) => (b.onclick = () => {
      L.antwoorden[q.id] = Number(b.dataset.i);
      bewaar();
      $app.querySelectorAll(".optie").forEach((x) => { x.classList.toggle("gekozen", x === b); x.setAttribute("aria-checked", x === b); });
      const bw = Object.keys(L.antwoorden).length;
      $app.querySelector(".voortgangsbalk div").style.width = (100 * bw) / n + "%";
      $app.querySelector("#overzicht small").textContent = `${bw}/${n}`;
    }));
    const stap = (d) => { L.huidig = Math.min(n - 1, Math.max(0, L.huidig + d)); bewaar(); bezig(); window.scrollTo(0, 0); };
    const v = document.getElementById("vorige"); if (v) v.onclick = () => stap(-1);
    const vo = document.getElementById("volgende"); if (vo) vo.onclick = () => stap(1);
    const inl = document.getElementById("inleveren"); if (inl) inl.onclick = () => toonOverzicht(ex, true);
    document.getElementById("overzicht").onclick = () => toonOverzicht(ex, false);
    document.onkeydown = (e) => {
      if (location.hash !== "#/bezig" || !document.getElementById("modal").hidden) return;
      const k = e.key.toUpperCase();
      const idx = LETTERS.indexOf(k) >= 0 ? LETTERS.indexOf(k) : ["1", "2", "3", "4"].indexOf(k);
      if (idx >= 0 && idx < q.opties.length) $app.querySelectorAll(".optie")[idx].click();
      else if (e.key === "ArrowRight" && L.huidig < n - 1) stap(1);
      else if (e.key === "ArrowLeft" && L.huidig > 0) stap(-1);
    };
    startTimer(ex);
  }

  function startTimer(ex) {
    stopTimer();
    const tik = () => {
      const el = document.getElementById("timer");
      if (!DB.lopend) return stopTimer();
      const rest = (DB.lopend.deadline - Date.now()) / 1000;
      if (el) { el.textContent = fmtTijd(rest); el.classList.toggle("bijna", rest < 120); }
      if (rest <= 0) { stopTimer(); toast("De tijd is om. Je examen is ingeleverd."); inleveren(ex); }
    };
    tik();
    timerId = setInterval(tik, 1000);
  }

  function toonOverzicht(ex, inleverVraag) {
    const L = DB.lopend, m = document.getElementById("modal");
    const open = ex.vragen.filter((q) => L.antwoorden[q.id] == null).length;
    m.hidden = false;
    m.innerHTML = `<div class="modal-kaart" role="dialog" aria-modal="true">
      <div class="modal-kop"><h2>Overzicht</h2><button class="sluit" aria-label="Sluiten">×</button></div>
      <p>${open ? `<b>${open}</b> ${open === 1 ? "vraag staat" : "vragen staan"} nog open. Een open vraag telt als fout.` : "Je hebt alle vragen beantwoord."}</p>
      <div class="raster">${ex.vragen.map((q, i) => `<button class="cel ${L.antwoorden[q.id] != null ? "af" : ""} ${i === L.huidig ? "nu" : ""}" data-i="${i}">${i + 1}</button>`).join("")}</div>
      <div class="knoppen"><button class="knop" id="lever">Inleveren</button><button class="knop licht" id="verder">Verder met het examen</button></div>
    </div>`;
    const sluit = () => { m.hidden = true; m.innerHTML = ""; };
    m.querySelector(".sluit").onclick = sluit;
    m.querySelector("#verder").onclick = sluit;
    m.onclick = (e) => { if (e.target === m) sluit(); };
    m.querySelectorAll(".cel").forEach((c) => (c.onclick = () => { L.huidig = Number(c.dataset.i); bewaar(); bezig(); window.scrollTo(0, 0); }));
    m.querySelector("#lever").onclick = () => {
      if (open && !confirm(`Er ${open === 1 ? "staat nog 1 vraag" : `staan nog ${open} vragen`} open. Toch inleveren?`)) return;
      inleveren(ex);
    };
    void inleverVraag;
  }

  function inleveren(ex) {
    stopTimer();
    const L = DB.lopend;
    if (!L) return;
    let score = 0;
    const fouten = [];
    for (const q of ex.vragen) {
      const a = L.antwoorden[q.id];
      const goed = a === q.antwoord;
      if (goed) score++; else fouten.push(q.id);
      const s = DB.vragen[q.id] || Object.assign({ gezien: 0, fout: 0 }, vraagMeta(q));
      Object.assign(s, vraagMeta(q));
      s.gezien++; s.laatst = Date.now();
      if (goed) s.goed = (s.goed || 0) + 1; else { s.fout++; s.laatstFout = Date.now(); }
      s.hist = ((s.hist || "") + (goed ? "G" : "F")).slice(-8);
      DB.vragen[q.id] = s;
      // slim herhalen: deze vraag toetst dezelfde regel als een eerdere foute vraag
      for (const orig of q.herhaalt || []) {
        const o = DB.vragen[orig];
        if (!o) continue;
        o.herhaling = o.herhaling || { goed: 0, fout: 0 };
        if (goed) o.herhaling.goed++; else o.herhaling.fout++;
        o.herhaling.laatst = Date.now();
        o.herhaling.hist = ((o.herhaling.hist || "") + (goed ? "G" : "F")).slice(-8);
      }
    }
    const p = {
      id: "p" + Date.now().toString(36),
      examen: ex.id, titel: (examenInfo(ex.id) || {}).titel || ex.titel,
      start: L.start, eind: Date.now(), duur: Math.round((Math.min(Date.now(), L.deadline) - L.start) / 1000),
      antwoorden: L.antwoorden, score, totaal: ex.vragen.length, geslaagd: score >= SLAAG, fouten,
    };
    DB.pogingen.push(p);
    DB.lopend = null;
    bewaar();
    document.onkeydown = null;
    ga("#/uitslag/" + p.id);
  }

  /* ------------------------------------------------------------ uitslag */
  async function uitslag(pid) {
    stopTimer();
    const p = DB.pogingen.find((x) => x.id === pid);
    if (!p) return ga("#/");
    let ex;
    try { ex = await laadExamen(p.examen); } catch (e) { return fout(e.message); }
    const perOnd = {};
    ex.vragen.forEach((q) => {
      const o = (perOnd[q.onderwerp] = perOnd[q.onderwerp] || { fout: 0, totaal: 0 });
      o.totaal++; if (p.antwoorden[q.id] !== q.antwoord) o.fout++;
    });
    const rijen = Object.keys(ONDERWERPEN).filter((k) => perOnd[k]).map((k) => ({ naam: ONDERWERPEN[k], ...perOnd[k] }))
      .sort((a, b) => b.fout / b.totaal - a.fout / a.totaal);
    const nf = p.totaal - p.score;
    $app.innerHTML = kop("Uitslag", "#/") + `<main class="pagina">
      <section class="uitslag ${p.geslaagd ? "ok" : "nok"}">
        <div class="overline">${esc(p.titel)} · ${datumTijd(p.eind)}</div>
        <div class="score">${p.score}<small>/${p.totaal}</small></div>
        <div class="status">${p.geslaagd ? "Geslaagd" : "Niet geslaagd"}</div>
        <p>${nf} ${nf === 1 ? "fout" : "fouten"} (maximaal ${p.totaal - SLAAG} toegestaan) · tijd ${fmtTijd(p.duur)}</p>
      </section>
      ${streakMelding(p)}
      <div class="knoppen">
        ${nf ? `<a class="knop groot" href="#/bespreking/${p.id}/0">Bespreek je fouten (${nf})</a>` : ""}
        <a class="knop licht" href="#/bespreking/${p.id}/alle">Alle vragen bekijken</a>
      </div>
      <section class="kaart compact"><h2>Per onderwerp</h2>${rijen.map((r) => balkRij(r.naam, r.fout, r.totaal)).join("")}</section>
      <div class="knoppen"><a class="knop licht" href="#/voortgang">Mijn voortgang</a><a class="knop licht" href="#/">Naar de examens</a></div>
    </main>`;
  }

  function streakMelding(p) {
    const st = streakInfo();
    if (dagSleutel(p.eind) !== dagSleutel(Date.now())) return "";
    const eerste = DB.pogingen.filter((x) => dagSleutel(x.eind) === dagSleutel(p.eind))[0] === p;
    const n = st.huidig;
    const tekst = eerste
      ? (n > 1 ? `Je streak is nu <b>${n} dagen</b> op rij!${n === st.langste && n > 2 ? " Nieuw record!" : ""}` : "Je streak is gestart: <b>dag 1</b>. Kom morgen terug voor dag 2!")
      : `Vandaag telde al mee voor je streak van <b>${n} ${n === 1 ? "dag" : "dagen"}</b>.`;
    return `<div class="streak-melding">${vlamSvg(true)}<span>${tekst}</span></div>`;
  }

  function balkRij(naam, foutN, totaal) {
    const f = pct(foutN, totaal);
    const kl = f >= 25 ? "hoog" : f >= 12 ? "mid" : "laag";
    return `<div class="balk-rij"><div class="br-naam">${esc(naam)}</div>
      <div class="br-balk"><div class="${kl}" style="width:${Math.max(f, 2)}%"></div></div>
      <div class="br-getal">${foutN}/${totaal} fout</div></div>`;
  }

  /* ------------------------------------------------------------ bespreking */
  async function bespreking(pid, stapArg) {
    stopTimer();
    const p = DB.pogingen.find((x) => x.id === pid);
    if (!p) return ga("#/");
    let ex;
    try { ex = await laadExamen(p.examen); } catch (e) { return fout(e.message); }
    const alle = stapArg === "alle" || (stapArg && stapArg.startsWith("a"));
    const lijst = alle ? ex.vragen : ex.vragen.filter((q) => p.antwoorden[q.id] !== q.antwoord);
    if (!lijst.length) return ga("#/uitslag/" + pid);
    let i = alle ? Number((stapArg || "a0").replace("alle", "0").replace("a", "")) || 0 : Number(stapArg) || 0;
    i = Math.min(lijst.length - 1, Math.max(0, i));
    const q = lijst[i];
    const nr = ex.vragen.indexOf(q) + 1;
    const gekozen = p.antwoorden[q.id];
    const pre = (k) => `#/bespreking/${pid}/${alle ? "a" + k : k}`;
    $app.innerHTML = kop(alle ? "Alle vragen" : "Bespreking", "#/uitslag/" + pid) + `<main class="pagina">
      <div class="bespreek-teller">${alle ? `Vraag ${i + 1} van ${lijst.length}` : `Fout ${i + 1} van ${lijst.length}`}</div>
      ${vraagKaartUitkomst(q, nr, gekozen)}
      <nav class="knoppen stap">
        ${i > 0 ? `<a class="knop licht" href="${pre(i - 1)}">← Vorige</a>` : `<span></span>`}
        ${i < lijst.length - 1 ? `<a class="knop" href="${pre(i + 1)}">Volgende →</a>` : `<a class="knop" href="#/uitslag/${pid}">Klaar</a>`}
      </nav>
    </main>`;
    window.scrollTo(0, 0);
  }

  function vraagKaartUitkomst(q, nr, gekozen) {
    const goed = gekozen === q.antwoord;
    return `<article class="vraag-kaart">
      ${vraagKop(nr, q)}
      ${beeldHtml(q)}
      <p class="vraag-tekst">${esc(q.vraag)}</p>
      <div class="opties uitkomst">
        ${q.opties.map((o, j) => {
          const cls = j === q.antwoord ? "juist" : j === gekozen ? "onjuist" : "";
          const tag = j === q.antwoord ? `<span class="mark">Goed antwoord</span>` : j === gekozen ? `<span class="mark">Jouw antwoord</span>` : "";
          return `<div class="optie ${cls}"><span class="letter">${LETTERS[j]}</span><span class="otekst">${esc(o)}</span>${tag}</div>`;
        }).join("")}
      </div>
      ${gekozen == null ? `<p class="let-op">Deze vraag had je niet beantwoord.</p>` : goed ? `<p class="goed-melding">Deze had je goed.</p>` : ""}
      <div class="uitleg"><h3>Uitleg</h3><p>${esc(q.uitleg)}</p></div>
      <div class="ezelsbrug"><h3><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 21h6v-1H9v1zm3-19a7 7 0 0 0-4 12.74V17a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-2.26A7 7 0 0 0 12 2z" fill="currentColor"/></svg>Ezelsbruggetje</h3><p>${esc(q.ezelsbrug)}</p></div>
      ${q.herhaalt && q.herhaalt.length ? `<p class="herhaal-label">Herhaling: deze vraag toetst dezelfde regel als een vraag die je eerder fout had.</p>` : ""}
      <div class="vraag-id">${esc(q.id)} · ${esc(VAARDIGHEDEN[q.vaardigheid] || q.vaardigheid)}</div>
    </article>`;
  }

  /* ------------------------------------------------------------ voortgang */
  function aggregaat(sleutel) {
    const m = {};
    for (const id in DB.vragen) {
      const s = DB.vragen[id];
      const k = s[sleutel];
      const o = (m[k] = m[k] || { fout: 0, totaal: 0 });
      o.fout += s.fout; o.totaal += s.gezien;
    }
    return m;
  }
  function zwaksteOnderwerpen(n) {
    const a = aggregaat("onderwerp");
    return Object.keys(a).filter((k) => a[k].totaal >= 3 && a[k].fout > 0)
      .map((k) => ({ sleutel: k, naam: ONDERWERPEN[k] || k, ...a[k] }))
      .sort((x, y) => y.fout / y.totaal - x.fout / x.totaal).slice(0, n);
  }
  function foutVragen() {
    return Object.keys(DB.vragen).map((id) => ({ id, ...DB.vragen[id], gewicht: DB.vragen[id].fout - ((DB.oefen[id] || {}).goed || 0) - ((DB.vragen[id].herhaling || {}).goed || 0) }))
      .filter((v) => v.gewicht > 0).sort((a, b) => b.gewicht - a.gewicht || (b.laatstFout || 0) - (a.laatstFout || 0));
  }

  function voortgang() {
    stopTimer();
    const P = DB.pogingen;
    if (!P.length) {
      $app.innerHTML = kop("Voortgang", "#/") + `<main class="pagina"><section class="kaart"><h2>Nog geen resultaten</h2><p>Maak eerst een examen. Daarna zie je hier per onderwerp hoe vaak het misgaat.</p><div class="knoppen"><a class="knop" href="#/">Naar de examens</a></div></section>${beheerHtml()}</main>`;
      return koppelBeheer();
    }
    const gem = P.reduce((s, p) => s + p.score, 0) / P.length;
    const best = Math.max(...P.map((p) => p.score));
    const ok = P.filter((p) => p.geslaagd).length;
    const ond = aggregaat("onderwerp"), vd = aggregaat("vaardigheid");
    const ondRijen = Object.keys(ONDERWERPEN).filter((k) => ond[k]).map((k) => ({ naam: ONDERWERPEN[k], ...ond[k] }))
      .sort((a, b) => b.fout / b.totaal - a.fout / a.totaal);
    const vdRijen = Object.keys(VAARDIGHEDEN).filter((k) => vd[k]).map((k) => ({ naam: VAARDIGHEDEN[k], ...vd[k] }))
      .sort((a, b) => b.fout / b.totaal - a.fout / a.totaal);
    const fv = foutVragen();
    const hist = P.slice(-12);
    $app.innerHTML = kop("Voortgang", "#/") + `<main class="pagina">
      ${streakHtml(true)}
      <section class="stats4 los">
        <div><b>${P.length}</b><span>examens gemaakt</span></div>
        <div><b>${gem.toFixed(1).replace(".", ",")}</b><span>gemiddelde score</span></div>
        <div><b>${best}</b><span>beste score</span></div>
        <div><b>${ok}</b><span>keer geslaagd</span></div>
      </section>
      <section class="kaart compact"><h2>Scores</h2>
        <div class="historie">${hist.map((p) => `<a href="#/uitslag/${p.id}" class="hbar ${p.geslaagd ? "ok" : "nok"}" title="${esc(p.titel)} · ${datum(p.eind)}"><span style="height:${Math.max(4, ((p.score - 25) / 25) * 100)}%"></span><em>${p.score}</em></a>`).join("")}
        <div class="slaaglijn" style="bottom:${((SLAAG - 25) / 25) * 100}%"><span>44</span></div></div>
      </section>
      <section class="kaart compact"><h2>Fouten per CBR-onderwerp</h2><p class="klein">Gebaseerd op alle gemaakte examens. Bovenaan staat waar het het vaakst misgaat.</p>
        ${ondRijen.map((r) => balkRij(r.naam, r.fout, r.totaal)).join("")}</section>
      <section class="kaart compact"><h2>Fouten per soort vraag</h2>${vdRijen.map((r) => balkRij(r.naam, r.fout, r.totaal)).join("")}</section>
      <section class="kaart compact"><h2>Vaakst fout</h2>
        ${fv.length ? fv.slice(0, 8).map((v) => `<div class="fout-rij"><span class="fr-n">${v.fout}×</span><div><div class="fr-tekst">${esc(v.tekst)}</div><div class="fr-meta">${esc(ONDERWERPEN[v.onderwerp] || v.onderwerp)}</div></div></div>`).join("") : "<p>Geen openstaande fouten. Goed bezig!</p>"}
        ${fv.length ? `<div class="knoppen"><a class="knop" href="#/fouten">Oefen je fouten (${fv.length})</a></div>` : ""}
      </section>
      <section class="kaart compact claude"><h2>Nieuwe examens laten maken</h2>
        <p>Kopieer dit overzicht en plak het in een gesprek met Claude. Claude maakt dan nieuwe examens die zich richten op je zwakke punten.</p>
        <div class="knoppen"><button class="knop" id="kopieer">Kopieer overzicht voor Claude</button></div>
        <textarea id="export" readonly hidden></textarea>
      </section>
      ${beheerHtml()}
    </main>`;
    document.getElementById("kopieer").onclick = async () => {
      const t = exportTekst();
      const ta = document.getElementById("export");
      try { await navigator.clipboard.writeText(t); toast("Gekopieerd. Plak het in je gesprek met Claude."); }
      catch (e) { ta.hidden = false; ta.value = t; ta.select(); toast("Kopiëren lukte niet automatisch. Selecteer de tekst en kopieer hem zelf."); }
    };
    koppelBeheer();
  }

  function beheerHtml() {
    return `<section class="kaart compact"><h2>Gegevens</h2>
      <p class="klein">Je resultaten staan alleen op dit apparaat. Met een back-up kun je ze meenemen naar een ander apparaat.</p>
      <div class="knoppen"><button class="knop licht" id="backup">Back-up downloaden</button>
      <label class="knop licht">Back-up terugzetten<input type="file" id="herstel" accept="application/json" hidden></label>
      <button class="knop licht gevaar" id="wis">Alles wissen</button></div></section>`;
  }
  function koppelBeheer() {
    document.getElementById("backup").onclick = () => {
      const blob = new Blob([JSON.stringify(DB, null, 1)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `auto-theorie-royale-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
    };
    document.getElementById("herstel").onchange = async (e) => {
      const f = e.target.files[0]; if (!f) return;
      try {
        const d = JSON.parse(await f.text());
        if (!d || d.v !== 1 || !Array.isArray(d.pogingen)) throw new Error();
        if (!confirm("Je huidige gegevens worden vervangen door de back-up. Doorgaan?")) return;
        DB = Object.assign(leeg(), d); bewaar(); toast("Back-up teruggezet."); voortgang();
      } catch (err) { toast("Dit is geen geldige back-up."); }
    };
    document.getElementById("wis").onclick = () => {
      if (!confirm("Weet je het zeker? Alle resultaten op dit apparaat worden gewist.")) return;
      DB = leeg(); bewaar(); toast("Alles is gewist."); voortgang();
    };
  }

  function exportTekst() {
    const P = DB.pogingen;
    const ond = aggregaat("onderwerp"), vd = aggregaat("vaardigheid");
    const regels = [];
    regels.push("AUTO-THEORIE-ROYALE – VOORTGANG (voor Claude)");
    regels.push("Datum: " + new Date().toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" }));
    regels.push(`Examens gemaakt: ${P.length} · geslaagd: ${P.filter((p) => p.geslaagd).length}`);
    const st = streakInfo();
    regels.push(`Streak: ${st.huidig} dagen op rij (langste ${st.langste}, totaal ${st.totaalDagen} oefendagen)`);
    regels.push("Scores (oud → nieuw): " + P.map((p) => `${p.titel} ${p.score}/50`).join(", "));
    const gemaakt = [...new Set(P.map((p) => p.examen))];
    regels.push("Gemaakte examen-id's: " + gemaakt.join(", "));
    regels.push("");
    regels.push("Fouten per CBR-onderwerp (alle examens samen):");
    Object.keys(ONDERWERPEN).filter((k) => ond[k]).sort((a, b) => ond[b].fout / ond[b].totaal - ond[a].fout / ond[a].totaal)
      .forEach((k) => regels.push(`- ${ONDERWERPEN[k]} [${k}]: ${pct(ond[k].fout, ond[k].totaal)}% fout (${ond[k].fout} van ${ond[k].totaal})`));
    regels.push("");
    regels.push("Fouten per soort vraag:");
    Object.keys(VAARDIGHEDEN).filter((k) => vd[k])
      .forEach((k) => regels.push(`- ${VAARDIGHEDEN[k]}: ${pct(vd[k].fout, vd[k].totaal)}% fout (${vd[k].fout} van ${vd[k].totaal})`));
    regels.push("");
    regels.push("Vragen die fout gingen (id · onderwerp · fout/goed · laatst fout · herhaling · vraag):");
    const fout = Object.keys(DB.vragen).map((id) => ({ id, ...DB.vragen[id] })).filter((v) => v.fout > 0)
      .sort((a, b) => b.fout - a.fout || (b.laatstFout || 0) - (a.laatstFout || 0));
    fout.slice(0, 60).forEach((v) => {
      const h = v.herhaling ? `herhaald ${v.herhaling.goed}x goed, ${v.herhaling.fout}x fout` : "nog niet herhaald";
      regels.push(`- ${v.id} · ${v.onderwerp} · ${v.fout}x fout, ${v.goed || 0}x goed · ${v.laatstFout ? dagSleutel(v.laatstFout) : "-"} · ${h} · "${v.tekst}"`);
    });
    // compacte gegevens voor slim herhalen (zie CLAUDE.md)
    const data = { v: 1, datum: dagSleutel(Date.now()), examens: {}, vragen: {} };
    P.forEach((p) => { (data.examens[p.examen] = data.examens[p.examen] || []).push(p.score); });
    fout.forEach((v) => {
      data.vragen[v.id] = { f: v.fout, g: v.goed || 0, lf: v.laatstFout ? dagSleutel(v.laatstFout) : null, h: v.hist || "",
        hg: v.herhaling ? v.herhaling.goed : 0, hf: v.herhaling ? v.herhaling.fout : 0, hh: v.herhaling ? v.herhaling.hist || "" : "" };
      if (v.herhaalt) data.vragen[v.id].r = v.herhaalt;
    });
    regels.push("");
    regels.push("DATA (voor slim herhalen):");
    regels.push(JSON.stringify(data));
    return regels.join("\n");
  }

  /* ------------------------------------------------------------ fouten oefenen */
  function origNr(q) {
    const exId = q.id.split("-").slice(0, 2).join("-");
    const info = INDEX && examenInfo(exId);
    return `${Number(q.id.split("-")[2])}${info ? ` <small>· ${esc(info.titel)}</small>` : ""}`;
  }
  async function fouten() {
    stopTimer();
    const fv = foutVragen().slice(0, 20);
    if (!fv.length) {
      $app.innerHTML = kop("Fouten oefenen", "#/voortgang") + `<main class="pagina"><section class="kaart"><h2>Niets te oefenen</h2><p>Je hebt geen openstaande fouten. Maak een examen of kijk later nog eens.</p><div class="knoppen"><a class="knop" href="#/">Naar de examens</a></div></section></main>`;
      return;
    }
    await laadIndex();
    // laad de examens waar deze vragen in zitten
    const exIds = [...new Set(fv.map((v) => v.id.split("-").slice(0, 2).join("-")))];
    for (const id of exIds) { try { await laadExamen(id); } catch (e) { /* overslaan */ } }
    const vragen = fv.map((v) => {
      const ex = EXAMENS[v.id.split("-").slice(0, 2).join("-")];
      return ex && ex.vragen.find((q) => q.id === v.id);
    }).filter(Boolean);
    let i = 0;
    const toon = (gekozen) => {
      const q = vragen[i];
      const klaar = gekozen != null;
      $app.innerHTML = kop("Fouten oefenen", "#/voortgang") + `<main class="pagina">
        <div class="bespreek-teller">Oefenvraag ${i + 1} van ${vragen.length}</div>
        ${klaar ? vraagKaartUitkomst(q, origNr(q), gekozen) : `<article class="vraag-kaart">${vraagKop(origNr(q), q)}${beeldHtml(q)}<p class="vraag-tekst">${esc(q.vraag)}</p>
          <div class="opties">${q.opties.map((o, j) => `<button class="optie" data-i="${j}"><span class="letter">${LETTERS[j]}</span><span class="otekst">${esc(o)}</span></button>`).join("")}</div></article>`}
        <nav class="knoppen stap"><a class="knop licht" href="#/voortgang">Stoppen</a>
        ${klaar ? (i < vragen.length - 1 ? `<button class="knop" id="door">Volgende →</button>` : `<a class="knop" href="#/voortgang">Klaar</a>`) : ""}</nav>
      </main>`;
      window.scrollTo(0, 0);
      if (!klaar) $app.querySelectorAll(".optie").forEach((b) => (b.onclick = () => {
        const g = Number(b.dataset.i);
        const o = (DB.oefen[q.id] = DB.oefen[q.id] || { goed: 0, fout: 0 });
        if (g === q.antwoord) o.goed++; else o.fout++;
        bewaar();
        toon(g);
      }));
      const d = document.getElementById("door"); if (d) d.onclick = () => { i++; toon(null); };
    };
    toon(null);
  }

  /* ------------------------------------------------------------ preview (alle vragen + antwoorden) */
  async function preview(id) {
    stopTimer();
    let ex;
    try { ex = await laadExamen(id); } catch (e) { return fout(e.message); }
    const info = examenInfo(id);
    $app.innerHTML = kop(info.titel + " – antwoorden", "#/examen/" + id) + `<main class="pagina">
      <p class="let-op">Hier staan alle vragen met het goede antwoord. Kijk hier pas na het maken van het examen.</p>
      ${ex.vragen.map((q, i) => vraagKaartUitkomst(q, i + 1, q.antwoord)).join("")}
    </main>`;
  }

  function fout(msg) {
    $app.innerHTML = kop("Auto-theorie-Royale", "#/") + `<main class="pagina"><section class="kaart"><h2>Er ging iets mis</h2><p>${esc(msg)}</p><div class="knoppen"><a class="knop" href="#/">Terug</a></div></section></main>`;
  }

  /* ------------------------------------------------------------ router */
  function render() {
    document.onkeydown = null;
    const h = location.hash.replace(/^#\/?/, "").split("/");
    const [r, a, b] = h;
    if (r !== "bezig") stopTimer();
    if (!r) return home();
    if (r === "examen" && a) return examenIntro(a);
    if (r === "bezig") return bezig();
    if (r === "uitslag" && a) return uitslag(a);
    if (r === "bespreking" && a) return bespreking(a, b);
    if (r === "voortgang") return voortgang();
    if (r === "fouten") return fouten();
    if (r === "preview" && a) return preview(a);
    return home();
  }
  window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });
  render();

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
})();

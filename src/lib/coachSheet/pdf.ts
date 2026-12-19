import { jsPDF } from "jspdf";
import { fr, minutes, sportName, when, type CoachSheet, type Entry } from "./model";

// Vector text and shapes only. The existing printable HTML reports keep their native print flow.
const navy = "#102339",
  ink = "#152D44",
  muted = "#485F70",
  teal = "#006F72",
  line = "#D5E1E7";
const orange = "#FF8658",
  mint = "#DDF4EE",
  pale = "#F0F5F7",
  aqua = "#77E1CE",
  white = "#FFFFFF";
const clean = (s: string) =>
  s
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .replace(/→/g, " > ")
    .replace(/[≤≥]/g, (v) => (v === "≤" ? "<=" : ">="))
    .replace(/[′’]/g, "'")
    .replace(/[″]/g, '"')
    .replace(/[^\x20-\x7e\u00a0-\u00ffŒœŸ–—…•“”]/gu, "")
    .trim();
const pad = (n: number) => String(n).padStart(2, "0");
const chunks = <T>(a: T[], max: number) => {
  const count = Math.ceil(a.length / max),
    size = Math.ceil(a.length / count);
  return Array.from({ length: count }, (_, i) => a.slice(i * size, (i + 1) * size));
};
const duration = (s?: Entry) => (s?.min ? minutes(s.min) : "Non renseignée");

export function sheetFilename(s: CoachSheet) {
  const who = (s.name.trim() || s.title)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 65);
  return ["TFCL", "Fiche_coach", who, s.start, "S" + s.from + "-S" + s.to].filter(Boolean).join("_") + ".pdf";
}

export function coachPdf(s: CoachSheet) {
  if (!s.weeks.length || !s.highlights.length) throw Error("Aucune séance à présenter.");
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true, putOnlyUsedFonts: true });
  doc.setProperties({ title: "Fiche coach | " + s.title, author: "Two For Coaching Lab" });
  const W = doc.internal.pageSize.getWidth(),
    L = 35,
    R = W - L,
    U = R - L;
  const byWeek = chunks(s.weeks, 18),
    bySession = chunks(s.highlights, 11);
  const pages = byWeek.length + bySession.length + 2;
  const focus = sportName(s.focus);
  const period = s.start ? fr(s.weeks[0].start) + " – " + fr(s.last) : "Semaines " + s.from + " à " + s.to;
  let page = 0;
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    doc.setFillColor(c).rect(x, y, w, h, "F");
  };
  const rule = (y: number, x = L, end = R, c = line) => {
    doc.setDrawColor(c).setLineWidth(0.6).line(x, y, end, y);
  };
  function font(size: number, bold: boolean) {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(size);
  }
  function text(
    x: number,
    y: number,
    value: string,
    size = 10,
    bold = false,
    color = ink,
    width = U,
    right = false,
  ) {
    font(size, bold);
    const v = clean(value);
    let str = v;
    if (doc.getTextWidth(v) > width) {
      let a = 0,
        b = v.length;
      while (a < b) {
        const mid = Math.ceil((a + b) / 2);
        if (doc.getTextWidth(v.slice(0, mid) + "…") <= width) a = mid;
        else b = mid - 1;
      }
      str = v.slice(0, a).trimEnd() + "…";
    }
    doc.setTextColor(color).text(str, x, y, { align: right ? "right" : "left" });
  }
  function paragraph(
    x: number,
    y: number,
    value: string,
    width: number,
    rows: number,
    size = 9.4,
    bold = false,
    color = ink,
    leading = 12,
  ) {
    font(size, bold);
    const lines: string[] = doc.splitTextToSize(clean(value), width);
    lines
      .slice(0, rows)
      .forEach((v, i) =>
        text(x, y + i * leading, v + (i === rows - 1 && lines.length > rows ? "…" : ""), size, bold, color, width),
      );
  }
  function excerpt(e: Entry, width: number, rows: number) {
    font(9.1, false);
    const raw = clean(e.details);
    const sentences = raw.split(/(?<=[.!?])\s+/);
    const fits = (value: string) => doc.splitTextToSize(value, width).length <= rows;
    let kept = "";
    for (const sentence of sentences) {
      const next = [kept, sentence].filter(Boolean).join(" ");
      if (!fits(next)) break;
      kept = next;
    }
    if (kept) return kept;
    const target = e.targets.join("   /   ");
    if (target && fits(target)) return target;
    if (raw && fits(raw)) return raw;
    return raw ? "Consultez la consigne complète dans le plan avant la séance." : "Consigne à compléter.";
  }
  function header(section: string, title: string, sub: string) {
    page++;
    if (page > 1) doc.addPage();
    box(0, 0, W, 127, navy);
    box(0, 0, 6, 127, orange);
    text(L, 28, "TWO FOR COACHING", 10, true, white);
    text(L + 113, 28, "/   LAB", 10, true, aqua);
    text(
      R,
      28,
      [(s.name.trim() || "Fiche coach").toUpperCase(), period].join("     /     "),
      8.6,
      true,
      white,
      U - 160,
      true,
    );
    text(L, 51, pad(page) + "    /    " + section.toUpperCase(), 8.5, true, aqua);
    font(24, true);
    const titleSize = Math.max(15, Math.min(24, (24 * U) / Math.max(doc.getTextWidth(clean(title)), 1)));
    text(L, 84, title, titleSize, true, white);
    paragraph(L, 104, sub, U, 2, 9.3, false, white);
    rule(804);
    text(
      L,
      821,
      "TFC LAB    /    CONFIDENTIEL COACH     •     " + s.origin.toUpperCase() + "    /    " + period,
      8,
      true,
      muted,
      U - 62,
    );
    text(R, 821, pad(page) + "    /    " + pad(pages), 8.5, true, teal, 60, true);
  }
  function panel(top: number, title: string, description: string) {
    box(L, top, U, 68, mint);
    box(L, top, 3, 68, teal);
    text(L + 13, top + 18, title, 10.6, true, teal, U - 25);
    paragraph(L + 13, top + 34, description, U - 25, 3, 9.3, false, ink, 12);
  }
  function tableHead(y: number, cols: number[], head: string[]) {
    box(L, y, U, 22, navy);
    head.forEach((v, i) =>
      text(L + cols[i] + 6, y + 14.5, v, 8.35, true, white, (cols[i + 1] ?? U) - cols[i] - 9),
    );
  }
  function stripe(i: number, y: number, h: number, accent = false) {
    if (accent || i % 2 === 0) box(L, y, U, h, accent ? mint : pale);
    rule(y + h);
  }
  const warnings = [
    s.missing
      ? "* " + "Durées absentes (" + s.missing + "). Les volumes et maxima portent sur les durées renseignées."
      : "",
    s.missingSteps ? "Déroulés manquants dans le modèle Nolio (" + s.missingSteps + ")." : "",
    s.review ? "Revue du coach requise avant prescription." : "",
  ]
    .filter(Boolean)
    .join(" ");
  const others = s.disciplines.filter((k) => k !== s.focus && s.training.some((e) => e.sport === k)).slice(0, 2);
  const top = s.peak;
  // Overview across every discipline; the focus-specific weekly tables remain unchanged.
  header("Vue globale multisport", s.title || "Planification", "Document confidentiel réservé au coach · " + s.origin);
  const disciplines = s.disciplines.filter(k => s.training.some(e => e.sport === k));
  const palette = ["#1462A1", "#006F72", "#DE7842", "#785BA8", "#649B58", "#64748B"];
  const total = s.training.reduce((n, e) => n + (e.min ?? 0), 0);
  text(L, 155, "Volume total connu : " + minutes(total) + " · " + s.training.length + " séances", 15, true);
  text(L, 174, "Compétitions exclues du volume d’entraînement · " + s.races.length + " courses", 9.5, false, muted);
  const columns = Math.min(3, Math.max(1, disciplines.length));
  disciplines.forEach((k,i) => {
    const group = s.training.filter(e => e.sport === k);
    const volume = group.reduce((n,e) => n + (e.min ?? 0),0);
    const x = L + (i % columns) * (U / columns), y = 198 + Math.floor(i / columns) * 29;
    box(x,y-9,9,9,palette[i % palette.length]);
    text(x+13,y,sportName(k) + " · " + minutes(volume) + " · " + group.length,9.3,true,ink,U/columns-15);
  });
  const chartTop = 218 + Math.ceil(disciplines.length / columns) * 29;
  const chartWidth = U - 96;
  const max = Math.max(1,...s.weeks.map(w => w.total));
  const displayed = s.weeks.length > 32 ? s.weeks.filter((_,i) => i % Math.ceil(s.weeks.length / 32) === 0 || i === s.weeks.length - 1) : s.weeks;
  const row = Math.min(16, (735 - chartTop) / Math.max(1,displayed.length));
  if (displayed.length !== s.weeks.length) text(L,chartTop-7,"Semaines échantillonnées · détail complet dans les pages suivantes",8,false,muted);
  displayed.forEach((w,i) => {
    const y = chartTop + i * row;
    text(L,y + row*.68,"S"+w.n,8,false,muted,28);
    let offset = 0;
    for (const [j,k] of disciplines.entries()) {
      const amount = w.training.filter(e => e.sport === k).reduce((n,e) => n+(e.min??0),0);
      if (amount > 0) box(L+34+offset,y,amount/max*chartWidth,Math.max(1,row-3),palette[j%palette.length]);
      offset += amount/max*chartWidth;
    }
    text(R,y+row*.68,minutes(w.total),8,false,ink,60,true);
  });
  if (warnings) paragraph(L, 769, warnings, U, 2, 8.7, false, muted, 11);
  for (const rows of byWeek) {
    header(
      "Charge d'entraînement",
      s.title || "Plan d'entraînement",
      focus +
        "   /   " +
        s.training.length +
        " séance" +
        (s.training.length > 1 ? "s" : "") +
        " d'entraînement   /   " +
        s.races.length +
        " compétition" +
        (s.races.length > 1 ? "s" : "") +
        "   /   " +
        s.origin,
    );
    text(L, 151, "Répartition des volumes", 15, true);
    paragraph(
      L,
      169,
      "Les totaux incluent le renforcement, les transitions et les séances facultatives. Les compétitions sont présentées à part. La couleur orange indique la plus longue séance de " +
        focus.toLowerCase() +
        " de la semaine.",
      U,
      2,
      9.7,
      false,
      muted,
      13,
    );
    const sumPeak = [...s.weeks].sort((a, b) => b.total - a.total)[0];
    const tiles = [
      ["PIC EN " + focus.toUpperCase(), top.volume ? minutes(top.volume) + "  ·  S" + top.n : "—"],
      ["SORTIE LA PLUS LONGUE", s.long ? duration(s.long) + "  ·  " + when(s.long) : "—"],
      ["PIC TOUTES DISCIPLINES", sumPeak.total ? minutes(sumPeak.total) + "  ·  S" + sumPeak.n : "—"],
    ];
    tiles.forEach(([label, value], i) => {
      const x = L + (i * (U + 8)) / 3,
        w = (U - 16) / 3;
      box(x, 198, w, 56, i === 1 ? navy : pale);
      text(x + 10, 215, label, 7.6, true, i === 1 ? aqua : muted, w - 18);
      text(x + 10, 241, value, 16, true, i === 1 ? white : ink, w - 16);
    });
    text(L, 278, "S" + rows[0].n + " – S" + rows.at(-1)!.n + "   /   " + focus, 13, true);
    text(R, 278, "Sortie longue en orange     •     Autres séances en vert", 8.6, false, muted, U - 172, true);
    const cols = [0, 32, 73, 109, 166, 235, 284, 333, 387];
    const labels = others.map((k) => (k === "strength" ? "Renfo" : sportName(k)));
    tableHead(290, cols, [
      "Sem.",
      "Lun.",
      "Nb",
      focus,
      "Répartition",
      labels[0] || "",
      labels[1] || "",
      "Total",
      "Course ou phase",
    ]);
    const h = Math.min(31, 380 / rows.length);
    rows.forEach((w, i) => {
      const y = 312 + i * h;
      stripe(i, y, h, w.volume > 0 && w.volume === top.volume);
      const val = (m: number, missing: boolean) => (m ? minutes(m) : "—") + (missing ? " *" : "");
      const other = (id?: string) => {
        if (!id) return "";
        const a = w.training.filter((e) => e.sport === id);
        return val(
          Math.round(a.reduce((n, e) => n + (e.min ?? 0), 0)),
          a.some((e) => !e.min),
        );
      };
      const cells = [
        "S" + w.n,
        w.start ? fr(w.start).slice(0, 5) : "—",
        String(w.selected.length),
        val(w.volume, w.partial),
        "",
        other(others[0]),
        other(others[1]),
        val(w.total, !!w.missing),
        w.races.map((e) => e.title).join(" / ") || w.theme || "—",
      ];
      cells.forEach((v, j) =>
        text(
          L + cols[j] + 6,
          y + h / 2 + 3,
          v,
          8.5,
          [0, 3, 7, 8].includes(j),
          j === 3 ? teal : j === 8 && w.races.length ? "#A8411A" : ink,
          (cols[j + 1] ?? U) - cols[j] - 8,
        ),
      );
      const x = L + cols[4] + 6,
        scale = 57 / (top.volume || 1);
      box(x, y + h / 2 - 3, 57, 6, line);
      if (w.volume) box(x, y + h / 2 - 3, w.volume * scale, 6, teal);
      if (w.longest) box(x, y + h / 2 - 3, w.longest * scale, 6, orange);
    });
    const tail = 312 + h * rows.length;
    text(
      L,
      tail + 14,
      "Nb = séances de " +
        focus.toLowerCase() +
        ".   Total = tous les sports, hors compétitions.   — = aucune durée comptée.",
      8.4,
      false,
      muted,
    );
    const race = s.races.find((e) => e.priority === "A") ?? s.races.at(-1);
    const next = race
      ? (race.date ? "Le " + fr(race.date) : when(race)) + "   /   " + race.title
      : s.long
        ? when(s.long) + "   /   " + s.long.title
        : "Consulter les séances de la période.";
    panel(
      tail + 25,
      warnings
        ? "Points à vérifier"
        : s.note.trim()
          ? "Note du coach"
          : race
            ? "Échéance du plan"
            : "Séance repère",
      warnings || s.note.trim() || next,
    );
  }
  for (const rows of bySession) {
    header(
      "Séances et compétitions",
      "Les rendez-vous de la préparation",
      "Séances retenues et compétitions de la période. Les consignes sont des extraits du plan, à relire avant la séance.",
    );
    text(
      L,
      154,
      rows[0].week === rows.at(-1)!.week
        ? "Semaine " + rows[0].week
        : "Semaines " + rows[0].week + " à " + rows.at(-1)!.week,
      15,
      true,
    );
    text(R, 154, period, 9, false, muted, 205, true);
    tableHead(168, [0, 71, 235], ["Quand", "Séance", "Consignes du plan"]);
    const h = Math.min(80, 520 / rows.length);
    rows.forEach((e, i) => {
      const y = 190 + i * h;
      stripe(i, y, h, e.race);
      text(L + 6, y + 15, when(e), 9.2, true, teal, 64);
      text(L + 6, y + 29, e.race ? "Épreuve " + e.priority : "S" + e.week, 8, false, muted, 64);
      paragraph(L + 77, y + 14, e.title, 148, 2, 9.2, true, ink, 11);
      text(
        L + 77,
        y + h - 8,
        [e.race ? "Compétition" : sportName(e.sport), e.race ? "" : duration(e)].filter(Boolean).join("   /   "),
        8.2,
        true,
        teal,
        151,
      );
      const maxLines = Math.floor((h - 7) / 11);
      paragraph(L + 241, y + 14, excerpt(e, U - 249, maxLines), U - 249, maxLines, 9.1, false, ink, 11);
    });
    const note = s.note.trim();
    panel(
      190 + h * rows.length + 8,
      note ? "Note du coach" : "À consigner après les séances clés",
      note ||
        "Compare le temps réalisé au temps prévu. Note l'effort perçu sur 10, la qualité du geste en fin de séance et la récupération le lendemain. Consulte le plan complet avant de modifier une consigne.",
    );
  }
  header(
    "Aide à la décision",
    "Fixer les repères de terrain",
    "Les cibles proviennent de la version sélectionnée. Elles restent propres au sport et à la séance indiqués.",
  );
  text(L, 154, "Cibles du plan", 15, true);
  const targets = s.targets.slice(0, 6);
  if (targets.length) {
    tableHead(168, [0, 82, 270], ["Sport", "Séance de référence", "Cibles relevées, hors récupération"]);
    targets.forEach((e, i) => {
      const y = 190 + 37 * i;
      stripe(i, y, 37);
      text(L + 6, y + 15, sportName(e.sport), 8.6, true, teal, 72);
      text(L + 6, y + 28, when(e), 8, false, muted, 72);
      paragraph(L + 88, y + 14, e.title, 175, 2, 9.1, true);
      paragraph(L + 276, y + 14, e.targets.join("   /   "), U - 284, 2, 9.1);
    });
  } else {
    panel(
      168,
      "Cibles à compléter",
      "Aucune zone ou cible structurée exploitable pour cette sélection. Reprends les consignes des séances et vérifie les références de l'athlète avant la prescription.",
    );
  }
  const at = targets.length ? 190 + 37 * targets.length : 242;
  paragraph(
    L,
    at + 16,
    "Exemples issus de la période. Aucune conversion entre VMA, vitesse critique, puissance et fréquence cardiaque. Les valeurs de référence doivent être vérifiées avec l'athlète.",
    U,
    2,
    9.1,
    false,
    muted,
  );
  text(L, at + 61, "Bilan avec l'athlète", 15, true);
  tableHead(at + 74, [0, 128, 305], ["Moment", "À relever", "Décision du coach"]);
  const rows = [
    [
      top.volume ? "S" + top.n + "   /   " + focus : "Bilan du volume",
      "Volume réalisé, effort perçu et qualité de récupération entre les séances.",
      "Comparer à la dernière semaine bien tolérée avant de prolonger les sorties.",
    ],
    [
      s.long ? when(s.long) + "   /   " + duration(s.long) : "Séance repère",
      s.focus === "bike"
        ? "Puissance, position et confort sur les deux moitiés de la sortie."
        : s.focus === "swim"
          ? "Allure et nombre de mouvements à distance comparable."
          : s.focus === "strength"
            ? "Qualité des dernières répétitions et amplitude du geste."
            : "Allure, ressenti et qualité du geste au début et en fin de séance.",
      "Vérifier si l'effort reste stable à conditions comparables avant de retenir une cible.",
    ],
    [
      s.races.length ? when(s.races.at(-1)!) + "   /   Épreuve" : "En fin de période",
      "Écart entre le plan et le réalisé. Noter ce qui explique la différence.",
      "Conserver le repère vérifié ou programmer une nouvelle observation.",
    ],
  ];
  rows.forEach((r, i) => {
    const y = at + 96 + 43 * i;
    stripe(i, y, 43);
    r.forEach((v, j) =>
      paragraph(L + [6, 134, 311][j], y + 13, v, [116, 165, 207][j], 3, 9, j < 2, j === 0 ? teal : ink, 11),
    );
  });
  const y = at + 251;
  text(L, y, "Notes de suivi", 13, true);
  [
    (
      {
        bike: "Puissance retenue (W)",
        run: "Allure retenue (min/km)",
        swim: "Allure retenue (min/100 m)",
        strength: "Charge retenue (kg)",
      } as Record<string, string>
    )[s.focus] ?? "Repère retenu et unité",
    "Effort perçu (/10)",
    "Récupération le lendemain",
    "Adaptation à vérifier",
  ].forEach((v, i) => {
    const x = L + (i % 2) * (U / 2 + 9),
      dy = y + 23 + Math.floor(i / 2) * 39;
    text(x, dy, v, 9, true, teal);
    rule(dy + 17, x, x + U / 2 - 9, muted);
  });
  text(
    L,
    787,
    "Document de travail du coach. Une durée inconnue reste à confirmer dans le plan source.",
    8.3,
    false,
    muted,
  );
  return doc;
}

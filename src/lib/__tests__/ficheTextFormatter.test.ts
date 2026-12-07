import { describe, expect, it } from "vitest";
import { formatFicheText } from "@/lib/ficheTextFormatter";

describe("formatFicheText : années de référence ≠ liste numérotée (plan semi 07/12/2026)", () => {
  it("une fiche avec des références (2015) (2007) garde tout son contenu", () => {
    const raw = "Warm-up: 3' mobilité cheville | Main: Équilibre mono-jambe 30-45s × 2/côté | Références: McKeon et al. (2015) — foot core paradigm · Hrysomallis (2007) — équilibre & blessures.";
    const html = formatFicheText(raw);
    expect(html).toContain("mobilité cheville");
    expect(html).toContain("Équilibre mono-jambe");
    expect(html).toContain("McKeon et al. (2015)");
    expect(html).not.toMatch(/<ol[^>]*><li>2015/);
  });
  it("une vraie liste 1) 2) reste une liste", () => {
    const html = formatFicheText("Circuit : 1) Squat 10 reps 2) Fentes 8/jambe 3) Gainage 30s");
    expect(html).toContain("<ol");
    expect(html).toContain("<li>Squat 10 reps</li>");
    expect(html).toContain("<li>Gainage 30s</li>");
  });
});

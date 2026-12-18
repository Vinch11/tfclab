import { describe, expect, it } from "vitest";
import { FIGURES } from "../figures";
import { getFigurePhoto } from "../figurePhotos";
import { getFigureThumbnail } from "../figurePhotoThumbs";
import { figureSVG } from "../figureSVG";

describe("Functional assessment illustration media", () => {
  it("uses photographs for all eight protocols, preserving diagrams for unchecked poses", () => {
    for (const figures of Object.values(FIGURES)) {
      expect(figures.some((figure) => !!getFigurePhoto(figure))).toBe(true);
    }
    expect(getFigurePhoto(FIGURES.ankle[0])).toBeTruthy();
    expect(getFigurePhoto(FIGURES.ankle[1])).toBeTruthy();
    for (const pose of [...FIGURES.trunk_pushup, ...FIGURES.rotary_stability]) {
      expect(getFigurePhoto(pose)).toBeTruthy();
    }
  });

  it("embeds all seven movement thumbnails in the printable SVG without network requests", () => {
    const poses = [FIGURES.deep_squat[1], FIGURES.hurdle_step[1], FIGURES.inline_lunge[1], FIGURES.shoulder_mobility[1], FIGURES.aslr[1], FIGURES.trunk_pushup[1], FIGURES.rotary_stability[2]];
    for (const pose of poses) {
      expect(getFigureThumbnail(pose)).toMatch(/^data:image\/webp;base64,/);
      expect(figureSVG(pose, { fit: true })).toContain('<image href="data:image/webp;base64,');
      expect(figureSVG(pose, { zones: true, fit: true })).not.toContain("<image ");
    }
  });

  it("continues rendering the original anatomical diagram when no thumbnail exists", () => {
    const html = figureSVG(FIGURES.ankle[1], { fit: true });
    expect(html).toContain("<svg ");
    expect(html).toContain("<polyline ");
    expect(html).not.toContain("<image ");
  });
});

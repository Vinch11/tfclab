/**
 * Original generated demonstration photos; never a source of scoring criteria.
 * FIGURES remains the source of positioning and measurement landmarks.
 * Unreliable poses are deliberately left as protocol diagrams.
 */
import { FIGURES, type Figure } from "./figures";
import photo_squat_start from "@/assets/fms/squat_start.webp";
import photo_squat_end from "@/assets/fms/squat_end.webp";
import photo_hurdle_step_0 from "@/assets/fms/hurdle_step-0.webp";
import photo_hurdle_step_1 from "@/assets/fms/hurdle_step-1.webp";
import photo_lunge_start from "@/assets/fms/lunge_start.webp";
import photo_lunge_end from "@/assets/fms/lunge_end.webp";
import photo_ankle_0 from "@/assets/fms/ankle-0.webp";
import photo_ankle_1 from "@/assets/fms/ankle-1.webp";
import photo_shoulder_mobility_0 from "@/assets/fms/shoulder_mobility-0.webp";
import photo_shoulder_end from "@/assets/fms/shoulder_end.webp";
import photo_shoulder_clearing from "@/assets/fms/shoulder_clearing.webp";
import photo_aslr_start from "@/assets/fms/aslr_start.webp";
import photo_aslr_end from "@/assets/fms/aslr_end.webp";
import photo_trunk_pushup_0 from "@/assets/fms/trunk_pushup-0.webp";
import photo_trunk_pushup_1 from "@/assets/fms/trunk_pushup-1.webp";
import photo_trunk_pushup_2 from "@/assets/fms/trunk_pushup-2.webp";
import photo_rotary_stability_0 from "@/assets/fms/rotary_stability-0.webp";
import photo_rotary_stability_1 from "@/assets/fms/rotary_stability-1.webp";
import photo_rotary_stability_2 from "@/assets/fms/rotary_stability-2.webp";
import photo_rotary_stability_3 from "@/assets/fms/rotary_stability-3.webp";
const photos: Record<keyof typeof FIGURES, readonly (string | null)[]> = {
  deep_squat: [photo_squat_start, photo_squat_end],
  hurdle_step: [photo_hurdle_step_0, photo_hurdle_step_1],
  inline_lunge: [photo_lunge_start, photo_lunge_end],
  ankle: [photo_ankle_0, photo_ankle_1],
  shoulder_mobility: [photo_shoulder_mobility_0, photo_shoulder_end, photo_shoulder_clearing],
  aslr: [photo_aslr_start, photo_aslr_end],
  trunk_pushup: [photo_trunk_pushup_0, photo_trunk_pushup_1, photo_trunk_pushup_2],
  rotary_stability: [photo_rotary_stability_0, photo_rotary_stability_1, photo_rotary_stability_2, photo_rotary_stability_3],
};
const byFigure = new Map<Figure, string>();
for (const key of Object.keys(photos) as (keyof typeof FIGURES)[]) {
  FIGURES[key].forEach((figure, index) => {
    const src = photos[key][index];
    if (src) byFigure.set(figure, src);
  });
}
export function getFigurePhoto(figure: Figure): string | undefined {
  return byFigure.get(figure);
}

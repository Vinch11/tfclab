import { describe, expect, it } from 'vitest';
import { CS_VMA_ZONE, CS_VMA_ATTENTION, csVmaReferenceBand } from '../criticalSpeedVmaReference';
describe('TFCL CS/VMA reference v1', () => {
  it('retains the plan threshold and derives the attention boundary from the existing engine logic', () => {
    expect(CS_VMA_ZONE.low).toBe(85.4);
    expect(CS_VMA_ATTENTION).toBe(81.2);
  });
  it.each([[69.9,'check-low'], [70,'low'],[81.1,'low'],[81.2,'attention'],[85.3,'attention'],[85.4,'reference'],[87.4,'reference'],[91,'reference'],[91.1,'high'],[98,'high'],[98.1,'check-high']])('classifies %s as %s', (value, label) => {
    expect(csVmaReferenceBand(value as number).id).toBe(label);
  });
});

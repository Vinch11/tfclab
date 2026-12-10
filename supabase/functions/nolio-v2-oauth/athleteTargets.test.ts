import { assertEquals } from 'jsr:@std/assert@1';
import { athleteTargetKeys, latestMetricValue, metricItemFor } from './athleteTargets.ts';

Deno.test('Les clés demandées sont validées, dédoublonnées et bornées ; le RPE ne se demande pas', () => {
  assertEquals(athleteTargetKeys(['FTP', 'VMA', 'FTP', 'RPE', 'ftp', '../x', 42]), ['FTP', 'VMA']);
  assertEquals(athleteTargetKeys('FTP'), []);
  assertEquals(athleteTargetKeys(Array.from({ length: 12 }, (_, i) => `K${i}`)).length, 8);
});

Deno.test('La métrique retenue a exactement la clé demandée (FTP, pas FTP Running)', () => {
  const data = { data: [
    { id: 'mti_run', key: { untrusted_text: 'FTPRUNNING' }, unit: { untrusted_text: 'km/h' } },
    { id: 'mti_ftp', key: { untrusted_text: 'FTP' }, unit: { untrusted_text: 'W' } },
  ] };
  assertEquals(metricItemFor(data, 'FTP'), { id: 'mti_ftp', unit: 'W' });
  assertEquals(metricItemFor(data, 'VMA'), null);
  assertEquals(metricItemFor(null, 'FTP'), null);
});

Deno.test('Sans valeur enregistrée, la métrique est absente ; sinon la plus récente est rendue', () => {
  assertEquals(latestMetricValue({ data: [] }), null);
  assertEquals(latestMetricValue({ data: [{ value: 210, date_start: '2026-11-12' }, { value: 200, date_start: '2026-09-01' }] }), { value: 210, date: '2026-11-12' });
  assertEquals(latestMetricValue({ data: [{ value: null, date_start: '2026-11-12' }] }), null);
});

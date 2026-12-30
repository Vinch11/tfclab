import { assertEquals } from 'jsr:@std/assert@1';
import { selectProtocolStreams } from './protocolStreams.ts';

Deno.test('FC explicit opt-in; legacy allowlist unchanged, no GPS or credentials', () => {
  const payload = {stream_time:[0,1,2],stream_watts:[200,201,202],stream_heartrate:[140,'bad',NaN],
    stream_lat:[50,51,52],access_token:'secret',stream_custom:[1,2,3]};
  assertEquals(selectProtocolStreams(payload,false),{stream_time:[0,1,2],stream_watts:[200,201,202]});
  assertEquals(selectProtocolStreams(payload,true),{stream_time:[0,1,2],stream_watts:[200,201,202],stream_heartrate:[140,null,null]});
});
Deno.test('Missing/malformed heart rate stays absent; zeros not inserted', () => {
  assertEquals(selectProtocolStreams({stream_time:[0,1],stream_heartrate:'invalid'},true),{stream_time:[0,1]});
  assertEquals(selectProtocolStreams(null,true),{});
});

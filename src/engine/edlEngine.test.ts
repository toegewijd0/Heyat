import test from 'node:test';
import assert from 'node:assert/strict';
import rawPayloadJson from '../data/rawVideoPayload.json';
import {
  CONTEXT_CLIPS,
  DEFAULT_TOPIC_STYLE_MAP,
  SHOT_TELEMETRY,
  TOPIC_CLUSTERS,
} from '../data/visualAndBlueprints';
import type { RawVideoPayload } from '../types/pipeline';
import {
  buildDirectorsEdl,
  buildGeneralDataExport,
  formatSrtTimestamp,
  formatTimecode,
  generateColabCells,
  generateSrtForRange,
} from './edlEngine';

const rawPayload = rawPayloadJson as RawVideoPayload;

test('formats timecodes and SRT timestamps deterministically', () => {
  assert.equal(formatTimecode(0), '00:00.0');
  assert.equal(formatTimecode(125.4), '02:05.4');
  assert.equal(formatSrtTimestamp(0), '00:00:00,000');
  assert.equal(formatSrtTimestamp(65.325), '00:01:05,325');
});

test('generates valid General_Data export with both zones and 5 context clips', () => {
  const exported = buildGeneralDataExport(rawPayload, SHOT_TELEMETRY, TOPIC_CLUSTERS, CONTEXT_CLIPS);
  assert.equal(exported.media_telemetry.width, 1920);
  assert.equal(exported.media_telemetry.height, 1080);
  assert.equal(exported.zone_1_context_and_audio_timing.speech_segments.length, 57);
  assert.equal(exported.zone_1_context_and_audio_timing.rms_dbfs_per_sec.length, 823);
  assert.equal(exported.phase_2_standalone_context_clips.length, 5);
  assert.ok(exported.phase_2_standalone_context_clips[0].srt_subtitles.includes('00:00:00,000 -->'));
});

test('builds monotonic, gap-free Director EDL across all active segments', () => {
  const edl = buildDirectorsEdl(
    rawPayload.speech_segments,
    SHOT_TELEMETRY,
    TOPIC_CLUSTERS,
    DEFAULT_TOPIC_STYLE_MAP
  );
  assert.ok(edl.length >= 50);
  let prevEnd = 0;
  for (const cue of edl) {
    assert.ok(cue.source_end > cue.source_start);
    assert.equal(Math.abs(cue.timeline_start - prevEnd) < 0.01, true);
    prevEnd = cue.timeline_end;
  }
});

test('generated Colab Python cells obey all engineering rules (no zoompan, no TODO, stream uniformity)', () => {
  const edl = buildDirectorsEdl(
    rawPayload.speech_segments,
    SHOT_TELEMETRY,
    TOPIC_CLUSTERS,
    DEFAULT_TOPIC_STYLE_MAP
  );
  const cells = generateColabCells(edl, rawPayload, CONTEXT_CLIPS);
  assert.equal(cells.length, 5);

  const joined = cells.map((c) => c.code).join('\n');
  assert.equal(joined.includes('TODO'), false);
  // Ensure zoompan filter is never invoked in code (comment may say "Zero zoompan")
  assert.equal(/\bzoompan=/.test(joined), false);
  assert.ok(joined.includes('setsar=1'));
  assert.ok(joined.includes('yuv420p'));
  assert.ok(joined.includes('-framerate", "30", "-loop", "1"'));
  assert.ok(joined.includes(':shortest=1'));
  assert.ok(joined.includes('loudnorm=I=-14:TP=-1.0'));
  assert.ok(joined.includes('"-c", "copy"'));
});

test('generates normalized SRT subtitles for a clip range', () => {
  const srt = generateSrtForRange(rawPayload.speech_segments, 117.163, 279.524, true);
  assert.ok(srt.startsWith('1\n00:00:00,000 -->'));
});

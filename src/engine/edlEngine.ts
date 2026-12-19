import type {
  ColabCell,
  ContextClip,
  EdlCue,
  RawVideoPayload,
  ShotTelemetry,
  SpeechSegment,
  StyleBlueprint,
  StyleId,
  TopicCluster,
} from '../types/pipeline';
import { STYLE_BLUEPRINTS } from '../data/visualAndBlueprints';

export function formatTimecode(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe - Math.floor(safe)) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export function formatSrtTimestamp(sec: number): string {
  const safe = Math.max(0, sec);
  const hours = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  const adjMs = ms === 1000 ? 999 : ms;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')},${String(adjMs).padStart(3, '0')}`;
}

export function generateSrtForRange(
  segments: SpeechSegment[],
  rangeStart: number,
  rangeEnd: number,
  includeEnglish = true
): string {
  const inRange = segments.filter(
    (s) => s.end > rangeStart && s.start < rangeEnd && s.persian_text.trim().length > 0
  );
  return inRange
    .map((seg, i) => {
      const localStart = Math.max(0, seg.start - rangeStart);
      const localEnd = Math.max(localStart + 0.4, Math.min(rangeEnd, seg.end) - rangeStart);
      const textLines = includeEnglish && seg.english_summary
        ? `${seg.persian_text.trim()}\n${seg.english_summary.trim()}`
        : seg.persian_text.trim();
      return `${i + 1}\n${formatSrtTimestamp(localStart)} --> ${formatSrtTimestamp(localEnd)}\n${textLines}`;
    })
    .join('\n\n');
}

export function findShotAtTime(shots: ShotTelemetry[], t: number): ShotTelemetry {
  return (
    shots.find((sh) => t >= sh.start && t < sh.end) ||
    shots[shots.length - 1]
  );
}

export function findTopicForSegment(topics: TopicCluster[], segId: string): TopicCluster {
  return (
    topics.find((tp) => tp.segment_refs.includes(segId)) ||
    topics[0]
  );
}

function pickVfxForStyle(
  styleId: StyleId,
  seg: SpeechSegment,
  isTopicStart: boolean,
  isLastSeg: boolean
): { effect: string; params: Record<string, string | number | boolean>; callout: string } {
  if (isLastSeg && (styleId === 'style_2' || styleId === 'style_6')) {
    return {
      effect: 'endcard_character_scramble_title',
      params: { title_reveal_sec: 1.2, logo_glow_blur_px: 18, particles: true },
      callout: 'یا حسین (ع) · پایان مجلس',
    };
  }
  switch (styleId) {
    case 'style_1':
      if (seg.hook_strength >= 8 || seg.english_summary.toLowerCase().includes('quran') || seg.english_summary.toLowerCase().includes('surah')) {
        return {
          effect: 'split_screen_duotone_halftone_plate',
          params: { speaker_panel_width_pct: 55, archival_panel_width_pct: 45, halftone_dot_size_px: 4, palette: 'emerald_green' },
          callout: seg.topic_label,
        };
      }
      return {
        effect: 'studio_reframe_punch_in',
        params: { scale_start: 1.0, scale_end: 1.14, anchor: 'upper_center_headroom' },
        callout: isTopicStart ? seg.topic_label : '',
      };
    case 'style_2':
      if (seg.seg_id === 'SEG_001') {
        return {
          effect: 'cold_open_riser_vignette',
          params: { vignette_angle: 'PI/4', exposure_ev: -0.6 },
          callout: 'هیئت نریمانی · اصفهان',
        };
      }
      if (seg.hook_strength >= 9) {
        return {
          effect: 'amber_duotone_hook_wash',
          params: { tint_hex: '#D96B27', scale_start: 1.0, scale_end: 1.08 },
          callout: seg.topic_label,
        };
      }
      if (seg.emphasis_peaks_sec.length >= 2) {
        return {
          effect: 'tri_band_color_split_stack',
          params: { rows: 3, top_tint: 'crimson_duotone', middle_tint: 'natural', bottom_tint: 'grayscale' },
          callout: '',
        };
      }
      return {
        effect: 'monochrome_halftone_aroll_grade',
        params: { saturation: 0, contrast: 1.24, scale_start: 1.0, scale_end: 1.06 },
        callout: isTopicStart ? seg.topic_label : '',
      };
    case 'style_3':
      return seg.hook_strength >= 8
        ? {
            effect: 'bass_drop_aberration',
            params: { rgb_offset_px: 8, flash_intensity: 0.55 },
            callout: seg.topic_label,
          }
        : {
            effect: 'snap_punch_zoom',
            params: { scale_start: 1.0, scale_end: 1.22 },
            callout: '',
          };
    case 'style_4':
      return seg.hook_strength >= 8 || isTopicStart
        ? {
            effect: 'keyword_spring_caption',
            params: { position: 'lower_center', spring_damping: 14 },
            callout: seg.topic_label,
          }
        : {
            effect: 'exp_punch_in_zoom',
            params: { scale_start: 1.0, scale_end: 1.15 },
            callout: '',
          };
    case 'style_5':
      return isTopicStart
        ? {
            effect: 'editorial_chapter_title',
            params: { position: 'center_left', duration_sec: 2.2 },
            callout: seg.topic_label,
          }
        : {
            effect: 'slow_dolly_push',
            params: { scale_start: 1.0, scale_end: 1.06 },
            callout: '',
          };
    case 'style_6':
    default:
      if (seg.avg_rms_dbfs >= -15.0 || seg.hook_strength >= 9) {
        return {
          effect: 'full_bleed_climax_push_in',
          params: { scale_start: 1.0, scale_end: 1.08, letterbox_bars: true },
          callout: isTopicStart ? seg.topic_label : '',
        };
      }
      return {
        effect: 'studio_clarity_vignette_grade',
        params: { contrast_boost: 1.12, saturation: 1.06, vignette_angle_rad: 0.42 },
        callout: isTopicStart ? seg.topic_label : '',
      };
  }
}

export function buildDirectorsEdl(
  segments: SpeechSegment[],
  shots: ShotTelemetry[],
  topics: TopicCluster[],
  topicStyleAssignments: Record<string, StyleId>,
  blueprints: Record<StyleId, StyleBlueprint> = STYLE_BLUEPRINTS
): EdlCue[] {
  const cues: EdlCue[] = [];
  let timelineCursor = 0;
  let prevTopicId = '';

  const activeSegs = segments.filter((s) => !s.is_retake_or_filler && s.duration >= 1.5);

  activeSegs.forEach((seg, idx) => {
    const topic = findTopicForSegment(topics, seg.seg_id);
    const styleId = topicStyleAssignments[topic.topic_id] || topic.recommended_style_id || 'style_6';
    const bp = blueprints[styleId];
    const isTopicStart = topic.topic_id !== prevTopicId;
    const isLastSeg = idx === activeSegs.length - 1;
    const shot = findShotAtTime(shots, (seg.start + seg.end) / 2);

    // Trim excess silence > blueprint threshold from leading edge
    const trimLead =
      seg.silence_before > bp.pacing_rules.remove_pauses_longer_than_sec
        ? Math.min(seg.silence_before - 0.12, 0.45)
        : 0;
    const srcStart = Number((seg.cut_safe_start + trimLead * 0.25).toFixed(3));
    const srcEnd = Number(Math.max(srcStart + 1.2, seg.cut_safe_end).toFixed(3));
    const dur = Number((srcEnd - srcStart).toFixed(3));

    const vfx = pickVfxForStyle(styleId, seg, isTopicStart, isLastSeg);
    const transitionIn = isTopicStart
      ? bp.topic_grouping_rules.topic_transition_effect
      : bp.transition_ids[idx % bp.transition_ids.length] || 'tight_speech_hard_cut';
    const transitionDur = isTopicStart
      ? bp.topic_grouping_rules.topic_transition_duration_sec
      : transitionIn.includes('hard')
      ? 0
      : 0.22;

    cues.push({
      cue_id: `CUE_${String(idx + 1).padStart(3, '0')}`,
      order: idx + 1,
      seg_ref: seg.seg_id,
      topic_id: topic.topic_id,
      style_id: styleId,
      style_name: bp.blueprint_name,
      source_start: srcStart,
      source_end: srcEnd,
      timeline_start: Number(timelineCursor.toFixed(3)),
      timeline_end: Number((timelineCursor + dur).toFixed(3)),
      duration: dur,
      shot_type: shot.shot_type,
      crop_9x16_x: shot.crop_9x16_x,
      vfx_effect: vfx.effect,
      vfx_params: vfx.params,
      transition_in: transitionIn,
      transition_duration_sec: transitionDur,
      j_cut_lead_sec: bp.pacing_rules.j_cut_lead_sec,
      callout_text: vfx.callout,
      caption_persian: seg.persian_text,
      caption_english: seg.english_summary,
      audio_duck_bgm_db: styleId === 'style_1' || styleId === 'style_6' ? -22 : -18,
    });

    timelineCursor += dur;
    prevTopicId = topic.topic_id;
  });

  return cues;
}

export function buildGeneralDataExport(
  rawPayload: RawVideoPayload,
  shots: ShotTelemetry[],
  topics: TopicCluster[],
  clips: ContextClip[]
) {
  return {
    schema_version: '2.0.0',
    generated_at: '2026-12-18T13:40:00Z',
    source: rawPayload.source,
    media_telemetry: rawPayload.media_telemetry,
    zone_1_context_and_audio_timing: {
      silence_detection_config: {
        threshold_dbfs: rawPayload.silence_telemetry.threshold_dbfs,
        min_silence_ms: rawPayload.silence_telemetry.min_silence_ms,
        total_silence_intervals: rawPayload.silence_telemetry.total_intervals,
        pauses_gt_250ms_count: rawPayload.silence_telemetry.pauses_gt_250ms_count,
        silences_gt_600ms_count: rawPayload.silence_telemetry.silences_gt_600ms_count,
      },
      longest_silences: rawPayload.silence_telemetry.longest_silences,
      pauses_gt_250ms: rawPayload.silence_telemetry.pauses_gt_250ms,
      rms_dbfs_per_sec: rawPayload.rms_dbfs_per_sec,
      speech_segments: rawPayload.speech_segments,
      topic_clusters: topics,
    },
    zone_2_visual_and_spatial_telemetry: {
      aspect_ratio_conversion: {
        source_resolution: '1920x1080',
        vertical_9x16_crop_size: '608x1080',
        crop_filter_template: 'crop=608:1080:{crop_9x16_x}:0,scale=1080:1920',
      },
      shots,
      clean_broll_cutaways: shots.filter((s) => s.is_broll_clean),
    },
    phase_2_standalone_context_clips: clips.map((clip) => ({
      ...clip,
      srt_subtitles: generateSrtForRange(rawPayload.speech_segments, clip.start, clip.end, true),
    })),
  };
}

export function generatePhase2ClipperCode(
  clips: ContextClip[],
  rawPayload: RawVideoPayload
): string {
  const slug = rawPayload.source.video_slug;
  const clipRecords = clips.map((c) => ({
    clip_id: c.clip_id,
    title: c.title,
    persian_title: c.persian_title,
    start: c.start,
    end: c.end,
    audience_context: c.audience_context,
    trimmed_silence_cuts: c.trimmed_silence_cuts,
    srt_content: generateSrtForRange(rawPayload.speech_segments, c.start, c.end, true),
  }));

  return `# ==============================================================================
# PHASE 2 — ZERO-ENCODE CONTEXT CLIP SPLITTER (-c copy) & DRIVE ARCHIVER
# Saves General_Data.json + chronological standalone clips (1-5 min) + .srt subs
# ==============================================================================
import os, json, subprocess, urllib.request

VIDEO_SLUG = ${JSON.stringify(slug)}
RAW_VIDEO_URL = ${JSON.stringify(rawPayload.source.url)}
VIDEO_FOLDER = os.path.join(DRIVE_ROOT, VIDEO_SLUG)
CLIPS_OUT_DIR = os.path.join(VIDEO_FOLDER, "context_clips")
os.makedirs(VIDEO_FOLDER, exist_ok=True)
os.makedirs(CLIPS_OUT_DIR, exist_ok=True)

if "RAW_VIDEO" not in globals() or not os.path.exists(RAW_VIDEO):
    RAW_VIDEO = f"/content/work/{VIDEO_SLUG}.mp4"
    if not os.path.exists(RAW_VIDEO):
        print(f"Downloading source video to {RAW_VIDEO}...")
        urllib.request.urlretrieve(RAW_VIDEO_URL, RAW_VIDEO)

# 1. Persist General_Data.json into video-specific Drive folder
GENERAL_DATA_PATH = os.path.join(VIDEO_FOLDER, "General_Data.json")
if os.path.exists("/content/work/raw_analysis.json") and not os.path.exists(GENERAL_DATA_PATH):
    with open("/content/work/raw_analysis.json", "r", encoding="utf-8") as src_f:
        raw_payload = json.load(src_f)
    with open(GENERAL_DATA_PATH, "w", encoding="utf-8") as dst_f:
        json.dump(raw_payload, dst_f, ensure_ascii=False, indent=2)

CONTEXT_CLIPS = ${JSON.stringify(clipRecords, null, 2)}

manifest = []
for clip in CONTEXT_CLIPS:
    cid = clip["clip_id"]
    out_mp4 = os.path.join(CLIPS_OUT_DIR, f"{cid}.mp4")
    out_srt = os.path.join(CLIPS_OUT_DIR, f"{cid}.srt")
    out_meta = os.path.join(CLIPS_OUT_DIR, f"{cid}_context.json")

    # Zero-encode stream copy (-c copy) with fast input seeking
    cmd = [
        "ffmpeg", "-y",
        "-ss", f"{clip['start']:.3f}",
        "-to", f"{clip['end']:.3f}",
        "-i", RAW_VIDEO,
        "-c", "copy",
        "-avoid_negative_ts", "make_zero",
        "-movflags", "+faststart",
        out_mp4,
    ]
    subprocess.run(cmd, check=True)

    with open(out_srt, "w", encoding="utf-8") as f:
        f.write(clip["srt_content"])

    clip_meta = {
        "clip_id": cid,
        "title": clip["title"],
        "persian_title": clip["persian_title"],
        "start_sec": clip["start"],
        "end_sec": clip["end"],
        "duration_sec": round(clip["end"] - clip["start"], 3),
        "audience_context": clip["audience_context"],
        "trimmed_silence_cuts": clip["trimmed_silence_cuts"],
        "srt_file": f"{cid}.srt",
        "video_file": f"{cid}.mp4",
    }
    with open(out_meta, "w", encoding="utf-8") as f:
        json.dump(clip_meta, f, ensure_ascii=False, indent=2)
    manifest.append(clip_meta)
    print(f"[OK] {cid}: {clip['start']:.2f}s -> {clip['end']:.2f}s (-c copy) saved to {out_mp4}")

with open(os.path.join(VIDEO_FOLDER, "context_clips_manifest.json"), "w", encoding="utf-8") as f:
    json.dump({"video_slug": VIDEO_SLUG, "clips": manifest}, f, ensure_ascii=False, indent=2)
print(f"Done. All {len(manifest)} context clips, SRT files, and General_Data archived in {VIDEO_FOLDER}")
`;
}

export function generateColabCells(
  cues: EdlCue[],
  rawPayload: RawVideoPayload,
  clips: ContextClip[]
): ColabCell[] {
  const slug = rawPayload.source.video_slug;
  const edlTrimmed = cues.map((c) => ({
    cue_id: c.cue_id,
    seg_ref: c.seg_ref,
    topic_id: c.topic_id,
    style_id: c.style_id,
    source_start: c.source_start,
    source_end: c.source_end,
    duration: c.duration,
    shot_type: c.shot_type,
    crop_9x16_x: c.crop_9x16_x,
    vfx_effect: c.vfx_effect,
    vfx_params: c.vfx_params,
    transition_in: c.transition_in,
    transition_duration_sec: c.transition_duration_sec,
    j_cut_lead_sec: c.j_cut_lead_sec,
    callout_text: c.callout_text,
    caption_persian: c.caption_persian,
    audio_duck_bgm_db: c.audio_duck_bgm_db,
  }));

  const cell0 = `# ==============================================================================
# CELL 0 — RAW VIDEO ANALYZER & PERSISTENT JSON SAVER (raw_analysis.json)
# Probes streams, detects -40 dBFS silences, runs Whisper large-v3 word timing
# snapped to pydub waveform boundaries, and caches to Drive + /content/work.
# ==============================================================================
import os, json, re, subprocess, urllib.request
import numpy as np
from pydub import AudioSegment, silence

VIDEO_SLUG = ${JSON.stringify(slug)}
RAW_VIDEO_URL = ${JSON.stringify(rawPayload.source.url)}
os.makedirs(WORK_DIR, exist_ok=True)
os.makedirs(CLIPS_DIR, exist_ok=True)
os.makedirs(RENDERS_DIR, exist_ok=True)
os.makedirs(os.path.join(DRIVE_ROOT, "analysis"), exist_ok=True)
os.makedirs(os.path.join(DRIVE_ROOT, VIDEO_SLUG), exist_ok=True)
os.makedirs(os.path.join(DRIVE_ROOT, "output"), exist_ok=True)

LOCAL_ANALYSIS = os.path.join(WORK_DIR, "raw_analysis.json")
DRIVE_ANALYSIS = os.path.join(DRIVE_ROOT, "analysis", f"{VIDEO_SLUG}_raw_analysis.json")
GENERAL_DATA_COPY = os.path.join(DRIVE_ROOT, VIDEO_SLUG, "General_Data.json")

if "RAW_VIDEO" not in globals() or not os.path.exists(RAW_VIDEO):
    RAW_VIDEO = os.path.join(WORK_DIR, f"{VIDEO_SLUG}.mp4")
    if not os.path.exists(RAW_VIDEO):
        print(f"Downloading {RAW_VIDEO_URL} -> {RAW_VIDEO}")
        urllib.request.urlretrieve(RAW_VIDEO_URL, RAW_VIDEO)

media_meta = probe_video(RAW_VIDEO)
print("Probed media:", media_meta)

if os.path.exists(DRIVE_ANALYSIS):
    print(f"Found cached raw_analysis.json on Drive: {DRIVE_ANALYSIS}")
    with open(DRIVE_ANALYSIS, "r", encoding="utf-8") as f:
        raw_analysis = json.load(f)
    with open(LOCAL_ANALYSIS, "w", encoding="utf-8") as f:
        json.dump(raw_analysis, f, ensure_ascii=False, indent=2)
else:
    # 1. Extract 16kHz mono WAV for silence + Whisper analysis
    wav_path = os.path.join(WORK_DIR, f"{VIDEO_SLUG}_16k.wav")
    run_cmd(f'ffmpeg -y -i "{RAW_VIDEO}" -vn -ac 1 -ar 16000 "{wav_path}" -loglevel error')

    # 2. Pydub waveform silence intervals (<= -40 dBFS, min 30ms)
    audio = AudioSegment.from_wav(wav_path)
    sil_ms = silence.detect_silence(audio, min_silence_len=30, silence_thresh=-40)
    silences = [
        {"start": round(s / 1000.0, 3), "end": round(e / 1000.0, 3), "duration": round((e - s) / 1000.0, 3)}
        for s, e in sil_ms
    ]

    # 3. Whisper large-v3 word-level transcription
    import whisper
    model = whisper.load_model("large-v3")
    result = model.transcribe(wav_path, language="fa", word_timestamps=True, verbose=False)

    def snap_boundary(t):
        best = min(silences, key=lambda x: abs(((x["start"] + x["end"]) / 2.0) - t), default=None)
        if best and abs(((best["start"] + best["end"]) / 2.0) - t) <= 0.75:
            return round((best["start"] + best["end"]) / 2.0, 3), best
        return round(t, 3), None

    segments_out = []
    for idx, seg in enumerate(result.get("segments", [])):
        st, sil_in = snap_boundary(seg["start"])
        en, sil_out = snap_boundary(seg["end"])
        sil_dur = sil_in["duration"] if sil_in else 0.0
        sil_type = "none" if sil_dur <= 0 else ("gap" if sil_dur < 0.15 else ("pause" if sil_dur < 0.45 else "silence"))
        segments_out.append({
            "seg_id": f"SEG_{idx+1:03d}",
            "start": st,
            "end": max(st + 0.5, en),
            "duration": round(max(0.5, en - st), 3),
            "cut_safe_start": round(sil_in["end"] - 0.02, 3) if sil_in else st,
            "cut_safe_end": round(sil_out["start"] + 0.02, 3) if sil_out else en,
            "silence_before": sil_dur,
            "silence_type": sil_type,
            "is_speech_start": sil_dur >= 0.15 or idx == 0,
            "persian_text": seg.get("text", "").strip(),
            "words": [
                {"word": w["word"], "start": round(w["start"], 3), "end": round(w["end"], 3)}
                for w in seg.get("words", [])
            ],
        })

    raw_analysis = {
        "source": {"video_slug": VIDEO_SLUG, "url": RAW_VIDEO_URL},
        "media_telemetry": media_meta,
        "silence_intervals": silences,
        "speech_segments": segments_out,
        "visual_telemetry": {
            "width": media_meta["width"],
            "height": media_meta["height"],
            "fps": media_meta["fps"],
            "default_9x16_crop": {"w": 608, "h": 1080, "x_closeup": 751, "x_wide": 656, "x_3q": 336},
        },
    }
    for out_p in (LOCAL_ANALYSIS, DRIVE_ANALYSIS, GENERAL_DATA_COPY):
        with open(out_p, "w", encoding="utf-8") as f:
            json.dump(raw_analysis, f, ensure_ascii=False, indent=2)
    print(f"Saved raw_analysis.json ({len(segments_out)} segments, {len(silences)} silences)")
`;

  const cellA = `# ==============================================================================
# CELL A — MICRO-CLIP TRIMMING & STREAM-UNIFORM BASE ASSEMBLY
# Cuts every EDL cue at verified silence boundaries and normalizes all streams
# to 1920x1080 @ 30fps, yuv420p, setsar=1, 48kHz stereo AAC before concat.
# ==============================================================================
import os, json, subprocess

EDL_CUES = ${JSON.stringify(edlTrimmed, null, 2)}

clip_files = []
for cue in EDL_CUES:
    cid = cue["cue_id"]
    out_clip = os.path.join(CLIPS_DIR, f"{cid}.mp4")
    st = cue["source_start"]
    dur = max(0.8, cue["source_end"] - st)

    # Stream-uniform micro-clip extraction (-preset ultrafast -crf 18)
    vf_norm = (
        "fps=30,"
        "scale=1920:1080:force_original_aspect_ratio=decrease,"
        "pad=1920:1080:(ow-iw)/2:(oh-ih)/2,"
        "setsar=1,format=yuv420p,setpts=PTS-STARTPTS"
    )
    af_norm = "aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,asetpts=PTS-STARTPTS"
    cmd = [
        "ffmpeg", "-y",
        "-ss", f"{st:.3f}",
        "-t", f"{dur:.3f}",
        "-i", RAW_VIDEO,
        "-vf", vf_norm,
        "-af", af_norm,
        "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        out_clip,
    ]
    subprocess.run(cmd, check=True)
    clip_files.append(out_clip)

concat_txt = os.path.join(WORK_DIR, "clips_concat.txt")
with open(concat_txt, "w", encoding="utf-8") as f:
    for p in clip_files:
        f.write(f"file '{p}'\\n")

BASE_RENDER = os.path.join(RENDERS_DIR, "01_assembled_base.mp4")
subprocess.run([
    "ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", concat_txt,
    "-c", "copy", BASE_RENDER
], check=True)
print(f"[OK] Assembled {len(clip_files)} normalized micro-clips -> {BASE_RENDER}")
`;

  const cellB = `# ==============================================================================
# CELL B — FAST AE-STYLE VFX & MOTION GRAPHICS (VECTORIZED NUMPY + PIL + FFMPEG)
# Zero zoompan (uses scale=trunc(W*expr/2)*2 + crop), static PNGs use
# -framerate 30 -loop 1 + :shortest=1, and 2D glitches use NumPy rawvideo pipes.
# ==============================================================================
import os, json, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont

VFX_CLIPS_DIR = os.path.join(WORK_DIR, "vfx_clips")
ASSETS_DIR = os.path.join(WORK_DIR, "vfx_assets")
os.makedirs(VFX_CLIPS_DIR, exist_ok=True)
os.makedirs(ASSETS_DIR, exist_ok=True)

# 1. Pre-generate 1920x1080 halftone dot-matrix + diagonal scanline PNG overlay
halftone_path = os.path.join(ASSETS_DIR, "halftone_scanlines.png")
yy, xx = np.mgrid[0:1080, 0:1920]
dots = (((xx % 8) < 3) & ((yy % 8) < 3)).astype(np.uint8) * 36
scan = (((xx + yy) % 12) < 2).astype(np.uint8) * 24
alpha = np.clip(dots + scan, 0, 55).astype(np.uint8)
rgba = np.zeros((1080, 1920, 4), dtype=np.uint8)
rgba[..., :3] = 255
rgba[..., 3] = alpha
Image.fromarray(rgba, mode="RGBA").save(halftone_path)

def render_callout_png(text, out_png, accent_hex="#10B981"):
    img = Image.new("RGBA", (1920, 1080), (0, 0, 0, 0))
    if not text:
        img.save(out_png)
        return
    draw = ImageDraw.Draw(img)
    # High-contrast editorial callout plate in upper-left safe zone
    draw.rounded_rectangle([72, 72, 760, 148], radius=10, fill=(14, 18, 28, 220), outline=(255, 255, 255, 180), width=3)
    draw.rectangle([72, 72, 86, 148], fill=accent_hex)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 28)
    except Exception:
        font = ImageFont.load_default()
    draw.text((104, 94), text[:48], fill=(255, 255, 255, 255), font=font)
    img.save(out_png)

def apply_numpy_rgb_glitch(in_mp4, out_mp4, offset_px=8):
    meta = probe_video(in_mp4)
    w, h = 1920, 1080
    frame_bytes = w * h * 3
    dec = subprocess.Popen(
        ["ffmpeg", "-i", in_mp4, "-f", "rawvideo", "-pix_fmt", "rgb24", "-", "-loglevel", "error"],
        stdout=subprocess.PIPE
    )
    enc = subprocess.Popen(
        [
            "ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
            "-s", f"{w}x{h}", "-r", "30", "-i", "-", "-i", in_mp4,
            "-map", "0:v:0", "-map", "1:a:0",
            "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
            "-pix_fmt", "yuv420p", "-c:a", "copy", out_mp4, "-loglevel", "error"
        ],
        stdin=subprocess.PIPE
    )
    idx = 0
    while True:
        buf = dec.stdout.read(frame_bytes)
        if len(buf) < frame_bytes:
            break
        arr = np.frombuffer(buf, dtype=np.uint8).reshape((h, w, 3)).copy()
        if idx < 10:  # 0.33s opening glitch burst
            arr[:, offset_px:, 0] = arr[:, :-offset_px, 0]
            arr[:, :-offset_px, 2] = arr[:, offset_px:, 2]
        enc.stdin.write(arr.tobytes())
        idx += 1
    enc.stdin.close()
    dec.wait()
    enc.wait()

vfx_outputs = []
for cue in EDL_CUES:
    cid = cue["cue_id"]
    src = os.path.join(CLIPS_DIR, f"{cid}.mp4")
    dst = os.path.join(VFX_CLIPS_DIR, f"{cid}_vfx.mp4")
    info = probe_video(src)
    dur = max(0.5, info["duration"])
    eff = cue["vfx_effect"]

    # Determine smooth scale+crop zoom expression (NO zoompan!)
    if eff in ("studio_reframe_punch_in", "exp_punch_in_zoom", "snap_punch_zoom"):
        z_end = float(cue["vfx_params"].get("scale_end", 1.14))
        ramp = min(0.35, dur)
        z_expr = f"1+({z_end-1:.4f})*min(1,t/{ramp:.3f})"
    elif eff in ("slow_dolly_push", "monochrome_halftone_aroll_grade", "full_bleed_climax_push_in", "amber_duotone_hook_wash"):
        z_end = float(cue["vfx_params"].get("scale_end", 1.07))
        z_expr = f"1+({z_end-1:.4f})*(t/{dur:.3f})"
    else:
        z_expr = "1.0"

    base_vf = f"scale=w='trunc(1920*({z_expr})/2)*2':h='trunc(1080*({z_expr})/2)*2':eval=frame,crop=1920:1080:(iw-1920)/2:(ih-1080)/2"

    if eff == "amber_duotone_hook_wash":
        base_vf += ",colorchannelmixer=.39:.77:.19:0:.30:.59:.11:0:.15:.30:.07:0,eq=contrast=1.18:brightness=0.02,vignette=PI/4"
    elif eff == "monochrome_halftone_aroll_grade":
        base_vf += ",hue=s=0,eq=contrast=1.24,vignette=PI/5"
    elif eff == "full_bleed_climax_push_in":
        base_vf += ",eq=contrast=1.12:saturation=1.08,drawbox=x=0:y=0:w=iw:h=84:color=black:t=fill,drawbox=x=0:y=ih-84:w=iw:h=84:color=black:t=fill"
    elif eff == "cold_open_riser_vignette":
        base_vf += ",eq=brightness=-0.06:contrast=1.14,vignette=PI/3.5"
    else:
        base_vf += ",eq=contrast=1.10:saturation=1.06,vignette=0.42"

    badge_png = os.path.join(ASSETS_DIR, f"{cid}_badge.png")
    render_callout_png(cue.get("callout_text", ""), badge_png)

    # Static PNG overlay rule: -framerate 30 -loop 1 + :shortest=1
    if eff == "split_screen_duotone_halftone_plate":
        fc = (
            f"[0:v]{base_vf}[main];"
            f"[1:v]format=rgba[ht];"
            f"[2:v]format=rgba[badge];"
            f"[main][ht]overlay=0:0:shortest=1[v1];"
            f"[v1][badge]overlay=0:0:shortest=1,setsar=1,format=yuv420p,fps=30,setpts=PTS-STARTPTS[vout]"
        )
        cmd = [
            "ffmpeg", "-y", "-i", src,
            "-framerate", "30", "-loop", "1", "-i", halftone_path,
            "-framerate", "30", "-loop", "1", "-i", badge_png,
            "-filter_complex", fc, "-map", "[vout]", "-map", "0:a:0",
            "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
            "-c:a", "aac", "-ar", "48000", "-ac", "2", dst, "-loglevel", "error"
        ]
        subprocess.run(cmd, check=True)
    elif eff == "bass_drop_aberration":
        tmp_dst = os.path.join(VFX_CLIPS_DIR, f"{cid}_preglitch.mp4")
        subprocess.run([
            "ffmpeg", "-y", "-i", src, "-vf", f"{base_vf},setsar=1,format=yuv420p,fps=30,setpts=PTS-STARTPTS",
            "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18", "-c:a", "copy", tmp_dst, "-loglevel", "error"
        ], check=True)
        apply_numpy_rgb_glitch(tmp_dst, dst, offset_px=8)
    else:
        fc = (
            f"[0:v]{base_vf}[main];"
            f"[1:v]format=rgba[badge];"
            f"[main][badge]overlay=0:0:shortest=1,setsar=1,format=yuv420p,fps=30,setpts=PTS-STARTPTS[vout]"
        )
        cmd = [
            "ffmpeg", "-y", "-i", src,
            "-framerate", "30", "-loop", "1", "-i", badge_png,
            "-filter_complex", fc, "-map", "[vout]", "-map", "0:a:0",
            "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
            "-c:a", "aac", "-ar", "48000", "-ac", "2", dst, "-loglevel", "error"
        ]
        subprocess.run(cmd, check=True)

    vfx_outputs.append(dst)

# Merge VFX clips into 02_vfx_applied.mp4 (and keep per-clip list for Cell C xfade)
vfx_txt = os.path.join(WORK_DIR, "vfx_concat.txt")
with open(vfx_txt, "w", encoding="utf-8") as f:
    for p in vfx_outputs:
        f.write(f"file '{p}'\\n")

VFX_RENDER = os.path.join(RENDERS_DIR, "02_vfx_applied.mp4")
subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", vfx_txt, "-c", "copy", VFX_RENDER], check=True)
print(f"[OK] Rendered {len(vfx_outputs)} AE-style VFX clips -> {VFX_RENDER}")
`;

  const cellC = `# ==============================================================================
# CELL C — TRANSITIONS, TWO-PASS LOUDNORM (-14 LUFS) & FINAL MASTER EXPORT
# Applies xfade/acrossfade in safe batches, runs two-pass loudnorm (I=-14:TP=-1.0),
# and exports final_master.mp4 to Drive with -preset fast -crf 18 +faststart.
# ==============================================================================
import os, json, re, subprocess

FINAL_PRE_NORM = os.path.join(RENDERS_DIR, "03_transitions_merged.mp4")
FINAL_MASTER_LOCAL = os.path.join(RENDERS_DIR, "final_master.mp4")
FINAL_MASTER_DRIVE = os.path.join(DRIVE_ROOT, "output", f"${slug}_final_master.mp4")

def xfade_batch(clips_in, transitions, out_mp4):
    if len(clips_in) == 1:
        subprocess.run(["cp", clips_in[0], out_mp4], check=True)
        return
    durs = [probe_video(p)["duration"] for p in clips_in]
    inputs = []
    for p in clips_in:
        inputs.extend(["-i", p])

    v_chains, a_chains = [], []
    cur_v, cur_a = "[0:v]", "[0:a]"
    offset = durs[0]
    for i in range(1, len(clips_in)):
        tr_name = transitions[i] if i < len(transitions) else "fade"
        td = 0.28 if "black" in tr_name or "chapter" in tr_name else (0.18 if "flash" in tr_name else 0.12)
        td = min(td, max(0.05, min(offset, durs[i]) * 0.25))
        xf_type = "fadeblack" if "black" in tr_name or "chapter" in tr_name else ("fadewhite" if "flash" in tr_name else "fade")
        xf_off = max(0.0, offset - td)
        nxt_v = f"[v{i}]"
        nxt_a = f"[a{i}]"
        v_chains.append(f"{cur_v}[{i}:v]xfade=transition={xf_type}:duration={td:.3f}:offset={xf_off:.3f}{nxt_v}")
        a_chains.append(f"{cur_a}[{i}:a]acrossfade=d={td:.3f}:c1=tri:c2=tri{nxt_a}")
        cur_v, cur_a = nxt_v, nxt_a
        offset = xf_off + durs[i]

    fc = ";".join(v_chains + a_chains)
    subprocess.run([
        "ffmpeg", "-y", *inputs, "-filter_complex", fc,
        "-map", cur_v, "-map", cur_a,
        "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18",
        "-pix_fmt", "yuv420p", "-c:a", "aac", "-ar", "48000", "-ac", "2",
        out_mp4, "-loglevel", "error"
    ], check=True)

# Process in 12-clip batches to keep FFmpeg filtergraph lean, then concat batches
BATCH_SIZE = 12
batch_files = []
transitions_all = [c["transition_in"] for c in EDL_CUES]
for b_idx in range(0, len(vfx_outputs), BATCH_SIZE):
    sub_clips = vfx_outputs[b_idx:b_idx + BATCH_SIZE]
    sub_trs = transitions_all[b_idx:b_idx + BATCH_SIZE]
    b_out = os.path.join(RENDERS_DIR, f"batch_{b_idx // BATCH_SIZE:02d}.mp4")
    xfade_batch(sub_clips, sub_trs, b_out)
    batch_files.append(b_out)

batch_txt = os.path.join(WORK_DIR, "batch_concat.txt")
with open(batch_txt, "w", encoding="utf-8") as f:
    for p in batch_files:
        f.write(f"file '{p}'\\n")
subprocess.run(["ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", batch_txt, "-c", "copy", FINAL_PRE_NORM], check=True)

# Two-pass loudnorm (I=-14 LUFS, TP=-1.0 dBTP)
pass1 = subprocess.run([
    "ffmpeg", "-i", FINAL_PRE_NORM, "-af", "loudnorm=I=-14:TP=-1.0:LRA=11:print_format=json",
    "-f", "null", "-"
], capture_output=True, text=True, check=True)
m = re.search(r"\\{[\\s\\S]*?\"input_i\"[\\s\\S]*?\\}", pass1.stderr)
stats = json.loads(m.group(0)) if m else {}

loudnorm_filter = (
    f"loudnorm=I=-14:TP=-1.0:LRA=11:"
    f"measured_I={stats.get('input_i', -18.0)}:"
    f"measured_LRA={stats.get('input_lra', 7.0)}:"
    f"measured_TP={stats.get('input_tp', -2.0)}:"
    f"measured_thresh={stats.get('input_thresh', -28.0)}:"
    f"offset={stats.get('target_offset', 0.0)}:linear=true"
)

subprocess.run([
    "ffmpeg", "-y", "-i", FINAL_PRE_NORM,
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-af", loudnorm_filter,
    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
    "-movflags", "+faststart",
    FINAL_MASTER_LOCAL
], check=True)

subprocess.run(["cp", FINAL_MASTER_LOCAL, FINAL_MASTER_DRIVE], check=True)
print(f"[DONE] Final mastered video exported to {FINAL_MASTER_DRIVE}")
`;

  const phase2Cell = generatePhase2ClipperCode(clips, rawPayload);

  return [
    {
      id: 'cell_0',
      label: 'Cell 0',
      title: 'Raw Video Analyzer & JSON Saver',
      output_artifact: '/content/work/raw_analysis.json + Drive/analysis/',
      description: 'Probes video streams, detects -40 dBFS silences, snaps Whisper large-v3 word timestamps to pydub waveform boundaries, and caches JSON on Drive.',
      code: cell0,
    },
    {
      id: 'cell_phase2',
      label: 'Phase 2',
      title: 'Zero-Encode Context Clipper (-c copy)',
      output_artifact: `Drive/${slug}/context_clips/*.mp4 + *.srt + General_Data.json`,
      description: 'Cuts all 5 chronological standalone context clips using zero-encode stream copy (-c copy) and writes matching Persian/English .srt subtitle files.',
      code: phase2Cell,
    },
    {
      id: 'cell_a',
      label: 'Cell A',
      title: 'Micro-Clip Trimming & Stream Normalization',
      output_artifact: '/content/work/renders/01_assembled_base.mp4',
      description: 'Extracts every kept EDL phrase boundary and normalizes streams to identical 1920x1080, 30fps, yuv420p, setsar=1, and 48kHz stereo AAC.',
      code: cellA,
    },
    {
      id: 'cell_b',
      label: 'Cell B',
      title: 'Fast AE-Style VFX & Motion Graphics',
      output_artifact: '/content/work/renders/02_vfx_applied.mp4',
      description: 'Applies scale+crop push-ins (no zoompan), NumPy rawvideo RGB glitches, PIL callout badges, and looped halftone overlays (:shortest=1).',
      code: cellB,
    },
    {
      id: 'cell_c',
      label: 'Cell C',
      title: 'Transitions, Two-Pass Loudnorm & Master Export',
      output_artifact: `Drive/output/${slug}_final_master.mp4`,
      description: 'Applies batched xfade/acrossfade transitions, runs two-pass EBU R128 loudnorm (-14 LUFS / -1.0 dBTP), and exports with +faststart.',
      code: cellC,
    },
  ];
}

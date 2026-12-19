export interface SilenceInterval {
  start: number;
  end: number;
  duration: number;
}

export interface SpeechSegment {
  seg_id: string;
  start: number;
  end: number;
  duration: number;
  cut_safe_start: number;
  cut_safe_end: number;
  silence_before: number;
  silence_type: 'silence' | 'pause' | 'gap' | 'none';
  is_speech_start: boolean;
  avg_rms_dbfs: number;
  emphasis_peaks_sec: number[];
  persian_text: string;
  english_summary: string;
  emotional_tone: string;
  topic_label: string;
  hook_strength: number;
  is_retake_or_filler: boolean;
}

export interface RawVideoPayload {
  source: {
    video_slug: string;
    filename: string;
    url: string;
    speaker: string;
    event: string;
    language: string;
  };
  media_telemetry: {
    width: number;
    height: number;
    fps: number;
    total_frames: number;
    duration_sec: number;
    pix_fmt: string;
    sar: string;
    dar: string;
    video_codec: string;
    video_bitrate_kbps: number;
    audio_codec: string;
    audio_sample_rate_hz: number;
    audio_channels: number;
    audio_bitrate_kbps: number;
    file_size_bytes: number;
  };
  silence_telemetry: {
    threshold_dbfs: number;
    min_silence_ms: number;
    total_intervals: number;
    pauses_gt_250ms_count: number;
    silences_gt_600ms_count: number;
    longest_silences: SilenceInterval[];
    pauses_gt_250ms: SilenceInterval[];
  };
  rms_dbfs_per_sec: number[];
  speech_segments: SpeechSegment[];
}

export type ShotType = 'wide' | 'medium' | 'closeup' | 'audience_broll' | 'screen_graphic';

export interface ShotTelemetry {
  shot_id: string;
  start: number;
  end: number;
  shot_type: ShotType;
  camera_label: string;
  lighting_mood: string;
  camera_stability: 'tripod_locked' | 'slow_pan' | 'static_wide';
  subject_center_x: number;
  subject_center_y: number;
  crop_9x16_x: number;
  visual_description: string;
  visual_energy: number;
  is_broll_clean: boolean;
  thumbnail_url?: string;
}

export interface TopicCluster {
  topic_id: string;
  topic_label: string;
  start: number;
  end: number;
  summary: string;
  emotional_tone: string;
  segment_refs: string[];
  hook_strength_1_to_10: number;
  standalone_short_worthy: boolean;
  recommended_style_id: StyleId;
}

export interface ContextClip {
  clip_id: string;
  order_index: number;
  title: string;
  persian_title: string;
  start: number;
  end: number;
  raw_duration_sec: number;
  trimmed_duration_sec: number;
  audience_context: string;
  trimmed_silence_cuts: SilenceInterval[];
  segment_refs: string[];
  recommended_style_id: StyleId;
}

export type StyleId =
  | 'style_1'
  | 'style_2'
  | 'style_3'
  | 'style_4'
  | 'style_5'
  | 'style_6';

export interface StyleBlueprint {
  style_id: StyleId;
  blueprint_name: string;
  display_name: string;
  description: string;
  accent_hex: string;
  pacing_rules: {
    target_avg_cut_interval_sec: number;
    cut_trigger_priority: string[];
    j_cut_lead_sec: number;
    remove_pauses_longer_than_sec: number;
  };
  topic_grouping_rules: {
    merge_related_segments: boolean;
    topic_transition_effect: string;
    topic_transition_duration_sec: number;
  };
  vfx_ids: string[];
  transition_ids: string[];
  raw_json: Record<string, unknown>;
}

export interface EdlCue {
  cue_id: string;
  order: number;
  seg_ref: string;
  topic_id: string;
  style_id: StyleId;
  style_name: string;
  source_start: number;
  source_end: number;
  timeline_start: number;
  timeline_end: number;
  duration: number;
  shot_type: ShotType;
  crop_9x16_x: number;
  vfx_effect: string;
  vfx_params: Record<string, string | number | boolean>;
  transition_in: string;
  transition_duration_sec: number;
  j_cut_lead_sec: number;
  callout_text: string;
  caption_persian: string;
  caption_english: string;
  audio_duck_bgm_db: number;
}

export interface ColabCell {
  id: string;
  label: string;
  title: string;
  output_artifact: string;
  description: string;
  code: string;
}

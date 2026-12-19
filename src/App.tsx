import { useMemo, useState } from 'react';
import rawPayloadJson from './data/rawVideoPayload.json';
import {
  CONTEXT_CLIPS,
  DEFAULT_TOPIC_STYLE_MAP,
  SHOT_TELEMETRY,
  STYLE_BLUEPRINTS,
  TOPIC_CLUSTERS,
} from './data/visualAndBlueprints';
import type { RawVideoPayload, StyleId } from './types/pipeline';
import {
  buildDirectorsEdl,
  buildGeneralDataExport,
  generateColabCells,
} from './engine/edlEngine';
import { TopBar, type StudioTab } from './components/TopBar';
import { RawAnalysisView } from './components/RawAnalysisView';
import { ContextClipsView } from './components/ContextClipsView';
import { DirectorsEdlView } from './components/DirectorsEdlView';
import { ColabEngineView } from './components/ColabEngineView';

const rawPayload = rawPayloadJson as RawVideoPayload;

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('raw');
  const [topicStyleMap, setTopicStyleMap] = useState<Record<string, StyleId>>(
    DEFAULT_TOPIC_STYLE_MAP
  );

  const edlCues = useMemo(
    () =>
      buildDirectorsEdl(
        rawPayload.speech_segments,
        SHOT_TELEMETRY,
        TOPIC_CLUSTERS,
        topicStyleMap,
        STYLE_BLUEPRINTS
      ),
    [topicStyleMap]
  );

  const colabCells = useMemo(
    () => generateColabCells(edlCues, rawPayload, CONTEXT_CLIPS),
    [edlCues]
  );

  const handleDownloadGeneralData = () => {
    const data = buildGeneralDataExport(
      rawPayload,
      SHOT_TELEMETRY,
      TOPIC_CLUSTERS,
      CONTEXT_CLIPS
    );
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `General_Data_${rawPayload.source.video_slug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleChangeTopicStyle = (topicId: string, styleId: StyleId) => {
    setTopicStyleMap((prev) => ({ ...prev, [topicId]: styleId }));
  };

  return (
    <div id="top" className="min-h-screen bg-[#0B0E14] text-slate-100">
      <TopBar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onDownloadGeneralData={handleDownloadGeneralData}
      />

      <main className="mx-auto max-w-[1440px] px-6 py-8">
        {activeTab === 'raw' && (
          <RawAnalysisView
            rawPayload={rawPayload}
            shots={SHOT_TELEMETRY}
            topics={TOPIC_CLUSTERS}
            onSelectTopicForClips={() => setActiveTab('clips')}
          />
        )}

        {activeTab === 'clips' && (
          <ContextClipsView clips={CONTEXT_CLIPS} rawPayload={rawPayload} />
        )}

        {activeTab === 'edl' && (
          <DirectorsEdlView
            topics={TOPIC_CLUSTERS}
            blueprints={STYLE_BLUEPRINTS}
            topicStyleMap={topicStyleMap}
            onChangeTopicStyle={handleChangeTopicStyle}
            onReplaceTopicStyleMap={setTopicStyleMap}
            onResetStyles={() => setTopicStyleMap(DEFAULT_TOPIC_STYLE_MAP)}
            edlCues={edlCues}
            onGoToColab={() => setActiveTab('colab')}
          />
        )}

        {activeTab === 'colab' && <ColabEngineView cells={colabCells} />}
      </main>
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import { Pause, Play, Trash2 } from 'lucide-react';
import { LogicLevel, TimingSample } from '../types/trainer';

interface TimingDiagramProps {
  samples: TimingSample[];
  recording: boolean;
  onToggleRecording: () => void;
  onClearSamples: () => void;
}

const DEFAULT_CHANNELS = [
  'CLK_OUT',
  'PULSE_OUT',
  'SW0',
  'SW1',
  'SW2',
  'SW3',
  'SW4',
  'SW5',
  'SW6',
  'SW7',
  'SW8',
  'SW9',
  'SW10',
  'SW11',
  'LED0',
  'LED1',
  'LED2',
  'LED3',
  'LED4',
  'LED5',
  'LED6',
  'LED7',
  'LED8',
  'LED9',
  'LED10',
  'LED11',
];

function levelToY(lv: LogicLevel | undefined, rowTop: number, rowH: number): number {
  if (lv === '1') return rowTop + 4;
  if (lv === '0') return rowTop + rowH - 4;
  return rowTop + rowH / 2;
}

export const TimingDiagram: React.FC<TimingDiagramProps> = ({
  samples,
  recording,
  onToggleRecording,
  onClearSamples,
}) => {
  const [selectedChannels, setSelectedChannels] = useState<string[]>([
    'CLK_OUT',
    'PULSE_OUT',
    'SW0',
    'SW1',
    'SW2',
    'LED0',
    'LED1',
    'LED2',
    'LED3',
  ]);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const visibleSamples = useMemo(() => samples.slice(-48), [samples]);
  const colW = 18;
  const labelW = 92;
  const rowH = 30;
  const topPad = 24;
  const svgW = Math.max(640, labelW + Math.max(visibleSamples.length, 24) * colW + 20);
  const svgH = topPad + selectedChannels.length * rowH + 10;

  const toggleChannel = (ch: string) => {
    setSelectedChannels((prev) =>
      prev.includes(ch) ? prev.filter((x) => x !== ch) : [...prev, ch]
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-3 py-2 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <h3 className="text-xs font-semibold text-slate-900">
            Live Logic Analyzer & Timing Diagram
          </h3>
          <span className="text-xs font-mono text-slate-500 tabular-nums">
            Samples: {visibleSamples.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleRecording}
            className={`flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition-colors ${
              recording
                ? 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100'
                : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
            }`}
          >
            {recording ? (
              <>
                <Pause className="w-3 h-3" />
                <span>Pause Capture</span>
              </>
            ) : (
              <>
                <Play className="w-3 h-3" />
                <span>Resume Capture</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClearSamples}
            className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-600 bg-white border border-slate-300 rounded hover:bg-slate-50"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Channel selector */}
      <div className="px-3 py-1.5 border-b border-slate-200 bg-slate-50/50 flex flex-wrap items-center gap-1">
        <span className="text-[11px] text-slate-500 mr-1">Channels:</span>
        {DEFAULT_CHANNELS.map((ch) => {
          const active = selectedChannels.includes(ch);
          return (
            <button
              key={ch}
              type="button"
              onClick={() => toggleChannel(ch)}
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded border transition-colors ${
                active
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              {ch}
            </button>
          );
        })}
      </div>

      <div className="overflow-x-auto bg-slate-950 p-2">
        {visibleSamples.length === 0 ? (
          <div className="py-10 text-center text-xs font-mono text-slate-400">
            Waiting for signal transitions — toggle switches, press Single Pulse, or start Clock.
          </div>
        ) : (
          <svg width={svgW} height={svgH} className="block">
            {/* Vertical sample grid */}
            {visibleSamples.map((s, idx) => {
              const x = labelW + idx * colW;
              return (
                <g
                  key={s.tick}
                  onMouseEnter={() => setHoverIdx(idx)}
                  onMouseLeave={() => setHoverIdx(null)}
                >
                  <line
                    x1={x}
                    y1={topPad}
                    x2={x}
                    y2={svgH - 6}
                    stroke={hoverIdx === idx ? '#38bdf8' : '#1e293b'}
                    strokeWidth={hoverIdx === idx ? 1.5 : 1}
                    strokeDasharray={hoverIdx === idx ? undefined : '2 3'}
                  />
                  {idx % 4 === 0 && (
                    <text
                      x={x + 2}
                      y={14}
                      fill="#94a3b8"
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      T{s.tick}
                    </text>
                  )}
                  <rect
                    x={x}
                    y={topPad}
                    width={colW}
                    height={svgH - topPad}
                    fill="transparent"
                  />
                </g>
              );
            })}

            {/* Channel rows */}
            {selectedChannels.map((ch, rowIdx) => {
              const rowTop = topPad + rowIdx * rowH;
              const isClk = ch === 'CLK_OUT' || ch === 'PULSE_OUT';
              const isLed = ch.startsWith('LED');
              const strokeColor = isClk
                ? '#38bdf8'
                : isLed
                ? '#f87171'
                : '#34d399';

              // Build orthogonal digital waveform path + edge markers
              let d = '';
              const edgeMarkers: { x: number; dir: 'UP' | 'DOWN' }[] = [];

              visibleSamples.forEach((s, i) => {
                const x = labelW + i * colW;
                const val = s.channels[ch] ?? 'Z';
                const y = levelToY(val, rowTop, rowH);
                if (i === 0) {
                  d += `M ${x} ${y} L ${x + colW} ${y}`;
                } else {
                  const prevVal = visibleSamples[i - 1].channels[ch] ?? 'Z';
                  const prevY = levelToY(prevVal, rowTop, rowH);
                  if (prevVal === '0' && val === '1') {
                    edgeMarkers.push({ x, dir: 'UP' });
                  } else if (prevVal === '1' && val === '0') {
                    edgeMarkers.push({ x, dir: 'DOWN' });
                  }
                  if (prevY !== y) {
                    d += ` L ${x} ${y}`;
                  }
                  d += ` L ${x + colW} ${y}`;
                }
              });

              const curSample =
                hoverIdx !== null
                  ? visibleSamples[hoverIdx]
                  : visibleSamples[visibleSamples.length - 1];
              const curVal = curSample?.channels[ch] ?? 'Z';

              return (
                <g key={ch}>
                  <line
                    x1={0}
                    y1={rowTop + rowH}
                    x2={svgW}
                    y2={rowTop + rowH}
                    stroke="#0f172a"
                    strokeWidth={1}
                  />
                  <text
                    x={8}
                    y={rowTop + rowH / 2 + 3}
                    fill="#e2e8f0"
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={600}
                  >
                    {ch}
                  </text>
                  <text
                    x={labelW - 8}
                    y={rowTop + rowH / 2 + 3}
                    textAnchor="end"
                    fill={
                      curVal === '1'
                        ? '#f87171'
                        : curVal === '0'
                        ? '#94a3b8'
                        : '#fbbf24'
                    }
                    fontSize={10}
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight={700}
                  >
                    {curVal}
                  </text>

                  <path
                    d={d}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={1.75}
                  />

                  {edgeMarkers.map((em, eIdx) => (
                    <text
                      key={eIdx}
                      x={em.x + 2}
                      y={rowTop + 11}
                      fill="#fbbf24"
                      fontSize={9}
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {em.dir === 'UP' ? '↑' : '↓'}
                    </text>
                  ))}
                </g>
              );
            })}
          </svg>
        )}
      </div>
    </div>
  );
};

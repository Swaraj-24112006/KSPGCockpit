import { BarChart3, RefreshCw } from 'lucide-react';
import { ExecutiveYoYPoint } from '../types';
import { formatIndianRupees } from '../utils';
import { buildLinePath, Point2D } from '../components/charts/chartPrimitives';
import { AnalyticsSkeleton, AnalyticsError, AnalyticsEmpty, LastUpdatedBadge } from '../components/charts/AnalyticsStates';

interface ExecutiveYoYSectionsProps {
  isLoading: boolean;
  hasData: boolean;
  error: any;
  isFetching: boolean;
  generatedAt?: string;
  onRefetch: () => void;
  yoy: ExecutiveYoYPoint[];
  yoyCountMax: number;
  yoyBarTopPoints: Point2D[];
  yoyPerEmpPoints: Point2D[];
  yoyPerEmpMax: number;
  maxSavingsVal: number;
  savingsAxisTicks: number[];
  savingsTopPoints: Point2D[];
}

export function ExecutiveYoYSections({
  isLoading,
  hasData,
  error,
  isFetching,
  generatedAt,
  onRefetch,
  yoy,
  yoyCountMax,
  yoyBarTopPoints,
  yoyPerEmpPoints,
  yoyPerEmpMax,
  maxSavingsVal,
  savingsAxisTicks,
  savingsTopPoints,
}: ExecutiveYoYSectionsProps) {
  const data = hasData ? { generatedAt } : undefined;
  const refetch = onRefetch;
  return (
    <>
      {/* SECTION 1: YoY IMPLEMENTED KAIZENS & PER EMPLOYEE */}
      <div className="bg-gradient-to-b from-[#031d38] via-[#08284d] to-[#04162a] border border-sky-900/60 rounded-3xl p-6 md:p-8 shadow-2xl text-white space-y-6">

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-sky-800/50 pb-4">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-sky-500/20 rounded-2xl border border-sky-400/30 text-sky-400">
              <BarChart3 className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-mono font-black uppercase text-sky-400 tracking-wider block">
                EXECUTIVE YoY GROWTH
              </span>
              <h2 className="text-xl font-black font-display text-white">
                Year-over-Year Kaizen Implementation & Participation
              </h2>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <LastUpdatedBadge generatedAt={data?.generatedAt} isFetching={isFetching} darkMode={true} />
            <span className="text-xs font-mono font-bold bg-sky-950 text-sky-300 px-3 py-1 rounded-xl border border-sky-700/60">
              {yoy.length > 0 ? `${yoy[0].year} – ${yoy[yoy.length - 1].year} Verified Data` : 'Live Stream'}
            </span>
          </div>
        </div>

        {error && !data && (
          <AnalyticsError message={error.message} onRetry={() => refetch()} darkMode={true} />
        )}

        {isLoading && !data ? (
          <AnalyticsSkeleton height="h-64" darkMode={true} />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-2">

            {/* Left Chart: No. of Kaizens - Implemented YoY */}
            <div className="bg-[#052345]/80 p-5 rounded-2xl border border-sky-800/40 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-center font-bold text-sm tracking-wide text-white uppercase font-sans">
                  No. of Kaizens - Implemented YoY
                </h3>
                <span className="text-xs font-mono text-sky-400">Scale: 0–{yoyCountMax}</span>
              </div>

              {/* Dynamic SVG Bar + Trend Line */}
              <div className="relative w-full h-64">
                <svg viewBox="0 0 500 240" className="w-full h-full">
                  {/* Grid base line */}
                  <line x1="20" y1="200" x2="480" y2="200" stroke="#0e3d6f" strokeWidth="1.5" />

                  {/* Dynamic Bars */}
                  {yoy.map((d, i) => {
                    const len = yoy.length;
                    const chartW = 440;
                    const barW = Math.min(54, Math.floor(chartW / len) - 16);
                    const pt = yoyBarTopPoints[i];
                    if (!pt) return null;
                    const x = pt.x - barW / 2;
                    const barH = 200 - pt.y;

                    return (
                      <g key={d.year}>
                        {/* Bar */}
                        <rect
                          x={x}
                          y={pt.y}
                          width={barW}
                          height={Math.max(barH, 3)}
                          fill={d.isYtd ? '#38bdf8' : '#0284c7'}
                          rx="3"
                          className="transition-all hover:brightness-125"
                        />
                        {/* Count label */}
                        <text
                          x={pt.x}
                          y={Math.max(pt.y - 6, 20)}
                          fill="#ffffff"
                          fontSize="11"
                          fontWeight="900"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {d.kaizens}
                        </text>
                        {/* Year Label */}
                        <text
                          x={pt.x}
                          y="222"
                          fill="#cbd5e1"
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                          textAnchor="middle"
                        >
                          {d.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Dynamic Yellow Trend Line connecting bar tops */}
                  {yoyBarTopPoints.length > 1 && (
                    <path
                      d={buildLinePath(yoyBarTopPoints)}
                      fill="none"
                      stroke="#eab308"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                  )}
                </svg>
              </div>
            </div>

            {/* Right Chart: NO. OF KAIZENS PER EMPLOYEE */}
            <div className="bg-[#052345]/80 p-5 rounded-2xl border border-sky-800/40 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-center font-bold text-sm tracking-wide text-white uppercase font-sans">
                  NO. OF KAIZENS PER EMPLOYEE
                </h3>
                <span className="text-xs font-mono text-emerald-400">Ratio (Max {yoyPerEmpMax})</span>
              </div>

              {/* Dynamic SVG Line Chart */}
              <div className="relative w-full h-64">
                <svg viewBox="0 0 500 240" className="w-full h-full">
                  {/* Grid base line */}
                  <line x1="20" y1="200" x2="480" y2="200" stroke="#0e3d6f" strokeWidth="1.5" />

                  {/* Dynamic Green Line */}
                  {yoyPerEmpPoints.length > 1 && (
                    <path
                      d={buildLinePath(yoyPerEmpPoints)}
                      fill="none"
                      stroke="#22c55e"
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Data point boxes */}
                  {yoy.map((d, i) => {
                    const pt = yoyPerEmpPoints[i];
                    if (!pt) return null;

                    return (
                      <g key={d.year}>
                        {/* Box Background */}
                        <rect
                          x={pt.x - 24}
                          y={pt.y - 14}
                          width="48"
                          height="24"
                          fill="#031a33"
                          stroke="#0369a1"
                          strokeWidth="1.5"
                          rx="4"
                        />
                        {/* Text value */}
                        <text
                          x={pt.x}
                          y={pt.y + 2}
                          fill="#ffffff"
                          fontSize="11"
                          fontWeight="900"
                          fontFamily="monospace"
                          textAnchor="middle"
                        >
                          {d.perEmployee !== null ? d.perEmployee : '—'}
                        </text>
                        {/* Year label */}
                        <text
                          x={pt.x}
                          y="222"
                          fill="#cbd5e1"
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="sans-serif"
                          textAnchor="middle"
                        >
                          {d.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

          </div>
        )}

      </div>

      {/* SECTION 2: FINANCIAL & CULTURAL IMPACT - COST SAVED YoY */}
      <div className="bg-[#03182e] border border-lime-900/60 rounded-3xl p-6 md:p-8 shadow-2xl text-white space-y-6">
        <div className="border-b border-lime-800/40 pb-3 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black font-display text-white">Financial & Cultural Impact</h2>
          </div>
          <span className="px-3 py-1 bg-lime-950 text-lime-300 font-mono font-bold text-xs rounded-xl border border-lime-700">
            INR (₹) Total Savings (Closed Only)
          </span>
        </div>

        <div className="border border-lime-800/50 rounded-2xl p-6 bg-[#04203e]/90 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-center font-extrabold text-base tracking-wider text-white font-sans uppercase">
              YoY: Cost Saved/Avoided (INR)
            </h3>
            <span className="text-xs font-mono text-lime-300">Scale: 0–{formatIndianRupees(maxSavingsVal)}</span>
          </div>

          <div className="relative w-full h-72">
            <svg viewBox="0 0 600 280" className="w-full h-full">
              {/* Dynamic Y Axis Grid Lines */}
              {savingsAxisTicks.map((val) => {
                const yPos = 240 - (val / maxSavingsVal) * 200;
                return (
                  <g key={val}>
                    <line x1="80" y1={yPos} x2="560" y2={yPos} stroke="#0f3763" strokeDasharray="3 3" />
                    <text x="70" y={yPos + 4} fill="#94a3b8" fontSize="10" fontFamily="monospace" textAnchor="end">
                      {val}
                    </text>
                  </g>
                );
              })}

              <line x1="80" y1="240" x2="560" y2="240" stroke="#475569" strokeWidth="1.5" />

              {/* Dynamic Glowing Lime Bars */}
              {yoy.map((d, i) => {
                const pt = savingsTopPoints[i];
                if (!pt) return null;
                const barW = Math.min(58, Math.floor(440 / yoy.length) - 16);
                const x = pt.x - barW / 2;
                const barH = 240 - pt.y;

                return (
                  <g key={d.year}>
                    <rect
                      x={x}
                      y={pt.y}
                      width={barW}
                      height={Math.max(barH, 3)}
                      fill="#a3e635"
                      rx="3"
                      className="transition-all hover:brightness-125"
                    />
                    {d.savings > 0 && (
                      <text
                        x={pt.x}
                        y={Math.max(pt.y - 8, 20)}
                        fill="#fef08a"
                        fontSize="10"
                        fontWeight="900"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        ₹{Math.round(d.savings).toLocaleString('en-IN')}
                      </text>
                    )}
                    <text
                      x={pt.x}
                      y="262"
                      fill="#ffffff"
                      fontSize="11"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                      textAnchor="middle"
                    >
                      {d.label}
                    </text>
                  </g>
                );
              })}

              {/* Dynamic Yellow Dashed Trend Line */}
              {savingsTopPoints.length > 1 && (
                <path
                  d={buildLinePath(savingsTopPoints)}
                  fill="none"
                  stroke="#facc15"
                  strokeWidth="2.5"
                  strokeDasharray="5 4"
                />
              )}
            </svg>
          </div>
        </div>

      </div>
    </>
  );
}

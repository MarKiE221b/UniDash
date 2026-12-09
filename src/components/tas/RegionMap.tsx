'use client';

import React from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import type { Feature, MultiPolygon } from 'geojson';
import { Landmark } from 'lucide-react';
import phOutline from '../../data/philippines-50m.json';
import { TasNameCount } from '../../types';
import { regionGeo } from '../../lib/tasGeo';

const PH = phOutline as unknown as Feature<MultiPolygon>;
const W = 300;
const H = 460;
const MAX_R = 22;
const BLUE = '#257de0';

// "Region III (Central Luzon)" -> "Central Luzon"; "Cordillera Administrative Region (CAR)" -> "Cordillera Administrative Region"
const regionLabel = (n: string) => {
  const m = n.match(/^Region\s+[IVX]+(?:-[AB])?\s*\((.+)\)$/);
  return m ? m[1] : n.replace(/\s*\([A-Z-]+\)$/, '');
};

export default function RegionMap({ regions }: { regions: TasNameCount[] }) {
  const [active, setActive] = React.useState<string | null>(null);

  const { outline, points, unmapped, total } = React.useMemo(() => {
    const projection = geoMercator().fitExtent([[12, 12], [W - 12, H - 12]], PH);
    const path = geoPath(projection);
    const max = Math.max(1, ...regions.map(r => r.count));
    const pts = regions
      .map(r => {
        const g = regionGeo(r.name);
        if (!g) return null;
        const [x, y] = projection(g.at) ?? [0, 0];
        return { ...r, key: g.key, short: g.short, x, y, r: Math.max(4, Math.sqrt(r.count / max) * MAX_R) };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null)
      // draw big bubbles first so small ones stay on top and hoverable
      .sort((a, b) => b.r - a.r);
    return {
      outline: path(PH) ?? '',
      points: pts,
      unmapped: regions.filter(r => !regionGeo(r.name)),
      total: regions.reduce((s, r) => s + r.count, 0),
    };
  }, [regions]);

  const ranked = [...regions].sort((a, b) => b.count - a.count);
  const max = Math.max(1, ...regions.map(r => r.count));
  const activePoint = points.find(p => p.name === active);

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5 flex flex-col h-full">
      <header className="mb-3">
        <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
          <Landmark className="h-4 w-4 text-zinc-500" />
          Where requests come from
        </h3>
        <p className="text-xs text-zinc-500 mt-1">
          {regions.length} regions · {total.toLocaleString()} requests · bubble area = number of requests
        </p>
      </header>

      {regions.length === 0 ? (
        <p className="text-xs text-zinc-400 italic py-10 text-center">No regional data reported.</p>
      ) : (
        <div className="flex flex-col sm:flex-row gap-4 flex-1 min-h-0">
          {/* Map */}
          <div className="relative sm:w-[52%] shrink-0">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Map of requests by Philippine region">
              <path d={outline} fill="#eef1f5" stroke="#d4d8de" strokeWidth={0.6} />
              {points.map(p => {
                const isActive = active === p.name;
                const faded = active !== null && !isActive;
                return (
                  <g
                    key={p.name}
                    onMouseEnter={() => setActive(p.name)}
                    onMouseLeave={() => setActive(null)}
                    onClick={() => setActive(a => (a === p.name ? null : p.name))}
                    className="cursor-pointer"
                  >
                    <circle cx={p.x} cy={p.y} r={Math.max(p.r, 10)} fill="transparent" />
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={p.r}
                      fill={BLUE}
                      fillOpacity={faded ? 0.18 : isActive ? 0.95 : 0.6}
                      stroke="#fff"
                      strokeWidth={isActive ? 2.5 : 1.5}
                      style={{ transition: 'fill-opacity 150ms' }}
                    />
                    {isActive && (
                      <text
                        x={p.x}
                        y={p.y - p.r - 4}
                        textAnchor="middle"
                        fontSize={10}
                        fontWeight={600}
                        fill="#3f3f46"
                        style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3 }}
                      >
                        {p.short}
                      </text>
                    )}
                    {p.r >= 11 && (
                      <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={700} fill="#fff" pointerEvents="none">
                        {p.count}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
            {activePoint && (
              <div className="absolute left-2 bottom-2 bg-white/95 border border-zinc-200 shadow-md rounded-lg px-3 py-2 text-xs pointer-events-none max-w-[90%]">
                <p className="font-semibold text-zinc-900">{activePoint.name}</p>
                <p className="text-zinc-600">
                  <span className="font-semibold text-zinc-900">{activePoint.count}</span> requests ·{' '}
                  {total ? Math.round((activePoint.count / total) * 100) : 0}%
                </p>
              </div>
            )}
          </div>

          {/* Linked ranked list */}
          <ol className="flex-1 min-w-0 space-y-1 overflow-y-auto max-h-[560px] pr-1">
            {ranked.map((r, i) => {
              const g = regionGeo(r.name);
              const isActive = active === r.name;
              return (
                <li
                  key={r.name}
                  onMouseEnter={() => setActive(r.name)}
                  onMouseLeave={() => setActive(null)}
                  className={`rounded-md px-2 py-1.5 transition-colors cursor-default ${isActive ? 'bg-blue-50' : 'hover:bg-zinc-50'}`}
                  title={r.name}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="text-zinc-400 tabular-nums w-4 text-right shrink-0">{i + 1}</span>
                      <span className="text-[10px] font-bold text-zinc-500 bg-zinc-100 rounded px-1 py-px shrink-0 w-11 text-center">
                        {g?.short ?? '—'}
                      </span>
                      <span className="truncate text-zinc-700">{regionLabel(r.name)}</span>
                    </span>
                    <span className="font-semibold text-zinc-900 tabular-nums shrink-0">{r.count}</span>
                  </div>
                  <div className="ml-[4.25rem] mt-1 h-1 rounded-full bg-zinc-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(r.count / max) * 100}%`, backgroundColor: BLUE, opacity: isActive ? 1 : 0.6 }} />
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {unmapped.length > 0 && (
        <p className="text-[11px] text-zinc-400 mt-3">Not placed on map: {unmapped.map(u => u.name).join(', ')}</p>
      )}
    </section>
  );
}

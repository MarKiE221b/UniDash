'use client';

import React from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import type { Feature, MultiPolygon } from 'geojson';
import { Landmark } from 'lucide-react';
import phOutline from '../../data/philippines-50m.json';
import { TasNameCount } from '../../types';
import { regionGeo, ISLAND_GROUPS, IslandGroup } from '../../lib/tasGeo';

const PH = phOutline as unknown as Feature<MultiPolygon>;
const W = 300;
const H = 460;
const MAX_R = 22;
/** Categorical slots 1–3: validated all-pairs, so they hold up as overlapping map marks. */
const GROUP_COLOR: Record<IslandGroup, string> = { Luzon: '#257de0', Visayas: '#f47230', Mindanao: '#00b894' };
const UNPLACED = '#a1a1aa';

// "Region III (Central Luzon)" -> "Central Luzon"; "Cordillera Administrative Region (CAR)" -> "Cordillera Administrative Region"
const regionLabel = (n: string) => {
  const m = n.match(/^Region\s+[IVX]+(?:-[AB])?\s*\((.+)\)$/);
  return m ? m[1] : n.replace(/\s*\([A-Z-]+\)$/, '');
};
const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);

export default function RegionMap({ regions }: { regions: TasNameCount[] }) {
  // Hover previews; a click pins. A region or a whole island group can be active.
  const [hover, setHover] = React.useState<string | null>(null);
  const [pinned, setPinned] = React.useState<string | null>(null);
  const active = hover ?? pinned;

  const model = React.useMemo(() => {
    const projection = geoMercator().fitExtent([[12, 12], [W - 12, H - 12]], PH);
    const path = geoPath(projection);
    const max = Math.max(1, ...regions.map(r => r.count));
    const rows = [...regions]
      .sort((a, b) => b.count - a.count)
      .map(r => {
        const g = regionGeo(r.name);
        const [x, y] = g ? projection(g.at) ?? [0, 0] : [0, 0];
        return {
          ...r,
          geo: g,
          island: g?.island ?? null,
          x,
          y,
          r: Math.max(4, Math.sqrt(r.count / max) * MAX_R),
        };
      });
    const total = regions.reduce((s, r) => s + r.count, 0);
    const groups = ISLAND_GROUPS.map(name => {
      const members = rows.filter(r => r.island === name);
      return { name, count: members.reduce((s, r) => s + r.count, 0), regions: members.length };
    });
    return { outline: path(PH) ?? '', rows, total, max, groups };
  }, [regions]);

  const { rows, total, max, groups } = model;
  // Big bubbles first so small ones stay on top and hoverable.
  const points = rows.filter(r => r.geo).sort((a, b) => b.r - a.r);
  const unmapped = rows.filter(r => !r.geo);
  const isGroup = (k: string | null) => !!k && (ISLAND_GROUPS as string[]).includes(k);
  const matches = (r: (typeof rows)[number]) => !active || (isGroup(active) ? r.island === active : r.name === active);
  const activeRow = active && !isGroup(active) ? rows.find(r => r.name === active) : null;
  const activeGroup = isGroup(active) ? groups.find(g => g.name === active) : null;
  const rankOf = (name: string) => rows.findIndex(r => r.name === name) + 1;
  const toggle = (k: string) => setPinned(p => (p === k ? null : k));

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5 flex flex-col h-full">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <Landmark className="h-4 w-4 text-zinc-500" />
            Where requests come from
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            {regions.length} regions · {total.toLocaleString()} requests · bubble area = requests
          </p>
        </div>
        {pinned && (
          <button type="button" onClick={() => setPinned(null)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer shrink-0">
            Clear selection
          </button>
        )}
      </header>

      {regions.length === 0 ? (
        <p className="text-xs text-zinc-400 italic py-10 text-center">No regional data reported.</p>
      ) : (
        <>
          {/* Island-group split: a whole in three parts, each block selectable */}
          <div className="mb-4">
            <div className="flex h-7 w-full gap-[2px]" role="group" aria-label="Requests by island group">
              {groups.filter(g => g.count > 0).map(g => {
                const share = pct(g.count, total);
                const dim = active && !(active === g.name || activeRow?.island === g.name);
                return (
                  <button
                    key={g.name}
                    type="button"
                    onMouseEnter={() => setHover(g.name)}
                    onMouseLeave={() => setHover(null)}
                    onFocus={() => setHover(g.name)}
                    onBlur={() => setHover(null)}
                    onClick={() => toggle(g.name)}
                    aria-pressed={pinned === g.name}
                    aria-label={`${g.name}: ${g.count} requests (${share}%) from ${g.regions} regions`}
                    title={`${g.name}: ${g.count} requests (${share}%) from ${g.regions} regions`}
                    className="h-full rounded flex items-center px-2 text-[11px] font-semibold text-white cursor-pointer transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                    style={{ flex: g.count, minWidth: 4, backgroundColor: GROUP_COLOR[g.name], opacity: dim ? 0.35 : 1 }}
                  >
                    {share >= 10 ? `${share}%` : null}
                  </button>
                );
              })}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 mt-2">
              {groups.map(g => (
                <li key={g.name} className="flex items-center gap-1.5 text-xs text-zinc-700">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: GROUP_COLOR[g.name] }} />
                  {g.name}
                  <span className="font-semibold text-zinc-900 tabular-nums">{g.count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 flex-1 min-h-0">
            {/* Map */}
            <div className="relative sm:w-[48%] shrink-0">
              <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Map of requests by Philippine region">
                <path d={model.outline} fill="#eef1f5" stroke="#d4d8de" strokeWidth={0.6} />
                {points.map(p => {
                  const on = matches(p);
                  const focused = !!active && on;
                  const color = p.island ? GROUP_COLOR[p.island] : UNPLACED;
                  return (
                    <g
                      key={p.name}
                      onMouseEnter={() => setHover(p.name)}
                      onMouseLeave={() => setHover(null)}
                      onClick={() => toggle(p.name)}
                      className="cursor-pointer"
                    >
                      <circle cx={p.x} cy={p.y} r={Math.max(p.r, 12)} fill="transparent" />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={p.r}
                        fill={color}
                        fillOpacity={!on ? 0.15 : focused ? 0.95 : 0.75}
                        stroke="#fff"
                        strokeWidth={2}
                        style={{ transition: 'fill-opacity 150ms' }}
                      />
                      {p.r >= 11 && on && (
                        <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight={700} fill="#fff" pointerEvents="none">
                          {p.count}
                        </text>
                      )}
                    </g>
                  );
                })}
                {/* Name the active region on the map */}
                {activeRow?.geo && (
                  <text
                    x={activeRow.x}
                    y={activeRow.y - activeRow.r - 5}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={700}
                    fill="#27272a"
                    pointerEvents="none"
                    style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3 }}
                  >
                    {activeRow.geo.short}
                  </text>
                )}
              </svg>

              {(activeRow || activeGroup) && (
                <div className="absolute left-1 bottom-1 bg-white/95 border border-zinc-200 shadow-md rounded-lg px-3 py-2 text-xs pointer-events-none max-w-[95%]">
                  {activeRow ? (
                    <>
                      <p className="font-semibold text-zinc-900">{regionLabel(activeRow.name)}</p>
                      <p className="text-zinc-600 tabular-nums">
                        <span className="font-semibold text-zinc-900">{activeRow.count}</span> requests · {pct(activeRow.count, total)}% · rank{' '}
                        {rankOf(activeRow.name)} of {rows.length}
                      </p>
                      {activeRow.island && (
                        <p className="text-zinc-500">
                          {pct(activeRow.count, groups.find(g => g.name === activeRow.island)!.count)}% of {activeRow.island}
                        </p>
                      )}
                    </>
                  ) : (
                    activeGroup && (
                      <>
                        <p className="font-semibold text-zinc-900">{activeGroup.name}</p>
                        <p className="text-zinc-600 tabular-nums">
                          <span className="font-semibold text-zinc-900">{activeGroup.count}</span> requests · {pct(activeGroup.count, total)}% ·{' '}
                          {activeGroup.regions} regions
                        </p>
                      </>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Linked ranked list — all regions, no inner scroll */}
            <ol className="flex-1 min-w-0 space-y-0.5">
              {rows.map((r, i) => {
                const on = matches(r);
                const isActive = active === r.name;
                const color = r.island ? GROUP_COLOR[r.island] : UNPLACED;
                return (
                  <li key={r.name}>
                    <button
                      type="button"
                      onMouseEnter={() => setHover(r.name)}
                      onMouseLeave={() => setHover(null)}
                      onClick={() => toggle(r.name)}
                      aria-pressed={pinned === r.name}
                      title={`${r.name}: ${r.count} requests (${pct(r.count, total)}%)`}
                      className={`w-full text-left rounded-md px-2 py-1 transition-colors cursor-pointer ${isActive ? 'bg-zinc-100' : 'hover:bg-zinc-50'} ${on ? '' : 'opacity-40'}`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="text-zinc-400 tabular-nums w-4 text-right shrink-0">{i + 1}</span>
                          <span className="text-[10px] font-bold text-zinc-600 bg-zinc-100 rounded px-1 py-px shrink-0 w-12 text-center flex items-center justify-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full shrink-0" style={{ backgroundColor: color }} />
                            {r.geo?.short ?? '—'}
                          </span>
                          <span className="truncate text-zinc-700">{regionLabel(r.name)}</span>
                        </span>
                        <span className="font-semibold text-zinc-900 tabular-nums shrink-0">{r.count}</span>
                      </div>
                      <div className="ml-[4.5rem] mt-1 h-1 rounded-r bg-zinc-100 overflow-hidden">
                        <div className="h-full rounded-r" style={{ width: `${(r.count / max) * 100}%`, minWidth: 3, backgroundColor: color }} />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {unmapped.length > 0 && (
            <p className="text-[11px] text-zinc-400 mt-3">Not placed on map: {unmapped.map(u => u.name).join(', ')}</p>
          )}
        </>
      )}
    </section>
  );
}

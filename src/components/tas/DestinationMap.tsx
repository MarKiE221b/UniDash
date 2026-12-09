'use client';

import React from 'react';
import { geoNaturalEarth1, geoPath, geoInterpolate, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { Globe2 } from 'lucide-react';
import worldTopo from 'world-atlas/countries-110m.json';
import { TasNameCount } from '../../types';
import { countryGeo, MANILA, LonLat } from '../../lib/tasGeo';

const topo = worldTopo as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const WORLD = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>;

const W = 760;
const H = 400;
// Sequential blue ramp (light -> dark) for shading destination countries
const RAMP = ['#b6d5f8', '#84b9f3', '#519ced', '#257de0', '#1b64be'];
const ARC = '#1b64be';

export default function DestinationMap({ destinations }: { destinations: TasNameCount[] }) {
  const [active, setActive] = React.useState<string | null>(null);

  const model = React.useMemo(() => {
    // Group free-text destinations by resolved country (e.g. "…, United States" joins USA)
    const groups = new Map<string, { name: string; count: number; geo: NonNullable<ReturnType<typeof countryGeo>>; sources: string[] }>();
    const unmapped: TasNameCount[] = [];
    destinations.forEach(d => {
      const geo = countryGeo(d.name);
      if (!geo) return unmapped.push(d);
      const g = groups.get(geo.label);
      if (g) {
        g.count += d.count;
        g.sources.push(d.name);
      } else groups.set(geo.label, { name: geo.label, count: d.count, geo, sources: [d.name] });
    });
    const mapped = [...groups.values()].sort((a, b) => b.count - a.count);
    const merged = destinations
      .filter(d => { const g = countryGeo(d.name); return g && !g.exact; })
      .map(d => `“${d.name}” → ${countryGeo(d.name)!.label}`);

    // Centre the view on the destinations as seen from Manila (handles the antimeridian, e.g. Asia + USA)
    const unwrap = (lon: number) => {
      let l = lon;
      while (l < MANILA[0] - 180) l += 360;
      while (l > MANILA[0] + 180) l -= 360;
      return l;
    };
    const lons = [MANILA[0], ...mapped.map(d => unwrap(d.geo.at[0]))];
    const centerLon = (Math.min(...lons) + Math.max(...lons)) / 2;

    // Fit to destinations + a context box around the Philippines so a single destination never over-zooms
    const fitPoints: LonLat[] = [
      ...mapped.map(d => d.geo.at),
      ...mapped.map(d => geoInterpolate(MANILA, d.geo.at)(0.5) as LonLat),
      MANILA,
      [MANILA[0] - 25, MANILA[1] + 20],
      [MANILA[0] + 25, MANILA[1] - 20],
    ];
    const projection = geoNaturalEarth1()
      .rotate([-centerLon, 0])
      .fitExtent([[50, 40], [W - 110, H - 40]], { type: 'MultiPoint', coordinates: fitPoints })
      .clipExtent([[0, 0], [W, H]]);
    const path = geoPath(projection);

    const max = Math.max(1, ...mapped.map(d => d.count));
    const byAtlas = new Map<string, (typeof mapped)[number]>();
    mapped.forEach(d => d.geo.atlas && byAtlas.set(d.geo.atlas, d));

    const countries = WORLD.features.map(f => {
      const dest = byAtlas.get(f.properties.name);
      const step = dest ? Math.min(RAMP.length - 1, Math.floor((dest.count / max) * (RAMP.length - 1) + 0.0001)) : -1;
      return { name: f.properties.name, d: path(f) ?? '', dest: dest?.name ?? null, fill: dest ? RAMP[step] : '#eef1f5' };
    });

    const flights = mapped
      .map(d => {
        const interp = geoInterpolate(MANILA, d.geo.at);
        const coords = Array.from({ length: 49 }, (_, i) => interp(i / 48));
        const [x, y] = projection(d.geo.at) ?? [0, 0];
        return {
          name: d.name,
          label: d.name,
          count: d.count,
          arc: path({ type: 'LineString', coordinates: coords }) ?? '',
          width: 1 + (d.count / max) * 4,
          x,
          y,
          r: 3 + Math.sqrt(d.count / max) * 9,
        };
      })
      .sort((a, b) => a.count - b.count);

    const [mx, my] = projection(MANILA) ?? [0, 0];

    // Greedy label placement, biggest first: skip labels that would overlap one already placed
    const placed: { x0: number; x1: number; y0: number; y1: number }[] = [
      { x0: mx + 4, x1: mx + 80, y0: my - 8, y1: my + 8 }, // reserve the "Philippines" label
    ];
    const labels = new Map<string, { x: number; anchor: 'start' | 'end' }>();
    [...flights].reverse().forEach(f => {
      const text = `${f.label} ${f.count}`;
      const w = text.length * 6.4;
      const right = f.x + f.r + 4 + w < W - 4;
      const x = right ? f.x + f.r + 4 : f.x - f.r - 4;
      const box = { x0: right ? x : x - w, x1: right ? x + w : x, y0: f.y - 8, y1: f.y + 8 };
      if (placed.some(b => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1)) return;
      placed.push(box);
      labels.set(f.name, { x, anchor: right ? 'start' : 'end' });
    });

    return {
      countries,
      flights,
      labels,
      merged,
      unmapped,
      manila: { x: mx, y: my },
      graticule: path(geoGraticule10()) ?? '',
      max,
    };
  }, [destinations]);

  const total = destinations.reduce((s, d) => s + d.count, 0);
  const ranked = [...model.flights].reverse();
  const activeFlight = model.flights.find(f => f.name === active);

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5 flex flex-col h-full">
      <header className="mb-3">
        <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
          <Globe2 className="h-4 w-4 text-zinc-500" />
          Where they travel
        </h3>
        <p className="text-xs text-zinc-500 mt-1">
          {model.flights.length} destination countries · {total.toLocaleString()} requests · line weight = number of requests
        </p>
      </header>

      {destinations.length === 0 ? (
        <p className="text-xs text-zinc-400 italic py-10 text-center">No destination data reported.</p>
      ) : (
        <>
          <div className="relative rounded-xl overflow-hidden bg-[#f8fafc] border border-zinc-100">
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none" role="img" aria-label="Map of travel destinations from the Philippines">
              <path d={model.graticule} fill="none" stroke="#e8ebef" strokeWidth={0.5} />
              {model.countries.map(c => (
                <path
                  key={c.name}
                  d={c.d}
                  fill={c.fill}
                  stroke="#fff"
                  strokeWidth={0.6}
                  fillOpacity={active && c.dest && c.dest !== active ? 0.45 : 1}
                  onMouseEnter={() => c.dest && setActive(c.dest)}
                  onMouseLeave={() => c.dest && setActive(null)}
                  className={c.dest ? 'cursor-pointer' : ''}
                >
                  {c.dest && <title>{c.name}</title>}
                </path>
              ))}

              {/* flight arcs */}
              {model.flights.map(f => (
                <path
                  key={`arc-${f.name}`}
                  d={f.arc}
                  fill="none"
                  stroke={ARC}
                  strokeWidth={f.width}
                  strokeLinecap="round"
                  strokeOpacity={active ? (active === f.name ? 0.9 : 0.08) : 0.45}
                  style={{ transition: 'stroke-opacity 150ms' }}
                  pointerEvents="none"
                />
              ))}

              {/* destination markers */}
              {model.flights.map(f => {
                const isActive = active === f.name;
                return (
                  <g
                    key={`pt-${f.name}`}
                    onMouseEnter={() => setActive(f.name)}
                    onMouseLeave={() => setActive(null)}
                    className="cursor-pointer"
                    opacity={active && !isActive ? 0.35 : 1}
                  >
                    <circle cx={f.x} cy={f.y} r={Math.max(f.r, 10)} fill="transparent" />
                    <circle cx={f.x} cy={f.y} r={f.r} fill={ARC} stroke="#fff" strokeWidth={2} />
                    {(model.labels.has(f.name) || isActive) && (
                      <text
                        x={model.labels.get(f.name)?.x ?? f.x + f.r + 4}
                        y={f.y}
                        textAnchor={model.labels.get(f.name)?.anchor ?? 'start'}
                        dominantBaseline="middle"
                        fontSize={11}
                        fontWeight={600}
                        fill="#27272a"
                        style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3 }}
                      >
                        {f.label} <tspan fill="#71717a" fontWeight={500}>{f.count}</tspan>
                      </text>
                    )}
                  </g>
                );
              })}

              {/* origin */}
              <g pointerEvents="none">
                <circle cx={model.manila.x} cy={model.manila.y} r={5} fill="#18181b" stroke="#fff" strokeWidth={2} />
                <text
                  x={model.manila.x + 8}
                  y={model.manila.y + 1}
                  textAnchor="start"
                  dominantBaseline="middle"
                  fontSize={11}
                  fontWeight={700}
                  fill="#18181b"
                  style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3 }}
                >
                  Philippines
                </text>
              </g>
            </svg>

            {activeFlight && (
              <div className="absolute right-2 top-2 bg-white/95 border border-zinc-200 shadow-md rounded-lg px-3 py-2 text-xs pointer-events-none">
                <p className="font-semibold text-zinc-900">{activeFlight.label}</p>
                <p className="text-zinc-600">
                  <span className="font-semibold text-zinc-900">{activeFlight.count}</span> requests ·{' '}
                  {total ? Math.round((activeFlight.count / total) * 100) : 0}% of top destinations
                </p>
              </div>
            )}
          </div>

          {/* Linked chips: ranked list */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
            {ranked.map((d, i) => {
              const isActive = active === d.name;
              return (
                <div
                  key={d.name}
                  onMouseEnter={() => setActive(d.name)}
                  onMouseLeave={() => setActive(null)}
                  className={`rounded-lg border px-2.5 py-2 transition-colors ${isActive ? 'border-blue-300 bg-blue-50' : 'border-zinc-200 hover:bg-zinc-50'}`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-zinc-700 truncate">
                      <span className="text-zinc-400 tabular-nums mr-1">{i + 1}</span>
                      {d.label}
                    </span>
                    <span className="text-sm font-bold text-zinc-900 tabular-nums">{d.count}</span>
                  </div>
                  <div className="mt-1.5 h-1 rounded-full bg-zinc-100 overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(d.count / model.max) * 100}%`, backgroundColor: ARC, opacity: isActive ? 1 : 0.6 }} />
                  </div>
                </div>
              );
            })}
          </div>

          {model.merged.length > 0 && (
            <p className="text-[11px] text-zinc-400 mt-3">Grouped by country: {model.merged.join('; ')}</p>
          )}
          {model.unmapped.length > 0 && (
            <p className="text-[11px] text-zinc-400 mt-3">Not placed on map: {model.unmapped.map(u => u.name).join(', ')}</p>
          )}
        </>
      )}
    </section>
  );
}

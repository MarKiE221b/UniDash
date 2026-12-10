'use client';

import React from 'react';
import { geoNaturalEarth1, geoPath, geoInterpolate, geoGraticule10 } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import type { FeatureCollection, Geometry } from 'geojson';
import { Globe2, CheckCircle2, XCircle, Ban, Building2, MapPin } from 'lucide-react';
import worldTopo from 'world-atlas/countries-110m.json';
import { TasNameCount, TasRequest } from '../../types';
import { countryGeo, MANILA, LonLat, WorldRegion } from '../../lib/tasGeo';

const topo = worldTopo as unknown as Topology<{ countries: GeometryCollection<{ name: string }> }>;
const WORLD = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, { name: string }>;

const W = 760;
const H = 400;
// Sequential blue ramp (light -> dark) for shading destination countries
const RAMP = ['#b6d5f8', '#84b9f3', '#519ced', '#257de0', '#1b64be'];
const ARC = '#1b64be';
const OFFICIAL = '#257de0';
const PERSONAL = '#f47230';
const LIST_LIMIT = 8;

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : 0);
const tripDays = (r: TasRequest) => {
  const a = new Date(r.travelFrom).getTime();
  const b = new Date(r.travelTo).getTime();
  return Number.isFinite(a) && Number.isFinite(b) ? Math.max(0, Math.round((b - a) / 86_400_000)) : null;
};
/** Top entries of a tally, largest first. */
const top = (m: Map<string, number>, n: number) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);

type Group = {
  name: string;
  count: number;
  geo: NonNullable<ReturnType<typeof countryGeo>>;
  places: Map<string, number>;
  requests: TasRequest[];
};

/**
 * Where travel goes, from Manila. Built from every individual request when the API sends them
 * (all destinations), otherwise from the API's top-destination list.
 */
export default function DestinationMap({ destinations, requests = [] }: { destinations: TasNameCount[]; requests?: TasRequest[] }) {
  const [hover, setHover] = React.useState<string | null>(null);
  const [pinned, setPinned] = React.useState<string | null>(null);
  const [showAll, setShowAll] = React.useState(false);
  const active = hover ?? pinned;
  const fromRequests = requests.length > 0;

  const model = React.useMemo(() => {
    // One entry per destination string, with a count (and the requests behind it, when known)
    const items: { place: string; count: number; reqs: TasRequest[] }[] = fromRequests
      ? requests.map(r => ({ place: r.destination, count: 1, reqs: [r] }))
      : destinations.map(d => ({ place: d.name, count: d.count, reqs: [] }));

    const groups = new Map<string, Group>();
    const unmapped = new Map<string, number>();
    items.forEach(({ place, count, reqs }) => {
      const geo = countryGeo(place);
      if (!geo) return unmapped.set(place, (unmapped.get(place) ?? 0) + count);
      const g: Group = groups.get(geo.label) ?? { name: geo.label, count: 0, geo, places: new Map(), requests: [] };
      g.count += count;
      g.places.set(place.trim().toLowerCase(), (g.places.get(place.trim().toLowerCase()) ?? 0) + count);
      g.requests.push(...reqs);
      groups.set(geo.label, g);
    });
    const mapped = [...groups.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    // World-region totals
    const regionTotals = new Map<WorldRegion, { count: number; countries: string[] }>();
    mapped.forEach(d => {
      const r = regionTotals.get(d.geo.region) ?? { count: 0, countries: [] };
      r.count += d.count;
      r.countries.push(d.name);
      regionTotals.set(d.geo.region, r);
    });
    const worldRegions = [...regionTotals.entries()].map(([name, v]) => ({ name, ...v })).sort((a, b) => b.count - a.count);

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
    const byAtlas = new Map<string, Group>();
    mapped.forEach(d => d.geo.atlas && byAtlas.set(d.geo.atlas, d));

    const countries = WORLD.features.map(f => {
      const dest = byAtlas.get(f.properties.name);
      const step = dest ? Math.min(RAMP.length - 1, Math.floor((dest.count / max) * (RAMP.length - 1) + 0.0001)) : -1;
      return { name: f.properties.name, d: path(f) ?? '', dest: dest?.name ?? null, region: dest?.geo.region ?? null, fill: dest ? RAMP[step] : '#eef1f5' };
    });

    const flights = mapped
      .map(d => {
        const interp = geoInterpolate(MANILA, d.geo.at);
        const coords = Array.from({ length: 49 }, (_, i) => interp(i / 48));
        const [x, y] = projection(d.geo.at) ?? [0, 0];
        return {
          name: d.name,
          region: d.geo.region,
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
      const text = `${f.name} ${f.count}`;
      const w = text.length * 6.4;
      const right = f.x + f.r + 4 + w < W - 4;
      const x = right ? f.x + f.r + 4 : f.x - f.r - 4;
      const box = { x0: right ? x : x - w, x1: right ? x + w : x, y0: f.y - 8, y1: f.y + 8 };
      if (placed.some(b => b.x0 < box.x1 && box.x0 < b.x1 && b.y0 < box.y1 && box.y0 < b.y1)) return;
      placed.push(box);
      labels.set(f.name, { x, anchor: right ? 'start' : 'end' });
    });

    return {
      mapped,
      worldRegions,
      countries,
      flights,
      labels,
      unmapped: [...unmapped.entries()],
      manila: { x: mx, y: my },
      graticule: path(geoGraticule10()) ?? '',
      max,
      placedTotal: mapped.reduce((s, d) => s + d.count, 0),
    };
  }, [destinations, requests, fromRequests]);

  const total = model.placedTotal + model.unmapped.reduce((s, [, n]) => s + n, 0);
  const regionNames = new Set<string>(model.worldRegions.map(r => r.name));
  const activeIsRegion = !!active && regionNames.has(active);
  const on = (country: string | null, region: string | null) =>
    !active || (activeIsRegion ? region === active : country === active);
  const selected = !activeIsRegion && active ? model.mapped.find(d => d.name === active) ?? null : null;
  const toggle = (k: string) => setPinned(p => (p === k ? null : k));
  const listed = showAll ? model.mapped : model.mapped.slice(0, LIST_LIMIT);

  return (
    <section className="bg-white rounded-2xl border border-zinc-200/70 shadow-sm p-5 flex flex-col h-full">
      <header className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-2">
            <Globe2 className="h-4 w-4 text-zinc-500" />
            Where they travel
          </h3>
          <p className="text-xs text-zinc-500 mt-1">
            {model.mapped.length} countries · {model.placedTotal.toLocaleString()}
            {fromRequests ? ` of ${total.toLocaleString()} requests` : ' requests (top destinations)'} · line weight = requests
          </p>
        </div>
        {pinned && (
          <button type="button" onClick={() => setPinned(null)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer shrink-0">
            Clear selection
          </button>
        )}
      </header>

      {model.mapped.length === 0 ? (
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
                  fillOpacity={c.dest && !on(c.dest, c.region) ? 0.3 : 1}
                  onMouseEnter={() => c.dest && setHover(c.dest)}
                  onMouseLeave={() => c.dest && setHover(null)}
                  onClick={() => c.dest && toggle(c.dest)}
                  className={c.dest ? 'cursor-pointer' : ''}
                  style={{ transition: 'fill-opacity 150ms' }}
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
                  strokeOpacity={active ? (on(f.name, f.region) ? 0.85 : 0.06) : 0.4}
                  style={{ transition: 'stroke-opacity 150ms' }}
                  pointerEvents="none"
                />
              ))}

              {/* destination markers */}
              {model.flights.map(f => (
                <g
                  key={`pt-${f.name}`}
                  onMouseEnter={() => setHover(f.name)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => toggle(f.name)}
                  className="cursor-pointer"
                  opacity={on(f.name, f.region) ? 1 : 0.25}
                >
                  <circle cx={f.x} cy={f.y} r={Math.max(f.r, 12)} fill="transparent" />
                  <circle cx={f.x} cy={f.y} r={f.r} fill={ARC} stroke="#fff" strokeWidth={2} />
                </g>
              ))}

              {/* labels sit above every marker so none is hidden by a neighbour */}
              {model.flights.map(f => {
                const showLabel = (model.labels.has(f.name) && (!active || on(f.name, f.region))) || active === f.name;
                return (
                  showLabel && (
                      <text
                        key={`lb-${f.name}`}
                        pointerEvents="none"
                        x={model.labels.get(f.name)?.x ?? f.x + f.r + 4}
                        y={f.y}
                        textAnchor={model.labels.get(f.name)?.anchor ?? 'start'}
                        dominantBaseline="middle"
                        fontSize={11}
                        fontWeight={600}
                        fill="#27272a"
                        style={{ paintOrder: 'stroke', stroke: '#fff', strokeWidth: 3 }}
                      >
                        {f.name} <tspan fill="#71717a" fontWeight={500}>{f.count}</tspan>
                      </text>
                  )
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

            {/* shading key */}
            <div className="absolute left-3 bottom-3 flex items-center gap-1.5 text-[10px] text-zinc-500 bg-white/85 rounded-md px-2 py-1">
              Fewer
              {RAMP.map(c => <span key={c} className="h-2 w-4 rounded-sm" style={{ backgroundColor: c }} />)}
              More
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Ranked countries */}
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-2">Countries</p>
              <ol className="space-y-0.5">
                {listed.map((d, i) => {
                  const isOn = on(d.name, d.geo.region);
                  return (
                    <li key={d.name}>
                      <button
                        type="button"
                        onMouseEnter={() => setHover(d.name)}
                        onMouseLeave={() => setHover(null)}
                        onClick={() => toggle(d.name)}
                        aria-pressed={pinned === d.name}
                        title={`${d.name}: ${d.count} requests (${pct(d.count, total)}%)`}
                        className={`w-full text-left rounded-md px-2 py-1 cursor-pointer transition-colors ${active === d.name ? 'bg-zinc-100' : 'hover:bg-zinc-50'} ${isOn ? '' : 'opacity-40'}`}
                      >
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="truncate text-zinc-700">
                            <span className="text-zinc-400 tabular-nums inline-block w-5">{i + 1}</span>
                            {d.name}
                          </span>
                          <span className="tabular-nums shrink-0">
                            <span className="font-semibold text-zinc-900">{d.count}</span>
                            <span className="text-zinc-400 ml-1.5 inline-block w-8 text-right">{pct(d.count, total)}%</span>
                          </span>
                        </div>
                        <div className="ml-5 mt-1 h-1 rounded-r bg-zinc-100 overflow-hidden">
                          <div className="h-full rounded-r" style={{ width: `${(d.count / model.max) * 100}%`, minWidth: 3, backgroundColor: ARC }} />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
              {model.mapped.length > LIST_LIMIT && (
                <button type="button" onClick={() => setShowAll(s => !s)} className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 cursor-pointer mt-2 ml-2">
                  {showAll ? 'Show fewer' : `Show all ${model.mapped.length} countries`}
                </button>
              )}
            </div>

            {/* Detail for the selected country, else the world-region breakdown */}
            <div className="md:border-l md:border-zinc-100 md:pl-5 min-w-0">
              {selected ? (
                <CountryDetail d={selected} total={total} withRequests={fromRequests} />
              ) : (
                <>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500 mb-2">By world region</p>
                  <ul className="space-y-0.5">
                    {model.worldRegions.map(r => (
                      <li key={r.name}>
                        <button
                          type="button"
                          onMouseEnter={() => setHover(r.name)}
                          onMouseLeave={() => setHover(null)}
                          onClick={() => toggle(r.name)}
                          aria-pressed={pinned === r.name}
                          title={`${r.name}: ${r.countries.join(', ')}`}
                          className={`w-full text-left rounded-md px-2 py-1 cursor-pointer transition-colors ${active === r.name ? 'bg-zinc-100' : 'hover:bg-zinc-50'}`}
                        >
                          <div className="flex items-baseline justify-between gap-2 text-xs">
                            <span className="text-zinc-700 truncate">
                              {r.name}
                              <span className="text-zinc-400 ml-1.5">
                                {r.countries.length} {r.countries.length === 1 ? 'country' : 'countries'}
                              </span>
                            </span>
                            <span className="tabular-nums shrink-0">
                              <span className="font-semibold text-zinc-900">{r.count}</span>
                              <span className="text-zinc-400 ml-1.5 inline-block w-8 text-right">{pct(r.count, total)}%</span>
                            </span>
                          </div>
                          <div className="mt-1 h-2 rounded-r bg-zinc-100 overflow-hidden">
                            <div
                              className="h-full rounded-r"
                              style={{ width: `${(r.count / Math.max(1, model.worldRegions[0].count)) * 100}%`, minWidth: 3, backgroundColor: ARC }}
                            />
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[11px] text-zinc-400 mt-3">Select a country or region for details.</p>
                </>
              )}
            </div>
          </div>

          {model.unmapped.length > 0 && (
            <p className="text-[11px] text-zinc-400 mt-3">
              Not placed on map: {model.unmapped.map(([name, n]) => `“${name}”${n > 1 ? ` (${n})` : ''}`).join(', ')}
            </p>
          )}
        </>
      )}
    </section>
  );
}

function CountryDetail({ d, total, withRequests }: { d: Group; total: number; withRequests: boolean }) {
  const reqs = d.requests;
  const official = reqs.filter(r => /official/i.test(r.travelType)).length;
  const personal = reqs.filter(r => /personal/i.test(r.travelType)).length;
  const outcomes = [
    { name: 'Approved', icon: CheckCircle2, color: '#0aac23', n: reqs.filter(r => /^approved/i.test(r.status)).length },
    { name: 'Disapproved', icon: XCircle, color: '#dc3c3d', n: reqs.filter(r => /disapproved|denied|rejected/i.test(r.status)).length },
    { name: 'Cancelled', icon: Ban, color: '#a1a1aa', n: reqs.filter(r => /cancel|withdraw/i.test(r.status)).length },
  ].filter(o => o.n > 0);
  const lengths = reqs.map(tripDays).filter((n): n is number => n !== null);
  const avgTrip = lengths.length ? lengths.reduce((a, b) => a + b, 0) / lengths.length : null;
  const sucs = new Map<string, number>();
  reqs.forEach(r => sucs.set(r.sucName, (sucs.get(r.sucName) ?? 0) + 1));

  return (
    <div className="space-y-3">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wide text-zinc-500">{d.geo.region}</p>
        <p className="text-base font-semibold text-zinc-950 leading-tight">{d.name}</p>
        <p className="text-xs text-zinc-600 mt-0.5">
          <span className="font-semibold text-zinc-900">{d.count}</span> requests · {pct(d.count, total)}% of all travel
          {avgTrip !== null && <> · trips average <span className="font-semibold text-zinc-900">{avgTrip.toFixed(1)}</span> days</>}
        </p>
      </div>

      {withRequests && official + personal > 0 && (
        <div>
          <div className="flex h-2 gap-[2px]" role="img" aria-label={`${official} official, ${personal} personal`}>
            {official > 0 && <div className="h-full first:rounded-l-full last:rounded-r-full" style={{ flex: official, backgroundColor: OFFICIAL }} />}
            {personal > 0 && <div className="h-full first:rounded-l-full last:rounded-r-full" style={{ flex: personal, backgroundColor: PERSONAL }} />}
          </div>
          <div className="flex gap-4 mt-1.5 text-xs text-zinc-700">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: OFFICIAL }} />Official <b className="tabular-nums">{official}</b></span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: PERSONAL }} />Personal <b className="tabular-nums">{personal}</b></span>
          </div>
        </div>
      )}

      {outcomes.length > 0 && (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-700">
          {outcomes.map(o => (
            <span key={o.name} className="flex items-center gap-1.5">
              <o.icon className="h-3.5 w-3.5" style={{ color: o.color }} />
              {o.name} <b className="tabular-nums">{o.n}</b>
            </span>
          ))}
        </div>
      )}

      {d.places.size > 0 && (
        <div>
          <p className="text-[11px] text-zinc-500 mb-1 flex items-center gap-1"><MapPin className="h-3 w-3" />Places named</p>
          <ul className="text-xs text-zinc-700 space-y-0.5">
            {top(d.places, 4).map(([place, n]) => (
              <li key={place} className="flex justify-between gap-2">
                <span className="truncate capitalize" title={place}>{place}</span>
                <span className="tabular-nums text-zinc-500 shrink-0">{n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {sucs.size > 0 && (
        <div>
          <p className="text-[11px] text-zinc-500 mb-1 flex items-center gap-1"><Building2 className="h-3 w-3" />Top SUCs</p>
          <ul className="text-xs text-zinc-700 space-y-0.5">
            {top(sucs, 3).map(([suc, n]) => (
              <li key={suc} className="flex justify-between gap-2">
                <span className="truncate" title={suc}>{suc}</span>
                <span className="tabular-nums text-zinc-500 shrink-0">{n}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

'use client';

import React, { useState, useRef } from 'react';
import { ChartData } from '../types';

interface ChartProps {
  data: ChartData;
}

// Helper to format values on axes
const formatYAxisValue = (value: number): string => {
  if (value === undefined || value === null || isNaN(value)) return '0';
  if (value >= 1e9) return `${(value / 1e9).toFixed(0)}B`;
  if (value >= 1e6) return `${(value / 1e6).toFixed(0)}M`;
  if (value >= 1e3) return `${(value / 1e3).toFixed(0)}k`;
  return Math.round(value).toString();
};

// Helper to format date strings cleanly (e.g. 2026-06-01 -> Jun 1)
const formatDateLabel = (label: string): string => {
  const match = label.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const [_, year, month, day] = match;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthIndex = parseInt(month, 10) - 1;
    const monthName = months[monthIndex] || month;
    return `${monthName} ${parseInt(day, 10)}`;
  }
  return label;
};

export default function ChartRenderer({ data, hideWrapper = false }: ChartProps & { hideWrapper?: boolean }) {
  switch (data.type) {
    case 'line':
      return <LineChart data={data} hideWrapper={hideWrapper} />;
    case 'bar':
      return <BarChart data={data} hideWrapper={hideWrapper} />;
    case 'pie':
      return <DonutChart data={data} hideWrapper={hideWrapper} />;
    case 'horizontal-bar':
      return <HorizontalBarChart data={data} hideWrapper={hideWrapper} />;
    default:
      return <div className="text-zinc-500 text-xs italic">Unknown chart type</div>;
  }
}

/* ==========================================
   1. LINE CHART COMPONENT
   ========================================== */
function LineChart({ data, hideWrapper = false }: ChartProps & { hideWrapper?: boolean }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const { labels } = data;
  const datasets = data.datasets.map(d => ({
    ...d,
    data: d.data.map(v => Math.round(v))
  }));
  const width = 500;
  const height = 230;
  const paddingLeft = 52;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 35;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  // Flatten all data to find min and max
  const allValues = datasets.flatMap(d => d.data);
  const maxVal = Math.max(...allValues, 10);
  const minVal = 0; // Standard baseline for dashboards
  const yRange = maxVal - minVal;

  const getX = (index: number) => {
    if (labels.length <= 1) return paddingLeft + chartWidth / 2;
    return paddingLeft + (index / (labels.length - 1)) * chartWidth;
  };

  const getY = (val: number) => {
    if (yRange === 0) return paddingTop + chartHeight / 2;
    return paddingTop + chartHeight - ((val - minVal) / yRange) * chartHeight;
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!containerRef.current) return;
    const svgRect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - svgRect.left;

    // Convert mouseX to index in data
    const relativeX = mouseX - paddingLeft;
    const percentX = relativeX / chartWidth;
    let idx = Math.round(percentX * (labels.length - 1));
    idx = Math.max(0, Math.min(labels.length - 1, idx));

    setHoveredIdx(idx);
    
    // Position tooltip
    const xCoord = getX(idx);
    const validDataset = datasets.find(d => d.data[idx] !== undefined && !isNaN(d.data[idx])) || datasets[0];
    const yCoord = getY(validDataset?.data[idx] ?? 0);
    
    // Map SVG coordinates to HTML coordinates relative to parent container
    const scaleX = svgRect.width / width;
    const scaleY = svgRect.height / height;
    
    setTooltipPos({
      x: xCoord * scaleX,
      y: yCoord * scaleY
    });
  };

  const handleMouseLeave = () => {
    setHoveredIdx(null);
  };

  // Generate ticks for Y-axis (4 subdivisions)
  const yTicks = Array.from({ length: 4 }).map((_, idx) => {
    return minVal + (yRange / 3) * idx;
  });

  const chartContent = (
    <div className="relative w-full aspect-[2.1/1] min-h-[180px]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <defs>
          {datasets.map((dataset, dIdx) => (
            <linearGradient key={dIdx} id={`grad-${dIdx}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={dataset.color || '#6366f1'} stopOpacity="0.25" />
              <stop offset="100%" stopColor={dataset.color || '#6366f1'} stopOpacity="0.0" />
            </linearGradient>
          ))}
        </defs>

        {/* Grid lines (Horizontal) */}
        {yTicks.map((tick, idx) => (
          <line
            key={idx}
            x1={paddingLeft}
            y1={getY(tick)}
            x2={width - paddingRight}
            y2={getY(tick)}
            className="stroke-zinc-100/40"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        ))}

        {/* Y Axis Labels */}
        {yTicks.map((tick, idx) => (
          <text
            key={idx}
            x={paddingLeft - 8}
            y={getY(tick) + 3}
            textAnchor="end"
            className="fill-zinc-600 font-mono text-[10px] font-semibold"
          >
            {formatYAxisValue(tick)}
          </text>
        ))}

        {/* X Axis Labels */}
        {labels.map((label, idx) => {
          const totalLabels = labels.length;
          const maxTicks = 6;
          const ticks = Array.from({ length: maxTicks }).map((_, i) => 
            Math.min(totalLabels - 1, Math.round((i * (totalLabels - 1)) / (maxTicks - 1)))
          );
          
          if (totalLabels > maxTicks && !ticks.includes(idx)) return null;

          return (
            <text
              key={idx}
              x={getX(idx)}
              y={height - paddingBottom + 18}
              textAnchor="middle"
              className="fill-zinc-600 font-semibold text-[10px]"
            >
              {formatDateLabel(label)}
            </text>
          );
        })}

        {/* Active section crosshair line */}
        {hoveredIdx !== null && (
          <line
            x1={getX(hoveredIdx)}
            y1={paddingTop}
            x2={getX(hoveredIdx)}
            y2={height - paddingBottom}
            className="stroke-zinc-350/50"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
        )}

        {/* Draw lines and gradient area fills */}
        {datasets.map((dataset, dIdx) => {
          const points = dataset.data
            .map((val, idx) => (val !== undefined && val !== null && !isNaN(val) ? `${getX(idx)},${getY(val)}` : null))
            .filter(p => p !== null) as string[];
          const linePath = points.length > 0 ? `M ${points.join(' L ')}` : '';
          const fillPath = points.length > 0 
            ? `${linePath} L ${getX(labels.length - 1)},${height - paddingBottom} L ${getX(0)},${height - paddingBottom} Z` 
            : '';

          return (
            <g key={dIdx}>
              {/* Gradient Fill Area */}
              <path d={fillPath} fill={`url(#grad-${dIdx})`} className="transition-all duration-500" />
              
              {/* Line path */}
              <path
                d={linePath}
                fill="none"
                stroke={dataset.color || '#6366f1'}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="animate-draw transition-all duration-500"
              />

              {/* Highlight circles on hover */}
              {hoveredIdx !== null && dataset.data[hoveredIdx] !== undefined && !isNaN(dataset.data[hoveredIdx]) && (
                <circle
                  cx={getX(hoveredIdx)}
                  cy={getY(dataset.data[hoveredIdx])}
                  r="5"
                  fill={dataset.color || '#6366f1'}
                  stroke="#ffffff"
                  strokeWidth="1.5"
                  className="shadow-md transition-all duration-100"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Dynamic Tooltip Overlay */}
      {hoveredIdx !== null && (
        <div
          className="absolute z-20 pointer-events-none bg-white/95 text-zinc-900 rounded-lg p-2.5 shadow-xl text-xs space-y-1 backdrop-blur-md transition-all duration-75"
          style={{
            left: `${tooltipPos.x + 12}px`,
            top: `${tooltipPos.y - 45}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <p className="font-semibold text-[10px] text-zinc-500 uppercase tracking-wider mb-1">
            {labels[hoveredIdx]}
          </p>
          {datasets.map((d, idx) => {
            const val = d.data[hoveredIdx];
            if (val === undefined || val === null || isNaN(val)) return null;
            return (
              <div key={idx} className="flex items-center gap-3 justify-between">
                <span className="flex items-center gap-1.5 text-zinc-650 font-medium">
                  <span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ backgroundColor: d.color || '#6366f1' }} />
                  {d.label}:
                </span>
                <span className="font-bold text-zinc-950 font-mono">{formatYAxisValue(val)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (hideWrapper) {
    return (
      <div className="w-full flex flex-col relative" ref={containerRef}>
        {chartContent}
        {/* Legend */}
        {datasets.length > 1 && (
          <div className="flex justify-center gap-4 mt-2">
            {datasets.map((d, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-[10px] font-medium text-zinc-500">
                <span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ backgroundColor: d.color || '#6366f1' }} />
                {d.label}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 w-full flex flex-col relative" ref={containerRef}>
      <h3 className="text-xs font-semibold text-zinc-400/80 uppercase tracking-wider mb-4">{data.title}</h3>
      {chartContent}
      {/* Legend */}
      {datasets.length > 1 && (
        <div className="flex justify-center gap-4 mt-2">
          {datasets.map((d, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-[10px] font-medium text-zinc-500">
              <span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ backgroundColor: d.color || '#6366f1' }} />
              {d.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==========================================
   2. BAR CHART COMPONENT
   ========================================== */
function BarChart({ data, hideWrapper = false }: ChartProps & { hideWrapper?: boolean }) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  const { labels } = data;
  const datasets = data.datasets.map(d => ({
    ...d,
    data: d.data.map(v => Math.round(v))
  }));
  const width = 500;
  const height = 230;
  const paddingLeft = 52;
  const paddingRight = 15;
  const paddingTop = 15;
  
  const hasLongLabels = labels.some(l => l && l.length > 10);
  const paddingBottom = hasLongLabels ? 70 : 35;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;

  const allValues = datasets.flatMap(d => d.data);
  const maxVal = Math.max(...allValues, 10);
  const minVal = 0;
  const yRange = maxVal - minVal;

  const getY = (val: number) => {
    return paddingTop + chartHeight - (val / yRange) * chartHeight;
  };

  const getBarHeight = (val: number) => {
    return (val / yRange) * chartHeight;
  };

  // Grouped bar settings
  const totalDatasets = datasets.length;
  const groupSpacing = 0.3; // percentage of spacing between groups
  const barSpacing = 0.05; // percentage of spacing between bars in a group
  
  const groupWidth = chartWidth / labels.length;
  const groupInnerWidth = groupWidth * (1 - groupSpacing);
  const barWidth = groupInnerWidth / totalDatasets;

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!containerRef.current) return;
    const svgRect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - svgRect.left;

    const relativeX = mouseX - paddingLeft;
    let idx = Math.floor(relativeX / groupWidth);
    idx = Math.max(0, Math.min(labels.length - 1, idx));

    setHoveredIdx(idx);

    // Position tooltip near the group
    const scaleX = svgRect.width / width;
    const scaleY = svgRect.height / height;
    
    // Average Y of the group
    const validVals = datasets.map(d => d.data[idx]).filter(v => v !== undefined && v !== null && !isNaN(v));
    const avgY = validVals.length > 0 
      ? validVals.reduce((acc, curr) => acc + getY(curr), 0) / validVals.length 
      : paddingTop + chartHeight / 2;

    setTooltipPos({
      x: (paddingLeft + (idx * groupWidth) + (groupWidth / 2)) * scaleX,
      y: avgY * scaleY
    });
  };

  const handleMouseLeave = () => {
    setHoveredIdx(null);
  };

  const yTicks = Array.from({ length: 4 }).map((_, idx) => minVal + (yRange / 3) * idx);

  const chartContent = (
    <div className="relative w-full aspect-[2.1/1] min-h-[180px]">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        {/* Horizontal Grid lines */}
        {yTicks.map((tick, idx) => (
          <line
            key={idx}
            x1={paddingLeft}
            y1={getY(tick)}
            x2={width - paddingRight}
            y2={getY(tick)}
            className="stroke-zinc-100/40"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        ))}

        {/* Y Axis Labels */}
        {yTicks.map((tick, idx) => (
          <text
            key={idx}
            x={paddingLeft - 8}
            y={getY(tick) + 3}
            textAnchor="end"
            className="fill-zinc-600 font-mono text-[10px] font-semibold"
          >
            {formatYAxisValue(tick)}
          </text>
        ))}

        {/* X Axis Labels */}
        {labels.map((label, idx) => {
          const totalLabels = labels.length;
          const maxTicks = hasLongLabels ? 8 : 6;
          const ticks = Array.from({ length: maxTicks }).map((_, i) => 
            Math.min(totalLabels - 1, Math.round((i * (totalLabels - 1)) / (maxTicks - 1)))
          );
          
          if (totalLabels > maxTicks && !ticks.includes(idx)) return null;

          const xVal = paddingLeft + (idx * groupWidth) + (groupWidth / 2);
          const yVal = height - paddingBottom + 12;

          if (hasLongLabels) {
            const displayLabel = label.length > 22 ? label.slice(0, 19) + '...' : label;
            return (
              <text
                key={idx}
                x={xVal - 4}
                y={yVal}
                transform={`rotate(-25, ${xVal - 4}, ${yVal})`}
                textAnchor="end"
                className="fill-zinc-600 font-semibold text-[9px]"
              >
                {displayLabel}
              </text>
            );
          }

          return (
            <text
              key={idx}
              x={xVal}
              y={yVal + 6}
              textAnchor="middle"
              className="fill-zinc-600 font-semibold text-[10px]"
            >
              {formatDateLabel(label)}
            </text>
          );
        })}

        {/* Draw bars */}
        {labels.map((_, lIdx) => {
          const startX = paddingLeft + (lIdx * groupWidth) + (groupWidth * groupSpacing) / 2;
          const isHovered = hoveredIdx === lIdx;

          return (
            <g key={lIdx} className="transition-opacity duration-300">
              {/* Background group block on hover */}
              {isHovered && (
                <rect
                  x={paddingLeft + lIdx * groupWidth}
                  y={paddingTop}
                  width={groupWidth}
                  height={chartHeight}
                  fill="rgba(15, 23, 42, 0.03)"
                  rx="6"
                />
              )}

              {datasets.map((dataset, dIdx) => {
                const val = dataset.data[lIdx];
                if (val === undefined || val === null || isNaN(val)) return null;
                const barHeight = getXScaleBarHeight(val);
                const barX = startX + dIdx * barWidth + barSpacing * barWidth;
                const barY = getY(val);
                
                return (
                  <rect
                    key={dIdx}
                    x={barX}
                    y={barY}
                    width={barWidth * (1 - 2 * barSpacing)}
                    height={Math.max(barHeight, 2)} // at least 2px visible
                    rx="3"
                    fill={dataset.color || '#6366f1'}
                    className="transition-all duration-500 ease-out origin-bottom cursor-pointer hover:brightness-110"
                    style={{
                      opacity: hoveredIdx === null || isHovered ? 1 : 0.4
                    }}
                  />
                );
              })}
            </g>
          );
        })}
      </svg>

      {/* Dynamic Tooltip */}
      {hoveredIdx !== null && (
        <div
          className="absolute z-20 pointer-events-none bg-white/95 text-zinc-900 rounded-lg p-2.5 shadow-xl text-xs space-y-1 backdrop-blur-md transition-all duration-75"
          style={{
            left: `${tooltipPos.x}px`,
            top: `${tooltipPos.y - 15}px`,
            transform: 'translate(-50%, -100%)',
          }}
        >
          <p className="font-semibold text-[10px] text-zinc-500 uppercase tracking-wider mb-1">
            {labels[hoveredIdx]}
          </p>
          {datasets.map((d, idx) => {
            const val = d.data[hoveredIdx];
            if (val === undefined || val === null || isNaN(val)) return null;
            return (
              <div key={idx} className="flex items-center gap-3 justify-between">
                <span className="flex items-center gap-1.5 text-zinc-650 font-medium">
                  <span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ backgroundColor: d.color || '#6366f1' }} />
                  {d.label}:
                </span>
                <span className="font-bold text-zinc-950 font-mono">{formatYAxisValue(val)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  if (hideWrapper) {
    return (
      <div className="w-full flex flex-col relative" ref={containerRef}>
        {chartContent}
        {/* Legend */}
        {datasets.length > 1 && (
          <div className="flex justify-center gap-4 mt-2">
            {datasets.map((d, idx) => (
              <div key={idx} className="flex items-center gap-1.5 text-[10px] font-medium text-zinc-500">
                <span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ backgroundColor: d.color || '#6366f1' }} />
                {d.label}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-5 w-full flex flex-col relative" ref={containerRef}>
      <h3 className="text-xs font-semibold text-zinc-400/80 uppercase tracking-wider mb-4">{data.title}</h3>
      {chartContent}
      {/* Legend */}
      {datasets.length > 1 && (
        <div className="flex justify-center gap-4 mt-2">
          {datasets.map((d, idx) => (
            <div key={idx} className="flex items-center gap-1.5 text-[10px] font-medium text-zinc-500">
              <span className="w-2.5 h-1.5 rounded-sm inline-block" style={{ backgroundColor: d.color || '#6366f1' }} />
              {d.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  function getXScaleBarHeight(val: number) {
    return Math.max(0, getBarHeight(val));
  }
}

/* ==========================================
   3. DONUT CHART COMPONENT (PIE)
   ========================================== */
function DonutChart({ data, hideWrapper = false }: ChartProps & { hideWrapper?: boolean }) {
  const [hoveredSlice, setHoveredSlice] = useState<number | null>(null);
  
  const { labels, datasets } = data;
  const values = datasets[0].data.map(v => Math.round(v));
  const sum = values.reduce((a, b) => a + b, 0);

  // Set colors for pie slices
  const sliceColors = [
    '#6366f1', // Indigo
    '#10b981', // Emerald
    '#f59e0b', // Amber
    '#ec4899', // Pink
    '#06b6d4', // Cyan
    '#a855f7', // Purple
  ];

  const getCoordinatesForPercent = (percent: number) => {
    // 0 is top (12 o'clock). Math.PI * 1.5 shifts start angle to 270 deg
    const x = Math.cos(2 * Math.PI * percent - Math.PI / 2);
    const y = Math.sin(2 * Math.PI * percent - Math.PI / 2);
    return [x, y];
  };

  const slices = values.map((val, idx) => {
    const percent = val / (sum || 1);
    const startPercent = values.slice(0, idx).reduce((a, b) => a + b, 0) / (sum || 1);
    const endPercent = startPercent + percent;
    return {
      index: idx,
      label: labels[idx],
      value: val,
      percent,
      startPercent,
      endPercent,
      color: sliceColors[idx % sliceColors.length]
    };
  });

  const chartContent = (
    <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
      {/* SVG Donut */}
      <div className="relative w-44 h-44 flex-shrink-0">
        <svg viewBox="-100 -100 200 200" className="w-full h-full overflow-visible transform rotate-0 select-none">
          {slices.map((slice) => {
            const isHovered = hoveredSlice === slice.index;
            const [startX, startY] = getCoordinatesForPercent(slice.startPercent);
            const [endX, endY] = getCoordinatesForPercent(slice.endPercent);

            // Donut dimensions
            const outerRadius = isHovered ? 85 : 80;
            const innerRadius = 50;

            // Outer boundary points
            const x1 = startX * outerRadius;
            const y1 = startY * outerRadius;
            const x2 = endX * outerRadius;
            const y2 = endY * outerRadius;

            // Inner boundary points
            const ix1 = endX * innerRadius;
            const iy1 = endY * innerRadius;
            const ix2 = startX * innerRadius;
            const iy2 = startY * innerRadius;

            // Flags
            const largeArcFlag = slice.percent > 0.5 ? 1 : 0;

            // Path command
            let pathData = '';
            if (slice.percent >= 0.999) {
              // Draw a complete circle
              pathData = `
                M 0 ${-outerRadius}
                A ${outerRadius} ${outerRadius} 0 1 1 -0.01 ${-outerRadius}
                Z
                M 0 ${-innerRadius}
                A ${innerRadius} ${innerRadius} 0 1 0 0.01 ${-innerRadius}
                Z
              `;
            } else {
              pathData = `
                M ${x1} ${y1}
                A ${outerRadius} ${outerRadius} 0 ${largeArcFlag} 1 ${x2} ${y2}
                L ${ix1} ${iy1}
                A ${innerRadius} ${innerRadius} 0 ${largeArcFlag} 0 ${ix2} ${iy2}
                Z
              `;
            }

            return (
              <path
                key={slice.index}
                d={pathData}
                fill={slice.color}
                className="transition-all duration-300 cursor-pointer stroke-white"
                strokeWidth="1.5"
                onMouseEnter={() => setHoveredSlice(slice.index)}
                onMouseLeave={() => setHoveredSlice(null)}
                style={{
                  filter: isHovered ? 'brightness(1.05) drop-shadow(0 0 4px rgba(99, 102, 241, 0.15))' : 'none'
                }}
              />
            );
          })}

          {/* Middle text display */}
          <g className="pointer-events-none">
            {hoveredSlice !== null ? (
              <>
                <text
                  y="-5"
                  textAnchor="middle"
                  className="fill-zinc-500 font-semibold text-[8px] uppercase tracking-wider"
                >
                  {slices[hoveredSlice].label}
                </text>
                <text
                  y="15"
                  textAnchor="middle"
                  className="fill-zinc-950 font-bold text-base font-mono"
                >
                  {formatYAxisValue(slices[hoveredSlice].value)}
                </text>
              </>
            ) : (
              <>
                <text
                  y="-5"
                  textAnchor="middle"
                  className="fill-zinc-500 font-medium text-[9px] uppercase tracking-wider"
                >
                  Total
                </text>
                <text
                  y="15"
                  textAnchor="middle"
                  className="fill-zinc-950 font-bold text-lg font-mono"
                >
                  {formatYAxisValue(sum)}
                </text>
              </>
            )}
          </g>
        </svg>
      </div>

      {/* Legend Slices */}
      <div className="flex-1 w-full space-y-2">
        {slices.map((slice) => {
          const isHovered = hoveredSlice === slice.index;
          return (
            <div
              key={slice.index}
              className={`flex items-center justify-between p-1.5 rounded-lg transition-all ${
                isHovered ? 'bg-zinc-100/70 scale-[1.02]' : 'transparent'
              }`}
              onMouseEnter={() => setHoveredSlice(slice.index)}
              onMouseLeave={() => setHoveredSlice(null)}
            >
              <div className="flex items-center gap-2 text-xs truncate max-w-[70%]">
                <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: slice.color }} />
                <span className={`truncate text-zinc-650 ${isHovered ? 'text-zinc-950 font-semibold' : ''}`}>
                  {slice.label}
                </span>
              </div>
              <div className="flex flex-col items-end">
                <span className="text-xs font-semibold text-zinc-950 font-mono">
                  {formatYAxisValue(slice.value)}
                </span>
                <span className="text-[10px] text-zinc-500 font-mono">
                  {Math.round(slice.percent * 100)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (hideWrapper) return chartContent;

  return (
    <div className="glass-panel rounded-2xl p-5 w-full flex flex-col justify-between">
      <h3 className="text-xs font-semibold text-zinc-400/80 uppercase tracking-wider mb-4">{data.title}</h3>
      {chartContent}
    </div>
  );
}

/* ==========================================
   4. HORIZONTAL BAR CHART COMPONENT
   ========================================== */
function HorizontalBarChart({ data, hideWrapper = false }: ChartProps & { hideWrapper?: boolean }) {
  const { labels, datasets } = data;
  const values = datasets[0].data.map(v => Math.round(v));
  const maxVal = Math.max(...values, 10);
  
  const chartContent = (
    <div className="space-y-3 py-1 flex-1 flex flex-col justify-center">
      {labels.map((label, idx) => {
        const val = values[idx] || 0;
        const percentage = maxVal > 0 ? (val / maxVal) * 100 : 0;
        
        return (
          <div key={idx} className="flex items-center justify-between text-xs gap-3">
            <span className="w-1/3 truncate text-zinc-750 font-bold text-[11px]" title={label}>
              {label}
            </span>
            <div className="flex-1 bg-zinc-100/70 h-2.5 rounded-full overflow-hidden relative">
              <div 
                className="h-full rounded-full transition-all duration-1000 ease-out"
                style={{ 
                  width: `${percentage}%`,
                  backgroundColor: datasets[0].color || '#6366f1'
                }}
              />
            </div>
            <span className="w-8 text-right font-bold text-zinc-950 font-mono text-[11px]">
              {val}
            </span>
          </div>
        );
      })}

      {/* Ticks at the bottom */}
      <div className="flex text-[10px] text-zinc-600 font-semibold font-mono pl-[33%] pr-8 justify-between mt-1 pt-1.5 border-t border-zinc-100/40">
        <span>0</span>
        <span>{Math.round(maxVal / 4)}</span>
        <span>{Math.round(maxVal / 2)}</span>
        <span>{Math.round((3 * maxVal) / 4)}</span>
        <span>{maxVal}</span>
      </div>
    </div>
  );

  if (hideWrapper) return chartContent;

  return (
    <div className="glass-panel rounded-2xl p-5 w-full flex flex-col justify-between">
      <h3 className="text-xs font-semibold text-zinc-400/80 uppercase tracking-wider mb-4">{data.title}</h3>
      {chartContent}
    </div>
  );
}

'use client';

import React from 'react';
import { KPI } from '../types';
import { 
  TrendingUp, 
  TrendingDown, 
  Minus,
  Users,
  Activity,
  Clock,
  CheckCircle2,
  DollarSign,
  FileText,
  Percent,
  Calendar,
  AlertCircle
} from 'lucide-react';

const removeDecimals = (val: string | number): string => {
  if (typeof val === 'number') {
    return Math.round(val).toString();
  }
  if (typeof val === 'string') {
    if (/^\d+\.\d+$/.test(val)) {
      return Math.round(Number(val)).toString();
    }
    if (/^(\d+\.\d+)%$/.test(val)) {
      const num = Number(val.replace('%', ''));
      return `${Math.round(num)}%`;
    }
    const matchSymbolNumText = val.match(/^([^\d\s.-]*)\s*(-?\d+\.\d+)\s*([a-zA-Z%/\s]*)$/);
    if (matchSymbolNumText) {
      const prefix = matchSymbolNumText[1];
      const num = Number(matchSymbolNumText[2]);
      const suffix = matchSymbolNumText[3];
      let finalSuffix = suffix;
      const rounded = Math.round(num);
      if (suffix === 'hrs' && rounded === 1) {
        finalSuffix = 'hr';
      }
      return `${prefix}${rounded}${finalSuffix}`;
    }
  }
  return val.toString();
};

interface KpiCardsProps {
  kpis: KPI[];
}

export default function KpiCards({ kpis }: KpiCardsProps) {
  const getIcon = (label: string) => {
    const lowercaseLabel = label.toLowerCase();
    
    if (lowercaseLabel.includes('time') || lowercaseLabel.includes('hours') || lowercaseLabel.includes('turnaround') || lowercaseLabel.includes('wait')) {
      return <Clock className="h-5 w-5 text-indigo-400" />;
    }
    if (lowercaseLabel.includes('scholars') || lowercaseLabel.includes('personnel') || lowercaseLabel.includes('visitor') || lowercaseLabel.includes('user') || lowercaseLabel.includes('people')) {
      return <Users className="h-5 w-5 text-sky-400" />;
    }
    if (lowercaseLabel.includes('disburs') || lowercaseLabel.includes('funding') || lowercaseLabel.includes('grant') || lowercaseLabel.includes('value') || lowercaseLabel.includes('budget') || lowercaseLabel.includes('₱') || lowercaseLabel.includes('$')) {
      return <DollarSign className="h-5 w-5 text-emerald-400" />;
    }
    if (lowercaseLabel.includes('rate') || lowercaseLabel.includes('compliance') || lowercaseLabel.includes('%') || lowercaseLabel.includes('success')) {
      return <Percent className="h-5 w-5 text-violet-400" />;
    }
    if (lowercaseLabel.includes('resolution') || lowercaseLabel.includes('document') || lowercaseLabel.includes('file') || lowercaseLabel.includes('records')) {
      return <FileText className="h-5 w-5 text-amber-400" />;
    }
    if (lowercaseLabel.includes('appointment') || lowercaseLabel.includes('today') || lowercaseLabel.includes('date')) {
      return <Calendar className="h-5 w-5 text-rose-400" />;
    }
    if (lowercaseLabel.includes('bottleneck') || lowercaseLabel.includes('flagged') || lowercaseLabel.includes('error') || lowercaseLabel.includes('alert')) {
      return <AlertCircle className="h-5 w-5 text-amber-500 animate-pulse" />;
    }
    if (lowercaseLabel.includes('completion') || lowercaseLabel.includes('complete') || lowercaseLabel.includes('done')) {
      return <CheckCircle2 className="h-5 w-5 text-emerald-500" />;
    }
    
    return <Activity className="h-5 w-5 text-indigo-400" />;
  };

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi, idx) => {
        const isPositive = kpi.change !== undefined && kpi.change > 0;
        const isNegative = kpi.change !== undefined && kpi.change < 0;
        const isNeutral = kpi.change === undefined || kpi.change === 0;

        // Custom handling for situations where lower is better (e.g. cycle time, wait time, no-show rate)
        const isGoodChange = (() => {
          const lowerIsBetter = 
            kpi.label.toLowerCase().includes('time') || 
            kpi.label.toLowerCase().includes('wait') || 
            kpi.label.toLowerCase().includes('no-show') || 
            kpi.label.toLowerCase().includes('bottleneck');
          
          if (lowerIsBetter) {
            return isNegative; // Downward change is good
          }
          return isPositive; // Upward change is good
        })();

        return (
          <div 
            key={idx} 
            className="glass-panel glow-blue rounded-2xl p-6 relative overflow-hidden group"
          >
            {/* Ambient Background Light glow */}
            <div className="absolute top-0 right-0 -mr-4 -mt-4 w-24 h-24 rounded-full bg-indigo-50 blur-2xl group-hover:bg-indigo-100/50 transition-all duration-500" />
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-500 tracking-wide uppercase truncate max-w-[80%]">
                {kpi.label}
              </span>
              <div className="h-10 w-10 rounded-xl bg-zinc-50 flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-300">
                {getIcon(kpi.label)}
              </div>
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-2xl font-bold tracking-tight text-zinc-950 select-all">
                {removeDecimals(kpi.value)}
              </span>

              {kpi.change !== undefined && (
                <span className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  isNeutral 
                    ? 'bg-zinc-100 text-zinc-555' 
                    : isGoodChange 
                      ? 'bg-emerald-50 text-emerald-600' 
                      : 'bg-rose-50 text-rose-600'
                }`}>
                  {isNeutral ? (
                    <Minus className="h-3 w-3" />
                  ) : isGoodChange ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {kpi.change === 0 ? '0%' : `${Math.round(Math.abs(kpi.change))}%`}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import { Office, System } from '../types';
import {
  ChevronDown,
  ChevronRight,
  FolderOpen,
  Folder,
  Network,
  Activity,
  Menu,
  X
} from 'lucide-react';

interface SidebarProps {
  offices: Office[];
  activeOfficeId: string;
  activeSystemId: string;
  onSelectSystem: (officeId: string, systemId: string) => void;
}

export default function Sidebar({
  offices,
  activeOfficeId,
  activeSystemId,
  onSelectSystem
}: SidebarProps) {
  const [expandedOffices, setExpandedOffices] = useState<Record<string, boolean>>({
    osds: true,
    commissioner: true
  });
  const [isOpen, setIsOpen] = useState(false); // Mobile toggle state

  const toggleOffice = (id: string) => {
    setExpandedOffices(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const getStatusDot = (status: System['status']) => {
    switch (status) {
      case 'online':
        return <span className="relative flex h-2 w-2 mr-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span></span>;
      case 'syncing':
        return <span className="relative flex h-2 w-2 mr-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span></span>;
      case 'offline':
      default:
        return <span className="relative flex h-2 w-2 mr-2"><span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span></span>;
    }
  };

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed top-4 left-4 z-50 p-2.5 rounded-lg bg-white shadow-md shadow-zinc-200/50 text-zinc-600 hover:text-zinc-900 md:hidden hover:bg-zinc-55 transition-all focus:outline-none"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Sidebar Backdrop (Mobile Only) */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-zinc-900/40 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 w-64 shadow-xl shadow-zinc-150/40 bg-white flex flex-col justify-between 
        transition-transform duration-300 ease-in-out md:static md:translate-x-0
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div>
          {/* Logo Section */}
          <div className="h-16 px-6 flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <Network className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-zinc-950 flex items-center gap-1.5">
                Dash<span className="text-indigo-600">Bordz</span>
              </h1>
              <p className="text-[10px] text-zinc-500 font-medium">Unified Dashboard of Integrated Systems</p>
            </div>
          </div>

          {/* Navigation Section */}
          <div className="p-4 space-y-6 overflow-y-auto max-h-[calc(100vh-12rem)]">
            <div>
              <div className="px-3 mb-3 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider flex items-center justify-between">
                <span>OFFICES & SYSTEMS</span>
                <Activity className="h-3 w-3 text-zinc-500" />
              </div>

              <div className="space-y-2">
                {offices.map((office) => {
                  const isExpanded = expandedOffices[office.id] ?? false;
                  const isOfficeActive = activeOfficeId === office.id;

                  return (
                    <div key={office.id} className="space-y-1">
                      {/* Office Header */}
                      <button
                        onClick={() => toggleOffice(office.id)}
                        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-all hover:bg-zinc-50 ${isOfficeActive
                          ? 'text-indigo-650 font-bold bg-zinc-100/60'
                          : 'text-zinc-600 font-medium hover:text-zinc-900'
                          }`}
                      >
                        <div className="flex items-center gap-2">
                          {isExpanded ? (
                            <FolderOpen className={`h-4 w-4 ${isOfficeActive ? 'text-indigo-650' : 'text-zinc-400'}`} />
                          ) : (
                            <Folder className={`h-4 w-4 ${isOfficeActive ? 'text-indigo-650' : 'text-zinc-400'}`} />
                          )}
                          <span className="truncate">{office.name}</span>
                        </div>
                        {isExpanded ? <ChevronDown className="h-4 w-4 text-zinc-400" /> : <ChevronRight className="h-4 w-4 text-zinc-400" />}
                      </button>

                      {/* Systems List */}
                      {isExpanded && (
                        <div className="pl-6 pr-1 py-1 space-y-1 ml-5">
                          {office.systems.map((system) => {
                            const isSystemActive = activeSystemId === system.id;
                            return (
                              <button
                                key={system.id}
                                onClick={() => {
                                  onSelectSystem(office.id, system.id);
                                  setIsOpen(false); // Close mobile sidebar on select
                                }}
                                className={`w-full flex items-center justify-between px-3 py-1.5 rounded-md text-xs transition-all ${isSystemActive
                                  ? 'bg-indigo-50 text-indigo-600 font-medium'
                                  : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100/40'
                                  }`}
                              >
                                <span className="truncate max-w-[150px]">{system.name}</span>
                                <div className="flex items-center">
                                  {getStatusDot(system.status)}
                                </div>
                              </button>
                            );
                          })}
                          {office.systems.length === 0 && (
                            <span className="block px-3 py-1 text-[11px] text-zinc-600 italic">
                              No systems config
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

      </aside>
    </>
  );
}

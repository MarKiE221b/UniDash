'use client';

import React, { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Office, System } from '../types';
import {
  ChevronDown,
  Network,
  Activity,
  Menu,
  X,
  Folder
} from 'lucide-react';

interface NavbarProps {
  offices: Office[];
  activeOfficeId: string;
  activeSystemId: string;
  onSelectSystem: (officeId: string, systemId: string) => void;
}

export default function Navbar({
  offices,
  activeOfficeId,
  activeSystemId,
  onSelectSystem
}: NavbarProps) {
  const [openOfficeId, setOpenOfficeId] = useState<string | null>(null);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenOfficeId(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const getStatusDot = (status: System['status']) => {
    switch (status) {
      case 'online':
        return (
          <span className="relative flex h-2 w-2 mr-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        );
      case 'syncing':
        return (
          <span className="relative flex h-2 w-2 mr-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
          </span>
        );
      case 'offline':
      default:
        return (
          <span className="relative flex h-2 w-2 mr-2">
            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
          </span>
        );
    }
  };

  const handleSelect = (officeId: string, systemId: string) => {
    onSelectSystem(officeId, systemId);
    setOpenOfficeId(null);
    setIsMobileOpen(false);
  };

  const activeSystem = offices
    .flatMap(o => o.systems)
    .find(s => s.id === activeSystemId);

  return (
    <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md shadow-sm shadow-zinc-100/50">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between" ref={dropdownRef}>
        {/* Brand / Logo */}
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl overflow-hidden relative shadow-md shadow-zinc-150/40">
            <Image
              src="/branding.png"
              alt="Logo"
              fill
              className="object-cover"
              priority
            />
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-bold tracking-tight text-zinc-950">
              Uni<span className="text-indigo-600">Dash</span>
            </h1>
            <p className="hidden md:inline-block text-[10px] text-zinc-400 font-medium border-l border-zinc-200 pl-3">
              Unified Dashboard of Integrated Systems
            </p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-6">
          {offices.map((office) => {
            const isMenuOpen = openOfficeId === office.id;
            const hasActiveSystemInOffice = office.systems.some(s => s.id === activeSystemId);

            return (
              <div key={office.id} className="relative">
                <button
                  onClick={() => setOpenOfficeId(isMenuOpen ? null : office.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition-all hover:bg-zinc-55 cursor-pointer ${hasActiveSystemInOffice
                      ? 'text-indigo-650 font-bold bg-zinc-50'
                      : 'text-zinc-600 hover:text-zinc-900'
                    }`}
                >
                  <Folder className="h-4 w-4 text-zinc-400" />
                  <span>{office.name}</span>
                  <ChevronDown className={`h-4 w-4 text-zinc-400 transition-transform duration-200 ${isMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* Dropdown Menu */}
                {isMenuOpen && (
                  <div className="absolute left-0 mt-1.5 w-64 bg-white/95 backdrop-blur-md rounded-xl shadow-xl border-none p-2 space-y-1 z-50">
                    <div className="px-3 py-1.5 text-[9px] font-bold text-zinc-400 uppercase tracking-wider">
                      Select System
                    </div>
                    {office.systems.map((system) => {
                      const isSystemActive = activeSystemId === system.id;
                      return (
                        <button
                          key={system.id}
                          onClick={() => handleSelect(office.id, system.id)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${isSystemActive
                              ? 'bg-indigo-50 text-indigo-600 font-bold'
                              : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-50'
                            }`}
                        >
                          <span className="truncate max-w-[170px]">{system.name}</span>
                          <span className="flex items-center">
                            {getStatusDot(system.status)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Right Status Indicator */}
        <div className="hidden md:flex items-center gap-3">
          {activeSystem && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-zinc-50 text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
              <Activity className="h-3.5 w-3.5 text-indigo-600" />
              <span>Active: {activeSystem.name}</span>
            </div>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <div className="flex items-center md:hidden">
          <button
            onClick={() => setIsMobileOpen(!isMobileOpen)}
            className="p-2 rounded-lg bg-zinc-50 text-zinc-650 hover:text-zinc-950 transition-all focus:outline-none"
          >
            {isMobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div className="md:hidden w-full bg-white/95 backdrop-blur-md border-t border-zinc-100 p-4 space-y-4 shadow-inner">
          {offices.map((office) => (
            <div key={office.id} className="space-y-1.5">
              <div className="px-3 text-[10px] font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Folder className="h-3 w-3 text-zinc-400" />
                <span>{office.name}</span>
              </div>
              <div className="pl-3 space-y-1">
                {office.systems.map((system) => {
                  const isSystemActive = activeSystemId === system.id;
                  return (
                    <button
                      key={system.id}
                      onClick={() => handleSelect(office.id, system.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-semibold transition-all ${isSystemActive
                          ? 'bg-indigo-50 text-indigo-600 font-bold'
                          : 'text-zinc-500 hover:text-zinc-800 hover:bg-zinc-50'
                        }`}
                    >
                      <span className="truncate">{system.name}</span>
                      <span className="flex items-center">
                        {getStatusDot(system.status)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </header>
  );
}

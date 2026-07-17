'use client';

import React, { useState, useMemo } from 'react';
import { TableData } from '../types';
import { 
  ArrowUpDown, 
  ChevronLeft, 
  ChevronRight, 
  Search,
  Download,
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

interface DataTableProps {
  data: TableData;
  title?: string;
  onExportCsv?: () => void;
}

export default function DataTable({ data, title = "Recent Records", onExportCsv }: DataTableProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 5;

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
    setCurrentPage(1); // reset to first page on sort
  };

  // Filter rows based on search term
  const filteredRows = useMemo(() => {
    if (!searchTerm.trim()) return data.rows;
    const lowerSearch = searchTerm.toLowerCase();
    return data.rows.filter(row => {
      return Object.values(row).some(val => 
        val.toString().toLowerCase().includes(lowerSearch)
      );
    });
  }, [data.rows, searchTerm]);

  // Sort rows based on active field & direction
  const sortedRows = useMemo(() => {
    if (!sortField) return filteredRows;
    
    return [...filteredRows].sort((a, b) => {
      const aVal = a[sortField] ?? '';
      const bVal = b[sortField] ?? '';

      if (typeof aVal === 'number' && typeof bVal === 'number') {
        return sortDirection === 'asc' ? aVal - bVal : bVal - aVal;
      }

      const aStr = aVal.toString().toLowerCase();
      const bStr = bVal.toString().toLowerCase();
      
      if (aStr < bStr) return sortDirection === 'asc' ? -1 : 1;
      if (aStr > bStr) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredRows, sortField, sortDirection]);

  // Paginate sorted rows
  const paginatedRows = useMemo(() => {
    const startIndex = (currentPage - 1) * rowsPerPage;
    return sortedRows.slice(startIndex, startIndex + rowsPerPage);
  }, [sortedRows, currentPage]);

  const totalPages = Math.ceil(sortedRows.length / rowsPerPage) || 1;

  // Reset pagination if search changes
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  return (
    <div className="glass-panel rounded-2xl p-6 w-full flex flex-col relative">
      {/* Header Panel */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
        <div>
          <h3 className="text-sm font-semibold text-zinc-400">{title}</h3>
          <p className="text-[11px] text-zinc-500 mt-0.5">
            Showing {sortedRows.length} total entries
          </p>
        </div>

        {/* Actions (Search + CSV Export) */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          {/* Search Box */}
          <div className="relative flex-1 sm:flex-none">
            <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-zinc-500" />
            </span>
            <input
              type="text"
              placeholder="Search records..."
              value={searchTerm}
              onChange={handleSearchChange}
              className="w-full sm:w-60 pl-9 pr-4 py-1.5 rounded-lg bg-zinc-50 border-0 text-xs text-zinc-900 placeholder-zinc-450 focus:outline-none focus:ring-2 focus:ring-indigo-650/20 transition-all"
            />
          </div>

          {/* Export CSV button */}
          {onExportCsv && (
            <button
              onClick={onExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-900 text-xs text-zinc-300 hover:text-white hover:bg-zinc-800 transition-all font-medium cursor-pointer"
              title="Export Current Table as CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
          )}
        </div>
      </div>

      {/* Table Container */}
      <div className="overflow-x-auto w-full rounded-xl bg-white">
        <table className="min-w-full">
          <thead className="bg-zinc-55">
            <tr>
              {data.headers.map((header) => {
                const isActive = sortField === header;
                return (
                  <th
                    key={header}
                    scope="col"
                    onClick={() => handleSort(header)}
                    className="px-6 py-3.5 text-left text-xs font-semibold text-zinc-650 uppercase tracking-wider cursor-pointer hover:bg-zinc-100/50 transition-colors select-none group"
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{header}</span>
                      <ArrowUpDown className={`h-3 w-3 transition-colors ${
                        isActive ? 'text-indigo-600' : 'text-zinc-400 group-hover:text-zinc-650'
                      }`} />
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-250/20">
            {paginatedRows.map((row, rowIdx) => (
              <tr 
                key={rowIdx} 
                className="hover:bg-zinc-100/30 transition-colors even:bg-zinc-55/10"
              >
                {data.headers.map((header) => {
                  const cellValue = row[header];
                  return (
                    <td 
                      key={header} 
                      className="px-6 py-3.5 text-xs text-zinc-700 whitespace-nowrap font-medium"
                    >
                      {cellValue === 'Completed' || cellValue === 'Released' || cellValue === 'Active' || cellValue === 'Online' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600">
                          {cellValue}
                        </span>
                      ) : cellValue === 'Pending' || cellValue === 'In Progress' || cellValue === 'Ongoing' || cellValue === 'Under Review' || cellValue === 'For Signature' || cellValue === 'Waiting' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600">
                          {cellValue}
                        </span>
                      ) : cellValue === 'Offline' || cellValue === 'Archived' ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-zinc-100 text-zinc-500">
                          {cellValue}
                        </span>
                      ) : (
                        cellValue !== undefined && cellValue !== null ? removeDecimals(cellValue) : '-'
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
            
            {sortedRows.length === 0 && (
              <tr>
                <td 
                  colSpan={data.headers.length} 
                  className="px-6 py-12 text-center text-xs text-zinc-500 italic"
                >
                  <div className="flex flex-col items-center justify-center gap-2">
                    <AlertCircle className="h-6 w-6 text-zinc-650" />
                    <span>No records found matching search query.</span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Panel */}
      {sortedRows.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mt-6">
          <span className="text-[11px] text-zinc-500">
            Showing <span className="font-semibold text-zinc-750">{(currentPage - 1) * rowsPerPage + 1}</span> to{' '}
            <span className="font-semibold text-zinc-750">
              {Math.min(currentPage * rowsPerPage, sortedRows.length)}
            </span>{' '}
            of <span className="font-semibold text-zinc-750">{sortedRows.length}</span> entries
          </span>

          <div className="flex items-center gap-1.5 self-end sm:self-auto">
            <button
              onClick={() => setCurrentPage(1)}
              disabled={currentPage === 1}
              className="p-1.5 rounded-md bg-zinc-100/70 text-zinc-550 disabled:opacity-30 disabled:hover:bg-transparent hover:bg-zinc-200/50 hover:text-zinc-900 transition-colors cursor-pointer"
              title="First Page"
            >
              <ChevronLeft className="h-4 w-4 stroke-[3]" />
            </button>
            <button
              onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-100/70 text-xs text-zinc-655 disabled:opacity-30 disabled:hover:bg-transparent hover:bg-zinc-200/50 hover:text-zinc-900 transition-colors font-semibold cursor-pointer"
            >
              Previous
            </button>
            
            <div className="flex items-center gap-1 px-2">
              <span className="text-xs text-zinc-750 font-bold font-mono">
                {currentPage}
              </span>
              <span className="text-xs text-zinc-400">/</span>
              <span className="text-xs text-zinc-500 font-mono">
                {totalPages}
              </span>
            </div>

            <button
              onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-zinc-100/70 text-xs text-zinc-655 disabled:opacity-30 disabled:hover:bg-transparent hover:bg-zinc-200/50 hover:text-zinc-900 transition-colors font-semibold cursor-pointer"
            >
              Next
            </button>
            <button
              onClick={() => setCurrentPage(totalPages)}
              disabled={currentPage === totalPages}
              className="p-1.5 rounded-md bg-zinc-100/70 text-zinc-555 disabled:opacity-30 disabled:hover:bg-transparent hover:bg-zinc-200/50 hover:text-zinc-900 transition-colors cursor-pointer"
              title="Last Page"
            >
              <ChevronRight className="h-4 w-4 stroke-[3]" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

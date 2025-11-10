import React from 'react';
import type { SingleCalculationResult } from '../types.ts';
import { HistoryIcon } from './icons/HistoryIcon.tsx';
import { TrashIcon } from './icons/TrashIcon.tsx';

interface HistoryDisplayProps {
  history: SingleCalculationResult[];
  onLoadHistoryItem: (item: SingleCalculationResult) => void;
  onClearHistory: () => void;
}

export const HistoryDisplay: React.FC<HistoryDisplayProps> = ({
  history,
  onLoadHistoryItem,
  onClearHistory,
}) => {
  if (history.length === 0) {
    return null;
  }

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-slate-200 animate-fade-in">
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <HistoryIcon />
            Povijest izračuna
        </h2>
        <button
          onClick={onClearHistory}
          className="text-xs text-red-600 hover:underline flex items-center gap-1"
          title="Očisti cijelu povijest"
        >
          <TrashIcon />
          Očisti sve
        </button>
      </div>
      
      <div className="space-y-2 max-h-60 overflow-y-auto pr-2">
        {history.map((item) => (
          <div
            key={item.timestamp}
            className="flex items-center justify-between gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200"
          >
            <div className="overflow-hidden">
                <p className="text-sm font-semibold text-slate-800 truncate" title={item.source}>
                    {item.source}
                </p>
                <p className="text-xs text-slate-500">
                    {item.period} &middot; {new Intl.DateTimeFormat('hr-HR').format(item.timestamp)}
                </p>
            </div>
            <button
              onClick={() => onLoadHistoryItem(item)}
              className="text-sm bg-blue-100 text-blue-700 font-semibold py-1 px-3 rounded-md hover:bg-blue-200 transition-colors flex-shrink-0"
            >
              Prikaži
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
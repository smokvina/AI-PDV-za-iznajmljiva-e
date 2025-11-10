import React, { useRef } from 'react';
import type { FormData } from '../types.ts';
import { CalculatorIcon } from './icons/CalculatorIcon.tsx';
import { UploadIcon } from './icons/UploadIcon.tsx';
import { PdfIcon } from './icons/PdfIcon.tsx';

interface InputFormProps {
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  onCalculate: (data: FormData) => void;
  onAnalyze: (files: File[]) => void;
  isLoading: boolean;
  selectedFiles: File[];
  setSelectedFiles: (files: File[]) => void;
}

export const InputForm: React.FC<InputFormProps> = ({
  formData,
  setFormData,
  onCalculate,
  onAnalyze,
  isLoading,
  selectedFiles,
  setSelectedFiles,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      onAnalyze(Array.from(files));
    }
  };
  
  const handleRemoveFile = (index: number) => {
    const newFiles = [...selectedFiles];
    newFiles.splice(index, 1);
    onAnalyze(newFiles);
  };

  const handleClearFiles = () => {
    if (fileInputRef.current) {
        fileInputRef.current.value = "";
    }
    onAnalyze([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onCalculate(formData);
  };
  
  const triggerFileSelect = () => {
      fileInputRef.current?.click();
  };

  return (
    <div className="bg-white p-6 md:p-8 rounded-2xl shadow-lg border border-slate-200">
      <h2 className="text-2xl font-bold text-slate-800 mb-6">Unos podataka s računa</h2>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label htmlFor="taxBase" className="block text-sm font-medium text-slate-700 mb-1">
            Iznos provizije (Rezervacije) s računa (EUR)
          </label>
          <input
            type="number"
            name="taxBase"
            id="taxBase"
            value={formData.taxBase}
            onChange={handleChange}
            placeholder="npr. 453.31"
            className="w-full px-4 py-2 bg-slate-700 text-white border border-slate-500 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition placeholder-slate-400"
            required
            step="0.01"
          />
          <p className="text-xs text-slate-500 mt-1">
            Unesite samo iznos provizije za rezervacije. Ne uključujte naknadu za naplatu/banku.
          </p>
        </div>

        <div>
          <label htmlFor="oib" className="block text-sm font-medium text-slate-700 mb-1">
            Vaš OIB
          </label>
          <input
            type="text"
            name="oib"
            id="oib"
            value={formData.oib}
            onChange={handleChange}
            placeholder="11-znamenkasti broj"
            className="w-full px-4 py-2 bg-slate-700 text-white border border-slate-500 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition placeholder-slate-400"
            required
            pattern="\d{11}"
            title="OIB mora imati 11 znamenki."
          />
        </div>

        <div>
          <label htmlFor="period" className="block text-sm font-medium text-slate-700 mb-1">
            Obračunsko razdoblje
          </label>
          <input
            type="text"
            name="period"
            id="period"
            value={formData.period}
            onChange={handleChange}
            placeholder="MM/GGGG"
            className="w-full px-4 py-2 bg-slate-700 text-white border border-slate-500 rounded-lg focus:ring-2 focus:ring-blue-400 focus:border-blue-400 transition placeholder-slate-400"
            required
            pattern="(0[1-9]|1[0-2])\/\d{4}"
            title="Format mora biti MM/GGGG, npr. 07/2024."
          />
        </div>

        <div className="space-y-4 pt-2">
            <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white font-semibold py-3 px-4 rounded-lg hover:bg-blue-700 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
            >
                <CalculatorIcon />
                Izračunaj PDV (ručni unos)
            </button>
            <div className="relative flex items-center">
                <div className="flex-grow border-t border-slate-300"></div>
                <span className="flex-shrink mx-4 text-slate-500 text-sm">ILI</span>
                <div className="flex-grow border-t border-slate-300"></div>
            </div>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="application/pdf" className="hidden" multiple />
            <button
                type="button"
                onClick={triggerFileSelect}
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 bg-slate-700 text-white font-semibold py-3 px-4 rounded-lg hover:bg-slate-800 transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed"
            >
                 {isLoading ? (
                    <>
                        <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Analiziram...
                    </>
                ) : (
                    <>
                        <UploadIcon />
                        Analiziraj račune (AI)
                    </>
                )}
            </button>
        </div>
        
        {selectedFiles.length > 0 && (
          <div className="mt-6">
             <div className="flex justify-between items-center mb-2">
                <h3 className="text-sm font-medium text-slate-700">Odabrani dokumenti ({selectedFiles.length}):</h3>
                <button type="button" onClick={handleClearFiles} className="text-xs text-red-600 hover:underline" disabled={isLoading}>Očisti sve</button>
            </div>
            <div className="space-y-2 border border-slate-300 rounded-lg p-2 max-h-48 overflow-y-auto">
                {selectedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between gap-3 bg-slate-50 p-2 rounded-md">
                        <div className="flex items-center gap-2 overflow-hidden">
                            <PdfIcon />
                            <span className="text-sm font-medium text-slate-700 truncate" title={file.name}>{file.name}</span>
                        </div>
                        <button onClick={() => handleRemoveFile(index)} disabled={isLoading} className="text-red-500 rounded-full w-5 h-5 flex items-center justify-center text-lg leading-none hover:bg-red-100 disabled:opacity-50">&times;</button>
                    </div>
                ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
};
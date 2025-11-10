import React, { useState, useCallback, useEffect } from 'react';
import { InputForm } from './components/InputForm.tsx';
import { ResultsDisplay } from './components/ResultsDisplay.tsx';
import { Header } from './components/Header.tsx';
import { HistoryDisplay } from './components/HistoryDisplay.tsx';
import type { FormData, SingleCalculationResult } from './types.ts';
import { analyzeInvoice } from './services/geminiService.ts';

const HISTORY_KEY = 'pdvCalculatorHistory';

const App: React.FC = () => {
  const [formData, setFormData] = useState<FormData>({
    taxBase: '',
    oib: '',
    period: '',
  });
  const [resultsList, setResultsList] = useState<SingleCalculationResult[] | null>(null);
  const [history, setHistory] = useState<SingleCalculationResult[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  useEffect(() => {
    try {
      const storedHistory = localStorage.getItem(HISTORY_KEY);
      if (storedHistory) {
        setHistory(JSON.parse(storedHistory));
      }
    } catch (err) {
      console.error("Failed to load history from localStorage", err);
    }
  }, []);
  
  const updateHistory = (newResults: SingleCalculationResult[]) => {
      setHistory(prevHistory => {
          const updatedHistory = [...newResults, ...prevHistory];
          // Limit history size to prevent excessive localStorage usage
          if (updatedHistory.length > 50) {
              updatedHistory.splice(50);
          }
          try {
             localStorage.setItem(HISTORY_KEY, JSON.stringify(updatedHistory));
          } catch (err) {
              console.error("Failed to save history to localStorage", err);
          }
          return updatedHistory;
      });
  };

  const handleManualCalculate = useCallback((data: FormData) => {
      setError('');

      const taxBase = parseFloat(data.taxBase);

      if (isNaN(taxBase) || taxBase <= 0 || !data.oib.match(/^\d{11}$/) || !data.period.match(/^(0[1-9]|1[0-2])\/\d{4}$/)) {
        setError('Podaci za ručni unos nisu ispravni. Provjerite jesu li svi podaci valjani.');
        setResultsList(null);
        return;
      }

      const calculatedVat = taxBase * 0.25;
      const totalCost = taxBase + calculatedVat;
      
      const singleResult: SingleCalculationResult = {
        source: 'Ručni unos',
        taxBase: taxBase,
        vatAmount: calculatedVat,
        totalCost: totalCost,
        oib: data.oib,
        period: data.period,
        timestamp: Date.now(),
      };
      
      const newResults = [singleResult];
      setResultsList(newResults);
      updateHistory(newResults);

  }, []);
  
  const handleAnalyze = useCallback(async (files: File[]) => {
    setSelectedFiles(files);
    if (files.length === 0) {
        setResultsList(null);
        setError('');
        return;
    }
    
    setIsLoading(true);
    setError('');
    setResultsList(null);

    try {
        const analysisPromises = files.map(file => {
            return new Promise<{ fileName: string, base64Data: string, mimeType: string }>((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => {
                    const fileUrl = reader.result as string;
                    const base64Data = fileUrl.split(',')[1];
                    if (!base64Data) {
                        reject(new Error(`Nije moguće pročitati datoteku: ${file.name}`));
                    }
                    resolve({ fileName: file.name, base64Data, mimeType: file.type });
                };
                reader.onerror = (error) => reject(error);
            }).then(({ fileName, base64Data, mimeType }) => {
                return analyzeInvoice(base64Data, mimeType).then(data => ({ fileName, data }));
            });
        });

        const analysisResults = await Promise.all(analysisPromises);
        
        const results: SingleCalculationResult[] = [];
        const failedFiles: string[] = [];

        analysisResults.forEach(res => {
            const { fileName, data } = res;
            if (data.taxBase && data.oib && data.period) {
                const taxBase = data.taxBase;
                const vatAmount = taxBase * 0.25;
                const totalCost = taxBase + vatAmount;
                results.push({
                    source: fileName,
                    taxBase,
                    vatAmount,
                    totalCost,
                    oib: data.oib,
                    period: data.period,
                    timestamp: Date.now(),
                });
            } else {
                failedFiles.push(fileName);
            }
        });

        if (results.length === 0) {
            throw new Error("AI nije uspio izvući podatke ni iz jednog računa.");
        }
        
        if (failedFiles.length > 0) {
             setError(`AI je uspješno obradio ${results.length} račun(a). Obrada nije uspjela za: ${failedFiles.join(', ')}.`);
        }

        setResultsList(results);
        updateHistory(results);

    } catch (err: any) {
        console.error(err);
        setError(err.message || 'Došlo je do pogreške prilikom analize računa.');
        setSelectedFiles([]);
    } finally {
        setIsLoading(false);
    }
  }, []);

  const handleLoadFromHistory = (item: SingleCalculationResult) => {
    setResultsList([item]);
    setError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  
  const handleClearHistory = () => {
      try {
        localStorage.removeItem(HISTORY_KEY);
        setHistory([]);
      } catch (err) {
          console.error("Failed to clear history from localStorage", err);
      }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans">
      <main className="container mx-auto px-4 py-8 md:py-12">
        <Header />
        <div className="max-w-4xl mx-auto mt-8 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
          <div className="space-y-8">
            <InputForm
              formData={formData}
              setFormData={setFormData}
              onCalculate={handleManualCalculate}
              onAnalyze={handleAnalyze}
              isLoading={isLoading}
              selectedFiles={selectedFiles}
              setSelectedFiles={setSelectedFiles}
            />
            <HistoryDisplay
              history={history}
              onLoadHistoryItem={handleLoadFromHistory}
              onClearHistory={handleClearHistory}
            />
          </div>

          <div className="space-y-6">
            {error && (
              <div className="bg-red-100 border-l-4 border-red-500 text-red-700 p-4 rounded-md" role="alert">
                <p className="font-bold">Greška</p>
                <p>{error}</p>
              </div>
            )}
            
            {resultsList && <ResultsDisplay resultsList={resultsList} />}

             {!resultsList && !isLoading && !error && (
                <div className="bg-blue-100 border-l-4 border-blue-500 text-blue-700 p-4 rounded-md">
                    <p className="font-bold">Dobrodošli!</p>
                    <p>Unesite podatke s računa ili prenesite jedan ili više PDF računa za automatsku analizu i izračun.</p>
                </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
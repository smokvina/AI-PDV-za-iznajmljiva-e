import React from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import type { SingleCalculationResult } from '../types.ts';
import { InfoIcon } from './icons/InfoIcon.tsx';
import { DownloadIcon } from './icons/DownloadIcon.tsx';
import { WarningIcon } from './icons/WarningIcon.tsx';
import { PrintIcon } from './icons/PrintIcon.tsx';

interface ResultsDisplayProps {
  resultsList: SingleCalculationResult[];
}

const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('hr-HR', { style: 'currency', currency: 'EUR' }).format(value);
};

const ResultCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
    <div className="bg-white p-6 rounded-2xl shadow-lg border border-slate-200">
        <h3 className="text-xl font-bold text-slate-800 mb-4">{title}</h3>
        {children}
    </div>
);

const drawResultToPdf = (doc: jsPDF, result: SingleCalculationResult) => {
    let y = 20;
    const pageHeight = doc.internal.pageSize.height || doc.internal.pageSize.getHeight();
    const checkPageBreak = (heightNeeded: number) => {
        if (y + heightNeeded > pageHeight - 20) {
            doc.addPage();
            y = 20;
        }
    };

    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('AI Porezni Asistent - Izracun PDV-a', 105, y, { align: 'center' });
    y += 15;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text(`Izvor: ${result.source}`, 105, y, { align: 'center' });
    doc.text(`Obracunsko razdoblje: ${result.period}`, 105, y + 5, { align: 'center' });
    doc.text(`OIB: ${result.oib}`, 105, y + 10, { align: 'center' });
    y += 25;

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Sazetak Izracuna PDV-a', 14, y);
    y += 5;

    (doc as any).autoTable({
        startY: y,
        theme: 'grid',
        head: [['Stavka', 'Iznos']],
        body: [
            ['Porezna osnovica', `${formatCurrency(result.taxBase)}`],
            ['Obracunati PDV (25%)', `${formatCurrency(result.vatAmount)}`],
            [{ content: 'Ukupni trosak', styles: { fontStyle: 'bold' } }, { content: `${formatCurrency(result.totalCost)}`, styles: { fontStyle: 'bold' } }],
        ],
        didDrawPage: (data: any) => { y = data.cursor?.y || y; }
    });
    y = (doc as any).autoTable.previous.finalY + 15;

    checkPageBreak(70);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text(`Upute za e-Poreznu (${result.period})`, 14, y);
    y += 10;
    
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('A) Obrazac PDV', 14, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.text(`- Redak II. 10 (Porezna osnovica): Unesite ${result.taxBase.toFixed(2)}`, 20, y);
    y += 7;
    doc.text(`- Redak II. 10 (Iznos PDV-a): Unesite ${result.vatAmount.toFixed(2)}`, 20, y);
    y += 7;
    doc.text(`- Redak IV. (Obveza PDV-a za uplatu): Unesite ${result.vatAmount.toFixed(2)}`, 20, y);
    y += 12;
    
    checkPageBreak(70);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('B) Obrazac PDV-S', 14, y);
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.text("Popunite jedan redak u tablici 'III. Podaci o primljenim uslugama' sa sljedecim vrijednostima:", 14, y);
    y += 7;
    doc.text("- Stupac 2 (Zemlja clanica isporucitelja): NL", 20, y);
    y += 7;
    doc.text("- Ime isporucitelja: Booking.com B.V.", 20, y);
    y += 7;
    doc.text("- Stupac 3 (PDV ID isporucitelja): 805734958B01", 20, y);
    y += 7;
    doc.text(`- Stupac 4 (Vrijednost primljenih usluga): Unesite ${result.taxBase.toFixed(2)} EUR`, 20, y);
    y += 15;

    checkPageBreak(50);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Podaci za Uplatu PDV-a', 14, y);
    y += 5;

    (doc as any).autoTable({
        startY: y,
        theme: 'grid',
        head: [['Opis', 'Vrijednost']],
        body: [
            ['Iznos za uplatu', `${formatCurrency(result.vatAmount)}`],
            ['IBAN primatelja', 'HR1210010051863000160'],
            ['Model i Poziv na broj', `HR68 1201-${result.oib}`],
        ],
        didDrawPage: (data: any) => { y = data.cursor?.y || y; }
    });
    
    y = (doc as any).autoTable.previous.finalY + 10;
    
    checkPageBreak(10);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.text('Rok za uplatu je do kraja tekuceg mjeseca za prethodno obracunsko razdoblje.', 14, y);
}


export const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ resultsList }) => {
    
  const handleExportSinglePDF = (result: SingleCalculationResult) => {
    const doc = new jsPDF();
    drawResultToPdf(doc, result);
    const safeFileName = result.source.replace(/[^a-z0-9]/gi, '_').toLowerCase();
    doc.save(`PDV_Izracun_${safeFileName}_${result.period.replace('/', '-')}.pdf`);
  };
    
  const handlePrintAllToOneFile = () => {
    const doc = new jsPDF();
    resultsList.forEach((result, index) => {
        if (index > 0) {
            doc.addPage();
        }
        drawResultToPdf(doc, result);
    });
    doc.save(`PDV_Izracun_SVI_RAČUNI_${new Date().toISOString().split('T')[0]}.pdf`);
  };
    
  return (
    <div className="space-y-8 animate-fade-in">
        {resultsList.length > 1 && (
            <div className="bg-white p-4 rounded-2xl shadow-lg border border-slate-200 flex flex-col sm:flex-row justify-center items-center gap-4">
                <button
                    onClick={handlePrintAllToOneFile}
                    className="inline-flex items-center gap-2 bg-purple-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-purple-700 transition-colors shadow-sm w-full sm:w-auto"
                >
                    <PrintIcon />
                    Preuzmi sve (jedan PDF)
                </button>
            </div>
        )}
      {resultsList.map((result, index) => (
        <div key={index} className="border-2 border-slate-200 rounded-3xl p-1 md:p-2 space-y-6 bg-white shadow-md transition-all duration-300 hover:shadow-xl hover:border-blue-300">
           <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-100 p-4 rounded-2xl gap-3">
                <h2 className="text-xl font-bold text-slate-800 truncate" title={result.source}>
                    Rezultati za: <span className="text-blue-600 font-mono">{result.source}</span>
                </h2>
                <button
                    onClick={() => handleExportSinglePDF(result)}
                    className="inline-flex items-center gap-2 bg-green-600 text-white font-semibold py-2 px-4 rounded-lg hover:bg-green-700 transition-colors shadow-sm flex-shrink-0"
                >
                    <DownloadIcon />
                    Preuzmi PDF
                </button>
            </div>

            <div className="px-2 md:px-4 pb-2 md:pb-4 space-y-6">
                <ResultCard title="Sažetak Izračuna PDV-a">
                    <table className="w-full text-left">
                        <tbody>
                            <tr className="border-b border-slate-200">
                                <td className="py-2 text-slate-600">Porezna osnovica</td>
                                <td className="py-2 text-right font-medium">{formatCurrency(result.taxBase)}</td>
                            </tr>
                            <tr className="border-b border-slate-200">
                                <td className="py-2 text-slate-600">Obračunati PDV (25%)</td>
                                <td className="py-2 text-right font-medium text-red-600">{formatCurrency(result.vatAmount)}</td>
                            </tr>
                            <tr>
                                <td className="py-2 font-bold text-slate-800">Ukupni trošak</td>
                                <td className="py-2 text-right font-bold text-slate-800">{formatCurrency(result.totalCost)}</td>
                            </tr>
                        </tbody>
                    </table>
                </ResultCard>

                <ResultCard title={`Upute za e-Poreznu (${result.period})`}>
                    <div className="space-y-6">
                        <div>
                            <h4 className="font-semibold text-slate-700">A) Obrazac PDV</h4>
                            <ul className="list-disc list-inside mt-2 space-y-1 text-slate-600">
                                <li><span className="font-semibold">Redak II. 10 (Porezna osnovica):</span> Unesite <code className="bg-slate-100 text-slate-800 px-2 py-1 rounded">{result.taxBase.toFixed(2)}</code></li>
                                <li><span className="font-semibold">Redak II. 10 (Iznos PDV-a):</span> Unesite <code className="bg-slate-100 text-slate-800 px-2 py-1 rounded">{result.vatAmount.toFixed(2)}</code></li>
                                <li><span className="font-semibold">Redak IV. (Obveza PDV-a za uplatu):</span> Unesite <code className="bg-slate-100 text-slate-800 px-2 py-1 rounded">{result.vatAmount.toFixed(2)}</code></li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-700">B) Obrazac PDV-S</h4>
                            <p className="text-sm text-slate-500 mt-1">U tablici 'III. Podaci o primljenim uslugama' popunite jedan redak sa sljedećim podacima:</p>
                            <div className="mt-3 space-y-2 text-sm">
                                <div className="flex justify-between items-center p-2 rounded-md bg-slate-50">
                                    <span className="text-slate-600">Zemlja članica isporučitelja (Stupac 2):</span>
                                    <code className="font-medium text-slate-800 text-base">NL</code>
                                </div>
                                <div className="flex justify-between items-center p-2 rounded-md bg-slate-50">
                                    <span className="text-slate-600">Ime isporučitelja (ako polje postoji):</span>
                                    <code className="font-medium text-slate-800 text-base">Booking.com B.V.</code>
                                </div>
                                <div className="flex flex-col p-2 rounded-md bg-slate-50">
                                    <div className="flex justify-between items-center">
                                        <span className="text-slate-600">PDV ID isporučitelja (Stupac 3):</span>
                                        <code className="font-medium text-slate-800 text-base">805734958B01</code>
                                    </div>
                                    <div className="mt-2 flex items-start gap-2 text-xs text-amber-800 bg-amber-100 p-2 rounded-md border border-amber-200">
                                        <WarningIcon />
                                        <span><b>Važno:</b> Prikazani PDV ID je najčešći, ali uvijek ga provjerite na svom računu. Ako se razlikuje, unesite PDV ID koji je naveden na vašem računu.</span>
                                    </div>
                                </div>
                                <div className="flex justify-between items-center p-2 rounded-md bg-slate-50">
                                    <span className="text-slate-600">Vrijednost usluga u EUR (Stupac 4):</span>
                                    <code className="font-medium text-slate-800 text-base">{result.taxBase.toFixed(2)}</code>
                                </div>
                            </div>
                        </div>
                    </div>
                </ResultCard>

                <ResultCard title="Podaci za Uplatu PDV-a">
                    <div className="space-y-3">
                        <div className="flex justify-between items-center">
                            <span className="text-slate-600">Iznos za uplatu:</span>
                            <span className="font-bold text-lg text-red-600">{formatCurrency(result.vatAmount)}</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm text-slate-600">IBAN primatelja:</span>
                            <span className="font-mono text-slate-800">HR1210010051863000160</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="text-sm text-slate-600">Model i Poziv na broj:</span>
                            <span className="font-mono text-slate-800">HR68 1201-{result.oib}</span>
                        </div>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-200 flex items-start gap-2 text-sm text-slate-500">
                        <InfoIcon />
                        <span>Rok za uplatu je do kraja tekućeg mjeseca za prethodno obračunsko razdoblje.</span>
                    </div>
                </ResultCard>
            </div>
        </div>
      ))}
    </div>
  );
};

import React, { useState, useMemo } from 'react';
import { ReportData } from '../types';
import { getPhFromTemp, getTheoreticalSlope } from '../constants';

interface HistoryViewProps {
  history: ReportData[];
  onClose: () => void;
  onView: (report: ReportData) => void;
}

type FilterStatus = 'todos' | 'conforme' | 'não conforme';

const HistoryView: React.FC<HistoryViewProps> = ({ history, onClose, onView }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('todos');

  const calculateVerifSlope = (report: ReportData) => {
    const vTemp = report.verification.temperature;
    const vPh = getPhFromTemp(vTemp);
    const vTheoreticalSlope = getTheoreticalSlope(vTemp);
    const vPhSpan = Math.abs(vPh.ph10 - vPh.ph7);
    const vActualMvSpan = Math.abs(report.verification.mV7 - report.verification.mV10);
    return vPhSpan === 0 ? 0 : (vActualMvSpan / (vPhSpan * vTheoreticalSlope)) * 100;
  };

  const filteredHistory = useMemo(() => {
    return history
      .filter(report => {
        const matchesSearch = 
          report.equipment.tagAit.toLowerCase().includes(searchTerm.toLowerCase()) ||
          report.equipment.tagEquipment.toLowerCase().includes(searchTerm.toLowerCase()) ||
          report.responsible.name.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = 
          filterStatus === 'todos' || 
          report.status.toLowerCase() === filterStatus;

        return matchesSearch && matchesStatus;
      })
      .sort((a, b) => new Date(b.savedAt || 0).getTime() - new Date(a.savedAt || 0).getTime());
  }, [history, searchTerm, filterStatus]);

  const exportToExcel = () => {
    // Header definition for technical Excel report
    const headers = [
      'ID',
      'Data de Gravacao',
      'Ativo (TAG AIT)',
      'TAG Equipamento',
      'Tecnico Responsavel',
      'Setor',
      'Motivo da Intervencao',
      'Troca de Sensor',
      'Status Final',
      'Temp Verificacao (C)',
      'Slope Verificacao (%)',
      'Erro pH7 Verif (%)',
      'Erro pH10 Verif (%)',
      'Ajuste Realizado',
      'Slope Calibracao (%)',
      'Erro pH7 Calib (%)',
      'Erro pH10 Calib (%)',
      'Observacoes'
    ];

    const rows = filteredHistory.map(report => {
      const vSlope = calculateVerifSlope(report);
      return [
        report.id,
        new Date(report.savedAt || '').toLocaleString('pt-BR'),
        report.equipment.tagAit,
        report.equipment.tagEquipment || 'N/A',
        report.responsible.name,
        report.responsible.sector,
        report.equipment.motive,
        report.equipment.electrodeReplacement ? 'SIM' : 'NAO',
        report.status.toUpperCase(),
        report.verification.temperature.toString().replace('.', ','),
        vSlope.toFixed(2).replace('.', ','),
        report.verification.error7.toFixed(2).replace('.', ','),
        report.verification.error10.toFixed(2).replace('.', ','),
        report.calibrationSkipped ? 'NAO (Sensor Estavel)' : 'SIM',
        report.calibrationSkipped ? 'N/A' : report.calibration.slope.toFixed(2).replace('.', ','),
        report.calibrationSkipped ? 'N/A' : report.calibration.error7.toFixed(2).replace('.', ','),
        report.calibrationSkipped ? 'N/A' : report.calibration.error10.toFixed(2).replace('.', ','),
        (report.observations || '').replace(/\n/g, ' ').replace(/;/g, ',')
      ].join(';'); // Semicolon is standard for Excel in PT-BR regions
    });

    // Add Byte Order Mark (BOM) for UTF-8 compatibility with Excel
    const csvContent = "\uFEFF" + [headers.join(';'), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `historico_ph_calib_anglo_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-[#0d161e] flex flex-col no-print animate-fadeIn">
      {/* Header Panel */}
      <div className="bg-[#121d28] text-white p-5 flex flex-col gap-4 shadow-2xl border-b border-white/10">
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-[#FFCD00] rounded-2xl flex items-center justify-center text-[#121d28] shadow-[0_0_20px_rgba(255,205,0,0.2)]">
              <i className="fas fa-server text-xl"></i>
            </div>
            <div>
              <h2 className="text-sm font-black uppercase tracking-[0.2em]">Data Warehouse</h2>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                <p className="text-[9px] text-gray-400 font-bold uppercase tracking-widest">Sincronizado • {history.length} Registros</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {history.length > 0 && (
              <button 
                onClick={exportToExcel}
                className="flex bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase items-center gap-2 transition-all border border-emerald-400/20 active:scale-95 shadow-[0_4px_15px_rgba(16,185,129,0.2)]"
              >
                <i className="fas fa-file-excel"></i> Exportar Excel
              </button>
            )}
            <button onClick={onClose} className="w-11 h-11 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 transition-all active:scale-90">
              <i className="fas fa-times"></i>
            </button>
          </div>
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <i className="fas fa-search absolute left-5 top-1/2 -translate-y-1/2 text-gray-500 text-xs"></i>
            <input 
              type="text" 
              placeholder="Localizar TAG, Ativo ou Técnico..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 py-3.5 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-[#FFCD00]/20 focus:border-[#FFCD00]/30 transition-all placeholder:text-gray-600"
            />
          </div>
          <div className="flex bg-white/5 p-1 rounded-2xl border border-white/10">
            {(['todos', 'conforme', 'não conforme'] as FilterStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => setFilterStatus(status)}
                className={`px-4 py-2.5 rounded-xl text-[9px] font-black uppercase transition-all whitespace-nowrap ${filterStatus === status ? 'bg-[#FFCD00] text-[#121d28] shadow-lg' : 'text-gray-400 hover:text-white'}`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6">
        <div className="max-w-3xl mx-auto">
          {filteredHistory.length === 0 ? (
            <div className="py-24 text-center">
              <div className="w-24 h-24 bg-white/5 rounded-[2.5rem] flex items-center justify-center mx-auto mb-8 border border-white/10">
                <i className="fas fa-folder-open text-4xl text-gray-700"></i>
              </div>
              <h3 className="text-gray-500 font-black uppercase text-xs tracking-[0.3em]">Nenhum Dado Localizado</h3>
              <p className="text-[10px] text-gray-600 mt-3 font-bold uppercase max-w-[200px] mx-auto leading-relaxed">Refine sua pesquisa ou inicie um novo ciclo de calibração</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredHistory.map((report) => {
                const vSlope = calculateVerifSlope(report);
                const isConforme = report.status === 'Conforme';
                
                return (
                  <div 
                    key={report.id} 
                    onClick={() => onView(report)}
                    className="group bg-[#121d28] rounded-[2.2rem] border border-white/10 hover:border-[#FFCD00]/40 transition-all duration-500 cursor-pointer overflow-hidden shadow-sm hover:shadow-[0_20px_40px_rgba(0,0,0,0.4)]"
                  >
                    <div className="p-6 relative">
                      {/* Gradient Accent */}
                      <div className={`absolute left-0 top-0 bottom-0 w-2 transition-all group-hover:w-3 ${isConforme ? 'bg-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.3)]' : 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.3)]'}`}></div>

                      <div className="flex flex-col gap-6 pl-2">
                        {/* Header: TAG & Status */}
                        <div className="flex justify-between items-start">
                          <div className="flex gap-4 items-center">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-inner border transition-all group-hover:rotate-3 ${isConforme ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
                              <i className={isConforme ? 'fas fa-shield-check' : 'fas fa-shield-exclamation'}></i>
                            </div>
                            <div className="space-y-1">
                              <h3 className="text-lg font-black text-white uppercase tracking-tighter leading-none">{report.equipment.tagAit}</h3>
                              <div className="flex items-center gap-3">
                                <span className="px-2 py-0.5 bg-white/5 rounded-lg text-[8px] font-black text-[#FFCD00] uppercase tracking-widest border border-white/5">
                                  {report.equipment.tagEquipment || 'TAG N/A'}
                                </span>
                                <span className="text-[9px] text-gray-500 font-black uppercase">{new Date(report.savedAt || '').toLocaleDateString('pt-BR')}</span>
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <span className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isConforme ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}`}>
                              {report.status}
                            </span>
                            {report.calibrationSkipped && (
                              <div className="mt-2 text-[8px] font-black text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-1 rounded-lg inline-block uppercase tracking-widest">Procedimento Omitido</div>
                            )}
                          </div>
                        </div>

                        {/* Middle: Technical KPI Grid */}
                        <div className="grid grid-cols-4 gap-2">
                          {[
                            { label: 'Slope found', val: `${vSlope.toFixed(1)}%`, highlight: vSlope >= 90 && vSlope <= 110 },
                            { label: 'Err pH 7', val: `${report.verification.error7.toFixed(2)}%`, highlight: Math.abs(report.verification.error7) <= 2 },
                            { label: 'Err pH 10', val: `${report.verification.error10.toFixed(2)}%`, highlight: Math.abs(report.verification.error10) <= 2 },
                            { label: 'Temp', val: `${report.verification.temperature}°C`, highlight: true, icon: 'fa-thermometer-half' }
                          ].map((kpi, idx) => (
                            <div key={idx} className="bg-white/[0.03] p-3 rounded-2xl border border-white/[0.05] transition-all group-hover:bg-white/[0.06] group-hover:border-white/[0.1]">
                              <span className="block text-[7px] font-black text-gray-500 uppercase tracking-widest mb-1.5">{kpi.label}</span>
                              <div className="flex items-center gap-1.5">
                                {kpi.icon && <i className={`fas ${kpi.icon} text-[8px] text-[#FFCD00]`}></i>}
                                <span className={`text-xs font-black ${kpi.highlight ? 'text-white' : 'text-red-400'}`}>
                                  {kpi.val}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Bottom: Meta Info & CTAs */}
                        <div className="flex items-center justify-between pt-4 border-t border-white/[0.05]">
                          <div className="flex items-center gap-3">
                            <div className="flex -space-x-2">
                               <div className="w-6 h-6 rounded-full bg-blue-500/20 flex items-center justify-center text-[10px] text-blue-400 border border-[#121d28]">
                                 <i className="fas fa-microscope"></i>
                               </div>
                               <div className="w-6 h-6 rounded-full bg-[#FFCD00]/20 flex items-center justify-center text-[10px] text-[#FFCD00] border border-[#121d28]">
                                 <i className="fas fa-id-badge"></i>
                               </div>
                            </div>
                            <span className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{report.responsible.name}</span>
                          </div>
                          
                          <div className="flex items-center gap-4">
                             <div className="hidden sm:flex items-center gap-2">
                               <span className="text-[8px] font-mono text-gray-600">ID {report.id.slice(0, 8)}</span>
                               <i className="fas fa-barcode text-gray-700 text-xs"></i>
                             </div>
                             <div className="text-[#FFCD00] text-xs opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all">
                               <i className="fas fa-arrow-right"></i>
                             </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Footer / Tech Note */}
      <div className="p-4 bg-[#121d28] border-t border-white/10 text-center flex items-center justify-center gap-4 no-print">
        <div className="flex items-center gap-2">
           <i className="fas fa-fingerprint text-[#FFCD00] text-[10px]"></i>
           <span className="text-[8px] font-black text-gray-500 uppercase tracking-[0.2em]">Selo de Autenticidade Anglo American Digital</span>
        </div>
      </div>
    </div>
  );
};

export default HistoryView;

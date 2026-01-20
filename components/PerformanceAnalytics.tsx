
import React, { useState, useMemo } from 'react';
import { ReportData } from '../types';

interface PerformanceAnalyticsProps {
  history: ReportData[];
  onClose: () => void;
}

const PerformanceAnalytics: React.FC<PerformanceAnalyticsProps> = ({ history, onClose }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedPointIndex, setSelectedPointIndex] = useState<number | null>(null);

  const uniqueTags = useMemo(() => {
    const tags = history.map(h => h.equipment.tagAit);
    return Array.from(new Set(tags)).sort();
  }, [history]);

  const [selectedTag, setSelectedTag] = useState(uniqueTags[0] || '');
  const [selectedPhPoint, setSelectedPhPoint] = useState<'7' | '10'>('7');

  const analyticsData = useMemo(() => {
    if (!selectedTag) return [];
    
    // Get last 8 for this tag for better trend analysis
    return history
      .filter(h => h.equipment.tagAit === selectedTag)
      .sort((a, b) => new Date(b.savedAt || 0).getTime() - new Date(a.savedAt || 0).getTime())
      .slice(0, 8)
      .reverse(); 
  }, [history, selectedTag]);

  // Chart Constants
  const chartHeight = 220;
  const chartWidth = isExpanded ? window.innerWidth - 80 : 340;
  const paddingX = 30;
  const paddingY = 40;
  const maxError = 5; // Scaling from -5% to +5%

  const getY = (errorValue: number) => {
    const clampedError = Math.min(maxError, Math.max(-maxError, errorValue));
    const usableHeight = chartHeight - (2 * paddingY);
    // 0% is at middle of usable height
    return paddingY + (usableHeight / 2) - (clampedError / maxError * (usableHeight / 2));
  };

  const getX = (index: number) => {
    if (analyticsData.length <= 1) return chartWidth / 2;
    return paddingX + (index * (chartWidth - 2 * paddingX) / (analyticsData.length - 1));
  };

  const renderChart = () => {
    if (analyticsData.length === 0) return null;

    const points = analyticsData.map((data, idx) => {
      const initialError = selectedPhPoint === '7' ? data.verification.error7 : data.verification.error10;
      const finalError = data.calibrationSkipped 
        ? initialError 
        : (selectedPhPoint === '7' ? data.calibration.error7 : data.calibration.error10);

      return { 
        x: getX(idx), 
        yInit: getY(initialError), 
        yFinal: getY(finalError),
        initVal: initialError,
        finalVal: finalError,
        date: data.equipment.calibrationDate,
        id: data.id
      };
    });

    let initialPath = "";
    let finalPath = "";
    points.forEach((p, idx) => {
      if (idx === 0) {
        initialPath = `M ${p.x} ${p.yInit}`;
        finalPath = `M ${p.x} ${p.yFinal}`;
      } else {
        initialPath += ` L ${p.x} ${p.yInit}`;
        finalPath += ` L ${p.x} ${p.yFinal}`;
      }
    });

    return (
      <svg 
        viewBox={`0 0 ${chartWidth} ${chartHeight}`} 
        className="w-full h-auto drop-shadow-2xl"
        preserveAspectRatio="none"
      >
        {/* Shaded Zones */}
        {/* Critical Top Zone (> 2%) */}
        <rect x="0" y="0" width={chartWidth} height={getY(2)} fill="#ef4444" fillOpacity="0.05" />
        {/* Safe Zone (± 2%) */}
        <rect x="0" y={getY(2)} width={chartWidth} height={getY(-2) - getY(2)} fill="#10b981" fillOpacity="0.08" />
        {/* Critical Bottom Zone (< -2%) */}
        <rect x="0" y={getY(-2)} width={chartWidth} height={chartHeight - getY(-2)} fill="#ef4444" fillOpacity="0.05" />

        {/* Horizontal Grid Lines */}
        {[-4, -2, 0, 2, 4].map(tick => (
          <g key={tick}>
            <line 
              x1="0" y1={getY(tick)} x2={chartWidth} y2={getY(tick)} 
              stroke="white" strokeWidth={tick === 0 ? "1" : "0.5"} 
              opacity={tick === 0 ? "0.3" : "0.1"} 
              strokeDasharray={tick === 0 ? "" : "4 4"}
            />
            <text x="5" y={getY(tick) - 4} fontSize="8" fill="white" opacity="0.4" fontWeight="bold">
              {tick > 0 ? '+' : ''}{tick}%
            </text>
          </g>
        ))}

        {/* Tolerance Markers Labels */}
        <text x={chartWidth - 5} y={getY(2) - 5} textAnchor="end" fontSize="7" fill="#10b981" fontWeight="900" opacity="0.6">LIMITE SUPERIOR (+2%)</text>
        <text x={chartWidth - 5} y={getY(-2) + 12} textAnchor="end" fontSize="7" fill="#ef4444" fontWeight="900" opacity="0.6">LIMITE INFERIOR (-2%)</text>

        {/* Paths */}
        <path d={initialPath} fill="none" stroke="#0ea5e9" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="animate-fadeIn" />
        <path d={finalPath} fill="none" stroke="#FFCD00" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="animate-fadeIn" />

        {/* Data Points */}
        {points.map((p, idx) => (
          <g key={idx} onClick={() => setSelectedPointIndex(idx)} className="cursor-pointer group">
            {/* Interaction area */}
            <rect x={p.x - 15} y="0" width="30" height={chartHeight} fill="transparent" />
            
            {/* Vertical Marker Line on Selection */}
            {selectedPointIndex === idx && (
              <line x1={p.x} y1="0" x2={p.x} y2={chartHeight} stroke="#FFCD00" strokeWidth="1" strokeDasharray="2 2" />
            )}

            {/* Verification Point */}
            <circle cx={p.x} cy={p.yInit} r={selectedPointIndex === idx ? "6" : "4"} fill="#121d28" stroke="#0ea5e9" strokeWidth="2" className="transition-all" />
            
            {/* Calibration Point */}
            <circle cx={p.x} cy={p.yFinal} r={selectedPointIndex === idx ? "6" : "4"} fill="#121d28" stroke="#FFCD00" strokeWidth="2" className="transition-all" />

            {/* X-Axis Dates */}
            <text x={p.x} y={chartHeight - 10} fontSize="8" textAnchor="middle" fill="white" opacity={selectedPointIndex === idx ? "1" : "0.4"} fontWeight="bold">
              {p.date.split('-').reverse().slice(0, 2).join('/')}
            </text>
          </g>
        ))}
      </svg>
    );
  };

  const selectedData = selectedPointIndex !== null ? analyticsData[selectedPointIndex] : null;

  return (
    <div className={`fixed inset-0 z-[200] bg-[#121d28] flex flex-col no-print animate-fadeIn transition-all ${isExpanded ? 'p-0' : ''}`}>
      {/* Header */}
      <div className={`p-5 flex justify-between items-center border-b border-white/10 bg-[#0d161e] ${isExpanded ? 'sticky top-0 z-10' : ''}`}>
        <div className="flex items-center gap-3">
          <i className="fas fa-chart-line text-[#FFCD00]"></i>
          <h2 className="text-sm font-black uppercase tracking-widest text-white">
            Performance <span className="hidden sm:inline">de Sensores</span>
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-4 py-2 bg-white/5 border border-white/10 rounded-xl text-white text-[10px] font-black uppercase flex items-center gap-2 hover:bg-white/10 transition-colors"
          >
            <i className={`fas ${isExpanded ? 'fa-compress' : 'fa-expand-arrows-alt'}`}></i>
            {isExpanded ? 'Recolher' : 'Tela Cheia'}
          </button>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors">
            <i className="fas fa-times"></i>
          </button>
        </div>
      </div>

      <div className={`flex-1 overflow-y-auto ${isExpanded ? 'p-4' : 'p-6'} space-y-6 bg-[#121d28]`}>
        <div className={`${isExpanded ? 'max-w-none' : 'max-w-md'} mx-auto space-y-6`}>
          
          {/* Controls */}
          <div className={`grid ${isExpanded ? 'grid-cols-2 md:grid-cols-4' : 'grid-cols-2'} gap-4`}>
            <div className="space-y-1.5">
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Equipamento</label>
              <select 
                value={selectedTag} 
                onChange={(e) => { setSelectedTag(e.target.value); setSelectedPointIndex(null); }}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-4 py-3 text-xs font-bold text-white outline-none focus:ring-2 focus:ring-[#FFCD00]/20"
              >
                {uniqueTags.length === 0 && <option value="">Sem dados</option>}
                {uniqueTags.map(tag => <option key={tag} value={tag} className="bg-[#121d28]">{tag}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-[10px] font-black text-gray-500 uppercase tracking-widest ml-1">Ponto de Referência</label>
              <div className="flex bg-white/5 rounded-2xl p-1 border border-white/10">
                <button 
                  onClick={() => setSelectedPhPoint('7')}
                  className={`flex-1 py-2 text-[10px] font-black rounded-xl transition-all ${selectedPhPoint === '7' ? 'bg-[#FFCD00] text-[#121d28]' : 'text-gray-400'}`}
                >
                  pH 7
                </button>
                <button 
                  onClick={() => setSelectedPhPoint('10')}
                  className={`flex-1 py-2 text-[10px] font-black rounded-xl transition-all ${selectedPhPoint === '10' ? 'bg-[#FFCD00] text-[#121d28]' : 'text-gray-400'}`}
                >
                  pH 10
                </button>
              </div>
            </div>
          </div>

          {/* Chart Board */}
          <div className={`bg-[#0d161e] border border-white/10 rounded-[2.5rem] p-6 shadow-2xl relative overflow-hidden transition-all ${isExpanded ? 'min-h-[300px]' : ''}`}>
            <div className="flex justify-between items-center mb-6">
               <div>
                 <h3 className="text-xs font-black text-white uppercase tracking-widest">Trajetória de Erros</h3>
                 <p className="text-[9px] text-gray-500 font-bold mt-1 uppercase">Sinal do Desvio Metrológico (%)</p>
               </div>
               <div className="flex gap-4">
                 <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-full bg-[#0ea5e9] shadow-[0_0_8px_rgba(14,165,233,0.5)]"></div>
                   <span className="text-[9px] font-black text-gray-400 uppercase">Verif.</span>
                 </div>
                 <div className="flex items-center gap-2">
                   <div className="w-3 h-3 rounded-full bg-[#FFCD00] shadow-[0_0_8px_rgba(255,205,0,0.5)]"></div>
                   <span className="text-[9px] font-black text-gray-400 uppercase">Calib.</span>
                 </div>
               </div>
            </div>

            <div className="relative">
              {renderChart()}
            </div>

            <div className="mt-4 flex justify-center gap-1.5">
               <span className="text-[8px] font-black text-gray-600 uppercase">Deslize ou clique nos pontos para detalhes</span>
            </div>
          </div>

          {/* Point Details Card */}
          {selectedData && (
            <div className="bg-[#1a2b3b] border-l-4 border-[#FFCD00] p-6 rounded-3xl animate-fadeIn shadow-xl">
               <div className="flex justify-between items-start mb-4">
                 <div>
                   <h4 className="text-xs font-black text-white uppercase tracking-widest">Detalhes do Ponto</h4>
                   <p className="text-[10px] text-[#FFCD00] font-bold uppercase">{new Date(selectedData.equipment.calibrationDate).toLocaleDateString('pt-BR')}</p>
                 </div>
                 <div className="text-right">
                   <span className="text-[8px] font-black text-gray-500 uppercase block">ID do Registro</span>
                   <span className="text-[10px] font-mono text-white opacity-60">#{selectedData.id}</span>
                 </div>
               </div>
               
               <div className="grid grid-cols-2 gap-4">
                 <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                   <span className="block text-[8px] font-black text-blue-400 uppercase mb-2">Erro Verificado</span>
                   <div className="flex items-baseline gap-1">
                     <span className={`text-xl font-black ${Math.abs(selectedPhPoint === '7' ? selectedData.verification.error7 : selectedData.verification.error10) <= 2 ? 'text-green-400' : 'text-red-400'}`}>
                        {(selectedPhPoint === '7' ? selectedData.verification.error7 : selectedData.verification.error10).toFixed(2)}%
                     </span>
                     <span className="text-[10px] font-bold text-gray-500">As Found</span>
                   </div>
                 </div>
                 <div className="bg-white/5 p-4 rounded-2xl border border-white/5">
                   <span className="block text-[8px] font-black text-[#FFCD00] uppercase mb-2">Erro Calibrado</span>
                   <div className="flex items-baseline gap-1">
                     <span className="text-xl font-black text-white">
                        {selectedData.calibrationSkipped 
                          ? (selectedPhPoint === '7' ? selectedData.verification.error7 : selectedData.verification.error10).toFixed(2)
                          : (selectedPhPoint === '7' ? selectedData.calibration.error7 : selectedData.calibration.error10).toFixed(2)}%
                     </span>
                     <span className="text-[10px] font-bold text-gray-500">As Left</span>
                   </div>
                 </div>
               </div>

               <div className="mt-4 pt-4 border-t border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <i className="fas fa-microchip text-gray-500 text-xs"></i>
                    <span className="text-[9px] font-bold text-gray-400 uppercase">Slope Transmissor:</span>
                    <span className="text-[10px] font-black text-white">{selectedData.calibration.slope.toFixed(2)}%</span>
                  </div>
                  {selectedData.calibrationSkipped && (
                    <span className="text-[8px] font-black bg-blue-500/20 text-blue-400 px-2 py-1 rounded-lg uppercase">Ajuste Omitido</span>
                  )}
               </div>
            </div>
          )}

          {/* Tech Note */}
          <div className="bg-white/5 border border-white/5 p-6 rounded-[2rem]">
             <div className="flex items-start gap-4">
               <div className="w-10 h-10 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                 <i className="fas fa-shield-check"></i>
               </div>
               <div>
                 <h4 className="text-[10px] font-black text-white uppercase tracking-widest mb-1">Zona de Estabilidade</h4>
                 <p className="text-[9px] text-gray-400 font-medium leading-relaxed">
                   A faixa verde destacada representa o limite operacional de <span className="text-emerald-400 font-bold">±2.0%</span> definido pela Anglo American. 
                   Resultados nesta zona indicam alta confiabilidade do processo analítico.
                 </p>
               </div>
             </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PerformanceAnalytics;

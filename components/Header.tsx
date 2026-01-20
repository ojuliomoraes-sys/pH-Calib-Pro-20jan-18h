
import React from 'react';

interface HeaderProps {
  onOpenHistory?: () => void;
  onOpenAdmin?: () => void;
  onOpenAnalytics?: () => void;
  onBackHome?: () => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenHistory, onOpenAdmin, onOpenAnalytics, onBackHome }) => {
  return (
    <header className="bg-[#121d28] text-white border-b border-white/10 no-print sticky top-0 z-50 shadow-2xl">
      <div className="max-w-md mx-auto px-5 py-4 flex justify-between items-center">
        <div 
          className="flex items-center gap-4 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={onBackHome}
        >
          {/* Anglo Corporate Badge */}
          <div className="flex flex-col">
            <div className="bg-[#FFCD00] px-1.5 py-0.5 rounded-sm text-[#121d28] font-black text-[10px] leading-none tracking-tighter text-center">
              ANGLO
            </div>
            <div className="text-[7px] text-[#FFCD00] font-bold tracking-[0.2em] mt-1 text-center opacity-80">
              AMERICAN
            </div>
          </div>
          
          {/* App Title with Professional Divider */}
          <div className="h-6 w-[1px] bg-white/20 ml-1"></div>
          
          <div className="flex flex-col">
            <h1 className="text-sm font-extrabold tracking-tight text-white leading-none">
              pH-CALIB <span className="text-[#FFCD00]">PRO</span>
            </h1>
            <p className="text-[9px] text-gray-400 font-medium tracking-widest mt-1 uppercase">
              Calibração de pH
            </p>
          </div>
        </div>
        
        {/* Profile / Status Area */}
        <div className="flex items-center gap-2">
          <button 
            onClick={onOpenAnalytics}
            className="w-9 h-9 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center border border-white/10 transition-colors relative group"
            title="Análise de Desempenho"
          >
            <i className="fas fa-chart-line text-xs text-blue-400"></i>
            <span className="absolute -bottom-8 bg-[#121d28] text-white text-[8px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">Gráficos</span>
          </button>

          <button 
            onClick={onOpenHistory}
            className="w-9 h-9 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center border border-white/10 transition-colors relative group"
            title="Histórico de Calibrações"
          >
            <i className="fas fa-history text-xs text-[#FFCD00]"></i>
            <span className="absolute -bottom-8 bg-[#121d28] text-white text-[8px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">Histórico</span>
          </button>
          
          <button 
            onClick={onOpenAdmin}
            className="w-9 h-9 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center border border-white/10 transition-colors relative group"
            title="Administração"
          >
            <i className="fas fa-user-shield text-xs text-gray-300"></i>
            <span className="absolute -bottom-8 bg-[#121d28] text-white text-[8px] font-bold px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-white/10">Admin</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;

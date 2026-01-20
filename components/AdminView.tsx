import React, { useState } from 'react';
import { ReportData } from '../types';

interface AdminViewProps {
  history: ReportData[];
  onClose: () => void;
  onDelete: (id: string) => void;
}

const AdminView: React.FC<AdminViewProps> = ({ history, onClose, onDelete }) => {
  const [password, setPassword] = useState('');
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, this would be a proper auth call. 
    // For this prototype, we'll use a standard access code.
    if (password === 'anglo123') {
      setIsAuthorized(true);
      setError('');
    } else {
      setError('Acesso negado. Verifique a credencial.');
    }
  };

  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 z-[200] bg-[#121d28] backdrop-blur-md flex items-center justify-center p-6 animate-fadeIn">
        <div className="max-w-sm w-full bg-white/5 border border-white/10 rounded-[2.5rem] p-8 space-y-6 text-center shadow-2xl relative z-[210]">
          <div className="w-16 h-16 bg-[#FFCD00] rounded-3xl flex items-center justify-center text-[#121d28] text-2xl mx-auto shadow-lg">
            <i className="fas fa-lock"></i>
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-black text-white uppercase tracking-tighter">Área Restrita</h2>
            <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-tight">Acesso exclusivo para administradores de sistemas</p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5 text-left">
              <label className="block text-[10px] font-black text-gray-500 uppercase ml-1">Senha de Acesso</label>
              <input 
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/10 border border-white/10 rounded-2xl px-5 py-4 text-white font-bold outline-none focus:ring-2 focus:ring-[#FFCD00]/20"
                placeholder="••••••••"
                autoFocus
              />
              {error && <p className="text-[9px] text-red-500 font-bold mt-1 uppercase tracking-tight ml-1">{error}</p>}
            </div>
            <button type="submit" className="w-full bg-[#FFCD00] text-[#121d28] py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg active:scale-95 transition-transform">
              Validar Acesso
            </button>
            <button type="button" onClick={onClose} className="text-[10px] text-gray-500 font-bold uppercase hover:text-white transition-colors pt-2">
              Cancelar e Sair
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] bg-[#121d28] flex flex-col animate-fadeIn no-print">
      <div className="p-6 border-b border-white/10 flex justify-between items-center bg-[#0d161e]">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-red-500/10 rounded-xl flex items-center justify-center text-red-500">
            <i className="fas fa-shield-alt"></i>
          </div>
          <div>
            <h2 className="text-sm font-black text-white uppercase tracking-widest">Painel Administrativo</h2>
            <p className="text-[9px] text-gray-400 font-bold uppercase">Gerenciamento de Registros e Limpeza de Banco</p>
          </div>
        </div>
        <button onClick={onClose} className="w-10 h-10 bg-white/5 rounded-full flex items-center justify-center text-white hover:bg-white/10 transition-colors">
          <i className="fas fa-times"></i>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white/5 border border-white/10 p-5 rounded-3xl">
              <span className="text-[8px] font-black text-gray-500 uppercase block mb-1">Total de Relatórios (Cloud)</span>
              <span className="text-2xl font-black text-white">{history.length}</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-5 rounded-3xl">
              <span className="text-[8px] font-black text-gray-500 uppercase block mb-1">Última Atualização</span>
              <span className="text-[10px] font-black text-blue-400 uppercase">{history.length > 0 ? new Date(history[0].savedAt || '').toLocaleDateString() : '---'}</span>
            </div>
            <div className="bg-white/5 border border-white/10 p-5 rounded-3xl">
              <span className="text-[8px] font-black text-gray-500 uppercase block mb-1">Status do Sistema</span>
              <span className="text-[10px] font-black text-green-400 uppercase">Online (Supabase)</span>
            </div>
          </div>

          <div className="bg-white/5 border border-white/10 rounded-[2.5rem] overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-white/10 flex justify-between items-center bg-white/[0.02]">
              <h3 className="text-[10px] font-black text-white uppercase tracking-widest">Gerenciar Registros</h3>
              <div className="text-[9px] text-gray-400 font-bold uppercase">Base de Dados Supabase</div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-white/5 text-[9px] font-black text-gray-500 uppercase tracking-widest">
                    <th className="px-6 py-4">Data / Hora</th>
                    <th className="px-6 py-4">Equipamento</th>
                    <th className="px-6 py-4">Responsável</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4 text-center">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-[10px] font-bold text-gray-600 uppercase">Nenhum registro no banco de dados.</td>
                    </tr>
                  ) : (
                    history.sort((a,b) => new Date(b.savedAt||'').getTime() - new Date(a.savedAt||'').getTime()).map(report => (
                      <tr key={report.id} className="hover:bg-white/[0.02] transition-colors">
                        <td className="px-6 py-4">
                          <div className="text-[10px] font-black text-white">{new Date(report.savedAt || '').toLocaleDateString()}</div>
                          <div className="text-[8px] text-gray-500">{new Date(report.savedAt || '').toLocaleTimeString()}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-[10px] font-black text-blue-400">{report.equipment.tagAit}</div>
                          <div className="text-[8px] text-gray-500 uppercase">{report.equipment.tagEquipment}</div>
                        </td>
                        <td className="px-6 py-4 text-[10px] font-bold text-gray-300 uppercase">{report.responsible.name}</td>
                        <td className="px-6 py-4">
                          <span className={`text-[8px] font-black px-2 py-1 rounded-full ${report.status === 'Conforme' ? 'bg-green-500/10 text-green-400' : 'bg-red-500/10 text-red-400'}`}>
                            {report.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <button 
                            onClick={() => onDelete(report.id)}
                            className="w-8 h-8 rounded-lg bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all flex items-center justify-center group"
                            title="Apagar Registro do Banco de Dados"
                          >
                            <i className="fas fa-trash-alt text-[10px] group-hover:scale-110"></i>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-red-500/5 border border-red-500/20 p-6 rounded-3xl flex items-start gap-4">
            <div className="text-red-500 mt-0.5"><i className="fas fa-exclamation-triangle text-lg"></i></div>
            <div className="space-y-1">
              <h4 className="text-[10px] font-black text-red-500 uppercase">Atenção Crítica</h4>
              <p className="text-[9px] text-gray-400 font-medium leading-relaxed uppercase">
                A exclusão de relatórios nesta tela é permanente e remove os dados diretamente do servidor (Supabase). Utilize esta função apenas para limpeza de banco ou remoção de testes.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminView;
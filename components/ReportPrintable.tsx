
import React from 'react';
import { ReportData } from '../types';

interface ReportPrintableProps {
  data: ReportData;
  className?: string;
  calibrationSkipped?: boolean;
}

const ReportPrintable: React.FC<ReportPrintableProps> = ({ data, className = "print-only", calibrationSkipped = false }) => {
  const finalStatus = calibrationSkipped 
    ? (data.verification.result === 'Aprovado' ? 'Conforme' : 'Não Conforme')
    : data.status;

  // Estilos aprimorados para melhor distribuição e leitura (Fontes maiores, padding maior)
  const rowLabelClass = "bg-[#f0f2f5] border border-gray-400 py-2.5 px-3 font-black text-[10px] uppercase tracking-wide w-[25%] text-gray-800 align-middle";
  const rowValueClass = "border border-gray-400 py-2.5 px-3 text-[11px] font-bold text-gray-900 text-center align-middle";
  const headerCellClass = "border border-gray-400 bg-gray-100 py-2 px-2 text-[9px] font-black uppercase text-gray-800 text-center";
  const bodyCellClass = "border border-gray-400 py-2.5 px-2 text-[11px]";

  const sectionHeaderClass = "bg-[#121d28] text-[#FFCD00] px-4 py-1.5 text-[10px] font-black uppercase tracking-[0.15em] mb-0 border border-black border-b-0 shadow-sm";

  return (
    <div className={className + " bg-white text-black font-sans relative"}>
      {/* Aumentado padding da página para 40px (py-10 px-10) para criar margens mais profissionais */}
      <div className="w-full h-full px-12 py-10 flex flex-col justify-between"> 
        
        {/* Top Content Group - Distribuição Flexível */}
        <div className="flex-1 flex flex-col gap-6">
          
          {/* Header Block */}
          <div className="flex border-[3px] border-black h-24 shadow-sm">
            <div className="w-[22%] border-r-[3px] border-black flex flex-col items-center justify-center bg-white p-2">
               <div className="bg-[#FFCD00] px-4 py-1.5 text-[#121d28] font-black text-sm leading-none tracking-tighter mb-1.5 shadow-sm">ANGLO</div>
               <div className="text-[9px] font-black tracking-[0.3em] text-[#121d28]">AMERICAN</div>
            </div>
            <div className="w-[53%] border-r-[3px] border-black p-2 text-center flex flex-col justify-center">
              <h1 className="text-xl font-black uppercase leading-tight tracking-tight mb-2">Certificado de Calibração</h1>
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest border-t border-gray-200 pt-2 inline-block px-4">Calibração de pH - Automação e Instrumentação</p>
            </div>
            <div className="w-[25%] p-2 text-center flex flex-col justify-center text-[9px] bg-gray-50">
              <div className="font-black mb-1.5 text-base text-gray-800">FOR-0010-86-30003</div>
              <div className="font-bold text-gray-500 mb-1">REVISÃO: 04</div>
              <div className="text-[8px] text-gray-400 font-mono bg-white border border-gray-200 rounded px-2 py-0.5 inline-block">ID: {data.id.slice(0, 9)}</div>
            </div>
          </div>

          {/* Section 1: Identification */}
          <section>
            <div className={sectionHeaderClass}>
              01. Identificação do Ativo e Ordem de Serviço
            </div>
            <table className="w-full border-collapse border border-black shadow-sm">
              <tbody>
                <tr>
                  <td className={rowLabelClass}>TAG do Analisador</td>
                  <td className={rowValueClass + " text-blue-900 font-black text-[12px]"}>{data.equipment.tagAit}</td>
                  <td className={rowLabelClass}>Ativo de Manutenção</td>
                  <td className={rowValueClass}>{data.equipment.tagEquipment || '0413-CF-001'}</td>
                </tr>
                <tr>
                  <td className={rowLabelClass}>Data de Execução</td>
                  <td className={rowValueClass}>{data.equipment.calibrationDate}</td>
                  <td className={rowLabelClass}>Nº Ordem de Serviço</td>
                  <td className={rowValueClass}>{data.equipment.osNumber || '1'}</td>
                </tr>
                <tr>
                  <td className={rowLabelClass}>Motivo da Intervenção</td>
                  <td className={rowValueClass}>{data.equipment.motive}</td>
                  <td className={rowLabelClass}>Referência Normativa</td>
                  <td className={rowValueClass}>{data.normativeRef}</td>
                </tr>
                <tr>
                  <td className={rowLabelClass}>Substituição de Sensor</td>
                  <td className={rowValueClass}>
                    {data.equipment.electrodeReplacement 
                      ? "SIM (Fab: " + (data.equipment.electrodeManufactureDate || 'N/D') + ")"
                      : 'NÃO HOUVE SUBSTITUIÇÃO'}
                  </td>
                  <td className={rowLabelClass}>Fabricante / Modelo</td>
                  <td className={rowValueClass}>{data.equipment.manufacturer} {data.equipment.model}</td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Section 2: Solutions */}
          <section>
            <div className={sectionHeaderClass}>
              02. Rastreabilidade das Soluções Certificadas
            </div>
            <table className="w-full border-collapse border border-black shadow-sm">
              <thead>
                <tr>
                  <th className={headerCellClass + " text-left pl-4"}>Solução Tampão</th>
                  <th className={headerCellClass}>Lote do Fabricante</th>
                  <th className={headerCellClass + " text-center"}>Data de Vencimento</th>
                  <th className={headerCellClass + " text-center"}>Marca / Fabricante</th>
                </tr>
              </thead>
              <tbody>
                {data.solutions.map((sol, i) => (
                  <tr key={i} className="text-[10px] font-bold">
                    <td className={bodyCellClass + " uppercase font-black pl-4 bg-gray-50"}>{sol.type}</td>
                    <td className={bodyCellClass + " text-center"}>{sol.lot || '---'}</td>
                    <td className={bodyCellClass + " text-center"}>{sol.expiryDate || '---'}</td>
                    <td className={bodyCellClass + " text-center"}>{sol.manufacturer}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Section 3: Verification */}
          <section>
            <div className={sectionHeaderClass}>
              03. Registro de Verificação de Malha
            </div>
            <table className="w-full border-collapse border border-black shadow-sm">
              <thead>
                <tr>
                  <th className={headerCellClass}>Temperatura</th>
                  <th className={headerCellClass}>Ponto de Teste</th>
                  <th className={headerCellClass + " text-center"}>pH Indicado</th>
                  <th className={headerCellClass + " text-center"}>pH Corrigido (Ref)</th>
                  <th className={headerCellClass + " text-center"}>Desvio (%)</th>
                  <th className={headerCellClass + " text-center"}>Status</th>
                </tr>
              </thead>
              <tbody>
                <tr className="text-[10px] font-bold">
                  <td rowSpan={2} className={bodyCellClass + " text-center align-middle text-[12px] font-black bg-gray-50"}>{data.verification.temperature} °C</td>
                  <td className={bodyCellClass + " pl-4"}>Padrão 01 - Amostra 7.00</td>
                  <td className={bodyCellClass + " text-center text-[11px] font-black"}>{data.verification.indicatedPh7.toFixed(2)}</td>
                  <td className={bodyCellClass + " text-center"}>{data.verification.samplePh7.toFixed(2)}</td>
                  <td className={bodyCellClass + " text-center font-black"}>{data.verification.error7.toFixed(2)}%</td>
                  <td className={bodyCellClass + " text-center font-black text-[9px] " + (Math.abs(data.verification.error7) <= 2 ? 'text-green-700' : 'text-red-700')}>
                    {Math.abs(data.verification.error7) <= 2 ? 'CONFORME' : 'FORA'}
                  </td>
                </tr>
                <tr className="text-[10px] font-bold">
                  <td className={bodyCellClass + " pl-4"}>Padrão 02 - Amostra 10.00</td>
                  <td className={bodyCellClass + " text-center text-[11px] font-black"}>{data.verification.indicatedPh10.toFixed(2)}</td>
                  <td className={bodyCellClass + " text-center"}>{data.verification.samplePh10.toFixed(2)}</td>
                  <td className={bodyCellClass + " text-center font-black"}>{data.verification.error10.toFixed(2)}%</td>
                  <td className={bodyCellClass + " text-center font-black text-[9px] " + (Math.abs(data.verification.error10) <= 2 ? 'text-green-700' : 'text-red-700')}>
                    {Math.abs(data.verification.error10) <= 2 ? 'CONFORME' : 'FORA'}
                  </td>
                </tr>
              </tbody>
            </table>
          </section>

          {/* Section 4: Calibration */}
          <section>
            <div className={sectionHeaderClass}>
              04. Calibração Final e Ajuste
            </div>
            {!calibrationSkipped ? (
              <table className="w-full border-collapse border border-black shadow-sm">
                <thead>
                  <tr>
                    <th className={headerCellClass}>Temperatura</th>
                    <th className={headerCellClass}>Ponto de Teste</th>
                    <th className={headerCellClass + " text-center"}>pH Indicado</th>
                    <th className={headerCellClass + " text-center"}>pH Corrigido (Ref)</th>
                    <th className={headerCellClass + " text-center"}>Desvio (%)</th>
                    <th className={headerCellClass + " text-center"}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="text-[10px] font-bold">
                    <td rowSpan={2} className={bodyCellClass + " text-center align-middle text-[12px] font-black bg-gray-50"}>{data.calibration.temperature} °C</td>
                    <td className={bodyCellClass + " pl-4"}>Ajuste 01 - Amostra 7.00</td>
                    <td className={bodyCellClass + " text-center text-[11px] font-black"}>{data.calibration.indicatedPh7.toFixed(2)}</td>
                    <td className={bodyCellClass + " text-center"}>{data.calibration.samplePh7.toFixed(2)}</td>
                    <td className={bodyCellClass + " text-center font-black"}>{data.calibration.error7.toFixed(2)}%</td>
                    <td className={bodyCellClass + " text-center font-black text-[9px] " + (Math.abs(data.calibration.error7) <= 2 ? 'text-green-700' : 'text-red-700')}>
                      {Math.abs(data.calibration.error7) <= 2 ? 'CONFORME' : 'FORA'}
                    </td>
                  </tr>
                  <tr className="text-[10px] font-bold">
                    <td className={bodyCellClass + " pl-4"}>Ajuste 02 - Amostra 10.00</td>
                    <td className={bodyCellClass + " text-center text-[11px] font-black"}>{data.calibration.indicatedPh10.toFixed(2)}</td>
                    <td className={bodyCellClass + " text-center"}>{data.calibration.samplePh10.toFixed(2)}</td>
                    <td className={bodyCellClass + " text-center font-black"}>{data.calibration.error10.toFixed(2)}%</td>
                    <td className={bodyCellClass + " text-center font-black text-[9px] " + (Math.abs(data.calibration.error10) <= 2 ? 'text-green-700' : 'text-red-700')}>
                      {Math.abs(data.calibration.error10) <= 2 ? 'CONFORME' : 'FORA'}
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="border border-black p-5 text-center bg-gray-50 flex flex-col items-center justify-center gap-2 shadow-sm">
                <p className="text-[10px] font-black uppercase text-gray-500 tracking-widest border-b border-gray-300 pb-1">Nota Técnica de Estabilidade</p>
                <p className="text-[11px] font-bold italic text-gray-700 leading-relaxed max-w-2xl mx-auto">
                  O analisador apresentou conformidade técnica plena na fase de verificação (Slope &gt; 90% e Erros &lt; 2%). 
                  Não foi requerida intervenção de ajuste/calibração manual.
                </p>
              </div>
            )}
          </section>

          {/* Section 5: Results & Observations */}
          <section className="flex-1 min-h-[120px]">
             <div className="flex gap-6 items-stretch h-full">
               <div className="w-[35%] border-[3px] border-black p-4 text-center flex flex-col justify-center bg-white shadow-sm">
                  <div className="text-[9px] font-black uppercase text-gray-400 mb-2 tracking-widest">Parecer Final do Ativo</div>
                  <div className={"text-2xl font-black uppercase tracking-tighter flex items-center justify-center gap-2 " + (finalStatus === 'Conforme' ? 'text-green-700' : 'text-red-700')}>
                     {finalStatus === 'Conforme' && <span className="text-3xl">✓</span>} {finalStatus === 'Conforme' ? 'CONFORME' : 'NÃO CONFORME'}
                  </div>
               </div>
               <div className="w-[65%] border border-gray-400 p-4 bg-gray-50 shadow-sm">
                  <div className="text-[9px] font-black uppercase text-gray-400 mb-2 border-b border-gray-200 pb-1 tracking-widest">Observações Adicionais</div>
                  <div className="text-[11px] italic font-medium leading-relaxed text-gray-800">
                    {data.observations || 'Nenhuma observação metrológica relevante para o período. O equipamento encontra-se em condições operacionais ideais conforme normas técnicas vigentes.'}
                  </div>
               </div>
             </div>
          </section>
        </div>

        {/* Bottom Group: Signatures */}
        <div className="mt-10">
          <section className="mb-4"> 
            {/* Signature Grid: 2 Columns x 2 Rows, increased gap for better breathing room */}
            <div className="grid grid-cols-2 gap-x-16 gap-y-12">
              
              {/* 1. Responsável Técnico */}
              <div>
                 <div className="border-b-2 border-black mb-1.5"></div>
                 <div className="font-black text-[10px] uppercase tracking-wide">
                    {data.responsible.name.substring(0, 35) || 'RESPONSÁVEL TÉCNICO'}
                 </div>
                 <div className="flex justify-between items-center mt-1">
                   <div className="text-[8px] font-bold text-gray-500 uppercase tracking-wider">RESPONSÁVEL TÉCNICO</div>
                   <div className="text-[8px] text-gray-400 font-mono">MAT: {data.responsible.registration || '---'}</div>
                 </div>
              </div>

              {/* 2. Gerência de Automação */}
              <div>
                 <div className="border-b-2 border-black mb-1.5"></div>
                 <div className="font-black text-[10px] uppercase tracking-wide text-transparent select-none">.</div>
                 <div className="text-[8px] font-bold text-gray-500 uppercase tracking-wider -mt-4">GERÊNCIA DE AUTOMAÇÃO E ENERGIA</div>
              </div>

              {/* 3. Gerência de Processos */}
              <div>
                 <div className="border-b-2 border-black mb-1.5"></div>
                 <div className="font-black text-[10px] uppercase tracking-wide text-transparent select-none">.</div>
                 <div className="text-[8px] font-bold text-gray-500 uppercase tracking-wider -mt-4">GERÊNCIA DE PROCESSOS E QUALIDADE</div>
              </div>

              {/* 4. Gerência de Operação */}
              <div>
                 <div className="border-b-2 border-black mb-1.5"></div>
                 <div className="font-black text-[10px] uppercase tracking-wide text-transparent select-none">.</div>
                 <div className="text-[8px] font-bold text-gray-500 uppercase tracking-wider -mt-4">GERÊNCIA DE OPERAÇÃO DE USINA</div>
              </div>

            </div>
          </section>

          {/* Footer */}
          <div className="pt-3 border-t border-gray-200 flex justify-between items-center text-[7px] font-bold text-gray-400 uppercase tracking-[0.25em]">
             <div>© Anglo American Brasil | Minério de Ferro Brasil</div>
             <div className="flex gap-6">
               <span>Documento Controlado Digitalmente</span>
               <span>Página 1 de 1</span>
             </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default ReportPrintable;

import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import AIInsights from './components/AIInsights';
import ReportPrintable from './components/ReportPrintable';
import HistoryView from './components/HistoryView';
import PerformanceAnalytics from './components/PerformanceAnalytics';
import AdminView from './components/AdminView';
import { 
  ReportData, 
  Equipment, 
  Solution, 
  CalibrationPoint, 
  Verification, 
  AIInsight 
} from './types';
import { 
  SECTORS, 
  NORMATIVE_REF_DEFAULT, 
  TOLERANCE_PERCENTAGE,
  CALIBRATION_MOTIVES,
  TAG_CORRELATION,
  getPhFromTemp,
  getTheoreticalSlope
} from './constants';
import { getCalibrationInsights } from './services/geminiService';
import { dbService } from './services/database';

const App: React.FC = () => {
  const [isLandingPage, setIsLandingPage] = useState(true);
  const [currentStep, setCurrentStep] = useState(1);
  const [showPreview, setShowPreview] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSavedSuccess, setIsSavedSuccess] = useState(false);
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [calibrationSkipped, setCalibrationSkipped] = useState(false);
  const [history, setHistory] = useState<ReportData[]>([]);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);

  const getLocalDate = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().split('T')[0];
  };
  
  const generateNewReport = (): ReportData => {
    const today = getLocalDate();
    return {
      id: Math.random().toString(36).substr(2, 9).toUpperCase(),
      equipment: {
        tagAit: '',
        tagEquipment: '',
        manufacturer: 'Mettler Toledo',
        model: 'InPro 3250',
        osNumber: '',
        itNumber: '',
        classification: 'Uso Interno',
        technicianName: '',
        installationArea: '',
        calibrationDate: today,
        motive: '', 
        electrodeReplacement: false,
        electrodeManufactureDate: ''
      },
      solutions: [
        { type: 'pH 7,00', lot: '', manufactureDate: '', expiryDate: '', manufacturer: 'Mettler Toledo', calibrationTemp: 25 },
        { type: 'pH 10,00', lot: '', manufactureDate: '', expiryDate: '', manufacturer: 'Mettler Toledo', calibrationTemp: 25 }
      ],
      calibration: {
        date: today,
        indicatedPh7: 7.0,
        samplePh7: 7.0,
        error7: 0,
        indicatedPh10: 10.0,
        samplePh10: 10.0,
        error10: 0,
        mV7: 0,
        mV10: 0,
        slope: 100, 
        temperature: 25,
        uncertainty: 0.05,
        errorPercentage: 0
      },
      verification: {
        temperature: 25,
        date7: today,
        indicatedPh7: 7.0,
        samplePh7: 7.0,
        error7: 0,
        date10: today,
        indicatedPh10: 10.0,
        samplePh10: 10.0,
        error10: 0,
        mV7: 0,
        mV10: 0,
        result: 'Reprovado'
      },
      status: 'Não Conforme',
      observations: '',
      calibrationMotive: '', 
      normativeRef: NORMATIVE_REF_DEFAULT,
      responsible: {
        name: '',
        registration: '',
        sector: SECTORS[0],
        signatureDate: new Date().toLocaleDateString('pt-BR')
      }
    };
  };

  const [report, setReport] = useState<ReportData>(generateNewReport());
  const [aiInsight, setAiInsight] = useState<AIInsight | null>(null);
  const [loadingAI, setLoadingAI] = useState(false);

  // Load history from Database on startup
  useEffect(() => {
    const loadHistory = async () => {
      setIsLoadingHistory(true);
      const data = await dbService.getAllReports();
      setHistory(data);
      setIsLoadingHistory(false);
    };
    loadHistory();
  }, []);

  const currentVerifSlope = (() => {
    const vTemp = report.verification.temperature;
    const vPh = getPhFromTemp(vTemp);
    const vTheoreticalSlope = getTheoreticalSlope(vTemp);
    const vPhSpan = Math.abs(vPh.ph10 - vPh.ph7);
    const vActualMvSpan = Math.abs(report.verification.mV7 - report.verification.mV10);
    return vPhSpan === 0 ? 0 : (vActualMvSpan / (vPhSpan * vTheoreticalSlope)) * 100;
  })();

  useEffect(() => {
    if (isReadOnly) return;
    const vTemp = report.verification.temperature;
    const vPh = getPhFromTemp(vTemp);
    const vError7 = ((report.verification.indicatedPh7 - vPh.ph7) / vPh.ph7) * 100;
    const vError10 = ((report.verification.indicatedPh10 - vPh.ph10) / vPh.ph10) * 100;
    const vTheoreticalSlope = getTheoreticalSlope(vTemp);
    const vPhSpan = Math.abs(vPh.ph10 - vPh.ph7);
    const vActualMvSpan = Math.abs(report.verification.mV7 - report.verification.mV10);
    const vSlope = vPhSpan === 0 ? 0 : (vActualMvSpan / (vPhSpan * vTheoreticalSlope)) * 100;
    const vIsApproved = Math.abs(vError7) <= TOLERANCE_PERCENTAGE && Math.abs(vError10) <= TOLERANCE_PERCENTAGE && vSlope >= 90 && vSlope <= 110;

    const cTemp = report.calibration.temperature;
    const cPh = getPhFromTemp(cTemp);
    const cError7 = ((report.calibration.indicatedPh7 - cPh.ph7) / cPh.ph7) * 100;
    const cError10 = ((report.calibration.indicatedPh10 - cPh.ph10) / cPh.ph10) * 100;
    const cIsApproved = Math.abs(cError7) <= TOLERANCE_PERCENTAGE && Math.abs(cError10) <= TOLERANCE_PERCENTAGE && report.calibration.slope >= 90 && report.calibration.slope <= 110;

    setReport(prev => ({
      ...prev,
      verification: { ...prev.verification, samplePh7: vPh.ph7, samplePh10: vPh.ph10, error7: vError7, error10: vError10, result: vIsApproved ? 'Aprovado' : 'Reprovado' },
      calibration: { ...prev.calibration, samplePh7: cPh.ph7, samplePh10: cPh.ph10, error7: cError7, error10: cError10 },
      status: cIsApproved ? 'Conforme' : 'Não Conforme'
    }));
  }, [report.verification.temperature, report.verification.indicatedPh7, report.verification.indicatedPh10, report.verification.mV7, report.verification.mV10, report.calibration.temperature, report.calibration.indicatedPh7, report.calibration.indicatedPh10, report.calibration.mV7, report.calibration.mV10, report.calibration.slope, isReadOnly]);

  const handleAIAnalysis = async () => {
    setLoadingAI(true);
    const insights = await getCalibrationInsights(report);
    setAiInsight(insights);
    setLoadingAI(false);
  };

  const handleSaveData = async () => {
    if (isReadOnly) return;
    setIsSaving(true);
    
    const newEntry: ReportData = { 
      ...report, 
      savedAt: new Date().toISOString(), 
      calibrationSkipped, 
      status: calibrationSkipped ? (report.verification.result === 'Aprovado' ? 'Conforme' : 'Não Conforme') : report.status 
    };

    // Save to Database
    const success = await dbService.saveReport(newEntry);
    
    if (success) {
      // Update local state to reflect change immediately
      setHistory(prev => {
        const index = prev.findIndex(h => h.id === newEntry.id);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = newEntry;
          return updated;
        }
        return [newEntry, ...prev];
      });
      setIsSavedSuccess(true);
    } else {
      alert('Erro ao salvar no banco de dados. Verifique sua conexão.');
    }
    
    setIsSaving(false);
  };

  const handleDeleteReport = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este registro permanentemente do banco de dados?')) {
      const success = await dbService.deleteReport(id);
      if (success) {
        setHistory(prev => prev.filter(h => h.id !== id));
      } else {
        alert('Erro ao excluir registro.');
      }
    }
  };

  const handleNewCalibration = () => {
    setReport(generateNewReport());
    setCalibrationSkipped(false);
    setIsSavedSuccess(false);
    setIsReadOnly(false);
    setIsLandingPage(false);
    setCurrentStep(1);
    setAiInsight(null);
  };

  const handleLoadFromHistory = (historicalReport: ReportData) => {
    setReport(historicalReport);
    setCalibrationSkipped(historicalReport.calibrationSkipped || false);
    setIsReadOnly(true);
    setShowHistory(false);
    setShowAnalytics(false);
    setShowAdmin(false);
    setIsSavedSuccess(false);
    setIsLandingPage(false);
    setCurrentStep(5);
  };

  const handleWhatsappShare = () => {
    const formattedDate = report.equipment.calibrationDate.split('-').reverse().join('/');
    const shareStatus = calibrationSkipped ? (report.verification.result === 'Aprovado' ? 'CONFORME' : 'NÃO CONFORME') : (report.status === 'Conforme' ? 'CONFORME' : 'NÃO CONFORME');
    
    const text = `📄 *Relatório de calibração - ${formattedDate}*

*TAG:* ${report.equipment.tagAit}
*ATIVO:* ${report.equipment.tagEquipment || 'N/A'}

*VERIFICAÇÃO:*
• Erro pH 7,00: ${report.verification.error7.toFixed(2)}%
• Erro pH 10,00: ${report.verification.error10.toFixed(2)}%
• Slope: ${currentVerifSlope.toFixed(1)}%

*CALIBRAÇÃO:*
${calibrationSkipped ? '• Ajuste omitido (Sensor estável)' : `• Erro pH 7: ${report.calibration.error7.toFixed(2)}%
• Erro pH 10: ${report.calibration.error10.toFixed(2)}%
• Slope Final: ${report.calibration.slope.toFixed(1)}%`}

*PARECER FINAL:* ${shareStatus}
*OBSERVAÇÕES:* ${report.observations || 'Sem observações adicionais.'}

---------------------------------------
*TÉCNICO:* ${report.responsible.name}
*ID:* ${report.id}`;

    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const nextStep = () => { if (isStepValid(currentStep)) { setCurrentStep(prev => Math.min(prev + 1, 5)); } };
  const prevStep = () => setCurrentStep(prev => Math.max(prev - 1, 1));
  
  const isStepValid = (step: number): boolean => { 
    if (step === 1) return (
      report.responsible.name.trim() !== '' && 
      report.responsible.registration.trim() !== '' && 
      report.equipment.tagAit.trim() !== '' && 
      report.equipment.osNumber.trim() !== '' &&
      report.equipment.motive !== ''
    );
    if (step === 3) return (
      report.verification.indicatedPh10 !== 0 && report.verification.mV10 !== 0
    );
    if (step === 4) return (
      report.calibration.indicatedPh7 !== 0 && 
      report.calibration.indicatedPh10 !== 0 && 
      report.calibration.mV10 !== 0 &&
      report.calibration.slope !== 0
    );
    return true; 
  };
  
  const updateEquipment = (field: keyof Equipment, value: any) => { 
    if (isReadOnly) return; 
    setReport(prev => { 
      let updatedEquip = { ...prev.equipment, [field]: value }; 
      if (field === 'tagAit' && typeof value === 'string') { 
        const upperTag = value.trim().toUpperCase(); 
        if (TAG_CORRELATION[upperTag]) { 
          updatedEquip.tagEquipment = TAG_CORRELATION[upperTag]; 
        } else { 
          updatedEquip.tagEquipment = ''; 
        } 
      } 
      const updatedCalibrationMotive = field === 'motive' ? value : prev.calibrationMotive;
      return { ...prev, equipment: updatedEquip, calibrationMotive: updatedCalibrationMotive }; 
    }); 
  };
  
  const updateSolution = (index: number, field: keyof Solution, value: any) => {
    if (isReadOnly) return;
    setReport(prev => {
      const newSolutions = [...prev.solutions];
      newSolutions[index] = { ...newSolutions[index], [field]: value };
      return { ...prev, solutions: newSolutions };
    });
  };

  const updateResponsible = (field: 'name' | 'registration', value: string) => { if (isReadOnly) return; setReport(prev => ({ ...prev, responsible: { ...prev.responsible, [field]: value }, equipment: field === 'name' ? { ...prev.equipment, technicianName: value } : prev.equipment })); };
  const updateVerification = (field: keyof Verification, value: any) => { if (isReadOnly) return; setReport(prev => ({ ...prev, verification: { ...prev.verification, [field]: value } })); };
  const updateCalibration = (field: keyof CalibrationPoint, value: any) => { if (isReadOnly) return; setReport(prev => ({ ...prev, calibration: { ...prev.calibration, [field]: value } })); };
  
  const handleOpenPreview = () => setShowPreview(true);

  // Function to generate and download PDF using html2pdf.js
  const handleFinalPrint = () => {
    setIsGeneratingPdf(true);
    
    // Give state a tick to ensure the "hidden-pdf-source" is rendered in DOM
    setTimeout(() => {
      const element = document.getElementById('hidden-pdf-source');
      
      if (!element) {
        console.error('Elemento do relatório (PDF Source) não encontrado');
        setIsGeneratingPdf(false);
        return;
      }

      const opt = {
        margin: 0,
        filename: `relatorio_${report.id}_${report.equipment.tagAit}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true, 
          logging: false, 
          scrollY: 0, 
          scrollX: 0,
          width: 794, 
          height: 1123, 
          windowWidth: 1200
        }, 
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      // @ts-ignore
      if (window.html2pdf) {
        // @ts-ignore
        window.html2pdf().set(opt).from(element).save().then(() => {
          setIsGeneratingPdf(false);
        }).catch((err: any) => {
          console.error('Erro na geração do PDF:', err);
          setIsGeneratingPdf(false);
          window.print();
        });
      } else {
        window.print();
        setIsGeneratingPdf(false);
      }
    }, 100);
  };
  
  const finalStatus = calibrationSkipped 
    ? (report.verification.result === 'Aprovado' ? 'Conforme' : 'Não Conforme') 
    : report.status;

  return (
    <>
      <div className={`app-ui-layer relative z-10 min-h-[100dvh] bg-[#f8fafc] flex flex-col font-sans antialiased ${isLandingPage ? 'overflow-hidden h-[100dvh]' : ''}`}>
        <Header 
          onOpenHistory={() => setShowHistory(true)} 
          onOpenAdmin={() => setShowAdmin(true)}
          onOpenAnalytics={() => setShowAnalytics(true)}
          onBackHome={() => setIsLandingPage(true)} 
        />
        
        {!isLandingPage && (
          <>
            <div className="bg-white border-b border-gray-100 px-6 py-4 shadow-sm overflow-x-auto">
              <div className="max-w-md mx-auto flex justify-between items-center min-w-[320px] relative px-2">
                <div className="absolute top-1/2 left-0 w-full h-[2px] bg-gray-100 -translate-y-1/2 z-0"></div>
                <div className="absolute top-1/2 left-0 h-[2px] bg-[#FFCD00] -translate-y-1/2 z-0 transition-all duration-500" style={{ width: `${(currentStep - 1) * 25}%` }}></div>
                {[1, 2, 3, 4, 5].map(step => (
                  <button key={step} onClick={() => step < currentStep && isStepValid(step) && setCurrentStep(step)} className="relative z-10 flex flex-col items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-black transition-all duration-300 shadow-sm border-2 ${
                      currentStep === step ? 'bg-[#FFCD00] border-[#FFCD00] text-[#121d28] scale-110 shadow-lg' : 
                      currentStep > step ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-gray-200 text-gray-400'
                    }`}>
                      {currentStep > step ? <i className="fas fa-check text-[10px]"></i> : step}
                    </div>
                    <span className={`text-[8px] font-bold mt-1.5 uppercase tracking-tighter ${currentStep === step ? 'text-[#121d28]' : 'text-gray-400'}`}>
                      {step === 1 ? 'Cadastro' : step === 2 ? 'EQUIPE' : step === 3 ? 'VERIFICAÇÃO' : step === 4 ? 'CALIBRAÇÃO' : 'RESULTADO'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <main className="flex-1 max-w-md mx-auto w-full p-5 pb-32">
              {currentStep === 1 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white p-6 rounded-[2.2rem] shadow-xl border border-gray-50 space-y-4">
                    <h2 className="text-xs font-black text-[#121d28] uppercase tracking-[0.2em] flex items-center gap-2">
                      <i className="fas fa-user-circle text-[#FFCD00]"></i> Responsável Técnico
                    </h2>
                    <div className="space-y-3">
                      <input type="text" disabled={isReadOnly} value={report.responsible.name} onChange={(e) => updateResponsible('name', e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:ring-2 focus:ring-[#FFCD00]/20 transition-all" placeholder="Nome Completo" />
                      <input type="text" inputMode="numeric" disabled={isReadOnly} value={report.responsible.registration} onChange={(e) => updateResponsible('registration', e.target.value.replace(/\D/g, ''))} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:ring-2 focus:ring-[#FFCD00]/20 transition-all" placeholder="Matrícula Anglo" />
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-[2.2rem] shadow-xl border border-gray-50 space-y-4">
                    <h2 className="text-xs font-black text-[#121d28] uppercase tracking-[0.2em] flex items-center gap-2">
                      <i className="fas fa-barcode text-[#FFCD00]"></i> Identificação do Ativo
                    </h2>
                    <div className="grid grid-cols-2 gap-4">
                      <select disabled={isReadOnly} value={report.equipment.tagAit} onChange={(e) => updateEquipment('tagAit', e.target.value)} className="w-full bg-blue-50 border border-blue-100 rounded-2xl px-4 py-4 text-xs font-black uppercase outline-none">
                        <option value="">TAG Analisador</option>
                        {Object.keys(TAG_CORRELATION).sort().map(tag => <option key={tag} value={tag}>{tag}</option>)}
                      </select>
                      <div className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-4 py-4 text-xs font-black text-gray-400 flex items-center">
                        {report.equipment.tagEquipment || 'TAG Equip.'}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Nº Ordem de Serviço *</label>
                      <input type="text" inputMode="numeric" disabled={isReadOnly} value={report.equipment.osNumber} onChange={(e) => updateEquipment('osNumber', e.target.value.replace(/\D/g, ''))} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none" placeholder="Ex: 123456" />
                    </div>
                    <div className="space-y-1.5 pt-2">
                      <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Motivo da Intervenção *</label>
                      <select disabled={isReadOnly} value={report.equipment.motive} onChange={(e) => updateEquipment('motive', e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none">
                        <option value="">Selecione o Motivo</option>
                        {CALIBRATION_MOTIVES.map(motive => <option key={motive} value={motive}>{motive}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 2 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white p-6 rounded-[2.2rem] shadow-xl border border-gray-50 space-y-5">
                    <h2 className="text-xs font-black text-[#121d28] uppercase tracking-[0.2em] flex items-center gap-2">
                      <i className="fas fa-microchip text-[#FFCD00]"></i> Configuração do Ponto
                    </h2>
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Instrução de Trabalho (I.T.)</label>
                        <input type="text" disabled={isReadOnly} value={report.equipment.itNumber || NORMATIVE_REF_DEFAULT} onChange={(e) => updateEquipment('itNumber', e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Modelo do Sensor/Eletrodo</label>
                        <input type="text" disabled={isReadOnly} value={report.equipment.model} onChange={(e) => updateEquipment('model', e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Validade Solução Tampão pH 7.00</label>
                          <input type="date" disabled={isReadOnly} value={report.solutions[0].expiryDate} onChange={(e) => updateSolution(0, 'expiryDate', e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-gray-400 uppercase ml-1">Validade Solução Tampão pH 10.00</label>
                          <input type="date" disabled={isReadOnly} value={report.solutions[1].expiryDate} onChange={(e) => updateSolution(1, 'expiryDate', e.target.value)} className="w-full bg-gray-50 border border-gray-100 rounded-2xl px-5 py-4 text-sm font-bold outline-none" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 3 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white p-6 rounded-[2.2rem] shadow-xl border border-gray-50 space-y-6">
                    <h2 className="text-xs font-black text-[#121d28] uppercase tracking-[0.2em] flex items-center gap-2">
                      <i className="fas fa-microscope text-[#FFCD00]"></i> Verificação de Instrumento
                    </h2>
                    <div className="bg-blue-50/50 p-6 rounded-[2rem] border-2 border-blue-100 text-center shadow-inner">
                      <label className="block text-[10px] font-black text-blue-800 uppercase tracking-widest mb-3">Temperatura Amostra (°C)</label>
                      <input type="number" step="0.1" disabled={isReadOnly} value={report.verification.temperature} onChange={(e) => updateVerification('temperature', parseFloat(e.target.value))} className="w-28 text-center bg-white border-2 border-blue-200 rounded-2xl py-4 text-2xl font-black text-blue-900 shadow-md outline-none" />
                    </div>
                    {[7, 10].map(val => (
                      <div key={val} className="p-5 rounded-[2rem] border-2 border-gray-100 bg-gray-50/30 space-y-4">
                        <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                          <span className="text-[11px] font-black text-gray-700 uppercase tracking-wider">Padrão: pH {val === 7 ? '7,00' : '10,00'}</span>
                          <div className="flex flex-col items-end gap-1">
                            <div className="px-3 py-1 bg-blue-100 rounded-xl">
                              <span className="text-[9px] font-black text-blue-700 uppercase">Ref: {val === 7 ? report.verification.samplePh7.toFixed(2) : report.verification.samplePh10.toFixed(2)}</span>
                            </div>
                            <div className={`px-3 py-1 rounded-xl ${Math.abs(val === 7 ? report.verification.error7 : report.verification.error10) <= TOLERANCE_PERCENTAGE ? 'bg-emerald-100' : 'bg-red-100'}`}>
                              <span className={`text-[9px] font-black uppercase ${Math.abs(val === 7 ? report.verification.error7 : report.verification.error10) <= TOLERANCE_PERCENTAGE ? 'text-emerald-700' : 'text-red-700'}`}>
                                Erro: {(val === 7 ? report.verification.error7 : report.verification.error10).toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-gray-400 uppercase ml-1">Valor Lido (pH)</label>
                            <input type="number" step="0.01" disabled={isReadOnly} value={val === 7 ? report.verification.indicatedPh7 : report.verification.indicatedPh10} onChange={(e) => updateVerification(val === 7 ? 'indicatedPh7' : 'indicatedPh10', parseFloat(e.target.value))} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-black text-gray-800 outline-none focus:border-[#FFCD00]" />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-gray-400 uppercase ml-1">Leitura (mV)</label>
                            <input type="number" step="1" disabled={isReadOnly} value={val === 7 ? report.verification.mV7 : report.verification.mV10} onChange={(e) => updateVerification(val === 7 ? 'mV7' : 'mV10', parseFloat(e.target.value))} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-black text-gray-800 outline-none focus:border-[#FFCD00]" />
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className={`p-6 rounded-[2.2rem] border-2 text-center transition-all ${report.verification.result === 'Aprovado' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'}`}>
                       <div className="flex justify-between items-center mb-5">
                          <div className="text-left">
                            <span className="text-[9px] font-black text-gray-400 uppercase block mb-1">Slope Calculado</span>
                            <span className={`text-2xl font-black ${currentVerifSlope >= 90 && currentVerifSlope <= 110 ? 'text-emerald-700' : 'text-red-700'}`}>
                              {currentVerifSlope.toFixed(1)}%
                            </span>
                          </div>
                          <div className={`px-5 py-2.5 rounded-2xl text-[11px] font-black uppercase text-white shadow-lg ${report.verification.result === 'Aprovado' ? 'bg-emerald-500' : 'bg-red-500'}`}>
                            {report.verification.result === 'Aprovado' ? '✓ Aprovado' : 'X Reprovado'}
                          </div>
                       </div>
                       {report.verification.result === 'Aprovado' && (
                         <button onClick={() => { setCalibrationSkipped(true); setCurrentStep(5); }} className="w-full mt-2 bg-white text-emerald-600 border-2 border-emerald-200 py-4 rounded-2xl text-[10px] font-black uppercase shadow-sm active:scale-95 transition-all">Pular Ajuste (Sensor Estável)</button>
                       )}
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 4 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-white p-6 rounded-[2.2rem] shadow-xl border border-gray-50 space-y-6">
                    <h2 className="text-xs font-black text-[#121d28] uppercase tracking-[0.2em] flex items-center gap-2">
                      <i className="fas fa-tools text-[#FFCD00]"></i> Calibração Final
                    </h2>
                    <div className="bg-blue-50/50 p-6 rounded-[2rem] border-2 border-blue-100 text-center shadow-inner">
                      <label className="block text-[10px] font-black text-blue-800 uppercase tracking-widest mb-3">Temperatura Calibração (°C)</label>
                      <input type="number" step="0.1" disabled={isReadOnly} value={report.calibration.temperature} onChange={(e) => updateCalibration('temperature', parseFloat(e.target.value))} className="w-28 text-center bg-white border-2 border-blue-200 rounded-2xl py-4 text-2xl font-black text-blue-900 shadow-md outline-none" />
                    </div>
                    {[7, 10].map(val => (
                      <div key={val} className="p-5 rounded-[2rem] border-2 border-gray-100 bg-gray-50/30 space-y-4">
                        <div className="flex justify-between items-center border-b border-gray-100 pb-3">
                          <span className="text-[11px] font-black text-gray-700 uppercase tracking-wider">Final: pH {val === 7 ? '7,00' : '10,00'}</span>
                          <div className="flex flex-col items-end gap-1">
                            <div className="px-3 py-1 bg-blue-100 rounded-xl">
                              <span className="text-[9px] font-black text-blue-700 uppercase">Ref: {val === 7 ? report.calibration.samplePh7.toFixed(2) : report.calibration.samplePh10.toFixed(2)}</span>
                            </div>
                            <div className={`px-3 py-1 rounded-xl ${Math.abs(val === 7 ? report.calibration.error7 : report.calibration.error10) <= TOLERANCE_PERCENTAGE ? 'bg-emerald-100' : 'bg-red-100'}`}>
                              <span className={`text-[9px] font-black uppercase ${Math.abs(val === 7 ? report.calibration.error7 : report.calibration.error10) <= TOLERANCE_PERCENTAGE ? 'text-emerald-700' : 'text-red-700'}`}>
                                Erro: {(val === 7 ? report.calibration.error7 : report.calibration.error10).toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-gray-400 uppercase ml-1">pH Final (Lido)</label>
                            <input type="number" step="0.01" disabled={isReadOnly} value={val === 7 ? report.calibration.indicatedPh7 : report.calibration.indicatedPh10} onChange={(e) => updateCalibration(val === 7 ? 'indicatedPh7' : 'indicatedPh10', parseFloat(e.target.value))} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-black text-gray-800 outline-none focus:border-[#FFCD00]" />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[9px] font-black text-gray-400 uppercase ml-1">Leitura mV</label>
                            <input type="number" step="1" disabled={isReadOnly} value={val === 7 ? report.calibration.mV7 : report.calibration.mV10} onChange={(e) => updateCalibration(val === 7 ? 'mV7' : 'mV10', parseFloat(e.target.value))} className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-black text-gray-800 outline-none focus:border-[#FFCD00]" />
                          </div>
                        </div>
                      </div>
                    ))}
                    <div className={`p-6 rounded-[2.2rem] border-2 text-center transition-all bg-gray-50 border-gray-200 shadow-sm`}>
                       <div className="flex flex-col items-center justify-center space-y-2">
                          <label className="text-center block text-[10px] font-black text-[#121d28] uppercase ml-1">Slope Final do Analisador (%)</label>
                          <input type="number" step="0.1" disabled={isReadOnly} value={report.calibration.slope} onChange={(e) => updateCalibration('slope', parseFloat(e.target.value))} className="w-full bg-white border border-[#FFCD00]/30 rounded-2xl px-5 py-5 text-3xl font-black text-[#FFCD00] text-center shadow-lg outline-none" />
                       </div>
                    </div>
                  </div>
                </div>
              )}

              {currentStep === 5 && (
                <div className="space-y-6 animate-fadeIn">
                  <div className="bg-[#121d28] p-10 rounded-[2.8rem] shadow-2xl text-center border-t-8 border-[#FFCD00]">
                     <span className="text-[11px] font-black text-[#FFCD00] uppercase tracking-[0.4em] mb-4 block">Status Metrológico</span>
                     <div className={`text-3xl font-black mb-1 ${finalStatus === 'Conforme' ? 'text-green-400' : 'text-red-400'}`}>
                       {finalStatus === 'Conforme' ? '✓ CONFORME' : 'X NÃO CONFORME'}
                     </div>
                     {calibrationSkipped && (
                       <div className="mt-2 text-[8px] font-black text-blue-400 uppercase tracking-widest border border-blue-500/20 py-1 px-4 inline-block rounded-lg">Ajuste Omitido / Sensor Estável</div>
                     )}
                  </div>

                  <div className="bg-white p-6 rounded-[2.2rem] shadow-xl border border-gray-100 space-y-6">
                    <h3 className="text-xs font-black text-[#121d28] uppercase tracking-[0.2em] flex items-center gap-2 border-b border-gray-100 pb-3">
                      <i className="fas fa-clipboard-list text-[#FFCD00]"></i> Resumo Executivo
                    </h3>
                    <div className="space-y-2">
                      <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase">
                        <span>TAG Analisador:</span>
                        <span className="text-[#121d28] font-black">{report.equipment.tagAit}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-gray-500 uppercase">
                        <span>Executado por:</span>
                        <span className="text-[#121d28] font-black">{report.responsible.name}</span>
                      </div>
                    </div>

                    <div className="bg-gray-50 p-5 rounded-2xl border border-gray-100 space-y-4 shadow-inner">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-black text-blue-800 uppercase tracking-wider font-mono">Dados de Verificação</span>
                        <span className={`px-3 py-1 rounded text-[9px] font-black uppercase text-white shadow-sm ${report.verification.result === 'Aprovado' ? 'bg-emerald-500' : 'bg-red-500'}`}>
                          {report.verification.result}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <p className="text-[8px] text-gray-400 font-black uppercase">Erro pH 7.00</p>
                          <p className={`text-sm font-black ${Math.abs(report.verification.error7) <= TOLERANCE_PERCENTAGE ? 'text-emerald-600' : 'text-red-600'}`}>
                            {report.verification.error7.toFixed(2)}%
                          </p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-[8px] text-gray-400 font-black uppercase">Erro pH 10.00</p>
                          <p className={`text-sm font-black ${Math.abs(report.verification.error10) <= TOLERANCE_PERCENTAGE ? 'text-emerald-600' : 'text-red-600'}`}>
                            {report.verification.error10.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                      <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
                        <span className="text-[9px] font-bold text-gray-500 uppercase italic">Slope (Sensibilidade):</span>
                        <span className="text-[11px] font-black text-gray-800 bg-white px-2 py-0.5 rounded border border-gray-200 shadow-sm">{currentVerifSlope.toFixed(1)}%</span>
                      </div>
                    </div>

                    <div className="bg-[#121d28]/5 p-5 rounded-2xl border border-gray-200 space-y-4">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-[10px] font-black text-gray-800 uppercase tracking-wider font-mono">Dados de Calibração Final</span>
                        <span className="px-3 py-1 rounded bg-gray-200 text-[9px] font-black uppercase text-gray-600 border border-gray-300">
                          {calibrationSkipped ? 'ESTÁVEL' : 'CALIBRADO'}
                        </span>
                      </div>
                      {!calibrationSkipped ? (
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-1">
                            <p className="text-[8px] text-gray-400 font-black uppercase">Erro Final 7.00</p>
                            <p className="text-sm font-black text-emerald-600">{report.calibration.error7.toFixed(2)}%</p>
                          </div>
                          <div className="space-y-1">
                            <p className="text-[8px] text-gray-400 font-black uppercase">Erro Final 10.00</p>
                            <p className="text-sm font-black text-emerald-600">{report.calibration.error10.toFixed(2)}%</p>
                          </div>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 p-2 bg-blue-50 rounded-xl border border-blue-100">
                          <i className="fas fa-info-circle text-blue-500 text-xs"></i>
                          <p className="text-[9px] font-bold text-blue-700 italic leading-tight">Ajuste omitido: o equipamento operou em regime estável e conforme na verificação.</p>
                        </div>
                      )}
                      <div className="pt-3 border-t border-gray-200 flex justify-between items-center">
                        <span className="text-[9px] font-bold text-gray-500 uppercase italic">Slope Final:</span>
                        <span className="text-[11px] font-black text-gray-800 bg-white px-2 py-0.5 rounded border border-gray-200 shadow-sm">{report.calibration.slope.toFixed(1)}%</span>
                      </div>
                    </div>
                  </div>
                  
                  <AIInsights insight={aiInsight} loading={loadingAI} onRefresh={handleAIAnalysis} />
                  
                  <div className="bg-white p-5 rounded-[2rem] shadow-lg border border-gray-100 space-y-4">
                     <textarea disabled={isReadOnly} value={report.observations} onChange={(e) => setReport(prev => ({ ...prev, observations: e.target.value }))} className="w-full bg-gray-50 border border-gray-100 rounded-2xl p-4 text-xs font-bold h-24 outline-none focus:ring-2 focus:ring-[#FFCD00]/20" placeholder="Observações de campo..."></textarea>
                     {!isReadOnly && !isSavedSuccess && (
                       <button onClick={handleSaveData} disabled={isSaving} className="w-full bg-[#121d28] text-white py-5 rounded-[1.8rem] font-black text-xs uppercase shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-transform">
                         {isSaving ? <i className="fas fa-spinner animate-spin"></i> : <i className="fas fa-save"></i>} Salvar Registro (Cloud)
                       </button>
                     )}
                     <div className="grid grid-cols-2 gap-4">
                        <button onClick={handleOpenPreview} className="w-full bg-white text-[#121d28] border-2 border-[#121d28] py-4 rounded-[1.5rem] font-black text-[10px] uppercase shadow-sm active:scale-95 transition-transform">Certificado PDF</button>
                        <button onClick={handleWhatsappShare} className="w-full bg-[#25D366] text-white py-4 rounded-[1.5rem] font-black text-[10px] uppercase shadow-sm active:scale-95 transition-transform">WhatsApp</button>
                     </div>
                  </div>
                </div>
              )}
            </main>

            {!isSavedSuccess && (
              <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-gray-100 p-6 pb-12 flex items-center justify-between z-40 shadow-xl">
                <button onClick={prevStep} disabled={currentStep === 1} className="w-14 h-14 flex items-center justify-center rounded-2xl font-black text-lg text-gray-400 bg-gray-50 active:scale-95 transition-transform">
                  <i className="fas fa-arrow-left"></i>
                </button>
                <button 
                  onClick={nextStep} 
                  disabled={currentStep === 5 || (!isReadOnly && !isStepValid(currentStep))} 
                  className={`flex-1 ml-4 h-14 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg active:scale-95 transition-all ${
                    (currentStep === 5 || (!isReadOnly && !isStepValid(currentStep))) ? 'bg-gray-100 text-gray-300' : 'bg-[#FFCD00] text-[#121d28]'
                  }`}
                >
                  {currentStep === 3 ? 'Prosseguir' : currentStep === 4 ? 'Resultado Final' : currentStep === 5 ? 'Ciclo Concluído' : 'Avançar'}
                </button>
              </div>
            )}
          </>
        )}

        {/* Landing Page */}
        {isLandingPage && (
          <div className="flex-1 flex flex-col items-center justify-between p-6 bg-[#121d28] text-white animate-fadeIn relative overflow-hidden h-[100dvh]">
            <div className="absolute inset-0 pointer-events-none opacity-30">
               <div className="absolute top-[-5%] left-[-15%] w-[100%] h-[100%] bg-[#FFCD00]/5 rounded-full blur-[120px] animate-pulse"></div>
            </div>
            <div className="w-full flex flex-col items-center pt-12 relative z-10 text-center">
              <div className="relative mb-10 group">
                <div className="relative bg-[#1a2b3b] p-6 rounded-[2.5rem] border border-white/10 shadow-2xl">
                  <div className="w-16 h-16 bg-[#FFCD00] rounded-[1.8rem] flex items-center justify-center text-[#121d28] text-4xl shadow-xl">
                    <i className="fas fa-microscope"></i>
                  </div>
                </div>
              </div>
              <h1 className="text-[2.6rem] font-black tracking-tighter uppercase italic leading-none drop-shadow-lg">pH-CALIB <span className="text-[#FFCD00]">PRO</span></h1>
              <div className="flex items-center gap-6 mt-8">
                <div className="h-[2px] w-12 bg-gradient-to-r from-transparent to-white/30"></div>
                <div className="w-2.5 h-2.5 rounded-full border-2 border-[#FFCD00]/40 animate-pulse"></div>
                <div className="h-[2px] w-12 bg-gradient-to-l from-transparent to-white/30"></div>
              </div>
            </div>
            <div className="w-full max-w-sm flex flex-col gap-4 relative z-10 mb-6">
              <button onClick={handleNewCalibration} className="group relative bg-white p-8 rounded-[3rem] shadow-2xl transition-all border-b-[10px] border-gray-100 flex items-center gap-6 active:scale-95 transition-transform">
                <div className="w-14 h-14 bg-[#FFCD00] rounded-[1.5rem] flex items-center justify-center text-2xl text-[#121d28] shadow-lg"><i className="fas fa-plus"></i></div>
                <div className="text-left">
                  <h3 className="text-[1.4rem] font-black text-[#121d28] uppercase leading-none tracking-tight">Nova Calibração</h3>
                  <p className="text-[10px] text-gray-400 font-bold uppercase mt-2">Calibração de pH</p>
                </div>
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button onClick={() => setShowAnalytics(true)} className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[2.2rem] flex flex-col items-center active:scale-95 transition-transform"><i className="fas fa-chart-line text-lg text-blue-400 mb-3"></i><h3 className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Gráficos</h3></button>
                <button onClick={() => setShowHistory(true)} className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[2.2rem] flex flex-col items-center active:scale-95 transition-transform"><i className="fas fa-database text-lg text-[#FFCD00] mb-3"></i><h3 className="text-[10px] font-black text-white uppercase tracking-widest leading-none">Histórico</h3></button>
              </div>
            </div>
            <div className="w-full flex flex-col items-center pb-8 relative z-10 text-center">
              <p className="text-[12px] font-black text-white uppercase tracking-[0.4em]">Anglo American Brasil</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase mt-2">Coordenação de Automação & Instrumentação</p>
            </div>
          </div>
        )}

        {showPreview && (
          <div className="fixed inset-0 z-[100] bg-black/95 flex flex-col">
            <div className="bg-[#121d28] text-white p-5 flex justify-between items-center shadow-lg">
              <span className="text-[10px] font-black uppercase tracking-widest">Protocolo Anglo American</span>
              <div className="flex gap-3">
                <button onClick={() => setShowPreview(false)} className="px-5 py-2.5 bg-white/10 rounded-xl text-[10px] font-black uppercase">Fechar</button>
                <button 
                  onClick={handleFinalPrint} 
                  disabled={isGeneratingPdf}
                  className="px-5 py-2.5 bg-[#FFCD00] text-[#121d28] rounded-xl text-[10px] font-black uppercase shadow-lg flex items-center gap-2"
                >
                  {isGeneratingPdf ? <i className="fas fa-spinner animate-spin"></i> : <i className="fas fa-file-download"></i>}
                  Gerar PDF
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex justify-center bg-gray-200/50 backdrop-blur-sm">
              <div className="origin-top scale-[0.95] sm:scale-100">
                 <div className="paper-a4">
                    <ReportPrintable data={report} className="h-full flex flex-col justify-between" calibrationSkipped={calibrationSkipped} />
                 </div>
              </div>
            </div>
          </div>
        )}

        {showHistory && <HistoryView history={history} onClose={() => setShowHistory(false)} onView={handleLoadFromHistory} />}
        {showAdmin && <AdminView history={history} onClose={() => setShowAdmin(false)} onDelete={handleDeleteReport} />}
        {showAnalytics && <PerformanceAnalytics history={history} onClose={() => setShowAnalytics(false)} />}
      </div>

      {/* PRINT LAYER: Hidden on Screen, Visible on Print (Browser Native) */}
      <div className="print-layer">
        <ReportPrintable data={report} calibrationSkipped={calibrationSkipped} className="" />
      </div>

      {/* 
          PDF EXPORT SOURCE: Only rendered when requested to avoid visual artifacts.
          Positioned far off-screen via CSS .pdf-export-source
      */}
      {(showPreview || isGeneratingPdf || !isLandingPage) && (
        <div id="hidden-pdf-source" className="pdf-export-source">
           <ReportPrintable data={report} calibrationSkipped={calibrationSkipped} className="h-full flex flex-col justify-between" />
        </div>
      )}
    </>
  );
};

export default App;
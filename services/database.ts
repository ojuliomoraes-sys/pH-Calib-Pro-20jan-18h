import { supabase } from './supabase';
import { ReportData } from '../types';

export const dbService = {
  /**
   * Busca todos os relatórios salvos no banco de dados.
   */
  async getAllReports(): Promise<ReportData[]> {
    try {
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Erro ao buscar relatórios:', error);
        return [];
      }

      // Mapeia o resultado do banco (coluna payload) de volta para o tipo ReportData
      return data.map((row: any) => row.payload as ReportData);
    } catch (e) {
      console.error('Erro inesperado ao buscar relatórios:', e);
      return [];
    }
  },

  /**
   * Salva ou atualiza um relatório no banco de dados.
   */
  async saveReport(report: ReportData): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('reports')
        .upsert({
          id: report.id,
          tag_ait: report.equipment.tagAit,
          status: report.status,
          payload: report,
          created_at: new Date().toISOString()
        }, { onConflict: 'id' });

      if (error) {
        console.error('Erro ao salvar relatório:', error);
        return false;
      }
      return true;
    } catch (e) {
      console.error('Erro inesperado ao salvar:', e);
      return false;
    }
  },

  /**
   * Remove um relatório do banco de dados.
   */
  async deleteReport(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('reports')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Erro ao deletar relatório:', error);
        return false;
      }
      return true;
    } catch (e) {
      console.error('Erro inesperado ao deletar:', e);
      return false;
    }
  }
};
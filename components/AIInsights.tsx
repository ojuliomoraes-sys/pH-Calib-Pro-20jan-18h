
import React from 'react';
import { AIInsight } from '../types';

interface AIInsightsProps {
  insight: AIInsight | null;
  loading: boolean;
  onRefresh: () => void;
}

const AIInsights: React.FC<AIInsightsProps> = ({ insight, loading, onRefresh }) => {
  if (!insight && !loading) return null;

  return (
    <div className="bg-blue-50 border-2 border-blue-200 rounded-2xl p-5 no-print shadow-sm">
      <div className="flex justify-between items-center mb-3">
        <div className="flex items-center gap-2 text-blue-800">
          <i className="fas fa-robot text-xl"></i>
          <h3 className="font-bold text-sm">Anglo Insights IA</h3>
        </div>
        <button 
          onClick={onRefresh}
          className="bg-white p-2 rounded-full text-blue-600 shadow-sm disabled:opacity-50"
          disabled={loading}
        >
          <i className={`fas fa-sync-alt ${loading ? 'animate-spin' : ''}`}></i>
        </button>
      </div>

      {loading ? (
        <div className="animate-pulse space-y-2">
          <div className="h-3 bg-blue-200 rounded w-full"></div>
          <div className="h-3 bg-blue-200 rounded w-2/3"></div>
        </div>
      ) : insight && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-[10px] font-black ${insight.isValid ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}`}>
              {insight.isValid ? 'APROVADO PELA IA' : 'ALERTA TÉCNICO'}
            </span>
          </div>
          
          <p className="text-xs text-gray-700 font-medium leading-relaxed italic">
            "{insight.recommendation}"
          </p>
          
          {insight.anomalies.length > 0 && (
            <div className="bg-white p-3 rounded-xl border border-blue-100">
              <ul className="space-y-2">
                {insight.anomalies.map((anno, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-[10px] text-red-600 font-bold">
                    <i className="fas fa-exclamation-triangle mt-0.5"></i>
                    <span>{anno}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AIInsights;

import React from 'react';
import { Team, Stock } from '../types';
import { Trophy, TrendingUp, TrendingDown, RefreshCcw, Medal } from 'lucide-react';

interface SettlementScreenProps {
  teams: Team[];
  stocks: Stock[];
  onRestart: () => void;
}

const SettlementScreen: React.FC<SettlementScreenProps> = ({ teams, stocks, onRestart }) => {
  // Calculate final statistics for each team
  const rankedTeams = teams.map(team => {
    let stockValue = 0;
    Object.entries(team.portfolio).forEach(([stockId, qty]) => {
      const stock = stocks.find(s => s.id === stockId);
      if (stock) {
        stockValue += stock.price * qty;
      }
    });
    
    const totalAssets = team.cash + stockValue;
    const pnl = totalAssets - team.initialCash;
    const pnlPercent = (pnl / team.initialCash) * 100;

    return {
      ...team,
      stockValue,
      totalAssets,
      pnl,
      pnlPercent
    };
  }).sort((a, b) => b.totalAssets - a.totalAssets); // Sort by highest assets

  const winner = rankedTeams[0];

  return (
    <div className="min-h-screen bg-finance-dark flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Ambience */}
      <div className="absolute inset-0 z-0">
         <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[100px] animate-pulse-slow"></div>
         <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-600/20 rounded-full blur-[100px] animate-pulse-slow"></div>
      </div>

      <div className="relative z-10 w-full max-w-5xl">
        
        {/* Header */}
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 mb-6 shadow-lg shadow-orange-500/30 animate-bounce">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2 tracking-tight">交易模擬結束</h1>
          <p className="text-slate-400 text-lg">最終結算與績效報告</p>
        </div>

        {/* Winner Card */}
        {winner && (
          <div className="mb-8 bg-gradient-to-r from-yellow-900/40 to-orange-900/40 border border-yellow-500/30 rounded-2xl p-6 flex flex-col md:flex-row items-center justify-between shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 via-orange-300 to-yellow-400"></div>
             <div className="flex items-center gap-4 mb-4 md:mb-0">
                <div className="w-16 h-16 rounded-full bg-yellow-500/20 flex items-center justify-center border-2 border-yellow-500">
                    <span className="text-3xl">👑</span>
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-yellow-100">{winner.name}</h2>
                    <span className="text-yellow-400 text-sm font-semibold uppercase tracking-wider">總冠軍</span>
                </div>
             </div>
             <div className="flex gap-8 text-center">
                 <div>
                     <span className="block text-xs text-yellow-500/80 mb-1 uppercase tracking-wider">最終資產</span>
                     <span className="text-3xl font-mono font-bold text-white">${Math.round(winner.totalAssets).toLocaleString()}</span>
                 </div>
                 <div>
                     <span className="block text-xs text-yellow-500/80 mb-1 uppercase tracking-wider">總回報率</span>
                     <span className={`text-3xl font-mono font-bold ${winner.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                         {winner.pnl >= 0 ? '+' : ''}{winner.pnlPercent.toFixed(2)}%
                     </span>
                 </div>
             </div>
          </div>
        )}

        {/* Ranking Table */}
        <div className="bg-slate-800/50 backdrop-blur-md rounded-2xl border border-slate-700/50 shadow-xl overflow-hidden">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-900/50 text-slate-400 text-xs uppercase tracking-wider border-b border-slate-700/50">
                            <th className="p-4 text-center w-16">排名</th>
                            <th className="p-4">隊伍名稱</th>
                            <th className="p-4 text-right">現金餘額</th>
                            <th className="p-4 text-right">股票市值</th>
                            <th className="p-4 text-right">總資產</th>
                            <th className="p-4 text-right">總盈虧</th>
                            <th className="p-4 text-center">交易次數</th>
                            <th className="p-4 text-right">支付手續費</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-700/50 text-sm">
                        {rankedTeams.map((team, index) => (
                            <tr key={team.id} className="hover:bg-slate-700/30 transition-colors">
                                <td className="p-4 text-center font-bold text-slate-300">
                                    {index === 0 ? <Medal className="w-5 h-5 text-yellow-500 mx-auto" /> : 
                                     index === 1 ? <Medal className="w-5 h-5 text-slate-400 mx-auto" /> :
                                     index === 2 ? <Medal className="w-5 h-5 text-orange-700 mx-auto" /> :
                                     index + 1}
                                </td>
                                <td className="p-4 font-semibold text-white">{team.name}</td>
                                <td className="p-4 text-right font-mono text-slate-400">${Math.floor(team.cash).toLocaleString()}</td>
                                <td className="p-4 text-right font-mono text-slate-400">${Math.round(team.stockValue).toLocaleString()}</td>
                                <td className="p-4 text-right font-mono font-bold text-blue-300">${Math.round(team.totalAssets).toLocaleString()}</td>
                                <td className={`p-4 text-right font-mono font-bold ${team.pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                                    <div className="flex items-center justify-end gap-1">
                                        {team.pnl >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                        {team.pnl >= 0 ? '+' : ''}{Math.round(team.pnl).toLocaleString()} ({team.pnlPercent.toFixed(1)}%)
                                    </div>
                                </td>
                                <td className="p-4 text-center font-mono text-slate-400">{team.tradeCount}</td>
                                <td className="p-4 text-right font-mono text-red-400/80">-${Math.round(team.totalFees).toLocaleString()}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>

        {/* Action Button */}
        <div className="mt-8 flex justify-center">
            <button 
                onClick={onRestart}
                className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all transform hover:scale-105 active:scale-95"
            >
                <RefreshCcw className="w-5 h-5" />
                返回首頁 (重新開始)
            </button>
        </div>

      </div>
    </div>
  );
};

export default SettlementScreen;
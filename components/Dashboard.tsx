import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Team, Stock, Candle, NewsItem } from '../types';
import { LayoutDashboard, Users, LogOut, TrendingUp, TrendingDown, DollarSign, Activity, Briefcase, Calendar, BarChart2, Lightbulb, X, Radio, Newspaper, ArrowUpRight, ArrowDownRight, Megaphone, AlertCircle, Pause, Play, PieChart } from 'lucide-react';

interface DashboardProps {
  teams: Team[];
  onGameEnd: () => void;
  stocks: Stock[];
  currentDate: Date;
  onTrade: (teamId: number, stockId: string, type: 'BUY' | 'SELL', quantity: number) => void;
  news: NewsItem[];
  isPaused: boolean;
  onTogglePause: () => void;
  onTriggerBoom: () => void;
  onTriggerCrisis: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ teams, onGameEnd, stocks, currentDate, onTrade, news, isPaused, onTogglePause, onTriggerBoom, onTriggerCrisis }) => {
  const [selectedTeamId, setSelectedTeamId] = useState<number>(teams.length > 0 ? teams[0].id : 0);
  const [selectedStockId, setSelectedStockId] = useState<string>(stocks.length > 0 ? stocks[0].id : '');
  const [tradeAmount, setTradeAmount] = useState<string>('100');
  const [tradeType, setTradeType] = useState<'BUY' | 'SELL'>('BUY');
  const [showHint, setShowHint] = useState(false);
  const [viewingTeam, setViewingTeam] = useState<Team | null>(null);
  const newsEndRef = useRef<HTMLDivElement>(null);

  // Ensure valid selection if stocks change
  useEffect(() => {
    if (selectedStockId === '' && stocks.length > 0) {
      setSelectedStockId(stocks[0].id);
    }
  }, [stocks, selectedStockId]);

  const activeStock = stocks.find(s => s.id === selectedStockId) || stocks[0];
  const selectedTeam = teams.find(t => t.id === selectedTeamId);

  // Calculate Total Equity for sorting
  const getTeamEquity = (team: Team) => {
    let stockValue = 0;
    Object.entries(team.portfolio).forEach(([stockId, qty]) => {
      const stock = stocks.find(s => s.id === stockId);
      if (stock) {
        stockValue += stock.price * qty;
      }
    });
    return team.cash + stockValue;
  };

  const sortedTeams = [...teams].sort((a, b) => {
    return getTeamEquity(b) - getTeamEquity(a);
  });

  const getStockPerformance = (stock: Stock) => {
    if (!stock || stock.history.length < 2) {
      return { change: 0, percent: 0, isUp: true };
    }
    const prevClose = stock.history[stock.history.length - 2].close;
    const change = stock.price - prevClose;
    const percent = prevClose > 0 ? (change / prevClose) * 100 : 0;
    return { change, percent, isUp: change >= 0 };
  };

  const handleExecuteTrade = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = parseInt(tradeAmount, 10);
    if (qty > 0 && selectedTeamId && selectedStockId) {
      onTrade(selectedTeamId, selectedStockId, tradeType, qty);
    }
  };

  const formatDate = (date: Date) => {
    const yyyy = date.getFullYear();
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const dd = String(date.getDate()).padStart(2, '0');
    const days = ['日', '一', '二', '三', '四', '五', '六'];
    const dayName = days[date.getDay()];
    return `${yyyy}/${mm}/${dd} 星期${dayName}`;
  };

  // --- Candlestick Chart Logic ---
  const renderCandlestickChart = (stock: Stock) => {
    if (!stock || stock.history.length === 0) return null;

    const history = stock.history;
    const minPrice = Math.min(...history.map(c => c.low)) * 0.99;
    const maxPrice = Math.max(...history.map(c => c.high)) * 1.01;
    const range = maxPrice - minPrice;
    
    // SVG Dimensions & Margins for Axes
    const svgWidth = 1000;
    const svgHeight = 400;
    const margin = { top: 20, right: 60, bottom: 40, left: 10 };
    const chartWidth = svgWidth - margin.left - margin.right;
    const chartHeight = svgHeight - margin.top - margin.bottom;

    const candleWidth = (chartWidth / history.length) * 0.6;
    const spacing = (chartWidth / history.length);

    const getY = (price: number) => chartHeight - ((price - minPrice) / range) * chartHeight;
    const getX = (index: number) => index * spacing + margin.left;

    // Generate Y-Axis Ticks (Price)
    const yTickCount = 5;
    const yTicks = Array.from({ length: yTickCount }).map((_, i) => {
      const price = minPrice + (range * i) / (yTickCount - 1);
      return price;
    });

    // Generate X-Axis Ticks (Dates)
    // Show a tick every ~5 candles
    const xTickInterval = Math.ceil(history.length / 8);
    const xTicks = history.filter((_, i) => i % xTickInterval === 0 || i === history.length - 1);

    return (
      <svg className="w-full h-full" viewBox={`0 0 ${svgWidth} ${svgHeight}`} preserveAspectRatio="none">
        {/* Y-Axis Grid & Labels */}
        {yTicks.map((price, i) => {
          const y = getY(price) + margin.top;
          return (
            <g key={`y-${i}`}>
              <line x1={margin.left} y1={y} x2={svgWidth - margin.right} y2={y} stroke="#334155" strokeWidth="1" strokeDasharray="4,4" />
              <text x={svgWidth - margin.right + 10} y={y + 4} fill="#94a3b8" fontSize="12" fontFamily="monospace">
                {price.toFixed(1)}
              </text>
            </g>
          );
        })}

        {/* X-Axis Labels */}
        {xTicks.map((candle, i) => {
          const index = history.indexOf(candle);
          const x = getX(index) + (spacing - candleWidth)/2 + candleWidth/2;
          const date = new Date(candle.time);
          const dateStr = `${(date.getMonth() + 1)}/${date.getDate()}`;
          return (
             <text key={`x-${i}`} x={x} y={svgHeight - 10} fill="#94a3b8" fontSize="12" textAnchor="middle" fontFamily="monospace">
               {dateStr}
             </text>
          );
        })}

        {/* Chart Content Group */}
        <g transform={`translate(${margin.left}, ${margin.top})`}>
          {history.map((candle, i) => {
            const x = i * spacing + (spacing - candleWidth) / 2;
            const openY = getY(candle.open);
            const closeY = getY(candle.close);
            const highY = getY(candle.high);
            const lowY = getY(candle.low);
            
            const isUp = candle.close >= candle.open;
            const color = isUp ? '#10b981' : '#ef4444'; 
            
            const bodyHeight = Math.max(1, Math.abs(closeY - openY));
            const bodyY = Math.min(openY, closeY);

            return (
              <g key={i}>
                <line 
                  x1={x + candleWidth / 2} 
                  y1={highY} 
                  x2={x + candleWidth / 2} 
                  y2={lowY} 
                  stroke={color} 
                  strokeWidth="1.5" 
                />
                <rect 
                  x={x} 
                  y={bodyY} 
                  width={candleWidth} 
                  height={bodyHeight} 
                  fill={color} 
                />
              </g>
            );
          })}
          
           {/* Current Price Line */}
          <line 
            x1="0" 
            y1={getY(history[history.length-1].close)} 
            x2={chartWidth} 
            y2={getY(history[history.length-1].close)} 
            stroke="white" 
            strokeWidth="1" 
            strokeDasharray="2,2" 
            opacity="0.5"
          />
        </g>
      </svg>
    );
  };

  const activePerf = activeStock ? getStockPerformance(activeStock) : { percent: 0, isUp: true };
  
  // Calculate Fee Preview
  const previewQty = parseInt(tradeAmount || '0');
  const previewBaseAmount = activeStock ? previewQty * activeStock.price : 0;
  const previewFee = previewBaseAmount * 0.01;
  const previewTotal = tradeType === 'BUY' ? previewBaseAmount + previewFee : previewBaseAmount - previewFee;


  return (
    <div className="min-h-screen bg-finance-dark text-slate-100 flex flex-col overflow-hidden relative">
      
      {/* Team Details Modal */}
      {viewingTeam && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden animate-in fade-in zoom-in duration-200">
             <div className="flex justify-between items-center p-5 border-b border-slate-700 bg-slate-900/50">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                <Briefcase className="w-6 h-6 text-blue-400" />
                {viewingTeam.name} 持倉詳情
              </h3>
              <button onClick={() => setViewingTeam(null)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="p-6">
                <div className="grid grid-cols-2 gap-4 mb-6">
                    <div className="bg-slate-700/30 p-4 rounded-xl border border-slate-600/30">
                        <span className="text-sm text-slate-400 block mb-1">現金餘額</span>
                        <span className="text-2xl font-mono font-bold text-white">${viewingTeam.cash.toLocaleString()}</span>
                    </div>
                    <div className="bg-slate-700/30 p-4 rounded-xl border border-slate-600/30">
                        <span className="text-sm text-slate-400 block mb-1">總資產估值</span>
                        <span className="text-2xl font-mono font-bold text-blue-400">${Math.round(getTeamEquity(viewingTeam)).toLocaleString()}</span>
                    </div>
                </div>

                <div className="rounded-xl border border-slate-700/50 overflow-hidden bg-slate-900/20">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-slate-800 text-slate-400 font-semibold">
                            <tr>
                                <th className="p-3">股票</th>
                                <th className="p-3 text-right">持有數量</th>
                                <th className="p-3 text-right">現價</th>
                                <th className="p-3 text-right">市值</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-700/50">
                            {Object.entries(viewingTeam.portfolio).map(([stockId, qty]) => {
                                const stock = stocks.find(s => s.id === stockId);
                                if (!stock || qty === 0) return null;
                                const value = stock.price * qty;
                                return (
                                    <tr key={stockId} className="hover:bg-slate-800/30">
                                        <td className="p-3 text-white font-medium">
                                            <span className="block">{stock.name}</span>
                                            <span className="text-xs text-slate-500 font-mono">{stock.symbol}</span>
                                        </td>
                                        <td className="p-3 text-right font-mono text-slate-300">{qty.toLocaleString()}</td>
                                        <td className="p-3 text-right font-mono text-slate-300">${stock.price.toFixed(2)}</td>
                                        <td className="p-3 text-right font-mono text-white font-bold">${Math.round(value).toLocaleString()}</td>
                                    </tr>
                                );
                            })}
                            {Object.values(viewingTeam.portfolio).every(qty => qty === 0) && (
                                <tr>
                                    <td colSpan={4} className="p-6 text-center text-slate-500 italic">暫無持倉股票</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <div className="p-4 border-t border-slate-700 bg-slate-900/30 flex justify-end">
               <button 
                onClick={() => {
                    setSelectedTeamId(viewingTeam.id);
                    setViewingTeam(null);
                }}
                className="mr-3 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                切換至此隊伍交易
              </button>
              <button 
                onClick={() => setViewingTeam(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                關閉
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hint Modal */}
      {showHint && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex justify-between items-center p-4 border-b border-slate-700 bg-slate-900/50">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-yellow-400" />
                市場投資指南
              </h3>
              <button onClick={() => setShowHint(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
              <div className="space-y-4">
                
                {/* 1. Candlestick Guide */}
                <div className="border-b border-slate-700/50 pb-4">
                  <h4 className="font-bold text-purple-400 text-sm uppercase tracking-wider mb-3">🕯️ 如何閱讀陰陽燭 (K線)</h4>
                  <div className="flex gap-4 text-xs text-slate-300 justify-around bg-slate-900/30 p-3 rounded-lg">
                    <div className="flex flex-col items-center gap-1">
                      <div className="relative w-4 h-12 flex items-center justify-center">
                         <div className="absolute w-[1px] h-full bg-finance-green opacity-50"></div>
                         <div className="absolute w-3 h-8 bg-finance-green rounded-sm"></div>
                      </div>
                      <span className="text-finance-green font-bold">陽燭 (升)</span>
                      <span className="scale-90 text-slate-400">收市 {'>'} 開市</span>
                    </div>
                    <div className="flex flex-col justify-center gap-2 text-slate-400">
                       <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span> <span><strong className="text-slate-200">燭身</strong>：開市與收市價範圍</span></p>
                       <p className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-slate-500"></span> <span><strong className="text-slate-200">影線</strong>：最高與最低價範圍</span></p>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="relative w-4 h-12 flex items-center justify-center">
                         <div className="absolute w-[1px] h-full bg-finance-red opacity-50"></div>
                         <div className="absolute w-3 h-8 bg-finance-red rounded-sm"></div>
                      </div>
                      <span className="text-finance-red font-bold">陰燭 (跌)</span>
                      <span className="scale-90 text-slate-400">收市 {'<'} 開市</span>
                    </div>
                  </div>
                </div>

                <div>
                    <h4 className="font-bold text-blue-400 text-sm uppercase tracking-wider mb-2">📊 板塊波幅特性（由低至高）</h4>
                    <ul className="space-y-2 text-sm text-slate-300">
                    <li className="flex items-start gap-2">
                        <span className="bg-slate-700 text-slate-300 px-2 rounded text-xs font-mono mt-0.5 whitespace-nowrap">銀行</span>
                        <span>波幅最低 (1.5%)。業務穩定，適合作為資金避風港。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="bg-yellow-900/50 text-yellow-500 px-2 rounded text-xs font-mono mt-0.5 whitespace-nowrap">稀有金屬</span>
                        <span>波幅中低 (2.5%)。受國際供需影響，價格有一定波動。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="bg-blue-900/50 text-blue-400 px-2 rounded text-xs font-mono mt-0.5 whitespace-nowrap">科技</span>
                        <span>波幅中高 (4%)。成長潛力大，但容易大起大落。</span>
                    </li>
                    <li className="flex items-start gap-2">
                        <span className="bg-green-900/50 text-green-400 px-2 rounded text-xs font-mono mt-0.5 whitespace-nowrap">生物醫藥</span>
                        <span>波幅最高 (6%)。受研發與政策高度影響，風險與回報極大。</span>
                    </li>
                    </ul>
                </div>

                <div className="border-t border-slate-700/50 pt-4">
                    <h4 className="font-bold text-red-400 text-sm uppercase tracking-wider mb-2">📈 指數基金計算規則</h4>
                    <div className="space-y-3 text-sm text-slate-300">
                        <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/30">
                            <span className="block font-bold text-white mb-1">綜合指數基金 (800000)</span>
                            <span className="text-xs text-slate-400">
                                每日波幅 = (所有 8 隻成份股) 加總 ÷ 8
                            </span>
                        </div>
                        <div className="bg-slate-900/50 p-3 rounded-lg border border-slate-700/30">
                            <span className="block font-bold text-white mb-1">科技指數基金 (800700)</span>
                            <span className="text-xs text-slate-400">
                                每日波幅 = (科技版塊 + 生物醫藥版塊) 加總 ÷ 4
                            </span>
                        </div>
                    </div>
                </div>

                <div className="border-t border-slate-700/50 pt-4">
                    <h4 className="font-bold text-orange-400 text-sm uppercase tracking-wider mb-2">📢 突發消息規則</h4>
                    <ul className="space-y-2 text-sm text-slate-300">
                        <li className="flex items-start gap-2">
                            <span className="text-slate-500">•</span>
                            <span><span className="text-slate-200 font-semibold">觸發頻率</span>：每週 (5 個模擬日) 最多出現一次。</span>
                        </li>
                         <li className="flex items-start gap-2">
                            <span className="text-slate-500">•</span>
                            <span><span className="text-slate-200 font-semibold">出現機率</span>：個股 (60%)、板塊 (30%)、全球 (10%)。</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-slate-500">•</span>
                            <span><span className="text-slate-200 font-semibold">市場效應</span>：消息持續 1-5 個模擬日 (隨機)。受影響股票波幅擴大至 <span className="text-yellow-400 font-bold">1.5 倍</span>。</span>
                        </li>
                        <li className="flex items-start gap-2">
                            <span className="text-slate-500">•</span>
                            <span>
                                <span className="text-finance-green font-semibold">利好消息</span>：期間價格只升不跌。
                                <span className="text-finance-red font-semibold ml-2">利淡消息</span>：期間價格只跌不升。
                            </span>
                        </li>
                         <li className="flex items-start gap-2">
                            <span className="text-slate-500 font-bold">!</span>
                            <span className="text-slate-400 text-xs italic">注意：指數基金本身不直接受消息影響，僅反映成分股變化。</span>
                        </li>
                    </ul>
                </div>

              </div>
            </div>
            <div className="p-4 border-t border-slate-700 bg-slate-900/30 flex justify-end">
              <button 
                onClick={() => setShowHint(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                我明白了
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Top Header */}
      <header className="h-14 border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-md flex items-center justify-between px-6 z-20 flex-shrink-0">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-blue-500" />
          <h1 className="text-sm font-bold tracking-wide text-slate-200 uppercase">交易所控制台</h1>
        </div>
        
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-2 bg-slate-900/40 px-3 py-1 rounded-lg border border-slate-800/50 backdrop-blur-sm">
            <Calendar className="w-4 h-4 text-blue-400" />
            <span className="text-slate-200 font-mono text-sm font-semibold tracking-wide">
              {formatDate(currentDate)}
            </span>
          </div>

          <button 
            onClick={onTriggerBoom}
            className="flex items-center justify-center w-6 h-6 text-xs text-slate-600 hover:text-green-500 border border-slate-700 hover:border-green-500/50 rounded transition-colors"
            title="Mode 1"
          >
            1
          </button>
          
           <button 
            onClick={onTriggerCrisis}
            className="flex items-center justify-center w-6 h-6 text-xs text-slate-600 hover:text-red-500 border border-slate-700 hover:border-red-500/50 rounded transition-colors"
            title="Mode 2"
          >
            2
          </button>
          
          <button 
            onClick={() => setShowHint(true)}
            className="flex items-center text-xs text-yellow-400 hover:text-yellow-300 transition-colors"
          >
            <Lightbulb className="w-3 h-3 mr-1" />
            提示
          </button>

          <button 
            onClick={onTogglePause}
            className={`flex items-center text-xs ${isPaused ? 'text-green-400 hover:text-green-300' : 'text-orange-400 hover:text-orange-300'} transition-colors`}
          >
            {isPaused ? <Play className="w-3 h-3 mr-1" /> : <Pause className="w-3 h-3 mr-1" />}
            {isPaused ? '繼續' : '暫停'}
          </button>

          <button 
            onClick={onGameEnd}
            className="flex items-center text-xs text-red-400 hover:text-red-300 transition-colors"
          >
            <LogOut className="w-3 h-3 mr-1" />
            結束遊戲
          </button>
        </div>
      </header>

      {/* Main Layout: 2 Left + 7 Center + 3 Right */}
      <main className="flex-1 grid grid-cols-12 gap-0 overflow-hidden">
        
        {/* LEFT SIDEBAR (2/12): Teams */}
        <div className="col-span-2 bg-slate-900/40 flex flex-col h-full border-r border-slate-700/50">
             <div className="p-3 border-b border-slate-700/50 bg-slate-800/30 flex justify-between items-center shrink-0">
              <h2 className="text-xs font-semibold text-slate-200 flex items-center uppercase tracking-wide">
                <Users className="w-3.5 h-3.5 mr-2 text-blue-400" />
                隊伍概況 (點擊查看詳情)
              </h2>
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-2 custom-scrollbar">
              {sortedTeams.map((team, index) => {
                const equity = getTeamEquity(team);
                const pnlPercent = ((equity - team.initialCash) / team.initialCash) * 100;
                const isPositive = pnlPercent >= 0;

                return (
                  <div 
                    key={team.id}
                    onClick={() => setViewingTeam(team)} 
                    className="p-2.5 rounded-lg bg-slate-800/40 border border-slate-700/30 flex flex-col gap-1.5 group hover:bg-slate-700/60 transition-colors cursor-pointer active:scale-[0.98] transform duration-100"
                  >
                    <div className="flex items-center justify-between">
                         <div className="flex items-center gap-2">
                             <div className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold ${index < 3 ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-slate-700 text-slate-400'}`}>
                                {index + 1}
                            </div>
                            <span className="font-bold text-slate-200 text-xs truncate max-w-[80px]">{team.name}</span>
                         </div>
                         <div className={`text-[10px] font-mono font-bold ${isPositive ? 'text-finance-green' : 'text-finance-red'}`}>
                           {isPositive ? '+' : ''}{pnlPercent.toFixed(1)}%
                         </div>
                    </div>
                    <div className="flex justify-between items-end">
                       <span className="text-[10px] text-slate-500 group-hover:text-slate-400">資產</span>
                       <span className="text-[11px] font-mono text-slate-300 group-hover:text-white">${Math.round(equity).toLocaleString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
        </div>

        {/* CENTER MAIN AREA (7/12) */}
        <div className="col-span-7 flex flex-col bg-slate-900/10 relative border-r border-slate-700/50">
          
          {/* 1. Stock Grid Area */}
          <div className="bg-slate-900/50 border-b border-slate-700/50 shrink-0">
             {/* Sector Headers */}
            <div className="grid grid-cols-5 gap-2 px-4 pt-2 text-center">
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">銀行</div>
              <div className="text-[10px] text-yellow-500/80 font-bold uppercase tracking-wider">稀有金屬</div>
              <div className="text-[10px] text-blue-400/80 font-bold uppercase tracking-wider">科技</div>
              <div className="text-[10px] text-green-400/80 font-bold uppercase tracking-wider">生物醫藥</div>
              <div className="text-[10px] text-red-400/80 font-bold uppercase tracking-wider">指數</div>
            </div>

            {/* Stock Grid (2x5) */}
            <div className="grid grid-cols-5 grid-rows-2 gap-3 p-3 h-[160px]">
              {stocks.map(stock => {
                const { percent, isUp } = getStockPerformance(stock);
                const isSelected = stock.id === selectedStockId;
                
                return (
                  <button
                    key={stock.id}
                    onClick={() => setSelectedStockId(stock.id)}
                    className={`flex flex-col justify-between p-2.5 rounded-lg border transition-all ${isSelected ? 'bg-slate-800 border-blue-500 ring-1 ring-blue-500/50 shadow-lg' : 'bg-slate-800/30 border-slate-700/50 hover:bg-slate-800/60'}`}
                  >
                    <div className="flex justify-between items-start w-full">
                      <span className="font-bold text-xs text-slate-300 tracking-tight">{stock.symbol}</span>
                      <div className="flex flex-col items-end">
                         <span className={`font-mono font-bold text-sm ${isUp ? 'text-finance-green' : 'text-finance-red'}`}>
                          ${stock.price.toFixed(2)}
                        </span>
                      </div>
                    </div>
                    <div className="flex justify-between items-end w-full mt-1">
                      <div className="text-[10px] text-slate-500 truncate text-left pr-1">{stock.name}</div>
                      <span className={`text-[10px] font-mono ${isUp ? 'text-finance-green' : 'text-finance-red'}`}>
                          {isUp ? '+' : ''}{percent.toFixed(2)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Chart Area */}
          <div className="flex-1 p-4 relative flex flex-col min-h-0 bg-slate-900/5">
            <div className="flex justify-between items-end mb-2 px-2 shrink-0">
              <div>
                <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                   {activeStock?.symbol} 
                   <span className="text-sm font-normal text-slate-300 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">{activeStock?.name}</span>
                </h2>
              </div>
              {activeStock && (
                  <div className="flex flex-col items-end">
                      <span className="text-3xl font-mono font-bold text-white drop-shadow-sm">
                          ${activeStock.price.toFixed(2)}
                      </span>
                      <span className={`text-base font-mono font-bold flex items-center mt-1 ${activePerf.isUp ? 'text-finance-green' : 'text-finance-red'}`}>
                          {activePerf.isUp ? <TrendingUp className="w-5 h-5 mr-1.5"/> : <TrendingDown className="w-5 h-5 mr-1.5"/>}
                          {activePerf.isUp ? '+' : ''}{activePerf.percent.toFixed(2)}%
                      </span>
                  </div>
              )}
            </div>

            <div className="flex-1 bg-slate-800/20 rounded-xl border border-slate-700/30 p-2 relative w-full h-full shadow-inner">
               {activeStock && renderCandlestickChart(activeStock)}
            </div>
          </div>

          {/* 3. Bottom Trading Interface (Horizontal) */}
          <div className="shrink-0 bg-slate-900 border-t border-slate-700/50 p-4">
            <form onSubmit={handleExecuteTrade} className="flex flex-wrap items-end gap-3 max-w-7xl mx-auto">
              
              {/* Team Selector */}
              <div className="flex-1 min-w-[150px]">
                 <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block pl-1">交易隊伍</label>
                 <div className="relative">
                    <select 
                      value={selectedTeamId} 
                      onChange={(e) => setSelectedTeamId(Number(e.target.value))}
                      className="w-full bg-slate-800 border border-slate-600 rounded-lg py-2.5 px-3 text-sm text-white focus:ring-2 focus:ring-blue-500 focus:outline-none appearance-none cursor-pointer hover:bg-slate-700 transition-colors"
                    >
                      {teams.map(t => (
                        <option key={t.id} value={t.id}>{t.name} (現金: ${Math.floor(t.cash).toLocaleString()})</option>
                      ))}
                    </select>
                    <Users className="absolute right-3 top-3 w-4 h-4 text-slate-400 pointer-events-none" />
                 </div>
              </div>

              {/* Action Toggle */}
              <div className="w-[140px]">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block pl-1">操作</label>
                <div className="grid grid-cols-2 gap-1 bg-slate-800 p-1 rounded-lg border border-slate-700">
                  <button
                    type="button"
                    onClick={() => setTradeType('BUY')}
                    className={`py-1.5 text-sm font-bold rounded flex items-center justify-center transition-all ${tradeType === 'BUY' ? 'bg-finance-green text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    買入
                  </button>
                  <button
                    type="button"
                    onClick={() => setTradeType('SELL')}
                    className={`py-1.5 text-sm font-bold rounded flex items-center justify-center transition-all ${tradeType === 'SELL' ? 'bg-finance-red text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    賣出
                  </button>
                </div>
              </div>

              {/* Amount Input */}
              <div className="w-[100px]">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1 block pl-1">數量 (股)</label>
                <input 
                  type="number" 
                  min="1"
                  value={tradeAmount}
                  onChange={(e) => setTradeAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-600 rounded-lg py-2.5 px-3 text-sm font-mono text-white focus:ring-2 focus:ring-blue-500 focus:outline-none text-center"
                />
              </div>

              {/* Submit Button & Total */}
              <button
                type="submit"
                className={`flex-1 min-w-[200px] py-2.5 px-4 rounded-xl font-bold text-white shadow-lg transform transition-all active:scale-95 flex items-center justify-between gap-2 ${
                  tradeType === 'BUY' 
                    ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 shadow-emerald-900/20' 
                    : 'bg-gradient-to-r from-red-600 to-red-500 hover:from-red-500 hover:to-red-400 shadow-red-900/20'
                }`}
              >
                <div className="flex items-center">
                    {tradeType === 'BUY' ? <ArrowDownRight className="w-4 h-4 mr-1" /> : <ArrowUpRight className="w-4 h-4 mr-1" />}
                    <span>{tradeType === 'BUY' ? '買入' : '賣出'}</span>
                </div>
                <div className="flex flex-col items-end leading-tight">
                    <span className="text-xs font-mono bg-black/20 px-2 py-0.5 rounded mb-0.5">
                         ${Math.round(previewTotal).toLocaleString()}
                    </span>
                    <span className="text-[10px] opacity-80 font-normal">
                         含 1% 手續費 (${Math.round(previewFee)})
                    </span>
                </div>
              </button>

            </form>
            
            {/* Context Info */}
            {selectedTeam && activeStock && (
                <div className="mt-2 flex gap-4 text-[10px] text-slate-400 justify-center">
                   <span className="flex items-center"><Briefcase className="w-3 h-3 mr-1" /> 持有: <span className="text-slate-200 font-mono ml-1">{selectedTeam.portfolio[activeStock.id] || 0}</span></span>
                   <span className="flex items-center"><DollarSign className="w-3 h-3 mr-1" /> 現金: <span className="text-slate-200 font-mono ml-1">${Math.floor(selectedTeam.cash).toLocaleString()}</span></span>
                </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR (3/12) */}
        <div className="col-span-3 bg-slate-900/40 flex flex-col h-full border-l border-slate-700/50">
          
          {/* Breaking News - Full Height */}
          <div className="flex-1 flex flex-col bg-slate-900/20">
            <div className="p-3 border-b border-slate-700/50 bg-slate-800/30 flex justify-between items-center">
              <h2 className="text-sm font-semibold text-slate-200 flex items-center">
                <Megaphone className="w-4 h-4 mr-2 text-red-400" />
                突發消息
              </h2>
              {news.length > 0 && <span className="flex h-2 w-2 rounded-full bg-red-500 animate-pulse"></span>}
            </div>
            <div className="flex-1 overflow-y-auto p-0 custom-scrollbar relative">
                {news.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-full text-slate-600 space-y-2">
                        <Newspaper className="w-8 h-8 opacity-20" />
                        <span className="text-xs">暫無市場消息</span>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-800/50">
                        {news.map((item) => {
                            const date = new Date(item.time);
                            // Format date as MM/DD
                            const dateStr = `${(date.getMonth() + 1).toString().padStart(2, '0')}/${date.getDate().toString().padStart(2, '0')}`;
                            let typeColor = 'text-slate-400';
                            let Icon = AlertCircle;
                            
                            if (item.type === 'POSITIVE') { typeColor = 'text-green-400'; Icon = TrendingUp; }
                            if (item.type === 'NEGATIVE') { typeColor = 'text-red-400'; Icon = TrendingDown; }

                            return (
                                <div key={item.id} className="p-4 hover:bg-slate-800/30 transition-colors animate-in fade-in slide-in-from-right-4 duration-500">
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="text-[10px] font-mono text-slate-500 bg-slate-800/50 px-1.5 py-0.5 rounded">{dateStr}</span>
                                        <Icon className={`w-4 h-4 ${typeColor}`} />
                                    </div>
                                    <p className="text-sm text-slate-300 leading-relaxed font-medium">{item.title}</p>
                                </div>
                            );
                        })}
                        <div ref={newsEndRef} />
                    </div>
                )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default Dashboard;
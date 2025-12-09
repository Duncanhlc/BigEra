import React, { useState } from 'react';
import { Users, TrendingUp, ShieldCheck, ArrowRight } from 'lucide-react';

interface SetupScreenProps {
  onStartGame: (teamCount: number) => void;
}

const SetupScreen: React.FC<SetupScreenProps> = ({ onStartGame }) => {
  const [inputValue, setInputValue] = useState<string>('');
  const [error, setError] = useState<string>('');

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Only allow numbers
    if (val === '' || /^\d+$/.test(val)) {
      setInputValue(val);
      setError('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const count = parseInt(inputValue, 10);
    
    if (!count || count <= 0) {
      setError('請輸入至少 1 組參加隊伍');
      return;
    }
    
    if (count > 50) {
      setError('為確保系統效能，最大支援 50 組');
      return;
    }

    onStartGame(count);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-pulse-slow"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-purple-600 rounded-full mix-blend-multiply filter blur-[128px] opacity-20 animate-pulse-slow" style={{ animationDelay: '1.5s' }}></div>
      </div>

      <div className="relative z-10 w-full max-w-md px-6">
        <div className="glass-panel rounded-2xl p-8 shadow-2xl shadow-blue-900/20">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 mb-4 shadow-lg shadow-blue-500/30">
              <TrendingUp className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-200 to-white mb-2">
              大時代
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label htmlFor="teamCount" className="block text-sm font-medium text-slate-300 mb-2">
                參賽隊伍數量
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Users className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  type="text"
                  id="teamCount"
                  className={`block w-full pl-10 pr-3 py-3 bg-slate-900/50 border ${error ? 'border-red-500 focus:ring-red-500' : 'border-slate-600 focus:border-blue-500 focus:ring-blue-500'} rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-1 transition-all duration-200`}
                  placeholder="例如: 8"
                  value={inputValue}
                  onChange={handleInputChange}
                  autoComplete="off"
                />
              </div>
              {error && (
                <p className="mt-2 text-sm text-red-400 flex items-center animate-pulse">
                  <span className="mr-1">⚠️</span> {error}
                </p>
              )}
            </div>

            <div className="bg-slate-800/50 rounded-lg p-4 border border-slate-700/50">
              <div className="flex items-start">
                <ShieldCheck className="w-5 h-5 text-emerald-400 mt-0.5 mr-3 flex-shrink-0" />
                <p className="text-xs text-slate-400 leading-relaxed">
                  系統將自動為每組生成初始資金帳戶與交易儀表板。請確保輸入的組數正確，遊戲開始後無法更改。
                </p>
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center py-3.5 px-4 border border-transparent rounded-xl shadow-sm text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-blue-500 transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
            >
              進入系統
              <ArrowRight className="ml-2 w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default SetupScreen;
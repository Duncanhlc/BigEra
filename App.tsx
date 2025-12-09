import React, { useState, useCallback, useEffect, useRef } from 'react';
import SetupScreen from './components/SetupScreen';
import Dashboard from './components/Dashboard';
import SettlementScreen from './components/SettlementScreen';
import { Team, AppPhase, Stock, Candle, NewsItem } from './types';

const INITIAL_CASH = 100000;
const DAY_MS = 3000; // Real time ms per game day

// --- Configuration ---

// Sector Definitions
type Sector = 'BANK' | 'METAL' | 'TECH' | 'BIO' | 'INDEX';

const STOCK_CONFIGS = [
  // --- ROW 1 ---
  { id: '00005', symbol: '00005', name: '獅子銀行', startPrice: 60, color: '#94a3b8', sector: 'BANK' as Sector },
  { id: '02259', symbol: '02259', name: '黃金國際', startPrice: 90, color: '#eab308', sector: 'METAL' as Sector },
  { id: '00700', symbol: '00700', name: '企鵝控股', startPrice: 380, color: '#3b82f6', sector: 'TECH' as Sector },
  { id: '02269', symbol: '02269', name: '樂名生物', startPrice: 48, color: '#10b981', sector: 'BIO' as Sector },
  { id: '800000', symbol: '800000', name: '綜合指數基金', startPrice: 1000, color: '#f43f5e', sector: 'INDEX' as Sector },

  // --- ROW 2 ---
  { id: '01288', symbol: '01288', name: '農民銀行', startPrice: 30, color: '#64748b', sector: 'BANK' as Sector },
  { id: '00769', symbol: '00769', name: '東國稀土', startPrice: 45, color: '#a16207', sector: 'METAL' as Sector },
  { id: '09988', symbol: '09988', name: '阿里媽媽', startPrice: 85, color: '#6366f1', sector: 'TECH' as Sector },
  { id: '03347', symbol: '03347', name: '老虎醫藥', startPrice: 65, color: '#059669', sector: 'BIO' as Sector },
  { id: '800700', symbol: '800700', name: '科技指數基金', startPrice: 500, color: '#e11d48', sector: 'INDEX' as Sector },
];

// Volatility Profiles
const getVolatilityProfile = (id: string) => {
  if (['00005', '01288'].includes(id)) return 0.015; // Bank: 1.5%
  if (['02259', '00769'].includes(id)) return 0.025; // Metal: 2.5%
  if (['00700', '09988'].includes(id)) return 0.040; // Tech: 4.0%
  if (['02269', '03347'].includes(id)) return 0.060; // Bio: 6.0%
  return 0.030; // Default/Index fallback
};

// --- News Data Structures ---

type NewsScope = 'STOCK' | 'SECTOR' | 'GLOBAL';
type Sentiment = 'POSITIVE' | 'NEGATIVE';

interface NewsEffect {
  id: number;
  scope: NewsScope;
  targetId: string | null;
  sentiment: Sentiment;
  expiryTime: number;
  title: string;
}

const NEWS_TEMPLATES = {
  GLOBAL: {
    POSITIVE: [
      "全球央行聯手降息，市場流動性大增",
      "國際貨幣基金組織上調全球經濟增長預測",
      "地緣政治局勢緩和，全球投資氣氛好轉",
      "主要經濟體簽署新貿易協定，消除關稅壁壘",
      "國際能源價格大幅回落，降低企業營運成本",
      "全球主要港口運力恢復，物流成本顯著下降",
      "多國簽署綠色能源合作協議，帶動相關投資"
    ],
    NEGATIVE: [
      "全球面臨新一輪通脹壓力，各國恐收緊貨幣政策",
      "國際能源危機爆發，全球供應鏈受阻",
      "主要經濟體爆發債務危機，引發全球拋售潮",
      "新型病毒變種擴散，全球經濟活動受限",
      "主要產油國宣佈減產，能源價格恐再創新高",
      "國際黑客組織發動大規模網絡攻擊，金融系統受干擾",
      "極端氣候導致全球糧食減產，通脹預期升溫"
    ]
  },
  SECTOR: {
    BANK: {
      POSITIVE: [
        "監管機構放寬銀行資本要求，釋放放貸能力",
        "經濟復甦帶動企業貸款需求激增",
        "數位貨幣結算系統上線，大幅提升交易效率",
        "跨境理財通業務擴容，手續費收入預期倍增",
        "銀行業資產質量改善，不良貸款率創近年新低"
      ],
      NEGATIVE: [
        "房地產市場違約風險增加，銀行壞帳撥備上升",
        "央行意外大幅加息，銀行資產負債表承壓",
        "企業債券違約潮蔓延，銀行面臨鉅額撇帳壓力",
        "網上銀行系統發生嚴重故障，客戶信心受挫",
        "監管機構收緊按揭成數上限，樓宇貸款業務萎縮"
      ]
    },
    METAL: {
      POSITIVE: [
        "新興市場基建熱潮重啟，稀有金屬需求強勁",
        "主要礦產國限制出口，稀有金屬價格飆升",
        "高科技電子產品需求井噴，稀土元素供不應求",
        "國家宣佈建立稀有金屬戰略儲備，市場預期價格上揚",
        "新探勘技術發現高品位礦脈，開採成本有望降低"
      ],
      NEGATIVE: [
        "全球製造業PMI數據疲弱，工業金屬需求放緩",
        "發現大型替代材料，傳統稀有金屬價格受挫",
        "主要稀土出口國放寬配額，市場供應過剩憂慮升溫",
        "環保法規趨嚴，部分稀土礦場面臨停產整改",
        "回收技術突破，再生稀土金屬衝擊原生礦價"
      ]
    },
    TECH: {
      POSITIVE: [
        "突破性AI技術面世，科技板塊迎來新一輪增長",
        "雲計算市場規模超預期，科技巨頭業績亮眼",
        "虛擬實境裝置銷量爆發，元宇宙概念再受追捧",
        "量子電腦研發取得重大突破，運算能力幾何級數提升",
        "無人駕駛技術獲法規通過，商業化落地在即"
      ],
      NEGATIVE: [
        "各國加強對科技巨頭的反壟斷監管",
        "半導體供應鏈斷裂，硬件出貨量大幅下調",
        "數據隱私法案更趨嚴格，廣告收入模式面臨挑戰",
        "主要代工廠發生火災，晶片產能嚴重受損",
        "科技股估值過高引發拋售潮，資金流向防守型板塊"
      ]
    },
    BIO: {
      POSITIVE: [
        "重大疾病特效藥臨床實驗成功，板塊受捧",
        "政府增加醫療衛生預算，利好醫藥企業",
        "基因編輯技術獲批臨床應用，開啟精準醫療新時代",
        "老年人口醫療需求持續增長，長期護理市場潛力巨大",
        "國際醫療巨頭溢價收購本地藥企，板塊估值重估"
      ],
      NEGATIVE: [
        "醫保談判壓價幅度超預期，藥企利潤受損",
        "旗艦藥物專利到期，仿製藥競爭加劇",
        "藥物監管局收緊新藥審批標準，研發週期延長",
        "醫療事故引發公眾恐慌，相關醫療集團股價受壓",
        "醫保目錄剔除部分高價藥，藥企營收預期下調"
      ]
    }
  },
  STOCK_GENERIC: {
    POSITIVE: [
      "公佈季度業績遠超預期，獲大行上調評級",
      "宣佈回購股份計劃，彰顯管理層信心",
      "成功研發新產品，預計將大幅提升市佔率",
      "獲知名投資機構大舉增持，股價看高一線",
      "獲納入主要基準指數成份股，被動資金將流入",
      "宣佈派發特別股息，股息率吸引力大增",
      "大股東於公開市場增持股份，展現長遠信心"
    ],
    NEGATIVE: [
      "核心業務增長放緩，遭大行下調目標價",
      "公司捲入法律訴訟，面臨巨額賠償風險",
      "管理層人事大地震，市場憂慮公司前景",
      "配股集資造成股權攤薄，股價受壓",
      "遭沽空機構發布狙擊報告，指控財務造假",
      "主要原材料價格暴漲，公司毛利率顯著受壓",
      "宣佈供股集資償還債務，市場憂慮資金鏈斷裂"
    ]
  }
};

const App: React.FC = () => {
  const [phase, setPhase] = useState<AppPhase>(AppPhase.SETUP);
  const [teams, setTeams] = useState<Team[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [currentDate, setCurrentDate] = useState<Date>(new Date('2025-01-01'));
  const [news, setNews] = useState<NewsItem[]>([]);
  const [isPaused, setIsPaused] = useState(false);
  
  // Simulation State Refs
  const currentDateRef = useRef<Date>(new Date('2025-01-01'));
  const lastNewsDateRef = useRef<number>(0); 
  const activeEffectRef = useRef<NewsEffect | null>(null);
  
  // Market Mode Refs
  const marketModeRef = useRef<{ type: 'NORMAL' | 'BOOM' | 'CRISIS', expiryTime: number }>({ type: 'NORMAL', expiryTime: 0 });

  // Initialize Stocks
  useEffect(() => {
    const startDate = new Date('2025-01-01');
    const initialStocks: Stock[] = STOCK_CONFIGS.map(config => {
      const startPrice = config.startPrice;
      const history: Candle[] = [];
      let currentP = startPrice;
      const volatilityFactor = getVolatilityProfile(config.id);
      
      // Generate 30 days of history backwards
      for (let i = 29; i >= 0; i--) {
        const d = new Date(startDate);
        d.setDate(d.getDate() - i);
        
        const volatility = currentP * volatilityFactor;
        const open = currentP;
        const close = open + (Math.random() - 0.5) * volatility * 2;
        const high = Math.max(open, close) + Math.random() * (volatility * 0.5);
        const low = Math.min(open, close) - Math.random() * (volatility * 0.5);
        
        history.push({
          time: d.getTime(),
          open,
          high,
          low,
          close
        });
        currentP = close;
      }

      return {
        ...config,
        price: currentP,
        history
      };
    });
    setStocks(initialStocks);
    currentDateRef.current = startDate;
    setCurrentDate(startDate);
    lastNewsDateRef.current = startDate.getTime() - (6 * 24 * 60 * 60 * 1000); 
  }, []);

  // Market Simulation Loop
  useEffect(() => {
    if (phase !== AppPhase.DASHBOARD || isPaused) return;

    const interval = setInterval(() => {
      // 1. Advance Time
      const prevDate = new Date(currentDateRef.current);
      const nextDate = new Date(currentDateRef.current);
      nextDate.setDate(nextDate.getDate() + 1);
      // Skip Weekends
      while (nextDate.getDay() === 0 || nextDate.getDay() === 6) {
        nextDate.setDate(nextDate.getDate() + 1);
      }
      currentDateRef.current = nextDate;
      setCurrentDate(new Date(nextDate));

      const currentTime = nextDate.getTime();

      // Check for Market Mode Expiry
      if (marketModeRef.current.type !== 'NORMAL' && currentTime > marketModeRef.current.expiryTime) {
        marketModeRef.current = { type: 'NORMAL', expiryTime: 0 };
        const stabilityNews: NewsItem = {
             id: Date.now(),
             time: currentTime,
             title: "市場情緒逐漸回穩，各項指標回歸正常區間",
             type: 'NEUTRAL'
        };
        setNews(prev => [stabilityNews, ...prev].slice(0, 8));
      }

      // 2. Check & Clear Expired Effects
      if (activeEffectRef.current && currentTime > activeEffectRef.current.expiryTime) {
        activeEffectRef.current = null;
      }

      // 3. News Generation Logic
      const msSinceLastNews = currentTime - lastNewsDateRef.current;
      const daysSinceLastNews = msSinceLastNews / (1000 * 60 * 60 * 24);

      if (daysSinceLastNews >= 5 && !activeEffectRef.current) {
        // Chance logic
        let shouldTrigger = false;
        
        if (marketModeRef.current.type !== 'NORMAL') {
             // In special modes, we keep standard frequency (approx weekly) but force the type
             shouldTrigger = Math.random() < 0.3;
        } else {
             shouldTrigger = Math.random() < 0.3;
        }

        if (shouldTrigger) {
          let scope: NewsScope;
          let targetId: string | null = null;
          let title = "";
          let sentiment: Sentiment;
          
          if (marketModeRef.current.type !== 'NORMAL') {
            // FORCE GLOBAL in Special Modes
            scope = 'GLOBAL';
            const roll = Math.random();
            
            if (marketModeRef.current.type === 'BOOM') {
              // 80% Positive for BOOM
              sentiment = roll < 0.8 ? 'POSITIVE' : 'NEGATIVE';
            } else {
              // 80% Negative for CRISIS
              sentiment = roll < 0.8 ? 'NEGATIVE' : 'POSITIVE';
            }
            
            const templates = NEWS_TEMPLATES.GLOBAL[sentiment];
            title = templates[Math.floor(Math.random() * templates.length)];

          } else {
            // NORMAL LOGIC
            const roll = Math.random();
            sentiment = Math.random() < 0.5 ? 'POSITIVE' : 'NEGATIVE';
            
            if (roll < 0.6) {
              scope = 'STOCK';
              const candidates = STOCK_CONFIGS.filter(s => s.sector !== 'INDEX');
              const target = candidates[Math.floor(Math.random() * candidates.length)];
              targetId = target.id;
              const templates = NEWS_TEMPLATES.STOCK_GENERIC[sentiment];
              title = `${target.name}${templates[Math.floor(Math.random() * templates.length)]}`;
            } else if (roll < 0.9) {
              scope = 'SECTOR';
              const sectors: Sector[] = ['BANK', 'METAL', 'TECH', 'BIO'];
              const sector = sectors[Math.floor(Math.random() * sectors.length)];
              targetId = sector;
              const templates = NEWS_TEMPLATES.SECTOR[sector][sentiment];
              title = templates[Math.floor(Math.random() * templates.length)];
            } else {
              scope = 'GLOBAL';
              const templates = NEWS_TEMPLATES.GLOBAL[sentiment];
              title = templates[Math.floor(Math.random() * templates.length)];
            }
          }

          // Randomized Duration: 1 to 5 days
          const durationDays = Math.floor(Math.random() * 5) + 1;

          const effect: NewsEffect = {
            id: Date.now(),
            scope,
            targetId,
            sentiment,
            expiryTime: currentTime + (durationDays * 24 * 60 * 60 * 1000), 
            title
          };

          activeEffectRef.current = effect;
          lastNewsDateRef.current = currentTime;

          const newNewsItem: NewsItem = {
            id: effect.id,
            time: currentTime,
            title: title,
            type: sentiment
          };
          setNews(prev => [newNewsItem, ...prev].slice(0, 8));
        }
      }

      // 4. Generate Prices
      const changesMap: {[key: string]: number} = {};

      setStocks(prevStocks => {
        prevStocks.forEach(stock => {
           if (stock.id !== '800000' && stock.id !== '800700') {
              const config = STOCK_CONFIGS.find(c => c.id === stock.id);
              if (!config) return;

              let volatility = getVolatilityProfile(stock.id);
              
              // --- MODE VOLATILITY OVERRIDE ---
              if (marketModeRef.current.type !== 'NORMAL') {
                  volatility *= 2; // 2x General Volatility for BOOM or CRISIS
              }

              let isAffected = false;
              let effectSentiment: Sentiment | null = null;

              if (activeEffectRef.current) {
                const eff = activeEffectRef.current;
                if (eff.scope === 'GLOBAL') {
                  isAffected = true;
                  effectSentiment = eff.sentiment;
                } else if (eff.scope === 'SECTOR' && eff.targetId === config.sector) {
                  isAffected = true;
                  effectSentiment = eff.sentiment;
                } else if (eff.scope === 'STOCK' && eff.targetId === stock.id) {
                  isAffected = true;
                  effectSentiment = eff.sentiment;
                }
              }

              let changePercent = 0;

              if (isAffected && effectSentiment) {
                volatility *= 1.5; // News impact adds another 1.5x
                
                const rawRandom = Math.random() * volatility;
                if (effectSentiment === 'POSITIVE') {
                  changePercent = rawRandom;
                } else {
                  changePercent = -rawRandom;
                }
              } else {
                changePercent = (Math.random() - 0.5) * 2 * volatility;
              }

              changesMap[stock.id] = changePercent;
           }
        });

        // Comprehensive Index (800000): Sum of ALL 8 non-index stocks / 8
        const compConstituents = ['00005', '02259', '00700', '02269', '01288', '00769', '09988', '03347'];
        const compChange = compConstituents.reduce((acc, id) => acc + (changesMap[id] || 0), 0) / 8;
        changesMap['800000'] = compChange;

        // Tech Index (800700): Sum of Tech + Bio / 4
        const techConstituents = ['00700', '09988', '02269', '03347'];
        const techChange = techConstituents.reduce((acc, id) => acc + (changesMap[id] || 0), 0) / 4;
        changesMap['800700'] = techChange;

        return prevStocks.map(stock => {
          const lastCandle = stock.history[stock.history.length - 1];
          const startPrice = lastCandle.close;
          const changePercent = changesMap[stock.id] || 0;
          const changeAmount = startPrice * changePercent;
          const open = startPrice;
          const close = startPrice + changeAmount;
          
          const isIndex = stock.id === '800000' || stock.id === '800700';
          const wickFactor = isIndex ? 0.2 : 0.5;
          const candleBody = Math.abs(close - open);
          
          const highRand = Math.random() * (candleBody * wickFactor + (startPrice * 0.002));
          const lowRand = Math.random() * (candleBody * wickFactor + (startPrice * 0.002));
          
          const high = Math.max(open, close) + highRand;
          const low = Math.min(open, close) - lowRand;

          const newCandle: Candle = {
            time: nextDate.getTime(),
            open,
            high,
            low,
            close
          };

          const newHistory = [...stock.history, newCandle];
          if (newHistory.length > 50) newHistory.shift(); 

          return {
            ...stock,
            price: close,
            history: newHistory
          };
        });
      });

    }, DAY_MS);

    return () => clearInterval(interval);
  }, [phase, isPaused]);

  // --- Silent Trigger Logic ---
  
  // Trigger 1: 30 days, Global only, 80% Positive
  const handleTriggerBoom = useCallback(() => {
    const startDate = new Date(currentDateRef.current);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 30);
    
    marketModeRef.current = {
        type: 'BOOM',
        expiryTime: endDate.getTime()
    };
    // No alert/news injection here
  }, []);

  // Trigger 2: 60 days, Global only, 80% Negative
  const handleTriggerCrisis = useCallback(() => {
    const startDate = new Date(currentDateRef.current);
    const endDate = new Date(startDate);
    endDate.setDate(startDate.getDate() + 60);

    marketModeRef.current = {
        type: 'CRISIS',
        expiryTime: endDate.getTime()
    };
    // No alert/news injection here
  }, []);


  const handleStartGame = useCallback((teamCount: number) => {
    const newTeams: Team[] = Array.from({ length: teamCount }, (_, index) => ({
      id: index + 1,
      name: `第 ${index + 1} 組`,
      cash: INITIAL_CASH,
      portfolio: {},
      initialCash: INITIAL_CASH,
      tradeCount: 0,
      totalFees: 0
    }));

    setTeams(newTeams);
    const startDate = new Date('2025-01-01');
    setCurrentDate(startDate);
    currentDateRef.current = startDate;
    lastNewsDateRef.current = startDate.getTime() - (6 * 24 * 60 * 60 * 1000); 
    activeEffectRef.current = null;
    marketModeRef.current = { type: 'NORMAL', expiryTime: 0 };
    setNews([]);
    setIsPaused(false);
    setPhase(AppPhase.DASHBOARD);
  }, []);

  const handleEndGame = useCallback(() => {
    setPhase(AppPhase.GAME_OVER);
    setIsPaused(true);
  }, []);

  const handleReset = useCallback(() => {
    setTeams([]);
    setPhase(AppPhase.SETUP);
    setNews([]);
    setIsPaused(false);
    activeEffectRef.current = null;
    marketModeRef.current = { type: 'NORMAL', expiryTime: 0 };
  }, []);

  const handleTrade = useCallback((teamId: number, stockId: string, type: 'BUY' | 'SELL', quantity: number) => {
    setTeams(currentTeams => currentTeams.map(team => {
      if (team.id !== teamId) return team;

      const stock = stocks.find(s => s.id === stockId);
      if (!stock) return team;

      const baseAmount = stock.price * quantity;
      const fee = baseAmount * 0.01;
      const currentQty = team.portfolio[stockId] || 0;

      if (type === 'BUY') {
        const totalCost = baseAmount + fee;
        if (team.cash >= totalCost) {
          return {
            ...team,
            cash: team.cash - totalCost,
            portfolio: {
              ...team.portfolio,
              [stockId]: currentQty + quantity
            },
            tradeCount: team.tradeCount + 1,
            totalFees: team.totalFees + fee
          };
        }
      } else if (type === 'SELL') {
        if (currentQty >= quantity) {
          const totalRevenue = baseAmount - fee;
          const newPortfolio = { ...team.portfolio };
          newPortfolio[stockId] = currentQty - quantity;
          return {
            ...team,
            cash: team.cash + totalRevenue,
            portfolio: newPortfolio,
            tradeCount: team.tradeCount + 1,
            totalFees: team.totalFees + fee
          };
        }
      }
      return team;
    }));
  }, [stocks]); 

  return (
    <div className="antialiased text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 min-h-screen font-sans">
      {phase === AppPhase.SETUP && (
        <SetupScreen onStartGame={handleStartGame} />
      )}
      {phase === AppPhase.DASHBOARD && (
        <Dashboard 
          teams={teams} 
          onGameEnd={handleEndGame} 
          stocks={stocks}
          currentDate={currentDate}
          onTrade={handleTrade}
          news={news}
          isPaused={isPaused}
          onTogglePause={() => setIsPaused(prev => !prev)}
          onTriggerBoom={handleTriggerBoom}
          onTriggerCrisis={handleTriggerCrisis}
        />
      )}
      {phase === AppPhase.GAME_OVER && (
        <SettlementScreen teams={teams} stocks={stocks} onRestart={handleReset} />
      )}
    </div>
  );
};

export default App;
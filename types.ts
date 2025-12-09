export interface Team {
  id: number;
  name: string;
  cash: number;
  portfolio: { [stockId: string]: number }; // Map stock ID to quantity
  initialCash: number;
  tradeCount: number;
  totalFees: number;
}

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export interface Stock {
  id: string;
  symbol: string;
  name: string;
  color: string;
  price: number;
  history: Candle[];
}

export interface NewsItem {
  id: number;
  time: number;
  title: string;
  type: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
}

export enum AppPhase {
  SETUP = 'SETUP',
  DASHBOARD = 'DASHBOARD',
  GAME_OVER = 'GAME_OVER'
}

export interface MarketState {
  indexPrice: number;
  trend: 'UP' | 'DOWN' | 'FLAT';
}
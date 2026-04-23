import React, { useState, useMemo, useEffect } from 'react';
import { 
  TrendingUp, 
  Calculator,
  RefreshCw,
  ShieldCheck,
  LineChart,
  ArrowRightLeft,
  X
} from 'lucide-react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  LineChart as ReChart,
  Line,
  Legend,
  ReferenceLine,
  Label,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { motion } from 'motion/react';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const formatCurrency = (val: number) => {
  if (val >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  if (val >= 1000) return `₹${(val / 1000).toFixed(1)}K`;
  return `₹${val.toFixed(0)}`;
};

const MARKET_BENCHMARKS = [
  { name: 'Index Funds', ticker: '^NSEI, ^GSPC', price: 'Market Avg', roi: 0.12, riskScore: 4, color: '#6366f1' },
  { name: 'General Equity', ticker: 'VTI, NQ=F', price: 'Equity-Proxied', roi: 0.15, riskScore: 7, color: '#8b5cf6' },
  { name: 'Metals', ticker: 'Gold, Silver', price: '₹72,400/10g', roi: 0.085, riskScore: 3, color: '#f59e0b' },
  { name: 'Estates', ticker: 'VNQ, IYR', price: 'REIT Index', roi: 0.10, riskScore: 5, color: '#10b981' },
  { name: 'F&O', ticker: '^INDIAVIX', price: 'High-Vol', roi: 0.22, riskScore: 10, color: '#ef4444' },
  { name: 'Bank Schemes', ticker: 'Fixed Deposit', price: '7.5% Base', roi: 0.075, riskScore: 1, color: '#3b82f6' },
  { name: 'Debt Funds', ticker: 'Liquid MF', price: 'Debt-Proxied', roi: 0.08, riskScore: 2, color: '#64748b' }
];

// Asset Classes - Initialized with benchmarks
const INITIAL_ASSET_CLASSES = MARKET_BENCHMARKS;

function WealthApp() {
  // persistence and basic state
  const [isLoaded, setIsLoaded] = useState(false);
  const [currentCorpus, setCurrentCorpus] = useState<number>(1000000);
  const [targetCorpus, setTargetCorpus] = useState<number>(5000000);
  const [years, setYears] = useState<number>(10);
  const [inflationRate, setInflationRate] = useState<number>(7);
  const [riskLevel, setRiskLevel] = useState<number>(5);
  const [assetClasses, setAssetClasses] = useState(INITIAL_ASSET_CLASSES);

  // Load from localStorage
  useEffect(() => {
    function initData() {
      const saved = localStorage.getItem('wealth_catalyst_data');
      if (saved) {
        try {
          const sourceData = JSON.parse(saved);
          if (sourceData.currentCorpus) setCurrentCorpus(sourceData.currentCorpus);
          if (sourceData.targetCorpus) setTargetCorpus(sourceData.targetCorpus);
          if (sourceData.years) setYears(sourceData.years);
          if (sourceData.riskLevel) setRiskLevel(sourceData.riskLevel);
          if (sourceData.inflationRate) setInflationRate(sourceData.inflationRate);
          // If no local assets saved or local data is stale, fallback to INITIAL_ASSET_CLASSES
          if (sourceData.assetClasses && sourceData.assetClasses.length > 0) {
            setAssetClasses(sourceData.assetClasses);
          } else {
            setAssetClasses(INITIAL_ASSET_CLASSES);
          }
        } catch (e) {
          console.error("Failed to parse local data", e);
        }
      }

      setIsLoaded(true);
    }

    initData();
  }, []);

  // Sync to Local
  useEffect(() => {
    if (isLoaded) {
      const dataToSave = {
        currentCorpus,
        targetCorpus,
        years,
        riskLevel,
        inflationRate,
        assetClasses
      };
      
      localStorage.setItem('wealth_catalyst_data', JSON.stringify(dataToSave));
    }
  }, [currentCorpus, targetCorpus, years, riskLevel, inflationRate, assetClasses, isLoaded]);

  const results = useMemo(() => {
    const yearsArr = Array.from({ length: Math.ceil(years) + 1 }, (_, i) => i);
    const inflation = inflationRate / 100;

    return assetClasses.map(asset => {
      const annualROI = asset.roi;
      
      const chartData = yearsArr.map(yr => {
        const value = currentCorpus * Math.pow(1 + annualROI, yr);
        const inflationAdjustedValue = value / Math.pow(1 + inflation, yr);
        return {
          year: yr,
          [asset.name]: Math.round(value),
          [`${asset.name}_Real`]: Math.round(inflationAdjustedValue)
        };
      });

      const finalValue = currentCorpus * Math.pow(1 + annualROI, years);
      const finalRealValue = finalValue / Math.pow(1 + inflation, years);
      const gap = targetCorpus - finalRealValue;

      return {
        ...asset,
        finalValue,
        finalRealValue,
        gap,
        isSuccess: finalRealValue >= targetCorpus,
        chartData
      };
    });
  }, [currentCorpus, targetCorpus, years, inflationRate, assetClasses]);

  const combinedChartData = useMemo(() => {
    const yearsArr = Array.from({ length: Math.ceil(years) + 1 }, (_, i) => i);
    return yearsArr.map(yr => {
      const dataPoint: any = { year: `Year ${yr}` };
      results.forEach(res => {
        dataPoint[res.name] = res.chartData[yr][res.name];
      });
      return dataPoint;
    });
  }, [results, years]);

  const bestAsset = results.length > 0 ? [...results].sort((a, b) => b.finalRealValue - a.finalRealValue)[0] : null;

  const personalizedRecommendation = useMemo(() => {
    if (results.length === 0) return null;
    
    // Algorithm: Filter assets where riskScore <= user risk level (with some buffer)
    // Then pick the one that gets closest to or exceeds the target.
    const eligibleAssets = results.filter(asset => asset.riskScore <= (riskLevel + 1));
    
    if (eligibleAssets.length === 0) {
      // If no asset is safe enough, return the one with the lowest riskScore
      return [...results].sort((a, b) => a.riskScore - b.riskScore)[0];
    }
    
    // Of the eligible ones, find the one with best performance
    return [...eligibleAssets].sort((a, b) => b.finalRealValue - a.finalRealValue)[0];
  }, [results, riskLevel]);

  const successRate = results.length > 0 ? (results.filter(r => r.isSuccess).length / results.length) * 100 : 0;

  // Threshold Alert Logic removed

  const portfolioStrategy = useMemo(() => {
    if (results.length === 0) return null;

    let allocations: Record<string, number> = {
      'Index Funds': 0,
      'General Equity': 0,
      'Metals': 0,
      'Estates': 0,
      'F&O': 0,
      'Bank Schemes': 0,
      'Debt Funds': 0
    };

    // 1. THE BASE SHIELD (Protection layer)
    if (riskLevel <= 5) {
      const totalShield = (10 - riskLevel) * 10;
      // We prioritize Bank Schemes for the "message" protection, but keep Metals as a separate hedge
      allocations['Bank Schemes'] = totalShield * 0.8; 
      allocations['Metals'] = Math.max(10, totalShield * 0.2); 
    } else {
      allocations['Bank Schemes'] = 15;
      allocations['Metals'] = 10; // Minimum Metals for any portfolio
    }

    // 5. STABILITY LAYER (Debt)
    if (riskLevel <= 7) {
      allocations['Debt Funds'] = Math.max(15, (8 - riskLevel) * 5);
    }

    // 3. ALPHA & HEDGING (F&O) - Priority add-on for hedging downside
    // Let's make F&O appear from Risk 6+ as a tactical hedge
    if (riskLevel >= 6) {
      allocations['F&O'] = (riskLevel - 5) * 2.5; // Scaled allocation (2.5% to 12.5%)
    }

    // 4. INFLATION OFFSET (Estates)
    if (inflationRate > 4) {
      allocations['Estates'] = Math.max(5, (inflationRate - 3) * 2);
    }

    // 2. GROWTH ENGINE (Remaining)
    const used = Object.values(allocations).reduce((a, b) => a + b, 0);
    const remaining = Math.max(0, 100 - used);
    
    if (remaining > 0) {
      if (years > 5) {
        allocations['Index Funds'] += remaining * 0.7;
        allocations['General Equity'] += remaining * 0.3;
      } else {
        allocations['General Equity'] += remaining;
      }
    }

    // Advice Logic
    const most = Object.entries(allocations).sort((a, b) => b[1] - a[1])[0];
    const least = Object.entries(allocations).filter(a => a[1] > 0).sort((a, b) => a[1] - b[1])[0];
    const isAchievable = results.some(r => r.isSuccess);

    const adviceMap: Record<string, string> = {
      'Metals': 'Shields capital against volatility.',
      'Bank Schemes': 'Shields capital against volatility.',
      'F&O': 'Hedges downside risk via Protective Puts.',
      'Estates': 'Offsets inflation debasement.',
      'Debt Funds': 'Provides stable yields while bridging fixed-income and equity.',
      'Index Funds': 'Core growth engine for corpus target.',
      'General Equity': 'Aggressive growth engine for long-term alpha.'
    };

    const allocationItems = Object.entries(allocations)
      .filter(a => a[1] > 0)
      .map(([name, pct]) => {
        const asset = assetClasses.find(as => as.name === name);
        return {
          name,
          pct,
          color: asset?.color || '#ffffff',
          advice: adviceMap[name] || 'Standard asset allocation.'
        };
      });

    return {
      allocations: allocationItems,
      shieldPct: allocations['Bank Schemes'] || 0,
      most,
      least,
      isAchievable
    };
  }, [results, riskLevel, years, inflationRate, assetClasses]);

  return (
    <div className="min-h-screen bg-surface-base text-text-primary p-8 relative overflow-hidden font-sans">
      <div className="mesh-gradient-1" />
      <div className="mesh-gradient-2" />

      <header className="flex justify-between items-center mb-6 relative z-10 font-sans">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
            Wealth Catalyst
          </h1>
          <p className="text-text-secondary text-sm italic">Advanced Multi-Asset Projection Simulator</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="px-4 py-2 bg-white/5 border border-white/10 rounded-full backdrop-blur-md flex items-center gap-2 text-text-secondary">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-secondary animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span className="text-[10px] uppercase tracking-widest ">Status: </span>
            <span className="text-[10px] font-mono text-brand-secondary">ACTIVE SYNC</span>
          </div>
        </div>
      </header>

      <main className="grid grid-cols-12 gap-6 relative z-10">
        <aside className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <section className="p-6 glass-panel h-full flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Calculator size={20} className="text-brand-primary" />
                Configuration
              </h2>
            </div>
            
            <div className="space-y-5 flex-1">
              <InputField 
                label="Current Corpus (₹)" 
                value={currentCorpus} 
                onChange={(v) => setCurrentCorpus(Number(v))} 
                min={0}
              />
              <InputField 
                label="Target Corpus (₹)" 
                value={targetCorpus} 
                onChange={(v) => setTargetCorpus(Number(v))} 
                min={0}
              />
              <div className="grid grid-cols-2 gap-4">
                <InputField 
                  label="Duration (Years)" 
                  value={years} 
                  onChange={(v) => setYears(Number(v))} 
                  min={1}
                />
                <InputField 
                  label="Inflation (%)" 
                  value={inflationRate} 
                  onChange={(v) => setInflationRate(Number(v))} 
                  min={0}
                />
              </div>

              <div className="pt-2">
                <div className="flex justify-between items-center mb-2">
                  <p className="text-[10px] uppercase tracking-widest text-text-secondary font-bold">Risk Appetite ({riskLevel}/10)</p>
                  <span className={cn(
                    "text-[10px] font-black uppercase px-2 py-0.5 rounded",
                    riskLevel <= 3 ? "bg-green-500/10 text-green-400" :
                    riskLevel <= 7 ? "bg-orange-500/10 text-orange-400" :
                    "bg-rose-500/10 text-rose-400"
                  )}>
                    {riskLevel <= 3 ? 'Conservative' : riskLevel <= 7 ? 'Moderate' : 'Aggressive'}
                  </span>
                </div>
                <input 
                  type="range" 
                  min="1" 
                  max="10" 
                  step="1" 
                  value={riskLevel}
                  onChange={(e) => setRiskLevel(Number(e.target.value))}
                  className="w-full h-1.5 bg-white/5 rounded-lg appearance-none cursor-pointer accent-brand-primary"
                />
              </div>

              <div className="pt-2">
                <p className="text-[10px] uppercase tracking-widest text-text-secondary font-bold mb-1">Target Success Rate</p>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl font-black text-brand-secondary">{successRate.toFixed(1)}%</span>
                  <span className="text-[10px] text-text-secondary font-mono">({results.filter(r => r.isSuccess).length}/{results.length} Goals Met)</span>
                </div>
                <div className="w-full bg-white/5 border border-white/5 h-1.5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${successRate}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="bg-brand-secondary h-full rounded-full shadow-[0_0_10px_rgba(16,185,129,0.3)]" 
                  />
                </div>
              </div>

              <button className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 py-4 rounded-xl font-bold uppercase tracking-widest text-[10px] mt-2 shadow-lg shadow-indigo-900/20 transition-all text-white flex items-center justify-center gap-2">
                <ArrowRightLeft size={14} /> Calculate returns over investment options
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-white/10">
              <div className="p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/20">
                <p className="text-[9px] uppercase tracking-widest font-black text-brand-primary mb-1">Data Perspective</p>
                <p className="text-[10px] text-indigo-100/60 leading-tight">
                  Local persistence active. Market data based on institutional-grade benchmarks.
                </p>
              </div>
            </div>
          </section>

          <div className={cn(
            "p-4 rounded-2xl border backdrop-blur-md transition-all duration-500",
            personalizedRecommendation?.isSuccess 
              ? "bg-brand-secondary/10 border-brand-secondary/20" 
              : "bg-indigo-500/10 border-indigo-500/20"
          )}>
            <p className="text-[10px] uppercase tracking-tighter text-brand-primary mb-1 opacity-70 flex justify-between items-center font-bold">
              <span className="flex items-center gap-1"><TrendingUp size={10} /> Smart Recommendation</span>
              {personalizedRecommendation && (
                <span className="text-[9px] px-1.5 py-0.5 bg-white/5 rounded tabular-nums">Risk: {personalizedRecommendation.riskScore}/10</span>
              )}
            </p>
            <div className="text-xs text-indigo-100 leading-relaxed font-medium">
              {!personalizedRecommendation 
                ? "Calibrating your ideal portfolio path..." 
                : (
                  <div className="space-y-1.5">
                    <p>Based on your <span className="text-brand-secondary font-bold italic">{riskLevel <= 3 ? 'Conservative' : riskLevel <= 7 ? 'Moderate' : 'Aggressive'}</span> profile, your best fit is <span className="font-bold underline" style={{ color: personalizedRecommendation.color }}>{personalizedRecommendation.name}</span>.</p>
                    <p className="text-[10px] text-text-secondary">Expected yield: <span className="text-white">{(personalizedRecommendation.roi * 100).toFixed(1)}%</span>. {personalizedRecommendation.isSuccess ? "This option is compatible with your target corpus." : "Note: This may fall short of your target; consider increasing duration."}</p>
                  </div>
                )
              }
            </div>
          </div>
        </aside>

        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          <section className="h-[380px] p-6 glass-panel relative flex flex-col">
            <h3 className="text-[10px] font-semibold text-text-secondary mb-8 uppercase tracking-widest flex items-center gap-2">
              <LineChart size={14} className="text-brand-primary" />
              Dynamic Portfolio Run ({years}-Years)
            </h3>
            
            <div className="flex-1 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ReChart data={combinedChartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis 
                    dataKey="year" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 9, fill: '#94a3b8' }} 
                    dy={10} 
                    interval="preserveStartEnd"
                    minTickGap={30}
                  />
                  <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 9, fill: '#94a3b8' }} 
                    tickFormatter={(val) => formatCurrency(val)} 
                    domain={[0, (dataMax: number) => Math.max(dataMax, targetCorpus * 1.1)]}
                  />
                  <ReferenceLine 
                    y={targetCorpus} 
                    stroke="#10b981" 
                    strokeDasharray="5 5" 
                    strokeWidth={1}
                  >
                    <Label 
                      value="Target Goal" 
                      position="insideRight" 
                      fill="#10b981" 
                      fontSize={10} 
                      fontWeight="bold"
                      offset={10}
                    />
                  </ReferenceLine>
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '10px', color: '#f8fafc' }}
                    itemStyle={{ padding: '2px 0' }}
                    formatter={(val: number) => [formatCurrency(val), '']}
                  />
                  {assetClasses.map((asset) => (
                    <Line 
                      key={asset.name}
                      type="monotone" 
                      dataKey={asset.name} 
                      stroke={asset.color} 
                      strokeWidth={2.5}
                      dot={false}
                      activeDot={{ r: 4, strokeWidth: 0 }}
                      animationDuration={1500}
                    />
                  ))}
                  <Legend 
                    verticalAlign="top" 
                    align="right" 
                    iconType="circle"
                    content={({ payload }) => (
                      <div className="flex flex-wrap justify-end gap-x-4 gap-y-1 mb-4">
                        {payload?.map((entry: any) => (
                          <div key={entry.value} className="flex items-center gap-1.5">
                            <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-[9px] font-bold text-text-secondary uppercase tracking-wider">{entry.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  />
                </ReChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="flex-1 p-1 glass-panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-white/5 text-[10px] text-text-secondary uppercase tracking-widest font-semibold">
                    <th className="px-6 py-4">Asset Class (Ticker)</th>
                    <th className="px-6 py-4 text-center">Live Price/Rate</th>
                    <th className="px-6 py-4 text-center">Market ROI</th>
                    <th className="px-6 py-4 text-right">Future Val</th>
                    <th className="px-6 py-4 text-right">Real Val</th>
                  </tr>
                </thead>
                <tbody className="text-sm font-mono divide-y divide-white/5">
                  {results.map((res) => (
                    <tr key={res.name} className="hover:bg-white/[0.02] transition-colors group">
                      <td className="px-6 py-3 font-sans font-medium">
                        <div className="flex flex-col">
                          <span style={{ color: res.color }}>{res.name}</span>
                          <span className="text-[9px] text-text-muted opacity-60">{res.ticker}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3 text-center text-text-secondary text-xs">{res.price}</td>
                      <td className="px-6 py-3 text-center text-brand-secondary font-bold">
                        {`${(res.roi * 100).toFixed(1)}%`}
                      </td>
                      <td className="px-6 py-3 text-right text-[11px]">{formatCurrency(res.finalValue)}</td>
                      <td className="px-6 py-3 text-right text-text-primary text-[11px] font-bold">{formatCurrency(res.finalRealValue)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {portfolioStrategy && (
            <motion.section 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-6 glass-panel flex flex-col gap-6"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold uppercase tracking-widest text-brand-primary flex items-center gap-2">
                  <ShieldCheck size={18} />
                  Intelligent Portfolio Strategy
                </h3>
                <div className="flex items-center gap-2 px-3 py-1 bg-brand-secondary/10 border border-brand-secondary/20 rounded-full">
                  <span className="text-[10px] font-black text-brand-secondary uppercase tracking-widest">Base Shield: {portfolioStrategy.shieldPct}%</span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <div className="flex flex-col gap-6">
                  <div className="overflow-hidden border border-white/5 rounded-xl bg-white/[0.02]">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-white/5 text-[9px] text-text-secondary uppercase tracking-widest font-bold">
                          <th className="px-4 py-3">Asset</th>
                          <th className="px-4 py-3 text-center">Alloc %</th>
                          <th className="px-4 py-3">Strategy Advice</th>
                        </tr>
                      </thead>
                      <tbody className="text-[11px] font-medium divide-y divide-white/5">
                        {portfolioStrategy.allocations.map((item) => (
                          <tr key={item.name} className="hover:bg-white/[0.02] transition-colors">
                            <td className="px-4 py-3 text-text-primary flex items-center gap-2">
                              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                              {item.name}
                            </td>
                            <td className="px-4 py-3 text-center font-bold text-brand-secondary">{item.pct.toFixed(0)}%</td>
                            <td className="px-4 py-3 text-text-secondary italic">{item.advice}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-[9px] uppercase font-bold text-text-secondary mb-1">Invest MOST In</p>
                      <p className="text-sm font-black text-brand-secondary">{portfolioStrategy.most[0]}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <p className="text-[9px] uppercase font-bold text-text-secondary mb-1">Invest LEAST In</p>
                      <p className="text-sm font-black text-rose-400">{portfolioStrategy.least[0]}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-6">
                  <div className="h-[240px] w-full flex items-center justify-center relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={portfolioStrategy.allocations}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey="pct"
                          stroke="none"
                        >
                          {portfolioStrategy.allocations.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip 
                           contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(10px)', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.1)', fontSize: '10px', color: '#f8fafc' }}
                           formatter={(val: number, name: string) => [`${val}%`, name]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[10px] uppercase tracking-widest text-text-muted font-bold">Strategy</span>
                      <span className="text-xl font-black text-white">{portfolioStrategy.shieldPct}%</span>
                      <span className="text-[8px] uppercase tracking-tighter text-brand-secondary font-bold">Protected</span>
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <div className="p-4 rounded-xl border border-brand-primary/20 bg-brand-primary/5 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0 bg-brand-primary/20 text-brand-primary">
                        <ShieldCheck size={20} />
                      </div>
                      <div>
                        <p className="text-[11px] font-medium leading-normal">
                          <span className="text-[10px] uppercase font-black tracking-widest text-brand-primary block mb-1">Principal Protection</span>
                          <span className="text-white font-bold">{portfolioStrategy.shieldPct}%</span> of your capital is parked in Bank Schemes to save your base capital while the remaining pursue growth.
                        </p>
                      </div>
                    </div>

                    <div className={cn(
                      "p-4 rounded-xl border flex items-center gap-3",
                      portfolioStrategy.isAchievable ? "bg-emerald-500/10 border-emerald-500/30" : "bg-amber-500/10 border-amber-500/30"
                    )}>
                      <div className={cn(
                        "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                        portfolioStrategy.isAchievable ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"
                      )}>
                        {portfolioStrategy.isAchievable ? <ShieldCheck size={20} /> : <Calculator size={20} />}
                      </div>
                      <div>
                        <p className="text-[10px] uppercase font-black tracking-widest mb-0.5">Real-World Check</p>
                        <p className="text-[11px] font-medium leading-normal">
                          {portfolioStrategy.isAchievable 
                            ? `With a ${years}-year horizon and current inflation of ${inflationRate}%, reaching ${formatCurrency(targetCorpus)} is realistic within this hybrid framework.`
                            : `Warning: Your target corpus appears aggressive for a ${years}-year timeframe. Consider extending the horizon or adjusting the risk appetite.`}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </div>
      </main>

      <div className="mt-8 p-4 rounded-xl border border-white/5 bg-white/[0.02] text-center relative z-10">
        <p className="text-[10px] text-text-muted leading-relaxed max-w-2xl mx-auto">
          <span className="font-bold text-text-secondary">Disclaimer</span> - This portfolio is purely an advice based upon trends of market. Market of any sort is subject to volitality and we are not responsible for any financial loss.
        </p>
      </div>

      <footer className="mt-8 flex justify-between items-center text-[10px] text-text-muted uppercase tracking-[0.2em] relative z-10">
        <p>© 2024 Quantum Finance Simulations</p>
        <div className="flex gap-4 items-center">
          <div className="flex items-center gap-1 text-brand-secondary">
             <ShieldCheck size={12} />
             <span>Local Guard Active</span>
          </div>
          <p className="opacity-40">|</p>
          <p>Engine: Quantum Benchmark Matrix</p>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <WealthApp />
  );
}

function InputField({ label, value, onChange, min, max }: { label: string, value: number, onChange: (v: string) => void, min?: number, max?: number }) {
  return (
    <div className="flex flex-col gap-2">
      <label className="block text-[10px] font-medium text-text-secondary uppercase tracking-wider">{label}</label>
      <input 
        type="number" 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        min={min}
        max={max}
        className="glass-input text-lg font-mono"
      />
    </div>
  );
}

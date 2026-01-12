import React, { useState, useEffect } from 'react';
import { 
  Calculator, 
  History, 
  Sparkles, 
  Trash2, 
  Settings, 
  Menu, 
  X, 
  Info
} from 'lucide-react';
import { CalculatorMode, CalculationHistory, AIExplanation } from './types';
import { getMathExplanation, solveWordProblem } from './services/geminiService';

interface CalcButtonProps {
  children: React.ReactNode;
  onClick: () => void;
  className?: string;
}

const CalcButton: React.FC<CalcButtonProps> = ({ children, onClick, className = '' }) => (
  <button 
    onClick={onClick}
    className={`flex items-center justify-center h-16 md:h-20 rounded-2xl text-xl md:text-2xl font-medium transition-all active:scale-95 hover:brightness-125 ${className.includes('bg-') ? className : 'bg-slate-800/40 text-white'} ${className}`}
  >
    {children}
  </button>
);

const App: React.FC = () => {
  const [mode, setMode] = useState<CalculatorMode>('standard');
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [history, setHistory] = useState<CalculationHistory[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [aiExplanation, setAiExplanation] = useState<AIExplanation | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [wordProblem, setWordProblem] = useState('');

  useEffect(() => {
    const saved = localStorage.getItem('calc-history');
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  useEffect(() => {
    localStorage.setItem('calc-history', JSON.stringify(history));
  }, [history]);

  const handleClear = () => {
    setDisplay('0');
    setExpression('');
  };

  const handleDelete = () => {
    setDisplay(prev => prev.length > 1 ? prev.slice(0, -1) : '0');
  };

  const handleNumber = (num: string) => {
    setDisplay(prev => prev === '0' ? num : prev + num);
  };

  const handleOperator = (op: string) => {
    setExpression(`${display} ${op} `);
    setDisplay('0');
  };

  const handleCalculate = () => {
    try {
      const fullExpression = expression + display;
      const sanitized = fullExpression.replace(/[^-+*/().0-9]/g, '');
      // eslint-disable-next-line no-eval
      const result = eval(sanitized).toString();
      
      const newEntry: CalculationHistory = {
        id: Date.now().toString(),
        expression: fullExpression,
        result,
        timestamp: Date.now()
      };

      setHistory(prev => [newEntry, ...prev]);
      setDisplay(result);
      setExpression('');
    } catch (err) {
      setDisplay('Error');
    }
  };

  const handleScientific = (func: string) => {
    try {
      const val = parseFloat(display);
      let result = 0;
      switch (func) {
        case 'sin': result = Math.sin(val); break;
        case 'cos': result = Math.cos(val); break;
        case 'tan': result = Math.tan(val); break;
        case 'sqrt': result = Math.sqrt(val); break;
        case 'log': result = Math.log10(val); break;
        case 'ln': result = Math.log(val); break;
        case 'sq': result = val * val; break;
        case 'pi': result = Math.PI; break;
        default: break;
      }
      const rounded = Number(result.toFixed(8)).toString();
      setDisplay(rounded);
      setHistory(prev => [{
        id: Date.now().toString(),
        expression: `${func}(${val})`,
        result: rounded,
        timestamp: Date.now()
      }, ...prev]);
    } catch (err) {
      setDisplay('Error');
    }
  };

  const handleAskGemini = async (exp: string, res: string) => {
    setIsLoadingAI(true);
    setIsAiModalOpen(true);
    setAiExplanation(null);
    try {
      const explanation = await getMathExplanation(exp, res);
      setAiExplanation(explanation);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoadingAI(false);
    }
  };

  const handleSolveProblem = async () => {
    if (!wordProblem.trim()) return;
    setIsLoadingAI(true);
    setAiExplanation(null);
    try {
      const result = await solveWordProblem(wordProblem);
      setAiExplanation({
        explanation: result.explanation,
        steps: [`Equation: ${result.equation}`, `Answer: ${result.answer}`]
      });
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingAI(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row h-screen w-full bg-slate-950 overflow-hidden text-slate-100">
      <div className="md:hidden flex items-center justify-between p-4 bg-slate-900 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Calculator className="text-blue-500" size={24} />
          <span className="font-bold tracking-tight">GEMINI CALC</span>
        </div>
        <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-slate-800 rounded-full transition-colors">
          <Menu size={24} />
        </button>
      </div>

      <aside className={`fixed inset-0 z-50 md:relative md:flex md:w-80 flex-col bg-slate-900 border-r border-slate-800 transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
        <div className="flex items-center justify-between p-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <History className="text-blue-400" size={20} />
            <h2 className="text-lg font-semibold">History</h2>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setHistory([])} className="p-2 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded-lg transition-colors">
              <Trash2 size={18} />
            </button>
            <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2 hover:bg-slate-800 rounded-lg transition-colors">
              <X size={20} />
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {history.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-slate-500 opacity-50">
              <Calculator size={48} className="mb-4" />
              <p>No calculations yet</p>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="group p-4 bg-slate-800/40 rounded-xl hover:bg-slate-800 border border-transparent hover:border-slate-700 transition-all cursor-pointer" onClick={() => { setExpression(item.expression); setDisplay(item.result); }}>
                <div className="text-sm text-slate-400 mb-1 flex justify-between">
                  <span className="truncate">{item.expression}</span>
                  <button onClick={(e) => { e.stopPropagation(); handleAskGemini(item.expression, item.result); }} className="opacity-0 group-hover:opacity-100 text-blue-400 hover:text-blue-300 transition-opacity">
                    <Sparkles size={14} />
                  </button>
                </div>
                <div className="text-xl font-medium text-white truncate">= {item.result}</div>
              </div>
            ))
          )}
        </div>
        <div className="p-6 border-t border-slate-800 bg-slate-900/80 backdrop-blur-sm">
          <div className="flex items-center justify-between text-sm text-slate-400">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span>AI Engine Ready</span>
            </div>
            <Settings size={16} className="cursor-pointer hover:text-white" />
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col relative overflow-hidden">
        <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-600/10 blur-[120px] rounded-full -mr-64 -mt-64 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-purple-600/10 blur-[120px] rounded-full -ml-64 -mb-64 pointer-events-none"></div>
        <nav className="flex items-center justify-between px-8 py-6 z-10">
          <div className="flex gap-1">
            <button onClick={() => setMode('standard')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'standard' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>Standard</button>
            <button onClick={() => setMode('scientific')} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${mode === 'scientific' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:bg-slate-900'}`}>Scientific</button>
          </div>
          <button onClick={() => setIsAiModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 rounded-full text-white text-sm font-semibold transition-all shadow-lg shadow-indigo-600/20">
            <Sparkles size={16} />
            <span>AI Solve</span>
          </button>
        </nav>
        <div className="flex-1 flex flex-col justify-end px-8 pb-8 z-10">
          <div className="text-right mb-4">
            <span className="text-2xl text-slate-500 mono tracking-wider">{expression || '\u00A0'}</span>
          </div>
          <div className="flex items-baseline justify-end gap-4 overflow-hidden">
            <span className="text-7xl md:text-9xl font-light text-white mono truncate">{display}</span>
          </div>
        </div>
        <div className="bg-slate-900/50 backdrop-blur-xl border-t border-slate-800/50 p-6 md:p-8 z-10">
          <div className={`max-w-4xl mx-auto grid gap-3 md:gap-4 ${mode === 'scientific' ? 'grid-cols-5' : 'grid-cols-4'}`}>
            {mode === 'scientific' && (
              <>
                <CalcButton onClick={() => handleScientific('sin')} className="text-blue-400 bg-slate-800/40">sin</CalcButton>
                <CalcButton onClick={() => handleScientific('cos')} className="text-blue-400 bg-slate-800/40">cos</CalcButton>
                <CalcButton onClick={() => handleScientific('tan')} className="text-blue-400 bg-slate-800/40">tan</CalcButton>
                <CalcButton onClick={() => handleScientific('sq')} className="text-blue-400 bg-slate-800/40">x²</CalcButton>
                <CalcButton onClick={() => handleScientific('pi')} className="text-blue-400 bg-slate-800/40">π</CalcButton>
                <CalcButton onClick={() => handleScientific('sqrt')} className="text-blue-400 bg-slate-800/40">√</CalcButton>
                <CalcButton onClick={() => handleScientific('log')} className="text-blue-400 bg-slate-800/40">log</CalcButton>
                <CalcButton onClick={() => handleScientific('ln')} className="text-blue-400 bg-slate-800/40">ln</CalcButton>
                <CalcButton onClick={() => handleOperator('**')} className="text-blue-400 bg-slate-800/40">^</CalcButton>
                <CalcButton onClick={() => handleNumber('(')} className="text-blue-400 bg-slate-800/40">(</CalcButton>
              </>
            )}
            <CalcButton onClick={handleClear} className={`bg-slate-800/60 text-red-400 font-bold ${mode === 'scientific' ? 'col-span-2' : 'col-span-2'}`}>AC</CalcButton>
            <CalcButton onClick={handleDelete} className="bg-slate-800/60 text-slate-300"><Trash2 size={20} /></CalcButton>
            <CalcButton onClick={() => handleOperator('/')} className="bg-slate-800/60 text-blue-400 font-bold">÷</CalcButton>
            {mode === 'scientific' && <CalcButton onClick={() => handleNumber(')')} className="text-blue-400 bg-slate-800/40">)</CalcButton>}
            <CalcButton onClick={() => handleNumber('7')}>7</CalcButton>
            <CalcButton onClick={() => handleNumber('8')}>8</CalcButton>
            <CalcButton onClick={() => handleNumber('9')}>9</CalcButton>
            <CalcButton onClick={() => handleOperator('*')} className="bg-slate-800/60 text-blue-400 font-bold">×</CalcButton>
            {mode === 'scientific' && <CalcButton onClick={() => handleOperator('%')} className="text-blue-400 bg-slate-800/40">%</CalcButton>}
            <CalcButton onClick={() => handleNumber('4')}>4</CalcButton>
            <CalcButton onClick={() => handleNumber('5')}>5</CalcButton>
            <CalcButton onClick={() => handleNumber('6')}>6</CalcButton>
            <CalcButton onClick={() => handleOperator('-')} className="bg-slate-800/60 text-blue-400 font-bold">−</CalcButton>
            {mode === 'scientific' && <div className="hidden md:block"></div>}
            <CalcButton onClick={() => handleNumber('1')}>1</CalcButton>
            <CalcButton onClick={() => handleNumber('2')}>2</CalcButton>
            <CalcButton onClick={() => handleNumber('3')}>3</CalcButton>
            <CalcButton onClick={() => handleOperator('+')} className="bg-slate-800/60 text-blue-400 font-bold">+</CalcButton>
            {mode === 'scientific' && <div className="hidden md:block"></div>}
            <CalcButton onClick={() => handleNumber('0')} className="col-span-2">0</CalcButton>
            <CalcButton onClick={() => handleNumber('.')}>.</CalcButton>
            <CalcButton onClick={handleCalculate} className="bg-blue-600 hover:bg-blue-500 text-white shadow-xl shadow-blue-600/30">=</CalcButton>
            {mode === 'scientific' && <div className="hidden md:block"></div>}
          </div>
        </div>
      </main>

      {isAiModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setIsAiModalOpen(false)}></div>
          <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
              <div className="flex items-center gap-3">
                <Sparkles className="text-blue-400" />
                <h2 className="text-xl font-bold">Gemini AI Assistant</h2>
              </div>
              <button onClick={() => setIsAiModalOpen(false)} className="p-2 hover:bg-slate-800 rounded-full"><X size={20} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <label className="text-sm font-medium text-slate-400">Word Problem Solver</label>
                <div className="relative">
                  <textarea value={wordProblem} onChange={(e) => setWordProblem(e.target.value)} placeholder="Enter a word problem..." className="w-full h-32 bg-slate-950 border border-slate-700 rounded-2xl p-4 text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-600 transition-all resize-none" />
                  <button onClick={handleSolveProblem} disabled={isLoadingAI || !wordProblem.trim()} className="absolute bottom-4 right-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-6 py-2 rounded-xl font-semibold flex items-center gap-2 transition-all">
                    {isLoadingAI ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : <Sparkles size={18} />}
                    Solve
                  </button>
                </div>
              </div>
              {aiExplanation && (
                <div className="bg-slate-800/40 border border-slate-700 rounded-2xl p-6 space-y-4">
                  <div>
                    <h3 className="text-blue-400 font-bold flex items-center gap-2 mb-2"><Info size={16} /> Solution</h3>
                    <p className="text-slate-200 leading-relaxed">{aiExplanation.explanation}</p>
                  </div>
                  {aiExplanation.steps && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Steps</h4>
                      <ul className="space-y-2">
                        {aiExplanation.steps.map((step, idx) => (
                          <li key={idx} className="flex gap-3 text-sm text-slate-300 bg-slate-900/50 p-3 rounded-lg border border-slate-800">
                            <span className="text-blue-500 font-mono font-bold">{idx + 1}.</span> {step}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
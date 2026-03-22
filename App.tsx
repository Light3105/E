/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BookOpen, 
  Layers, 
  CheckCircle2, 
  ChevronRight, 
  ChevronLeft, 
  RotateCcw, 
  Home, 
  Trophy,
  Search,
  Volume2,
  X,
  Zap,
  Star,
  Flame,
  Check,
  AlertCircle,
  Filter
} from 'lucide-react';
import { WORDS, Word } from './constants';

type View = 'home' | 'list' | 'flashcards' | 'quiz' | 'quiz-setup';
type QuizMode = 'en-to-jp' | 'jp-to-en' | 'mastery';

export default function App() {
  const [view, setView] = useState<View>('home');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // Quiz states
  const [quizMode, setQuizMode] = useState<QuizMode>('en-to-jp');
  const [quizScore, setQuizScore] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [quizQuestions, setQuizQuestions] = useState<{word: Word, options: string[], question: string, answer: string}[]>([]);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [quizRange, setQuizRange] = useState({ start: 1, end: 50 });
  
  const [searchQuery, setSearchQuery] = useState('');
  const [showOnlyUnmastered, setShowOnlyUnmastered] = useState(false);
  
  // Progress tracking
  const [masteredWords, setMasteredWords] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem('eigo_mastered_words');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('eigo_mastered_words', JSON.stringify(masteredWords));
  }, [masteredWords]);

  const filteredWords = useMemo(() => {
    let list = WORDS.filter(w => 
      w.english.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.japanese.includes(searchQuery)
    );
    if (showOnlyUnmastered) {
      list = list.filter(w => !masteredWords.includes(w.id));
    }
    return list;
  }, [searchQuery, showOnlyUnmastered, masteredWords]);

  const startQuiz = useCallback((mode: QuizMode) => {
    let sourceWords = WORDS.filter(w => w.id >= quizRange.start && w.id <= quizRange.end);
    
    if (mode === 'mastery') {
      sourceWords = sourceWords.filter(w => !masteredWords.includes(w.id));
      if (sourceWords.length < 4) {
        // If too few unmastered in range, fallback to all in range
        sourceWords = WORDS.filter(w => w.id >= quizRange.start && w.id <= quizRange.end);
      }
    }

    if (sourceWords.length === 0) {
      alert("選択された範囲に単語がありません。");
      return;
    }

    const shuffled = sourceWords.sort(() => 0.5 - Math.random()).slice(0, 10);
    const questions = shuffled.map(word => {
      const isEnToJp = mode === 'en-to-jp' || (mode === 'mastery' && Math.random() > 0.5);
      
      const question = isEnToJp ? word.english : word.japanese;
      const answer = isEnToJp ? word.japanese : word.english;
      
      const others = WORDS.filter(w => w.id !== word.id)
        .sort(() => 0.5 - Math.random())
        .slice(0, 3)
        .map(w => isEnToJp ? w.japanese : w.english);
        
      const options = [...others, answer].sort(() => 0.5 - Math.random());
      return { word, options, question, answer };
    });

    setQuizQuestions(questions);
    setCurrentIndex(0);
    setQuizScore(0);
    setQuizFinished(false);
    setSelectedAnswer(null);
    setIsCorrect(null);
    setQuizMode(mode);
    setView('quiz');
  }, [masteredWords]);

  const toggleMastered = (id: number) => {
    setMasteredWords(prev => {
      const newSet = prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id];
      return newSet;
    });
  };

  const handleQuizAnswer = (answer: string) => {
    if (selectedAnswer !== null) return; // Prevent multiple clicks
    
    const correct = answer === quizQuestions[currentIndex].answer;
    setSelectedAnswer(answer);
    setIsCorrect(correct);
    
    if (correct) {
      setQuizScore(prev => prev + 1);
      // Auto-mark as mastered if correct in quiz? Maybe optional.
    }

    // Delay before next question
    setTimeout(() => {
      if (currentIndex < quizQuestions.length - 1) {
        setCurrentIndex(prev => prev + 1);
        setSelectedAnswer(null);
        setIsCorrect(null);
      } else {
        setQuizFinished(true);
      }
    }, 1200);
  };

  const speak = (text: string) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="min-h-screen flex flex-col max-w-md mx-auto bg-[#0f172a] text-slate-200 relative overflow-hidden selection:bg-indigo-500/30">
      {/* Header */}
      <header className="p-6 flex items-center justify-between bg-[#0f172a]/80 backdrop-blur-xl sticky top-0 z-50 border-b border-white/5">
        <div className="flex items-center gap-2 cursor-pointer" onClick={() => setView('home')}>
          <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
            <Zap size={20} fill="currentColor" />
          </div>
          <h1 className="font-display font-black text-2xl tracking-tighter gradient-text">EigoMaster</h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex flex-col items-end">
            <span className="text-[10px] uppercase tracking-widest font-black text-slate-500">Progress</span>
            <span className="text-sm font-mono font-bold text-indigo-400">{masteredWords.length}/{WORDS.length}</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-y-auto pb-28">
        <AnimatePresence mode="wait">
          {view === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-8"
            >
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 to-rose-500 rounded-[2rem] blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative bg-slate-900 rounded-[2rem] p-8 border border-white/5 overflow-hidden">
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 text-rose-400 mb-2">
                      <Flame size={16} fill="currentColor" />
                      <span className="text-xs font-black uppercase tracking-widest">Today's Mission</span>
                    </div>
                    <h2 className="text-3xl font-display font-black mb-2 leading-tight">英単語を<br/>マスターしよう</h2>
                    <p className="text-slate-400 text-sm mb-8 leading-relaxed">高校必須の50単語を効率よく学習。毎日コツコツが合格への近道！</p>
                    <button 
                      onClick={() => setView('flashcards')}
                      className="btn-primary px-8 py-4 rounded-2xl font-black text-sm flex items-center gap-2 w-full justify-center"
                    >
                      学習を始める <ChevronRight size={18} />
                    </button>
                  </div>
                  <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => setView('list')}
                  className="neo-card p-6 rounded-3xl hover:border-indigo-500/50 transition-all text-left group relative overflow-hidden"
                >
                  <div className="w-12 h-12 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Layers size={24} />
                  </div>
                  <h3 className="font-black text-lg">単語帳</h3>
                  <p className="text-xs text-slate-500 mt-1">全50単語を確認</p>
                </button>
                <button 
                  onClick={() => setView('quiz-setup')}
                  className="neo-card p-6 rounded-3xl hover:border-rose-500/50 transition-all text-left group relative overflow-hidden"
                >
                  <div className="w-12 h-12 bg-rose-500/10 text-rose-400 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Trophy size={24} />
                  </div>
                  <h3 className="font-black text-lg">テスト</h3>
                  <p className="text-xs text-slate-500 mt-1">実力をチェック</p>
                </button>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs uppercase tracking-widest font-black text-slate-500">学習状況</h3>
                  <span className="text-xs font-bold text-indigo-400">{Math.round((masteredWords.length / WORDS.length) * 100)}% 達成</span>
                </div>
                <div className="bg-slate-900 rounded-2xl p-6 border border-white/5">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-emerald-500/10 text-emerald-400 rounded-xl flex items-center justify-center">
                        <Star size={20} fill="currentColor" />
                      </div>
                      <div>
                        <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Mastered</p>
                        <p className="text-xl font-display font-black">{masteredWords.length} <span className="text-sm text-slate-500 font-medium">words</span></p>
                      </div>
                    </div>
                  </div>
                  <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden p-0.5">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(masteredWords.length / WORDS.length) * 100}%` }}
                      className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.5)]"
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {view === 'quiz-setup' && (
            <motion.div 
              key="quiz-setup"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="space-y-6"
            >
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-2xl font-display font-black">テスト設定</h2>
                <button onClick={() => setView('home')} className="text-slate-500 hover:text-white"><X size={24} /></button>
              </div>

              <div className="bg-slate-900 rounded-3xl p-6 border border-white/5 space-y-4">
                <h3 className="text-xs uppercase tracking-widest font-black text-slate-500">出題範囲 (ID: 1-50)</h3>
                <div className="flex items-center gap-4">
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] text-slate-500 font-bold">開始</label>
                    <input 
                      type="number" 
                      min="1" 
                      max="50"
                      value={quizRange.start}
                      onChange={(e) => setQuizRange(prev => ({ ...prev, start: Math.max(1, parseInt(e.target.value) || 1) }))}
                      className="w-full bg-slate-800 border border-white/5 rounded-xl px-4 py-3 font-mono font-bold text-indigo-400 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <label className="text-[10px] text-slate-500 font-bold">終了</label>
                    <input 
                      type="number" 
                      min="1" 
                      max="50"
                      value={quizRange.end}
                      onChange={(e) => setQuizRange(prev => ({ ...prev, end: Math.min(50, parseInt(e.target.value) || 50) }))}
                      className="w-full bg-slate-800 border border-white/5 rounded-xl px-4 py-3 font-mono font-bold text-indigo-400 focus:outline-none focus:border-indigo-500/50"
                    />
                  </div>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <button 
                  onClick={() => startQuiz('en-to-jp')}
                  className="p-6 bg-slate-900 rounded-3xl border border-white/5 text-left group hover:border-indigo-500/50 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-black text-xl">英 → 日</h3>
                    <ChevronRight className="text-slate-700 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <p className="text-sm text-slate-500">英単語を見て日本語の意味を答えます。</p>
                </button>
                
                <button 
                  onClick={() => startQuiz('jp-to-en')}
                  className="p-6 bg-slate-900 rounded-3xl border border-white/5 text-left group hover:border-rose-500/50 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-black text-xl">日 → 英</h3>
                    <ChevronRight className="text-slate-700 group-hover:text-rose-400 transition-colors" />
                  </div>
                  <p className="text-sm text-slate-500">日本語の意味を見て英単語を答えます。</p>
                </button>
                
                <button 
                  onClick={() => startQuiz('mastery')}
                  className="p-6 bg-slate-900 rounded-3xl border border-white/5 text-left group hover:border-emerald-500/50 transition-all"
                >
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-black text-xl">苦手克服モード</h3>
                    <ChevronRight className="text-slate-700 group-hover:text-emerald-400 transition-colors" />
                  </div>
                  <p className="text-sm text-slate-500">まだ「覚えた」チェックをしていない単語から出題されます。</p>
                </button>
              </div>
            </motion.div>
          )}

          {view === 'list' && (
            <motion.div 
              key="list"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="flex flex-col gap-4 mb-8">
                <div className="relative">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={20} />
                  <input 
                    type="text" 
                    placeholder="単語を検索..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-14 pr-6 py-5 bg-slate-900 rounded-3xl border border-white/5 focus:outline-none focus:border-indigo-500/50 focus:ring-4 focus:ring-indigo-500/10 transition-all text-lg font-medium"
                  />
                </div>
                <button 
                  onClick={() => setShowOnlyUnmastered(!showOnlyUnmastered)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black transition-all w-fit ${
                    showOnlyUnmastered ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Filter size={14} />
                  {showOnlyUnmastered ? '未習得のみ表示中' : 'すべて表示中'}
                </button>
              </div>

              <div className="space-y-3">
                {filteredWords.map((word) => (
                  <div 
                    key={word.id}
                    className="p-5 bg-slate-900 rounded-[1.5rem] border border-white/5 flex items-center justify-between group hover:border-indigo-500/30 transition-all"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-10 h-10 rounded-2xl bg-slate-800 flex items-center justify-center text-xs font-black text-slate-500">
                        {word.id}
                      </div>
                      <div>
                        <div className="flex items-center gap-3">
                          <h4 className="font-black text-xl text-slate-100 tracking-tight">{word.english}</h4>
                          <button onClick={() => speak(word.english)} className="w-8 h-8 rounded-lg bg-slate-800 text-slate-400 hover:text-indigo-400 transition-colors flex items-center justify-center">
                            <Volume2 size={16} />
                          </button>
                        </div>
                        <p className="text-sm text-slate-400 mt-1 font-medium">{word.japanese}</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => toggleMastered(word.id)}
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${
                        masteredWords.includes(word.id) 
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                          : 'bg-slate-800 text-slate-600 hover:text-slate-400'
                      }`}
                    >
                      <CheckCircle2 size={24} />
                    </button>
                  </div>
                ))}
                {filteredWords.length === 0 && (
                  <div className="py-20 text-center text-slate-500">
                    <Search size={48} className="mx-auto mb-4 opacity-20" />
                    <p className="font-bold">単語が見つかりません</p>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {view === 'flashcards' && (
            <motion.div 
              key="flashcards"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center justify-center h-full gap-10"
            >
              <div className="w-full flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Progress</span>
                  <span className="text-sm font-mono font-bold text-indigo-400">{currentIndex + 1} / {WORDS.length}</span>
                </div>
                <button onClick={() => setView('home')} className="w-10 h-10 rounded-full bg-slate-900 border border-white/5 flex items-center justify-center text-slate-400 hover:text-white transition-colors">
                  <X size={20} />
                </button>
              </div>

              <div 
                className="w-full aspect-[4/5] perspective-1000 cursor-pointer"
                onClick={() => setIsFlipped(!isFlipped)}
              >
                <motion.div 
                  className="w-full h-full relative preserve-3d transition-transform duration-700 ease-out"
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                >
                  {/* Front */}
                  <div className="absolute inset-0 backface-hidden bg-slate-900 rounded-[3rem] border border-white/10 flex flex-col items-center justify-center p-10 shadow-2xl">
                    <div className="absolute top-10 right-10 flex flex-col gap-4">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          speak(WORDS[currentIndex].english);
                        }}
                        className="w-14 h-14 bg-indigo-500/10 text-indigo-400 rounded-2xl flex items-center justify-center hover:bg-indigo-500/20 transition-colors"
                      >
                        <Volume2 size={28} />
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleMastered(WORDS[currentIndex].id);
                        }}
                        className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${
                          masteredWords.includes(WORDS[currentIndex].id) 
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' 
                            : 'bg-slate-800 text-slate-600 hover:text-slate-400'
                        }`}
                      >
                        <CheckCircle2 size={28} />
                      </button>
                    </div>
                    <div className="absolute top-10 left-10">
                      <span className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center text-xs font-black text-slate-500">
                        {WORDS[currentIndex].id}
                      </span>
                    </div>
                    <h2 className="text-6xl font-display font-black text-white text-center tracking-tighter">{WORDS[currentIndex].english}</h2>
                    <div className="mt-12 flex items-center gap-2 text-slate-500">
                      <RotateCcw size={14} />
                      <p className="text-xs font-black uppercase tracking-widest">タップして裏返す</p>
                    </div>
                  </div>

                  {/* Back */}
                  <div className="absolute inset-0 backface-hidden bg-gradient-to-br from-indigo-600 to-violet-700 rounded-[3rem] flex flex-col items-center justify-center p-10 shadow-2xl rotate-y-180">
                    <h2 className="text-4xl font-black text-white text-center leading-tight">{WORDS[currentIndex].japanese}</h2>
                    <div className="mt-12 flex items-center gap-2 text-indigo-200/60">
                      <RotateCcw size={14} />
                      <p className="text-xs font-black uppercase tracking-widest">タップして戻す</p>
                    </div>
                  </div>
                </motion.div>
              </div>

              <div className="flex items-center gap-4 w-full">
                <button 
                  onClick={() => {
                    setCurrentIndex(prev => Math.max(0, prev - 1));
                    setIsFlipped(false);
                  }}
                  disabled={currentIndex === 0}
                  className="flex-1 py-5 btn-secondary rounded-[1.5rem] font-black text-sm disabled:opacity-30 flex items-center justify-center gap-2"
                >
                  <ChevronLeft size={20} /> 前へ
                </button>
                <button 
                  onClick={() => {
                    if (currentIndex < WORDS.length - 1) {
                      setCurrentIndex(prev => prev + 1);
                      setIsFlipped(false);
                    } else {
                      setView('home');
                    }
                  }}
                  className="flex-1 py-5 btn-primary rounded-[1.5rem] font-black text-sm flex items-center justify-center gap-2"
                >
                  {currentIndex === WORDS.length - 1 ? '終了' : '次へ'} <ChevronRight size={20} />
                </button>
              </div>
            </motion.div>
          )}

          {view === 'quiz' && (
            <motion.div 
              key="quiz"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="h-full flex flex-col"
            >
              {!quizFinished ? (
                <>
                  <div className="flex items-center justify-between mb-10">
                    <div className="flex flex-col">
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Question {currentIndex + 1} / 10</span>
                      <div className="w-40 h-2 bg-slate-800 rounded-full mt-2 overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 transition-all duration-500" 
                          style={{ width: `${((currentIndex + 1) / 10) * 100}%` }}
                        />
                      </div>
                    </div>
                    <div className="bg-indigo-500/20 text-indigo-400 px-4 py-2 rounded-2xl text-xs font-black border border-indigo-500/20">
                      SCORE: {quizScore}
                    </div>
                  </div>

                  <div className="bg-slate-900 rounded-[2.5rem] p-12 border border-white/5 mb-8 text-center relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-rose-500" />
                    <h2 className="text-5xl font-display font-black text-white tracking-tighter">{quizQuestions[currentIndex].question}</h2>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    {quizQuestions[currentIndex].options.map((option, idx) => {
                      const isSelected = selectedAnswer === option;
                      const isCorrectOption = option === quizQuestions[currentIndex].answer;
                      
                      let buttonClass = "p-6 bg-slate-900 rounded-3xl border border-white/5 text-left transition-all font-bold text-slate-300 text-lg active:scale-[0.98]";
                      
                      if (selectedAnswer !== null) {
                        if (isCorrectOption) {
                          buttonClass = "p-6 bg-emerald-500/20 rounded-3xl border border-emerald-500/50 text-left transition-all font-bold text-emerald-400 text-lg flex items-center justify-between";
                        } else if (isSelected) {
                          buttonClass = "p-6 bg-rose-500/20 rounded-3xl border border-rose-500/50 text-left transition-all font-bold text-rose-400 text-lg flex items-center justify-between";
                        } else {
                          buttonClass = "p-6 bg-slate-900 rounded-3xl border border-white/5 text-left transition-all font-bold text-slate-600 text-lg opacity-50";
                        }
                      } else {
                        buttonClass += " hover:border-indigo-500/50 hover:bg-indigo-500/5";
                      }

                      return (
                        <button 
                          key={idx}
                          disabled={selectedAnswer !== null}
                          onClick={() => handleQuizAnswer(option)}
                          className={buttonClass}
                        >
                          <div className="flex items-center">
                            <span className={`inline-block w-8 h-8 rounded-xl text-xs flex items-center justify-center mr-4 font-black ${
                              isSelected || (selectedAnswer !== null && isCorrectOption) ? 'bg-white/10' : 'bg-slate-800 text-slate-500'
                            }`}>
                              {['A', 'B', 'C', 'D'][idx]}
                            </span>
                            {option}
                          </div>
                          {selectedAnswer !== null && isCorrectOption && <Check size={20} />}
                          {selectedAnswer !== null && isSelected && !isCorrectOption && <AlertCircle size={20} />}
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center">
                  <div className="relative mb-10">
                    <div className="absolute -inset-4 bg-orange-500 rounded-full blur-2xl opacity-20 animate-pulse"></div>
                    <div className="relative w-32 h-32 bg-gradient-to-br from-orange-400 to-rose-600 text-white rounded-[2.5rem] flex items-center justify-center shadow-2xl shadow-orange-500/20">
                      <Trophy size={64} />
                    </div>
                  </div>
                  <h2 className="text-4xl font-display font-black text-white mb-2">テスト終了！</h2>
                  <p className="text-slate-400 mb-12 text-lg">あなたのスコア: <span className="text-indigo-400 font-black text-3xl">{quizScore}</span> <span className="text-sm font-bold">/ 10</span></p>
                  
                  <div className="flex flex-col gap-4 w-full">
                    <button 
                      onClick={() => startQuiz(quizMode)}
                      className="w-full py-5 btn-primary rounded-[1.5rem] font-black text-lg flex items-center justify-center gap-3"
                    >
                      <RotateCcw size={20} /> もう一度挑戦
                    </button>
                    <button 
                      onClick={() => setView('home')}
                      className="w-full py-5 btn-secondary rounded-[1.5rem] font-black text-lg"
                    >
                      ホームに戻る
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-[#0f172a]/90 backdrop-blur-2xl border-t border-white/5 p-5 flex items-center justify-around z-50 rounded-t-[2.5rem]">
        <button 
          onClick={() => setView('home')}
          className={`flex flex-col items-center gap-1.5 transition-all ${view === 'home' ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <Home size={22} fill={view === 'home' ? 'currentColor' : 'none'} />
          <span className="text-[9px] font-black uppercase tracking-widest">ホーム</span>
        </button>
        <button 
          onClick={() => setView('list')}
          className={`flex flex-col items-center gap-1.5 transition-all ${view === 'list' ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <Layers size={22} fill={view === 'list' ? 'currentColor' : 'none'} />
          <span className="text-[9px] font-black uppercase tracking-widest">単語帳</span>
        </button>
        <button 
          onClick={() => setView('flashcards')}
          className={`flex flex-col items-center gap-1.5 transition-all ${view === 'flashcards' ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <BookOpen size={22} fill={view === 'flashcards' ? 'currentColor' : 'none'} />
          <span className="text-[9px] font-black uppercase tracking-widest">学習</span>
        </button>
        <button 
          onClick={() => setView('quiz-setup')}
          className={`flex flex-col items-center gap-1.5 transition-all ${view === 'quiz' || view === 'quiz-setup' ? 'text-indigo-400 scale-110' : 'text-slate-500 hover:text-slate-300'}`}
        >
          <Trophy size={22} fill={view === 'quiz' || view === 'quiz-setup' ? 'currentColor' : 'none'} />
          <span className="text-[9px] font-black uppercase tracking-widest">テスト</span>
        </button>
      </nav>

      <style>{`
        .perspective-1000 { perspective: 1000px; }
        .preserve-3d { transform-style: preserve-3d; }
        .backface-hidden { backface-visibility: hidden; }
        .rotate-y-180 { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
}

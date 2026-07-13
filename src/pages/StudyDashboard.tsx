import React, { useState, useEffect, useRef } from 'react';
import { 
  Play, Pause, RotateCcw, FileText, Plus, Code, 
  Copy, Check, Trash2, BookOpen, Clock, Lightbulb,
  Tv, ChevronDown, ChevronUp
} from 'lucide-react';

// Interfaces
interface Note {
  id: string;
  title: string;
  content: string;
  date: string;
}

interface Snippet {
  id: string;
  title: string;
  code: string;
  language: string;
}

export default function StudyDashboard() {
  // --- STATE: CUSTOM TIMES (Em minutos) ---
  const [focusLength, setFocusLength] = useState(25);
  const [breakLength, setBreakLength] = useState(5);

  // --- STATE: POMODORO ---
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const timerRef = useRef<number | null>(null);

  // Refs para a lógica de sobreposição (PiP)
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // --- STATE: NOTES ---
  const [notes, setNotes] = useState<Note[]>([
    { id: '1', title: 'Firebase Security Rules', content: 'Lembrar de travar as coleções sensíveis usando request.auth != null.', date: 'Hoje, 14:20' },
    { id: '2', title: 'Estruturação do i18n', content: 'Usar o hook useTranslation com fallback para "en" no contexto global.', date: 'Ontem' }
  ]);
  const [newNoteTitle, setNewNoteTitle] = useState('');
  const [newNoteContent, setNewNoteContent] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>('1');

  // --- STATE: SNIPPETS ---
  const [snippets, setSnippets] = useState<Snippet[]>([
    { 
      id: '1', 
      title: 'React Custom Hook (useLocalStorage)', 
      code: `const [value, setValue] = useState(() => {\n  const jsonValue = localStorage.getItem(key);\n  if (jsonValue != null) return JSON.parse(jsonValue);\n  return initialValue;\n});`, 
      language: 'TypeScript' 
    },
    { 
      id: '2', 
      title: 'Tailwind Glassmorphism Effect', 
      code: 'bg-white/10 backdrop-blur-md border border-white/20', 
      language: 'CSS' 
    }
  ]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  
  // Estados para criação de novo Snippet
  const [newSnippetTitle, setNewSnippetTitle] = useState('');
  const [newSnippetCode, setNewSnippetCode] = useState('');
  const [newSnippetLanguage, setNewSnippetLanguage] = useState('TypeScript');
  const [isSnippetFormOpen, setIsSnippetFormOpen] = useState(false);

  // --- ATUALIZAR TEMPO QUANDO CONFIGURAÇÃO MUDAR ---
  useEffect(() => {
    if (!isActive) {
      setTimeLeft(isBreak ? breakLength * 60 : focusLength * 60);
    }
  }, [focusLength, breakLength, isBreak, isActive]);

  // --- POMODORO LOGIC ---
  useEffect(() => {
    if (isActive && timeLeft > 0) {
      timerRef.current = window.setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      const nextIsBreak = !isBreak;
      setIsBreak(nextIsBreak);
      setTimeLeft(nextIsBreak ? breakLength * 60 : focusLength * 60);
      setIsActive(false);
      
      const audio = new Audio('/sounds/alarm.mp3');
      audio.play().catch(() => {
        console.log("Áudio bloqueado pelo navegador até haver interação do usuário.");
      });
    }

    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
    };
  }, [isActive, timeLeft, isBreak, focusLength, breakLength]);

  const toggleTimer = () => setIsActive(!isActive);
  
  const resetTimer = () => {
    setIsActive(false);
    setTimeLeft(isBreak ? breakLength * 60 : focusLength * 60);
  };

  const switchMode = (breakMode: boolean) => {
    setIsActive(false);
    setIsBreak(breakMode);
    setTimeLeft(breakMode ? breakLength * 60 : focusLength * 60);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- CANVAS & PIP RENDERING ---
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#0f172a'; 
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = isBreak ? '#10b981' : '#f43f5e'; 
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatTime(timeLeft), canvas.width / 2, canvas.height / 2 - 10);

    ctx.font = 'bold 12px sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.fillText(isBreak ? 'INTERVALO (PAUSA)' : 'MODO FOCO ATIVO', canvas.width / 2, canvas.height / 2 + 30);
  }, [timeLeft, isBreak]);

  const handleEnablePiP = async () => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    try {
      const stream = (canvas as any).captureStream(10);
      video.srcObject = stream;
      await video.play();
      await (video as any).requestPictureInPicture();
    } catch (error) {
      console.error("Falha ao iniciar o modo sobreposição PiP:", error);
    }
  };

  // --- NOTES LOGIC ---
  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteTitle.trim() || !newNoteContent.trim()) return;

    const newNote: Note = {
      id: Date.now().toString(),
      title: newNoteTitle,
      content: newNoteContent,
      date: 'Agora mesmo'
    };

    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
    setNewNoteTitle('');
    setNewNoteContent('');
  };

  const deleteNote = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const filtered = notes.filter(n => n.id !== id);
    setNotes(filtered);
    if (activeNoteId === id) {
      setActiveNoteId(filtered[0]?.id || null);
    }
  };

  // --- SNIPPETS LOGIC ---
  const addSnippet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSnippetTitle.trim() || !newSnippetCode.trim()) return;

    const newSnippet: Snippet = {
      id: Date.now().toString(),
      title: newSnippetTitle,
      code: newSnippetCode,
      language: newSnippetLanguage
    };

    setSnippets([newSnippet, ...snippets]);
    setNewSnippetTitle('');
    setNewSnippetCode('');
    setIsSnippetFormOpen(false); // Fecha o form após salvar
  };

  const deleteSnippet = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSnippets(snippets.filter(s => s.id !== id));
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const activeNote = notes.find(n => n.id === activeNoteId);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      
      {/* Elementos ocultos para o PiP */}
      <canvas ref={canvasRef} width={250} height={150} className="hidden" />
      <video ref={videoRef} className="hidden" muted playsInline />

      {/* HEADER */}
      <header className="mb-8 border-b border-slate-800 pb-4 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-black tracking-wider text-cyan-400 flex items-center gap-2">
            <BookOpen className="w-6 h-6" /> WORKSPACE DE ESTUDOS
          </h1>
          <p className="text-xs text-slate-400 mt-1 uppercase tracking-widest font-mono">
            Terminal de foco e documentação ativa
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded text-xs font-mono">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          SISTEMA OPERACIONAL ATIVO
        </div>
      </header>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* COLUNA ESQUERDA (4 COLS): POMODORO */}
        <section className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl relative overflow-hidden">
            <div className={`absolute -right-16 -top-16 w-32 h-32 rounded-full blur-3xl opacity-20 transition-colors duration-500 ${isBreak ? 'bg-emerald-500' : 'bg-rose-500'}`} />

            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 font-mono">
                <Clock className="w-4 h-4" /> Pomodoro Timer
              </h2>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full font-mono uppercase tracking-wider ${
                isBreak ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
              }`}>
                {isBreak ? 'Intervalo' : 'Foco'}
              </span>
            </div>

            {/* SELETOR DE TEMPO PERSONALIZADO */}
            <div className="grid grid-cols-2 gap-3 mb-4 bg-slate-950 p-3 rounded-lg border border-slate-850">
              <div>
                <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400 mb-1">Minutos Foco</label>
                <input 
                  type="number" 
                  min="1" 
                  max="180"
                  value={focusLength}
                  onChange={(e) => setFocusLength(Math.max(1, parseInt(e.target.value) || 1))}
                  disabled={isActive}
                  className="w-full bg-slate-900 text-white border border-slate-800 rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-cyan-500 disabled:opacity-50"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase font-mono tracking-wider text-slate-400 mb-1">Minutos Pausa</label>
                <input 
                  type="number" 
                  min="1" 
                  max="60"
                  value={breakLength}
                  onChange={(e) => setBreakLength(Math.max(1, parseInt(e.target.value) || 1))}
                  disabled={isActive}
                  className="w-full bg-slate-900 text-white border border-slate-800 rounded px-2 py-1 text-xs font-mono focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                />
              </div>
            </div>

            {/* Display de Tempo */}
            <div className="text-center my-4">
              <span className="text-7xl font-mono font-black tracking-tight text-white select-none">
                {formatTime(timeLeft)}
              </span>
            </div>

            {/* Alternador de Modo Manual */}
            <div className="flex gap-2 mb-6">
              <button 
                onClick={() => switchMode(false)}
                className={`flex-1 py-1.5 rounded text-xs font-semibold font-mono transition-all ${
                  !isBreak ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Modo Foco ({focusLength}m)
              </button>
              <button 
                onClick={() => switchMode(true)}
                className={`flex-1 py-1.5 rounded text-xs font-semibold font-mono transition-all ${
                  isBreak ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                Pausa ({breakLength}m)
              </button>
            </div>

            {/* Controles do Timer */}
            <div className="flex gap-4">
              <button 
                onClick={toggleTimer}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold transition-all ${
                  isActive 
                    ? 'bg-amber-600 hover:bg-amber-500 text-white' 
                    : 'bg-cyan-600 hover:bg-cyan-500 text-white shadow-md shadow-cyan-900/30'
                }`}
              >
                {isActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                {isActive ? 'Pausar' : 'Iniciar'}
              </button>
              <button 
                onClick={resetTimer}
                className="px-4 py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 rounded-lg transition-colors"
                title="Resetar"
              >
                <RotateCcw className="w-5 h-5" />
              </button>
            </div>

            {/* Botão de Sobreposição (PiP) */}
            <button 
              onClick={handleEnablePiP}
              className="w-full mt-4 py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs font-bold font-mono rounded-lg border border-slate-800 flex items-center justify-center gap-2 transition-all hover:border-cyan-500/40"
            >
              <Tv className="w-4 h-4 text-cyan-400" /> ATIVAR MONITOR FLUTUANTE
            </button>
          </div>

          {/* DICA DE ESTUDO ACESSÓRIA */}
          <div className="bg-slate-900/50 border border-slate-800/80 rounded-xl p-5 flex gap-3.5 items-start">
            <Lightbulb className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 font-mono">Personalização Ativa</h4>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Você pode ajustar a duração antes de iniciar o cronômetro. Seus tempos customizados também serão refletidos no monitor flutuante!
              </p>
            </div>
          </div>
        </section>

        {/* COLUNA CENTRAL (5 COLS): CENTRAL DE NOTAS */}
        <section className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col h-[650px]">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2 font-mono">
            <FileText className="w-4 h-4 text-cyan-400" /> Central de Notas
          </h2>

          <form onSubmit={addNote} className="space-y-3 mb-6 bg-slate-950 p-3.5 rounded-lg border border-slate-850">
            <input 
              type="text" 
              placeholder="Título da anotação..."
              value={newNoteTitle}
              onChange={(e) => setNewNoteTitle(e.target.value)}
              className="w-full bg-transparent text-sm font-bold border-b border-slate-800 pb-1.5 focus:outline-none focus:border-cyan-500 text-white"
            />
            <textarea 
              placeholder="Conteúdo rápido de estudo..."
              value={newNoteContent}
              onChange={(e) => setNewNoteContent(e.target.value)}
              className="w-full bg-transparent text-xs text-slate-300 h-16 resize-none focus:outline-none text-slate-300"
            />
            <div className="flex justify-end">
              <button 
                type="submit"
                className="bg-cyan-600/10 hover:bg-cyan-600/20 border border-cyan-500/30 text-cyan-400 text-xs font-bold px-3 py-1.5 rounded flex items-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Salvar Nota
              </button>
            </div>
          </form>

          <div className="grid grid-cols-2 gap-4 flex-1 min-h-0">
            <div className="overflow-y-auto pr-1 space-y-2 border-r border-slate-800/80">
              {notes.length === 0 ? (
                <p className="text-xs text-slate-500 font-mono italic p-2 text-center">Nenhuma anotação.</p>
              ) : (
                notes.map(note => (
                  <div 
                    key={note.id}
                    onClick={() => setActiveNoteId(note.id)}
                    className={`p-3 rounded-lg cursor-pointer transition-all border text-left group ${
                      activeNoteId === note.id 
                        ? 'bg-slate-800/80 border-cyan-500/50' 
                        : 'bg-slate-950 hover:bg-slate-900 border-slate-850'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-1">
                      <h3 className="text-xs font-bold text-slate-200 truncate pr-1">{note.title}</h3>
                      <button 
                        onClick={(e) => deleteNote(note.id, e)}
                        className="text-slate-500 hover:text-rose-400 transition-colors opacity-0 group-hover:opacity-100 p-0.5"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 truncate mt-1">{note.content}</p>
                    <span className="text-[9px] text-slate-600 font-mono block mt-2">{note.date}</span>
                  </div>
                ))
              )}
            </div>

            <div className="overflow-y-auto pl-1 flex flex-col">
              {activeNote ? (
                <div className="bg-slate-950/60 p-4 rounded-lg border border-slate-850 h-full flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white border-b border-slate-850 pb-2 mb-2">
                      {activeNote.title}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                      {activeNote.content}
                    </p>
                  </div>
                  <span className="text-[9px] text-slate-600 font-mono text-right block mt-4">
                    ID: {activeNote.id}
                  </span>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-xs text-slate-500 italic font-mono text-center">
                  Selecione ou crie uma nota para ver os detalhes
                </div>
              )}
            </div>
          </div>
        </section>

        {/* COLUNA DIREITA (3 COLS): CODE SNIPPETS */}
        <section className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-xl p-6 shadow-xl flex flex-col h-[650px]">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2 font-mono">
              <Code className="w-4 h-4 text-cyan-400" /> Code Snippets
            </h2>
            {/* Botão para abrir o formulário de Snippet */}
            <button 
              onClick={() => setIsSnippetFormOpen(!isSnippetFormOpen)}
              className="p-1 bg-slate-950 hover:bg-slate-800 border border-slate-800 rounded text-slate-400 hover:text-cyan-400 transition-all flex items-center gap-1 text-[10px] font-mono"
            >
              <Plus className="w-3.5 h-3.5" /> 
              {isSnippetFormOpen ? 'Fechar' : 'Criar'}
            </button>
          </div>

          {/* FORMULÁRIO DINÂMICO PARA ADICIONAR SNIPPETS */}
          {isSnippetFormOpen && (
            <form onSubmit={addSnippet} className="space-y-3 mb-4 bg-slate-950 p-3 rounded-lg border border-slate-800 animate-fadeIn">
              <input 
                type="text" 
                placeholder="Nome do Snippet..."
                value={newSnippetTitle}
                onChange={(e) => setNewSnippetTitle(e.target.value)}
                className="w-full bg-transparent text-xs font-bold border-b border-slate-850 pb-1.5 focus:outline-none focus:border-cyan-500 text-white"
                required
              />
              <div className="flex justify-between items-center">
                <label className="text-[10px] uppercase font-mono text-slate-400">Linguagem:</label>
                <select 
                  value={newSnippetLanguage} 
                  onChange={(e) => setNewSnippetLanguage(e.target.value)}
                  className="bg-slate-900 border border-slate-800 rounded px-1.5 py-0.5 text-[10px] font-mono text-slate-300 focus:outline-none"
                >
                  <option value="TypeScript">TypeScript</option>
                  <option value="JavaScript">JavaScript</option>
                  <option value="HTML">HTML</option>
                  <option value="CSS">CSS</option>
                  <option value="SQL">SQL</option>
                  <option value="Python">Python</option>
                </select>
              </div>
              <textarea 
                placeholder="Insira o seu código aqui..."
                value={newSnippetCode}
                onChange={(e) => setNewSnippetCode(e.target.value)}
                className="w-full bg-slate-900 text-slate-300 font-mono text-[10px] h-20 p-2 rounded border border-slate-850 resize-none focus:outline-none focus:border-cyan-500"
                required
              />
              <button 
                type="submit"
                className="w-full bg-cyan-600/15 hover:bg-cyan-600/25 border border-cyan-500/30 text-cyan-400 text-xs font-bold py-1.5 rounded flex items-center justify-center gap-1.5 transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Adicionar Bloco
              </button>
            </form>
          )}

          {/* LISTA DE SNIPPETS */}
          <div className="space-y-4 overflow-y-auto flex-1 pr-1">
            {snippets.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono italic p-2 text-center">Nenhum snippet cadastrado.</p>
            ) : (
              snippets.map((snippet) => (
                <div key={snippet.id} className="bg-slate-950 rounded-lg border border-slate-850 overflow-hidden flex flex-col group relative">
                  {/* Header do Snippet */}
                  <div className="flex justify-between items-center bg-slate-900/80 px-3 py-2 border-b border-slate-850">
                    <span className="text-xs font-bold text-slate-300 truncate pr-2">{snippet.title}</span>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9px] font-mono bg-slate-850 text-slate-400 px-1.5 py-0.5 rounded">
                        {snippet.language}
                      </span>
                      {/* Botão de exclusão invisível por padrão (revela ao passar o mouse) */}
                      <button 
                        onClick={(e) => deleteSnippet(snippet.id, e)}
                        className="text-slate-500 hover:text-rose-400 transition-all opacity-0 group-hover:opacity-100 p-0.5"
                        title="Deletar Snippet"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Bloco de Código */}
                  <div className="relative p-3 bg-slate-950 font-mono text-[10px] text-cyan-300 overflow-x-auto whitespace-pre">
                    <code>{snippet.code}</code>
                    
                    {/* Botão Copiar */}
                    <button 
                      onClick={() => copyToClipboard(snippet.code, snippet.id)}
                      className="absolute top-2 right-2 p-1.5 rounded bg-slate-900 hover:bg-slate-850 border border-slate-800 text-slate-400 hover:text-white transition-colors"
                      title="Copiar Código"
                    >
                      {copiedId === snippet.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

      </div>
    </div>
  );
}
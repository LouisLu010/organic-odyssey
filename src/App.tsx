import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, HelpCircle, Leaf, Volume2, VolumeX } from 'lucide-react';
import { BrandMark } from './components/Structure';
import { MissionPanel, Inspector } from './components/LabPanels';
import { Workbench } from './components/Workbench';
import type { Phase } from './components/Workbench';
import { ResultOverlay } from './components/ResultOverlay';
import { Guide, Memories, MoleculeLibrary } from './components/Collections';
import {
  applyReaction,
  availableCards,
  currentRun,
  emptyRun,
  enterSandbox,
  levelFor,
  setRun,
  startChapter,
  undoReaction,
} from './game/engine';
import { CHAPTERS } from './game/data';
import { MOLECULES } from './game/molecules';
import { loadGame, saveGame } from './game/storage';
import { playSound } from './game/audio';
import type { ReactionId, ReactionResult } from './game/types';

const MoleculeScene = lazy(() => import('./components/MoleculeScene'));
type View = 'lab' | 'library' | 'memories';

export default function App() {
  const [game, setGame] = useState(loadGame);
  const [view, setView] = useState<View>('lab');
  const [selected, setSelected] = useState<ReactionId>('oxidize');
  const [phase, setPhase] = useState<Phase>('idle');
  const [result, setResult] = useState<ReactionResult | null>(null);
  const [guide, setGuide] = useState(false);
  const [notice, setNotice] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const [replay, setReplay] = useState<{ id: string; step: number; total: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const run = currentRun(game);
  const molecule = MOLECULES[replay?.id ?? run.molecule];
  const modalOpen = guide || phase === 'result';

  useEffect(() => {
    setSaveFailed(!saveGame(game));
  }, [game]);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    if (!notice) return;
    const id = setTimeout(() => setNotice(''), 4200);
    return () => clearTimeout(id);
  }, [notice]);

  const changePhase = (next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  };
  const selectReaction = (id: ReactionId) => {
    if (phaseRef.current !== 'idle') return;
    setSelected(id);
    playSound('select', game.muted);
  };
  const clearResult = () => {
    setResult(null);
    changePhase('idle');
  };
  const start = () => {
    if (phaseRef.current !== 'idle') return;
    const check = applyReaction(game, selected, 0.61);
    if (check.result.kind === 'incompatible') {
      setResult(check.result);
      changePhase('result');
      playSound('miss', game.muted);
      return;
    }
    playSound('start', game.muted);
    changePhase('energy');
  };
  const stop = (energy: number) => {
    if (phaseRef.current !== 'energy') return;
    const next = applyReaction(game, selected, energy);
    if (next.result.kind !== 'success') {
      setGame(next.state);
      setResult(next.result);
      changePhase('result');
      playSound('miss', game.muted);
      return;
    }
    changePhase('reacting');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timer.current = setTimeout(
      () => {
        setGame(next.state);
        timer.current = setTimeout(
          () => {
            setResult(next.result);
            changePhase('result');
            playSound(next.result.completed ? 'win' : 'success', next.state.muted);
          },
          reduced ? 100 : 850,
        );
      },
      reduced ? 100 : 700,
    );
  };
  const nextChapter = () => {
    setGame((state) =>
      state.chapter === CHAPTERS.length - 1
        ? enterSandbox(state)
        : startChapter(state, state.chapter + 1),
    );
    setSelected(game.chapter === 2 ? 'cycloaddition' : 'oxidize');
    clearResult();
  };
  const chooseChapter = (index: number) => {
    setGame((state) => startChapter(state, index));
    setSelected(index === 3 ? 'cycloaddition' : 'oxidize');
    setView('lab');
    clearResult();
  };
  const chooseSandbox = (id?: string) => {
    setGame((state) => enterSandbox(state, id));
    setSelected('oxidize');
    setView('lab');
    clearResult();
  };
  const switchMode = () => {
    setGame((state) =>
      state.mode === 'story' ? enterSandbox(state) : { ...state, mode: 'story' },
    );
    setSelected('oxidize');
    clearResult();
    setView('lab');
  };
  const navigate = (next: View) => {
    if (phaseRef.current === 'reacting') return;
    clearResult();
    setView(next);
  };
  const undo = () => {
    setGame(undoReaction);
    clearResult();
    setNotice('已回退一步。你的分子发现仍然保留。');
  };
  const restart = () => {
    setGame((state) =>
      state.mode === 'story'
        ? startChapter(state, state.chapter)
        : setRun(state, emptyRun(state.sandbox.steps[0]?.from ?? state.sandbox.molecule)),
    );
    clearResult();
    setNotice('实验已重新开始。图鉴与世界记忆已保留。');
  };
  const replayPath = () => {
    if (phaseRef.current !== 'idle' || run.steps.length === 0) return;
    const route = [run.steps[0].from, ...run.steps.map((step) => step.to)];
    changePhase('reacting');
    const show = (step: number) => {
      if (step >= route.length) {
        setReplay(null);
        changePhase('idle');
        setNotice('回放结束。实验进度与得分保持原样。');
        return;
      }
      setReplay({ id: route[step], step, total: route.length - 1 });
      playSound('select', game.muted);
      timer.current = setTimeout(() => show(step + 1), 1300);
    };
    show(0);
  };
  const onEscape = useCallback(() => {
    if (replay) {
      if (timer.current) clearTimeout(timer.current);
      setReplay(null);
      phaseRef.current = 'idle';
      setPhase('idle');
    } else if (guide) setGuide(false);
    else if (phase === 'energy' || phase === 'result') {
      setResult(null);
      phaseRef.current = 'idle';
      setPhase('idle');
    }
  }, [guide, phase, replay]);

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;
      if (event.key === 'Escape') {
        onEscape();
        return;
      }
      if (modalOpen || view !== 'lab') return;
      if (phase === 'idle' && ['1', '2', '3', '4'].includes(event.key)) {
        const card = availableCards(game)[Number(event.key) - 1];
        if (card) selectReaction(card);
      }
      if (
        phase === 'idle' &&
        event.code === 'Space' &&
        (target.tagName !== 'BUTTON' || target.closest('.reaction-card')) &&
        !event.repeat
      ) {
        event.preventDefault();
        start();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  });

  // 所有弹窗统一约束焦点，关闭后把焦点交还给触发元素。
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const dialog = document.querySelector<HTMLElement>('[role="dialog"]');
      if (!dialog) return;
      const items = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input, select, a[href], [tabindex="0"]',
        ),
      );
      const first = items[0];
      const last = items.at(-1);
      if (
        event.shiftKey &&
        (document.activeElement === first || !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        last?.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !dialog.contains(document.activeElement))
      ) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', listener);
    return () => document.removeEventListener('keydown', listener);
  }, []);
  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.activeElement as HTMLElement | null;
    return () => previous?.focus();
  }, [modalOpen]);

  return (
    <div className="app-shell">
      <header className="site-header">
        <button
          className="brand"
          aria-label="SYNTHESIS 合成纪元，返回实验室"
          onClick={() => navigate('lab')}
        >
          <BrandMark />
          <span>SYNTHESIS</span>
          <i />
          <span className="brand-chinese">合成纪元</span>
        </button>
        <nav aria-label="主导航">
          {(
            [
              ['lab', '实验室'],
              ['library', '分子图鉴'],
              ['memories', '世界记忆'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              className={view === id ? 'active' : ''}
              aria-current={view === id ? 'page' : undefined}
              onClick={() => navigate(id)}
              disabled={phase === 'reacting'}
            >
              {label}
            </button>
          ))}
        </nav>
        <div className="header-tools">
          <button
            className="sound-toggle"
            aria-label={game.muted ? '开启音效' : '关闭音效'}
            aria-pressed={!game.muted}
            onClick={() => {
              setGame((s) => ({ ...s, muted: !s.muted }));
              playSound('select', !game.muted);
            }}
          >
            {game.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
          </button>
          <span>
            探索者 <b>LV.{String(levelFor(game)).padStart(2, '0')}</b>
          </span>
        </div>
      </header>
      <main>
        {view === 'lab' ? (
          <>
            <div className="lab-layout">
              <MissionPanel
                state={game}
                disabled={phase !== 'idle'}
                onMemory={() => navigate('memories')}
                onChoose={(id) => chooseSandbox(id)}
              />
              <div className="center-column">
                <Suspense
                  fallback={
                    <div className="scene-loading">
                      <span className="loading-orbit" />
                      正在唤醒分子空间
                    </div>
                  }
                >
                  <MoleculeScene
                    molecule={molecule}
                    reacting={phase === 'reacting' && !replay}
                    paused={phase === 'energy' || phase === 'result' || guide}
                  />
                </Suspense>
                {run.combo > 1 && phase === 'idle' ? (
                  <div className="combo-indicator">
                    {run.combo}
                    <span>连续完美成键</span>
                  </div>
                ) : null}
                {replay ? (
                  <div className="replay-label" role="status">
                    路径回放 {replay.step} / {replay.total}
                    <strong>{molecule.name}</strong>
                    <span>按 Esc 结束</span>
                  </div>
                ) : null}
              </div>
              <Inspector
                state={game}
                disabled={phase !== 'idle'}
                onUndo={undo}
                onRestart={restart}
                onReplay={replayPath}
              />
            </div>
            <Workbench
              state={game}
              selected={selected}
              phase={phase}
              onSelect={selectReaction}
              onStart={start}
              onStop={stop}
              onCancel={clearResult}
            />
            {game.mode === 'story' &&
            run.molecule === CHAPTERS[game.chapter].target &&
            phase === 'idle' ? (
              <div className="chapter-complete-banner">
                <span>这段世界记忆已经醒来。</span>
                <button className="text-button" onClick={nextChapter}>
                  {game.chapter === 3 ? '继续自由探索' : '开启下一章'}
                  <ArrowRight size={17} />
                </button>
              </div>
            ) : null}
          </>
        ) : view === 'library' ? (
          <MoleculeLibrary state={game} onExperiment={chooseSandbox} />
        ) : (
          <Memories state={game} onChapter={chooseChapter} />
        )}
      </main>
      <footer className="site-footer">
        <span>
          <Leaf size={17} />
          好奇心，是最好的催化剂。
        </span>
        <div>
          <button
            className="text-button help-button"
            onClick={() => setGuide(true)}
            disabled={phase !== 'idle'}
          >
            <HelpCircle size={15} />
            玩法说明
          </button>
          <button
            className="text-button sandbox-link"
            onClick={switchMode}
            disabled={phase === 'reacting'}
          >
            {game.mode === 'story' ? '自由实验' : '返回冒险'}
            <ArrowUpRight size={17} />
          </button>
        </div>
      </footer>
      {saveFailed ? (
        <div className="save-warning" role="status">
          此浏览器暂时无法保存进度，本次会话仍可继续。
        </div>
      ) : null}
      {notice ? (
        <div className="toast" role="status">
          {notice}
        </div>
      ) : null}
      {result && phase === 'result' ? (
        <div className="dialog-backdrop">
          <ResultOverlay
            result={result}
            state={game}
            onContinue={clearResult}
            onRetry={() => {
              setResult(null);
              changePhase('energy');
            }}
            onNext={nextChapter}
            onMemories={() => {
              clearResult();
              setView('memories');
            }}
          />
        </div>
      ) : null}
      {guide ? <Guide onClose={() => setGuide(false)} /> : null}
    </div>
  );
}

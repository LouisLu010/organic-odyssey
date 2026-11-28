import { ArrowRight, Atom, RotateCcw, Sparkles, X } from 'lucide-react';
import { CHAPTERS } from '../game/data';
import { currentRun } from '../game/engine';
import { MOLECULES } from '../game/molecules';
import type { GameState, ReactionResult } from '../game/types';
import { Structure } from './Structure';

export function ResultOverlay({
  result,
  state,
  onContinue,
  onRetry,
  onNext,
  onMemories,
}: {
  result: ReactionResult;
  state: GameState;
  onContinue: () => void;
  onRetry: () => void;
  onNext: () => void;
  onMemories: () => void;
}) {
  const chapter = CHAPTERS[state.chapter];
  const run = currentRun(state);
  const molecule = MOLECULES[run.molecule];
  if (result.completed)
    return (
      <div
        className="result-overlay memory-reveal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="result-title"
      >
        <div className="reveal-image">
          <img
            src={`${import.meta.env.BASE_URL}art/${chapter.image}.webp`}
            alt={`${chapter.memory}已经被唤醒`}
          />
          <div className="reveal-image-shade" />
          <span>
            <Sparkles size={16} />
            世界记忆已唤醒
          </span>
          <h2 id="result-title">{chapter.memory}</h2>
        </div>
        <div className="reveal-content">
          <p>{chapter.revelation}</p>
          <div className="reveal-stats">
            <div>
              <span>合成产物</span>
              <strong>{molecule.name}</strong>
            </div>
            <div>
              <span>本次得分</span>
              <strong>
                {run.score}
                <small> pts</small>
              </strong>
            </div>
            <div>
              <span>合成步数</span>
              <strong>
                {run.steps.length}
                <small> steps</small>
              </strong>
            </div>
          </div>
          <div className="reveal-actions">
            <button className="text-button" onClick={onMemories}>
              重访世界记忆
            </button>
            <button autoFocus className="primary-button" onClick={onNext}>
              {state.chapter === 3 ? '进入自由实验' : '下一段旅程'}
              <ArrowRight size={19} />
            </button>
          </div>
        </div>
      </div>
    );
  return (
    <div
      className={`result-overlay reaction-result ${result.kind}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
    >
      <button className="modal-close icon-button" aria-label="关闭结果" onClick={onContinue}>
        <X size={19} />
      </button>
      <div className="result-symbol">
        {result.kind === 'success' ? <Atom size={35} /> : <RotateCcw size={30} />}
      </div>
      <span className="result-kicker">
        {result.kind === 'success'
          ? result.perfect
            ? 'PERFECT REACTION'
            : 'REACTION COMPLETE'
          : 'KEEP EXPLORING'}
      </span>
      <h2 id="result-title">{result.title}</h2>
      {result.kind === 'success' ? (
        <div className="result-product">
          <Structure molecule={molecule} />
          <div>
            <h3>{molecule.name}</h3>
            <span>{molecule.formula}</span>
          </div>
          {result.discovered ? (
            <span className="new-discovery">
              <Sparkles size={12} />
              首次发现
            </span>
          ) : null}
        </div>
      ) : null}
      <p>{result.detail}</p>
      {result.transition ? (
        <div className="reaction-equation">{result.transition.equation}</div>
      ) : null}
      <div className="result-footer">
        {result.kind === 'success' ? (
          <span className="points">
            +{result.points}
            <small>探索点数{run.combo > 1 ? ` · ${run.combo} 连击` : ''}</small>
          </span>
        ) : (
          <button className="text-button" onClick={onContinue}>
            重新选择反应
          </button>
        )}
        <button
          autoFocus
          className="primary-button"
          onClick={result.kind === 'miss' ? onRetry : onContinue}
        >
          {result.kind === 'miss' ? '再试一次' : '继续探索'}
          <ArrowRight size={17} />
        </button>
      </div>
    </div>
  );
}

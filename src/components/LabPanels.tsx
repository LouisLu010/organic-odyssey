import { ArrowUpRight, Lightbulb, Play, RotateCcw, Undo2 } from 'lucide-react';
import { useState } from 'react';
import { CHAPTERS, HINTS, REACTIONS } from '../game/data';
import { currentRun } from '../game/engine';
import { MOLECULES, MOLECULE_LIST } from '../game/molecules';
import type { GameState } from '../game/types';
import { Structure } from './Structure';

export function MissionPanel({
  state,
  disabled,
  onMemory,
  onChoose,
}: {
  state: GameState;
  disabled: boolean;
  onMemory: () => void;
  onChoose: (id: string) => void;
}) {
  const chapter = CHAPTERS[state.chapter];
  const target = MOLECULES[chapter.target];
  const sandbox = state.mode === 'sandbox';
  return (
    <aside className="mission-panel">
      <div className="chapter-progress">
        <span>{sandbox ? '∞ / 自由' : `${String(state.chapter + 1).padStart(2, '0')} / 04`}</span>
        <i />
      </div>
      <h1>
        {sandbox ? '让好奇心' : chapter.title[0]}
        <br />
        <em>{sandbox ? '自由反应。' : chapter.title[1]}</em>
      </h1>
      <p className="mission-story">
        {sandbox ? (
          <>
            没有既定路线，也没有唯一答案。
            <br />
            挑一个分子，看看它会走向哪里。
          </>
        ) : (
          <>
            {chapter.story[0]}
            <br />
            {chapter.story[1]}
          </>
        )}
      </p>
      {sandbox ? (
        <div className="sandbox-picker">
          <label htmlFor="starting-molecule">选择起始分子</label>
          <select
            id="starting-molecule"
            disabled={disabled}
            value={state.sandbox.molecule}
            onChange={(e) => onChoose(e.target.value)}
          >
            {MOLECULE_LIST.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.formula}
              </option>
            ))}
          </select>
          <p>全部反应搭档已备好。探索记录与冒险进度分别保存。</p>
        </div>
      ) : (
        <div className="target-molecule">
          <span className="section-label">本次合成目标</span>
          <div className="target-row">
            <div>
              <h2>{target.name}</h2>
              <span className="english-label">{target.english}</span>
            </div>
            <div className="target-structure">
              <Structure molecule={target} />
              <span>{target.formula}</span>
            </div>
          </div>
        </div>
      )}
      <button className="memory-preview" onClick={onMemory} disabled={disabled}>
        <img src={`${import.meta.env.BASE_URL}art/${chapter.image}.webp`} alt={chapter.memory} />
        <span className="memory-image-caption">
          {chapter.memory}
          <ArrowUpRight size={15} />
        </span>
      </button>
      <span className="memory-caption">
        {state.completed.includes(chapter.id) ? '已唤醒的世界记忆' : '等待唤醒的世界记忆'}
      </span>
    </aside>
  );
}

export function Inspector({
  state,
  disabled,
  onUndo,
  onRestart,
  onReplay,
}: {
  state: GameState;
  disabled: boolean;
  onUndo: () => void;
  onRestart: () => void;
  onReplay: () => void;
}) {
  const [hintOpen, setHintOpen] = useState(false);
  const run = currentRun(state);
  const molecule = MOLECULES[run.molecule];
  const chapter = CHAPTERS[state.chapter];
  const isComplete = state.mode === 'story' && run.molecule === chapter.target;
  const visibleSteps = run.steps.slice(-3);
  const firstId = visibleSteps[0]?.from ?? run.molecule;
  const placeholders = Math.max(0, chapter.idealSteps - run.steps.length - 1);
  return (
    <aside className="inspector">
      <div className="inspector-heading">
        <span>当前分子</span>
        <i />
      </div>
      <h2 data-testid="current-molecule">{molecule.name}</h2>
      <span className="molecule-english">{molecule.english}</span>
      <div className="molecular-formula">{molecule.formula}</div>
      <div className="functional-group">
        <span className="section-label">官能团</span>
        <strong>{molecule.group}</strong>
      </div>
      <div className="synthesis-path">
        <span className="section-label">
          合成路径
          {run.steps.length > 0 ? (
            <small>
              {run.steps.length} 步 · {run.score} 分
            </small>
          ) : null}
        </span>
        <ol>
          <li className={run.steps.length === 0 ? 'current' : 'visited'}>
            <i />
            <span>{MOLECULES[firstId].name}</span>
          </li>
          {visibleSteps.map((step, i) => (
            <li
              key={`${i}-${step.to}`}
              className={i === visibleSteps.length - 1 ? 'current' : 'visited'}
            >
              <i />
              <span>
                {MOLECULES[step.to].name}
                <small>
                  {REACTIONS[step.reaction].name}
                  {step.perfect ? ' · 完美' : ''}
                </small>
              </span>
            </li>
          ))}
          {state.mode === 'story' && !isComplete ? (
            <>
              {Array.from({ length: placeholders }, (_, i) => (
                <li className="unknown" key={i}>
                  <i />
                  <span>？</span>
                </li>
              ))}
              <li className="target">
                <i />
                <span>{MOLECULES[chapter.target].name}</span>
              </li>
            </>
          ) : null}
        </ol>
      </div>
      <button
        className={`hint-toggle ${hintOpen ? 'expanded' : ''}`}
        onClick={() => setHintOpen((v) => !v)}
        aria-expanded={hintOpen}
      >
        <span>
          <Lightbulb size={20} />
          一点灵感
        </span>
        <p>
          {hintOpen
            ? (HINTS[run.molecule] ?? molecule.description)
            : run.molecule === 'ethanol'
              ? '试着改变羟基，看看会发生什么。'
              : '试着改变官能团，看看会发生什么。'}
        </p>
      </button>
      {run.steps.length > 0 ? (
        <div className="history-controls">
          <button className="text-button" onClick={onUndo} disabled={disabled}>
            <Undo2 size={14} />
            回退一步
          </button>
          <button className="text-button" onClick={onReplay} disabled={disabled}>
            <Play size={12} />
            回放路径
          </button>
          <button
            className="icon-button"
            title="重新开始"
            aria-label="重新开始"
            onClick={onRestart}
            disabled={disabled}
          >
            <RotateCcw size={14} />
          </button>
        </div>
      ) : null}
    </aside>
  );
}

import { ArrowRight, Check, ChevronRight, FlaskConical } from 'lucide-react';
import { availableCards, currentRun, reactionFor } from '../game/engine';
import { REACTIONS } from '../game/data';
import type { GameState, ReactionId } from '../game/types';
import { ReactionGlyph } from './Structure';
import { EnergyControl } from './EnergyControl';

export type Phase = 'idle' | 'energy' | 'reacting' | 'result';
type Props = {
  state: GameState;
  selected: ReactionId;
  phase: Phase;
  onSelect: (id: ReactionId) => void;
  onStart: () => void;
  onStop: (energy: number) => void;
  onCancel: () => void;
};

export function Workbench({ state, selected, phase, onSelect, onStart, onStop, onCancel }: Props) {
  const run = currentRun(state);
  const cards = availableCards(state);
  return (
    <section className="workbench" aria-label="反应工作台">
      <div className="workbench-heading">
        <h2>
          选择你的下一步 <span>每一张卡，都是一种可能。</span>
        </h2>
        <div className="workflow">
          <span className={phase === 'idle' ? 'active' : ''}>01 — 选择反应</span>
          <ChevronRight size={12} />
          <span className={phase === 'energy' ? 'active' : ''}>02 — 控制能量</span>
          <ChevronRight size={12} />
          <span className={phase === 'reacting' || phase === 'result' ? 'active' : ''}>
            03 — 见证变化
          </span>
        </div>
      </div>
      {phase === 'energy' ? (
        <EnergyControl onStop={onStop} onCancel={onCancel} />
      ) : (
        <div className="reaction-row">
          <div className="reaction-cards">
            {cards.map((id, index) => {
              const reaction = REACTIONS[id];
              const partner = reactionFor(state, id)?.partner;
              const title =
                id === 'oxidize' &&
                ['ethanal', 'salicylaldehyde', 'isoamyl-aldehyde'].includes(run.molecule)
                  ? '继续氧化'
                  : reaction.name;
              return (
                <button
                  key={id}
                  className={`reaction-card ${selected === id ? 'selected' : ''}`}
                  aria-pressed={selected === id}
                  aria-label={`${title}，${reaction.transform}`}
                  onClick={() => onSelect(id)}
                  disabled={phase !== 'idle'}
                >
                  <span className="card-number">{String(index + 1).padStart(2, '0')}</span>
                  {selected === id ? (
                    <span className="card-check">
                      <Check size={12} strokeWidth={3} />
                    </span>
                  ) : null}
                  <span className="card-content">
                    <span className="reaction-glyph">
                      <ReactionGlyph type={reaction.icon} />
                    </span>
                    <span className="card-text">
                      <strong>{title}</strong>
                      <span>
                        {id === 'oxidize' && run.molecule === 'ethanol'
                          ? '醇 → 醛'
                          : reaction.transform}
                      </span>
                    </span>
                  </span>
                  <span className="card-description">
                    {partner ? `自动补给 · ${partner}` : reaction.description}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="launch-area">
            <button
              className="primary-button launch-button"
              onClick={onStart}
              disabled={phase !== 'idle'}
            >
              {phase === 'reacting' ? (
                <FlaskConical size={25} className="pulse" />
              ) : (
                <ArrowRight size={25} />
              )}
              <span>
                {phase === 'reacting' ? '正在成键' : phase === 'result' ? '见证变化' : '启动反应'}
              </span>
            </button>
            <span className="launch-hint">
              选择反应后，按 <kbd>Space</kbd> 开始
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

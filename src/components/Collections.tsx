import { ArrowRight, Check, FlaskConical, Lock, Search, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CHAPTERS, REACTIONS, TRANSITIONS } from '../game/data';
import { MOLECULE_LIST, MOLECULES } from '../game/molecules';
import type { GameState, ReactionId } from '../game/types';
import { Structure } from './Structure';

export function MoleculeLibrary({
  state,
  onExperiment,
}: {
  state: GameState;
  onExperiment: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'found'>('all');
  const [selected, setSelected] = useState<string | null>(null);
  useEffect(() => {
    if (!selected) return;
    const previous = document.activeElement as HTMLElement | null;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
    };
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('keydown', close);
      previous?.focus();
    };
  }, [selected]);
  const filtered = MOLECULE_LIST.filter(
    (m) =>
      (filter === 'all' || state.discoveries.includes(m.id)) &&
      `${m.name}${m.english}${m.formula}${m.group}`.toLowerCase().includes(query.toLowerCase()),
  );
  const detail = selected ? MOLECULES[selected] : null;
  return (
    <section className="collection-page library-page">
      <div className="collection-title">
        <div>
          <span className="section-label">你的探索，正在留下痕迹</span>
          <h1>
            分子的<span>秘密花园。</span>
          </h1>
          <p>每一种结构，都是一个通往新世界的入口。</p>
        </div>
        <div className="collection-count">
          <strong>{String(state.discoveries.length).padStart(2, '0')}</strong>
          <span>/ {MOLECULE_LIST.length} 个分子已发现</span>
        </div>
      </div>
      <div className="collection-toolbar">
        <div className="filter-tabs">
          <button className={filter === 'all' ? 'active' : ''} onClick={() => setFilter('all')}>
            全部分子
          </button>
          <button className={filter === 'found' ? 'active' : ''} onClick={() => setFilter('found')}>
            已经发现
          </button>
        </div>
        <label className="search-input">
          <Search size={16} />
          <input
            placeholder="搜索名称、分子式或官能团"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <div className="molecule-grid">
        {filtered.map((m, i) => {
          const found = state.discoveries.includes(m.id);
          return (
            <button
              className={`molecule-entry ${found ? 'discovered' : 'undiscovered'}`}
              key={m.id}
              onClick={() => setSelected(m.id)}
            >
              <div className="entry-top">
                <span>NO. {String(i + 1).padStart(2, '0')}</span>
                {found ? <Check size={15} /> : <Lock size={13} />}
              </div>
              <Structure molecule={m} />
              <h2>{m.name}</h2>
              <div className="entry-bottom">
                <span>{m.formula}</span>
                <span>{found ? m.group : '等待你的发现'}</span>
              </div>
            </button>
          );
        })}
      </div>
      {filtered.length === 0 ? (
        <div className="empty-state">
          <Search size={30} />
          <p>还没有找到这个分子。换一个关键词试试。</p>
          <button
            className="text-button"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            显示全部分子
          </button>
        </div>
      ) : null}
      {detail ? (
        <div
          className="dialog-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            className="molecule-detail"
            role="dialog"
            aria-modal="true"
            aria-labelledby="molecule-detail-title"
          >
            <button
              autoFocus
              className="modal-close icon-button"
              aria-label="关闭分子详情"
              onClick={() => setSelected(null)}
            >
              <X size={20} />
            </button>
            <Structure molecule={detail} />
            <span className="english-label">{detail.english}</span>
            <h2 id="molecule-detail-title">
              {detail.name} <small>{detail.formula}</small>
            </h2>
            <span className="group-tag">{detail.group}</span>
            <p>{detail.description}</p>
            <div className="detail-reactions">
              <span className="section-label">从这里，还可以去往</span>
              {Object.entries(TRANSITIONS[detail.id] ?? {}).length ? (
                Object.entries(TRANSITIONS[detail.id] ?? {}).map(([id, transition]) => (
                  <div key={id}>
                    <span>{REACTIONS[id as ReactionId].name}</span>
                    <ArrowRight size={14} />
                    <strong>{MOLECULES[transition.product].name}</strong>
                  </div>
                ))
              ) : (
                <p>这是当前反应地图上的终点。每条支路都值得被发现。</p>
              )}
            </div>
            <button
              className="primary-button"
              onClick={() => {
                onExperiment(detail.id);
                setSelected(null);
              }}
            >
              <FlaskConical size={17} />
              在自由实验中探索
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export function Memories({
  state,
  onChapter,
}: {
  state: GameState;
  onChapter: (id: number) => void;
}) {
  return (
    <section className="collection-page memories-page">
      <div className="collection-title">
        <div>
          <span className="section-label">用一条新键，唤醒一个世界</span>
          <h1>
            被找回的<span>世界记忆。</span>
          </h1>
          <p>气味、形状与光，都曾藏在分子的连接里。</p>
        </div>
        <div className="collection-count">
          <strong>{String(state.completed.length).padStart(2, '0')}</strong>
          <span>/ 04 段记忆已唤醒</span>
        </div>
      </div>
      <div className="memory-grid">
        {CHAPTERS.map((chapter) => {
          const complete = state.completed.includes(chapter.id);
          const open = chapter.id === 0 || state.completed.includes(chapter.id - 1);
          return (
            <article
              className={`memory-card ${complete ? 'unlocked' : 'sleeping'}`}
              key={chapter.id}
            >
              <div className="world-art">
                <img
                  src={`${import.meta.env.BASE_URL}art/${chapter.image}.webp`}
                  alt={chapter.memory}
                  loading="lazy"
                />
                <span className="world-number">0{chapter.id + 1}</span>
                <span className="world-status">
                  {complete ? <Sparkles size={13} /> : <Lock size={13} />}
                  {complete ? '记忆已唤醒' : '世界仍在等待'}
                </span>
              </div>
              <div className="world-content">
                <div>
                  <h2>{chapter.memory}</h2>
                  <span>{MOLECULES[chapter.target].name}</span>
                </div>
                <p>{complete ? chapter.revelation : chapter.story.join('')}</p>
                <div className="world-action">
                  <span>
                    {complete
                      ? `最佳记录 ${state.best[chapter.id] ?? 0} 分`
                      : open
                        ? '一段旅程，从一次反应开始'
                        : `完成第 ${chapter.id} 章后解锁`}
                  </span>
                  <button
                    className="text-button"
                    disabled={!open}
                    onClick={() => onChapter(chapter.id)}
                  >
                    {complete ? '再次探索' : '开启旅程'}
                    <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export function Guide({ onClose }: { onClose: () => void }) {
  return (
    <div className="dialog-backdrop">
      <section
        className="guide-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-title"
      >
        <button className="modal-close icon-button" aria-label="关闭玩法说明" onClick={onClose}>
          <X size={20} />
        </button>
        <FlaskConical className="guide-icon" size={32} />
        <h2 id="guide-title">好奇心，是最好的催化剂。</h2>
        <p>
          这里的每一张反应卡，都会改变你眼前的分子。你不需要先记住答案，试着观察，再做一次选择。
        </p>
        <ol>
          <li>
            <b>01</b>
            <div>
              <strong>观察，然后选择</strong>
              <p>左侧是目标，右侧是当前官能团。选一张反应卡，点击启动。</p>
            </div>
          </li>
          <li>
            <b>02</b>
            <div>
              <strong>抓住成键的瞬间</strong>
              <p>
                光标进入绿色窗口时，点击锁定或按 Space。中心亮区是完美反应；稳定辅助让你专注探索。
              </p>
            </div>
          </li>
          <li>
            <b>03</b>
            <div>
              <strong>让世界重新醒来</strong>
              <p>一路合成目标分子，解锁记忆。走岔路也会发现新分子；回退会保留图鉴记录。</p>
            </div>
          </li>
        </ol>
        <div className="guide-shortcuts">
          <span>
            <kbd>1—4</kbd> 选择反应
          </span>
          <span>
            <kbd>Space</kbd> 启动 / 锁定
          </span>
          <span>
            <kbd>Esc</kbd> 关闭 / 取消
          </span>
        </div>
        <p className="science-note">
          反应是官能团层面的教学简化；能量条与分数属于游戏机制，不代表真实实验条件。3D 构象为示意。
        </p>
        <button autoFocus className="primary-button" onClick={onClose}>
          开始我的探索
          <ArrowRight size={18} />
        </button>
      </section>
    </div>
  );
}

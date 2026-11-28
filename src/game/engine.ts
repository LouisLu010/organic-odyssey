import { CHAPTERS, REACTIONS, TRANSITIONS } from './data';
import { MOLECULES } from './molecules';
import type { GameState, ReactionId, ReactionResult, Run, Transition } from './types';

export const ENERGY_TARGET = 0.61;
export const PERFECT_WINDOW = 0.055;
export const SUCCESS_WINDOW = 0.18;
export const emptyRun = (molecule: string): Run => ({
  molecule,
  steps: [],
  score: 0,
  combo: 0,
  attempts: 0,
});

export function createGame(): GameState {
  return {
    version: 1,
    chapter: 0,
    mode: 'story',
    campaign: emptyRun('ethanol'),
    sandbox: emptyRun('ethanol'),
    discoveries: ['ethanol'],
    completed: [],
    best: {},
    muted: true,
  };
}

export function currentRun(state: GameState): Run {
  return state.mode === 'story' ? state.campaign : state.sandbox;
}

export function setRun(state: GameState, run: Run): GameState {
  return { ...state, [state.mode === 'story' ? 'campaign' : 'sandbox']: run };
}

export function energyAt(elapsedMs: number): number {
  return (1 - Math.cos((Math.max(0, elapsedMs) * Math.PI) / 1400)) / 2;
}

export function reactionFor(state: GameState, reaction: ReactionId): Transition | undefined {
  const run = currentRun(state);
  // 首章的补给只有乙醇，玩家需要先合成乙酸；自由实验提供全部反应搭档。
  if (
    state.mode === 'story' &&
    state.chapter === 0 &&
    run.molecule === 'ethanol' &&
    reaction === 'esterify'
  )
    return undefined;
  return TRANSITIONS[run.molecule]?.[reaction];
}

export function availableCards(state: GameState): ReactionId[] {
  const molecule = currentRun(state).molecule;
  if (state.mode === 'sandbox') return Object.keys(REACTIONS) as ReactionId[];
  if (state.chapter === 3) return ['cycloaddition', 'reduce', 'oxidize', 'hydrate'];
  if (molecule === 'ethene' || molecule === 'ethane')
    return ['hydrate', 'reduce', 'esterify', 'dehydrate'];
  return ['oxidize', 'reduce', 'esterify', 'dehydrate'];
}

export function incompatibility(state: GameState, reaction: ReactionId): string {
  const molecule = MOLECULES[currentRun(state).molecule];
  if (
    state.mode === 'story' &&
    state.chapter === 0 &&
    molecule.id === 'ethanol' &&
    reaction === 'esterify'
  )
    return '这次补给中只有乙醇。先把当前分子氧化为乙酸，再让它与补给乙醇酯化。';
  const explanations: Record<ReactionId, string> = {
    oxidize: '当前结构没有这张卡能够转化的醇或醛。换一条路径，或回退一步。',
    reduce: '这张卡需要可还原的醛基或适合加氢的碳碳双键。当前分子不满足本关规则。',
    esterify: '酯化需要匹配的羧酸与醇。先观察当前分子的官能团。',
    dehydrate: '这条脱水路线需要适合的醇。本实验地图里尚没有当前结构的脱水路线。',
    hydrate: '这里的水合路线从乙烯出发。先找到可匹配的碳碳双键。',
    cycloaddition: '这次 [4+2] 环加成需要 1,3-丁二烯。两条双键之间要隔着一条单键。',
    hydrolyze: '酯的水解需要酯基。当前分子还没有可以打开的酯键。',
  };
  return explanations[reaction];
}

export function applyReaction(
  state: GameState,
  reaction: ReactionId,
  energy: number,
): { state: GameState; result: ReactionResult } {
  const run = currentRun(state);
  const transition = reactionFor(state, reaction);
  const base = { points: 0, perfect: false, discovered: false, completed: false };
  if (!transition)
    return {
      state,
      result: {
        ...base,
        kind: 'incompatible',
        title: '换个思路，也是一种发现。',
        detail: incompatibility(state, reaction),
      },
    };
  const distance = Math.abs(energy - ENERGY_TARGET);
  if (!Number.isFinite(energy) || energy < 0 || energy > 1 || distance > SUCCESS_WINDOW + 1e-9) {
    return {
      state: setRun(state, { ...run, combo: 0, attempts: run.attempts + 1 }),
      result: {
        ...base,
        kind: 'miss',
        title: '差一点，就成键了。',
        detail: '把光标停在绿色窗口内。分子保持原样，再试一次，或打开稳定辅助。',
      },
    };
  }
  const perfect = distance <= PERFECT_WINDOW + 1e-9;
  const quality = Math.round((1 - (distance / SUCCESS_WINDOW) * 0.25) * 100);
  const discovered = !state.discoveries.includes(transition.product);
  const combo = perfect ? run.combo + 1 : 0;
  const repeated = run.steps.some(
    (step) => step.from === run.molecule && step.reaction === reaction,
  );
  const points = repeated
    ? 0
    : quality + (perfect ? 60 : 0) + Math.min(combo, 5) * 20 + (discovered ? 100 : 0);
  const steps = [
    ...run.steps,
    { from: run.molecule, to: transition.product, reaction, quality, points, perfect },
  ];
  const nextRun = {
    ...run,
    molecule: transition.product,
    steps,
    score: run.score + points,
    combo,
    attempts: run.attempts + 1,
  };
  let next = setRun(state, nextRun);
  const completed = state.mode === 'story' && transition.product === CHAPTERS[state.chapter].target;
  next = {
    ...next,
    discoveries: discovered ? [...state.discoveries, transition.product] : state.discoveries,
    completed: completed ? [...new Set([...state.completed, state.chapter])] : state.completed,
    best: completed
      ? { ...state.best, [state.chapter]: Math.max(state.best[state.chapter] ?? 0, nextRun.score) }
      : state.best,
  };
  return {
    state: next,
    result: {
      kind: 'success',
      title: perfect ? '完美成键。' : '反应成功。',
      detail: transition.detail,
      transition,
      points,
      perfect,
      discovered,
      completed,
    },
  };
}

export function undoReaction(state: GameState): GameState {
  const run = currentRun(state);
  const last = run.steps.at(-1);
  if (!last) return state;
  const steps = run.steps.slice(0, -1);
  let combo = 0;
  for (let i = steps.length - 1; i >= 0 && steps[i].perfect; i--) combo++;
  return setRun(state, {
    ...run,
    molecule: last.from,
    steps,
    score: steps.reduce((sum, step) => sum + step.points, 0),
    combo,
  });
}

export function startChapter(state: GameState, index: number): GameState {
  if (
    !Number.isInteger(index) ||
    !CHAPTERS[index] ||
    (index > 0 && !state.completed.includes(index - 1))
  )
    return state;
  const molecule = CHAPTERS[index].start;
  return {
    ...state,
    mode: 'story',
    chapter: index,
    campaign: emptyRun(molecule),
    discoveries: [...new Set([...state.discoveries, molecule])],
  };
}

export function enterSandbox(state: GameState, molecule?: string): GameState {
  if (molecule && !MOLECULES[molecule]) return state;
  return {
    ...state,
    mode: 'sandbox',
    sandbox: molecule ? emptyRun(molecule) : state.sandbox,
    discoveries: molecule ? [...new Set([...state.discoveries, molecule])] : state.discoveries,
  };
}

export function levelFor(state: GameState): number {
  return 1 + state.completed.length + Math.floor(Math.max(0, state.discoveries.length - 1) / 5);
}

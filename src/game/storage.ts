import { createGame } from './engine';
import { CHAPTERS, REACTIONS } from './data';
import { MOLECULES } from './molecules';
import type { GameState, Run } from './types';

export const SAVE_KEY = 'synthesis-zero:v1';
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const positive = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const moleculeId = (value: unknown): value is string =>
  typeof value === 'string' && Object.hasOwn(MOLECULES, value);

function isRun(value: unknown): value is Run {
  if (
    !record(value) ||
    !moleculeId(value.molecule) ||
    !Array.isArray(value.steps) ||
    value.steps.length > 1000
  )
    return false;
  return (
    positive(value.score) &&
    positive(value.combo) &&
    positive(value.attempts) &&
    value.steps.every(
      (step) =>
        record(step) &&
        moleculeId(step.from) &&
        moleculeId(step.to) &&
        typeof step.reaction === 'string' &&
        Object.hasOwn(REACTIONS, step.reaction) &&
        positive(step.quality) &&
        step.quality <= 100 &&
        positive(step.points) &&
        typeof step.perfect === 'boolean',
    )
  );
}

export function parseSave(serialized: string | null): GameState {
  if (!serialized) return createGame();
  try {
    const value: unknown = JSON.parse(serialized);
    if (
      !record(value) ||
      value.version !== 1 ||
      !Number.isInteger(value.chapter) ||
      !CHAPTERS[value.chapter as number] ||
      !['story', 'sandbox'].includes(String(value.mode))
    )
      return createGame();
    if (
      !isRun(value.campaign) ||
      !isRun(value.sandbox) ||
      !Array.isArray(value.discoveries) ||
      !value.discoveries.every(moleculeId)
    )
      return createGame();
    if (
      !Array.isArray(value.completed) ||
      !value.completed.every((i) => Number.isInteger(i) && CHAPTERS[i]) ||
      !record(value.best) ||
      !Object.values(value.best).every(positive) ||
      typeof value.muted !== 'boolean'
    )
      return createGame();
    return value as unknown as GameState;
  } catch {
    return createGame();
  }
}

export function loadGame(storage?: Pick<Storage, 'getItem'>): GameState {
  try {
    return parseSave((storage ?? window.localStorage).getItem(SAVE_KEY));
  } catch {
    return createGame();
  }
}

export function saveGame(state: GameState, storage?: Pick<Storage, 'setItem'>): boolean {
  try {
    (storage ?? window.localStorage).setItem(SAVE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

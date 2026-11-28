import { describe, expect, it } from 'vitest';
import { CHAPTERS, REACTIONS, TRANSITIONS } from './data';
import {
  applyReaction,
  availableCards,
  createGame,
  currentRun,
  emptyRun,
  energyAt,
  enterSandbox,
  incompatibility,
  levelFor,
  reactionFor,
  setRun,
  startChapter,
  undoReaction,
  ENERGY_TARGET,
  SUCCESS_WINDOW,
  PERFECT_WINDOW,
} from './engine';
import { buildMolecule, MOLECULE_LIST, MOLECULES } from './molecules';
import { loadGame, parseSave, saveGame, SAVE_KEY } from './storage';
import type { GameState, ReactionId } from './types';

const successful = (state: GameState, reaction: ReactionId, energy = ENERGY_TARGET) =>
  applyReaction(state, reaction, energy).state;

describe('the complete synthesis adventure', () => {
  it('completes every chapter and preserves discoveries and best scores', () => {
    let state = createGame();
    const routes: ReactionId[][] = [
      ['oxidize', 'oxidize', 'esterify'],
      ['reduce', 'esterify'],
      ['oxidize', 'esterify'],
      ['cycloaddition', 'reduce'],
    ];
    routes.forEach((route, index) => {
      state = startChapter(state, index);
      expect(state.chapter).toBe(index);
      route.forEach((reaction, step) => {
        const result = applyReaction(state, reaction, ENERGY_TARGET);
        expect(result.result.kind).toBe('success');
        expect(result.result.perfect).toBe(true);
        expect(result.result.completed).toBe(step === route.length - 1);
        state = result.state;
      });
      expect(currentRun(state).molecule).toBe(CHAPTERS[index].target);
      expect(state.completed).toContain(index);
      expect(state.best[index]).toBeGreaterThan(0);
    });
    expect(state.completed).toEqual([0, 1, 2, 3]);
    expect(state.discoveries).toHaveLength(13);
    expect(levelFor(state)).toBeGreaterThan(4);
  });

  it('does not skip the first chapter with unavailable acetic acid', () => {
    const state = createGame();
    expect(reactionFor(state, 'esterify')).toBeUndefined();
    const result = applyReaction(state, 'esterify', ENERGY_TARGET);
    expect(result.state).toBe(state);
    expect(result.result.kind).toBe('incompatible');
    expect(result.result.detail).toContain('补给');
    expect(reactionFor(enterSandbox(state), 'esterify')?.product).toBe('ethyl-acetate');
  });

  it('supports a detour, reversal, and the original objective', () => {
    let state = successful(createGame(), 'dehydrate');
    expect(currentRun(state).molecule).toBe('ethene');
    expect(availableCards(state)).toContain('hydrate');
    state = successful(state, 'reduce');
    expect(currentRun(state).molecule).toBe('ethane');
    expect(availableCards(state)).toContain('hydrate');
    state = undoReaction(state);
    expect(currentRun(state).molecule).toBe('ethene');
    expect(state.discoveries).toContain('ethane');
    state = successful(state, 'hydrate');
    expect(currentRun(state).molecule).toBe('ethanol');
  });

  it('disallows locked and invalid chapters', () => {
    const state = createGame();
    for (const index of [-1, 1, 8, 0.5, NaN]) expect(startChapter(state, index)).toBe(state);
    expect(startChapter({ ...state, completed: [0, 1, 2] }, 3).chapter).toBe(3);
    expect(availableCards(startChapter({ ...state, completed: [0, 1, 2] }, 3))[0]).toBe(
      'cycloaddition',
    );
    expect(availableCards(state)[0]).toBe('oxidize');
  });

  it('awards perfect streaks but does not reward repeated cycles', () => {
    let state = createGame();
    state = successful(state, 'oxidize');
    const firstScore = state.campaign.score;
    expect(state.campaign.combo).toBe(1);
    state = successful(state, 'reduce');
    const result = applyReaction(state, 'oxidize', ENERGY_TARGET);
    expect(result.result.points).toBe(0);
    expect(result.result.discovered).toBe(false);
    expect(result.state.campaign.score).toBe(state.campaign.score);
    expect(firstScore).toBe(280);
  });

  it('keeps the higher score when replaying a completed chapter', () => {
    let state = createGame();
    for (const reaction of ['oxidize', 'oxidize', 'esterify'] as const)
      state = successful(state, reaction);
    const best = state.best[0];
    state = startChapter(state, 0);
    for (const reaction of ['oxidize', 'oxidize', 'esterify'] as const)
      state = successful(state, reaction, ENERGY_TARGET + 0.12);
    expect(state.best[0]).toBe(best);
    expect(state.completed).toEqual([0]);
    expect(state.campaign.combo).toBe(0);
  });
});

describe('timing and validation', () => {
  it('maps time onto a repeatable, bounded moving energy needle', () => {
    expect(energyAt(-20)).toBe(0);
    expect(energyAt(0)).toBe(0);
    expect(energyAt(700)).toBeCloseTo(0.5);
    expect(energyAt(1400)).toBe(1);
    expect(energyAt(2800)).toBe(0);
  });
  it('handles perfect, valid, missed and invalid values at both boundaries', () => {
    const state = createGame();
    for (const energy of [ENERGY_TARGET - PERFECT_WINDOW, ENERGY_TARGET + PERFECT_WINDOW])
      expect(applyReaction(state, 'oxidize', energy).result.perfect).toBe(true);
    for (const energy of [ENERGY_TARGET - SUCCESS_WINDOW, ENERGY_TARGET + SUCCESS_WINDOW]) {
      const result = applyReaction(state, 'oxidize', energy);
      expect(result.result.kind).toBe('success');
      expect(result.result.perfect).toBe(false);
    }
    for (const energy of [-1, 2, 0, 1, NaN, Infinity]) {
      const result = applyReaction(state, 'oxidize', energy);
      expect(result.result.kind).toBe('miss');
      expect(result.state.campaign.molecule).toBe('ethanol');
      expect(result.state.campaign.attempts).toBe(1);
      expect(result.state.campaign.combo).toBe(0);
    }
  });
  it('explains every unavailable reaction without changing progress', () => {
    const state = enterSandbox(createGame(), 'ethane');
    for (const reaction of Object.keys(REACTIONS) as ReactionId[]) {
      expect(incompatibility(state, reaction).length).toBeGreaterThan(10);
      expect(applyReaction(state, reaction, ENERGY_TARGET).state).toBe(state);
    }
  });
});

describe('sandbox and undo', () => {
  it('preserves campaign state while exploring independently', () => {
    let state = successful(createGame(), 'oxidize');
    const campaign = state.campaign;
    state = enterSandbox(state, 'butadiene');
    expect(currentRun(state).molecule).toBe('butadiene');
    state = successful(state, 'cycloaddition');
    expect(state.campaign).toEqual(campaign);
    expect(state.completed).toEqual([]);
    expect(availableCards(state)).toHaveLength(7);
    expect(enterSandbox(state).sandbox).toBe(state.sandbox);
    expect(enterSandbox(state, 'invalid')).toBe(state);
    expect(currentRun({ ...state, mode: 'story' })).toEqual(campaign);
  });
  it('undoes only the most recent step and score, preserving discoveries', () => {
    expect(undoReaction(createGame()).campaign.steps).toEqual([]);
    let state = successful(createGame(), 'oxidize');
    const score = state.campaign.score;
    state = successful(state, 'oxidize');
    state = undoReaction(state);
    expect(state.campaign.score).toBe(score);
    expect(state.campaign.combo).toBe(1);
    expect(state.campaign.molecule).toBe('ethanal');
    expect(state.discoveries).toContain('acetic-acid');
    state = undoReaction(state);
    expect(state.campaign.score).toBe(0);
    expect(state.campaign.molecule).toBe('ethanol');
    state = successful(state, 'oxidize', ENERGY_TARGET + 0.12);
    state = successful(state, 'oxidize');
    expect(undoReaction(state).campaign.combo).toBe(0);
  });
  it('restarts a run without mutating the original state', () => {
    const state = createGame();
    const next = setRun(state, emptyRun('ethanal'));
    expect(next.campaign.molecule).toBe('ethanal');
    expect(state.campaign.molecule).toBe('ethanol');
  });
  it('does not turn rounded quality into a perfect streak when undoing', () => {
    let state = successful(createGame(), 'oxidize', ENERGY_TARGET + PERFECT_WINDOW + 0.001);
    expect(state.campaign.steps[0].quality).toBe(92);
    expect(state.campaign.steps[0].perfect).toBe(false);
    state = successful(state, 'oxidize');
    expect(undoReaction(state).campaign.combo).toBe(0);
  });
});

describe('chemical graph invariants', () => {
  for (const molecule of MOLECULE_LIST) {
    it(`${molecule.name}: formula, bond valence and connectivity agree`, () => {
      const counts: Record<string, number> = {};
      molecule.atoms.forEach((atom, i) => {
        counts[atom.element] = (counts[atom.element] ?? 0) + 1;
        const bonds = molecule.bonds.filter((b) => b.from === i || b.to === i);
        expect(bonds.reduce((sum, b) => sum + b.order, 0)).toBe({ C: 4, H: 1, O: 2 }[atom.element]);
        expect(atom.position.every(Number.isFinite)).toBe(true);
      });
      const formula = Object.entries(counts)
        .sort(([a], [b]) => ['C', 'H', 'O'].indexOf(a) - ['C', 'H', 'O'].indexOf(b))
        .map(
          ([element, count]) =>
            element +
            (count > 1 ? String(count).replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]) : ''),
        )
        .join('');
      expect(formula).toBe(molecule.formula);
      const reached = new Set([0]);
      for (let i = 0; i < molecule.atoms.length; i++)
        for (const b of molecule.bonds) {
          if (reached.has(b.from)) reached.add(b.to);
          if (reached.has(b.to)) reached.add(b.from);
        }
      expect(reached.size).toBe(molecule.atoms.length);
    });
  }
  it('rejects impossible valence', () => {
    expect(() =>
      buildMolecule({
        id: 'bad',
        name: '',
        english: '',
        formula: '',
        group: '',
        description: '',
        atoms: [
          ['O', 0, 0],
          ['C', 1, 0],
        ],
        bonds: [[0, 1, 3]],
      }),
    ).toThrow('Invalid valence');
  });
  it('every reaction points to an existing molecule and executes in sandbox', () => {
    for (const [from, reactions] of Object.entries(TRANSITIONS)) {
      expect(MOLECULES[from]).toBeDefined();
      for (const [reaction, transition] of Object.entries(reactions)) {
        const state = enterSandbox(createGame(), from);
        const result = applyReaction(state, reaction as ReactionId, ENERGY_TARGET);
        expect(result.state.sandbox.molecule).toBe(transition.product);
        expect(result.result.kind).toBe('success');
      }
    }
  });
});

describe('save durability', () => {
  it('round-trips an actual game including sandbox progress', () => {
    const state = enterSandbox(successful(createGame(), 'oxidize'), 'butadiene');
    let stored = '';
    const storage = {
      getItem: (key: string) => (key === SAVE_KEY ? stored : null),
      setItem: (_key: string, value: string) => {
        stored = value;
      },
    };
    expect(saveGame(state, storage)).toBe(true);
    expect(loadGame(storage)).toEqual(state);
  });
  it('recovers from malformed, old, tampered, and inaccessible saves', () => {
    const state = createGame();
    const invalid: unknown[] = [
      null,
      [],
      'bad',
      { ...state, version: 2 },
      { ...state, chapter: 4 },
      { ...state, chapter: 0.2 },
      { ...state, mode: 'bad' },
      { ...state, campaign: { ...state.campaign, molecule: 'unknown' } },
      { ...state, sandbox: {} },
      { ...state, campaign: { ...state.campaign, steps: [{ from: 'unknown' }] } },
      { ...state, campaign: { ...state.campaign, score: -1 } },
      { ...state, discoveries: ['unknown'] },
      { ...state, completed: [10] },
      { ...state, best: { '0': -1 } },
      { ...state, muted: 'false' },
    ];
    for (const value of invalid) expect(parseSave(JSON.stringify(value))).toEqual(state);
    expect(parseSave('{')).toEqual(state);
    expect(parseSave(null)).toEqual(state);
    expect(
      loadGame({
        getItem: () => {
          throw new Error('Access denied');
        },
      }),
    ).toEqual(state);
    expect(
      saveGame(state, {
        setItem: () => {
          throw new Error('Quota exceeded');
        },
      }),
    ).toBe(false);
    expect(loadGame()).toEqual(state);
    expect(saveGame(state)).toBe(false);
  });
});

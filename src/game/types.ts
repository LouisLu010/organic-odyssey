export type Element = 'C' | 'H' | 'O';
export type Vec3 = [number, number, number];
export type Atom = { element: Element; position: Vec3 };
export type Bond = { from: number; to: number; order: number };
export type Molecule = {
  id: string;
  name: string;
  english: string;
  formula: string;
  group: string;
  description: string;
  atoms: Atom[];
  bonds: Bond[];
};
export type ReactionId =
  | 'oxidize'
  | 'reduce'
  | 'esterify'
  | 'dehydrate'
  | 'hydrate'
  | 'cycloaddition'
  | 'hydrolyze';
export type Reaction = {
  id: ReactionId;
  name: string;
  transform: string;
  description: string;
  icon: 'oxidize' | 'reduce' | 'esterify' | 'dehydrate';
};
export type Transition = { product: string; detail: string; equation: string; partner?: string };
export type Chapter = {
  id: number;
  title: [string, string];
  story: [string, string];
  start: string;
  target: string;
  idealSteps: number;
  image: string;
  memory: string;
  revelation: string;
};
export type Step = {
  from: string;
  to: string;
  reaction: ReactionId;
  quality: number;
  points: number;
  perfect: boolean;
};
export type Run = {
  molecule: string;
  steps: Step[];
  score: number;
  combo: number;
  attempts: number;
};
export type GameState = {
  version: 1;
  chapter: number;
  mode: 'story' | 'sandbox';
  campaign: Run;
  sandbox: Run;
  discoveries: string[];
  completed: number[];
  best: Record<string, number>;
  muted: boolean;
};
export type ReactionResult = {
  kind: 'success' | 'incompatible' | 'miss';
  title: string;
  detail: string;
  transition?: Transition;
  points: number;
  perfect: boolean;
  discovered: boolean;
  completed: boolean;
};

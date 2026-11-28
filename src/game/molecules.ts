import type { Atom, Bond, Element, Molecule, Vec3 } from './types';

const valence: Record<Element, number> = { C: 4, O: 2, H: 1 };
type HeavyAtom = [Element, number, number, number?];
type MoleculeInput = Omit<Molecule, 'atoms' | 'bonds'> & {
  atoms: HeavyAtom[];
  bonds: [number, number, number?][];
};

// 以价键数补全氢；坐标是交互教学示意，不是量化计算得到的构象。
export function buildMolecule(input: MoleculeInput): Molecule {
  const atoms: Atom[] = input.atoms.map(([element, x, y, z = 0]) => ({
    element,
    position: [x, y, z],
  }));
  const bonds: Bond[] = input.bonds.map(([from, to, order = 1]) => ({ from, to, order }));
  const originalLength = atoms.length;
  for (let index = 0; index < originalLength; index++) {
    const atom = atoms[index];
    const neighbors = bonds.filter((b) => b.from === index || b.to === index);
    const occupied = neighbors.reduce((sum, bond) => sum + bond.order, 0);
    const count = valence[atom.element] - occupied;
    if (count < 0) throw new Error(`Invalid valence in ${input.id} at atom ${index}`);
    const direction: Vec3 = [0, 0, 0];
    for (const bond of neighbors) {
      const other = atoms[bond.from === index ? bond.to : bond.from];
      const difference = atom.position.map((v, axis) => v - other.position[axis]);
      const length = Math.hypot(...difference) || 1;
      for (let axis = 0; axis < 3; axis++) direction[axis] += difference[axis] / length;
    }
    const planarAngle = Math.atan2(direction[1], direction[0]);
    for (let h = 0; h < count; h++) {
      const spread = count === 1 ? 0 : (h - (count - 1) / 2) * 1.2;
      const angle = planarAngle + spread;
      const depth = count > 1 ? (h % 2 ? -0.82 : 0.82) : atom.element === 'O' ? 0.16 : 0;
      const vector: Vec3 = [Math.cos(angle) * 0.9, Math.sin(angle) * 0.9, depth];
      const scale = (atom.element === 'O' ? 0.91 : 1.09) / Math.hypot(...vector);
      atoms.push({
        element: 'H',
        position: atom.position.map((v, i) => v + vector[i] * scale) as Vec3,
      });
      bonds.push({ from: index, to: atoms.length - 1, order: 1 });
    }
  }
  return { ...input, atoms, bonds };
}

const ring = (x = 0, y = 0): HeavyAtom[] =>
  Array.from({ length: 6 }, (_, i) => [
    'C',
    x + Math.cos((i * Math.PI) / 3) * 1.4,
    y + Math.sin((i * Math.PI) / 3) * 1.4,
  ]);
const ringBonds: [number, number, number][] = [
  [0, 1, 2],
  [1, 2, 1],
  [2, 3, 2],
  [3, 4, 1],
  [4, 5, 2],
  [5, 0, 1],
];
const definitions: MoleculeInput[] = [
  {
    id: 'ethanol',
    name: '乙醇',
    english: 'ETHANOL',
    formula: 'C₂H₆O',
    group: '羟基 —OH',
    description: '一个羟基，给碳链带来了新的可能。它既是起点，也可能成为果香分子的一半。',
    atoms: [
      ['C', -1.05, 0.28],
      ['C', 0.3, -0.28],
      ['O', 1.52, 0.48],
    ],
    bonds: [
      [0, 1],
      [1, 2],
    ],
  },
  {
    id: 'ethanal',
    name: '乙醛',
    english: 'ETHANAL',
    formula: 'C₂H₄O',
    group: '醛基 —CHO',
    description: '羟基被氧化成了醛基。继续氧化会走向羧酸，还原则能回到醇。',
    atoms: [
      ['C', -0.85, 0],
      ['C', 0.55, 0.4],
      ['O', 1.45, -0.48],
    ],
    bonds: [
      [0, 1],
      [1, 2, 2],
    ],
  },
  {
    id: 'acetic-acid',
    name: '乙酸',
    english: 'ACETIC ACID',
    formula: 'C₂H₄O₂',
    group: '羧基 —COOH',
    description: '羧基把一个羰基与一个羟基连在一起。遇到合适的醇，它可以生成酯。',
    atoms: [
      ['C', -1.2, 0],
      ['C', 0.2, 0.3],
      ['O', 0.55, 1.54],
      ['O', 1.3, -0.55],
    ],
    bonds: [
      [0, 1],
      [1, 2, 2],
      [1, 3],
    ],
  },
  {
    id: 'ethyl-acetate',
    name: '乙酸乙酯',
    english: 'ETHYL ACETATE',
    formula: 'C₄H₈O₂',
    group: '酯基 —COO—',
    description: '带有果香气味的酯。乙酸与乙醇的两段碳骨架，在酯键两侧相遇。',
    atoms: [
      ['C', -2.35, -0.2],
      ['C', -1.05, 0.45],
      ['O', -1.05, 1.7],
      ['O', 0.15, -0.2],
      ['C', 1.4, 0.45],
      ['C', 2.65, -0.25],
    ],
    bonds: [
      [0, 1],
      [1, 2, 2],
      [1, 3],
      [3, 4],
      [4, 5],
    ],
  },
  {
    id: 'ethene',
    name: '乙烯',
    english: 'ETHENE',
    formula: 'C₂H₄',
    group: '碳碳双键 C=C',
    description: '双键是活跃的反应入口。加水、加氢，或者与共轭二烯一起造一枚六元环。',
    atoms: [
      ['C', -0.67, 0],
      ['C', 0.67, 0],
    ],
    bonds: [[0, 1, 2]],
  },
  {
    id: 'ethane',
    name: '乙烷',
    english: 'ETHANE',
    formula: 'C₂H₆',
    group: '饱和碳链 C—C',
    description: '碳原子的四个价键都被填满了。在这张反应地图上，它是安静的终点。',
    atoms: [
      ['C', -0.75, 0.2],
      ['C', 0.75, -0.2],
    ],
    bonds: [[0, 1]],
  },
  {
    id: 'isoamyl-aldehyde',
    name: '异戊醛',
    english: '3-METHYLBUTANAL',
    formula: 'C₅H₁₀O',
    group: '醛基 —CHO',
    description: '一条带分支的碳链。先把末端醛基还原成羟基，就能为新的果香铺路。',
    atoms: [
      ['O', -2.6, 0.65],
      ['C', -1.65, -0.15],
      ['C', -0.35, 0.5],
      ['C', 0.95, -0.2],
      ['C', 2.25, 0.5],
      ['C', 0.95, -1.7],
    ],
    bonds: [
      [0, 1, 2],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
    ],
  },
  {
    id: 'isoamyl-alcohol',
    name: '异戊醇',
    english: 'ISOAMYL ALCOHOL',
    formula: 'C₅H₁₂O',
    group: '羟基 —OH',
    description: '同样是醇，多出一个分支就能让下一次酯化走向截然不同的气味。',
    atoms: [
      ['O', -2.6, 0.65],
      ['C', -1.65, -0.15],
      ['C', -0.35, 0.5],
      ['C', 0.95, -0.2],
      ['C', 2.25, 0.5],
      ['C', 0.95, -1.7],
    ],
    bonds: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
    ],
  },
  {
    id: 'isovaleric-acid',
    name: '异戊酸',
    english: 'ISOVALERIC ACID',
    formula: 'C₅H₁₀O₂',
    group: '羧基 —COOH',
    description: '同一条支链的另一种结局。在这段旅程里，回退一步能重新选择你想要的方向。',
    atoms: [
      ['O', -2.6, 0.65],
      ['C', -1.65, -0.15],
      ['C', -0.35, 0.5],
      ['C', 0.95, -0.2],
      ['C', 2.25, 0.5],
      ['C', 0.95, -1.7],
      ['O', -1.65, -1.5],
    ],
    bonds: [
      [0, 1, 2],
      [1, 2],
      [2, 3],
      [3, 4],
      [3, 5],
      [1, 6],
    ],
  },
  {
    id: 'isoamyl-acetate',
    name: '乙酸异戊酯',
    english: 'ISOAMYL ACETATE',
    formula: 'C₇H₁₄O₂',
    group: '酯基 —COO—',
    description: '香蕉香气的代表分子之一。碳链的细小差异，会变成感官世界里的巨大不同。',
    atoms: [
      ['C', -3.7, 0],
      ['C', -2.45, 0.65],
      ['O', -2.45, 1.9],
      ['O', -1.3, -0.05],
      ['C', -0.05, 0.6],
      ['C', 1.2, -0.1],
      ['C', 2.45, 0.55],
      ['C', 3.7, -0.15],
      ['C', 2.45, 2],
    ],
    bonds: [
      [0, 1],
      [1, 2, 2],
      [1, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 7],
      [6, 8],
    ],
  },
  {
    id: 'salicylaldehyde',
    name: '水杨醛',
    english: 'SALICYLALDEHYDE',
    formula: 'C₇H₆O₂',
    group: '醛基 · 酚羟基',
    description: '苯环上相邻的两个官能团，给这条路线增加了选择性。这里先改变醛基。',
    atoms: [...ring(-0.7), ['C', 2.1, 0], ['O', 2.8, 1.05], ['O', 0.65, 2.4]],
    bonds: [...ringBonds, [0, 6], [6, 7, 2], [1, 8]],
  },
  {
    id: 'salicylic-acid',
    name: '水杨酸',
    english: 'SALICYLIC ACID',
    formula: 'C₇H₆O₃',
    group: '羧基 · 酚羟基',
    description: '一个芳香环，两个不同的反应位点。羧基与甲醇生成酯，酚羟基仍留在原处。',
    atoms: [...ring(-0.9), ['C', 1.9, 0], ['O', 2.6, 1.05], ['O', 0.45, 2.4], ['O', 2.6, -1.05]],
    bonds: [...ringBonds, [0, 6], [6, 7, 2], [1, 8], [6, 9]],
  },
  {
    id: 'methyl-salicylate',
    name: '水杨酸甲酯',
    english: 'METHYL SALICYLATE',
    formula: 'C₈H₈O₃',
    group: '酯基 · 酚羟基',
    description: '冬青气味的代表分子。一个甲基的加入，让熟悉的碳骨架唤起了另一种记忆。',
    atoms: [
      ...ring(-1.3),
      ['C', 1.5, 0],
      ['O', 2.2, 1.05],
      ['O', 0.05, 2.4],
      ['O', 2.2, -1.05],
      ['C', 3.55, -0.85],
    ],
    bonds: [...ringBonds, [0, 6], [6, 7, 2], [1, 8], [6, 9], [9, 10]],
  },
  {
    id: 'butadiene',
    name: '1,3-丁二烯',
    english: '1,3-BUTADIENE',
    formula: 'C₄H₆',
    group: '共轭二烯 C=C—C=C',
    description: '两条双键之间隔着一条单键。在 s-cis 构象下，它可以参与 Diels–Alder 环加成。',
    atoms: [
      ['C', -1.25, 0.85],
      ['C', -0.68, -0.4],
      ['C', 0.68, -0.4],
      ['C', 1.25, 0.85],
    ],
    bonds: [
      [0, 1, 2],
      [1, 2],
      [2, 3, 2],
    ],
  },
  {
    id: 'cyclohexene',
    name: '环己烯',
    english: 'CYCLOHEXENE',
    formula: 'C₆H₁₀',
    group: '六元环 · 碳碳双键',
    description: '四个碳与两个碳相遇，形成六元环。保留下来的双键，还能继续参与加成。',
    atoms: ring(),
    bonds: [
      [0, 1, 2],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  },
  {
    id: 'cyclohexane',
    name: '环己烷',
    english: 'CYCLOHEXANE',
    formula: 'C₆H₁₂',
    group: '饱和六元环',
    description: '最后一条双键变成单键，六元环可以舒展为椅式构象。你从成键规则里，创造了一个世界。',
    atoms: [
      ['C', 1.4, 0, 0.35],
      ['C', 0.7, 1.15, -0.35],
      ['C', -0.7, 1.15, 0.35],
      ['C', -1.4, 0, -0.35],
      ['C', -0.7, -1.15, 0.35],
      ['C', 0.7, -1.15, -0.35],
    ],
    bonds: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  },
];

export const MOLECULES: Record<string, Molecule> = Object.fromEntries(
  definitions.map((input) => [input.id, buildMolecule(input)]),
);
export const MOLECULE_LIST = Object.values(MOLECULES);

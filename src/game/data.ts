import type { Chapter, Reaction, ReactionId, Transition } from './types';

export const REACTIONS: Record<ReactionId, Reaction> = {
  oxidize: {
    id: 'oxidize',
    name: '温和氧化',
    transform: '醇 → 醛 → 酸',
    description: '移走氢，让氧靠近',
    icon: 'oxidize',
  },
  reduce: {
    id: 'reduce',
    name: '催化加氢',
    transform: '不饱和键 → 饱和键',
    description: '给双键，一个新的可能',
    icon: 'reduce',
  },
  esterify: {
    id: 'esterify',
    name: '酯化反应',
    transform: '酸 + 醇 → 酯',
    description: '让两段分子，成为一种气味',
    icon: 'esterify',
  },
  dehydrate: {
    id: 'dehydrate',
    name: '脱水反应',
    transform: '醇 → 烯烃',
    description: '失去一滴水，得到一条双键',
    icon: 'dehydrate',
  },
  hydrate: {
    id: 'hydrate',
    name: '水合反应',
    transform: '烯烃 → 醇',
    description: '给双键添上一滴水',
    icon: 'dehydrate',
  },
  cycloaddition: {
    id: 'cycloaddition',
    name: 'Diels–Alder',
    transform: '4 个碳 + 2 个碳 → 六元环',
    description: '让一条碳链，拥抱成环',
    icon: 'reduce',
  },
  hydrolyze: {
    id: 'hydrolyze',
    name: '酯的水解',
    transform: '酯 → 酸 + 醇',
    description: '解开连接，回到最初',
    icon: 'esterify',
  },
};

export const CHAPTERS: Chapter[] = [
  {
    id: 0,
    title: ['第一缕', '果香。'],
    story: ['世界忘记了夏天的味道。', '从一滴乙醇开始，把它找回来。'],
    start: 'ethanol',
    target: 'ethyl-acetate',
    idealSteps: 3,
    image: 'orchard',
    memory: '夏日果园',
    revelation: '风穿过玻璃穹顶。第一缕果香醒来，世界重新记起了夏天。',
  },
  {
    id: 1,
    title: ['藏起来的', '甜。'],
    story: ['温室的枝叶还在等待。', '换一段碳链，唤醒另一种甜。'],
    start: 'isoamyl-aldehyde',
    target: 'isoamyl-acetate',
    idealSteps: 2,
    image: 'greenhouse',
    memory: '甜梦温室',
    revelation: '只是碳链上多了一处分支，记忆就变成了热带的甜香。相似的结构，竟能打开不同的世界。',
  },
  {
    id: 2,
    title: ['冬夜里的', '回声。'],
    story: ['月光落在沉睡的冬日花园。', '这一次，让苯环记住你的选择。'],
    start: 'salicylaldehyde',
    target: 'methyl-salicylate',
    idealSteps: 2,
    image: 'winter',
    memory: '冬青花园',
    revelation: '清凉的冬青气息沿着湖面散开。一个微小的甲基，唤醒了整座花园的记忆。',
  },
  {
    id: 3,
    title: ['把宇宙', '连成环。'],
    story: ['世界还缺少最后一种形状。', '让四个碳与两个碳，在此相遇。'],
    start: 'butadiene',
    target: 'cyclohexane',
    idealSteps: 2,
    image: 'cosmos',
    memory: '成环的宇宙',
    revelation: '两条新键合拢，环形星门亮起。你没有找到一个新世界，你用成键的方式，亲手创造了它。',
  },
];

const t = (product: string, detail: string, equation: string, partner?: string): Transition => ({
  product,
  detail,
  equation,
  partner,
});
export const TRANSITIONS: Record<string, Partial<Record<ReactionId, Transition>>> = {
  ethanol: {
    oxidize: t(
      'ethanal',
      '羟基失去两个氢，形成碳氧双键。你把醇变成了醛。',
      'CH₃CH₂OH + [O] → CH₃CHO + H₂O',
    ),
    esterify: t(
      'ethyl-acetate',
      '乙醇与补给的乙酸相遇，酯基把两个片段连接在一起。',
      'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O',
      '乙酸',
    ),
    dehydrate: t(
      'ethene',
      '一分子水离开，碳碳单键变成了双键。你发现了一条岔路。',
      'C₂H₅OH → C₂H₄ + H₂O',
    ),
  },
  ethanal: {
    oxidize: t(
      'acetic-acid',
      '醛基继续被氧化，变成羧基。酸已经准备好与醇连接。',
      'CH₃CHO + [O] → CH₃COOH',
    ),
    reduce: t(
      'ethanol',
      '碳氧双键被还原，羟基重新出现。反应网络并不是单行道。',
      'CH₃CHO + H₂ → CH₃CH₂OH',
    ),
  },
  'acetic-acid': {
    esterify: t(
      'ethyl-acetate',
      '羧酸与补给的乙醇发生酯化。你创造了第一种果香。',
      'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O',
      '乙醇',
    ),
  },
  'ethyl-acetate': {
    hydrolyze: t(
      'acetic-acid',
      '水解打开酯键。主视图跟随酸这一支，另一产物是乙醇。',
      'CH₃COOC₂H₅ + H₂O ⇌ CH₃COOH + C₂H₅OH',
    ),
  },
  ethene: {
    reduce: t(
      'ethane',
      '双键接纳了两个氢，变成饱和碳链。这里是一条安静的支路。',
      'C₂H₄ + H₂ → C₂H₆',
    ),
    hydrate: t('ethanol', '水的氢和羟基加到双键两侧。熟悉的乙醇回来了。', 'C₂H₄ + H₂O → C₂H₅OH'),
  },
  'isoamyl-aldehyde': {
    reduce: t(
      'isoamyl-alcohol',
      '末端醛基被还原，碳链上的分支原样保留。',
      '(CH₃)₂CHCH₂CHO + H₂ → (CH₃)₂CHCH₂CH₂OH',
    ),
    oxidize: t(
      'isovaleric-acid',
      '醛基走向了羧酸。它是有效的发现，但与这次目标的方向不同。',
      'RCHO + [O] → RCOOH',
    ),
  },
  'isoamyl-alcohol': {
    oxidize: t(
      'isoamyl-aldehyde',
      '羟基被氧化为醛基。你回到了分支的起点。',
      'RCH₂OH + [O] → RCHO + H₂O',
    ),
    esterify: t(
      'isoamyl-acetate',
      '异戊醇与乙酸连接，形成了带有香蕉香气的酯。',
      'CH₃COOH + C₅H₁₁OH ⇌ CH₃COOC₅H₁₁ + H₂O',
      '乙酸',
    ),
  },
  'isoamyl-acetate': {
    hydrolyze: t(
      'isoamyl-alcohol',
      '酯键打开，得到异戊醇与乙酸。主视图保留支链醇。',
      'CH₃COOC₅H₁₁ + H₂O ⇌ CH₃COOH + C₅H₁₁OH',
    ),
  },
  salicylaldehyde: {
    oxidize: t(
      'salicylic-acid',
      '选择性氧化醛基，保留酚羟基和芳香环。',
      'HO—C₆H₄—CHO + [O] → HO—C₆H₄—COOH',
    ),
  },
  'salicylic-acid': {
    esterify: t(
      'methyl-salicylate',
      '羧基与甲醇形成甲酯，酚羟基仍留在苯环上。',
      'HO—C₆H₄—COOH + CH₃OH ⇌ HO—C₆H₄—COOCH₃ + H₂O',
      '甲醇',
    ),
  },
  'methyl-salicylate': {
    hydrolyze: t(
      'salicylic-acid',
      '水解回到羧酸，苯环与酚羟基不变。',
      'HO—C₆H₄—COOCH₃ + H₂O ⇌ HO—C₆H₄—COOH + CH₃OH',
    ),
  },
  butadiene: {
    cycloaddition: t(
      'cyclohexene',
      '共轭二烯与乙烯发生 [4+2] 环加成，两条新键同时合拢，留下一条双键。这里是理想化的反应类型示意。',
      'C₄H₆ + C₂H₄ → C₆H₁₀',
      '乙烯',
    ),
  },
  cyclohexene: {
    reduce: t(
      'cyclohexane',
      '最后一条碳碳双键完成加氢。六元环变成饱和的环己烷。',
      'C₆H₁₀ + H₂ → C₆H₁₂',
    ),
  },
};

export const HINTS: Record<string, string> = {
  ethanol: '试着改变羟基，看看会发生什么。先氧化，再氧化，最后让酸与醇相遇。',
  ethanal: '醛还能再向前走一步。继续氧化，得到可以酯化的羧酸。',
  'acetic-acid': '酸已经准备好了。选择酯化，补给中的乙醇会与你的分子相遇。',
  ethene: '走到双键的岔路了！水合可以回到乙醇；加氢会发现另一个分子。',
  ethane: '这条支路已经走到底。回退一步，或者重新开始本章。发现会保留。',
  'isoamyl-aldehyde': '目标需要一段醇。试着加氢，把末端的醛基变成羟基。',
  'isoamyl-alcohol': '支链准备好了。让它与乙酸发生酯化，甜香就藏在新键里。',
  'isovaleric-acid': '这是另一种有效产物。回退到异戊醛，再试试还原。',
  salicylaldehyde: '先改变醛基，保留芳香环和酚羟基。温和氧化能打开路径。',
  'salicylic-acid': '观察羧基。与甲醇酯化后，冬青气味的分子就出现了。',
  butadiene: '两条双键隔着一条单键，这是一段共轭二烯。让它与两个碳环加成。',
  cyclohexene: '环已经合拢了。最后给剩下的双键加氢，让它成为饱和六元环。',
};

/**
 * QuestOS v2 — Core Data Model, Hybrid Timeline & Personal Philosophy OS Engine
 * Pure ES module (zero DOM dependencies). Works identically in browser and Node.
 * Backward-compatible with v1 state & questos_patch_v1 via validateAndNormalizeState.
 */

export const SCHEMA_VERSION = 2;
export const DEFAULT_REF_DATE = '2026-12-24';
export const DISCIPLINE_SHIELD_XP = 50;
export const VACATION_UNTIL_ISO = '2027-01-04';

export const QUEST_PRIORITIES = ['p1', 'p2', 'p3'];

export const SANCTUARY_WORLDS = [
  {
    id: 'seeded_clearing',
    shortName: 'Clearing',
    title: 'Seeded Clearing',
    subtitle: 'Sapling planted · first lantern lit',
    image: './assets/worlds/seeded_clearing.jpg',
    unlockHint: 'Start tending today',
  },
  {
    id: 'sunlit_grove',
    shortName: 'Grove',
    title: 'Sunlit Grove',
    subtitle: 'Canopy growing · first birds & deer',
    image: './assets/worlds/sunlit_grove.jpg',
    unlockHint: '10 tended tasks or focus blocks',
  },
  {
    id: 'terrace_homestead',
    shortName: 'Homestead',
    title: 'Terrace Homestead',
    subtitle: 'Couple & child tending the garden',
    image: './assets/worlds/terrace_homestead.jpg',
    unlockHint: '25 tended tasks or focus blocks',
  },
  {
    id: 'sacred_valley',
    shortName: 'Valley',
    title: 'Sacred Valley',
    subtitle: 'Blossoming valley · starlit stream',
    image: './assets/worlds/sacred_valley.jpg',
    unlockHint: '50 tended tasks or focus blocks',
  },
];

const SANCTUARY_WORLD_MAP = Object.fromEntries(SANCTUARY_WORLDS.map((w) => [w.id, w]));

export const GITA_WISDOM_BUBBLES = [
  {
    id: 'karma_2_47',
    label: 'Karma Yoga',
    ref: '2.47',
    chapterTag: 'Ch. 2 · Sankhya Yoga',
    verse: 'Karmanye vadhikaraste ma phaleshu kadachana.',
    highlight: 'You have a right to wholehearted action alone, never to anxiety over its fruits.',
    understanding: 'Outcome obsession drains the exact focus needed to earn the outcome. Pour craftsmanship into the next block and release scoreboard noise.',
    strengthAction: 'Pick your single P1 objective and work one clean 50-minute block without checking results or messages.',
  },
  {
    id: 'steadfast_2_56',
    label: 'Steadfast Mind',
    ref: '2.56',
    chapterTag: 'Ch. 2 · Sthitaprajna',
    verse: 'Dukheshv anudvigna-manah sukheshu vigata-sprihah.',
    highlight: 'Unshaken in difficulty, free from craving in praise, anchored beyond attachment, fear, and anger.',
    understanding: 'Real composure is not suppressing feeling; it is refusing to let a bad hour rewrite your standards or an easy win inflate your ego.',
    strengthAction: 'When friction hits today, take three slow exhales, name the controllable fact, and resume your next scheduled step.',
  },
  {
    id: 'warrior_3_30',
    label: 'Inner Warrior',
    ref: '3.30',
    chapterTag: 'Ch. 3 · Karma Yoga',
    verse: 'Mayi sarvani karmani sannyasyadhyatma-chetasa.',
    highlight: 'Offer every duty with a clear mind, free from feverish ego, and step forward into the work.',
    understanding: 'Most procrastination is disguised inner drama. Drop the mental commentary about how hard it feels and execute cleanly like a craftsperson.',
    strengthAction: 'Close every unnecessary tab, silence the phone in another room, and start the task you have been negotiating with.',
  },
  {
    id: 'mastery_6_5',
    label: 'Self-Mastery',
    ref: '6.5',
    chapterTag: 'Ch. 6 · Dhyana Yoga',
    verse: 'Uddhared atmanatmanam natmanam avasadayet.',
    highlight: 'Lift yourself by yourself; do not drag yourself down. The trained mind is your truest ally.',
    understanding: 'Self-respect is built in private promises kept: sleep floor honored, distractions declined, and difficult work begun on time.',
    strengthAction: 'Honor one unglamorous promise today — bedtime, gym compound lifts, or the first 25 minutes of DSA.',
  },
  {
    id: 'fearless_16_1',
    label: 'Fearlessness',
    ref: '16.1',
    chapterTag: 'Ch. 16 · Daivi Sampad',
    verse: 'Abhayam sattva-samshuddhir jnana-yoga-vyavasthitih.',
    highlight: 'Fearlessness, clarity of intent, and steady self-discipline form the bedrock of strength.',
    understanding: 'Courage is rarely loud. It looks like sending the overdue email, tackling the intimidating Tree DP problem, or saying no to campus noise.',
    strengthAction: 'Do the single honest action you have been postponing before the afternoon ends.',
  },
  {
    id: 'equanimity_2_48',
    label: 'Equanimity',
    ref: '2.48',
    chapterTag: 'Ch. 2 · Samatvam',
    verse: 'Yoga-sthah kuru karmani sangam tyaktva dhananjaya.',
    highlight: 'Act from steady poise, letting go of rigid clinging — equanimity itself is yoga.',
    understanding: 'College days derail, meetings slip, and problems surprise you. Balanced poise lets you adapt immediately without losing an entire evening to irritation.',
    strengthAction: 'If a plan shifts today, treat it as neutral data, move one block cleanly, and protect your evening calm.',
  },
];

const DEFAULT_READING_SESSION = {
  title: 'Meditations · Marcus Aurelius',
  minutesToday: 25,
  pageCurrent: 64,
  pageTotal: 192,
  articles: ['Antigravity: Deep Focus Architecture', 'Gita Ch. 2 Practical Notes'],
};

const DEFAULT_SANCTUARY_CARE = {
  cropsWatered: 0,
  animalsFed: 0,
  hearthTended: 0,
  lastWateredAt: null,
  lastFedAt: null,
  lastHearthAt: null,
};

export const SANCTUARY_ZONES = [
  { id: 'overview', label: 'Overview', shortLabel: 'Island' },
  { id: 'house', label: 'Farmhouse', shortLabel: 'House' },
  { id: 'shed', label: 'Animal Barn', shortLabel: 'Barn' },
  { id: 'garden', label: 'Farmland', shortLabel: 'Crops' },
  { id: 'tree', label: 'Great Tree', shortLabel: 'Tree' },
  { id: 'mindset', label: 'Study Pavilion', shortLabel: 'Study' },
];

export const RANK_TITLES = [
  'Initiate',
  'Steady Seeker',
  'Rhythm Keeper',
  'Focus Architect',
  'Pace Guardian',
  'Deep Builder',
  'Calm Strategist',
  'Systems Master',
  'Equilibrium Lead',
  'Zenith Steward',
];

export const PILLARS = [
  {
    id: 'vitality',
    name: 'Health & Vitality',
    shortName: 'Vitality',
    accentDark: '#2EB88A',
    accentLight: '#1E8E68',
    weeklyHoursTarget: 14,
    status: 'protected',
    description: '8h sleep floor, Gym (4x/wk), nightly reading, protected night, family & counselor.',
  },
  {
    id: 'academics',
    name: 'CGPA & DSA',
    shortName: 'Academics',
    accentDark: '#7B8CFF',
    accentLight: '#4F5FD9',
    weeklyHoursTarget: 14,
    status: 'core',
    description: 'Very high CGPA + steady DSA (2-2.5h/day, done by 7:30 PM, COL1101 + NPTEL).',
  },
  {
    id: 'commitments',
    name: 'BSP & Research',
    shortName: 'Commitments',
    accentDark: '#E5A93C',
    accentLight: '#B87D14',
    weeklyHoursTarget: 14,
    status: 'active_sunset',
    description: 'BSP (Mar 31 sunset), Cambridge JBS Remote RA (<=4h/wk), PL Capital & Prof Research (Jan 31 sunset).',
  },
  {
    id: 'philosophy',
    name: 'Philosophy & Dharma',
    shortName: 'Philosophy',
    accentDark: '#D6C7A9',
    accentLight: '#8C7A56',
    weeklyHoursTarget: 3,
    status: 'foundational',
    description: 'Stoicism, Existentialism, Bhagavad Gita / Vedanta, Buddhism, and direct self-inquiry.',
  },
  {
    id: 'ai_fluency',
    name: 'Practical AI Fluency',
    shortName: 'AI Fluency',
    accentDark: '#A58BFF',
    accentLight: '#6F52D9',
    weeklyHoursTarget: 1.5,
    status: 'zero_kpi',
    description: 'Use-case first, conceptual, zero deep backend. 0h formal in Jan; ~1-1.5h/wk micro-reads Feb-May.',
  },
  {
    id: 'joy_social',
    name: 'Debating, Reading & Friends',
    shortName: 'Joy & Social',
    accentDark: '#E07268',
    accentLight: '#C04F45',
    weeklyHoursTarget: 8,
    status: 'balanced',
    description: 'Debating (2x/mo alt weekends), Reading/YouTube (zero KPI), Friends, BSW (social-only), BnC (<=1h/wk).',
  },
];

export const PILLAR_MAP = Object.fromEntries(PILLARS.map((p) => [p.id, p]));

export const CONTEXT_MODES = [
  {
    id: 'normal',
    label: 'Normal',
    shortLabel: 'Normal',
    mainCap: 4,
    vitalityXpMultiplier: 1,
    pausesTags: [],
    description: 'Standard Sem 4 cadence. 3-4 Main Quests, 8h sleep floor, academics done by 7:30 PM.',
  },
  {
    id: 'exam_crunch',
    label: 'Exam Crunch',
    shortLabel: 'Exam',
    mainCap: 3,
    vitalityXpMultiplier: 1,
    pausesTags: ['debating', 'youtube', 'ai_fluency', 'bnc', 'party', 'bsw'],
    description: 'Minor/Major protocol. Zero campus noise, BSP trimmed, sleep floor stays non-negotiable.',
  },
  {
    id: 'travel',
    label: 'Travel / Away',
    shortLabel: 'Travel',
    mainCap: 2,
    vitalityXpMultiplier: 1,
    pausesTags: ['bsp', 'bnc', 'research', 'pl_capital', 'youtube'],
    description: 'Transit or off-campus mode. Protects light essentials and pauses campus commitments.',
  },
  {
    id: 'recovery',
    label: 'Recovery',
    shortLabel: 'Recovery',
    mainCap: 2,
    vitalityXpMultiplier: 1.5,
    pausesTags: ['bsp', 'ai_fluency', 'youtube', 'bnc'],
    description: 'Gentler Streak recovery path. Non-essential noise paused with zero penalty; Vitality earns 1.5x XP.',
  },
];

export const CONTEXT_MODE_MAP = Object.fromEntries(CONTEXT_MODES.map((m) => [m.id, m]));

export const SHIELDS = [
  {
    id: 'protected_night',
    name: 'Protected Night Shield',
    shortName: 'Protected Night',
    subtitle: 'Wed after 5 PM · 100% untouchable',
    description: 'Protects one weeknight every single week with zero guilt and awards +50 Discipline XP.',
    disciplineXP: DISCIPLINE_SHIELD_XP,
    accent: '#2EB88A',
    pausesTags: ['bsp', 'research', 'pl_capital', 'jbs', 'ai_fluency', 'youtube', 'bnc'],
    pausesTiers: [],
  },
  {
    id: 'exam_mode',
    name: 'Exam Mode Shield',
    shortName: 'Exam Mode',
    subtitle: 'Minor / Major exam circuit breaker',
    description: 'Drops Debating, YouTube, AI, BnC & Party to 0h and trims BSP to <=2h while keeping 8h sleep.',
    disciplineXP: DISCIPLINE_SHIELD_XP,
    accent: '#7B8CFF',
    pausesTags: ['debating', 'youtube', 'ai_fluency', 'bnc', 'party'],
    pausesTiers: [],
  },
  {
    id: 'party_recovery',
    name: 'Party Recovery Shield',
    shortName: 'Party Recovery',
    subtitle: '3 AM party -> 11 AM / 8h sleep',
    description: 'Honors guilt-free sleep recovery after a late night and locks in a light morning ramp.',
    disciplineXP: DISCIPLINE_SHIELD_XP,
    accent: '#E07268',
    pausesTags: [],
    pausesTiers: [],
  },
  {
    id: 'rest_reset',
    name: 'Rest / Reset Shield',
    shortName: 'Rest / Reset',
    subtitle: 'Low bandwidth or cognitive overload',
    description: 'Activates the Recovery Path: pauses non-essential quests with zero penalty and boosts Vitality XP.',
    disciplineXP: DISCIPLINE_SHIELD_XP,
    accent: '#E5A93C',
    pausesTags: ['bsp', 'ai_fluency', 'youtube', 'bnc'],
    pausesTiers: [],
  },
];

export const SHIELD_MAP = Object.fromEntries(SHIELDS.map((s) => [s.id, s]));

export const FRICTION_TAGS = [
  { id: 'wrong_slot', label: 'Wrong time slot', advice: 'Move this quest to a higher-energy slot (like Morning LHC Gaps).' },
  { id: 'over_scoped', label: 'Over-scoped', advice: 'Split into a 30-45m starter step so inertia stays low.' },
  { id: 'low_energy', label: 'Low energy', advice: 'Protect the sleep floor and run Vitality before adding load.' },
  { id: 'classes_late', label: 'Classes ran late', advice: 'Keep a 15m buffer around LHC transitions and trim evening spillover.' },
  { id: 'distracted', label: 'Distracted', advice: 'Run a single-focus 25m Opal block with phone out of reach.' },
  { id: 'detour', label: 'Spontaneous detour', advice: 'College detours are part of life; let flex blocks ripple cleanly.' },
];

export const FRICTION_TAG_MAP = Object.fromEntries(FRICTION_TAGS.map((t) => [t.id, t]));

export const TIME_SLOTS = [
  { id: 'morning_lhc', label: 'Morning LHC Gaps', shortLabel: 'LHC Gaps' },
  { id: 'post_gym', label: 'Post-Gym', shortLabel: 'Post-Gym' },
  { id: 'evening', label: 'Evening', shortLabel: 'Evening' },
  { id: 'night', label: 'Night', shortLabel: 'Night' },
  { id: 'weekend', label: 'Weekend', shortLabel: 'Weekend' },
];

export const TIME_SLOT_MAP = Object.fromEntries(TIME_SLOTS.map((t) => [t.id, t]));

export const ENERGY_LEVELS = [
  { id: 'high', label: 'High', capacityBase: 100, legacyEnergy: 'high' },
  { id: 'steady', label: 'Steady', capacityBase: 80, legacyEnergy: 'medium' },
  { id: 'low', label: 'Low', capacityBase: 60, legacyEnergy: 'low' },
  { id: 'depleted', label: 'Depleted', capacityBase: 40, legacyEnergy: 'low' },
];

export const ENERGY_LEVEL_MAP = Object.fromEntries(ENERGY_LEVELS.map((e) => [e.id, e]));

export const STATE_WORDS = [
  {
    id: 'Sharp',
    label: 'Sharp',
    legacyMind: 'calm',
    capacityDelta: 0,
    guidance: 'Clarity is scarce. Assign this window to your hardest analytical problem before campus noise claims the morning.',
  },
  {
    id: 'Composed',
    label: 'Composed',
    legacyMind: 'calm',
    capacityDelta: 0,
    guidance: 'Steady footing. Execute the anchored blocks, honor the 7:30 PM academic cutoff, and leave clean margin.',
  },
  {
    id: 'Restless',
    label: 'Restless',
    legacyMind: 'okay',
    capacityDelta: -10,
    guidance: 'Restlessness is undirected energy. Pick one concrete 25-minute physical or analytical start; motion settles noise.',
  },
  {
    id: 'Stretched',
    label: 'Stretched',
    legacyMind: 'stretched',
    capacityDelta: -20,
    guidance: 'Load exceeds clean margin. Cut one non-essential block deliberately rather than doing four things half-focused.',
  },
  {
    id: 'Heavy',
    label: 'Heavy',
    legacyMind: 'anxious',
    capacityDelta: -30,
    guidance: 'Do not negotiate with weight. Narrow the aperture: separate what is yours to act on today from what belongs outside your control.',
  },
  {
    id: 'Burned Out',
    label: 'Burned Out',
    legacyMind: 'anxious',
    capacityDelta: -40,
    guidance: 'Depletion is a mechanical signal, not a moral failing. Drop to Recovery mode, protect 8h sleep, and reset the base.',
  },
];

export const STATE_WORD_MAP = Object.fromEntries(STATE_WORDS.map((s) => [s.id, s]));

export const PULSE_OPTIONS = {
  sleep: [
    { id: '<6.5h', label: '<6.5h', approxHours: 5.8 },
    { id: '7h', label: '7h', approxHours: 7.0 },
    { id: '8h+', label: '8h+', approxHours: 8.2 },
  ],
  mind: [
    { id: 'calm', label: 'Calm & Clear' },
    { id: 'okay', label: 'Okay' },
    { id: 'stretched', label: 'Stretched' },
    { id: 'anxious', label: 'Anxious / Overwhelmed' },
  ],
  energy: [
    { id: 'high', label: 'High' },
    { id: 'medium', label: 'Medium' },
    { id: 'low', label: 'Low' },
  ],
  energyLevel: ENERGY_LEVELS,
  stateWord: STATE_WORDS,
  stressTag: [
    { id: 'none', label: 'None' },
    { id: 'exams', label: 'Exams' },
    { id: 'sleep_debt', label: 'Sleep debt' },
    { id: 'campus_noise', label: 'Campus noise' },
    { id: 'personal_family', label: 'Personal/Family weight' },
    { id: 'overcommitment', label: 'Overcommitment' },
  ],
};

export const PHILOSOPHY_LENSES = [
  {
    id: 'stoicism',
    name: 'Stoicism',
    shortName: 'Stoicism',
    thinkers: 'Marcus Aurelius · Seneca · Epictetus',
    corePrinciple: 'Dichotomy of control, amor fati, deliberate judgment over impulse.',
    accent: '#D6C7A9',
  },
  {
    id: 'existentialism',
    name: 'Existentialism',
    shortName: 'Existentialism',
    thinkers: 'Viktor Frankl · Sartre · Kierkegaard',
    corePrinciple: 'Radical ownership; meaning is forged through chosen responsibility.',
    accent: '#A58BFF',
  },
  {
    id: 'vedanta_gita',
    name: 'Bhagavad Gita / Vedanta',
    shortName: 'Gita / Vedanta',
    thinkers: 'Karma Yoga · Advaita Vedanta',
    corePrinciple: 'Nishkama Karma — full craftsmanship in action without clinging to outcome.',
    accent: '#E5A93C',
  },
  {
    id: 'buddhism',
    name: 'Buddhism & Mindfulness',
    shortName: 'Buddhism',
    thinkers: 'Vipassana · Thich Nhat Hanh',
    corePrinciple: 'Observing impermanence and mental friction without reactive grasping.',
    accent: '#2EB88A',
  },
  {
    id: 'absurdism',
    name: 'Absurdism',
    shortName: 'Absurdism',
    thinkers: 'Albert Camus',
    corePrinciple: 'Lucidity, revolt, and quiet dignity even when plans collide with chaos.',
    accent: '#E07268',
  },
  {
    id: 'self_inquiry',
    name: 'Self-Inquiry',
    shortName: 'Self-Inquiry',
    thinkers: 'Ramana Maharshi · Krishnamurti',
    corePrinciple: 'Examining ego, ambition, and motive directly without borrowed dogma.',
    accent: '#7B8CFF',
  },
];

export const PHILOSOPHY_LENS_MAP = Object.fromEntries(PHILOSOPHY_LENSES.map((l) => [l.id, l]));

export const STOIC_PROMPTS = [
  {
    id: 'sp_01',
    lens: 'stoicism',
    author: 'Epictetus',
    quote: 'Make the best use of what is in your power, and take the rest as it happens.',
    question: 'Which single annoyance today belonged outside your control, and what opens up when you drop it?',
  },
  {
    id: 'sp_02',
    lens: 'stoicism',
    author: 'Marcus Aurelius',
    quote: 'You have power over your mind — not outside events. Realize this, and you will find strength.',
    question: 'Where did you react to a first impression instead of pausing to inspect the raw fact?',
  },
  {
    id: 'sp_03',
    lens: 'stoicism',
    author: 'Seneca',
    quote: 'We suffer more often in imagination than in reality.',
    question: 'Which unfinished commitment looks heavier in your head than it would after 25 minutes of honest work?',
  },
  {
    id: 'sp_04',
    lens: 'vedanta_gita',
    author: 'Bhagavad Gita 2.47',
    quote: 'You have a right to action alone, never to its fruits.',
    question: 'If you detached from grades, prestige, or applause for 24 hours, how would you approach today\'s craft?',
  },
  {
    id: 'sp_05',
    lens: 'existentialism',
    author: 'Viktor Frankl',
    quote: 'Between stimulus and response there is a space. In that space lies our freedom.',
    question: 'What was one moment today where you widened the gap between impulse and deliberate choice?',
  },
  {
    id: 'sp_06',
    lens: 'existentialism',
    author: 'Jean-Paul Sartre',
    quote: 'We are our choices.',
    question: 'Which 1-2 minor changes today would align your actual calendar with the person you claim to be?',
  },
  {
    id: 'sp_07',
    lens: 'absurdism',
    author: 'Albert Camus',
    quote: 'The struggle itself toward the heights is enough to fill a man\'s heart.',
    question: 'Where can you meet an unpredictable college day with quiet humor instead of rigid irritation?',
  },
  {
    id: 'sp_08',
    lens: 'buddhism',
    author: 'Dhammapada',
    quote: 'Drop by drop is the water pot filled.',
    question: 'What small, unglamorous habit quietly compounded in your favor this week?',
  },
  {
    id: 'sp_09',
    lens: 'self_inquiry',
    author: 'J. Krishnamurti',
    quote: 'It is no measure of health to be well adjusted to a profoundly sick society.',
    question: 'Which expectation on campus are you carrying out of social reflex rather than genuine conviction?',
  },
  {
    id: 'sp_10',
    lens: 'vedanta_gita',
    author: 'Bhagavad Gita 6.5',
    quote: 'Lift yourself by yourself; do not let yourself down. The mind alone is friend or foe.',
    question: 'Was your internal monologue an ally or a heckler today, and what concrete evidence refutes the heckler?',
  },
];

export const STOIC_DECK_CARDS = [
  {
    id: 'dichotomy_of_control',
    index: 1,
    eyebrow: 'CARD 01 / 04 · EPICTETUS',
    title: 'Dichotomy of Control',
    prompt: 'Sort what is strictly in your hands today from what is external noise.',
    fields: ['inMyControl', 'outsideMyControl'],
    quickChips: [
      'Effort & focus blocks',
      'Sleep & gym discipline',
      'My tone & composure',
      'Others\' pace (outside)',
      'Exam curve (outside)',
      'Delayed replies (outside)',
    ],
  },
  {
    id: 'minor_changes',
    index: 2,
    eyebrow: 'CARD 02 / 04 · COMPOUNDING',
    title: 'Today\'s 1-2 Minor Changes',
    prompt: 'Pick 1 or 2 tiny behavioral adjustments that go a long way over a semester.',
    fields: ['changeOne', 'changeTwo'],
    quickChips: [
      'Phone in bag during LHC gaps',
      'Start DSA before checking chats',
      'Close laptop at 7:30 PM',
      '15m post-lunch walk',
      'Write 5 lines before sleep',
    ],
  },
  {
    id: 'friction_check',
    index: 3,
    eyebrow: 'CARD 03 / 04 · DIAGNOSTIC',
    title: 'Friction Check',
    prompt: 'Name the biggest drag on momentum today and one structural counter-move.',
    fields: ['frictionSource', 'counterMove'],
    quickChips: [
      'Split-focus campus gaps',
      'Over-scoped task',
      'Late sleep drift',
      'Notification loops',
      'Unclear first step',
    ],
  },
  {
    id: 'philosophy_lens',
    index: 4,
    eyebrow: 'CARD 04 / 04 · DHARMA',
    title: 'Philosophy Lens',
    prompt: 'Choose the philosophical anchor that sharpens your conduct today.',
    fields: ['lensId', 'takeaway'],
    quickChips: PHILOSOPHY_LENSES.map((l) => l.shortName),
  },
];

export const STOIC_CIRCUIT_BREAKER = {
  totalSeconds: 60,
  title: '60-Second Stoic Circuit Breaker',
  subtitle: 'Downshift physiology, separate control, commit to one physical move.',
  phases: [
    {
      id: 'physiological_reset',
      startSec: 0,
      endSec: 20,
      durationSec: 20,
      label: '01 · Physiological Sigh',
      instruction: 'Two sharp nasal inhales (full + top-off), then one long, unhurried exhale. Repeat 3 times. Drop your shoulders.',
    },
    {
      id: 'dichotomy_sort',
      startSec: 20,
      endSec: 40,
      durationSec: 20,
      label: '02 · Dichotomy of Control',
      instruction: 'Name the pressure cleanly. Release what is outside your power (results, others, yesterday). Claim only the next 15 minutes.',
    },
    {
      id: 'smallest_action',
      startSec: 40,
      endSec: 60,
      durationSec: 20,
      label: '03 · One Physical Next Move',
      instruction: 'Commit to one zero-ego concrete action right now. No grand restructuring while heated.',
      suggestedActions: [
        'Drink a full glass of water and step into sunlight for 3 minutes',
        'Open exactly 1 DSA problem and write the brute-force outline',
        'Put phone in another room and start a 25m Opal block',
        'Text one honest boundary or defer 1 non-essential item',
      ],
    },
  ],
};

export const WELLBEING_AUTO_PAUSE_TAGS = ['bsp', 'ai_fluency', 'youtube', 'bnc'];

export const QUEST_TIER_META = {
  vitality: { label: 'Vitality Quests', defaultXP: 60, subtitle: 'Self-care earns top XP' },
  main: { label: 'Main Quests', defaultXP: 75, subtitle: 'Capped to prevent burnout' },
  side: { label: 'Side Quests', defaultXP: 25, subtitle: 'Optional · zero penalty' },
};

export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_LABELS = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

export const GUARDRAIL_PORTFOLIO = [
  { group: 'Protect #1', color: '#2EB88A', items: ['8h Sleep Floor', 'Gym 4x/wk', 'Nightly Reading 25-30m', 'Family & Counselor', 'Sunday Reset'] },
  { group: 'Core Sem 4', color: '#7B8CFF', items: ['Very High CGPA + steady DSA (2-2.5h/day)', 'Academics done by 7:30 PM'] },
  { group: 'Philosophy & Dharma', color: '#D6C7A9', items: ['Daily Bear brain-dump & 1-2 minor changes', 'Stoicism, Existentialism, Gita / Vedanta inquiry'] },
  { group: 'Minimal / Social-Only', color: '#E07268', items: ['BSW: pure social fun (0h admin/politics)', 'BnC: <=1h/wk (zero politics; drop if noisy)'] },
  { group: 'Zero-KPI Curiosity', color: '#A58BFF', items: ['Practical AI Fluency (0h formal Jan; ~1-1.5h/wk Feb+)', 'Faceless YouTube (~2x/mo Week-B Sats)'] },
  { group: 'Paused / Out', color: '#64748B', items: ['Campus Politics (OUT)', 'Agency / Client Chasing (PAUSED)', 'Deep Backend Infra R&D (PAUSED)'] },
];

export const SEASON_TEMPLATE = [
  {
    id: 'arc_vac_frontload',
    title: 'Vacation Front-Load',
    range: 'Dec 24 - Jan 1',
    startDate: '2026-12-24',
    endDate: '2027-01-01',
    status: 'active',
    focus: 'Calm 6h/day Mon-Sat (Sun OFF): PL Capital 12h, Prof Research 9h, DSA 9h, BSP head-start + Prof Mailing 6h.',
    pillars: ['commitments', 'academics', 'vitality', 'philosophy'],
  },
  {
    id: 'arc_jan_bridge',
    title: 'Jan Sunset Bridge',
    range: 'Jan 2 - Jan 31',
    startDate: '2027-01-02',
    endDate: '2027-01-31',
    status: 'upcoming',
    focus: 'Close PL Capital & Prof Research cleanly by Jan 31. Keep Wed protected, Cambridge JBS <=4h/wk, 0h extras.',
    pillars: ['commitments', 'academics', 'vitality'],
  },
  {
    id: 'arc_bsp_jbs',
    title: 'BSP + JBS Sprint',
    range: 'Feb 1 - Mar 31',
    startDate: '2027-02-01',
    endDate: '2027-03-31',
    status: 'upcoming',
    focus: 'PL Capital & Prof Research gone (~10h/wk freed). Run BSP (~8-10h/wk) to Mar 31 sunset alongside JBS (<=4h/wk).',
    pillars: ['commitments', 'academics', 'ai_fluency', 'joy_social'],
  },
  {
    id: 'arc_clean_majors',
    title: 'Clean Majors Runway',
    range: 'Apr 1 - May 15',
    startDate: '2027-04-01',
    endDate: '2027-05-15',
    status: 'upcoming',
    focus: 'BSP done (~8-10h/wk freed before Majors). Calm runway for CGPA, DSA, JBS, non-exam Debating & reading.',
    pillars: ['academics', 'vitality', 'philosophy', 'joy_social'],
  },
  {
    id: 'arc_summer_sandbox',
    title: 'Summer Sandbox',
    range: 'May 16 - Jul 31',
    startDate: '2027-05-16',
    endDate: '2027-07-31',
    status: 'upcoming',
    focus: 'Single-focus funded research internship + Practical AI Colab Ultra sandbox + deep recovery.',
    pillars: ['ai_fluency', 'vitality', 'philosophy', 'joy_social'],
  },
];

/* --------------------------------------------------------------------------
 * Pure Date, Time & Math Helpers
 * -------------------------------------------------------------------------- */

export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

export function uid(prefix = 'q') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isValidISO(str) {
  return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
}

export function isValidTimeHHMM(str) {
  return typeof str === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(str);
}

export function timeToMinutes(hhmm) {
  if (!isValidTimeHHMM(hhmm)) return 0;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const wrapped = ((Math.round(Number(totalMinutes) || 0) % 1440) + 1440) % 1440;
  const h = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const m = String(wrapped % 60).padStart(2, '0');
  return `${h}:${m}`;
}

export function parseISODate(iso) {
  if (!isValidISO(iso)) return new Date(2026, 11, 24);
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO(refDate = new Date()) {
  if (typeof refDate === 'string' && isValidISO(refDate)) return refDate;
  return formatISODate(refDate instanceof Date ? refDate : new Date());
}

export function addDaysISO(iso, deltaDays) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + Number(deltaDays || 0));
  return formatISODate(d);
}

export function daysBetweenISO(fromISO, toISO) {
  const a = parseISODate(fromISO);
  const b = parseISODate(toISO);
  const diffMs = b.getTime() - a.getTime();
  return Math.round(diffMs / 86400000);
}

export function getDayKeyFromISO(iso) {
  const d = parseISODate(iso);
  const jsDay = d.getDay(); // 0=Sun..6=Sat
  const map = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[jsDay];
}

export function formatShortDate(iso) {
  if (!isValidISO(iso)) return '';
  const d = parseISODate(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekdayDate(iso) {
  if (!isValidISO(iso)) return '';
  const d = parseISODate(iso);
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export function levelFromXP(xp, step = 400) {
  const safe = Math.max(0, Math.round(Number(xp) || 0));
  return Math.floor(safe / step) + 1;
}

export function pillarLevelFromXP(xp) {
  return levelFromXP(xp, 250);
}

export function rankTitleForLevel(level) {
  const idx = Math.max(0, Math.min(RANK_TITLES.length - 1, (Number(level) || 1) - 1));
  return RANK_TITLES[idx];
}

export function xpProgressInLevel(xp, step = 400) {
  const safe = Math.max(0, Math.round(Number(xp) || 0));
  const current = safe % step;
  return { current, target: step, pct: Math.min(100, Math.round((current / step) * 100)) };
}

export function shiftTimeString(hhmm, deltaMinutes) {
  if (typeof hhmm !== 'string' || !/^\d{2}:\d{2}$/.test(hhmm)) return hhmm;
  const [h, m] = hhmm.split(':').map(Number);
  const total = ((h * 60 + m + Number(deltaMinutes || 0)) % 1440 + 1440) % 1440;
  const nh = String(Math.floor(total / 60)).padStart(2, '0');
  const nm = String(total % 60).padStart(2, '0');
  return `${nh}:${nm}`;
}

export function inferTimeSlotFromStartTime(hhmm) {
  if (!isValidTimeHHMM(hhmm)) return 'morning_lhc';
  const mins = timeToMinutes(hhmm);
  if (mins < 13 * 60) return 'morning_lhc';
  if (mins < 18 * 60) return 'post_gym';
  if (mins < 21 * 60 + 30) return 'evening';
  return 'night';
}

export function buildShortcutUrl(shortcutName, inputText = '') {
  const encodedName = encodeURIComponent(String(shortcutName || 'QuestOS-Focus-Start'));
  if (!inputText) {
    return `shortcuts://run-shortcut?name=${encodedName}`;
  }
  return `shortcuts://run-shortcut?name=${encodedName}&input=text&text=${encodeURIComponent(String(inputText))}`;
}

export function getDailyPhilosophyPrompt(refDate = DEFAULT_REF_DATE) {
  const iso = todayISO(refDate);
  const seedNum = Math.abs(daysBetweenISO('2026-01-01', iso));
  return STOIC_PROMPTS[seedNum % STOIC_PROMPTS.length];
}

/* --------------------------------------------------------------------------
 * Schedule Template (Anchored vs Flex)
 * -------------------------------------------------------------------------- */

function makeWeekdaySlots(extraEvening) {
  return [
    { id: uid('sl'), start: '07:45', end: '08:45', title: 'Slow Morning & Breakfast', pillar: 'vitality', kind: 'life', protected: true, anchored: true },
    { id: uid('sl'), start: '09:00', end: '11:00', title: 'Morning Lecture Block (LHC)', pillar: 'academics', kind: 'class', protected: false, anchored: true },
    { id: uid('sl'), start: '12:00', end: '13:30', title: 'COL1101 / Core Lecture & Lab', pillar: 'academics', kind: 'class', protected: false, anchored: true },
    { id: uid('sl'), start: '14:30', end: '16:00', title: 'Flex Deep Work (DSA / Research)', pillar: 'academics', kind: 'study', protected: false, anchored: false },
    { id: uid('sl'), start: '17:00', end: '18:20', title: 'Gym / Mobility / Decompress', pillar: 'vitality', kind: 'vitality', protected: true, anchored: false },
    { id: uid('sl'), start: '18:30', end: '19:30', title: 'Study Top-Up (Done by 7:30 PM)', pillar: 'academics', kind: 'study', protected: false, anchored: false },
    { id: uid('sl'), start: '19:30', end: '21:00', title: 'Dinner + Friends + Family Call', pillar: 'vitality', kind: 'life', protected: true, anchored: false },
    extraEvening,
    { id: uid('sl'), start: '22:40', end: '23:35', title: 'Bear Brain Dump + Philosophy Reading (25m)', pillar: 'philosophy', kind: 'vitality', protected: true, anchored: false },
    { id: uid('sl'), start: '23:45', end: '07:45', title: 'Sleep Floor (8.0h)', pillar: 'vitality', kind: 'sleep', protected: true, anchored: true },
  ];
}

export function createDefaultScheduleTemplate() {
  const buildWeekdays = () => ({
    mon: makeWeekdaySlots({ id: uid('sl'), start: '21:00', end: '22:30', title: 'BSP / PL Capital Wrap-Up', pillar: 'commitments', kind: 'focus', protected: false, anchored: false }),
    tue: makeWeekdaySlots({ id: uid('sl'), start: '21:00', end: '22:30', title: 'Cambridge JBS RA (<=4h/wk)', pillar: 'commitments', kind: 'focus', protected: false, anchored: false }),
    wed: makeWeekdaySlots({ id: uid('sl'), start: '21:00', end: '22:30', title: 'Protected Night · 100% OFF', pillar: 'vitality', kind: 'protected', protected: true, anchored: true }),
    thu: makeWeekdaySlots({ id: uid('sl'), start: '21:00', end: '22:30', title: 'BSP / Prof Research Wrap-Up', pillar: 'commitments', kind: 'focus', protected: false, anchored: false }),
  });

  const weekA = {
    ...buildWeekdays(),
    fri: makeWeekdaySlots({ id: uid('sl'), start: '21:00', end: '22:30', title: 'Early Chill (Pre-Debate Comp)', pillar: 'joy_social', kind: 'life', protected: true, anchored: false }),
    sat: [
      { id: uid('sl'), start: '08:00', end: '09:00', title: 'Morning Fuel & Prep', pillar: 'vitality', kind: 'life', protected: true, anchored: true },
      { id: uid('sl'), start: '09:00', end: '18:00', title: 'Debating Competition (Week A)', pillar: 'joy_social', kind: 'event', protected: false, anchored: true },
      { id: uid('sl'), start: '19:00', end: '22:30', title: 'Friends Dinner & Unwind', pillar: 'joy_social', kind: 'life', protected: true, anchored: false },
      { id: uid('sl'), start: '23:15', end: '07:45', title: 'Sleep Floor (8.0h)', pillar: 'vitality', kind: 'sleep', protected: true, anchored: true },
    ],
    sun: [
      { id: uid('sl'), start: '08:30', end: '09:30', title: 'Calm Breakfast', pillar: 'vitality', kind: 'life', protected: true, anchored: true },
      { id: uid('sl'), start: '09:30', end: '18:00', title: 'Debating Comp · Finals & Adjudication', pillar: 'joy_social', kind: 'event', protected: false, anchored: true },
      { id: uid('sl'), start: '19:30', end: '22:30', title: 'Quiet Wind-Down & Weekly Arc Review', pillar: 'philosophy', kind: 'life', protected: true, anchored: false },
      { id: uid('sl'), start: '23:30', end: '07:45', title: 'Sleep Floor (8.0h)', pillar: 'vitality', kind: 'sleep', protected: true, anchored: true },
    ],
  };

  const weekB = {
    ...buildWeekdays(),
    fri: makeWeekdaySlots({ id: uid('sl'), start: '21:00', end: '03:00', title: 'Friends / Party Night (till 3 AM)', pillar: 'joy_social', kind: 'social', protected: true, anchored: false }),
    sat: [
      { id: uid('sl'), start: '03:00', end: '11:00', title: 'Guilt-Free Recovery Sleep (8.0h)', pillar: 'vitality', kind: 'sleep', protected: true, anchored: true },
      { id: uid('sl'), start: '11:30', end: '16:00', title: 'BSP (till Mar 31) / JBS Buffer (4.5h)', pillar: 'commitments', kind: 'focus', protected: false, anchored: false },
      { id: uid('sl'), start: '16:30', end: '18:00', title: 'Gym / Mobility', pillar: 'vitality', kind: 'vitality', protected: true, anchored: false },
      { id: uid('sl'), start: '18:30', end: '21:00', title: 'Faceless YouTube / AI Mini-Lab (Zero KPI)', pillar: 'ai_fluency', kind: 'curiosity', protected: false, anchored: false },
      { id: uid('sl'), start: '23:45', end: '07:45', title: 'Sleep Floor (8.0h)', pillar: 'vitality', kind: 'sleep', protected: true, anchored: true },
    ],
    sun: [
      { id: uid('sl'), start: '08:30', end: '18:30', title: 'Full Sunday Reset (Family, Piano, Rest)', pillar: 'vitality', kind: 'protected', protected: true, anchored: true },
      { id: uid('sl'), start: '19:30', end: '21:00', title: 'Optional Light Reading / BSW Hangout', pillar: 'joy_social', kind: 'life', protected: true, anchored: false },
      { id: uid('sl'), start: '22:45', end: '23:30', title: 'QuestOS Nightly Sync & Monday Prep', pillar: 'philosophy', kind: 'vitality', protected: true, anchored: false },
      { id: uid('sl'), start: '23:30', end: '07:45', title: 'Sleep Floor (8.0h)', pillar: 'vitality', kind: 'sleep', protected: true, anchored: true },
    ],
  };

  return { weekA, weekB };
}

/* --------------------------------------------------------------------------
 * Object Builders (Quests, Events, Journal Entries, Pulse Normalization)
 * -------------------------------------------------------------------------- */

function normalizePriority(priority) {
  const p = String(priority || '').toLowerCase().trim();
  return QUEST_PRIORITIES.includes(p) ? p : 'p2';
}

function makeObjective(raw = {}) {
  return {
    id: raw.id || uid('obj'),
    title: String(raw.title || '').trim(),
    done: Boolean(raw.done),
    deadline: isValidISO(raw.deadline) ? raw.deadline : null,
  };
}

function normalizeReadingSession(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const pageTotal = Math.max(1, Math.round(Number(src.pageTotal) || DEFAULT_READING_SESSION.pageTotal));
  const rawCurrent = Number.isFinite(Number(src.pageCurrent))
    ? Number(src.pageCurrent)
    : DEFAULT_READING_SESSION.pageCurrent;
  const pageCurrent = Math.max(0, Math.min(pageTotal, Math.round(rawCurrent)));
  const minutesToday = Number.isFinite(Number(src.minutesToday))
    ? Math.max(0, Math.round(Number(src.minutesToday)))
    : DEFAULT_READING_SESSION.minutesToday;
  const rawArticles = Array.isArray(src.articles) ? src.articles : DEFAULT_READING_SESSION.articles;
  const articles = Array.from(new Set(rawArticles.map((a) => String(a || '').trim()).filter(Boolean)));
  return {
    title: String(src.title || '').trim() || DEFAULT_READING_SESSION.title,
    minutesToday,
    pageCurrent,
    pageTotal,
    articles,
  };
}

function normalizeSanctuaryCare(raw = {}) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const toCount = (v) => Math.max(0, Math.round(Number(v) || 0));
  const toTs = (v) => (typeof v === 'string' && v.trim() ? v.trim() : null);
  return {
    cropsWatered: toCount(src.cropsWatered),
    animalsFed: toCount(src.animalsFed),
    hearthTended: toCount(src.hearthTended),
    lastWateredAt: toTs(src.lastWateredAt),
    lastFedAt: toTs(src.lastFedAt),
    lastHearthAt: toTs(src.lastHearthAt),
  };
}

function makeQuest({
  id,
  title,
  tier,
  pillar,
  xp,
  timeSlot = 'evening',
  scheduledStart = null,
  durationMin = 45,
  completed = false,
  completedAt = null,
  tags = [],
  milestoneId = null,
  nonEssential = false,
  slipped = false,
  frictionTag = null,
  slipNote = '',
  pausedByWellbeing = false,
  pausedByShield = null,
  pausedByMode = null,
  note = '',
  priority = 'p2',
  objectives = [],
}) {
  return {
    id: id || uid('q'),
    title: String(title || '').trim(),
    tier: QUEST_TIER_META[tier] ? tier : 'main',
    pillar: PILLAR_MAP[pillar] ? pillar : 'vitality',
    xp: Math.max(5, Math.round(Number(xp) || QUEST_TIER_META[tier]?.defaultXP || 50)),
    timeSlot: TIME_SLOT_MAP[timeSlot] ? timeSlot : 'evening',
    scheduledStart: isValidTimeHHMM(scheduledStart) ? scheduledStart : null,
    durationMin: Math.max(5, Math.round(Number(durationMin) || 30)),
    completed: Boolean(completed),
    completedAt: completed ? (completedAt || '2026-12-23T21:00:00.000Z') : null,
    tags: Array.isArray(tags) ? tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean) : [],
    milestoneId: milestoneId || null,
    nonEssential: Boolean(nonEssential),
    slipped: Boolean(slipped),
    frictionTag: frictionTag && FRICTION_TAG_MAP[frictionTag] ? frictionTag : null,
    slipNote: String(slipNote || ''),
    pausedByWellbeing: Boolean(pausedByWellbeing),
    pausedByShield: pausedByShield && SHIELD_MAP[pausedByShield] ? pausedByShield : null,
    pausedByMode: pausedByMode && CONTEXT_MODE_MAP[pausedByMode] ? pausedByMode : null,
    note: String(note || ''),
    priority: normalizePriority(priority),
    objectives: Array.isArray(objectives)
      ? objectives.map((o) => makeObjective(o)).filter((o) => o.title)
      : [],
  };
}

function makeCalendarEvent(raw = {}) {
  const date = isValidISO(raw.date) ? raw.date : DEFAULT_REF_DATE;
  const startTime = isValidTimeHHMM(raw.startTime) ? raw.startTime : '10:00';
  const durationMin = Math.max(10, Math.min(720, Math.round(Number(raw.durationMin) || 60)));
  const endTime = isValidTimeHHMM(raw.endTime) ? raw.endTime : minutesToTime(timeToMinutes(startTime) + durationMin);
  return {
    id: raw.id || uid('ev'),
    title: String(raw.title || 'Untitled Event').trim(),
    date,
    startTime,
    endTime,
    durationMin,
    pillar: PILLAR_MAP[raw.pillar] ? raw.pillar : 'academics',
    anchored: raw.anchored !== undefined ? Boolean(raw.anchored) : true,
    kind: String(raw.kind || (raw.anchored === false ? 'flex' : 'class')),
    remindDaysBefore: Math.max(0, Math.min(30, Math.round(Number(raw.remindDaysBefore) || 0))),
    reminderDismissed: Boolean(raw.reminderDismissed),
    location: String(raw.location || '').trim(),
    note: String(raw.note || '').trim(),
    source: String(raw.source || 'manual'),
  };
}

function makeJournalEntry(raw = {}, fallbackDate = DEFAULT_REF_DATE) {
  const date = isValidISO(raw.date) ? raw.date : fallbackDate;
  const nowISO = `${date}T22:45:00.000Z`;
  const minorChanges = Array.isArray(raw.minorChanges)
    ? raw.minorChanges.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 4)
    : [];
  const philosophyLenses = Array.isArray(raw.philosophyLenses)
    ? raw.philosophyLenses.filter((id) => Boolean(PHILOSOPHY_LENS_MAP[id]))
    : [];
  return {
    id: raw.id || uid('jr'),
    date,
    title: String(raw.title || `Daily Dump · ${formatShortDate(date)}`).trim(),
    body: String(raw.body || '').trim(),
    minorChanges,
    whatBotheredMe: String(raw.whatBotheredMe || '').trim(),
    inMyControl: String(raw.inMyControl || '').trim(),
    outsideMyControl: String(raw.outsideMyControl || '').trim(),
    philosophyLenses,
    syncedToGDocsAt: raw.syncedToGDocsAt || null,
    gdocUrl: raw.gdocUrl || null,
    createdAt: raw.createdAt || nowISO,
    updatedAt: raw.updatedAt || nowISO,
  };
}

function normalizePulse(rawPulse = {}) {
  const sleep = PULSE_OPTIONS.sleep.some((o) => o.id === rawPulse.sleep) ? rawPulse.sleep : '7h';
  const sleepMeta = PULSE_OPTIONS.sleep.find((o) => o.id === sleep);

  // Sync v2 energyLevel <-> v1 energy
  let energyLevel = ENERGY_LEVEL_MAP[rawPulse.energyLevel] ? rawPulse.energyLevel : null;
  let energy = PULSE_OPTIONS.energy.some((o) => o.id === rawPulse.energy) ? rawPulse.energy : null;
  if (!energyLevel) {
    energyLevel = energy === 'high' ? 'high' : energy === 'low' ? 'low' : 'steady';
  }
  if (!energy) {
    energy = ENERGY_LEVEL_MAP[energyLevel]?.legacyEnergy || 'medium';
  }

  // Sync v2 stateWord <-> v1 mind
  let stateWord = STATE_WORD_MAP[rawPulse.stateWord] ? rawPulse.stateWord : null;
  let mind = PULSE_OPTIONS.mind.some((o) => o.id === rawPulse.mind) ? rawPulse.mind : null;
  if (!stateWord) {
    if (mind === 'calm') stateWord = 'Composed';
    else if (mind === 'stretched') stateWord = 'Stretched';
    else if (mind === 'anxious') stateWord = 'Heavy';
    else stateWord = 'Restless';
  }
  if (!mind) {
    mind = STATE_WORD_MAP[stateWord]?.legacyMind || 'okay';
  }

  const stressTag = PULSE_OPTIONS.stressTag.some((o) => o.id === rawPulse.stressTag) ? rawPulse.stressTag : 'none';
  const sleepHours = Number.isFinite(Number(rawPulse.sleepHours))
    ? Math.max(2, Math.min(14, Number(rawPulse.sleepHours)))
    : sleepMeta.approxHours;

  return { sleep, sleepHours, mind, energy, energyLevel, stateWord, stressTag };
}

/* --------------------------------------------------------------------------
 * Seed State Generator (with 90 Days of Realistic Trailing Heatmap History)
 * -------------------------------------------------------------------------- */

function generateTrailingHistoryLogs(today, recentMap) {
  const logs = {};
  // Deterministic pseudo-random pattern for days -89 .. -7 so HabitKit 90d OLED heatmap looks real & reproducible
  for (let offset = -89; offset <= -7; offset += 1) {
    const iso = addDaysISO(today, offset);
    if (recentMap[iso]) continue;
    const dayIdx = offset + 90; // 1..83
    const dayKey = getDayKeyFromISO(iso);
    const hash = ((dayIdx * 37 + 13) * 17) % 100;

    // Realistic rest/off days (~12% of days) so heatmap shows organic rhythm, never fake 100% wall
    if (hash < 11 && dayKey !== 'wed') {
      logs[iso] = {
        date: iso,
        pulse: normalizePulse({ sleep: '7h', mind: 'okay', energy: 'low', energyLevel: 'low', stateWord: 'Restless' }),
        activeShield: null,
        shieldRewarded: false,
        shutdownDone: false,
        note: 'Light unscheduled day.',
        stoicDeck: {},
        detours: [],
        intercepts: [],
        quests: [
          makeQuest({ id: `h${dayIdx}_v1`, title: '8h Sleep Floor', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 420, completed: false, tags: ['sleep'] }),
        ],
      };
      continue;
    }

    const isWed = dayKey === 'wed';
    const isSun = dayKey === 'sun';
    const strongDay = hash >= 42;
    const sleepBucket = hash % 11 === 0 ? '<6.5h' : hash % 3 === 0 ? '7h' : '8h+';
    const energyLevel = sleepBucket === '<6.5h' ? 'low' : strongDay ? 'high' : 'steady';
    const stateWord = sleepBucket === '<6.5h' ? 'Stretched' : strongDay ? 'Sharp' : 'Composed';
    const quests = [
      makeQuest({
        id: `h${dayIdx}_v1`,
        title: '8h Sleep Floor',
        tier: 'vitality',
        pillar: 'vitality',
        xp: 60,
        timeSlot: 'night',
        durationMin: 480,
        completed: sleepBucket !== '<6.5h',
        tags: ['sleep'],
      }),
      makeQuest({
        id: `h${dayIdx}_m1`,
        title: isSun ? 'Sunday Reset & Reading' : 'COL1101 / DSA Practice Block',
        tier: isSun ? 'vitality' : 'main',
        pillar: isSun ? 'vitality' : 'academics',
        xp: isSun ? 60 : 75,
        timeSlot: isSun ? 'weekend' : 'morning_lhc',
        durationMin: 75,
        completed: hash >= 20,
        tags: isSun ? ['reading'] : ['dsa'],
      }),
    ];

    if (!isSun) {
      quests.push(
        makeQuest({
          id: `h${dayIdx}_m2`,
          title: dayIdx % 2 === 0 ? 'PL Capital / Prof Research Block' : 'BSP Editorial & Prep',
          tier: 'main',
          pillar: 'commitments',
          xp: 75,
          timeSlot: 'evening',
          durationMin: 60,
          completed: strongDay,
          slipped: !strongDay && hash % 4 === 0,
          frictionTag: !strongDay && hash % 4 === 0 ? 'wrong_slot' : null,
          tags: [dayIdx % 2 === 0 ? 'research' : 'bsp'],
        })
      );
    }

    if (dayIdx % 3 === 0) {
      quests.push(
        makeQuest({
          id: `h${dayIdx}_p1`,
          title: 'Evening Stoic & Gita Reflection (20m)',
          tier: 'side',
          pillar: 'philosophy',
          xp: 35,
          timeSlot: 'night',
          durationMin: 20,
          completed: hash >= 30,
          tags: ['philosophy', 'journal'],
        })
      );
    }

    logs[iso] = {
      date: iso,
      pulse: normalizePulse({ sleep: sleepBucket, energyLevel, stateWord }),
      activeShield: isWed ? 'protected_night' : null,
      shieldRewarded: isWed,
      shutdownDone: strongDay,
      note: isWed ? 'Protected Wednesday night honored.' : '',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests,
    };
  }
  return logs;
}

export function createSeedState(refDate = DEFAULT_REF_DATE) {
  const today = todayISO(refDate);
  const d = (offset) => addDaysISO(today, offset);

  const pillars = {};
  const seedPillarXP = {
    vitality: 560,
    academics: 480,
    commitments: 360,
    philosophy: 290,
    ai_fluency: 140,
    joy_social: 310,
  };
  for (const p of PILLARS) {
    const xp = seedPillarXP[p.id] || 0;
    const lvl = pillarLevelFromXP(xp);
    pillars[p.id] = {
      ...p,
      xp,
      level: lvl,
      rankTitle: rankTitleForLevel(lvl),
    };
  }

  const totalXP = Object.values(seedPillarXP).reduce((a, b) => a + b, 0) + 150;
  const level = levelFromXP(totalXP);

  const sunsets = [
    {
      id: 'sun_pl_capital',
      title: 'PL Capital',
      date: '2027-01-31',
      pillar: 'commitments',
      progressPct: 45,
      note: 'Asset management wrap-up & clean handoff before Feb 1 relief.',
    },
    {
      id: 'sun_prof_research',
      title: 'Prof Research',
      date: '2027-01-31',
      pillar: 'commitments',
      progressPct: 50,
      note: 'Research deliverable & Jan outreach batch completed cleanly.',
    },
    {
      id: 'sun_bsp',
      title: 'BSP',
      date: '2027-03-31',
      pillar: 'commitments',
      progressPct: 20,
      note: '#1 campus priority (~8-10h/wk). Frees 8-10h/wk right before Majors.',
    },
  ];

  const monthlyArcs = deepClone(SEASON_TEMPLATE);

  const weeklyMilestones = [
    { id: 'ms_pl', arcId: 'arc_vac_frontload', pillar: 'commitments', title: 'PL Capital Front-Load (12h)', target: 12, current: 4, unit: 'h' },
    { id: 'ms_prof', arcId: 'arc_vac_frontload', pillar: 'commitments', title: 'Prof Research Front-Load (9h)', target: 9, current: 3, unit: 'h' },
    { id: 'ms_dsa', arcId: 'arc_vac_frontload', pillar: 'academics', title: 'CGPA & DSA Steady Blocks (9h)', target: 9, current: 4.5, unit: 'h' },
    { id: 'ms_bsp_mail', arcId: 'arc_vac_frontload', pillar: 'commitments', title: 'BSP Head-Start + Prof Mailing (6h)', target: 6, current: 2, unit: 'h' },
    { id: 'ms_jbs', arcId: 'arc_jan_bridge', pillar: 'commitments', title: 'Cambridge JBS Remote RA (<=4h/wk)', target: 4, current: 1.5, unit: 'h' },
    { id: 'ms_philosophy', arcId: 'arc_vac_frontload', pillar: 'philosophy', title: 'Evening Bear Dumps & Stoic Inquiry (5x/wk)', target: 5, current: 3, unit: 'entries' },
    { id: 'ms_vitality', arcId: 'arc_vac_frontload', pillar: 'vitality', title: 'Gym Sessions (4x/wk) & 8h Sleep', target: 4, current: 2, unit: 'sessions' },
    { id: 'ms_social', arcId: 'arc_vac_frontload', pillar: 'joy_social', title: 'BSW Social-Only + Reading (0h admin)', target: 3, current: 2, unit: 'blocks' },
  ];

  const recentLogs = {
    [d(-6)]: {
      date: d(-6),
      pulse: normalizePulse({ sleep: '8h+', mind: 'calm', energy: 'high', energyLevel: 'high', stateWord: 'Sharp', stressTag: 'none' }),
      activeShield: null,
      shieldRewarded: false,
      shutdownDone: true,
      note: 'Strong balanced day; closed laptop by 7:40 PM.',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 'h6_v1', title: '8h Sleep Floor', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 480, completed: true, tags: ['sleep'] }),
        makeQuest({ id: 'h6_v2', title: 'Gym Session (Push)', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'post_gym', durationMin: 60, completed: true, tags: ['gym'] }),
        makeQuest({ id: 'h6_m1', title: 'COL1101 Trees Revision', tier: 'main', pillar: 'academics', xp: 75, timeSlot: 'morning_lhc', durationMin: 90, completed: true, tags: ['dsa'] }),
        makeQuest({ id: 'h6_m2', title: 'PL Capital Model Polish', tier: 'main', pillar: 'commitments', xp: 85, timeSlot: 'evening', durationMin: 90, completed: true, tags: ['pl_capital'] }),
      ],
    },
    [d(-5)]: {
      date: d(-5),
      pulse: normalizePulse({ sleep: '7h', mind: 'okay', energy: 'medium', energyLevel: 'steady', stateWord: 'Restless', stressTag: 'none' }),
      activeShield: null,
      shieldRewarded: false,
      shutdownDone: true,
      note: 'Evening block drifted slightly; moved deep work earlier.',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 'h5_v1', title: '8h Sleep Floor', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 420, completed: true, tags: ['sleep'] }),
        makeQuest({ id: 'h5_v2', title: 'Seneca Letters Reading (25m)', tier: 'vitality', pillar: 'philosophy', xp: 60, timeSlot: 'night', durationMin: 25, completed: true, tags: ['reading', 'philosophy'] }),
        makeQuest({ id: 'h5_m1', title: 'DSA Graph Traversals', tier: 'main', pillar: 'academics', xp: 75, timeSlot: 'morning_lhc', durationMin: 75, completed: true, tags: ['dsa'] }),
        makeQuest({ id: 'h5_m2', title: 'Prof Research Literature Notes', tier: 'main', pillar: 'commitments', xp: 75, timeSlot: 'evening', durationMin: 90, completed: false, slipped: true, frictionTag: 'wrong_slot', slipNote: 'Too sleepy after dinner', tags: ['research'] }),
        makeQuest({ id: 'h5_s1', title: 'Practical AI Micro-Read', tier: 'side', pillar: 'ai_fluency', xp: 25, timeSlot: 'night', durationMin: 15, completed: true, nonEssential: true, tags: ['ai_fluency'] }),
      ],
    },
    [d(-4)]: {
      date: d(-4),
      pulse: normalizePulse({ sleep: '8h+', mind: 'calm', energy: 'high', energyLevel: 'high', stateWord: 'Composed', stressTag: 'none' }),
      activeShield: null,
      shieldRewarded: false,
      shutdownDone: true,
      note: 'Relaxed Sunday reset with family and reading.',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 'h4_v1', title: 'Full Sunday Reset & Family Call', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'weekend', durationMin: 180, completed: true, tags: ['family'] }),
        makeQuest({ id: 'h4_v2', title: 'Bhagavad Gita Ch. 2 Study (30m)', tier: 'vitality', pillar: 'philosophy', xp: 60, timeSlot: 'night', durationMin: 30, completed: true, tags: ['reading', 'philosophy'] }),
        makeQuest({ id: 'h4_s1', title: 'Friends Coffee Catch-Up', tier: 'side', pillar: 'joy_social', xp: 25, timeSlot: 'weekend', durationMin: 60, completed: true, tags: ['friends'] }),
      ],
    },
    [d(-3)]: {
      date: d(-3),
      pulse: normalizePulse({ sleep: '<6.5h', mind: 'stretched', energy: 'low', energyLevel: 'low', stateWord: 'Stretched', stressTag: 'sleep_debt' }),
      activeShield: null,
      shieldRewarded: false,
      shutdownDone: true,
      note: 'Slept late; trimmed load to avoid spillover.',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 'h3_v1', title: 'Walk + Early Lights Out', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 30, completed: true, tags: ['sleep'] }),
        makeQuest({ id: 'h3_m1', title: 'DSA Timed Set (2 Problems)', tier: 'main', pillar: 'academics', xp: 75, timeSlot: 'morning_lhc', durationMin: 60, completed: true, tags: ['dsa'] }),
        makeQuest({ id: 'h3_m2', title: 'BSP Outline Draft', tier: 'main', pillar: 'commitments', xp: 75, timeSlot: 'evening', durationMin: 90, completed: false, slipped: true, frictionTag: 'low_energy', slipNote: 'Needed rest instead', nonEssential: true, tags: ['bsp'] }),
      ],
    },
    [d(-2)]: {
      date: d(-2),
      pulse: normalizePulse({ sleep: '8h+', mind: 'okay', energy: 'high', energyLevel: 'high', stateWord: 'Sharp', stressTag: 'none' }),
      activeShield: null,
      shieldRewarded: false,
      shutdownDone: true,
      note: 'Full bounce-back after protecting sleep.',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 'h2_v1', title: '8h Sleep Floor', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 480, completed: true, tags: ['sleep'] }),
        makeQuest({ id: 'h2_v2', title: 'Gym Session (Pull)', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'post_gym', durationMin: 60, completed: true, tags: ['gym'] }),
        makeQuest({ id: 'h2_m1', title: 'PL Capital Synthesis Deck', tier: 'main', pillar: 'commitments', xp: 85, timeSlot: 'morning_lhc', durationMin: 90, completed: true, tags: ['pl_capital'] }),
        makeQuest({ id: 'h2_m2', title: 'Cambridge JBS Reading Memo', tier: 'main', pillar: 'commitments', xp: 65, timeSlot: 'post_gym', durationMin: 60, completed: false, slipped: true, frictionTag: 'over_scoped', slipNote: 'Split into two 30m passes', tags: ['jbs'] }),
      ],
    },
    [d(-1)]: {
      date: d(-1),
      pulse: normalizePulse({ sleep: '7h', mind: 'calm', energy: 'medium', energyLevel: 'steady', stateWord: 'Composed', stressTag: 'none' }),
      activeShield: 'protected_night',
      shieldRewarded: true,
      shutdownDone: true,
      note: 'Honored Protected Wednesday Night after 5 PM.',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 'h1_v1', title: 'Protected Night · Unplugged Evening', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'evening', durationMin: 180, completed: true, tags: ['protected', 'family'] }),
        makeQuest({ id: 'h1_v2', title: 'Meditations Book IV Reading (25m)', tier: 'vitality', pillar: 'philosophy', xp: 60, timeSlot: 'night', durationMin: 25, completed: true, tags: ['reading', 'philosophy'] }),
        makeQuest({ id: 'h1_m1', title: 'Prof Research Data Cleaning', tier: 'main', pillar: 'commitments', xp: 75, timeSlot: 'morning_lhc', durationMin: 90, completed: true, tags: ['research'] }),
        makeQuest({ id: 'h1_m2', title: 'DSA Dynamic Programming Warmup', tier: 'main', pillar: 'academics', xp: 75, timeSlot: 'morning_lhc', durationMin: 60, completed: true, tags: ['dsa'] }),
        makeQuest({ id: 'h1_s1', title: 'Debating Case Outline', tier: 'side', pillar: 'joy_social', xp: 25, timeSlot: 'night', durationMin: 30, completed: false, slipped: true, frictionTag: 'classes_late', slipNote: 'Moved to Saturday prep', tags: ['debating'] }),
      ],
    },
    [today]: {
      date: today,
      pulse: normalizePulse({ sleep: '8h+', mind: 'calm', energy: 'high', energyLevel: 'high', stateWord: 'Sharp', stressTag: 'none' }),
      activeShield: null,
      shieldRewarded: false,
      shutdownDone: false,
      note: '',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ id: 't_v1', title: '8h Sleep Floor', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 480, completed: true, tags: ['sleep'], priority: 'p3' }),
        makeQuest({
          id: 't_v2',
          title: 'Gym / Mobility 60m',
          tier: 'vitality',
          pillar: 'vitality',
          xp: 60,
          timeSlot: 'post_gym',
          durationMin: 60,
          completed: false,
          tags: ['gym'],
          milestoneId: 'ms_vitality',
          priority: 'p3',
          objectives: [
            { id: 'obj_gym_1', title: 'Upper strength compound lifts', done: false, deadline: null },
            { id: 'obj_gym_2', title: '15m shoulder & hip mobility', done: false, deadline: null },
          ],
        }),
        makeQuest({ id: 't_v3', title: 'Evening Bear Dump & Stoic Reading 25m', tier: 'vitality', pillar: 'philosophy', xp: 60, timeSlot: 'night', durationMin: 25, completed: false, tags: ['reading', 'philosophy'], milestoneId: 'ms_philosophy', priority: 'p3' }),
        makeQuest({
          id: 't_m1',
          title: 'PL Capital Deliverable · 2h',
          tier: 'main',
          pillar: 'commitments',
          xp: 90,
          timeSlot: 'morning_lhc',
          durationMin: 120,
          completed: false,
          tags: ['pl_capital'],
          milestoneId: 'ms_pl',
          priority: 'p2',
          objectives: [
            { id: 'obj_pl_1', title: 'Polish valuation summary slides', done: false, deadline: null },
            { id: 'obj_pl_2', title: 'Send brief before 6 PM', done: false, deadline: null },
          ],
        }),
        makeQuest({ id: 't_m2', title: 'Prof Research Block · 1.5h', tier: 'main', pillar: 'commitments', xp: 75, timeSlot: 'morning_lhc', durationMin: 90, completed: false, tags: ['research'], milestoneId: 'ms_prof', priority: 'p2' }),
        makeQuest({
          id: 't_m3',
          title: 'COL1101 / DSA Practice · 1.5h',
          tier: 'main',
          pillar: 'academics',
          xp: 80,
          timeSlot: 'post_gym',
          durationMin: 90,
          completed: false,
          tags: ['dsa'],
          milestoneId: 'ms_dsa',
          priority: 'p1',
          objectives: [
            { id: 'obj_dsa_1', title: 'Review Lecture 8 notes', done: true, deadline: null },
            { id: 'obj_dsa_2', title: 'Solve 2 Tree DP problems', done: false, deadline: today },
            { id: 'obj_dsa_3', title: 'Dry-run heapify edge cases', done: false, deadline: today },
          ],
        }),
        makeQuest({ id: 't_m4', title: 'BSP Head-Start + Prof Mailing · 1h', tier: 'main', pillar: 'commitments', xp: 65, timeSlot: 'evening', durationMin: 60, completed: false, tags: ['bsp', 'mailing'], nonEssential: true, milestoneId: 'ms_bsp_mail', priority: 'p2' }),
        makeQuest({ id: 't_s1', title: 'BSW Friends Hangout — Social Only', tier: 'side', pillar: 'joy_social', xp: 25, timeSlot: 'evening', durationMin: 45, completed: false, tags: ['bsw', 'friends'], milestoneId: 'ms_social', priority: 'p3' }),
        makeQuest({ id: 't_s2', title: 'Practical AI Micro-Read · 15m', tier: 'side', pillar: 'ai_fluency', xp: 25, timeSlot: 'night', durationMin: 15, completed: false, tags: ['ai_fluency'], nonEssential: true, priority: 'p3' }),
      ],
    },
  };

  const trailingLogs = generateTrailingHistoryLogs(today, recentLogs);
  const dailyLogs = { ...trailingLogs, ...recentLogs };

  // Seed realistic anchored events including one with an active 2-day advance reminder
  const calendarEvents = [
    makeCalendarEvent({
      id: 'ev_tut_col1101',
      title: 'Extra COL1101 Tutorial (Trees & Heaps)',
      date: addDaysISO(today, 2),
      startTime: '15:00',
      endTime: '16:00',
      durationMin: 60,
      pillar: 'academics',
      anchored: true,
      kind: 'tutorial',
      remindDaysBefore: 2,
      location: 'LHC 308',
      note: 'Bring problem set 3 notes.',
      source: 'manual',
    }),
    makeCalendarEvent({
      id: 'ev_pl_checkin',
      title: 'PL Capital Weekly Sync',
      date: addDaysISO(today, 3),
      startTime: '11:30',
      endTime: '12:15',
      durationMin: 45,
      pillar: 'commitments',
      anchored: true,
      kind: 'meeting',
      remindDaysBefore: 3,
      location: 'Google Meet',
      note: 'Share Jan 31 handoff milestone checklist.',
      source: 'manual',
    }),
    makeCalendarEvent({
      id: 'ev_jbs_brief',
      title: 'Cambridge JBS RA Asynchronous Brief Due',
      date: addDaysISO(today, 5),
      startTime: '18:00',
      endTime: '18:30',
      durationMin: 30,
      pillar: 'commitments',
      anchored: true,
      kind: 'deadline',
      remindDaysBefore: 2,
      location: 'Remote',
      note: 'Keep weekly effort strictly <=4h.',
      source: 'manual',
    }),
  ];

  // Seed 3 authentic Bear-style journal & Philosophy/Dharma starter entries
  const journalEntries = [
    makeJournalEntry({
      id: 'jr_seed_1',
      date: today,
      title: 'Vacation Front-Load Clarity',
      body: 'Started the morning without checking WhatsApp first. Finished two clean hours on PL Capital before campus noise kicked in. Realized most of my stress about Sem 4 comes from holding five timelines in my head instead of trusting the Jan 31 and Mar 31 sunsets.',
      minorChanges: [
        'Keep phone in backpack during morning focus blocks',
        'Close academic laptop cleanly at 7:30 PM regardless of leftover side tasks',
      ],
      whatBotheredMe: 'Felt a spike of comparison when a batchmate talked about adding another club POR.',
      inMyControl: 'Protecting my sleep floor, shipping PL Capital cleanly, and keeping BSW strictly social.',
      outsideMyControl: 'How other people signal busyness on campus.',
      philosophyLenses: ['stoicism', 'vedanta_gita'],
      syncedToGDocsAt: null,
      gdocUrl: null,
    }, today),
    makeJournalEntry({
      id: 'jr_seed_2',
      date: d(-2),
      title: 'Bounce-Back After Short Sleep',
      body: 'Three nights ago I slept under 6.5h and noticed how fast my judgment turned rigid. After protecting a full 8-hour night, the exact same JBS reading memo felt straightforward instead of overwhelming. Energy management is literally clarity management.',
      minorChanges: [
        'Split JBS memos into two 30m passes instead of one 90m wall',
        'Take a 15m walk after dinner before touching evening work',
      ],
      whatBotheredMe: 'Irritation when Prof Research data cleaning took twice as long as expected.',
      inMyControl: 'Breaking the script into verifiable 20-minute checkpoints.',
      outsideMyControl: 'Messy upstream CSV formatting.',
      philosophyLenses: ['stoicism', 'existentialism'],
      syncedToGDocsAt: null,
      gdocUrl: null,
    }, d(-2)),
    makeJournalEntry({
      id: 'jr_seed_3',
      date: d(-5),
      title: 'Detaching Effort From Campus Noise',
      body: 'Read Chapter 2 of the Gita alongside a short Camus essay. Striking overlap: do the work with total craftsmanship, refuse the theater of anxiety, and meet chaotic college weeks with a quiet smile. A spontaneous chai walk with friends between lectures restored more focus than forcing another sloppy hour at the desk.',
      minorChanges: [
        'Use 45-minute LHC gaps for either 1 crisp DSA problem or a real 20m friend debrief — never half-scrolling',
      ],
      whatBotheredMe: 'Wasting a 50-minute gap scrolling feeds while feeling guilty about not studying.',
      inMyControl: 'Choosing deliberately between focus or genuine social recharge.',
      outsideMyControl: 'Class timetable spacing across LHC.',
      philosophyLenses: ['vedanta_gita', 'absurdism', 'self_inquiry'],
      syncedToGDocsAt: null,
      gdocUrl: null,
    }, d(-5)),
  ];

  const focusSessions = [
    {
      id: 'fs_seed_1',
      date: d(-1),
      mode: 'pomodoro_50',
      plannedMin: 50,
      actualMin: 50,
      questId: 'h1_m2',
      questTitle: 'DSA Dynamic Programming Warmup',
      pillar: 'academics',
      interceptsResisted: 2,
      completed: true,
      startedAt: `${d(-1)}T09:30:00.000Z`,
      endedAt: `${d(-1)}T10:20:00.000Z`,
      note: 'Clean uninterrupted morning block.',
    },
    {
      id: 'fs_seed_2',
      date: d(-2),
      mode: 'flow',
      plannedMin: 60,
      actualMin: 72,
      questId: 'h2_m1',
      questTitle: 'PL Capital Synthesis Deck',
      pillar: 'commitments',
      interceptsResisted: 1,
      completed: true,
      startedAt: `${d(-2)}T10:00:00.000Z`,
      endedAt: `${d(-2)}T11:12:00.000Z`,
      note: 'Non-linear flow state; wrapped early.',
    },
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    profile: {
      name: 'Mohnish',
      totalXP,
      level,
      rankTitle: rankTitleForLevel(level),
      theme: 'dark',
      soundMuted: false,
      contextMode: 'normal',
      sanctuaryWorld: null,
      activeWeekParity: 'A',
      clockShiftMinutes: 0,
      focusMinutesTotal: 122,
      shieldCounts: {
        protected_night: 1,
        exam_mode: 0,
        party_recovery: 1,
        rest_reset: 0,
      },
      updatedAt: `${today}T15:00:00.000Z`,
    },
    sunsets,
    pillars,
    monthlyArcs,
    weeklyMilestones,
    dailyLogs,
    calendarEvents,
    journalEntries,
    focusSessions,
    focusStats: {
      totalIntercepts: 3,
      totalSessions: 2,
    },
    circuitBreakerLogs: [],
    inboxMedia: [],
    readingSession: deepClone(DEFAULT_READING_SESSION),
    sanctuaryCare: deepClone(DEFAULT_SANCTUARY_CARE),
    scheduleTemplate: createDefaultScheduleTemplate(),
    agentSync: {
      adapterMode: 'local_bridge',
      serverUrl: '',
      lastSyncAt: null,
      history: [],
      rollbackSnapshot: null,
    },
  };
}

/* --------------------------------------------------------------------------
 * Readiness, Sleep-Debt Pragmatism & Bandwidth Engine
 * -------------------------------------------------------------------------- */

function isLowSleep(pulse) {
  return pulse && pulse.sleep === '<6.5h';
}

export function ensureDayLog(state, dateISO) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  if (!state.dailyLogs) state.dailyLogs = {};
  if (!state.dailyLogs[iso]) {
    const dayKey = getDayKeyFromISO(iso);
    const parity = state.profile?.activeWeekParity === 'B' ? 'weekB' : 'weekA';
    const slots = state.scheduleTemplate?.[parity]?.[dayKey] || [];
    const hasProtected = dayKey === 'wed' || slots.some((s) => s.kind === 'protected');
    state.dailyLogs[iso] = {
      date: iso,
      pulse: normalizePulse({ sleep: '7h', mind: 'okay', energy: 'medium', energyLevel: 'steady', stateWord: 'Composed', stressTag: 'none' }),
      activeShield: hasProtected && dayKey === 'wed' ? 'protected_night' : null,
      shieldRewarded: false,
      shutdownDone: false,
      note: '',
      stoicDeck: {},
      detours: [],
      intercepts: [],
      quests: [
        makeQuest({ title: '8h Sleep Floor', tier: 'vitality', pillar: 'vitality', xp: 60, timeSlot: 'night', durationMin: 480, tags: ['sleep'] }),
        makeQuest({ title: 'Evening Bear Dump & Reading 25m', tier: 'vitality', pillar: 'philosophy', xp: 60, timeSlot: 'night', durationMin: 25, tags: ['reading', 'philosophy'] }),
      ],
    };
  } else {
    state.dailyLogs[iso].pulse = normalizePulse(state.dailyLogs[iso].pulse);
    if (!state.dailyLogs[iso].stoicDeck) state.dailyLogs[iso].stoicDeck = {};
    if (!Array.isArray(state.dailyLogs[iso].detours)) state.dailyLogs[iso].detours = [];
    if (!Array.isArray(state.dailyLogs[iso].intercepts)) state.dailyLogs[iso].intercepts = [];
  }
  return state.dailyLogs[iso];
}

export function computeSleepDebtAdvisory(state, dateISO) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const log = state.dailyLogs?.[iso];
  const pulse = normalizePulse(log?.pulse);
  const prevLog = state.dailyLogs?.[addDaysISO(iso, -1)];
  const prev2Log = state.dailyLogs?.[addDaysISO(iso, -2)];

  let consecutiveLowSleep = 0;
  if (isLowSleep(pulse)) {
    consecutiveLowSleep = 1;
    if (isLowSleep(prevLog?.pulse)) {
      consecutiveLowSleep = 2;
      if (isLowSleep(prev2Log?.pulse)) consecutiveLowSleep = 3;
    }
  }

  let shortNightsIn3d = 0;
  for (let i = 0; i < 3; i += 1) {
    const p = state.dailyLogs?.[addDaysISO(iso, -i)]?.pulse;
    if (isLowSleep(p)) shortNightsIn3d += 1;
  }

  if (consecutiveLowSleep >= 2 || pulse.energyLevel === 'depleted') {
    return {
      status: 'trim_recommended',
      consecutiveLowSleep,
      shortNightsIn3d,
      suggestTrim: true,
      label: 'Pay Back Sleep Debt',
      advisory: `${consecutiveLowSleep >= 2 ? `${consecutiveLowSleep} short nights stacked` : 'Bandwidth depleted'}. Trim today to 2 Main Quests and lock an early lights-out tonight.`,
    };
  }
  if (consecutiveLowSleep === 1) {
    return {
      status: 'advisory',
      consecutiveLowSleep: 1,
      shortNightsIn3d,
      suggestTrim: false,
      label: '1 Short Night · Pragmatic Pace',
      advisory: 'One short night happens in college. Front-load hard work in your morning peak, skip late caffeine, and protect tonight\'s 8h floor — no panic cuts needed.',
    };
  }
  return {
    status: 'clear',
    consecutiveLowSleep: 0,
    shortNightsIn3d,
    suggestTrim: false,
    label: 'Sleep Floor Intact',
    advisory: 'Sleep reserve is steady. Full operating margin available.',
  };
}

export function computeCapacityEstimate(pulse) {
  const norm = normalizePulse(pulse);
  const eBase = ENERGY_LEVEL_MAP[norm.energyLevel]?.capacityBase ?? 80;
  const sDelta = STATE_WORD_MAP[norm.stateWord]?.capacityDelta ?? 0;
  const raw = eBase + sDelta;
  if (raw >= 85) return 100;
  if (raw >= 68) return 80;
  if (raw >= 48) return 60;
  return 40;
}

export function computeReadiness(state, dateISO) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const log = state.dailyLogs?.[iso];
  const pulse = normalizePulse(log?.pulse);
  const sleepDebtAdvisory = computeSleepDebtAdvisory(state, iso);
  const consecutiveLowSleep = sleepDebtAdvisory.consecutiveLowSleep;
  const contextMode = CONTEXT_MODE_MAP[state.profile?.contextMode] ? state.profile.contextMode : 'normal';
  const modeMeta = CONTEXT_MODE_MAP[contextMode];
  const capacityPct = computeCapacityEstimate(pulse);
  const stoicGuidance = STATE_WORD_MAP[pulse.stateWord]?.guidance || STATE_WORD_MAP.Composed.guidance;

  const shieldId = log?.activeShield || null;
  let tier = 'green';
  const reasons = [];

  if (consecutiveLowSleep >= 2) {
    tier = 'red';
    reasons.push(`${consecutiveLowSleep} consecutive nights <6.5h sleep`);
  }
  if (pulse.mind === 'anxious' || pulse.stateWord === 'Heavy' || pulse.stateWord === 'Burned Out') {
    tier = 'red';
    reasons.push(`${pulse.stateWord} state — narrow aperture`);
  }
  if (pulse.energyLevel === 'depleted') {
    tier = 'red';
    reasons.push('Depleted bandwidth');
  }
  if (shieldId === 'rest_reset') {
    tier = 'red';
    reasons.push('Rest / Reset Shield active');
  }
  if (contextMode === 'recovery') {
    tier = 'red';
    reasons.push('Recovery context mode active');
  }

  if (tier !== 'red') {
    if (isLowSleep(pulse)) {
      tier = 'amber';
      reasons.push('1 short night (<6.5h) — pragmatic caution');
    }
    if (pulse.mind === 'stretched' || pulse.stateWord === 'Stretched') {
      tier = 'amber';
      reasons.push('Stretched bandwidth');
    }
    if (contextMode === 'exam_crunch' || contextMode === 'travel') {
      tier = 'amber';
      reasons.push(`${modeMeta.label} mode active`);
    }
  }

  const tierMeta = {
    green: {
      tier: 'green',
      label: 'Green Readiness',
      shortLabel: 'Balanced',
      headline: 'Full Margin',
      guidance: stoicGuidance,
      mainCap: Math.min(4, modeMeta.mainCap),
      vitalityXpMultiplier: 1,
      autoPauseTags: [...modeMeta.pausesTags],
      agentDirective: 'Maintain balanced pacing (3-4 Main Quests). Keep 8h sleep and protected evening blocks intact.',
      accent: '#2EB88A',
    },
    amber: {
      tier: 'amber',
      label: 'Amber Readiness',
      shortLabel: 'Trimmed',
      headline: 'Focused Trim',
      guidance: stoicGuidance,
      mainCap: Math.min(3, modeMeta.mainCap),
      vitalityXpMultiplier: 1,
      autoPauseTags: [...modeMeta.pausesTags],
      agentDirective: 'Amber readiness: cap Main Quests at 2-3, shift heavy analytical blocks earlier, and protect tonight\'s sleep.',
      accent: '#E5A93C',
    },
    red: {
      tier: 'red',
      label: 'Wellbeing Mode',
      shortLabel: 'Recovery',
      headline: 'Recovery Path Active',
      guidance: 'Non-essential quests (BSP, AI Fluency, YouTube, BnC) are paused with zero penalty. Protect 8h sleep, movement, and clarity.',
      mainCap: 2,
      vitalityXpMultiplier: 1.5,
      autoPauseTags: Array.from(new Set([...WELLBEING_AUTO_PAUSE_TAGS, ...modeMeta.pausesTags])),
      agentDirective: 'RECOVERY-FIRST DIRECTIVE: Wellbeing/Recovery Mode is active. Pause BSP, Practical AI, YouTube, and BnC with zero penalty. Prioritize 8h sleep, movement, and calm recovery.',
      accent: '#E07268',
    },
  }[tier];

  const quests = log?.quests || [];
  const activeMains = quests.filter((q) => q.tier === 'main' && !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
  const completedMains = activeMains.filter((q) => q.completed);
  const vitalityQuests = quests.filter((q) => q.tier === 'vitality');
  const completedVitality = vitalityQuests.filter((q) => q.completed);
  const overloadCount = Math.max(0, activeMains.length - tierMeta.mainCap);

  let paceScore = 50;
  if (tier === 'red') {
    paceScore = activeMains.length > 2 || overloadCount > 0 ? 84 : completedVitality.length >= 1 ? 50 : 38;
  } else {
    const vitalityScore = vitalityQuests.length ? (completedVitality.length / vitalityQuests.length) : 0.5;
    const mainRatio = activeMains.length / Math.max(1, tierMeta.mainCap);
    if (overloadCount > 0) {
      paceScore = Math.min(96, 75 + overloadCount * 9);
    } else if (mainRatio >= 1 && completedMains.length >= 2 && pulse.sleep === '<6.5h') {
      paceScore = 78;
    } else {
      paceScore = Math.round(30 + vitalityScore * 24 + (completedMains.length / Math.max(1, activeMains.length)) * 18 + (shieldId ? 6 : 0));
      paceScore = Math.max(18, Math.min(72, paceScore));
    }
    if (quests.length > 0 && completedVitality.length === 0 && completedMains.length === 0 && !shieldId) {
      paceScore = Math.min(paceScore, 28);
    }
  }

  let paceZone = 'sweet_spot';
  let paceZoneLabel = 'Sweet Spot';
  if (paceScore < 33) {
    paceZone = 'under';
    paceZoneLabel = 'Under-engaged';
  } else if (paceScore > 72) {
    paceZone = 'overheating';
    paceZoneLabel = 'Overheating';
  }

  return {
    ...tierMeta,
    contextMode,
    capacityPct,
    stoicGuidance,
    sleepDebtAdvisory,
    consecutiveLowSleep,
    reasons,
    activeShield: shieldId,
    activeMainCount: activeMains.length,
    overloadCount,
    isOverloaded: overloadCount > 0,
    paceScore,
    paceZone,
    paceZoneLabel,
    energy: pulse.energy,
    energyLevel: pulse.energyLevel,
    stateWord: pulse.stateWord,
    sleep: pulse.sleep,
    mind: pulse.mind,
  };
}

export function effectiveQuestXP(quest, readiness) {
  const base = Math.max(5, Math.round(Number(quest?.xp) || 25));
  if (quest?.tier === 'vitality' && readiness?.vitalityXpMultiplier > 1) {
    return Math.round(base * readiness.vitalityXpMultiplier);
  }
  return base;
}

function questMatchesAnyTag(quest, tags) {
  if (!tags || !tags.length) return false;
  if (quest.pillar === 'ai_fluency' && tags.includes('ai_fluency')) return true;
  if (quest.nonEssential && tags.includes('bsp') && quest.tags.includes('bsp')) return true;
  return quest.tags.some((t) => tags.includes(t));
}

function syncWellbeingAndShieldPauses(state, dateISO) {
  const log = ensureDayLog(state, dateISO);
  const readiness = computeReadiness(state, dateISO);
  const shield = log.activeShield ? SHIELD_MAP[log.activeShield] : null;
  const mode = CONTEXT_MODE_MAP[state.profile?.contextMode] || CONTEXT_MODE_MAP.normal;

  for (const q of log.quests) {
    if (q.tier === 'vitality') {
      q.pausedByWellbeing = false;
      q.pausedByShield = null;
      q.pausedByMode = null;
      continue;
    }

    const shouldPauseWellbeing =
      readiness.tier === 'red' &&
      (q.nonEssential || questMatchesAnyTag(q, WELLBEING_AUTO_PAUSE_TAGS));
    q.pausedByWellbeing = shouldPauseWellbeing;

    const shouldPauseShield =
      shield &&
      shield.id !== 'rest_reset' &&
      questMatchesAnyTag(q, shield.pausesTags) &&
      (shield.id !== 'protected_night' || q.timeSlot === 'evening' || q.timeSlot === 'night');
    q.pausedByShield = shouldPauseShield ? shield.id : null;

    const shouldPauseMode =
      mode.id !== 'normal' &&
      mode.id !== 'recovery' &&
      questMatchesAnyTag(q, mode.pausesTags);
    q.pausedByMode = shouldPauseMode ? mode.id : null;
  }
}

/* --------------------------------------------------------------------------
 * Natural-Language Quick Capture Engine
 * -------------------------------------------------------------------------- */

const WEEKDAY_TOKENS = {
  sun: 0, sunday: 0,
  mon: 1, monday: 1,
  tue: 2, tues: 2, tuesday: 2,
  wed: 3, wednesday: 3,
  thu: 4, thur: 4, thurs: 4, thursday: 4,
  fri: 5, friday: 5,
  sat: 6, saturday: 6,
};

const HASHTAG_TO_PILLAR = {
  vitality: 'vitality', health: 'vitality', gym: 'vitality', sleep: 'vitality',
  academics: 'academics', academic: 'academics', dsa: 'academics', cgpa: 'academics', col1101: 'academics', study: 'academics',
  commitments: 'commitments', bsp: 'commitments', research: 'commitments', jbs: 'commitments', pl: 'commitments', pl_capital: 'commitments',
  philosophy: 'philosophy', dharma: 'philosophy', stoic: 'philosophy', stoicism: 'philosophy', gita: 'philosophy', vedanta: 'philosophy', existentialism: 'philosophy',
  ai: 'ai_fluency', ai_fluency: 'ai_fluency',
  social: 'joy_social', joy: 'joy_social', joy_social: 'joy_social', friends: 'joy_social', debating: 'joy_social', bsw: 'joy_social', reading: 'joy_social',
};

function inferPillarFromText(text) {
  const lower = text.toLowerCase();
  if (/\b(seneca|marcus|epictetus|stoic|gita|vedanta|dharma|camus|frankl|philosophy|meditations|journal|self-inquiry)\b/.test(lower)) return 'philosophy';
  if (/\b(dsa|col\d+|mtl\d+|tutorial|tut|lecture|lab|exam|minor|major|quiz|viva|cgpa|nptel|algorithm|trees|graphs)\b/.test(lower)) return 'academics';
  if (/\b(bsp|pl capital|prof research|jbs|cambridge|mailing|deliverable)\b/.test(lower)) return 'commitments';
  if (/\b(gym|sleep|walk|run|mobility|workout|nap|counselor|family)\b/.test(lower)) return 'vitality';
  if (/\b(ai|llm|agent|colab|mcp|claude|gemini|prompt)\b/.test(lower)) return 'ai_fluency';
  if (/\b(coffee|chai|friend|friends|debate|debating|bsw|movie|dinner|outing|hangout|party|piano)\b/.test(lower)) return 'joy_social';
  return 'academics';
}

export function parseNaturalCapture(rawInput, refDate = DEFAULT_REF_DATE) {
  const baseDate = todayISO(refDate);
  const original = String(rawInput || '').trim();
  if (!original) {
    throw new Error('Quick capture input cannot be empty.');
  }

  let working = original;
  let targetDate = baseDate;
  let explicitDateFound = false;
  let startTime = null;
  let durationMin = null;
  let remindDaysBefore = 0;
  let explicitFlex = false;
  let explicitAnchored = false;
  let pillar = null;
  const tags = [];

  // 1. Extract hashtags (#academics, #philosophy, etc.)
  working = working.replace(/#([a-zA-Z0-9_-]+)/g, (_, tagRaw) => {
    const t = tagRaw.toLowerCase();
    tags.push(t);
    if (!pillar && HASHTAG_TO_PILLAR[t]) {
      pillar = HASHTAG_TO_PILLAR[t];
    }
    return ' ';
  });

  // 2. Extract reminder clause ("remind 2d", "remind 3 days", "remind 1d before", "r:2d")
  working = working.replace(/\b(?:remind(?:\s+me)?|reminder|r:)\s*(\d{1,2})\s*(?:d|day|days)(?:\s+before)?\b/gi, (_, num) => {
    remindDaysBefore = Math.max(0, Math.min(30, Number(num) || 0));
    return ' ';
  });

  // 3. Extract explicit ISO date YYYY-MM-DD
  working = working.replace(/\b(\d{4}-\d{2}-\d{2})\b/, (_, iso) => {
    if (isValidISO(iso)) {
      targetDate = iso;
      explicitDateFound = true;
    }
    return ' ';
  });

  // 4. Relative date keywords ("tomorrow", "tmrw", "today", "in 3d", weekday names)
  if (!explicitDateFound) {
    if (/\b(tomorrow|tmrw)\b/i.test(working)) {
      targetDate = addDaysISO(baseDate, 1);
      explicitDateFound = true;
      working = working.replace(/\b(tomorrow|tmrw)\b/i, ' ');
    } else if (/\btoday\b/i.test(working)) {
      targetDate = baseDate;
      explicitDateFound = true;
      working = working.replace(/\btoday\b/i, ' ');
    } else if (/\bin\s+(\d{1,2})\s*(?:d|day|days)\b/i.test(working)) {
      working = working.replace(/\bin\s+(\d{1,2})\s*(?:d|day|days)\b/i, (_, n) => {
        targetDate = addDaysISO(baseDate, Number(n) || 0);
        explicitDateFound = true;
        return ' ';
      });
    } else {
      const wdMatch = working.match(/\b(?:next\s+)?(monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)\b/i);
      if (wdMatch) {
        const wantedJsDay = WEEKDAY_TOKENS[wdMatch[1].toLowerCase()];
        const currentJsDay = parseISODate(baseDate).getDay();
        let delta = (wantedJsDay - currentJsDay + 7) % 7;
        if (delta === 0) delta = 7;
        targetDate = addDaysISO(baseDate, delta);
        explicitDateFound = true;
        working = working.replace(wdMatch[0], ' ');
      }
    }
  }

  // 5. Extract duration ("90m", "45min", "1.5h", "2hr", "2 hours")
  working = working.replace(/\b(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours|m|min|mins|minute|minutes)\b/i, (_, numStr, unit) => {
    const val = parseFloat(numStr);
    if (Number.isFinite(val) && val > 0) {
      durationMin = unit.toLowerCase().startsWith('h') ? Math.round(val * 60) : Math.round(val);
    }
    return ' ';
  });

  // 6. Extract start time ("10am", "10:30pm", "15:00", "9:15")
  const ampmMatch = working.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (ampmMatch) {
    let h = Number(ampmMatch[1]);
    const m = Number(ampmMatch[2] || 0);
    const mer = ampmMatch[3].toLowerCase();
    if (mer === 'pm' && h < 12) h += 12;
    if (mer === 'am' && h === 12) h = 0;
    if (h >= 0 && h <= 23 && m >= 0 && m <= 59) {
      startTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    }
    working = working.replace(ampmMatch[0], ' ');
  } else {
    const hhmmMatch = working.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/);
    if (hhmmMatch) {
      const h = Number(hhmmMatch[1]);
      const m = Number(hhmmMatch[2]);
      startTime = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      working = working.replace(hhmmMatch[0], ' ');
    }
  }

  // 7. Extract flex / anchored hints
  if (/\b(flex|flexible)\b/i.test(working)) {
    explicitFlex = true;
    working = working.replace(/\b(flex|flexible)\b/gi, ' ');
  }
  if (/\b(anchored|fixed)\b/i.test(working)) {
    explicitAnchored = true;
    working = working.replace(/\b(anchored|fixed)\b/gi, ' ');
  }

  const title = working.replace(/\s+/g, ' ').replace(/^[-,:;]+|[-,:;]+$/g, '').trim() || original;
  if (!pillar) pillar = inferPillarFromText(`${title} ${original}`);

  const hasAnchoredKeyword = /\b(tutorial|tut|lecture|class|lab|exam|minor|major|quiz|viva|seminar|meeting|sync|deadline|interview)\b/i.test(original);
  const anchored = explicitFlex ? false : (explicitAnchored || hasAnchoredKeyword || remindDaysBefore > 0);
  const finalDuration = durationMin || (anchored ? 60 : 45);
  const isEvent = Boolean(
    explicitAnchored ||
    remindDaysBefore > 0 ||
    (hasAnchoredKeyword && (startTime || explicitDateFound))
  );

  let tier = 'main';
  if (pillar === 'vitality' || /\b(sleep|gym|walk|mobility)\b/i.test(title)) {
    tier = 'vitality';
  } else if (explicitFlex || pillar === 'joy_social' || pillar === 'ai_fluency' || finalDuration <= 30) {
    tier = 'side';
  }

  const timeSlot = startTime ? inferTimeSlotFromStartTime(startTime) : (pillar === 'philosophy' ? 'night' : 'morning_lhc');

  if (isEvent) {
    const evStart = startTime || '10:00';
    const event = makeCalendarEvent({
      title,
      date: targetDate,
      startTime: evStart,
      endTime: minutesToTime(timeToMinutes(evStart) + finalDuration),
      durationMin: finalDuration,
      pillar,
      anchored,
      kind: /\b(tutorial|tut)\b/i.test(original)
        ? 'tutorial'
        : /\b(exam|minor|major|quiz|viva)\b/i.test(original)
          ? 'exam'
          : anchored ? 'class' : 'flex',
      remindDaysBefore,
      source: 'capture',
    });
    return { kind: 'event', targetDate, anchored, remindDaysBefore, event, quest: null };
  }

  const quest = makeQuest({
    title,
    tier,
    pillar,
    xp: QUEST_TIER_META[tier].defaultXP,
    timeSlot,
    scheduledStart: startTime,
    durationMin: finalDuration,
    tags: Array.from(new Set([...tags, ...(explicitFlex ? ['flex'] : [])])),
    nonEssential: tier === 'side',
  });
  return { kind: 'quest', targetDate, anchored: false, remindDaysBefore: 0, quest, event: null };
}

export function applyNaturalCapture(state, rawInput, refDate = DEFAULT_REF_DATE) {
  const parsed = parseNaturalCapture(rawInput, refDate);
  if (parsed.kind === 'event' && parsed.event) {
    const res = addCalendarEvent(state, parsed.event);
    return { state: res.state, parsed, created: res.event };
  }
  const res = addQuest(state, parsed.targetDate, parsed.quest);
  return { state: res.state, parsed, created: res.quest };
}

/* --------------------------------------------------------------------------
 * Hybrid Flexible Timeline, Spontaneous Detours, Campus Gaps & Reminders
 * -------------------------------------------------------------------------- */

export function addCalendarEvent(state, eventInput) {
  const next = deepClone(state);
  if (!Array.isArray(next.calendarEvents)) next.calendarEvents = [];
  const ev = makeCalendarEvent(eventInput);
  next.calendarEvents.push(ev);
  next.calendarEvents.sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, event: ev };
}

export function updateCalendarEvent(state, eventId, patch = {}) {
  const next = deepClone(state);
  const ev = (next.calendarEvents || []).find((e) => e.id === eventId);
  if (!ev) return next;
  if (patch.title !== undefined && String(patch.title).trim()) ev.title = String(patch.title).trim();
  if (isValidISO(patch.date)) ev.date = patch.date;
  if (isValidTimeHHMM(patch.startTime)) ev.startTime = patch.startTime;
  if (patch.durationMin !== undefined) {
    ev.durationMin = Math.max(10, Math.min(720, Math.round(Number(patch.durationMin) || ev.durationMin)));
    ev.endTime = minutesToTime(timeToMinutes(ev.startTime) + ev.durationMin);
  }
  if (isValidTimeHHMM(patch.endTime)) ev.endTime = patch.endTime;
  if (patch.pillar && PILLAR_MAP[patch.pillar]) ev.pillar = patch.pillar;
  if (patch.anchored !== undefined) ev.anchored = Boolean(patch.anchored);
  if (patch.remindDaysBefore !== undefined) ev.remindDaysBefore = Math.max(0, Math.min(30, Math.round(Number(patch.remindDaysBefore) || 0)));
  if (patch.reminderDismissed !== undefined) ev.reminderDismissed = Boolean(patch.reminderDismissed);
  if (patch.location !== undefined) ev.location = String(patch.location || '').trim();
  if (patch.note !== undefined) ev.note = String(patch.note || '').trim();
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function deleteCalendarEvent(state, eventId) {
  const next = deepClone(state);
  next.calendarEvents = (next.calendarEvents || []).filter((e) => e.id !== eventId);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function dismissReminder(state, eventId) {
  return updateCalendarEvent(state, eventId, { reminderDismissed: true });
}

export function getActiveReminders(state, refDate = todayISO()) {
  const today = todayISO(refDate);
  const events = Array.isArray(state.calendarEvents) ? state.calendarEvents : [];
  const reminders = [];

  for (const ev of events) {
    if (ev.reminderDismissed) continue;
    const daysUntil = daysBetweenISO(today, ev.date);
    const lead = Math.max(0, Number(ev.remindDaysBefore) || 0);
    if (daysUntil >= 0 && ((lead > 0 && daysUntil <= lead) || (ev.anchored && daysUntil === 0))) {
      const urgencyLabel = daysUntil === 0
        ? `Today at ${ev.startTime}`
        : daysUntil === 1
          ? `Tomorrow at ${ev.startTime}`
          : `${daysUntil}d until ${ev.title}`;
      reminders.push({
        eventId: ev.id,
        title: ev.title,
        date: ev.date,
        startTime: ev.startTime,
        endTime: ev.endTime,
        daysUntil,
        remindDaysBefore: lead,
        pillar: ev.pillar,
        anchored: Boolean(ev.anchored),
        location: ev.location || '',
        note: ev.note || '',
        urgencyLabel,
      });
    }
  }

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil || a.startTime.localeCompare(b.startTime));
}

export function getTimelineForDate(state, dateISO) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const dayKey = getDayKeyFromISO(iso);
  const parity = state.profile?.activeWeekParity === 'B' ? 'weekB' : 'weekA';
  const templateSlots = state.scheduleTemplate?.[parity]?.[dayKey] || [];
  const log = state.dailyLogs?.[iso];
  const flexOverrides = log?.flexOverrides || {};

  const blocks = [];

  for (const sl of templateSlots) {
    const anchored = sl.anchored !== undefined
      ? Boolean(sl.anchored)
      : (sl.kind === 'class' || sl.kind === 'sleep' || sl.kind === 'protected' || sl.kind === 'event');
    const override = !anchored ? flexOverrides[sl.id] : null;
    const startTime = override?.startTime || sl.start;
    const endTime = override?.endTime || sl.end;
    const startMin = timeToMinutes(startTime);
    let endMin = timeToMinutes(endTime);
    if (endMin <= startMin) endMin += 1440;
    blocks.push({
      id: sl.id,
      title: sl.title,
      startTime,
      endTime,
      startMin,
      endMin,
      durationMin: endMin - startMin,
      pillar: sl.pillar || 'academics',
      kind: sl.kind || 'focus',
      anchored,
      protected: Boolean(sl.protected),
      shiftedByDetour: Boolean(override),
      source: 'template',
    });
  }

  for (const ev of (state.calendarEvents || [])) {
    if (ev.date !== iso) continue;
    const startMin = timeToMinutes(ev.startTime);
    let endMin = timeToMinutes(ev.endTime);
    if (endMin <= startMin) endMin = startMin + (ev.durationMin || 60);
    blocks.push({
      id: ev.id,
      title: ev.title,
      startTime: ev.startTime,
      endTime: ev.endTime,
      startMin,
      endMin,
      durationMin: endMin - startMin,
      pillar: ev.pillar || 'academics',
      kind: ev.kind || (ev.anchored ? 'class' : 'flex'),
      anchored: Boolean(ev.anchored),
      protected: false,
      shiftedByDetour: Boolean(ev.shiftedByDetour),
      location: ev.location || '',
      remindDaysBefore: ev.remindDaysBefore || 0,
      source: ev.source || 'event',
    });
  }

  // Include time-pinned quests if any
  for (const q of (log?.quests || [])) {
    if (!q.scheduledStart || q.pausedByWellbeing || q.pausedByShield || q.pausedByMode) continue;
    const startMin = timeToMinutes(q.scheduledStart);
    const endMin = startMin + (q.durationMin || 45);
    blocks.push({
      id: `qblk_${q.id}`,
      questId: q.id,
      title: q.title,
      startTime: q.scheduledStart,
      endTime: minutesToTime(endMin),
      startMin,
      endMin,
      durationMin: q.durationMin || 45,
      pillar: q.pillar,
      kind: 'quest',
      anchored: false,
      protected: q.tier === 'vitality',
      completed: Boolean(q.completed),
      source: 'quest',
    });
  }

  return blocks.sort((a, b) => a.startMin - b.startMin || (a.anchored ? -1 : 1));
}

function overlaps(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Logs a spontaneous college outing / coffee / walk and shifts ONLY unanchored
 * flex blocks gently around anchored classes without touching any anchored block or inflicting guilt.
 */
export function applySpontaneousDetour(state, dateISO, detourInput = {}) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const next = deepClone(state);
  const log = ensureDayLog(next, iso);
  if (!log.flexOverrides) log.flexOverrides = {};
  if (!Array.isArray(next.calendarEvents)) next.calendarEvents = [];

  const title = String(detourInput.title || 'Spontaneous Campus Coffee / Walk').trim();
  const startTime = isValidTimeHHMM(detourInput.startTime) ? detourInput.startTime : '14:30';
  const durationMin = Math.max(15, Math.min(240, Math.round(Number(detourInput.durationMin) || 45)));
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + durationMin;

  const detourEvent = makeCalendarEvent({
    id: uid('det'),
    title,
    date: iso,
    startTime,
    endTime: minutesToTime(endMin),
    durationMin,
    pillar: PILLAR_MAP[detourInput.pillar] ? detourInput.pillar : 'joy_social',
    anchored: false,
    kind: 'detour',
    remindDaysBefore: 0,
    note: String(detourInput.note || 'Logged spontaneously — flex blocks rippled cleanly, zero guilt.'),
    source: 'detour',
  });

  // Collect existing timeline BEFORE adding detour
  const existingBlocks = getTimelineForDate(next, iso);
  const anchoredBlocks = existingBlocks.filter((b) => b.anchored && b.startMin < 23 * 60 + 30);
  const flexBlocks = existingBlocks.filter((b) => !b.anchored && b.kind !== 'detour' && b.startMin < 23 * 60 + 30);

  // Add the detour event itself
  next.calendarEvents.push(detourEvent);
  log.detours.push({
    id: detourEvent.id,
    title: detourEvent.title,
    startTime: detourEvent.startTime,
    endTime: detourEvent.endTime,
    durationMin: detourEvent.durationMin,
    pillar: detourEvent.pillar,
    loggedAt: new Date().toISOString(),
  });

  // Occupied intervals start with ALL anchored blocks (immutable!) + the new detour
  const occupied = [
    ...anchoredBlocks.map((b) => ({ start: b.startMin, end: b.endMin })),
    { start: startMin, end: endMin },
  ];

  const shiftedBlocks = [];
  const DAY_CAP = 23 * 60 + 35; // never push past sleep floor

  for (const fb of flexBlocks) {
    let newStart = fb.startMin;
    let newEnd = fb.endMin;
    let moved = false;

    // Only ripple blocks that collide with the detour or previously shifted flex blocks
    let guard = 0;
    while (guard < 24) {
      guard += 1;
      const blocker = occupied.find((occ) => overlaps(newStart, newEnd, occ.start, occ.end));
      if (!blocker) break;
      newStart = blocker.end + 5; // 5m breath transition
      newEnd = newStart + fb.durationMin;
      moved = true;
      if (newEnd > DAY_CAP) {
        newEnd = DAY_CAP;
        newStart = Math.max(blocker.end, DAY_CAP - fb.durationMin);
        break;
      }
    }

    occupied.push({ start: newStart, end: newEnd });

    if (moved) {
      const shiftedStart = minutesToTime(newStart);
      const shiftedEnd = minutesToTime(newEnd);
      if (fb.source === 'template') {
        log.flexOverrides[fb.id] = { startTime: shiftedStart, endTime: shiftedEnd };
      } else if (fb.source === 'quest' && fb.questId) {
        const q = log.quests.find((x) => x.id === fb.questId);
        if (q) q.scheduledStart = shiftedStart;
      } else {
        const ev = next.calendarEvents.find((e) => e.id === fb.id);
        if (ev && !ev.anchored) {
          ev.startTime = shiftedStart;
          ev.endTime = shiftedEnd;
          ev.shiftedByDetour = true;
        }
      }
      shiftedBlocks.push({
        id: fb.id,
        title: fb.title,
        oldStart: fb.startTime,
        oldEnd: fb.endTime,
        newStart: shiftedStart,
        newEnd: shiftedEnd,
      });
    }
  }

  next.profile.updatedAt = new Date().toISOString();
  return {
    state: next,
    detourEvent,
    shiftedBlocks,
    untouchedAnchoredCount: anchoredBlocks.length,
  };
}

/**
 * Finds 40-100m open campus windows between scheduled blocks and suggests matching quests
 * PLUS a built-in "20m short debrief with a friend" social recharge option.
 */
export function matchCampusGaps(state, dateISO) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const blocks = getTimelineForDate(state, iso)
    .filter((b) => b.kind !== 'sleep' && b.startMin >= 7 * 60 + 30 && b.startMin < 22 * 60 + 30);

  const dayStart = 8 * 60;
  const dayEnd = 22 * 60;
  const sorted = [...blocks].sort((a, b) => a.startMin - b.startMin);

  // Merge overlapping blocks into busy intervals
  const busy = [];
  for (const b of sorted) {
    const s = Math.max(dayStart, b.startMin);
    const e = Math.min(dayEnd, b.endMin);
    if (e <= s) continue;
    if (!busy.length || s > busy[busy.length - 1].end) {
      busy.push({ start: s, end: e });
    } else {
      busy[busy.length - 1].end = Math.max(busy[busy.length - 1].end, e);
    }
  }

  const rawGaps = [];
  let cursor = dayStart;
  for (const interval of busy) {
    if (interval.start > cursor) {
      rawGaps.push({ start: cursor, end: interval.start, durationMin: interval.start - cursor });
    }
    cursor = Math.max(cursor, interval.end);
  }
  if (dayEnd > cursor) {
    rawGaps.push({ start: cursor, end: dayEnd, durationMin: dayEnd - cursor });
  }

  // Prefer 40-100m campus windows; if a gap is >100m, cap suggested window block at 90m so it remains actionable
  const log = state.dailyLogs?.[iso];
  const openQuests = (log?.quests || []).filter(
    (q) => !q.completed && !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode && q.durationMin <= 120
  );

  const gaps = rawGaps
    .filter((g) => g.durationMin >= 40)
    .map((g) => {
      const effectiveDur = Math.min(100, g.durationMin);
      const isSweetCampusGap = g.durationMin >= 40 && g.durationMin <= 100;
      const suggestedQuests = openQuests
        .filter((q) => q.durationMin <= g.durationMin + 10)
        .sort((a, b) => Math.abs(g.durationMin - a.durationMin) - Math.abs(g.durationMin - b.durationMin))
        .slice(0, 3)
        .map((q) => ({
          id: q.id,
          title: q.title,
          pillar: q.pillar,
          tier: q.tier,
          durationMin: q.durationMin,
          xp: q.xp,
        }));

      return {
        startTime: minutesToTime(g.start),
        endTime: minutesToTime(g.end),
        durationMin: g.durationMin,
        windowCapMin: effectiveDur,
        isSweetCampusGap,
        suggestedQuests,
        socialOption: {
          id: 'gap_social_debrief',
          kind: 'social',
          title: '20m short debrief with a friend',
          pillar: 'joy_social',
          durationMin: 20,
          note: 'Walk or chai between classes — genuine recharge instead of half-scrolling.',
        },
      };
    });

  return { date: iso, gaps };
}

/**
 * RISE-style 24h circadian energy wave points for vertical timeline overlay.
 */
export function computeCircadianCurve(state, dateISO) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const log = state.dailyLogs?.[iso];
  const pulse = normalizePulse(log?.pulse);
  const shiftHours = (Number(state.profile?.clockShiftMinutes) || 0) / 60;
  const sleepMod = pulse.sleep === '8h+' ? 1.0 : pulse.sleep === '7h' ? 0.92 : 0.78;

  // Base physiological rhythm curve (0..23h)
  const baseProfile = [
    18, 14, 12, 10, 12, 20, // 00-05
    38, 58, 76, 90, 96, 94, // 06-11 Morning Peak
    82, 68, 52, 46, 56, 72, // 12-17 Midday Dip -> rebound
    84, 86, 78, 62, 42, 26, // 18-23 Evening Second Wind -> Wind-Down
  ];

  const points = [];
  for (let hour = 0; hour < 24; hour += 1) {
    const shiftedIdx = (((Math.round(hour - shiftHours)) % 24) + 24) % 24;
    const rawEnergy = baseProfile[shiftedIdx];
    const energyPct = Math.max(10, Math.min(100, Math.round(rawEnergy * sleepMod)));
    let phase = 'sleep';
    let phaseLabel = 'Sleep / Recovery';
    if (shiftedIdx >= 6 && shiftedIdx <= 8) {
      phase = 'wake_ramp';
      phaseLabel = 'Wake Ramp';
    } else if (shiftedIdx >= 9 && shiftedIdx <= 12) {
      phase = 'morning_peak';
      phaseLabel = 'Morning Peak';
    } else if (shiftedIdx >= 13 && shiftedIdx <= 16) {
      phase = 'midday_dip';
      phaseLabel = 'Midday Dip';
    } else if (shiftedIdx >= 17 && shiftedIdx <= 20) {
      phase = 'second_wind';
      phaseLabel = 'Evening Second Wind';
    } else if (shiftedIdx >= 21 && shiftedIdx <= 22) {
      phase = 'wind_down';
      phaseLabel = 'Wind-Down';
    }

    points.push({
      hour,
      timeLabel: `${String(hour).padStart(2, '0')}:00`,
      energyPct,
      phase,
      phaseLabel,
    });
  }

  return {
    date: iso,
    sleepBucket: pulse.sleep,
    peakWindow: `${shiftTimeString('09:00', state.profile?.clockShiftMinutes || 0)}-${shiftTimeString('12:30', state.profile?.clockShiftMinutes || 0)}`,
    dipWindow: `${shiftTimeString('14:00', state.profile?.clockShiftMinutes || 0)}-${shiftTimeString('16:00', state.profile?.clockShiftMinutes || 0)}`,
    secondWindWindow: `${shiftTimeString('17:30', state.profile?.clockShiftMinutes || 0)}-${shiftTimeString('20:30', state.profile?.clockShiftMinutes || 0)}`,
    windDownStart: shiftTimeString('22:30', state.profile?.clockShiftMinutes || 0),
    points,
  };
}

/* --------------------------------------------------------------------------
 * Smart .ics Syllabus & Timetable Importer
 * -------------------------------------------------------------------------- */

function parseICSTimestamp(rawValue) {
  if (!rawValue) return null;
  const val = String(rawValue).trim();
  const full = val.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})?(Z)?$/);
  if (full) {
    const [, y, mo, d, h, mi] = full;
    return { date: `${y}-${mo}-${d}`, time: `${h}:${mi}`, allDay: false };
  }
  const dateOnly = val.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (dateOnly) {
    const [, y, mo, d] = dateOnly;
    return { date: `${y}-${mo}-${d}`, time: '09:00', allDay: true };
  }
  return null;
}

export function parseICS(icsText) {
  if (typeof icsText !== 'string' || !icsText.includes('BEGIN:VEVENT')) {
    return [];
  }
  // Unfold RFC 5545 continuation lines
  const unfolded = icsText.replace(/\r\n[ \t]/g, '').replace(/\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const events = [];
  let current = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed === 'BEGIN:VEVENT') {
      current = {};
      continue;
    }
    if (trimmed === 'END:VEVENT') {
      if (current && current.summary && current.dtstart) {
        const start = parseICSTimestamp(current.dtstart);
        const end = parseICSTimestamp(current.dtend);
        if (start) {
          let durationMin = 60;
          if (end && end.date === start.date && !start.allDay) {
            const diff = timeToMinutes(end.time) - timeToMinutes(start.time);
            if (diff > 0) durationMin = diff;
          }
          const title = current.summary.replace(/\\,/g, ',').replace(/\\n/g, ' ').trim();
          const pillar = inferPillarFromText(`${title} ${current.description || ''}`);
          const isHighStakes = /\b(exam|minor|major|quiz|viva|tutorial|deadline|submission)\b/i.test(title);
          events.push(
            makeCalendarEvent({
              title,
              date: start.date,
              startTime: start.time,
              endTime: minutesToTime(timeToMinutes(start.time) + durationMin),
              durationMin,
              pillar,
              anchored: true,
              kind: /\b(exam|minor|major|quiz|viva)\b/i.test(title)
                ? 'exam'
                : /\b(tutorial|tut)\b/i.test(title)
                  ? 'tutorial'
                  : 'class',
              remindDaysBefore: isHighStakes ? 2 : 0,
              location: (current.location || '').replace(/\\,/g, ',').trim(),
              note: (current.description || '').replace(/\\n/g, ' ').trim(),
              source: 'ics',
            })
          );
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const keyPart = line.slice(0, colonIdx).toUpperCase();
    const valuePart = line.slice(colonIdx + 1).trim();
    const baseKey = keyPart.split(';')[0];

    if (baseKey === 'SUMMARY') current.summary = valuePart;
    else if (baseKey === 'DTSTART') current.dtstart = valuePart;
    else if (baseKey === 'DTEND') current.dtend = valuePart;
    else if (baseKey === 'LOCATION') current.location = valuePart;
    else if (baseKey === 'DESCRIPTION') current.description = valuePart;
    else if (baseKey === 'RRULE') current.rrule = valuePart;
  }

  return events;
}

export function importICSEvents(state, icsText) {
  const parsed = parseICS(icsText);
  const next = deepClone(state);
  if (!Array.isArray(next.calendarEvents)) next.calendarEvents = [];

  const existingKeys = new Set(
    next.calendarEvents.map((e) => `${e.date}|${e.startTime}|${e.title.toLowerCase()}`)
  );

  const added = [];
  for (const ev of parsed) {
    const key = `${ev.date}|${ev.startTime}|${ev.title.toLowerCase()}`;
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    next.calendarEvents.push(ev);
    added.push(ev);
  }

  next.calendarEvents.sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, parsedCount: parsed.length, addedCount: added.length, added };
}

/* --------------------------------------------------------------------------
 * Core Mutations (XP, Pulse, Context Mode, Stoic Deck, Circuit Breaker, Quests)
 * -------------------------------------------------------------------------- */

function recomputeProfileLevel(state) {
  const safe = Math.max(0, Math.round(Number(state.profile.totalXP) || 0));
  state.profile.totalXP = safe;
  const lvl = levelFromXP(safe);
  state.profile.level = lvl;
  state.profile.rankTitle = rankTitleForLevel(lvl);
  state.profile.updatedAt = new Date().toISOString();
}

function adjustXP(state, pillarId, delta) {
  const prevTotalLevel = state.profile.level || levelFromXP(state.profile.totalXP || 0);
  const p = state.pillars[pillarId] || state.pillars.vitality;
  const prevPillarLevel = p.level || pillarLevelFromXP(p.xp || 0);

  state.profile.totalXP = Math.max(0, Math.round((state.profile.totalXP || 0) + delta));
  p.xp = Math.max(0, Math.round((p.xp || 0) + delta));
  p.level = pillarLevelFromXP(p.xp);
  p.rankTitle = rankTitleForLevel(p.level);
  recomputeProfileLevel(state);

  return {
    leveledUp: state.profile.level > prevTotalLevel,
    newLevel: state.profile.level,
    newRankTitle: state.profile.rankTitle,
    pillarLeveledUp: p.level > prevPillarLevel,
    pillarId: p.id,
    pillarLevel: p.level,
    pillarRankTitle: p.rankTitle,
  };
}

export function isDayCleared(state, dateISO) {
  const log = state.dailyLogs?.[dateISO];
  if (!log) return false;
  const active = log.quests.filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode && q.tier !== 'side');
  if (active.length === 0) return false;
  return active.every((q) => q.completed);
}

export function setContextMode(state, modeId, dateISO = todayISO()) {
  if (!CONTEXT_MODE_MAP[modeId]) {
    throw new Error(`Unknown context mode: ${modeId}`);
  }
  const next = deepClone(state);
  next.profile.contextMode = modeId;
  syncWellbeingAndShieldPauses(next, dateISO);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, mode: CONTEXT_MODE_MAP[modeId], readiness: computeReadiness(next, dateISO) };
}

export function updatePulse(state, dateISO, pulsePatch = {}) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);

  const allowedSleep = new Set(PULSE_OPTIONS.sleep.map((o) => o.id));
  const allowedMind = new Set(PULSE_OPTIONS.mind.map((o) => o.id));
  const allowedEnergy = new Set(PULSE_OPTIONS.energy.map((o) => o.id));
  const allowedStress = new Set(PULSE_OPTIONS.stressTag.map((o) => o.id));

  if (pulsePatch.sleep && allowedSleep.has(pulsePatch.sleep)) {
    log.pulse.sleep = pulsePatch.sleep;
    const meta = PULSE_OPTIONS.sleep.find((o) => o.id === pulsePatch.sleep);
    log.pulse.sleepHours = meta ? meta.approxHours : 7;
  }
  if (Number.isFinite(Number(pulsePatch.sleepHours))) {
    const hrs = Math.max(2, Math.min(14, Number(pulsePatch.sleepHours)));
    log.pulse.sleepHours = hrs;
    log.pulse.sleep = hrs < 6.5 ? '<6.5h' : hrs < 7.6 ? '7h' : '8h+';
  }
  if (pulsePatch.energyLevel && ENERGY_LEVEL_MAP[pulsePatch.energyLevel]) {
    log.pulse.energyLevel = pulsePatch.energyLevel;
    log.pulse.energy = ENERGY_LEVEL_MAP[pulsePatch.energyLevel].legacyEnergy;
  } else if (pulsePatch.energy && allowedEnergy.has(pulsePatch.energy)) {
    log.pulse.energy = pulsePatch.energy;
    log.pulse.energyLevel = pulsePatch.energy === 'high' ? 'high' : pulsePatch.energy === 'low' ? 'low' : 'steady';
  }

  if (pulsePatch.stateWord && STATE_WORD_MAP[pulsePatch.stateWord]) {
    log.pulse.stateWord = pulsePatch.stateWord;
    log.pulse.mind = STATE_WORD_MAP[pulsePatch.stateWord].legacyMind;
  } else if (pulsePatch.mind && allowedMind.has(pulsePatch.mind)) {
    log.pulse.mind = pulsePatch.mind;
    log.pulse.stateWord = pulsePatch.mind === 'calm'
      ? 'Composed'
      : pulsePatch.mind === 'stretched'
        ? 'Stretched'
        : pulsePatch.mind === 'anxious'
          ? 'Heavy'
          : 'Restless';
  }

  if (pulsePatch.stressTag && allowedStress.has(pulsePatch.stressTag)) {
    log.pulse.stressTag = pulsePatch.stressTag;
  }

  syncWellbeingAndShieldPauses(next, dateISO);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, readiness: computeReadiness(next, dateISO) };
}

export function logStoicDeckResponse(state, dateISO, cardId, payload = {}) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  log.stoicDeck = log.stoicDeck || {};
  log.stoicDeck[cardId] = {
    ...payload,
    updatedAt: new Date().toISOString(),
  };
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, deck: log.stoicDeck };
}

export function logCircuitBreakerRun(state, dateISO, entry = {}) {
  const next = deepClone(state);
  if (!Array.isArray(next.circuitBreakerLogs)) next.circuitBreakerLogs = [];
  const item = {
    id: uid('cb'),
    date: isValidISO(dateISO) ? dateISO : todayISO(),
    trigger: String(entry.trigger || '').trim(),
    inControl: String(entry.inControl || '').trim(),
    outsideControl: String(entry.outsideControl || '').trim(),
    nextAction: String(entry.nextAction || '').trim(),
    completedAt: new Date().toISOString(),
  };
  next.circuitBreakerLogs.unshift(item);
  next.circuitBreakerLogs = next.circuitBreakerLogs.slice(0, 50);
  const rankMeta = adjustXP(next, 'philosophy', 15);
  return { state: next, item, xpAwarded: 15, ...rankMeta };
}

export function toggleQuest(state, dateISO, questId) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest) {
    return { state: next, xpDelta: 0, leveledUp: false, pillarLeveledUp: false, dayCleared: false };
  }

  const wasCleared = isDayCleared(next, dateISO);
  const readiness = computeReadiness(next, dateISO);
  const amount = effectiveQuestXP(quest, readiness);

  quest.completed = !quest.completed;
  if (quest.completed) {
    quest.completedAt = new Date().toISOString();
    quest.slipped = false;
    quest.frictionTag = null;
    quest.slipNote = '';
  } else {
    quest.completedAt = null;
  }

  const xpDelta = quest.completed ? amount : -amount;
  const rankMeta = adjustXP(next, quest.pillar, xpDelta);
  const nowCleared = isDayCleared(next, dateISO);

  return {
    state: next,
    quest,
    xpDelta,
    ...rankMeta,
    dayCleared: !wasCleared && nowCleared,
  };
}

export function addQuest(state, dateISO, questInput) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const title = String(questInput?.title || '').trim();
  if (!title) throw new Error('Quest title is required.');
  const q = makeQuest(questInput);
  log.quests.push(q);
  syncWellbeingAndShieldPauses(next, dateISO);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, quest: q };
}

export function updateQuest(state, dateISO, questId, patch) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest) return next;
  if (patch.title !== undefined && String(patch.title).trim()) quest.title = String(patch.title).trim();
  if (patch.tier && QUEST_TIER_META[patch.tier]) quest.tier = patch.tier;
  if (patch.pillar && PILLAR_MAP[patch.pillar]) quest.pillar = patch.pillar;
  if (patch.xp !== undefined) quest.xp = Math.max(5, Math.round(Number(patch.xp) || quest.xp));
  if (patch.timeSlot && TIME_SLOT_MAP[patch.timeSlot]) quest.timeSlot = patch.timeSlot;
  if (patch.scheduledStart !== undefined) {
    quest.scheduledStart = isValidTimeHHMM(patch.scheduledStart) ? patch.scheduledStart : null;
  }
  if (patch.durationMin !== undefined) quest.durationMin = Math.max(5, Math.round(Number(patch.durationMin) || quest.durationMin));
  if (Array.isArray(patch.tags)) quest.tags = patch.tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean);
  if (patch.nonEssential !== undefined) quest.nonEssential = Boolean(patch.nonEssential);
  if (patch.note !== undefined) quest.note = String(patch.note || '');
  if (patch.priority !== undefined) quest.priority = normalizePriority(patch.priority);
  if (Array.isArray(patch.objectives)) {
    quest.objectives = patch.objectives.map((o) => makeObjective(o)).filter((o) => o.title);
  }
  syncWellbeingAndShieldPauses(next, dateISO);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

const PRIORITY_RANK = { p1: 0, p2: 1, p3: 2 };

export function toggleQuestObjective(state, dateISO, questId, objectiveId) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest || !Array.isArray(quest.objectives)) {
    return { state: next, quest: quest || null, objective: null };
  }
  const objective = quest.objectives.find((o) => o.id === objectiveId);
  if (!objective) {
    return { state: next, quest, objective: null };
  }
  objective.done = !objective.done;
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, quest, objective };
}

export function addQuestObjective(state, dateISO, questId, { title, deadline = null } = {}) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Objective title is required.');
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest) {
    return { state: next, quest: null, objective: null };
  }
  if (!Array.isArray(quest.objectives)) quest.objectives = [];
  const objective = makeObjective({ title: cleanTitle, done: false, deadline });
  quest.objectives.push(objective);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, quest, objective };
}

export function addPillarObjective(state, dateISO, pillarId, { title, deadline = null } = {}) {
  const cleanTitle = String(title || '').trim();
  if (!cleanTitle) throw new Error('Objective title is required.');
  const targetPillar = PILLAR_MAP[pillarId] ? pillarId : 'academics';
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);

  const candidates = log.quests
    .filter((q) => q.pillar === targetPillar && !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode)
    .sort((a, b) => {
      if (Boolean(a.completed) !== Boolean(b.completed)) return a.completed ? 1 : -1;
      const pa = PRIORITY_RANK[normalizePriority(a.priority)] ?? 1;
      const pb = PRIORITY_RANK[normalizePriority(b.priority)] ?? 1;
      return pa - pb;
    });

  let quest = candidates[0] || null;
  if (!quest) {
    const pillarMeta = PILLAR_MAP[targetPillar];
    quest = makeQuest({
      title: `${pillarMeta.shortName} Focus Block`,
      tier: targetPillar === 'vitality' ? 'vitality' : 'main',
      pillar: targetPillar,
      priority: targetPillar === 'academics' ? 'p1' : targetPillar === 'commitments' ? 'p2' : 'p3',
      objectives: [],
    });
    log.quests.push(quest);
  }

  if (!Array.isArray(quest.objectives)) quest.objectives = [];
  const objective = makeObjective({ title: cleanTitle, done: false, deadline });
  quest.objectives.push(objective);
  syncWellbeingAndShieldPauses(next, dateISO);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, quest, objective };
}

export function setQuestPriority(state, dateISO, questId, priority) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest) {
    return { state: next, quest: null };
  }
  quest.priority = normalizePriority(priority);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, quest };
}

export function deleteQuest(state, dateISO, questId) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  log.quests = log.quests.filter((q) => q.id !== questId);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function markQuestSlipped(state, dateISO, questId, frictionTag, slipNote = '') {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest) return next;
  quest.slipped = true;
  quest.completed = false;
  quest.completedAt = null;
  quest.frictionTag = FRICTION_TAG_MAP[frictionTag] ? frictionTag : 'wrong_slot';
  quest.slipNote = String(slipNote || '').trim();
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function clearQuestSlip(state, dateISO, questId) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  const quest = log.quests.find((q) => q.id === questId);
  if (!quest) return next;
  quest.slipped = false;
  quest.frictionTag = null;
  quest.slipNote = '';
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function activateShield(state, dateISO, shieldId) {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  if (!shieldId || shieldId === 'none') {
    log.activeShield = null;
    syncWellbeingAndShieldPauses(next, dateISO);
    next.profile.updatedAt = new Date().toISOString();
    return { state: next, xpAwarded: 0, shield: null, toggledOff: true };
  }

  const shield = SHIELD_MAP[shieldId];
  if (!shield) throw new Error(`Unknown shield: ${shieldId}`);

  if (log.activeShield === shieldId) {
    log.activeShield = null;
    syncWellbeingAndShieldPauses(next, dateISO);
    next.profile.updatedAt = new Date().toISOString();
    return { state: next, xpAwarded: 0, shield, toggledOff: true };
  }

  log.activeShield = shieldId;
  let xpAwarded = 0;
  let rankMeta = {};
  if (!log.shieldRewarded) {
    log.shieldRewarded = true;
    xpAwarded = shield.disciplineXP;
    rankMeta = adjustXP(next, 'vitality', xpAwarded);
    next.profile.shieldCounts = next.profile.shieldCounts || {};
    next.profile.shieldCounts[shieldId] = (next.profile.shieldCounts[shieldId] || 0) + 1;
  }

  if (shieldId === 'party_recovery') {
    const hasRecovery = log.quests.some((q) => q.tags.includes('party_recovery'));
    if (!hasRecovery) {
      log.quests.unshift(
        makeQuest({
          title: '11 AM / 8h Sleep Recovery',
          tier: 'vitality',
          pillar: 'vitality',
          xp: 60,
          timeSlot: 'morning_lhc',
          durationMin: 480,
          tags: ['sleep', 'party_recovery'],
          note: 'Guilt-free recovery after a 3 AM party night.',
        })
      );
    }
  }

  syncWellbeingAndShieldPauses(next, dateISO);
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, xpAwarded, shield, toggledOff: false, ...rankMeta };
}

/* --------------------------------------------------------------------------
 * Bear-Style Journal & Philosophy/Dharma Explorer
 * -------------------------------------------------------------------------- */

export function addJournalEntry(state, entryInput = {}) {
  const next = deepClone(state);
  if (!Array.isArray(next.journalEntries)) next.journalEntries = [];
  const entry = makeJournalEntry(entryInput, todayISO());
  if (!entry.body && !entry.whatBotheredMe && !entry.minorChanges.length) {
    throw new Error('Write a short brain dump, minor change, or reflection first.');
  }
  next.journalEntries.unshift(entry);
  next.journalEntries.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const rankMeta = adjustXP(next, 'philosophy', 25);
  return { state: next, entry, xpAwarded: 25, ...rankMeta };
}

export function updateJournalEntry(state, entryId, patch = {}) {
  const next = deepClone(state);
  const entry = (next.journalEntries || []).find((e) => e.id === entryId);
  if (!entry) return next;
  if (patch.title !== undefined && String(patch.title).trim()) entry.title = String(patch.title).trim();
  if (patch.body !== undefined) entry.body = String(patch.body || '').trim();
  if (Array.isArray(patch.minorChanges)) {
    entry.minorChanges = patch.minorChanges.map((s) => String(s || '').trim()).filter(Boolean).slice(0, 4);
  }
  if (patch.whatBotheredMe !== undefined) entry.whatBotheredMe = String(patch.whatBotheredMe || '').trim();
  if (patch.inMyControl !== undefined) entry.inMyControl = String(patch.inMyControl || '').trim();
  if (patch.outsideMyControl !== undefined) entry.outsideMyControl = String(patch.outsideMyControl || '').trim();
  if (Array.isArray(patch.philosophyLenses)) {
    entry.philosophyLenses = patch.philosophyLenses.filter((id) => Boolean(PHILOSOPHY_LENS_MAP[id]));
  }
  if (patch.syncedToGDocsAt !== undefined) entry.syncedToGDocsAt = patch.syncedToGDocsAt;
  if (patch.gdocUrl !== undefined) entry.gdocUrl = patch.gdocUrl;
  entry.updatedAt = new Date().toISOString();
  next.profile.updatedAt = entry.updatedAt;
  return next;
}

export function deleteJournalEntry(state, entryId) {
  const next = deepClone(state);
  next.journalEntries = (next.journalEntries || []).filter((e) => e.id !== entryId);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function markJournalSynced(state, { syncedAt = new Date().toISOString(), gdocUrl = null, entryIds = null } = {}) {
  const next = deepClone(state);
  const idSet = Array.isArray(entryIds) ? new Set(entryIds) : null;
  for (const e of (next.journalEntries || [])) {
    if (!idSet || idSet.has(e.id)) {
      e.syncedToGDocsAt = syncedAt;
      if (gdocUrl) e.gdocUrl = gdocUrl;
    }
  }
  next.profile.updatedAt = syncedAt;
  return next;
}

export function getPhilosophyLensStats(state) {
  const entries = Array.isArray(state.journalEntries) ? state.journalEntries : [];
  const counts = Object.fromEntries(PHILOSOPHY_LENSES.map((l) => [l.id, { ...l, count: 0, recentDates: [] }]));
  let totalTags = 0;

  for (const e of entries) {
    for (const lensId of (e.philosophyLenses || [])) {
      if (counts[lensId]) {
        counts[lensId].count += 1;
        counts[lensId].recentDates.push(e.date);
        totalTags += 1;
      }
    }
  }

  const breakdown = Object.values(counts)
    .map((item) => ({
      ...item,
      sharePct: totalTags > 0 ? Math.round((item.count / totalTags) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const topLens = breakdown[0]?.count > 0 ? breakdown[0] : null;
  return {
    totalEntries: entries.length,
    totalTags,
    topLens,
    breakdown,
  };
}

/* --------------------------------------------------------------------------
 * Opal Focus Sanctuary & Mindful Distraction Intercepts
 * -------------------------------------------------------------------------- */

export function logFocusSession(state, input = {}) {
  const next = deepClone(state);
  if (!Array.isArray(next.focusSessions)) next.focusSessions = [];
  const mode = ['pomodoro_25', 'pomodoro_50', 'flow'].includes(input.mode) ? input.mode : 'pomodoro_25';
  const plannedMin = Math.max(5, Math.min(240, Math.round(Number(input.plannedMin) || (mode === 'pomodoro_50' ? 50 : 25))));
  const actualMin = Math.max(1, Math.min(300, Math.round(Number(input.actualMin) || plannedMin)));
  const pillar = PILLAR_MAP[input.pillar] ? input.pillar : 'academics';
  const date = isValidISO(input.date) ? input.date : todayISO();
  const interceptsResisted = Math.max(0, Math.round(Number(input.interceptsResisted) || 0));

  const session = {
    id: uid('fs'),
    date,
    mode,
    plannedMin,
    actualMin,
    questId: input.questId || null,
    questTitle: String(input.questTitle || 'Deep Focus Block').trim(),
    pillar,
    interceptsResisted,
    completed: input.completed !== undefined ? Boolean(input.completed) : true,
    startedAt: input.startedAt || new Date(Date.now() - actualMin * 60000).toISOString(),
    endedAt: input.endedAt || new Date().toISOString(),
    note: String(input.note || '').trim(),
  };

  next.focusSessions.unshift(session);
  next.focusSessions = next.focusSessions.slice(0, 120);
  next.profile.focusMinutesTotal = (Number(next.profile.focusMinutesTotal) || 0) + actualMin;
  next.focusStats = next.focusStats || { totalIntercepts: 0, totalSessions: 0 };
  next.focusStats.totalSessions = (Number(next.focusStats.totalSessions) || 0) + 1;
  next.focusStats.totalIntercepts = (Number(next.focusStats.totalIntercepts) || 0) + interceptsResisted;

  const xpAwarded = Math.max(15, Math.min(60, Math.round(actualMin * 0.6)));
  const rankMeta = adjustXP(next, pillar, xpAwarded);
  return { state: next, session, xpAwarded, ...rankMeta };
}

export function logFrictionIntercept(state, dateISO, input = {}) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const next = deepClone(state);
  const log = ensureDayLog(next, iso);
  const item = {
    id: uid('int'),
    trigger: String(input.trigger || 'urge_to_switch').trim(),
    resisted: input.resisted !== undefined ? Boolean(input.resisted) : true,
    note: String(input.note || '').trim(),
    at: new Date().toISOString(),
  };
  log.intercepts.push(item);
  next.focusStats = next.focusStats || { totalIntercepts: 0, totalSessions: 0 };
  next.focusStats.totalIntercepts = (Number(next.focusStats.totalIntercepts) || 0) + 1;
  next.profile.updatedAt = item.at;
  return { state: next, item, totalIntercepts: next.focusStats.totalIntercepts };
}

/* --------------------------------------------------------------------------
 * Camera / Image Inbox
 * -------------------------------------------------------------------------- */

export function addInboxMediaItem(state, itemInput = {}) {
  const next = deepClone(state);
  if (!Array.isArray(next.inboxMedia)) next.inboxMedia = [];
  const item = {
    id: itemInput.id || uid('img'),
    filename: String(itemInput.filename || 'capture.jpg'),
    url: String(itemInput.url || ''),
    mimeType: String(itemInput.mimeType || 'image/jpeg'),
    caption: String(itemInput.caption || '').trim(),
    date: isValidISO(itemInput.date) ? itemInput.date : todayISO(),
    status: ['pending', 'discussed', 'archived'].includes(itemInput.status) ? itemInput.status : 'pending',
    agentNotes: String(itemInput.agentNotes || '').trim(),
    createdAt: itemInput.createdAt || new Date().toISOString(),
  };
  next.inboxMedia.unshift(item);
  next.profile.updatedAt = item.createdAt;
  return { state: next, item };
}

export function resolveInboxMediaItem(state, id, patch = {}) {
  const next = deepClone(state);
  const item = (next.inboxMedia || []).find((m) => m.id === id);
  if (!item) return next;
  if (['pending', 'discussed', 'archived'].includes(patch.status)) item.status = patch.status;
  if (patch.agentNotes !== undefined) item.agentNotes = String(patch.agentNotes || '').trim();
  if (patch.caption !== undefined) item.caption = String(patch.caption || '').trim();
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

/* --------------------------------------------------------------------------
 * Milestones, Sunsets, Schedule & Shutdown
 * -------------------------------------------------------------------------- */

export function incrementMilestone(state, milestoneId, delta = 1) {
  const next = deepClone(state);
  const ms = next.weeklyMilestones.find((m) => m.id === milestoneId);
  if (!ms) return next;
  ms.current = Math.max(0, Math.round((Number(ms.current || 0) + Number(delta || 0)) * 10) / 10);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function addMilestone(state, input) {
  const next = deepClone(state);
  const title = String(input?.title || '').trim();
  if (!title) throw new Error('Milestone title is required.');
  const ms = {
    id: uid('ms'),
    arcId: input.arcId || next.monthlyArcs.find((a) => a.status === 'active')?.id || next.monthlyArcs[0]?.id,
    pillar: PILLAR_MAP[input.pillar] ? input.pillar : 'commitments',
    title,
    target: Math.max(1, Number(input.target) || 1),
    current: Math.max(0, Number(input.current) || 0),
    unit: String(input.unit || 'h').trim() || 'h',
  };
  next.weeklyMilestones.push(ms);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function deleteMilestone(state, milestoneId) {
  const next = deepClone(state);
  next.weeklyMilestones = next.weeklyMilestones.filter((m) => m.id !== milestoneId);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function updateSunsetProgress(state, sunsetId, progressPct) {
  const next = deepClone(state);
  const s = next.sunsets.find((x) => x.id === sunsetId);
  if (!s) return next;
  s.progressPct = Math.max(0, Math.min(100, Math.round(Number(progressPct) || 0)));
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function setWeekParity(state, parity) {
  const next = deepClone(state);
  next.profile.activeWeekParity = parity === 'B' ? 'B' : 'A';
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function shiftScheduleClock(state, deltaMinutes) {
  const next = deepClone(state);
  const delta = Math.round(Number(deltaMinutes) || 0);
  const prevShift = Number(next.profile.clockShiftMinutes) || 0;
  const clampedShift = Math.max(-120, Math.min(120, prevShift + delta));
  const actualDelta = clampedShift - prevShift;
  if (actualDelta === 0) return next;

  next.profile.clockShiftMinutes = clampedShift;
  for (const parity of ['weekA', 'weekB']) {
    const week = next.scheduleTemplate?.[parity];
    if (!week) continue;
    for (const dk of DAY_KEYS) {
      if (!Array.isArray(week[dk])) continue;
      week[dk] = week[dk].map((slot) => ({
        ...slot,
        start: shiftTimeString(slot.start, actualDelta),
        end: shiftTimeString(slot.end, actualDelta),
      }));
    }
  }
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function addScheduleSlot(state, parity, dayKey, slotInput) {
  const next = deepClone(state);
  const pk = parity === 'weekB' || parity === 'B' ? 'weekB' : 'weekA';
  if (!DAY_KEYS.includes(dayKey)) throw new Error('Invalid day key.');
  const title = String(slotInput?.title || '').trim();
  if (!title) throw new Error('Slot title is required.');
  const slot = {
    id: uid('sl'),
    start: /^\d{2}:\d{2}$/.test(slotInput.start) ? slotInput.start : '14:00',
    end: /^\d{2}:\d{2}$/.test(slotInput.end) ? slotInput.end : '15:00',
    title,
    pillar: PILLAR_MAP[slotInput.pillar] ? slotInput.pillar : 'academics',
    kind: String(slotInput.kind || 'focus'),
    protected: Boolean(slotInput.protected),
    anchored: slotInput.anchored !== undefined ? Boolean(slotInput.anchored) : Boolean(slotInput.protected),
  };
  next.scheduleTemplate[pk][dayKey].push(slot);
  next.scheduleTemplate[pk][dayKey].sort((a, b) => a.start.localeCompare(b.start));
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function updateScheduleSlot(state, parity, dayKey, slotId, patch) {
  const next = deepClone(state);
  const pk = parity === 'weekB' || parity === 'B' ? 'weekB' : 'weekA';
  const slots = next.scheduleTemplate?.[pk]?.[dayKey];
  if (!Array.isArray(slots)) return next;
  const s = slots.find((x) => x.id === slotId);
  if (!s) return next;
  if (patch.title !== undefined && String(patch.title).trim()) s.title = String(patch.title).trim();
  if (/^\d{2}:\d{2}$/.test(patch.start)) s.start = patch.start;
  if (/^\d{2}:\d{2}$/.test(patch.end)) s.end = patch.end;
  if (patch.pillar && PILLAR_MAP[patch.pillar]) s.pillar = patch.pillar;
  if (patch.protected !== undefined) s.protected = Boolean(patch.protected);
  if (patch.anchored !== undefined) s.anchored = Boolean(patch.anchored);
  slots.sort((a, b) => a.start.localeCompare(b.start));
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function deleteScheduleSlot(state, parity, dayKey, slotId) {
  const next = deepClone(state);
  const pk = parity === 'weekB' || parity === 'B' ? 'weekB' : 'weekA';
  if (!Array.isArray(next.scheduleTemplate?.[pk]?.[dayKey])) return next;
  next.scheduleTemplate[pk][dayKey] = next.scheduleTemplate[pk][dayKey].filter((x) => x.id !== slotId);
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

export function markNightlyShutdownDone(state, dateISO, note = '') {
  const next = deepClone(state);
  const log = ensureDayLog(next, dateISO);
  log.shutdownDone = true;
  if (note !== undefined && String(note).trim()) log.note = String(note).trim();
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

/* --------------------------------------------------------------------------
 * HabitKit 90-Day OLED Heatmap, Resilient Momentum & Arc Reviews
 * -------------------------------------------------------------------------- */

export function computeHeatmapData(state, refDate = todayISO(), days = 90) {
  const endDate = todayISO(refDate);
  const totalDays = Math.max(7, Math.min(365, Math.round(Number(days) || 90)));
  const startDate = addDaysISO(endDate, -(totalDays - 1));

  const journalDates = new Set((state.journalEntries || []).map((e) => e.date));
  const focusByDate = {};
  for (const s of (state.focusSessions || [])) {
    focusByDate[s.date] = (focusByDate[s.date] || 0) + (Number(s.actualMin) || 0);
  }

  const cells = [];
  let activeDays = 0;
  let intensitySum = 0;

  for (let i = 0; i < totalDays; i += 1) {
    const iso = addDaysISO(startDate, i);
    const log = state.dailyLogs?.[iso];
    const hasJournal = journalDates.has(iso);
    const focusMin = focusByDate[iso] || 0;
    const activeQuests = (log?.quests || []).filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
    const completedCount = activeQuests.filter((q) => q.completed).length;
    const vitalityDone = (log?.quests || []).filter((q) => q.tier === 'vitality' && q.completed).length;
    const shieldActive = Boolean(log?.activeShield);

    const ratio = activeQuests.length > 0 ? completedCount / activeQuests.length : 0;
    let intensity = 0;
    if (completedCount === 0 && !shieldActive && !hasJournal && focusMin === 0) {
      intensity = 0;
    } else if (ratio >= 0.9 || (shieldActive && vitalityDone > 0 && ratio >= 0.7)) {
      intensity = 4;
    } else if (ratio >= 0.65 || focusMin >= 50) {
      intensity = 3;
    } else if (ratio >= 0.35 || vitalityDone > 0 || hasJournal) {
      intensity = 2;
    } else {
      intensity = 1;
    }

    if (intensity > 0) activeDays += 1;
    intensitySum += intensity;

    cells.push({
      date: iso,
      label: formatShortDate(iso),
      weekday: getDayKeyFromISO(iso),
      weekIndex: Math.floor(i / 7),
      intensity,
      completedCount,
      totalCount: activeQuests.length,
      vitalityDone,
      shieldActive,
      hasJournal,
      focusMin,
    });
  }

  return {
    days: totalDays,
    startDate,
    endDate,
    activeDays,
    avgIntensity: Number((intensitySum / totalDays).toFixed(2)),
    cells,
  };
}

/**
 * Exponentially weighted moving momentum (0..100).
 * Never snaps to 0 on a single missed day — honors rest shields & recovery.
 */
export function computeMomentumScore(state, refDate = todayISO(), windowDays = 14) {
  const endDate = todayISO(refDate);
  const decay = 0.85;
  let weightedSum = 0;
  let weightTotal = 0;
  let activeDays = 0;
  let shieldedDays = 0;
  let missedDays = 0;

  let recentSum = 0;
  let olderSum = 0;

  for (let i = 0; i < windowDays; i += 1) {
    const iso = addDaysISO(endDate, -i);
    const log = state.dailyLogs?.[iso];
    const weight = Math.pow(decay, i);
    weightTotal += weight;

    let dayVal = 0;
    if (log) {
      const active = (log.quests || []).filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
      const completed = active.filter((q) => q.completed).length;
      const ratio = active.length > 0 ? completed / active.length : 0;
      const shieldBoost = log.activeShield ? 0.35 : 0;
      const shutdownBoost = log.shutdownDone ? 0.12 : 0;
      dayVal = Math.min(1, ratio * 0.82 + shieldBoost + shutdownBoost);
      if (log.activeShield) shieldedDays += 1;
    }

    if (dayVal >= 0.2) activeDays += 1;
    else missedDays += 1;

    weightedSum += dayVal * weight;
    if (i < 5) recentSum += dayVal;
    else if (i < 10) olderSum += dayVal;
  }

  const score = Math.max(0, Math.min(100, Math.round((weightedSum / Math.max(0.001, weightTotal)) * 100)));
  const trend = recentSum > olderSum + 0.35 ? 'rising' : recentSum < olderSum - 0.35 ? 'easing' : 'steady';
  const resilienceNote = score >= 75
    ? 'Strong resilient rhythm. One off day cannot erase this base.'
    : score >= 50
      ? 'Steady footing. Keep Vitality and 2-3 clean Main Quests moving.'
      : 'Rebuilding calmly. Protect sleep and stack one small win today.';

  return {
    score,
    trend,
    windowDays,
    activeDays14d: activeDays,
    shieldedDays14d: shieldedDays,
    missedDays14d: missedDays,
    resilienceNote,
  };
}

export function computeRollingConsistency(state, refDate = todayISO(), days = 7) {
  let scoreSum = 0;
  let counted = 0;
  let shieldedDays = 0;
  let vitalityHits = 0;

  for (let i = 0; i < days; i += 1) {
    const iso = addDaysISO(refDate, -i);
    const log = state.dailyLogs?.[iso];
    if (!log) continue;
    counted += 1;
    const readiness = computeReadiness(state, iso);
    const active = log.quests.filter((q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode);
    const completed = active.filter((q) => q.completed);
    const vitality = log.quests.filter((q) => q.tier === 'vitality');
    const vitalityDone = vitality.filter((q) => q.completed).length;
    if (vitalityDone > 0) vitalityHits += 1;
    if (log.activeShield) shieldedDays += 1;

    const compRatio = active.length ? completed.length / active.length : 0.7;
    const sweetBonus = readiness.paceZone === 'sweet_spot' ? 0.25 : readiness.paceZone === 'overheating' ? 0.05 : 0.1;
    const shieldBonus = log.activeShield ? 0.25 : 0;
    const dayScore = Math.min(1, compRatio * 0.65 + sweetBonus + shieldBonus);
    scoreSum += dayScore;
  }

  const score = counted ? Math.round((scoreSum / counted) * 100) : 70;
  return {
    score: Math.max(0, Math.min(100, score)),
    daysLogged: counted,
    shieldedDays,
    vitalityHits,
  };
}

export function computeTrendSeries(state, refDate = todayISO(), days = 7) {
  const points = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const iso = addDaysISO(refDate, -i);
    const log = state.dailyLogs?.[iso];
    if (!log) {
      points.push({ iso, label: formatShortDate(iso), hasData: false, readinessScore: null, tier: null, sleep: null });
      continue;
    }
    const r = computeReadiness(state, iso);
    const p = normalizePulse(log.pulse);
    const sleepPts = p.sleep === '8h+' ? 34 : p.sleep === '7h' ? 24 : 10;
    const mindPts = p.mind === 'calm' ? 34 : p.mind === 'okay' ? 24 : p.mind === 'stretched' ? 14 : 6;
    const energyPts = p.energy === 'high' ? 32 : p.energy === 'medium' ? 22 : 10;
    points.push({
      iso,
      label: formatShortDate(iso),
      hasData: true,
      readinessScore: sleepPts + mindPts + energyPts,
      tier: r.tier,
      sleep: p.sleep,
      mind: p.mind,
      energy: p.energy,
      energyLevel: p.energyLevel,
      stateWord: p.stateWord,
      shield: log.activeShield,
    });
  }
  return points;
}

export function computePillarBalance(state, refDate = todayISO(), days = 7) {
  const counts = {};
  const totals = {};
  for (const p of PILLARS) {
    counts[p.id] = 0;
    totals[p.id] = 0;
  }

  for (let i = 0; i < days; i += 1) {
    const iso = addDaysISO(refDate, -i);
    const log = state.dailyLogs?.[iso];
    if (!log) continue;
    for (const q of log.quests) {
      if (q.pausedByWellbeing || q.pausedByShield || q.pausedByMode) continue;
      totals[q.pillar] = (totals[q.pillar] || 0) + 1;
      if (q.completed) counts[q.pillar] = (counts[q.pillar] || 0) + 1;
    }
  }

  const scores = PILLARS.map((p) => {
    const total = totals[p.id] || 0;
    const done = counts[p.id] || 0;
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;
    return {
      ...p,
      completed: done,
      total,
      pct,
      xp: state.pillars[p.id]?.xp || 0,
      level: state.pillars[p.id]?.level || 1,
      rankTitle: state.pillars[p.id]?.rankTitle || RANK_TITLES[0],
    };
  });

  const withData = scores.filter((s) => s.total > 0);
  const lowest = withData.length ? [...withData].sort((a, b) => a.pct - b.pct)[0] : null;
  const highest = withData.length ? [...withData].sort((a, b) => b.pct - a.pct)[0] : null;

  let insight = 'Log a few quests to see your 6-pillar mastery radar come alive.';
  if (lowest && highest) {
    if (lowest.id === 'ai_fluency' && lowest.pct < 60) {
      insight = 'AI Fluency is light right now — completely intentional under the zero-KPI rule.';
    } else if (lowest.pct < 55) {
      insight = `${lowest.shortName} is trailing (${lowest.pct}%). Slot one clean 30m block rather than pushing late.`;
    } else {
      insight = `Balanced rhythm led by ${highest.shortName} (${highest.pct}%). Keep honoring the 8h sleep floor.`;
    }
  }

  return { scores, lowest, highest, insight };
}

export function computeTimeOfDayEfficiency(state, refDate = todayISO(), days = 14) {
  const map = {};
  for (const s of TIME_SLOTS) {
    map[s.id] = { ...s, completed: 0, slipped: 0, total: 0, pct: 0 };
  }

  for (let i = 0; i < days; i += 1) {
    const iso = addDaysISO(refDate, -i);
    const log = state.dailyLogs?.[iso];
    if (!log) continue;
    for (const q of log.quests) {
      if (q.pausedByWellbeing || q.pausedByShield || q.pausedByMode) continue;
      const bucket = map[q.timeSlot] || map.evening;
      bucket.total += 1;
      if (q.completed) bucket.completed += 1;
      if (q.slipped) bucket.slipped += 1;
    }
  }

  const slots = TIME_SLOTS.map((s) => {
    const row = map[s.id];
    row.pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
    return row;
  });

  const active = slots.filter((s) => s.total > 0);
  const best = active.length ? [...active].sort((a, b) => b.pct - a.pct)[0] : null;
  const weakest = active.length ? [...active].sort((a, b) => a.pct - b.pct)[0] : null;

  const insight = best && weakest && best.id !== weakest.id
    ? `${best.label} (${best.pct}%) outperforms ${weakest.label} (${weakest.pct}%). Shift heavy blocks earlier.`
    : 'Track quest completions and slips across slots to surface your peak window.';

  return { slots, best, weakest, insight };
}

export function computeFrictionLeaks(state, refDate = todayISO(), days = 14) {
  const counts = {};
  for (const t of FRICTION_TAGS) counts[t.id] = { ...t, count: 0 };

  for (let i = 0; i < days; i += 1) {
    const iso = addDaysISO(refDate, -i);
    const log = state.dailyLogs?.[iso];
    if (!log) continue;
    for (const q of log.quests) {
      if (q.slipped && q.frictionTag && counts[q.frictionTag]) {
        counts[q.frictionTag].count += 1;
      }
    }
  }

  return Object.values(counts)
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function computeSunsetCountdowns(state, refDate = todayISO()) {
  return (state.sunsets || []).map((s) => {
    const daysLeft = daysBetweenISO(refDate, s.date);
    return {
      ...s,
      daysLeft,
      isPast: daysLeft < 0,
      isUrgent: daysLeft >= 0 && daysLeft <= 14,
      dateLabel: formatShortDate(s.date),
    };
  });
}

export function computeArcReview(state, refDate = todayISO(), period = 'weekly') {
  const iso = todayISO(refDate);
  const days = period === 'daily' ? 1 : 7;
  const momentum = computeMomentumScore(state, iso, 14);
  const consistency = computeRollingConsistency(state, iso, days);
  const pillarBalance = computePillarBalance(state, iso, days);
  const frictionLeaks = computeFrictionLeaks(state, iso, period === 'daily' ? 1 : 14);
  const sunsets = computeSunsetCountdowns(state, iso);
  const philosophyStats = getPhilosophyLensStats(state);

  let overloadDays = 0;
  let scopeCreepFlags = [];
  let completedTotal = 0;
  let scheduledTotal = 0;

  for (let i = 0; i < days; i += 1) {
    const dISO = addDaysISO(iso, -i);
    const log = state.dailyLogs?.[dISO];
    if (!log) continue;
    const r = computeReadiness(state, dISO);
    if (r.isOverloaded) overloadDays += 1;
    for (const q of log.quests) {
      if (q.pausedByWellbeing || q.pausedByShield || q.pausedByMode) continue;
      scheduledTotal += 1;
      if (q.completed) completedTotal += 1;
      if (/\b(politics|agency|client|cold outreach)\b/i.test(q.title)) {
        scopeCreepFlags.push(`Paused/Out item crept in on ${dISO}: "${q.title}"`);
      }
    }
  }

  if (overloadDays >= 2) {
    scopeCreepFlags.push(`Main Quest cap exceeded on ${overloadDays} of the last ${days} days.`);
  }

  const focusMinutesWindow = (state.focusSessions || [])
    .filter((s) => daysBetweenISO(s.date, iso) >= 0 && daysBetweenISO(s.date, iso) < days)
    .reduce((acc, s) => acc + (Number(s.actualMin) || 0), 0);

  const recommendations = [];
  if (scopeCreepFlags.length) {
    recommendations.push('Trim one non-essential commitment immediately before next week starts.');
  } else {
    recommendations.push('Scope-creep guardrails held clean. Keep academics wrapped by 7:30 PM.');
  }
  if (frictionLeaks[0]) {
    recommendations.push(`Primary leak: ${frictionLeaks[0].label} (${frictionLeaks[0].count}x) — ${frictionLeaks[0].advice}`);
  } else {
    recommendations.push('Friction leaks are quiet. Preserve your Protected Wednesday night.');
  }

  return {
    period,
    refDate: iso,
    days,
    completedTotal,
    scheduledTotal,
    completionPct: scheduledTotal > 0 ? Math.round((completedTotal / scheduledTotal) * 100) : 0,
    focusMinutesWindow,
    momentum,
    consistency,
    pillarBalance,
    frictionLeaks,
    sunsets,
    philosophyStats,
    overloadDays,
    scopeCreepAlert: scopeCreepFlags.length > 0,
    scopeCreepFlags,
    recommendations,
  };
}

/* --------------------------------------------------------------------------
 * Antigravity Live Personal Context Compiler (STRICTLY excludes stressTag!)
 * -------------------------------------------------------------------------- */

export function compileAntigravityContextMarkdown(state, refDate = todayISO()) {
  const iso = todayISO(refDate);
  const log = state.dailyLogs?.[iso];
  const readiness = computeReadiness(state, iso);
  const momentum = computeMomentumScore(state, iso, 14);
  const reminders = getActiveReminders(state, iso);
  const timeline = getTimelineForDate(state, iso);
  const gaps = matchCampusGaps(state, iso).gaps;
  const sunsets = computeSunsetCountdowns(state, iso);
  const phStats = getPhilosophyLensStats(state);
  const recentJournals = (state.journalEntries || []).slice(0, 3);
  const pendingImages = (state.inboxMedia || []).filter((m) => m.status === 'pending');

  const lines = [
    `# QuestOS Live Personal Context — ${state.profile?.name || 'Mohnish'} (${iso})`,
    ``,
    `> Auto-compiled for Antigravity. Local-only stress tags are strictly excluded.`,
    ``,
    `## 1. Current Operating State`,
    `- **Context Mode:** ${CONTEXT_MODE_MAP[readiness.contextMode]?.label || 'Normal'}`,
    `- **Bandwidth & State:** ${readiness.energyLevel} / ${readiness.stateWord} (~${readiness.capacityPct}% capacity · ${readiness.label})`,
    `- **Sleep Reserve:** ${readiness.sleep} (${readiness.sleepDebtAdvisory.label})`,
    `- **Resilient Momentum (14d EWMA):** ${momentum.score}/100 (${momentum.trend}, ${momentum.activeDays14d}/14 active days, ${momentum.shieldedDays14d} shielded)`,
    `- **Level:** Lv.${state.profile?.level || 1} (${state.profile?.rankTitle || 'Initiate'}) · Total Focus Logged: ${state.profile?.focusMinutesTotal || 0}m`,
    `- **Stoic Anchor:** ${readiness.stoicGuidance}`,
    ``,
    `## 2. Active Advance Reminders`,
    ...(reminders.length
      ? reminders.map((r) => `- **${r.urgencyLabel}** — ${r.title} (${r.date} ${r.startTime}${r.location ? ` @ ${r.location}` : ''})`)
      : ['- No advance reminders triggered today.']),
    ``,
    `## 3. Today's Hybrid Timeline (${iso} · Anchored vs Flex)`,
    ...(timeline.length
      ? timeline.map((b) => `- ${b.startTime}-${b.endTime} [${b.anchored ? 'ANCHORED' : 'FLEX'}] ${b.title} (${b.pillar})`)
      : ['- Open timeline.']),
    ``,
    `## 4. Open Campus Gap Windows`,
    ...(gaps.length
      ? gaps.map((g) => `- ${g.startTime}-${g.endTime} (${g.durationMin}m): best fit -> ${g.suggestedQuests.map((q) => q.title).join(', ') || 'Open'} OR "${g.socialOption.title}"`)
      : ['- No >=40m open gaps remaining today.']),
    ``,
    `## 5. Today's Quests`,
    ...((log?.quests || []).length
      ? log.quests.map((q) => {
          const st = q.completed ? 'DONE' : (q.pausedByWellbeing || q.pausedByShield || q.pausedByMode) ? 'PAUSED' : q.slipped ? `SLIPPED(${q.frictionTag})` : 'OPEN';
          return `- [${st}] (${q.tier}/${q.pillar}/${q.durationMin}m) ${q.title}`;
        })
      : ['- None logged.']),
    ``,
    `## 6. Hard Sunsets`,
    ...sunsets.map((s) => `- **${s.title}:** ${s.date} (${s.daysLeft}d left, ${s.progressPct}% done)`),
    ``,
    `## 7. Recent Bear Journal Dumps & 1-2 Minor Changes`,
    ...(recentJournals.length
      ? recentJournals.flatMap((j) => [
          `### ${j.date} — ${j.title}`,
          j.body ? `${j.body}` : '',
          j.minorChanges.length ? `- **Minor changes:** ${j.minorChanges.join(' | ')}` : '',
          j.whatBotheredMe ? `- **What bothered me:** ${j.whatBotheredMe}` : '',
          j.inMyControl ? `- **In control:** ${j.inMyControl}` : '',
          j.outsideMyControl ? `- **Outside control:** ${j.outsideMyControl}` : '',
          j.philosophyLenses.length ? `- **Lenses:** ${j.philosophyLenses.join(', ')}` : '',
        ].filter(Boolean))
      : ['- No journal entries logged yet.']),
    ``,
    `## 8. Philosophy & Dharma Affinity`,
    ...phStats.breakdown.filter((b) => b.count > 0).map((b) => `- **${b.name}:** ${b.count} entries (${b.sharePct}%)`),
    ``,
    `## 9. Agentic Camera / Image Inbox (${pendingImages.length} pending)`,
    ...(pendingImages.length
      ? pendingImages.map((m) => `- [${m.date}] ${m.filename}: ${m.caption || 'No caption'} (${m.url})`)
      : ['- No pending images awaiting discussion.']),
  ];

  return lines.join('\n');
}

export function buildAntigravitySessionBrief(state, dateISO = todayISO()) {
  const iso = todayISO(dateISO);
  const log = state.dailyLogs?.[iso];
  const readiness = computeReadiness(state, iso);
  const modeLabel = CONTEXT_MODE_MAP[readiness.contextMode]?.label || 'Normal';
  const vacation = getVacationFreeBlocks(state, iso);
  const rings = computePriorityRings(state, iso);
  const sanctuary = computeSanctuaryProgress(state, iso);
  const reading = normalizeReadingSession(state.readingSession);

  const activeQuests = (log?.quests || []).filter(
    (q) => !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode
  );
  const grouped = { p1: [], p2: [], p3: [] };
  for (const q of activeQuests) {
    const pKey = normalizePriority(q.priority);
    grouped[pKey].push(q);
  }

  const formatQuestLines = (list) => {
    if (!list.length) return ['- None scheduled'];
    return list.flatMap((q) => {
      const status = q.completed ? 'DONE' : 'OPEN';
      const head = `- [${status}] ${q.title} (${q.pillar}, ${q.durationMin}m)`;
      const openObjs = (q.objectives || []).filter((o) => !o.done);
      if (!openObjs.length) return [head];
      return [
        head,
        ...openObjs.map((o) => `  - [ ] ${o.title}${o.deadline ? ` (due ${o.deadline})` : ''}`),
      ];
    });
  };

  const lines = [
    `# Antigravity Session Brief — ${state.profile?.name || 'Mohnish'} (${iso})`,
    '',
    '> Concise focus handoff. Local-only stress tags are strictly excluded.',
    '',
    `- **Context Mode:** ${modeLabel}`,
    `- **Vacation Status:** ${vacation.isVacation ? `Active through ${vacation.vacationUntil} (${vacation.daysUntilClasses}d until classes resume; ${vacation.freeBlocks.length} open blocks)` : `Regular semester schedule (classes resumed after ${vacation.vacationUntil})`}`,
    `- **Active Sanctuary World:** ${sanctuary.activeWorld.title} (${sanctuary.tendedToday} tended today, ${sanctuary.totalTended} total)`,
    '',
    '## Priority Rings (Trailing 7d)',
    `- **Total Devoted:** ${rings.totalHours}h`,
    ...rings.rings.map((r) => `- **${r.shortLabel} (${r.label}):** ${r.hoursDone}h / ${r.hoursTarget}h (${r.pct}%)${r.topObjective ? ` — next: ${r.topObjective}` : ''}`),
    '',
    '## Today\'s Quests & Open Objectives',
    '### P1',
    ...formatQuestLines(grouped.p1),
    '### P2',
    ...formatQuestLines(grouped.p2),
    '### P3',
    ...formatQuestLines(grouped.p3),
    '',
    '## Reading Session',
    `- **Current Book:** ${reading.title} (p. ${reading.pageCurrent}/${reading.pageTotal}, ${reading.minutesToday}m today)`,
    ...(reading.articles.length ? [`- **Saved Articles:** ${reading.articles.join(' · ')}`] : []),
  ];

  return lines.join('\n');
}

/* --------------------------------------------------------------------------
 * v4 Vacation Free Blocks, Priority Rings, Living Sanctuary & Reading
 * -------------------------------------------------------------------------- */

function isSleepQuest(q) {
  if (!q) return false;
  if (Array.isArray(q.tags) && q.tags.includes('sleep')) return true;
  return /\bsleep\b/i.test(String(q.title || ''));
}

export function getVacationFreeBlocks(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const isVacation = iso <= VACATION_UNTIL_ISO;
  const daysUntilClasses = isVacation ? Math.max(0, daysBetweenISO(iso, VACATION_UNTIL_ISO)) : 0;

  const timeline = getTimelineForDate(state, iso);
  const anchors = isVacation
    ? timeline.filter((b) => !(b.source === 'template' && (b.kind === 'class' || b.kind === 'lecture' || b.kind === 'tutorial')))
    : timeline;

  const dayStart = 8 * 60;
  const dayEnd = 22 * 60 + 30;
  const clippedBusy = [];

  for (const b of anchors) {
    // Handle overnight wrapped blocks (e.g., 23:45-07:45 or shifted 00:45-08:45)
    if (b.endMin > 1440) {
      const headS = Math.max(dayStart, b.startMin);
      const headE = Math.min(dayEnd, 1440);
      if (headE > headS) clippedBusy.push({ start: headS, end: headE });
      const tailS = Math.max(dayStart, 0);
      const tailE = Math.min(dayEnd, b.endMin - 1440);
      if (tailE > tailS) clippedBusy.push({ start: tailS, end: tailE });
    } else {
      const s = Math.max(dayStart, b.startMin);
      const e = Math.min(dayEnd, b.endMin);
      if (e > s) clippedBusy.push({ start: s, end: e });
    }
  }

  clippedBusy.sort((a, b) => a.start - b.start);
  const mergedBusy = [];
  for (const interval of clippedBusy) {
    if (!mergedBusy.length || interval.start > mergedBusy[mergedBusy.length - 1].end) {
      mergedBusy.push({ start: interval.start, end: interval.end });
    } else {
      mergedBusy[mergedBusy.length - 1].end = Math.max(mergedBusy[mergedBusy.length - 1].end, interval.end);
    }
  }

  const freeBlocks = [];
  let cursor = dayStart;
  const pushGap = (s, e) => {
    const durationMin = e - s;
    if (durationMin < 45) return;
    let label = 'Evening Open Block';
    if (durationMin >= 180 && s < 12 * 60) label = 'Open Deep Work Window';
    else if (s < 12 * 60) label = 'Morning Open Window';
    else if (s < 17 * 60) label = 'Afternoon Open Window';
    freeBlocks.push({
      startTime: minutesToTime(s),
      endTime: minutesToTime(e),
      startMin: s,
      endMin: e,
      durationMin,
      label,
    });
  };

  for (const interval of mergedBusy) {
    if (interval.start > cursor) pushGap(cursor, interval.start);
    cursor = Math.max(cursor, interval.end);
  }
  if (dayEnd > cursor) pushGap(cursor, dayEnd);

  return {
    date: iso,
    isVacation,
    vacationUntil: VACATION_UNTIL_ISO,
    daysUntilClasses,
    anchors,
    freeBlocks,
  };
}

function topObjectiveForPillar(state, iso, pillarId) {
  const quests = (state.dailyLogs?.[iso]?.quests || [])
    .filter((q) => q.pillar === pillarId && !isSleepQuest(q) && !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode)
    .sort((a, b) => {
      if (Boolean(a.completed) !== Boolean(b.completed)) return a.completed ? 1 : -1;
      return (PRIORITY_RANK[normalizePriority(a.priority)] ?? 1) - (PRIORITY_RANK[normalizePriority(b.priority)] ?? 1);
    });
  if (!quests.length) return '';
  for (const q of quests) {
    const openObj = (q.objectives || []).find((o) => !o.done);
    if (openObj) return openObj.title;
  }
  return quests[0].title;
}

export function computePriorityRings(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const minuteTotals = { academics: 0, commitments: 0, vitality: 0 };

  for (let offset = -6; offset <= 0; offset += 1) {
    const dISO = addDaysISO(iso, offset);
    const log = state.dailyLogs?.[dISO];
    for (const q of (log?.quests || [])) {
      if (!q.completed || isSleepQuest(q)) continue;
      if (minuteTotals[q.pillar] !== undefined) {
        minuteTotals[q.pillar] += Math.max(0, Number(q.durationMin) || 0);
      }
    }
  }

  for (const s of (state.focusSessions || [])) {
    if (!isValidISO(s.date)) continue;
    const diff = daysBetweenISO(s.date, iso);
    if (diff < 0 || diff > 6) continue;
    if (minuteTotals[s.pillar] !== undefined) {
      minuteTotals[s.pillar] += Math.max(0, Number(s.actualMin) || 0);
    }
  }

  const ringSpecs = [
    { id: 'dsa', shortLabel: 'DSA', label: 'Academics & DSA', pillar: 'academics', hoursTarget: 9 },
    { id: 'commitments', shortLabel: 'CMT', label: 'Commitments', pillar: 'commitments', hoursTarget: 10 },
    { id: 'vitality', shortLabel: 'GYM', label: 'Vitality / Gym', pillar: 'vitality', hoursTarget: 6 },
  ];

  const rings = ringSpecs.map((spec) => {
    const hoursDone = Number((minuteTotals[spec.pillar] / 60).toFixed(1));
    const pct = Math.min(100, Math.round((hoursDone / spec.hoursTarget) * 100));
    return {
      ...spec,
      hoursDone,
      pct,
      topObjective: topObjectiveForPillar(state, iso, spec.pillar),
    };
  });

  const totalHours = Number(rings.reduce((sum, r) => sum + r.hoursDone, 0).toFixed(1));

  const weeklyBars = [];
  for (let offset = -3; offset <= 0; offset += 1) {
    const dISO = addDaysISO(iso, offset);
    const dayMins = { academics: 0, commitments: 0, vitality: 0 };
    const log = state.dailyLogs?.[dISO];
    for (const q of (log?.quests || [])) {
      if (!q.completed || isSleepQuest(q)) continue;
      if (dayMins[q.pillar] !== undefined) {
        dayMins[q.pillar] += Math.max(0, Number(q.durationMin) || 0);
      }
    }
    for (const s of (state.focusSessions || [])) {
      if (s.date !== dISO) continue;
      if (dayMins[s.pillar] !== undefined) {
        dayMins[s.pillar] += Math.max(0, Number(s.actualMin) || 0);
      }
    }
    const dsa = Number((dayMins.academics / 60).toFixed(1));
    const commitments = Number((dayMins.commitments / 60).toFixed(1));
    const vitality = Number((dayMins.vitality / 60).toFixed(1));
    const total = Math.min(8, Number((dsa + commitments + vitality).toFixed(1)));
    const dayKey = getDayKeyFromISO(dISO);
    weeklyBars.push({
      date: dISO,
      dayLabel: DAY_LABELS[dayKey] || dISO.slice(-2),
      isToday: offset === 0,
      dsa,
      commitments,
      vitality,
      total,
    });
  }

  return { totalHours, rings, weeklyBars };
}

export function computeSanctuaryProgress(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const focusSessions = Array.isArray(state.focusSessions) ? state.focusSessions : [];

  const todayQuestsDone = (state.dailyLogs?.[iso]?.quests || []).filter((q) => q.completed).length;
  const todayFocusDone = focusSessions.filter((s) => s.date === iso).length;
  const tendedToday = todayQuestsDone + todayFocusDone;

  let totalQuestsDone = 0;
  for (const log of Object.values(state.dailyLogs || {})) {
    totalQuestsDone += (log?.quests || []).filter((q) => q.completed).length;
  }
  const totalTended = totalQuestsDone + focusSessions.length;

  let unlockedWorldId = 'seeded_clearing';
  if (totalTended >= 50) unlockedWorldId = 'sacred_valley';
  else if (totalTended >= 25) unlockedWorldId = 'terrace_homestead';
  else if (totalTended >= 10) unlockedWorldId = 'sunlit_grove';

  const overrideId = state.profile?.sanctuaryWorld;
  const activeWorldId = SANCTUARY_WORLD_MAP[overrideId] ? overrideId : unlockedWorldId;
  const chapterIndex = Math.max(0, SANCTUARY_WORLDS.findIndex((w) => w.id === activeWorldId));
  const activeWorld = SANCTUARY_WORLDS[chapterIndex];

  return {
    activeWorldId,
    unlockedWorldId,
    activeWorld,
    tendedToday,
    totalTended,
    chapterIndex,
    worlds: SANCTUARY_WORLDS,
  };
}

export function setSanctuaryWorld(state, worldId) {
  if (worldId !== null && !SANCTUARY_WORLD_MAP[worldId]) {
    throw new Error(`Unknown sanctuary world: ${worldId}`);
  }
  const next = deepClone(state);
  next.profile = next.profile || {};
  next.profile.sanctuaryWorld = worldId;
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, world: worldId ? SANCTUARY_WORLD_MAP[worldId] : null };
}

export function updateReadingSession(state, patch = {}) {
  const next = deepClone(state);
  const current = normalizeReadingSession(next.readingSession);

  let title = current.title;
  if (patch.title !== undefined && String(patch.title).trim()) {
    title = String(patch.title).trim();
  }

  let minutesToday = current.minutesToday;
  if (Number.isFinite(Number(patch.addMinutes))) {
    minutesToday = Math.max(0, minutesToday + Math.round(Number(patch.addMinutes)));
  } else if (Number.isFinite(Number(patch.minutesToday))) {
    minutesToday = Math.max(0, Math.round(Number(patch.minutesToday)));
  }

  let pageTotal = current.pageTotal;
  if (Number.isFinite(Number(patch.pageTotal))) {
    pageTotal = Math.max(1, Math.round(Number(patch.pageTotal)));
  }

  let pageCurrent = current.pageCurrent;
  if (Number.isFinite(Number(patch.pageCurrent))) {
    pageCurrent = Math.round(Number(patch.pageCurrent));
  }
  if (Number.isFinite(Number(patch.addPages))) {
    pageCurrent += Math.round(Number(patch.addPages));
  }
  pageCurrent = Math.max(0, Math.min(pageTotal, pageCurrent));

  const articles = [...current.articles];
  if (patch.addArticle !== undefined && String(patch.addArticle).trim()) {
    const clean = String(patch.addArticle).trim();
    if (!articles.includes(clean)) articles.push(clean);
  }

  next.readingSession = normalizeReadingSession({
    title,
    minutesToday,
    pageCurrent,
    pageTotal,
    articles,
  });
  next.profile = next.profile || {};
  next.profile.updatedAt = new Date().toISOString();
  return { state: next, readingSession: next.readingSession };
}

/* --------------------------------------------------------------------------
 * v5 Farmhouse Sanctuary Care Loop (Water Crops, Feed Barn, Family Hearth)
 * -------------------------------------------------------------------------- */

export const TREE_GROWTH_STAGES = [
  { stage: 1, name: 'Seedling', minPoints: 0, maxPoints: 39, nextPoints: 40, desc: 'Fresh green shoot in stone ring' },
  { stage: 2, name: 'Sapling', minPoints: 40, maxPoints: 89, nextPoints: 90, desc: 'Slender trunk with first emerald crown' },
  { stage: 3, name: 'Young Tree', minPoints: 90, maxPoints: 149, nextPoints: 150, desc: 'Sturdy boughs and first golden buds' },
  { stage: 4, name: 'Blossom Tree', minPoints: 150, maxPoints: 219, nextPoints: 220, desc: 'Wide golden-rose flowering canopy' },
  { stage: 5, name: 'Ancient Great Tree', minPoints: 220, maxPoints: 9999, nextPoints: null, desc: 'Monumental rooted sanctuary crown' },
];

export function computeTreeGrowth(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const care = normalizeSanctuaryCare(state?.sanctuaryCare);
  const log = state?.dailyLogs?.[iso] || {};
  const quests = Array.isArray(log.quests) ? log.quests : [];
  const focusSessions = Array.isArray(state?.focusSessions) ? state.focusSessions : [];
  const todayFocusSessions = focusSessions.filter((s) => s.date === iso);
  const todayQuestsDone = quests.filter((q) => q.completed).length;
  const todayObjectivesDone = quests.reduce(
    (sum, q) => sum + (Array.isArray(q.objectives) ? q.objectives.filter((o) => o.done).length : 0),
    0
  );
  const readingMinutes = normalizeReadingSession(state?.readingSession).minutesToday;

  const focusPts = todayFocusSessions.length * 15;
  const questPts = todayQuestsDone * 10;
  const objPts = todayObjectivesDone * 5;
  const carePts = care.cropsWatered * 12 + care.animalsFed * 8 + care.hearthTended * 10;
  const readPts = readingMinutes >= 15 ? 10 : 0;
  const points = focusPts + questPts + objPts + carePts + readPts;

  let stageObj = TREE_GROWTH_STAGES[0];
  for (const s of TREE_GROWTH_STAGES) {
    if (points >= s.minPoints) stageObj = s;
  }
  const stageIndex = stageObj.stage - 1;
  const nextStage = TREE_GROWTH_STAGES[stageIndex + 1] || null;
  const stageSpan = nextStage ? nextStage.minPoints - stageObj.minPoints : 1;
  const stageProgressPct = nextStage
    ? Math.max(0, Math.min(100, Math.round(((points - stageObj.minPoints) / stageSpan) * 100)))
    : 100;
  const overallPct = Math.max(0, Math.min(100, Math.round((points / 220) * 100)));

  return {
    stage: stageObj.stage,
    stageIndex,
    stageName: stageObj.name,
    stageDesc: stageObj.desc,
    points,
    nextStageName: nextStage ? nextStage.name : null,
    nextStagePoints: nextStage ? nextStage.minPoints : null,
    pointsToNext: nextStage ? Math.max(0, nextStage.minPoints - points) : 0,
    stageProgressPct,
    overallPct,
    breakdown: { focusPts, questPts, objPts, carePts, readPts },
    stages: TREE_GROWTH_STAGES,
    growthRules: [
      { id: 'focus', label: '+15 Study', detail: 'Each focus block today' },
      { id: 'quest', label: '+10 Quest', detail: 'Each completed quest today' },
      { id: 'water', label: '+12 Water', detail: 'Each crop watering' },
      { id: 'read', label: '+10 Read', detail: '15m+ daily reading' },
    ],
  };
}

export function computeFarmhouseStatus(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const care = normalizeSanctuaryCare(state?.sanctuaryCare);
  const progress = computeSanctuaryProgress(state, iso);
  const treeGrowth = computeTreeGrowth(state, iso);
  const log = state?.dailyLogs?.[iso] || {};
  const quests = Array.isArray(log.quests) ? log.quests : [];
  const focusSessions = Array.isArray(state?.focusSessions) ? state.focusSessions : [];
  const todayFocusSessions = focusSessions.filter((s) => s.date === iso);
  const todayFocusMinutes = todayFocusSessions.reduce((sum, s) => sum + Math.max(0, Number(s.actualMin) || 0), 0);

  const todayQuestsDone = quests.filter((q) => q.completed).length;
  const todayVitalityDone = quests.filter((q) => q.completed && q.pillar === 'vitality').length;
  const todayObjectivesDone = quests.reduce(
    (sum, q) => sum + (Array.isArray(q.objectives) ? q.objectives.filter((o) => o.done).length : 0),
    0
  );
  const readingMinutes = normalizeReadingSession(state?.readingSession).minutesToday;

  // Water droplets for terraced crops (earned via study/focus sessions & objectives)
  const waterEarned = 2 + focusSessions.length * 2 + todayObjectivesDone;
  const waterSpent = care.cropsWatered;
  const waterAvailable = Math.max(0, waterEarned - waterSpent);
  const cropHydrationPct = Math.min(
    100,
    30 + (care.cropsWatered % 4) * 25 + Math.min(35, Math.round(todayFocusMinutes / 2))
  );
  const cropStage =
    care.cropsWatered >= 3 || todayFocusMinutes >= 50
      ? 3
      : care.cropsWatered >= 1 || todayFocusMinutes >= 25
        ? 2
        : 1;
  const cropStageLabel =
    cropStage === 3 ? 'Golden Harvest Ready' : cropStage === 2 ? 'Lush Emerald Wheat' : 'Sprouting Shoots';

  // Feed bundles for Barn Shed horses, chickens & sheep (earned via quests & objectives)
  const feedEarned = 2 + todayQuestsDone * 2 + todayObjectivesDone;
  const feedSpent = care.animalsFed;
  const feedAvailable = Math.max(0, feedEarned - feedSpent);
  const animalHappinessPct = Math.min(100, 45 + care.animalsFed * 20 + todayQuestsDone * 8);
  const animals = [
    {
      id: 'chickens',
      name: 'Coop Hens',
      species: 'chicken',
      count: todayQuestsDone >= 2 ? 5 : 3,
      unlocked: true,
      unlockRule: 'Starter flock (+2 hens at 2 quests)',
    },
    {
      id: 'dog',
      name: 'Farm Shepherd',
      species: 'dog',
      count: 1,
      unlocked: true,
      unlockRule: 'Loyal homestead companion',
    },
    {
      id: 'chestnut_horse',
      name: 'Chestnut Mare',
      species: 'horse',
      count: 1,
      unlocked: true,
      unlockRule: 'Barn paddock starter',
    },
    {
      id: 'golden_stallion',
      name: 'Dappled Stallion',
      species: 'horse',
      count: 1,
      unlocked: progress.totalTended >= 12 || care.animalsFed >= 1,
      unlockRule: 'Clear objectives or feed barn once',
    },
    {
      id: 'meadow_sheep',
      name: 'Meadow Sheep',
      species: 'sheep',
      count: 2,
      unlocked: progress.totalTended >= 20 || care.animalsFed >= 2,
      unlockRule: '20 tended blocks or 2 barn feedings',
    },
  ];

  // Family Hearth Love inside the cutaway Farmhouse
  const heartsEarned = 2 + todayVitalityDone * 2 + (log.shutdownDone ? 2 : 0) + (readingMinutes >= 25 ? 1 : 0);
  const heartsSpent = care.hearthTended;
  const heartsAvailable = Math.max(0, heartsEarned - heartsSpent);
  const familyPoints = care.hearthTended * 25 + todayVitalityDone * 20 + (readingMinutes >= 15 ? 15 : 0);
  const familyLevel = Math.floor(familyPoints / 50) + 1;
  const familyLovePct = Math.min(100, 50 + (familyPoints % 50) + Math.min(25, care.hearthTended * 15));
  const familyActivityLabel =
    care.hearthTended > 0 || todayVitalityDone > 0
      ? 'Couple & kids gathered warmly'
      : 'Roaming homestead & tending yard';

  return {
    care,
    todayQuestsDone,
    todayObjectivesDone,
    todayFocusSessions: todayFocusSessions.length,
    todayFocusMinutes,
    waterEarned,
    waterSpent,
    waterAvailable,
    cropHydrationPct,
    cropStage,
    cropStageLabel,
    feedEarned,
    feedSpent,
    feedAvailable,
    animalHappinessPct,
    animals,
    heartsEarned,
    heartsSpent,
    heartsAvailable,
    familyPoints,
    familyLevel,
    familyLovePct,
    familyActivityLabel,
    totalTended: progress.totalTended,
    chapterIndex: progress.chapterIndex,
    unlockedHorses: animals.filter((a) => a.species === 'horse' && a.unlocked).length,
    unlockedSheep: animals.find((a) => a.id === 'meadow_sheep')?.unlocked ? 2 : 0,
    chickenCount: animals.find((a) => a.id === 'chickens')?.count || 3,
    treeGrowth,
    companions: [
      { id: 'dogs', name: 'Farm Dogs', count: 2 },
      { id: 'cats', name: 'Homestead Cats', count: 2 },
      { id: 'horses', name: 'Pasture Horses', count: 3 },
    ],
  };
}

export function waterSanctuaryPlants(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const currentStatus = computeFarmhouseStatus(state, iso);
  if (currentStatus.waterAvailable <= 0) {
    return {
      state: deepClone(state),
      ok: false,
      xpAwarded: 0,
      reason: 'Start a 25m Study Session or clear an objective to earn more Water.',
      status: currentStatus,
    };
  }
  const next = deepClone(state);
  next.sanctuaryCare = normalizeSanctuaryCare(next.sanctuaryCare);
  next.sanctuaryCare.cropsWatered += 1;
  next.sanctuaryCare.lastWateredAt = new Date().toISOString();
  const rankMeta = adjustXP(next, 'academics', 15);
  return {
    state: next,
    ok: true,
    xpAwarded: 15,
    ...rankMeta,
    status: computeFarmhouseStatus(next, iso),
  };
}

export function feedSanctuaryAnimals(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const currentStatus = computeFarmhouseStatus(state, iso);
  if (currentStatus.feedAvailable <= 0) {
    return {
      state: deepClone(state),
      ok: false,
      xpAwarded: 0,
      reason: 'Complete a quest or clear an objective to earn more Barn Feed.',
      status: currentStatus,
    };
  }
  const next = deepClone(state);
  next.sanctuaryCare = normalizeSanctuaryCare(next.sanctuaryCare);
  next.sanctuaryCare.animalsFed += 1;
  next.sanctuaryCare.lastFedAt = new Date().toISOString();
  const rankMeta = adjustXP(next, 'commitments', 15);
  return {
    state: next,
    ok: true,
    xpAwarded: 15,
    ...rankMeta,
    status: computeFarmhouseStatus(next, iso),
  };
}

export function nurtureFamilyHearth(state, dateISO = todayISO()) {
  const iso = isValidISO(dateISO) ? dateISO : todayISO();
  const currentStatus = computeFarmhouseStatus(state, iso);
  if (currentStatus.heartsAvailable <= 0) {
    return {
      state: deepClone(state),
      ok: false,
      xpAwarded: 0,
      reason: 'Finish a Vitality habit, read 25m, or run Nightly Shutdown to earn Hearth Sparks.',
      status: currentStatus,
    };
  }
  const next = deepClone(state);
  next.sanctuaryCare = normalizeSanctuaryCare(next.sanctuaryCare);
  next.sanctuaryCare.hearthTended += 1;
  next.sanctuaryCare.lastHearthAt = new Date().toISOString();
  const rankMeta = adjustXP(next, 'vitality', 20);
  return {
    state: next,
    ok: true,
    xpAwarded: 20,
    ...rankMeta,
    status: computeFarmhouseStatus(next, iso),
  };
}

/* --------------------------------------------------------------------------
 * Universal questos_patch_v1 & questos_patch_v2 Validation, Apply & Rollback
 * -------------------------------------------------------------------------- */

export function validateQuestOSPatch(rawPatch, state) {
  const errors = [];
  const warnings = [];

  if (!rawPatch || typeof rawPatch !== 'object' || Array.isArray(rawPatch)) {
    return { valid: false, errors: ['Patch must be a JSON object.'], warnings, normalized: null };
  }

  const schema = rawPatch.schema || 'questos_patch_v2';
  if (schema !== 'questos_patch_v1' && schema !== 'questos_patch_v2') {
    errors.push(`Unsupported patch schema "${rawPatch.schema}". Expected "questos_patch_v1" or "questos_patch_v2".`);
  }

  const targetDate = isValidISO(rawPatch.targetDate) ? rawPatch.targetDate : todayISO();
  if (rawPatch.targetDate && !isValidISO(rawPatch.targetDate)) {
    errors.push(`Invalid targetDate "${rawPatch.targetDate}". Use YYYY-MM-DD.`);
  }

  const setShield = rawPatch.setShield === null || rawPatch.setShield === undefined
    ? null
    : String(rawPatch.setShield);
  if (setShield !== null && setShield !== 'none' && !SHIELD_MAP[setShield]) {
    errors.push(`Unknown shield "${setShield}". Allowed: ${SHIELDS.map((s) => s.id).join(', ')}.`);
  }

  const setContextModeVal = rawPatch.setContextMode === null || rawPatch.setContextMode === undefined
    ? null
    : String(rawPatch.setContextMode);
  if (setContextModeVal !== null && !CONTEXT_MODE_MAP[setContextModeVal]) {
    errors.push(`Unknown context mode "${setContextModeVal}". Allowed: ${CONTEXT_MODES.map((m) => m.id).join(', ')}.`);
  }

  const addQuests = [];
  if (rawPatch.addQuests !== undefined) {
    if (!Array.isArray(rawPatch.addQuests)) {
      errors.push('addQuests must be an array.');
    } else {
      rawPatch.addQuests.forEach((q, idx) => {
        if (!q || typeof q !== 'object' || !String(q.title || '').trim()) {
          errors.push(`addQuests[${idx}] requires a non-empty "title".`);
          return;
        }
        const tier = q.tier || 'main';
        if (!QUEST_TIER_META[tier]) {
          warnings.push(`addQuests[${idx}] tier "${tier}" normalized to "main".`);
        }
        const pillar = q.pillar || 'commitments';
        if (!PILLAR_MAP[pillar]) {
          warnings.push(`addQuests[${idx}] pillar "${pillar}" normalized to "commitments".`);
        }
        addQuests.push({
          title: String(q.title).trim(),
          tier: QUEST_TIER_META[tier] ? tier : 'main',
          pillar: PILLAR_MAP[pillar] ? pillar : 'commitments',
          xp: Math.max(5, Math.min(200, Math.round(Number(q.xp) || QUEST_TIER_META[tier]?.defaultXP || 60))),
          timeSlot: TIME_SLOT_MAP[q.timeSlot] ? q.timeSlot : 'morning_lhc',
          scheduledStart: isValidTimeHHMM(q.scheduledStart) ? q.scheduledStart : null,
          durationMin: Math.max(5, Math.min(600, Math.round(Number(q.durationMin) || 45))),
          tags: Array.isArray(q.tags) ? q.tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean) : [],
          nonEssential: Boolean(q.nonEssential),
          note: String(q.note || ''),
        });
      });
    }
  }

  const addCalendarEvents = [];
  if (rawPatch.addCalendarEvents !== undefined) {
    if (!Array.isArray(rawPatch.addCalendarEvents)) {
      errors.push('addCalendarEvents must be an array.');
    } else {
      rawPatch.addCalendarEvents.forEach((ev, idx) => {
        if (!ev || typeof ev !== 'object' || !String(ev.title || '').trim()) {
          errors.push(`addCalendarEvents[${idx}] requires a non-empty "title".`);
          return;
        }
        addCalendarEvents.push(makeCalendarEvent({ ...ev, date: isValidISO(ev.date) ? ev.date : targetDate, source: 'agent' }));
      });
    }
  }

  const removeCalendarEventIds = Array.isArray(rawPatch.removeCalendarEventIds)
    ? rawPatch.removeCalendarEventIds.filter((id) => typeof id === 'string')
    : [];

  const logDetours = Array.isArray(rawPatch.logDetours)
    ? rawPatch.logDetours.filter((d) => d && typeof d === 'object' && String(d.title || '').trim())
    : [];

  const addJournalEntries = Array.isArray(rawPatch.addJournalEntries)
    ? rawPatch.addJournalEntries.filter((j) => j && typeof j === 'object' && (String(j.body || '').trim() || String(j.whatBotheredMe || '').trim() || (Array.isArray(j.minorChanges) && j.minorChanges.length)))
    : [];

  const updateSunsets = Array.isArray(rawPatch.updateSunsets)
    ? rawPatch.updateSunsets.filter((s) => s && typeof s === 'object' && typeof s.id === 'string')
    : [];

  const updateUiPreferences = rawPatch.updateUiPreferences && typeof rawPatch.updateUiPreferences === 'object'
    ? rawPatch.updateUiPreferences
    : null;

  const updateQuests = Array.isArray(rawPatch.updateQuests)
    ? rawPatch.updateQuests.filter((u) => u && typeof u === 'object' && typeof u.id === 'string')
    : [];
  const deferQuests = Array.isArray(rawPatch.deferQuests)
    ? rawPatch.deferQuests.filter((d) => d && typeof d === 'object' && typeof d.id === 'string')
    : [];
  const removeQuestIds = Array.isArray(rawPatch.removeQuestIds)
    ? rawPatch.removeQuestIds.filter((id) => typeof id === 'string')
    : [];
  const updateMilestones = Array.isArray(rawPatch.updateMilestones)
    ? rawPatch.updateMilestones.filter((m) => m && typeof m === 'object' && typeof m.id === 'string')
    : [];

  if (state) {
    const r = computeReadiness(state, targetDate);
    const existingMains = (state.dailyLogs?.[targetDate]?.quests || [])
      .filter((q) => q.tier === 'main' && !q.pausedByWellbeing && !q.pausedByShield && !q.pausedByMode && !removeQuestIds.includes(q.id));
    const addedMains = addQuests.filter((q) => q.tier === 'main').length;
    if (existingMains.length + addedMains > r.mainCap) {
      warnings.push(
        `Guardrail: ${existingMains.length + addedMains} Main Quests exceeds ${r.label} cap of ${r.mainCap}.`
      );
    }
  }

  const normalized = {
    schema,
    targetDate,
    coachNote: String(rawPatch.coachNote || '').trim(),
    setShield,
    setContextMode: setContextModeVal,
    addQuests,
    updateQuests,
    deferQuests,
    removeQuestIds,
    updateMilestones,
    addCalendarEvents,
    removeCalendarEventIds,
    logDetours,
    addJournalEntries,
    updateSunsets,
    updateUiPreferences,
  };

  return { valid: errors.length === 0, errors, warnings, normalized };
}

export function summarizePatch(normalized, state) {
  const existing = state?.dailyLogs?.[normalized.targetDate]?.quests || [];
  const questTitleById = Object.fromEntries(existing.map((q) => [q.id, q.title]));
  return {
    schema: normalized.schema,
    targetDate: normalized.targetDate,
    coachNote: normalized.coachNote,
    setShield: normalized.setShield,
    setContextMode: normalized.setContextMode,
    addCount: normalized.addQuests.length,
    addTitles: normalized.addQuests.map((q) => q.title),
    updateCount: normalized.updateQuests.length,
    deferCount: normalized.deferQuests.length,
    deferTitles: normalized.deferQuests.map((d) => questTitleById[d.id] || d.id),
    removeCount: normalized.removeQuestIds.length,
    milestoneCount: normalized.updateMilestones.length,
    calendarEventCount: normalized.addCalendarEvents.length,
    detourCount: normalized.logDetours.length,
    journalCount: normalized.addJournalEntries.length,
    sunsetCount: normalized.updateSunsets.length,
  };
}

export function applyQuestOSPatch(state, rawPatch) {
  const validation = validateQuestOSPatch(rawPatch, state);
  if (!validation.valid) {
    const err = new Error(validation.errors.join(' '));
    err.validation = validation;
    throw err;
  }

  const p = validation.normalized;
  const rollbackSnapshot = deepClone({
    profile: state.profile,
    pillars: state.pillars,
    sunsets: state.sunsets,
    weeklyMilestones: state.weeklyMilestones,
    dailyLogs: state.dailyLogs,
    calendarEvents: state.calendarEvents || [],
    journalEntries: state.journalEntries || [],
    scheduleTemplate: state.scheduleTemplate,
    savedAt: new Date().toISOString(),
  });

  let next = deepClone(state);
  const log = ensureDayLog(next, p.targetDate);
  if (p.coachNote) {
    log.note = p.coachNote;
  }

  if (p.setContextMode && CONTEXT_MODE_MAP[p.setContextMode]) {
    next.profile.contextMode = p.setContextMode;
  }

  if (p.updateUiPreferences) {
    const pref = p.updateUiPreferences;
    if (pref.theme === 'dark' || pref.theme === 'light') next.profile.theme = pref.theme;
    if (pref.soundMuted !== undefined) next.profile.soundMuted = Boolean(pref.soundMuted);
    if (pref.activeWeekParity === 'A' || pref.activeWeekParity === 'B') next.profile.activeWeekParity = pref.activeWeekParity;
    if (Number.isFinite(Number(pref.clockShiftMinutes))) {
      const targetShift = Math.max(-120, Math.min(120, Math.round(Number(pref.clockShiftMinutes))));
      const delta = targetShift - (Number(next.profile.clockShiftMinutes) || 0);
      if (delta !== 0) next = shiftScheduleClock(next, delta);
    }
  }

  const activeLog = ensureDayLog(next, p.targetDate);

  if (p.removeQuestIds.length) {
    const rmSet = new Set(p.removeQuestIds);
    activeLog.quests = activeLog.quests.filter((q) => !rmSet.has(q.id));
  }

  for (const upd of p.updateQuests) {
    const q = activeLog.quests.find((x) => x.id === upd.id);
    if (!q) continue;
    if (upd.title && String(upd.title).trim()) q.title = String(upd.title).trim();
    if (upd.tier && QUEST_TIER_META[upd.tier]) q.tier = upd.tier;
    if (upd.pillar && PILLAR_MAP[upd.pillar]) q.pillar = upd.pillar;
    if (upd.timeSlot && TIME_SLOT_MAP[upd.timeSlot]) q.timeSlot = upd.timeSlot;
    if (upd.scheduledStart !== undefined) q.scheduledStart = isValidTimeHHMM(upd.scheduledStart) ? upd.scheduledStart : null;
    if (upd.durationMin !== undefined) q.durationMin = Math.max(5, Math.round(Number(upd.durationMin) || q.durationMin));
    if (upd.xp !== undefined) q.xp = Math.max(5, Math.round(Number(upd.xp) || q.xp));
    if (upd.note !== undefined) q.note = String(upd.note || '');
  }

  for (const def of p.deferQuests) {
    const idx = activeLog.quests.findIndex((x) => x.id === def.id);
    if (idx === -1) continue;
    const [moved] = activeLog.quests.splice(idx, 1);
    const destDate = isValidISO(def.toDate) ? def.toDate : addDaysISO(p.targetDate, 1);
    const destLog = ensureDayLog(next, destDate);
    moved.slipped = false;
    moved.frictionTag = null;
    moved.slipNote = '';
    destLog.quests.push(moved);
  }

  for (const qInput of p.addQuests) {
    activeLog.quests.push(makeQuest(qInput));
  }

  if (p.setShield === 'none') {
    activeLog.activeShield = null;
  } else if (p.setShield && SHIELD_MAP[p.setShield]) {
    activeLog.activeShield = p.setShield;
    if (!activeLog.shieldRewarded) {
      activeLog.shieldRewarded = true;
      adjustXP(next, 'vitality', SHIELD_MAP[p.setShield].disciplineXP);
      next.profile.shieldCounts = next.profile.shieldCounts || {};
      next.profile.shieldCounts[p.setShield] = (next.profile.shieldCounts[p.setShield] || 0) + 1;
    }
  }

  for (const mUpd of p.updateMilestones) {
    const ms = next.weeklyMilestones.find((m) => m.id === mUpd.id);
    if (!ms) continue;
    if (mUpd.delta !== undefined) {
      ms.current = Math.max(0, Math.round((Number(ms.current || 0) + Number(mUpd.delta || 0)) * 10) / 10);
    } else if (mUpd.current !== undefined) {
      ms.current = Math.max(0, Number(mUpd.current) || 0);
    }
  }

  for (const sUpd of p.updateSunsets) {
    const sun = (next.sunsets || []).find((x) => x.id === sUpd.id);
    if (!sun) continue;
    if (sUpd.progressPct !== undefined) sun.progressPct = Math.max(0, Math.min(100, Math.round(Number(sUpd.progressPct) || 0)));
    if (isValidISO(sUpd.date)) sun.date = sUpd.date;
    if (sUpd.note !== undefined) sun.note = String(sUpd.note || '').trim();
  }

  if (p.removeCalendarEventIds.length) {
    const rmEv = new Set(p.removeCalendarEventIds);
    next.calendarEvents = (next.calendarEvents || []).filter((e) => !rmEv.has(e.id));
  }

  for (const ev of p.addCalendarEvents) {
    if (!Array.isArray(next.calendarEvents)) next.calendarEvents = [];
    next.calendarEvents.push(ev);
  }

  for (const det of p.logDetours) {
    const dDate = isValidISO(det.date) ? det.date : p.targetDate;
    next = applySpontaneousDetour(next, dDate, det).state;
  }

  for (const jr of p.addJournalEntries) {
    const entry = makeJournalEntry({ ...jr, date: isValidISO(jr.date) ? jr.date : p.targetDate }, p.targetDate);
    if (!Array.isArray(next.journalEntries)) next.journalEntries = [];
    next.journalEntries.unshift(entry);
    adjustXP(next, 'philosophy', 25);
  }

  syncWellbeingAndShieldPauses(next, p.targetDate);
  const summary = summarizePatch(p, state);
  const nowISO = new Date().toISOString();
  next.agentSync = next.agentSync || { adapterMode: 'local_bridge', serverUrl: '', history: [] };
  next.agentSync.lastSyncAt = nowISO;
  next.agentSync.rollbackSnapshot = rollbackSnapshot;
  next.agentSync.history = [
    { id: uid('pat'), appliedAt: nowISO, ...summary, warnings: validation.warnings },
    ...(Array.isArray(next.agentSync.history) ? next.agentSync.history.slice(0, 19) : []),
  ];
  next.profile.updatedAt = nowISO;

  return { state: next, summary, warnings: validation.warnings };
}

export function rollbackLastPatch(state) {
  const snap = state?.agentSync?.rollbackSnapshot;
  if (!snap) {
    throw new Error('No rollback snapshot available.');
  }
  const next = deepClone(state);
  next.profile = deepClone(snap.profile);
  next.pillars = deepClone(snap.pillars);
  if (snap.sunsets) next.sunsets = deepClone(snap.sunsets);
  next.weeklyMilestones = deepClone(snap.weeklyMilestones);
  next.dailyLogs = deepClone(snap.dailyLogs);
  if (snap.calendarEvents) next.calendarEvents = deepClone(snap.calendarEvents);
  if (snap.journalEntries) next.journalEntries = deepClone(snap.journalEntries);
  if (snap.scheduleTemplate) next.scheduleTemplate = deepClone(snap.scheduleTemplate);
  next.agentSync.rollbackSnapshot = null;
  next.profile.updatedAt = new Date().toISOString();
  return next;
}

/* --------------------------------------------------------------------------
 * Full State Validation / Normalization (v1 -> v2 Seamless Migration)
 * -------------------------------------------------------------------------- */

export function validateAndNormalizeState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('QuestOS state must be a JSON object.');
  }
  const required = ['profile', 'sunsets', 'pillars', 'monthlyArcs', 'weeklyMilestones', 'dailyLogs', 'scheduleTemplate', 'agentSync'];
  const missing = required.filter((k) => raw[k] === undefined);
  if (missing.length === required.length) {
    throw new Error('Unrecognized JSON format — missing QuestOS keys.');
  }

  const seed = createSeedState();
  const next = deepClone(seed);

  if (raw.profile && typeof raw.profile === 'object') {
    next.profile = {
      ...seed.profile,
      ...raw.profile,
      theme: raw.profile.theme === 'light' ? 'light' : 'dark',
      soundMuted: Boolean(raw.profile.soundMuted),
      contextMode: CONTEXT_MODE_MAP[raw.profile.contextMode] ? raw.profile.contextMode : 'normal',
      sanctuaryWorld: SANCTUARY_WORLD_MAP[raw.profile.sanctuaryWorld] ? raw.profile.sanctuaryWorld : null,
      activeWeekParity: raw.profile.activeWeekParity === 'B' ? 'B' : 'A',
      clockShiftMinutes: Math.max(-120, Math.min(120, Number(raw.profile.clockShiftMinutes) || 0)),
      focusMinutesTotal: Math.max(0, Math.round(Number(raw.profile.focusMinutesTotal) || 0)),
      shieldCounts: { ...seed.profile.shieldCounts, ...(raw.profile.shieldCounts || {}) },
    };
    recomputeProfileLevel(next);
  }

  if (Array.isArray(raw.sunsets)) next.sunsets = deepClone(raw.sunsets);
  if (raw.pillars && typeof raw.pillars === 'object') {
    for (const p of PILLARS) {
      const incoming = raw.pillars[p.id];
      const xp = incoming ? Math.max(0, Math.round(Number(incoming.xp) || 0)) : seed.pillars[p.id].xp;
      const lvl = pillarLevelFromXP(xp);
      next.pillars[p.id] = { ...p, xp, level: lvl, rankTitle: rankTitleForLevel(lvl) };
    }
  }
  if (Array.isArray(raw.monthlyArcs)) next.monthlyArcs = deepClone(raw.monthlyArcs);
  if (Array.isArray(raw.weeklyMilestones)) next.weeklyMilestones = deepClone(raw.weeklyMilestones);
  if (raw.dailyLogs && typeof raw.dailyLogs === 'object') {
    next.dailyLogs = {};
    for (const [iso, log] of Object.entries(raw.dailyLogs)) {
      if (!isValidISO(iso) || !log || typeof log !== 'object') continue;
      next.dailyLogs[iso] = {
        date: iso,
        pulse: normalizePulse(log.pulse),
        activeShield: log.activeShield && SHIELD_MAP[log.activeShield] ? log.activeShield : null,
        shieldRewarded: Boolean(log.shieldRewarded),
        shutdownDone: Boolean(log.shutdownDone),
        note: String(log.note || ''),
        stoicDeck: log.stoicDeck && typeof log.stoicDeck === 'object' ? deepClone(log.stoicDeck) : {},
        detours: Array.isArray(log.detours) ? deepClone(log.detours) : [],
        intercepts: Array.isArray(log.intercepts) ? deepClone(log.intercepts) : [],
        flexOverrides: log.flexOverrides && typeof log.flexOverrides === 'object' ? deepClone(log.flexOverrides) : {},
        quests: Array.isArray(log.quests) ? log.quests.map((q) => makeQuest(q)) : [],
      };
    }
  }

  if (Array.isArray(raw.calendarEvents)) {
    next.calendarEvents = raw.calendarEvents.map((ev) => makeCalendarEvent(ev));
  }
  if (Array.isArray(raw.journalEntries)) {
    next.journalEntries = raw.journalEntries.map((jr) => makeJournalEntry(jr));
  }
  if (Array.isArray(raw.focusSessions)) {
    next.focusSessions = deepClone(raw.focusSessions);
  }
  if (raw.focusStats && typeof raw.focusStats === 'object') {
    next.focusStats = {
      totalIntercepts: Math.max(0, Math.round(Number(raw.focusStats.totalIntercepts) || 0)),
      totalSessions: Math.max(0, Math.round(Number(raw.focusStats.totalSessions) || next.focusSessions.length)),
    };
  }
  if (Array.isArray(raw.circuitBreakerLogs)) {
    next.circuitBreakerLogs = deepClone(raw.circuitBreakerLogs);
  }
  if (Array.isArray(raw.inboxMedia)) {
    next.inboxMedia = deepClone(raw.inboxMedia);
  }
  if (raw.readingSession && typeof raw.readingSession === 'object') {
    next.readingSession = normalizeReadingSession(raw.readingSession);
  }
  if (raw.sanctuaryCare && typeof raw.sanctuaryCare === 'object') {
    next.sanctuaryCare = normalizeSanctuaryCare(raw.sanctuaryCare);
  }

  if (raw.scheduleTemplate?.weekA && raw.scheduleTemplate?.weekB) {
    next.scheduleTemplate = deepClone(raw.scheduleTemplate);
    // Ensure v1 slots gain explicit `anchored` boolean
    for (const parity of ['weekA', 'weekB']) {
      for (const dk of DAY_KEYS) {
        if (!Array.isArray(next.scheduleTemplate[parity]?.[dk])) continue;
        next.scheduleTemplate[parity][dk] = next.scheduleTemplate[parity][dk].map((sl) => ({
          ...sl,
          anchored: sl.anchored !== undefined
            ? Boolean(sl.anchored)
            : (sl.kind === 'class' || sl.kind === 'sleep' || sl.kind === 'protected' || sl.kind === 'event'),
        }));
      }
    }
  }
  if (raw.agentSync && typeof raw.agentSync === 'object') {
    next.agentSync = {
      ...seed.agentSync,
      ...raw.agentSync,
      history: Array.isArray(raw.agentSync.history) ? raw.agentSync.history : [],
    };
  }
  next.schemaVersion = SCHEMA_VERSION;
  return next;
}

/* --------------------------------------------------------------------------
 * Multi-Device CRDT-Lite State Merger (Mac + iPad + iPhone 16 Cloud Sync)
 * -------------------------------------------------------------------------- */

function tsOf(isoStr) {
  const n = Date.parse(isoStr || 0);
  return Number.isFinite(n) ? n : 0;
}

function mergeById(primaryArr = [], secondaryArr = [], resolver = null) {
  const map = new Map();
  for (const item of secondaryArr) {
    if (item && item.id) map.set(item.id, deepClone(item));
  }
  for (const item of primaryArr) {
    if (!item || !item.id) continue;
    if (map.has(item.id) && typeof resolver === 'function') {
      map.set(item.id, resolver(deepClone(item), map.get(item.id)));
    } else {
      map.set(item.id, deepClone(item));
    }
  }
  return Array.from(map.values());
}

/**
 * CRDT-lite merge of local and remote QuestOS v2 states so concurrent
 * edits across Mac, iPad, and iPhone never lose data.
 */
export function mergeStates(localRaw, remoteRaw) {
  if (!remoteRaw) return validateAndNormalizeState(localRaw);
  if (!localRaw) return validateAndNormalizeState(remoteRaw);

  const local = validateAndNormalizeState(localRaw);
  const remote = validateAndNormalizeState(remoteRaw);

  const localTs = tsOf(local.profile?.updatedAt);
  const remoteTs = tsOf(remote.profile?.updatedAt);
  const primary = localTs >= remoteTs ? local : remote;
  const secondary = localTs >= remoteTs ? remote : local;

  const merged = deepClone(primary);

  // 1. Profile & XP (preserve newer preferences/mode, max cumulative totals & shield counts)
  merged.profile.totalXP = Math.max(
    Number(local.profile?.totalXP) || 0,
    Number(remote.profile?.totalXP) || 0
  );
  merged.profile.focusMinutesTotal = Math.max(
    Number(local.profile?.focusMinutesTotal) || 0,
    Number(remote.profile?.focusMinutesTotal) || 0
  );
  const mergedShieldCounts = { ...(secondary.profile?.shieldCounts || {}) };
  for (const [k, v] of Object.entries(primary.profile?.shieldCounts || {})) {
    mergedShieldCounts[k] = Math.max(Number(mergedShieldCounts[k]) || 0, Number(v) || 0);
  }
  merged.profile.shieldCounts = mergedShieldCounts;
  merged.profile.sanctuaryWorld = SANCTUARY_WORLD_MAP[primary.profile?.sanctuaryWorld]
    ? primary.profile.sanctuaryWorld
    : (SANCTUARY_WORLD_MAP[secondary.profile?.sanctuaryWorld] ? secondary.profile.sanctuaryWorld : null);
  recomputeProfileLevel(merged);

  // 2. Pillars (max XP per pillar across all 6 pillars)
  for (const p of PILLARS) {
    const lXP = Number(local.pillars?.[p.id]?.xp) || 0;
    const rXP = Number(remote.pillars?.[p.id]?.xp) || 0;
    const xp = Math.max(lXP, rXP);
    const lvl = pillarLevelFromXP(xp);
    merged.pillars[p.id] = { ...p, xp, level: lvl, rankTitle: rankTitleForLevel(lvl) };
  }

  // 3. Sunsets, Monthly Arcs & Weekly Milestones
  merged.sunsets = mergeById(primary.sunsets, secondary.sunsets, (pItem, sItem) => ({
    ...pItem,
    progressPct: Math.max(Number(pItem.progressPct) || 0, Number(sItem.progressPct) || 0),
    note: pItem.note || sItem.note,
  }));

  merged.monthlyArcs = mergeById(primary.monthlyArcs, secondary.monthlyArcs);

  merged.weeklyMilestones = mergeById(primary.weeklyMilestones, secondary.weeklyMilestones, (pItem, sItem) => ({
    ...pItem,
    current: Math.max(Number(pItem.current) || 0, Number(sItem.current) || 0),
  }));

  // 4. Daily Logs (union dates, quests, detours, intercepts, Stoic deck cards, flex overrides)
  const allDates = new Set([
    ...Object.keys(local.dailyLogs || {}),
    ...Object.keys(remote.dailyLogs || {}),
  ]);
  const mergedLogs = {};
  for (const iso of allDates) {
    const pLog = primary.dailyLogs?.[iso];
    const sLog = secondary.dailyLogs?.[iso];
    if (pLog && !sLog) {
      mergedLogs[iso] = deepClone(pLog);
      continue;
    }
    if (!pLog && sLog) {
      mergedLogs[iso] = deepClone(sLog);
      continue;
    }

    const mergedQuests = mergeById(pLog.quests || [], sLog.quests || [], (pQ, sQ) => {
      const completed = Boolean(pQ.completed || sQ.completed);
      const completedAt = completed
        ? (tsOf(pQ.completedAt) >= tsOf(sQ.completedAt) ? (pQ.completedAt || sQ.completedAt) : (sQ.completedAt || pQ.completedAt))
        : null;
      const mergedObjectives = mergeById(pQ.objectives || [], sQ.objectives || [], (pO, sO) => ({
        ...pO,
        done: Boolean(pO.done || sO.done),
        deadline: pO.deadline || sO.deadline || null,
      }));
      return {
        ...pQ,
        priority: normalizePriority(pQ.priority || sQ.priority),
        objectives: mergedObjectives,
        completed,
        completedAt,
        slipped: completed ? false : Boolean(pQ.slipped || sQ.slipped),
        frictionTag: completed ? null : (pQ.frictionTag || sQ.frictionTag),
        slipNote: completed ? '' : (pQ.slipNote || sQ.slipNote),
        tags: Array.from(new Set([...(pQ.tags || []), ...(sQ.tags || [])])),
      };
    });

    const mergedDeck = deepClone(sLog.stoicDeck || {});
    for (const [cardId, pCard] of Object.entries(pLog.stoicDeck || {})) {
      const sCard = mergedDeck[cardId];
      if (!sCard || tsOf(pCard?.updatedAt) >= tsOf(sCard?.updatedAt)) {
        mergedDeck[cardId] = deepClone(pCard);
      }
    }

    mergedLogs[iso] = {
      date: iso,
      pulse: normalizePulse(pLog.pulse || sLog.pulse),
      activeShield: pLog.activeShield || sLog.activeShield || null,
      shieldRewarded: Boolean(pLog.shieldRewarded || sLog.shieldRewarded),
      shutdownDone: Boolean(pLog.shutdownDone || sLog.shutdownDone),
      note: pLog.note || sLog.note || '',
      stoicDeck: mergedDeck,
      detours: mergeById(pLog.detours || [], sLog.detours || []),
      intercepts: mergeById(pLog.intercepts || [], sLog.intercepts || []),
      flexOverrides: { ...(sLog.flexOverrides || {}), ...(pLog.flexOverrides || {}) },
      quests: mergedQuests,
    };
  }
  merged.dailyLogs = mergedLogs;

  // 5. Calendar Events (union by id + deduplicate identical date|startTime|title)
  const rawMergedEvents = mergeById(primary.calendarEvents || [], secondary.calendarEvents || [], (pEv, sEv) => ({
    ...pEv,
    reminderDismissed: Boolean(pEv.reminderDismissed || sEv.reminderDismissed),
    remindDaysBefore: Math.max(Number(pEv.remindDaysBefore) || 0, Number(sEv.remindDaysBefore) || 0),
  }));
  const seenEventKeys = new Set();
  merged.calendarEvents = rawMergedEvents
    .filter((ev) => {
      const key = `${ev.date}|${ev.startTime}|${String(ev.title || '').toLowerCase()}`;
      if (seenEventKeys.has(key)) return false;
      seenEventKeys.add(key);
      return true;
    })
    .sort((a, b) => `${a.date}T${a.startTime}`.localeCompare(`${b.date}T${b.startTime}`));

  // 6. Journal Entries (union by id; newer updatedAt wins; preserve GDocs sync metadata)
  merged.journalEntries = mergeById(primary.journalEntries || [], secondary.journalEntries || [], (pJ, sJ) => {
    const newer = tsOf(pJ.updatedAt) >= tsOf(sJ.updatedAt) ? pJ : sJ;
    const older = newer === pJ ? sJ : pJ;
    return {
      ...newer,
      syncedToGDocsAt: newer.syncedToGDocsAt || older.syncedToGDocsAt || null,
      gdocUrl: newer.gdocUrl || older.gdocUrl || null,
    };
  }).sort((a, b) => b.date.localeCompare(a.date) || String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  // 7. Focus Sessions, Stats, Circuit Breaker & Inbox Media
  merged.focusSessions = mergeById(primary.focusSessions || [], secondary.focusSessions || [])
    .sort((a, b) => String(b.endedAt || b.date || '').localeCompare(String(a.endedAt || a.date || '')))
    .slice(0, 120);

  merged.focusStats = {
    totalIntercepts: Math.max(
      Number(local.focusStats?.totalIntercepts) || 0,
      Number(remote.focusStats?.totalIntercepts) || 0
    ),
    totalSessions: Math.max(
      merged.focusSessions.length,
      Number(local.focusStats?.totalSessions) || 0,
      Number(remote.focusStats?.totalSessions) || 0
    ),
  };

  merged.circuitBreakerLogs = mergeById(primary.circuitBreakerLogs || [], secondary.circuitBreakerLogs || [])
    .sort((a, b) => String(b.completedAt || b.date || '').localeCompare(String(a.completedAt || a.date || '')))
    .slice(0, 50);

  const mediaRank = { pending: 0, discussed: 1, archived: 2 };
  merged.inboxMedia = mergeById(primary.inboxMedia || [], secondary.inboxMedia || [], (pM, sM) => {
    const winner = (mediaRank[pM.status] ?? 0) >= (mediaRank[sM.status] ?? 0) ? pM : sM;
    return {
      ...winner,
      caption: pM.caption || sM.caption || '',
      agentNotes: pM.agentNotes || sM.agentNotes || '',
    };
  }).sort((a, b) => String(b.createdAt || b.date || '').localeCompare(String(a.createdAt || a.date || '')));

  // 7b. Reading Session (newer title/pageTotal, max minutesToday/pageCurrent, union articles)
  const pRead = normalizeReadingSession(primary.readingSession);
  const sRead = normalizeReadingSession(secondary.readingSession);
  const mergedPageTotal = Math.max(1, pRead.pageTotal || sRead.pageTotal);
  merged.readingSession = normalizeReadingSession({
    title: pRead.title || sRead.title,
    minutesToday: Math.max(pRead.minutesToday, sRead.minutesToday),
    pageCurrent: Math.min(mergedPageTotal, Math.max(pRead.pageCurrent, sRead.pageCurrent)),
    pageTotal: mergedPageTotal,
    articles: Array.from(new Set([...(pRead.articles || []), ...(sRead.articles || [])])),
  });

  // 7c. Farmhouse Sanctuary Care (max counters, latest timestamps)
  const pCare = normalizeSanctuaryCare(primary.sanctuaryCare);
  const sCare = normalizeSanctuaryCare(secondary.sanctuaryCare);
  const latestIso = (a, b) => (tsOf(a) >= tsOf(b) ? (a || b || null) : (b || a || null));
  merged.sanctuaryCare = normalizeSanctuaryCare({
    cropsWatered: Math.max(pCare.cropsWatered, sCare.cropsWatered),
    animalsFed: Math.max(pCare.animalsFed, sCare.animalsFed),
    hearthTended: Math.max(pCare.hearthTended, sCare.hearthTended),
    lastWateredAt: latestIso(pCare.lastWateredAt, sCare.lastWateredAt),
    lastFedAt: latestIso(pCare.lastFedAt, sCare.lastFedAt),
    lastHearthAt: latestIso(pCare.lastHearthAt, sCare.lastHearthAt),
  });

  // 8. Agent Sync history (union, never leak sync tokens)
  const mergedHistory = mergeById(primary.agentSync?.history || [], secondary.agentSync?.history || [])
    .sort((a, b) => String(b.appliedAt || '').localeCompare(String(a.appliedAt || '')))
    .slice(0, 20);
  merged.agentSync = {
    ...primary.agentSync,
    history: mergedHistory,
    lastSyncAt: tsOf(primary.agentSync?.lastSyncAt) >= tsOf(secondary.agentSync?.lastSyncAt)
      ? primary.agentSync?.lastSyncAt || null
      : secondary.agentSync?.lastSyncAt || null,
  };

  const maxTs = Math.max(localTs, remoteTs);
  merged.profile.updatedAt = maxTs > 0 ? new Date(maxTs).toISOString() : new Date().toISOString();
  merged.schemaVersion = SCHEMA_VERSION;
  return merged;
}

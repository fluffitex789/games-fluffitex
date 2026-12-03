export type GameId =
  | 'language-guess'
  | 'world-pin'
  | 'wordle'
  | 'accent-guess'
  | 'country-sounds'
  | 'word-detective'
  | 'language-speedrun';

export type GameStatus = 'available' | 'coming_soon';

export type GameDefinition = {
  id: GameId;
  index: string;
  title: string;
  descriptionEn: string;
  descriptionDe: string;
  status: GameStatus;
  accentTone: string;
};

export type LanguageGuessModeId = 'classic' | 'hard' | 'speedrun' | 'endless';

export type LanguageGuessModeConfig = {
  id: LanguageGuessModeId;
  labelEn: string;
  labelDe: string;
  descriptionEn: string;
  descriptionDe: string;
  optionCount: number;
  timeLimitSeconds: number | null;
  available: boolean;
};

export const LANGUAGE_GUESS_MODES: LanguageGuessModeConfig[] = [
  {
    id: 'classic',
    labelEn: 'Classic',
    labelDe: 'Klassisch',
    descriptionEn: 'Four language choices. Take your time and listen closely.',
    descriptionDe: 'Vier Antwortmöglichkeiten. Hör genau hin und entscheide in Ruhe.',
    optionCount: 4,
    timeLimitSeconds: null,
    available: true,
  },
  {
    id: 'hard',
    labelEn: 'Hard Mode',
    labelDe: 'Schwer',
    descriptionEn: 'Eight language choices per round.',
    descriptionDe: 'Acht Antwortmöglichkeiten pro Runde.',
    optionCount: 8,
    timeLimitSeconds: null,
    available: false,
  },
  {
    id: 'speedrun',
    labelEn: 'Speedrun',
    labelDe: 'Speedrun',
    descriptionEn: 'Identify as many languages as possible in 60 seconds.',
    descriptionDe: 'Erkenne so viele Sprachen wie möglich in 60 Sekunden.',
    optionCount: 4,
    timeLimitSeconds: 60,
    available: false,
  },
  {
    id: 'endless',
    labelEn: 'Endless',
    labelDe: 'Endlos',
    descriptionEn: 'Keep playing until your first mistake.',
    descriptionDe: 'Spiele so lange weiter, bis dir ein Fehler unterläuft.',
    optionCount: 4,
    timeLimitSeconds: null,
    available: false,
  },
];

export const PLATFORM_GAMES: GameDefinition[] = [
  {
    id: 'language-guess',
    index: '01',
    title: 'LANGUAGE GUESS',
    descriptionEn: 'Listen to a random sentence in an unknown language. Can you figure out what it is?',
    descriptionDe: 'Höre einen zufälligen Satz in einer unbekannten Sprache. Findest du heraus, welche es ist?',
    status: 'available',
    accentTone: '#FF6542',
  },
  {
    id: 'world-pin',
    index: '02',
    title: 'WORLD PIN',
    descriptionEn:
      'Drop into real Street View streets solo—or set 3 pins (1, 2, 3) and let your Twitch or YouTube chat vote in real time.',
    descriptionDe:
      'Lande auf echten Street-View-Straßen im Solo-Modus – oder setze 3 Pins (1, 2, 3) und lass deinen Twitch- oder YouTube-Chat live mitraten.',
    status: 'available',
    accentTone: '#2E5EAA',
  },
  {
    id: 'wordle',
    index: '03',
    title: 'WORDLE',
    descriptionEn:
      'Crack the secret 5-letter word in six tries solo—with live Twitch Chat co-op arriving next.',
    descriptionDe:
      'Knacke das geheime 5-Buchstaben-Wort in sechs Versuchen solo – Twitch-Chat-Modus folgt als Nächstes.',
    status: 'available',
    accentTone: '#2A7B5C',
  },
  {
    id: 'accent-guess',
    index: '04',
    title: 'ACCENT GUESS',
    descriptionEn: "Can you recognize where someone's accent comes from?",
    descriptionDe: 'Erkennst du anhand der Aussprache, woher jemand stammt?',
    status: 'coming_soon',
    accentTone: '#2E5EAA',
  },
  {
    id: 'country-sounds',
    index: '05',
    title: 'COUNTRY SOUNDS',
    descriptionEn: 'Listen to sounds from around the world and identify their origin.',
    descriptionDe: 'Lausche Alltagsgeräuschen aus aller Welt und errate ihren Ursprung.',
    status: 'coming_soon',
    accentTone: '#2A7B5C',
  },
  {
    id: 'word-detective',
    index: '06',
    title: 'WORD DETECTIVE',
    descriptionEn: 'Discover the meaning of mysterious words.',
    descriptionDe: 'Entdecke die wahre Bedeutung geheimnisvoller Wörter.',
    status: 'coming_soon',
    accentTone: '#8C4A9E',
  },
  {
    id: 'language-speedrun',
    index: '07',
    title: 'LANGUAGE SPEEDRUN',
    descriptionEn: 'How many languages can you identify before time runs out?',
    descriptionDe: 'Wie viele Sprachen kannst du erkennen, bevor die Zeit abläuft?',
    status: 'coming_soon',
    accentTone: '#C87D28',
  },
];

export type LanguageGuessProgress = {
  score: number;
  highScore: number;
  totalRounds: number;
  correctRounds: number;
  currentStreak: number;
  bestStreak: number;
};

export type RoundOption = {
  code: string;
  nameEn: string;
  nameDe: string;
  nativeName: string;
};

export type RoundRevealPayload = {
  isCorrect: boolean;
  correctCode: string;
  correctLanguage: {
    code: string;
    nameEn: string;
    nameDe: string;
    nativeName: string;
    flag: string;
    factEn: string;
    factDe: string;
  };
  sentence: {
    id: string;
    topic: string;
    text: string;
    translationDe: string;
    translationEn: string;
  };
};

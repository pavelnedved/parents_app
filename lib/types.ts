export interface NameEntry {
  characters: string;
  pinyin: string;
  meaning: string;
  category: string;
}

export interface NameCategory {
  id: string;
  label: string;
  description: string;
  names: NameEntry[];
}

export interface ElicitRound {
  round: number; // 1, 2, or 3
  candidates: NameEntry[];
}

export interface AppState {
  surname: string;
  categories: NameCategory[];
  picks: NameEntry[]; // all picks across rounds 1-3
  round1Candidates: NameEntry[];
  round2Candidates: NameEntry[];
  round3Candidates: NameEntry[];
}

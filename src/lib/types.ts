export type Level = 'n5' | 'n4' | 'n3' | 'n2' | 'n1';
export const LEVELS: readonly Level[] = ['n5', 'n4', 'n3', 'n2', 'n1'];

/** [character, on'yomi, kun'yomi (okurigana after "."), meanings, components] */
export type KanjiRow = [string, string[], string[], string[], string];
/** [word, reading, meaning, level index into LEVELS, common?] */
export type WordRow = [string, string, string, number, 0 | 1];

export interface Kanji { char: string; on: string[]; kun: string[]; meanings: string[]; parts: string; level: Level }
export interface Word { text: string; reading: string; meaning: string; level: Level; common: boolean }

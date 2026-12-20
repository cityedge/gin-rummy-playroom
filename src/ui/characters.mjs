// Stable cast-to-policy mapping. Portrait cells follow the approved sheet, row-major.
// Art is presentation only: names, gender and ranking never change AI decisions.
import { deepFreeze } from '../core/engine.mjs';

export const CAST_VERSION = 'cast-v1';
export const CHARACTERS = deepFreeze([
  ['134', 'レイコ', 'Reiko'], ['144', 'ハルト', 'Haruto'],
  ['142', 'スズ', 'Suzu'], ['131', 'ゲンドウ', 'Gendo'],
  ['253', 'マコト', 'Makoto'], ['053', 'リツ', 'Ritsu'],
  ['188', 'サヨ', 'Sayo'], ['167', 'タイジ', 'Taiji'],
  ['189', 'ヒナ', 'Hina'], ['252', 'シン', 'Shin'],
  ['211', 'カオル', 'Kaoru'], ['205', 'オサム', 'Osamu'],
  ['095', 'トモエ', 'Tomoe'], ['234', 'レン', 'Ren'],
  ['230', 'チヨ', 'Chiyo'], ['218', 'タクミ', 'Takumi'],
  ['083', 'ミオ', 'Mio'], ['137', 'イッセイ', 'Issei'],
  ['181', 'ナツミ', 'Natsumi'], ['242', 'ソウタ', 'Sota'],
  ['175', 'フミ', 'Fumi'], ['200', 'ケイ', 'Kei'],
  ['141', 'アカリ', 'Akari'], ['045', 'マサオ', 'Masao'],
  ['251', 'ユキノ', 'Yukino'], ['214', 'ダイゴ', 'Daigo'],
  ['067', 'コハル', 'Koharu'], ['254', 'レオン', 'Leon'],
  ['028', 'ツバキ', 'Tsubaki'], ['159', 'ジュン', 'Jun'],
  ['163', 'シオリ', 'Shiori'], ['202', 'エイジ', 'Eiji']
].map(([number, ja, en], cell) => ({ id: `candidate-${number}`, name: { ja, en }, cell })));

export const characterFor = id => CHARACTERS.find(c => c.id === id);
export const characterName = (id, locale = 'ja') => characterFor(id)?.name[locale === 'ja' ? 'ja' : 'en'] ?? id;
export const rankLabel = (rank, locale = 'ja') => locale === 'ja' ? `${rank}位` : `#${rank}`;

// The source sheet is 1536×1024: eight 192×256 cells per row.
// Display only the upper 224px of a cell; original printed labels stay outside the viewport.
export function portraitMarkup(id, className = '') {
  const character = characterFor(id);
  if (!character) return '';
  const x = character.cell % 8 * 100 / 7, y = Math.floor(character.cell / 8) * 32;
  return `<span class="character-portrait ${className}" data-portrait="${id}" aria-hidden="true" style="background-position:${x}% ${y}%"></span>`;
}

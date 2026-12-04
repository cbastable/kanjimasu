const TABLE: Record<string, string> = {
  a:'あ',i:'い',u:'う',e:'え',o:'お',ka:'か',ki:'き',ku:'く',ke:'け',ko:'こ',sa:'さ',shi:'し',si:'し',su:'す',se:'せ',so:'そ',
  ta:'た',chi:'ち',ti:'ち',tsu:'つ',tu:'つ',te:'て',to:'と',na:'な',ni:'に',nu:'ぬ',ne:'ね',no:'の',ha:'は',hi:'ひ',fu:'ふ',hu:'ふ',he:'へ',ho:'ほ',
  ma:'ま',mi:'み',mu:'む',me:'め',mo:'も',ya:'や',yu:'ゆ',yo:'よ',ra:'ら',ri:'り',ru:'る',re:'れ',ro:'ろ',wa:'わ',wo:'を',nn:'ん',"n'":'ん',
  ga:'が',gi:'ぎ',gu:'ぐ',ge:'げ',go:'ご',za:'ざ',ji:'じ',zi:'じ',zu:'ず',ze:'ぜ',zo:'ぞ',da:'だ',di:'ぢ',du:'づ',de:'で',do:'ど',
  ba:'ば',bi:'び',bu:'ぶ',be:'べ',bo:'ぼ',pa:'ぱ',pi:'ぴ',pu:'ぷ',pe:'ぺ',po:'ぽ','-':'ー',
};
for (const [c, k] of Object.entries({ k:'き', g:'ぎ', n:'に', h:'ひ', b:'び', p:'ぴ', m:'み', r:'り' })) {
  TABLE[`${c}ya`] = k + 'ゃ'; TABLE[`${c}yu`] = k + 'ゅ'; TABLE[`${c}yo`] = k + 'ょ';
}
for (const [c, k] of Object.entries({ sh:'し', sy:'し', ch:'ち', ty:'ち', j:'じ', jy:'じ', zy:'じ' })) {
  TABLE[`${c}a`] = k + 'ゃ'; TABLE[`${c}u`] = k + 'ゅ'; TABLE[`${c}o`] = k + 'ょ';
}

export const toHiragana = (s: string) =>
  s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** Romaji, katakana or hiragana in; hiragana out. Unfinished romaji is kept as is. */
export function normalizeReading(input: string): string {
  const s = toHiragana(input.normalize('NFKC').toLowerCase().replace(/[\s.・]/g, ''));
  let out = '';
  for (let i = 0; i < s.length;) {
    const c = s[i]!;
    if (c === s[i + 1] && /[bcdfghjkmpqrstvwxyz]/.test(c)) { out += 'っ'; i++; continue; }
    if (c === 't' && s.startsWith('ch', i + 1)) { out += 'っ'; i++; continue; }
    let hit = '';
    for (let n = 3; n > 0 && !hit; n--) {
      const part = s.slice(i, i + n);
      // "nn" followed by a vowel or y is ん + な-row, as in "konna".
      if (part === 'nn' && /[aiueoy]/.test(s[i + 2] ?? '')) continue;
      if (TABLE[part]) hit = part;
    }
    if (hit) { out += TABLE[hit]; i += hit.length; }
    else if (c === 'n') { out += 'ん'; i++; }
    else { out += c; i++; }
  }
  return out;
}

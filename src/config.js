// 修改根目录 gift.txt 就可以定制礼物。这里仅保留通用主题和缺省文案。
export const GIFT_CONFIG = {
  /** 水晶球底座铭牌日期 */
  dateLabel: '2026.12.25',

  /** 信封下方日期栏文案 */
  envelopeSubtitle: '2026 · 12 · 25 · 来自冰雪圣诞信箱',

  /** 没写名字时的默认展示文案 */
  defaultSkySubtitle: 'Winter Night',
  defaultPlaqueSubtitle: 'WINTER SNOW GLOBE',
  defaultLetterGreeting: 'Dear Friend',

  /** 手写体贺卡正文（每一项为一行） */
  letterLines: [
    'here’s to fewer worries',
    'and more laughs together',
    'in the new year.',
  ],
};

export function parseGift(text) {
  // Keep the first line even when empty. The rest is ordinary multiline text.
  const [first, ...lines] = text.replace(/^\uFEFF/, '').split(/\r\n?|\n/);
  const name = first.replace(/^\s*(?:收件人|名字|姓名|To)\s*[:：]\s*/i, '').trim();
  const body = lines.join('\n').replace(/^(?:[ \t]*\n)+|\s+$/g, '');
  return {
    recipientName: name.replace(/\t+/g, ' '),
    letterLines: body ? body.split('\n') : GIFT_CONFIG.letterLines,
  };
}

export function formatPlaqueName(name) {
  return name.replace(/[a-z]+/g, (s) => s.toUpperCase());
}

import defaultText from '../gift.txt';
import { parseGift } from './config.js';

// The launchers replace the file reference with Base64 bytes. Even HTML-like
// text, quotes, backticks and emoji are only ever read as UTF-8, never code.
const source = document.getElementById('gift-data').content;
const canEdit = source.startsWith('file:');
const local = location.protocol === 'file:';
const decoder = new TextDecoder('utf-8', { fatal: true });

function embeddedText() {
  return decoder.decode(Uint8Array.from(atob(source), c => c.charCodeAt(0)));
}

// Snapshot the original markup before Three.js or the switch changes it.
// Keep just a reference to the large application script until a file is dropped.
function capturePage() {
  const app = document.currentScript;
  const head = document.head.outerHTML;
  const body = Array.from(document.body.children).filter(el => el !== app)
    .map(el => el.outerHTML).join('\n');
  return encoded => {
    const markup = head.replace(source, encoded);
    const blob = new Blob(['<!DOCTYPE html><html lang="zh-CN">', markup,
      '<body>', body, app.outerHTML, '</body></html>'], { type: 'text/html;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'Christmas.html';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  };
}
const saveCopy = canEdit && local ? capturePage() : null;

export function bindGift(render, notify) {
  if (!canEdit) {
    render(parseGift(embeddedText()));
    return;
  }
  render(parseGift(defaultText));
  if (!local) {
    // A static host (including GitHub Pages) can serve the editable file.
    // If the owner publishes only the HTML, retain the built-in letter.
    fetch(source.slice(5), { cache: 'no-store' })
      .then(response => {
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) return;
        return response.arrayBuffer();
      })
      .then(bytes => {
        if (!bytes) return;
        const text = decoder.decode(bytes);
        if (text !== defaultText) render(parseGift(text));
      })
      .catch(() => { /* No accompanying text file. */ });
    return;
  }

  // file:// pages cannot fetch arbitrary neighbouring files. Dragging the
  // letter here is a browser-only alternative to the double-click launchers.
  window.addEventListener('dragover', event => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault();
  });
  window.addEventListener('drop', async event => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (!file || !/\.txt$/i.test(file.name)) {
      notify('请选择文本文档', '把写好的 gift.txt 拖进水晶球。');
      return;
    }
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const gift = parseGift(decoder.decode(bytes));
      render(gift);
      let binary = '';
      for (let i = 0; i < bytes.length; i += 8192) {
        binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
      }
      saveCopy(btoa(binary));
      notify('圣诞来信已更新', '把下载的 Christmas.html 发给对方就可以了。');
    } catch {
      notify('未能读取来信', '请将文本文档保存为 UTF-8 编码，再拖进来。');
    }
  });
}

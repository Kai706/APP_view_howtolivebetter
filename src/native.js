// 和手机系统打交道的几件事：分享、复制、保存文件。在 App 里走 Capacitor 插件，在浏览器里走网页接口。
import { Capacitor } from '@capacitor/core';
import { plain, refLabel } from './data.js';
import { toast } from './ui.jsx';

export const isNative = () => Capacitor.isNativePlatform();
export const UPSTREAM_SITE = 'https://eternity4719.github.io/HowToLiveBetter/';

export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 退回老办法 */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove(); return ok;
  } catch { return false; }
}

export async function shareText({ title, text, url }) {
  const body = [text, url].filter(Boolean).join('\n');
  if (isNative()) {
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share({ title, text, url, dialogTitle: '分享这一条' });
      return;
    } catch (err) { if (/cancel/i.test(String(err?.message))) return; }
  } else if (navigator.share) {
    try { await navigator.share({ title, text, url }); return; } catch (err) { if (err?.name === 'AbortError') return; }
  }
  toast(await copyText(`${title}\n${body}`) ? '已复制，可以粘贴给别人' : '复制没成功，请手动选中文字复制');
}

export const shareEntry = e => shareText({
  title: `${plain(e.title)}（人生指南 - 马来西亚版本，${refLabel(e)}）`,
  text: plain(e.human || ''),
  // 马来西亚篇只在这个 App 里有，没有可以分享的网址
  url: e.region === 'my' ? undefined : `${UPSTREAM_SITE}#e-${e.s}-${e.n}`,
});

export async function saveFile(name, text) {
  if (isNative()) {
    try {
      const { Share } = await import('@capacitor/share');
      // 安卓上没法直接写下载目录，用系统分享把备份存到网盘、微信或文件管理里
      await Share.share({ title: name, text, dialogTitle: '保存备份' });
      return;
    } catch { /* 走下面的复制 */ }
    toast(await copyText(text) ? '备份内容已复制，可以粘贴保存到备忘录' : '导出没成功');
    return;
  }
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Layar Backup & restore (menu watchlist). Mekanisme file: unduh blob + input file
// standar web (jalur yang sama dengan unduh gambar di browser). Di WebView Android
// app ini tidak punya DownloadListener/file-chooser native, jadi unduh/pilih file
// belum terbukti di HP asli — salin/tempel JSON disediakan sebagai jalan yang pasti.
import { BACKUP_MAX_BYTES, applyRestore, buildBackup, parseBackup, prerestoreInfo, restorePrerestore } from './backup';
import type { PreparedRestore } from './backup';
import { openSheet, toast } from './ui';
import { h } from './util';

const appVersion = (): string => {
  const v = (window as unknown as { __apo?: { version?: unknown } }).__apo?.version;
  return typeof v === 'string' && v ? v : 'unknown';
};

function downloadText(text: string, filename: string): void {
  const blob = new Blob([text], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

function copyText(text: string, done: (ok: boolean) => void): void {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(() => done(true), () => done(false));
    return;
  }
  const ta = h('textarea', { style: { position: 'fixed', opacity: '0' } }) as HTMLTextAreaElement;
  ta.value = text;
  document.body.append(ta);
  ta.select();
  try { done(document.execCommand('copy')); } catch { done(false); }
  ta.remove();
}

export function openBackup(opts: { priceOf?: (key: string) => number | undefined } = {}): void {
  const body = h('div', { class: 'settings bk' });
  const sheet = openSheet('Backup & restore', body, { tall: true });
  const kv = localStorage;

  const reloadSoon = (msg: string): void => {
    toast(msg, 4000);
    sheet.close();
    setTimeout(() => location.reload(), 500);
  };

  const showPreview = (prepared: PreparedRestore): void => {
    const status = h('p', { class: 'bk-status', role: 'status' });
    body.replaceChildren(
      h('div', { class: 'txt' },
        h('p', null, `Backup dibuat: ${prepared.exportedAt} · versi app ${prepared.appVersion}`),
        h('p', null, 'Restore mengganti seluruh isi seksi di bawah dengan isi file. Keadaan sekarang disimpan dulu sebagai snapshot pra-restore, jadi ada jalan pulang.'),
        h('ul', { class: 'bk-list' }, ...prepared.report.map(r => h('li', null, r))),
        status,
        h('div', { class: 'txt-btns' },
          h('button', { class: 'btn', onClick: () => showMain() }, 'Batal'),
          h('button', {
            class: 'btn pri',
            onClick: () => {
              const r = applyRestore(kv, prepared);
              if (r.ok) reloadSoon('Restore selesai. App dimuat ulang…');
              else status.textContent = r.error || 'Restore gagal.';
            },
          }, 'Ganti semua & restore'))),
    );
  };

  const checkText = (text: string, sizeBytes: number, status: HTMLElement): void => {
    const r = parseBackup(text, { sizeBytes, priceOf: opts.priceOf });
    if (!r.ok) {
      status.textContent = r.error;
      return;
    }
    showPreview(r.prepared);
  };

  function showMain(): void {
    const built = buildBackup(kv, appVersion());
    const status = h('p', { class: 'bk-status', role: 'status' });
    const fileIn = h('input', {
      type: 'file',
      accept: '.json,application/json',
      class: 'txt-in bk-file',
      'aria-label': 'Pilih file backup JSON',
    }) as HTMLInputElement;
    fileIn.addEventListener('change', () => {
      const f = fileIn.files?.[0];
      if (!f) return;
      if (f.size > BACKUP_MAX_BYTES) {
        status.textContent = `File terlalu besar (${(f.size / 1048576).toFixed(1)} MB, batas 10 MB).`;
        return;
      }
      f.text().then(
        t => checkText(t, f.size, status),
        () => { status.textContent = 'File tidak bisa dibaca.'; },
      );
    });
    const paste = h('textarea', {
      class: 'txt-in bk-ta',
      rows: '4',
      placeholder: 'Atau tempel isi JSON backup di sini…',
      'aria-label': 'Tempel JSON backup',
    }) as HTMLTextAreaElement;
    const pre = prerestoreInfo(kv);
    body.replaceChildren(
      h('div', { class: 'txt' },
        h('h3', { class: 'bk-h' }, 'Export backup'),
        h('p', null, 'Satu file JSON berisi daftar pantau, pengaturan, gambar, dan alert. Webhook alert tidak ikut (bisa mengandung token). File ini berisi pengaturan dan catatan alert-mu — simpan baik-baik, jangan dibagikan sembarangan.'),
        h('ul', { class: 'bk-list' }, ...built.summary.map(s => h('li', null, s))),
        ...built.warnings.map(w => h('p', { class: 'bk-warn' }, w)),
        h('div', { class: 'txt-btns bk-btns' },
          h('button', {
            class: 'btn',
            onClick: () => copyText(built.text, ok => { status.textContent = ok ? 'JSON backup disalin. Tempel dan simpan sebagai file .json.' : 'Gagal menyalin.'; }),
          }, 'Salin JSON'),
          h('button', {
            class: 'btn pri',
            onClick: () => {
              downloadText(built.text, built.filename);
              status.textContent = `Unduhan ${built.filename} dimulai. Bila di app Android unduhan tidak muncul, pakai Salin JSON.`;
            },
          }, 'Unduh file JSON')),
        h('h3', { class: 'bk-h' }, 'Import / restore'),
        h('p', null, 'Pilih file backup (maks 10 MB). Isinya diperiksa dan ditampilkan dulu sebagai pratinjau sebelum apa pun ditulis. Bila pemilih file tidak terbuka di app Android, tempel isi JSON-nya.'),
        fileIn,
        paste,
        h('div', { class: 'txt-btns bk-btns' },
          h('button', {
            class: 'btn pri',
            onClick: () => {
              const t = paste.value.trim();
              if (!t) { status.textContent = 'Tempel isi JSON backup dulu, atau pilih file.'; return; }
              checkText(t, new TextEncoder().encode(t).length, status);
            },
          }, 'Periksa & pratinjau')),
        pre
          ? h('div', null,
              h('h3', { class: 'bk-h' }, 'Jalan pulang'),
              h('p', null, `Ada snapshot keadaan sebelum restore terakhir${pre.savedAt ? ` (${new Date(pre.savedAt).toLocaleString()})` : ''}.`),
              h('div', { class: 'txt-btns bk-btns' },
                h('button', {
                  class: 'btn',
                  onClick: () => {
                    const r = restorePrerestore(kv);
                    if (r.ok) reloadSoon(r.error || 'Keadaan sebelum restore dipulihkan. App dimuat ulang…');
                    else status.textContent = r.error || 'Gagal memulihkan snapshot.';
                  },
                }, 'Pulihkan keadaan sebelum restore terakhir')))
          : null,
        status),
    );
  }

  showMain();
}

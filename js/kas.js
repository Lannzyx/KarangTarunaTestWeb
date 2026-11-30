/* Filter kas untuk versi statis: hitung ulang ringkasan & tabel di sisi peramban. */
(() => {
  const data = Array.isArray(window.KAS_DATA) ? window.KAS_DATA : [];
  const form = document.getElementById('form-kas');
  const tbody = document.getElementById('baris-kas');
  if (!form || !tbody) return;

  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const rupiah = (n) => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 });
  const tgl = (iso) => {
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? 'Tanggal belum ditentukan' : `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  };
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const semua = data.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  const kosong = document.getElementById('kosong-kas');
  const info = document.getElementById('info-kas');
  const reset = document.getElementById('tombol-reset');

  const terapkan = () => {
    const fd = new FormData(form);
    const dari = String(fd.get('from') || '');
    const sampai = String(fd.get('to') || '');
    const kat = String(fd.get('category') || '');

    const hasil = semua.filter((r) =>
      (!dari || String(r.date || '') >= dari) &&
      (!sampai || String(r.date || '') <= sampai) &&
      (!kat || r.category === kat)
    );
    const masuk = hasil.filter((r) => r.type === 'pemasukan').reduce((t, r) => t + Number(r.amount || 0), 0);
    const keluar = hasil.filter((r) => r.type === 'pengeluaran').reduce((t, r) => t + Number(r.amount || 0), 0);

    document.getElementById('kas-saldo').textContent = rupiah(masuk - keluar);
    document.getElementById('kas-masuk').textContent = rupiah(masuk);
    document.getElementById('kas-keluar').textContent = rupiah(keluar);
    document.getElementById('kas-saldo-k').textContent = 'Saldo Saat Ini' + ((dari || sampai || kat) ? ' (filter)' : '');

    tbody.innerHTML = hasil.map((r) => `
      <tr>
        <td style="white-space:nowrap;">${esc(tgl(r.date))}</td>
        <td>${esc(r.description)}</td>
        <td>${esc(r.category || '-')}</td>
        <td>${r.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}</td>
        <td style="white-space:nowrap;font-weight:750;color:var(--ink);">${rupiah(r.amount)}</td>
        <td>${r.attachment ? `<a href="${esc(r.attachment)}" target="_blank" rel="noopener" class="prose-link">Lihat</a>` : '<span class="muted">&mdash;</span>'}</td>
      </tr>`).join('');

    const adaFilter = Boolean(dari || sampai || kat);
    if (kosong) {
      kosong.hidden = hasil.length > 0;
      kosong.textContent = adaFilter
        ? 'Tidak ada transaksi pada rentang tanggal atau kategori itu. Coba perluas filternya.'
        : 'Belum ada transaksi kas yang dicatat.';
    }
    if (info) {
      info.textContent = adaFilter
        ? `Menampilkan ${hasil.length} dari ${semua.length} transaksi sesuai filter.`
        : `Menampilkan seluruh ${semua.length} transaksi.`;
    }
    if (reset) reset.hidden = !adaFilter;
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); terapkan(); });
  if (reset) reset.addEventListener('click', (e) => { e.preventDefault(); form.reset(); terapkan(); });
  terapkan();
})();

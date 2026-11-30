/* Tambahan khusus versi statis: banner demo & validasi form kontak di sisi peramban. */
(() => {
  // Banner demo bisa ditutup dan diingat di localStorage.
  const banner = document.querySelector('.demo-banner');
  if (banner) {
    try {
      if (localStorage.getItem('kt-demo-banner-hidden') === '1') banner.remove();
    } catch (err) { /* mode privat: biarkan banner tampil */ }
    if (banner.isConnected) {
      const tombol = document.createElement('button');
      tombol.type = 'button';
      tombol.className = 'demo-banner-close';
      tombol.setAttribute('aria-label', 'Tutup pemberitahuan demo');
      tombol.textContent = '\u00d7';
      tombol.addEventListener('click', () => {
        banner.remove();
        try { localStorage.setItem('kt-demo-banner-hidden', '1'); } catch (err) { /* abaikan */ }
      });
      banner.appendChild(tombol);
    }
  }

  // Form kontak: tidak ada backend, hanya validasi & pesan contoh.
  const form = document.getElementById('contact-form');
  const catatan = document.getElementById('catatan-kontak');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const nama = String(fd.get('nama') || '').trim();
    const email = String(fd.get('email') || '').trim();
    const pesan = String(fd.get('pesan') || '').trim();
    const gagal = [];
    if (!nama) gagal.push('nama');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) gagal.push('email');
    if (!pesan) gagal.push('pesan');

    form.querySelectorAll('[aria-invalid="true"]').forEach((el) => el.removeAttribute('aria-invalid'));
    if (gagal.length) {
      gagal.forEach((id) => form.querySelector('#' + id)?.setAttribute('aria-invalid', 'true'));
      form.querySelector('#' + gagal[0])?.focus();
      if (catatan) {
        catatan.className = 'note error';
        catatan.hidden = false;
        catatan.textContent = 'Periksa kembali: ' + gagal.join(', ') + ' belum terisi dengan benar.';
      }
      return;
    }

    form.reset();
    if (catatan) {
      catatan.className = 'note success';
      catatan.hidden = false;
      catatan.textContent = 'Demo: pesan tidak dikirim ke server. Di website resmi, pesan ini masuk ke panel admin dan dibalas via email atau WhatsApp.';
    }
  });
})();

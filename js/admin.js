/* Demo statis panel admin. Semua perubahan hanya sementara di peramban (sessionStorage),
   tidak pernah dikirim ke server. Reload akan mengembalikan data awal. */
(() => {
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const tgl = (iso) => {
    if (!iso) return '-';
    const d = new Date(iso + 'T00:00:00');
    return Number.isNaN(d.getTime()) ? iso : `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
  };
  const rupiah = (n) => 'Rp ' + (Number(n) || 0).toLocaleString('id-ID', { maximumFractionDigits: 0 });

  const seed = window.KT_DEMO || { settings: {}, news: [], sections: [], members: [], schedules: [], kas: [], gallery: [] };
  const STORE_KEY = 'kt-demo-admin-db';

  let db;
  try {
    const saved = sessionStorage.getItem(STORE_KEY);
    db = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(seed));
  } catch (err) {
    db = JSON.parse(JSON.stringify(seed));
  }
  const save = () => {
    try { sessionStorage.setItem(STORE_KEY, JSON.stringify(db)); } catch (err) { /* mode privat: data hilang saat reload */ }
    sessionStorage.setItem('kt-demo-mutated', '1');
  };

  let flashTimer = null;
  const flash = (msg) => {
    const target = $('#admin-flash');
    if (!target) return;
    target.innerHTML = `<div class="flash success" role="status">${esc(msg)}</div>`;
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { target.innerHTML = ''; }, 4000);
  };

  // ---------- Navigasi menu di layar kecil ----------
  const navToggle = $('#admin-nav-toggle');
  const nav = $('#admin-nav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // ---------- Modal formulir ----------
  const modal = $('#admin-modal');
  const modalBody = $('#admin-modal-body');
  const modalTitle = $('#admin-modal-title');
  const lastFocus = new WeakMap();
  let activeForm = null;

  const openModal = (title, formEl, trigger) => {
    if (!modal) return;
    activeForm = formEl;
    modalTitle.textContent = title;
    modalBody.innerHTML = '';
    modalBody.appendChild(formEl);
    if (trigger) lastFocus.set(formEl, trigger);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    const first = formEl.querySelector('input:not([type="hidden"]), select, textarea');
    if (first) first.focus();
  };
  const closeModal = () => {
    if (!modal || modal.hidden) return;
    const trigger = activeForm ? lastFocus.get(activeForm) : null;
    modal.hidden = true;
    document.body.style.overflow = '';
    modalBody.innerHTML = '';
    activeForm = null;
    if (trigger && trigger.isConnected) trigger.focus();
  };
  if (modal) {
    $$('[data-modal-close]', modal).forEach((el) => el.addEventListener('click', closeModal));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
  }

  const confirmDelete = (msg, onYes) => {
    if (window.confirm(msg)) onYes();
  };

  // ---------- Template formulir ----------
  const field = (label, id, type, value, extra = '') => {
    const req = extra.includes('required') ? ' *' : '';
    return `<div class="form-group"><label for="${id}">${label}${req}</label><input id="${id}" name="${id}" type="${type}" value="${esc(value)}" ${extra}></div>`;
  };
  const area = (label, id, value, extra = '') => `<div class="form-group"><label for="${id}">${label}</label><textarea id="${id}" name="${id}" ${extra}>${esc(value)}</textarea></div>`;
  const select = (label, id, options, value) => `<div class="form-group"><label for="${id}">${label}</label><select id="${id}" name="${id}">${options.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(value) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  const check = (label, id, value) => `<div class="form-group"><label class="demo-check" for="${id}"><input type="checkbox" id="${id}" name="${id}"${value ? ' checked' : ''}> ${label}</label></div>`;
  const actions = (text) => `<div class="demo-form-actions"><button class="btn btn-primary" type="submit">${text}</button><button class="btn btn-outline" type="button" data-modal-close>Batal</button></div>`;

  const formEl = (html, onSubmit) => {
    const f = document.createElement('form');
    f.innerHTML = html;
    f.addEventListener('submit', (e) => { e.preventDefault(); onSubmit(new FormData(f)); });
    return f;
  };

  const nextId = (arr) => arr.reduce((m, r) => Math.max(m, Number(r.id) || 0), 0) + 1;
  const today = () => new Date().toISOString().slice(0, 10);

  // ---------- CRUD generik: berita, jadwal, galeri ----------
  const CRUD = {
    news: {
      key: 'news',
      title: 'Berita',
      form(item) {
        return field('Judul', 'title', 'text', item.title || '', 'required')
          + `<div class="row row-3">${field('Tanggal', 'date', 'date', item.date || today())}${field('Kategori', 'category', 'text', item.category || '')}${field('Penulis', 'author', 'text', item.author || 'Admin')}</div>`
          + area('Ringkasan', 'summary', item.summary || '')
          + area('Isi Lengkap (HTML sederhana didukung)', 'content', item.content || '', 'style="min-height:170px"')
          + `<div class="row row-3">${field('Urutan', 'sort_order', 'number', item.sort_order ?? 0)}<div class="form-group">${check('Publik (tampil di situs)', 'is_published', item.is_published !== false)}${check('Sorotan di Beranda', 'is_highlight', Boolean(item.is_highlight))}</div></div>`;
      },
      read(fd, base) {
        return { ...base, title: fd.get('title'), date: fd.get('date'), category: fd.get('category'), author: fd.get('author'), summary: fd.get('summary'), content: fd.get('content'), sort_order: Number(fd.get('sort_order')) || 0, is_published: fd.get('is_published') === 'on', is_highlight: fd.get('is_highlight') === 'on' };
      },
      row(n) {
        return `<tr><td><strong>${esc(n.title)}</strong><div class="small muted">demo/berita/${esc(n.slug || '')}</div></td><td>${esc(tgl(n.date))}</td><td>${esc(n.category)}</td><td>${n.is_published ? '<span class="tag">Publik</span>' : '<span class="tag tag-draft">Draft</span>'}</td><td>${n.is_highlight ? 'Ya' : '-'}</td><td>${Number(n.sort_order) || 0}</td><td class="table-actions"><button class="btn btn-primary btn-sm" type="button" data-edit="${esc(n.id)}">Edit</button><button class="btn btn-danger btn-sm" type="button" data-del="${esc(n.id)}">Hapus</button></td></tr>`;
      },
      head: '<tr><th>Judul</th><th>Tanggal</th><th>Kategori</th><th>Status</th><th>Highlight</th><th>Urutan</th><th>Aksi</th></tr>',
      empty: '<tr><td colspan="7" class="muted">Belum ada berita.</td></tr>',
      initial() { return { slug: '', is_published: true, is_highlight: false, sort_order: 0 }; },
      onSave(base, data) { if (data.title) base.slug = data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); },
    },
    schedules: {
      key: 'schedules',
      title: 'Jadwal',
      form(item) {
        return `<div class="row row-2">${field('Kegiatan', 'title', 'text', item.title || '', 'required')}${field('Tanggal', 'date', 'date', item.date || today())}</div>`
          + `<div class="row row-3">${field('Waktu', 'time_text', 'text', item.time_text || '', 'placeholder="mis. 19.30 WIB"')}${field('Lokasi', 'location', 'text', item.location || '')}${field('Kategori', 'category', 'text', item.category || '')}</div>`
          + area('Keterangan', 'description', item.description || '')
          + check('Tampil di situs', 'is_visible', item.is_visible !== false);
      },
      read(fd, base) {
        return { ...base, title: fd.get('title'), date: fd.get('date'), time_text: fd.get('time_text'), location: fd.get('location'), category: fd.get('category'), description: fd.get('description'), is_visible: fd.get('is_visible') === 'on' };
      },
      row(r) {
        return `<tr><td>${esc(tgl(r.date))}</td><td>${esc(r.time_text || '-')}</td><td><strong>${esc(r.title)}</strong></td><td>${esc(r.location || '-')}</td><td>${r.is_visible ? '<span class="tag">Tampil</span>' : '<span class="tag tag-draft">Disembunyikan</span>'}</td><td class="table-actions"><button class="btn btn-primary btn-sm" type="button" data-edit="${esc(r.id)}">Edit</button><button class="btn btn-danger btn-sm" type="button" data-del="${esc(r.id)}">Hapus</button></td></tr>`;
      },
      head: '<tr><th>Tanggal</th><th>Waktu</th><th>Kegiatan</th><th>Lokasi</th><th>Status</th><th>Aksi</th></tr>',
      empty: '<tr><td colspan="6" class="muted">Belum ada jadwal.</td></tr>',
      initial() { return { is_visible: true }; },
    },
    gallery: {
      key: 'gallery',
      title: 'Foto Galeri',
      form(item) {
        return field('Judul foto (caption)', 'caption', 'text', item.caption || '', 'required')
          + `<div class="form-group"><label for="image">Alamat gambar</label><input id="image" name="image" type="text" value="${esc(item.image || '')}" placeholder="assets/img/kegiatan/..." required></div>`
          + '<p class="help">Versi demo memakai alamat gambar yang sudah ada. Unggah file baru butuh server (versi PHP).</p>';
      },
      read(fd, base) { return { ...base, caption: fd.get('caption'), image: fd.get('image') }; },
      row(g) {
        return `<tr><td><img src="${esc(g.image)}" alt="" width="80" height="56" style="object-fit:cover;border-radius:8px;"></td><td>${esc(g.caption)}</td><td class="table-actions"><button class="btn btn-primary btn-sm" type="button" data-edit="${esc(g.id)}">Edit</button><button class="btn btn-danger btn-sm" type="button" data-del="${esc(g.id)}">Hapus</button></td></tr>`;
      },
      head: '<tr><th>Foto</th><th>Caption</th><th>Aksi</th></tr>',
      empty: '<tr><td colspan="3" class="muted">Belum ada foto.</td></tr>',
      initial() { return {}; },
    },
  };

  const mountCrud = (name) => {
    const cfg = CRUD[name];
    const tbody = $('#crud-rows');
    const addBtn = $('#crud-add');
    if (!cfg || !tbody || !addBtn) return;

    const render = () => {
      const rows = db[cfg.key].slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')) || (Number(a.sort_order) || 0) - (Number(b.sort_order) || 0));
      tbody.innerHTML = rows.length ? rows.map(cfg.row).join('') : cfg.empty;
    };

    const openItem = (item, trigger) => {
      const isNew = !item.id;
      const base = isNew ? cfg.initial() : item;
      const f = formEl(cfg.form(base) + actions(isNew ? 'Tambah' : 'Simpan'), (fd) => {
        const data = cfg.read(fd, { ...base });
        if (isNew) {
          data.id = nextId(db[cfg.key]);
          if (cfg.onSave) cfg.onSave(data, data);
          db[cfg.key].unshift(data);
        } else {
          if (cfg.onSave) cfg.onSave(data, data);
          const i = db[cfg.key].findIndex((r) => String(r.id) === String(item.id));
          if (i > -1) db[cfg.key][i] = data;
        }
        save();
        closeModal();
        render();
        flash(isNew ? `${cfg.title} baru ditambahkan (demo).` : `${cfg.title} diperbarui (demo).`);
      });
      $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
      openModal((isNew ? 'Tambah ' : 'Edit ') + cfg.title, f, trigger);
    };

    addBtn.addEventListener('click', (e) => openItem({}, e.currentTarget));

    tbody.addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit]');
      const del = e.target.closest('[data-del]');
      if (edit) {
        const item = db[cfg.key].find((r) => String(r.id) === edit.dataset.edit);
        if (item) openItem(item, edit);
      }
      if (del) {
        confirmDelete(`Hapus ${cfg.title.toLowerCase()} ini? (hanya di demo)`, () => {
          db[cfg.key] = db[cfg.key].filter((r) => String(r.id) !== del.dataset.del);
          save();
          render();
          flash(`${cfg.title} dihapus (demo).`);
        });
      }
    });

    render();
  };
  ['news', 'schedules', 'gallery'].forEach(mountCrud);

  // ---------- Kas ----------
  const mountKas = () => {
    const tbody = $('#kas-rows');
    if (!tbody) return;
    const sum = () => {
      const masuk = db.kas.filter((r) => r.type === 'pemasukan').reduce((t, r) => t + Number(r.amount || 0), 0);
      const keluar = db.kas.filter((r) => r.type === 'pengeluaran').reduce((t, r) => t + Number(r.amount || 0), 0);
      $('#kas-total-masuk').textContent = rupiah(masuk);
      $('#kas-total-keluar').textContent = rupiah(keluar);
      $('#kas-total-saldo').textContent = rupiah(masuk - keluar);
    };
    const catSelect = $('#kas-filter-cat');
    const renderCats = () => {
      const cats = [...new Set(db.kas.map((r) => r.category).filter(Boolean))].sort();
      const current = catSelect.value;
      catSelect.innerHTML = '<option value="">Semua kategori</option>' + cats.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
      catSelect.value = cats.includes(current) ? current : '';
    };
    const render = () => {
      const dari = $('#kas-filter-from').value;
      const sampai = $('#kas-filter-to').value;
      const kat = catSelect.value;
      const rows = db.kas.filter((r) => (!dari || r.date >= dari) && (!sampai || r.date <= sampai) && (!kat || r.category === kat))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
      tbody.innerHTML = rows.length ? rows.map((r) => `<tr><td>${esc(tgl(r.date))}</td><td>${esc(r.description)}</td><td>${esc(r.category || '-')}</td><td>${r.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran'}</td><td style="white-space:nowrap;font-weight:750;">${rupiah(r.amount)}</td><td class="table-actions"><button class="btn btn-primary btn-sm" type="button" data-edit="${esc(r.id)}">Edit</button><button class="btn btn-danger btn-sm" type="button" data-del="${esc(r.id)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="6" class="muted">Tidak ada transaksi pada filter ini.</td></tr>';
    };
    const refresh = () => { renderCats(); render(); sum(); };

    const kasForm = (item) => `<div class="row row-3">${field('Tanggal', 'date', 'date', item.date || today())}${select('Jenis', 'type', [['pemasukan', 'Pemasukan'], ['pengeluaran', 'Pengeluaran']], item.type || 'pemasukan')}${field('Jumlah (Rp)', 'amount', 'number', item.amount ?? 0, 'required min="1"')}</div>`
      + `<div class="row row-2">${field('Uraian / Penggunaan', 'description', 'text', item.description || '', 'required')}${field('Kategori / Event', 'category', 'text', item.category || '')}</div>`
      + '<p class="help">Lampiran bukti hanya tersedia di versi PHP (butuh server).</p>';

    const openKas = (item, trigger) => {
      const isNew = !item.id;
      const base = isNew ? { type: 'pemasukan', amount: 0 } : item;
      const f = formEl(kasForm(base) + actions(isNew ? 'Tambah Transaksi' : 'Simpan'), (fd) => {
        const data = { ...base, date: fd.get('date') || today(), type: fd.get('type'), amount: Number(fd.get('amount')) || 0, description: fd.get('description'), category: fd.get('category') };
        if (isNew) { data.id = nextId(db.kas); db.kas.unshift(data); }
        else { const i = db.kas.findIndex((r) => String(r.id) === String(item.id)); if (i > -1) db.kas[i] = data; }
        save();
        closeModal();
        refresh();
        flash(isNew ? 'Transaksi ditambahkan (demo).' : 'Transaksi diperbarui (demo).');
      });
      $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
      openModal((isNew ? 'Tambah ' : 'Edit ') + 'Transaksi Kas', f, trigger);
    };

    $('#kas-add').addEventListener('click', (e) => openKas({}, e.currentTarget));
    tbody.addEventListener('click', (e) => {
      const edit = e.target.closest('[data-edit]');
      const del = e.target.closest('[data-del]');
      if (edit) { const item = db.kas.find((r) => String(r.id) === edit.dataset.edit); if (item) openKas(item, edit); }
      if (del) confirmDelete('Hapus transaksi ini? (hanya di demo)', () => {
        db.kas = db.kas.filter((r) => String(r.id) !== del.dataset.del);
        save(); refresh(); flash('Transaksi dihapus (demo).');
      });
    });
    ['#kas-filter-from', '#kas-filter-to', '#kas-filter-cat'].forEach((id) => $(id).addEventListener('change', render));
    $('#kas-filter-reset').addEventListener('click', () => { $('#kas-filter-from').value = ''; $('#kas-filter-to').value = ''; catSelect.value = ''; render(); });
    refresh();
  };
  mountKas();

  // ---------- Anggota & seksi ----------
  const mountAnggota = () => {
    const wrap = $('#member-rows');
    if (!wrap) return;

    const render = () => {
      wrap.innerHTML = db.sections.map((s) => {
        const ms = db.members.filter((m) => String(m.section_id) === String(s.id));
        return `<div class="admin-card demo-section">
          <div class="demo-section-head">
            <h2>${esc(s.name)} <span class="demo-count">${ms.length} anggota</span></h2>
            <div class="table-actions">
              <button class="btn btn-outline btn-sm" type="button" data-sec-edit="${esc(s.id)}">Edit Seksi</button>
              <button class="btn btn-primary btn-sm" type="button" data-mem-add="${esc(s.id)}">+ Anggota</button>
            </div>
          </div>
          <div class="table-wrap"><table>
            <thead><tr><th>Nama</th><th>Jabatan</th><th>Status</th><th>Aksi</th></tr></thead>
            <tbody>${ms.length ? ms.map((m) => `<tr><td><strong>${esc(m.name)}</strong></td><td>${esc(m.jabatan)}</td><td>${m.is_active === false ? '<span class="tag tag-draft">Nonaktif</span>' : '<span class="tag">Aktif</span>'}</td><td class="table-actions"><button class="btn btn-primary btn-sm" type="button" data-mem-edit="${esc(m.id)}">Edit</button><button class="btn btn-danger btn-sm" type="button" data-mem-del="${esc(m.id)}">Hapus</button></td></tr>`).join('') : '<tr><td colspan="4" class="muted">Belum ada anggota di seksi ini.</td></tr>'}</tbody>
          </table></div>
        </div>`;
      }).join('');
    };

    const secForm = (item) => `<div class="row row-2">${field('Nama seksi', 'name', 'text', item.name || '', 'required')}${field('Urutan', 'sort_order', 'number', item.sort_order ?? 0)}</div>`;

    const memForm = (item) => `<div class="row row-2">${field('Nama', 'name', 'text', item.name || '', 'required')}${field('Jabatan', 'jabatan', 'text', item.jabatan || '', 'required')}</div>`
      + `<div class="row row-2">${select('Seksi', 'section_id', db.sections.map((s) => [s.id, s.name]), item.section_id)}${field('Urutan', 'sort_order', 'number', item.sort_order ?? 0)}</div>`
      + check('Aktif (tampil di situs)', 'is_active', item.is_active !== false)
      + '<p class="help">Foto pengurus dikelola di versi PHP (butuh unggah file).</p>';

    const submit = (f, onDone) => f.addEventListener('submit', (e) => { e.preventDefault(); onDone(new FormData(f)); });

    $('#add-section').addEventListener('click', (e) => {
      const f = formEl(secForm({}) + actions('Tambah Seksi'), (fd) => {
        db.sections.push({ id: nextId(db.sections), name: fd.get('name'), sort_order: Number(fd.get('sort_order')) || 0 });
        save(); closeModal(); render(); flash('Seksi ditambahkan (demo).');
      });
      $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
      openModal('Tambah Seksi', f, e.currentTarget);
    });

    wrap.addEventListener('click', (e) => {
      const ed = e.target.closest('[data-sec-edit]');
      const memAdd = e.target.closest('[data-mem-add]');
      const memEdit = e.target.closest('[data-mem-edit]');
      const memDel = e.target.closest('[data-mem-del]');

      if (ed) {
        const item = db.sections.find((s) => String(s.id) === ed.dataset['sec-edit']);
        const f = formEl(secForm(item) + actions('Simpan'), (fd) => {
          item.name = fd.get('name'); item.sort_order = Number(fd.get('sort_order')) || 0;
          save(); closeModal(); render(); flash('Seksi diperbarui (demo).');
        });
        $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
        openModal('Edit Seksi', f, ed);
      }
      if (memAdd) {
        const f = formEl(memForm({ section_id: memAdd.dataset['mem-add'], is_active: true }) + actions('Tambah Anggota'), (fd) => {
          db.members.push({ id: nextId(db.members), section_id: Number(fd.get('section_id')), name: fd.get('name'), jabatan: fd.get('jabatan'), sort_order: Number(fd.get('sort_order')) || 0, is_active: fd.get('is_active') === 'on' });
          save(); closeModal(); render(); flash('Anggota ditambahkan (demo).');
        });
        $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
        openModal('Tambah Anggota', f, memAdd);
      }
      if (memEdit) {
        const item = db.members.find((m) => String(m.id) === memEdit.dataset['mem-edit']);
        const f = formEl(memForm(item) + actions('Simpan'), (fd) => {
          item.name = fd.get('name'); item.jabatan = fd.get('jabatan'); item.section_id = Number(fd.get('section_id'));
          item.sort_order = Number(fd.get('sort_order')) || 0; item.is_active = fd.get('is_active') === 'on';
          save(); closeModal(); render(); flash('Anggota diperbarui (demo).');
        });
        $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
        openModal('Edit Anggota', f, memEdit);
      }
      if (memDel) confirmDelete('Hapus anggota ini? (hanya di demo)', () => {
        db.members = db.members.filter((m) => String(m.id) !== memDel.dataset['mem-del']);
        save(); render(); flash('Anggota dihapus (demo).');
      });
    });

    void submit;
    render();
  };
  mountAnggota();

  // ---------- Pengaturan ----------
  const mountPengaturan = () => {
    const form = $('#form-pengaturan');
    if (!form) return;
    const keys = ['site_name', 'tagline', 'hero_title', 'hero_lead', 'profil_text', 'footer_about', 'address', 'phone', 'email', 'hours', 'wa_number', 'wa_template', 'social_instagram', 'social_facebook', 'social_youtube', 'social_tiktok', 'maps_link', 'contact_note'];
    keys.forEach((k) => {
      const el = form.elements[k];
      if (el) el.value = db.settings[k] ?? '';
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      keys.forEach((k) => { const el = form.elements[k]; if (el) db.settings[k] = el.value; });
      save();
      flash('Pengaturan disimpan (demo). Reload halaman mengembalikan data awal.');
    });
    $('#reset-demo').addEventListener('click', () => {
      if (!window.confirm('Kembalikan semua data demo ke kondisi awal?')) return;
      try { sessionStorage.removeItem(STORE_KEY); sessionStorage.removeItem('kt-demo-mutated'); } catch (err) { /* abaikan */ }
      window.location.reload();
    });
  };
  mountPengaturan();

  // ---------- Dashboard: hitung ulang angka ----------
  const dash = $('#dash-stats');
  if (dash) {
    const items = [
      [db.news.length, 'Berita'],
      [db.members.filter((m) => m.is_active !== false).length, 'Anggota Aktif'],
      [db.schedules.length, 'Jadwal'],
      [db.kas.length, 'Transaksi Kas'],
      [db.gallery.length, 'Galeri'],
      [db.sections.length, 'Seksi'],
      [rupiah(db.kas.reduce((t, r) => t + (r.type === 'pemasukan' ? Number(r.amount) : -Number(r.amount)), 0)), 'Saldo Kas'],
    ];
    dash.innerHTML = items.map(([v, l]) => `<div class="admin-card stat"><div class="value">${esc(v)}</div><div class="label">${esc(l)}</div></div>`).join('');
  }

  // ---------- Akun admin (demo) ----------
  const accounts = $('#accounts-rows');
  if (accounts) {
    let admins;
    try { admins = JSON.parse(sessionStorage.getItem('kt-demo-admins')) || null; } catch (err) { admins = null; }
    admins = admins || window.KT_DEMO_ADMINS || [];
    const render = () => {
      accounts.innerHTML = admins.length ? admins.map((a) => `<tr><td><strong>${esc(a.username)}</strong></td><td>${esc(a.email)}</td><td>${esc(a.created_at)}</td></tr>`).join('') : '<tr><td colspan="3" class="muted">Belum ada akun.</td></tr>';
    };
    render();
    $('#account-add').addEventListener('click', (e) => {
      const f = formEl(field('Username', 'username', 'text', '', 'required') + field('Email', 'email', 'email', '', 'required')
        + '<p class="help">Demo: kata sandi tidak disimpan. Form ini hanya memperlihatkan alur versi PHP.</p>' + actions('Tambah Akun'), (fd) => {
          admins.push({ username: fd.get('username'), email: fd.get('email'), created_at: tgl(today()) });
          try { sessionStorage.setItem('kt-demo-admins', JSON.stringify(admins)); } catch (err) { /* abaikan */ }
          closeModal(); render(); flash('Akun ditambahkan (demo).');
        });
      $$('[data-modal-close]', f).forEach((el) => el.addEventListener('click', closeModal));
      openModal('Tambah Akun Admin', f, e.currentTarget);
    });
  }

  // ---------- Tombol "belum tersedia di demo" ----------
  $$('[data-disabled-note]').forEach((b) => b.addEventListener('click', () => flash(b.dataset.disabledNote)));

  document.dispatchEvent(new CustomEvent('kt-admin-ready'));
})();

/* ============================================================
   NoteApp.js — головний клас застосунку (UI + логіка)
   Залежить від: Note.js, NoteRepository.js
   ============================================================ */

class NoteApp {
  constructor() {
    this.repo       = new NoteRepository();
    this.editingId  = null;
    this.deletingId = null;
  }

  // Запуск — викликається після завантаження DOM
  init() {
    this._bindButtons();
    this._bindModalClose();
    this._bindGridClicks();
    this.render();
  }

  // ── ПРИВ'ЯЗКА КНОПОК ──────────────────────────────────────────

  _bindButtons() {
    document.getElementById('btnAddNote').addEventListener('click', () => this.openAddModal());

    document.getElementById('btnCloseForm').addEventListener('click',  () => this.closeModal('formOverlay'));
    document.getElementById('btnCancelForm').addEventListener('click', () => this.closeModal('formOverlay'));
    document.getElementById('btnSaveNote').addEventListener('click',   () => this.saveNote());

    document.getElementById('btnCloseQr').addEventListener('click', () => this.closeModal('qrOverlay'));

    document.getElementById('btnCloseDelete').addEventListener('click',   () => this.closeModal('deleteOverlay'));
    document.getElementById('btnCancelDelete').addEventListener('click',  () => this.closeModal('deleteOverlay'));
    document.getElementById('btnConfirmDelete').addEventListener('click', () => this.confirmDelete());

    // Enter у полях форми нотатки
    document.getElementById('inputTitle').addEventListener('keydown', e => {
      if (e.key === 'Enter') document.getElementById('inputBody').focus();
    });
  }

  // Закриття модалок кліком по фону або клавішею Escape
  _bindModalClose() {
    document.querySelectorAll('.overlay').forEach(el => {
      el.addEventListener('click', e => {
        if (e.target === el) this.closeModal(el.id);
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.overlay.open').forEach(el => this.closeModal(el.id));
      }
    });
  }

  // Один слухач на весь список — спрацьовує на кнопки карток
  _bindGridClicks() {
    document.getElementById('notesGrid').addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const { action, id } = btn.dataset;
      if (action === 'edit')   this.openEditModal(id);
      if (action === 'qr')     this.openQrModal(id);
      if (action === 'delete') this.openDeleteModal(id);
    });
  }

  // ── РЕНДЕР НОТАТОК ─────────────────────────────────────────────

  render() {
    const notes = this.repo.getAll();
    const grid  = document.getElementById('notesGrid');
    const label = document.getElementById('countLabel');

    label.textContent = notes.length ? `Нотатки — ${notes.length}` : 'Нотатки';

    if (!notes.length) {
      grid.innerHTML = `
        <div class="empty-state">
          <h2>Нотаток поки немає</h2>
          <p>Натисніть «Додати нотатку», щоб почати</p>
        </div>`;
      return;
    }

    grid.innerHTML = '';
    [...notes].reverse().forEach(note => {
      const card = document.createElement('div');
      card.className = 'note-card';

      const date = new Date(note.createdAt).toLocaleDateString('uk-UA', {
        day: 'numeric', month: 'short', year: 'numeric'
      });

      card.innerHTML = `
        <div class="note-card-date">${date}</div>
        <div class="note-card-title">${this.esc(note.title)}</div>
        <div class="note-card-preview">${this.esc(note.body)}</div>
        <div class="note-card-actions">
          <button class="btn-icon" data-action="edit"   data-id="${note.id}">Редагувати</button>
          <button class="btn-icon" data-action="qr"     data-id="${note.id}">QR-код</button>
          <button class="btn-icon danger" data-action="delete" data-id="${note.id}">Видалити</button>
        </div>`;

      grid.appendChild(card);
    });
  }

  // Екранування HTML — захист від XSS
  esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br>');
  }

  // ── МОДАЛЬНІ ВІКНА ─────────────────────────────────────────────

  openModal(id)  { document.getElementById(id).classList.add('open'); }
  closeModal(id) { document.getElementById(id).classList.remove('open'); }

  openAddModal() {
    this.editingId = null;
    document.getElementById('formTitle').textContent = 'Нова нотатка';
    document.getElementById('inputTitle').value = '';
    document.getElementById('inputBody').value  = '';
    this.openModal('formOverlay');
    setTimeout(() => document.getElementById('inputTitle').focus(), 100);
  }

  openEditModal(id) {
    const note = this.repo.findById(id);
    if (!note) return;

    this.editingId = id;
    document.getElementById('formTitle').textContent = 'Редагувати нотатку';
    document.getElementById('inputTitle').value = note.title;
    document.getElementById('inputBody').value  = note.body;
    this.openModal('formOverlay');
    setTimeout(() => document.getElementById('inputTitle').focus(), 100);
  }

  saveNote() {
    const title = document.getElementById('inputTitle').value.trim();
    const body  = document.getElementById('inputBody').value.trim();

    if (!title) {
      const input = document.getElementById('inputTitle');
      input.focus();
      input.style.borderColor = '#c0392b';
      setTimeout(() => { input.style.borderColor = ''; }, 1200);
      return;
    }

    if (this.editingId) {
      this.repo.update(this.editingId, title, body);
    } else {
      this.repo.add(title, body);
    }

    this.closeModal('formOverlay');
    this.render();
  }

  openDeleteModal(id) {
    this.deletingId = id;
    const note = this.repo.findById(id);
    document.getElementById('deleteNoteName').textContent = `"${note?.title}"`;
    this.openModal('deleteOverlay');
  }

  confirmDelete() {
    if (!this.deletingId) return;
    this.repo.delete(this.deletingId);
    this.deletingId = null;
    this.closeModal('deleteOverlay');
    this.render();
  }

  openQrModal(id) {
    const note = this.repo.findById(id);
    if (!note) return;

    // У QR записуються самі дані нотатки, а не тільки id з localStorage.
    // Тому нотатка відкриється навіть на іншому пристрої.
    const noteData = {
      title: note.title,
      body: note.body,
      createdAt: note.createdAt
    };
    const encodedData = encodeURIComponent(btoa(unescape(encodeURIComponent(JSON.stringify(noteData)))));

    const base = location.pathname.replace('index.html', '').replace(/\/$/, '');
    const url  = `${location.origin}${base}/view.html?data=${encodedData}`;

    document.getElementById('qrNoteTitle').textContent = note.title;
    document.getElementById('qrLink').textContent      = url;

    const canvas = document.getElementById('qrCanvas');
    canvas.innerHTML = '';
    new QRCode(canvas, {
      text:         url,
      width:        220,
      height:       220,
      colorDark:    '#1a1814',
      colorLight:   '#ffffff',
      correctLevel: QRCode.CorrectLevel.M
    });

    this.openModal('qrOverlay');
  }
}

// ── ЗАПУСК ПІСЛЯ ЗАВАНТАЖЕННЯ DOM ─────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const app = new NoteApp();
  app.init();
});

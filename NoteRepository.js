/* ============================================================
   NoteRepository.js — збереження і читання нотаток
   Залежить від: Note.js
   ============================================================ */

class NoteRepository {
  constructor() {
    this.storageKey = 'webnotes';
  }

  // Отримати всі нотатки
  getAll() {
    return JSON.parse(localStorage.getItem(this.storageKey) || '[]');
  }

  // Зберегти масив нотаток
  saveAll(notes) {
    localStorage.setItem(this.storageKey, JSON.stringify(notes));
  }

  // Додати нову нотатку
  add(title, body) {
    const notes = this.getAll();
    notes.push(new Note(title, body));
    this.saveAll(notes);
  }

  // Оновити існуючу нотатку за ID
  update(id, title, body) {
    const notes = this.getAll();
    const note  = notes.find(n => n.id === id);
    if (note) {
      note.title = title;
      note.body  = body;
    }
    this.saveAll(notes);
  }

  // Видалити нотатку за ID
  delete(id) {
    const notes = this.getAll().filter(n => n.id !== id);
    this.saveAll(notes);
  }

  // Знайти нотатку за ID
  findById(id) {
    return this.getAll().find(n => n.id === id) || null;
  }
}

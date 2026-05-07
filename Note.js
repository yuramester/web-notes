/* ============================================================
   Note.js — модель однієї нотатки
   ============================================================ */

class Note {
  constructor(title, body) {
    this.id        = Note.generateId();
    this.title     = title;
    this.body      = body;
    this.createdAt = Date.now();
  }

  // Статичний метод — генерує унікальний ID
  static generateId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  }
}

const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

class DatabaseService {
  constructor(electronApp) {
    this.app = electronApp;
    this.dbPath = this.resolveDatabasePath();
    this.SQL = null;
    this.db = null;
    this.readyPromise = this.init();
  }

  resolveDatabasePath() {
    const safeName = 'printer.sqlite';
    if (this.app && typeof this.app.getPath === 'function') {
      return path.join(this.app.getPath('userData'), safeName);
    }
    return path.join(process.cwd(), safeName);
  }

  resolveWasmPath(file) {
    let wasmPath = require.resolve(`sql.js/dist/${file}`);
    if (wasmPath.includes('app.asar')) {
      wasmPath = wasmPath.replace('app.asar', 'app.asar.unpacked');
    }
    return wasmPath;
  }

  async init() {
    this.SQL = await initSqlJs({
      locateFile: (file) => this.resolveWasmPath(file)
    });

    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });

    if (fs.existsSync(this.dbPath)) {
      const fileBuffer = fs.readFileSync(this.dbPath);
      this.db = new this.SQL.Database(fileBuffer);
    } else {
      this.db = new this.SQL.Database();
    }

    this.db.run('PRAGMA foreign_keys = ON;');
    this.createSchema();
    this.ensureSeeded();
    this.persist();
  }

  async ready() {
    if (this.readyPromise) await this.readyPromise;
  }

  createSchema() {
    this.db.run(`
      CREATE TABLE IF NOT EXISTS diagnosa (
        kode TEXT PRIMARY KEY,
        nama TEXT NOT NULL,
        solusi TEXT NOT NULL,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS gejala (
        kode TEXT PRIMARY KEY,
        nama TEXT NOT NULL,
        keterangan TEXT DEFAULT '',
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        updated_at TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS relasi (
        id INTEGER PRIMARY KEY,
        kode_diagnosa TEXT NOT NULL,
        kode_gejala TEXT NOT NULL,
        cf REAL NOT NULL DEFAULT 0,
        urutan INTEGER DEFAULT 0,
        created_at TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (kode_diagnosa) REFERENCES diagnosa(kode) ON UPDATE CASCADE ON DELETE CASCADE,
        FOREIGN KEY (kode_gejala) REFERENCES gejala(kode) ON UPDATE CASCADE ON DELETE CASCADE,
        UNIQUE (kode_diagnosa, kode_gejala)
      );

      CREATE TABLE IF NOT EXISTS riwayat_hasil (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        urutan INTEGER DEFAULT 0,
        nama_pengguna TEXT DEFAULT '',
        waktu TEXT NOT NULL,
        diagnosa TEXT NOT NULL,
        persen REAL DEFAULT 0,
        hasil_json TEXT DEFAULT '[]',
        gejala_ya_json TEXT DEFAULT '[]',
        semua_jawaban_json TEXT DEFAULT '[]',
        metode TEXT DEFAULT 'Forward Chaining berbasis Decision Tree dan aturan IF-THEN'
      );
    `);
  }

  ensureSeeded() {
    const count = this.scalar('SELECT COUNT(*) AS total FROM diagnosa');
    if (Number(count || 0) === 0) {
      this.saveAllDataSync(this.defaultData());
    }
  }

  async testConnection() {
    await this.ready();
    const count = this.scalar('SELECT COUNT(*) AS total FROM diagnosa');
    return { ok: true, count: Number(count || 0), info: this.getDatabaseInfo() };
  }

  async getAllData() {
    await this.ready();

    const diagnosaRows = this.selectAll('SELECT kode, nama, solusi FROM diagnosa ORDER BY kode ASC');
    const gejalaRows = this.selectAll('SELECT kode, nama, keterangan FROM gejala ORDER BY kode ASC');
    const relasiRows = this.selectAll('SELECT id, kode_diagnosa, kode_gejala, cf, urutan FROM relasi ORDER BY kode_diagnosa ASC, urutan ASC, id ASC');
    const historyRows = this.selectAll('SELECT id, urutan, nama_pengguna, waktu, diagnosa, persen, hasil_json, gejala_ya_json, semua_jawaban_json, metode FROM riwayat_hasil ORDER BY urutan ASC, id ASC');

    return {
      diagnosa: diagnosaRows.map(row => ({
        kode: row.kode,
        nama: row.nama,
        solusi: row.solusi
      })),
      gejala: gejalaRows.map(row => ({
        kode: row.kode,
        nama: row.nama,
        keterangan: row.keterangan || ''
      })),
      relasi: relasiRows.map(row => ({
        id: Number(row.id),
        kode_diagnosa: row.kode_diagnosa,
        kode_gejala: row.kode_gejala,
        cf: Number(row.cf || 0)
      })),
      history: historyRows.map(row => ({
        namaPengguna: row.nama_pengguna || '',
        waktu: row.waktu,
        diagnosa: row.diagnosa,
        persen: Number(row.persen || 0),
        hasil: this.safeArray(row.hasil_json),
        gejalaYa: this.safeArray(row.gejala_ya_json),
        semuaJawaban: this.safeArray(row.semua_jawaban_json),
        metode: row.metode || 'Forward Chaining berbasis Decision Tree dan aturan IF-THEN'
      }))
    };
  }

  async saveAllData(data) {
    await this.ready();
    this.saveAllDataSync(data);
    this.persist();
    return { ok: true, info: this.getDatabaseInfo() };
  }

  saveAllDataSync(data) {
    const clean = this.normalizeData(data);

    this.db.run('BEGIN TRANSACTION;');
    try {
      this.db.run('DELETE FROM riwayat_hasil;');
      this.db.run('DELETE FROM relasi;');
      this.db.run('DELETE FROM gejala;');
      this.db.run('DELETE FROM diagnosa;');
      this.db.run("DELETE FROM sqlite_sequence WHERE name = 'riwayat_hasil';");

      const diagnosaStmt = this.db.prepare('INSERT INTO diagnosa (kode, nama, solusi, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)');
      clean.diagnosa.forEach(item => diagnosaStmt.run([item.kode, item.nama, item.solusi]));
      diagnosaStmt.free();

      const gejalaStmt = this.db.prepare('INSERT INTO gejala (kode, nama, keterangan, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP)');
      clean.gejala.forEach(item => gejalaStmt.run([item.kode, item.nama, item.keterangan || '']));
      gejalaStmt.free();

      const relasiStmt = this.db.prepare('INSERT INTO relasi (id, kode_diagnosa, kode_gejala, cf, urutan) VALUES (?, ?, ?, ?, ?)');
      clean.relasi.forEach((item, index) => relasiStmt.run([
        Number(item.id || Date.now() + index),
        item.kode_diagnosa,
        item.kode_gejala,
        Number(item.cf || 0),
        index + 1
      ]));
      relasiStmt.free();

      const historyStmt = this.db.prepare(`
        INSERT INTO riwayat_hasil
        (urutan, nama_pengguna, waktu, diagnosa, persen, hasil_json, gejala_ya_json, semua_jawaban_json, metode)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      clean.history.forEach((item, index) => historyStmt.run([
        index + 1,
        item.namaPengguna || item.nama_pengguna || item.nama || '-',
        item.waktu || new Date().toISOString(),
        item.diagnosa || '-',
        Number(item.persen || 0),
        JSON.stringify(item.hasil || []),
        JSON.stringify(item.gejalaYa || item.gejala_ya_json || []),
        JSON.stringify(item.semuaJawaban || item.semua_jawaban_json || []),
        item.metode || 'Forward Chaining berbasis Decision Tree dan aturan IF-THEN'
      ]));
      historyStmt.free();

      this.db.run('COMMIT;');
    } catch (error) {
      try { this.db.run('ROLLBACK;'); } catch {}
      throw error;
    }
  }

  async resetDefault() {
    await this.ready();
    this.saveAllDataSync(this.defaultData());
    this.persist();
    return { ok: true, info: this.getDatabaseInfo() };
  }

  persist() {
    if (!this.db) return;
    const exported = this.db.export();
    fs.writeFileSync(this.dbPath, Buffer.from(exported));
  }

  selectAll(sql, params = []) {
    const stmt = this.db.prepare(sql);
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    stmt.free();
    return rows;
  }

  scalar(sql, params = []) {
    const rows = this.selectAll(sql, params);
    if (!rows.length) return null;
    const first = rows[0];
    return first[Object.keys(first)[0]];
  }

  normalizeData(data = {}) {
    const diagnosa = Array.isArray(data.diagnosa) ? data.diagnosa : [];
    const gejala = Array.isArray(data.gejala) ? data.gejala : [];
    const relasi = Array.isArray(data.relasi) ? data.relasi : [];
    const history = Array.isArray(data.history) ? data.history : [];

    return {
      diagnosa: diagnosa
        .filter(d => d && d.kode && d.nama)
        .map(d => ({
          kode: String(d.kode).trim().toUpperCase(),
          nama: String(d.nama).trim(),
          solusi: String(d.solusi || '').trim()
        })),
      gejala: gejala
        .filter(g => g && g.kode && g.nama)
        .map(g => ({
          kode: String(g.kode).trim().toUpperCase(),
          nama: String(g.nama).trim(),
          keterangan: String(g.keterangan || '').trim()
        })),
      relasi: relasi
        .filter(r => r && r.kode_diagnosa && r.kode_gejala)
        .map((r, index) => ({
          id: Number(r.id || Date.now() + index),
          kode_diagnosa: String(r.kode_diagnosa).trim().toUpperCase(),
          kode_gejala: String(r.kode_gejala).trim().toUpperCase(),
          cf: Math.max(0, Math.min(1, Number(r.cf || 0)))
        })),
      history
    };
  }

  getDatabasePath() {
    return this.dbPath;
  }

  getDatabaseInfo() {
    return {
      provider: 'SQLite',
      configured: true,
      path: this.dbPath,
      file: path.basename(this.dbPath),
      configSource: 'File SQLite lokal di folder userData aplikasi'
    };
  }

  safeArray(raw) {
    if (Array.isArray(raw)) return raw;
    if (!raw) return [];
    if (typeof raw === 'string') {
      try {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [];
  }

  defaultData() {
    return {
      diagnosa: [
        ['P001', 'Cartridge atau toner bermasalah', 'Pasang ulang cartridge/toner, bersihkan chip, cek tinta/toner, lalu ganti jika masih error.'],
        ['P002', 'Paper jam atau jalur kertas tersumbat', 'Matikan printer, cabut listrik, keluarkan kertas pelan-pelan, bersihkan sisa kertas.'],
        ['P003', 'Print head tersumbat', 'Jalankan nozzle check dan head cleaning, cek tinta, bersihkan print head jika perlu.'],
        ['P004', 'Roller penarik kertas aus atau kotor', 'Bersihkan roller, rapikan kertas, ganti roller jika kertas tetap tidak tertarik.'],
        ['P005', 'Driver atau print spooler bermasalah', 'Hapus antrean cetak, restart printer/komputer, instal ulang driver resmi.'],
        ['P006', 'Koneksi USB atau Wi-Fi bermasalah', 'Cek kabel USB, port, jaringan Wi-Fi, IP printer, dan hubungkan ulang printer.'],
        ['P007', 'Power supply atau kabel power bermasalah', 'Cek stopkontak, kabel power, adaptor, dan bawa ke teknisi jika printer tetap mati.'],
        ['P008', 'Fuser printer laser bermasalah', 'Gunakan kertas sesuai, hentikan pemakaian jika panas berlebih, periksa fuser ke teknisi.']
      ].map(([kode, nama, solusi]) => ({ kode, nama, solusi })),
      gejala: [
        ['G001', 'Printer tidak menyala', 'Printer tidak merespon saat tombol power ditekan.'],
        ['G002', 'Lampu indikator berkedip', 'Lampu printer berkedip sebagai tanda error.'],
        ['G003', 'Pesan cartridge atau toner error', 'Cartridge/toner tidak terbaca.'],
        ['G004', 'Printer tidak mencetak', 'Perintah cetak masuk tetapi tidak keluar hasil.'],
        ['G005', 'Hasil cetak bergaris', 'Hasil print tampak garis atau putus-putus.'],
        ['G006', 'Warna tidak keluar lengkap', 'Salah satu warna tidak muncul.'],
        ['G007', 'Hasil cetak kosong', 'Kertas keluar tetapi tidak ada tulisan/gambar.'],
        ['G008', 'Kertas macet', 'Kertas tersangkut di dalam printer.'],
        ['G009', 'Kertas tidak tertarik', 'Printer berbunyi tetapi kertas tidak masuk.'],
        ['G010', 'Kertas masuk miring', 'Kertas tertarik tidak lurus.'],
        ['G011', 'Printer menarik banyak kertas', 'Beberapa lembar kertas tertarik sekaligus.'],
        ['G012', 'Dokumen menumpuk di antrean', 'Print queue tidak berjalan.'],
        ['G013', 'Printer berstatus offline', 'Komputer membaca printer offline.'],
        ['G014', 'Printer tidak terdeteksi', 'Printer tidak muncul di daftar perangkat.'],
        ['G015', 'Wi-Fi printer sering putus', 'Koneksi printer jaringan tidak stabil.'],
        ['G016', 'Bisa fotokopi tapi tidak bisa print', 'Mesin normal, tetapi tidak bisa cetak dari komputer.'],
        ['G017', 'Hasil cetak pudar', 'Tulisan atau gambar tampak tipis.'],
        ['G018', 'Toner mudah luntur', 'Hasil cetak laser mudah terhapus saat digosok.'],
        ['G019', 'Printer terlalu panas', 'Printer terasa panas tidak normal.'],
        ['G020', 'Muncul bunyi kasar', 'Ada suara kasar saat printer menarik kertas.']
      ].map(([kode, nama, keterangan]) => ({ kode, nama, keterangan })),
      relasi: [
        ['P001','G003',.9], ['P001','G004',.6], ['P001','G017',.7], ['P001','G002',.5],
        ['P002','G008',.9], ['P002','G010',.6], ['P002','G020',.5],
        ['P003','G005',.8], ['P003','G006',.9], ['P003','G007',.8], ['P003','G017',.6],
        ['P004','G009',.9], ['P004','G010',.8], ['P004','G011',.7], ['P004','G020',.5],
        ['P005','G004',.6], ['P005','G012',.9], ['P005','G013',.7], ['P005','G016',.8],
        ['P006','G013',.7], ['P006','G014',.9], ['P006','G015',.9], ['P006','G016',.7],
        ['P007','G001',.9], ['P007','G002',.4], ['P007','G019',.6],
        ['P008','G017',.5], ['P008','G018',.9], ['P008','G019',.8]
      ].map(([kode_diagnosa, kode_gejala, cf], i) => ({ id: 1000 + i + 1, kode_diagnosa, kode_gejala, cf })),
      history: []
    };
  }
}

module.exports = DatabaseService;

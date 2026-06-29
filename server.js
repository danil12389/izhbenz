const express = require('express');
const cors = require('cors');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const app = express();
const PORT = 3000; // Порт, на котором будет работать сервер

app.use(cors());
app.use(express.json());

// Открываем базу данных SQLite (файл gas_data.db создастся автоматически)
const dbPath = path.resolve(__dirname, 'gas_data.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('Ошибка подключения к БД:', err.message);
    else console.log('Подключено к базе данных SQLite.');
});

// Создаем таблицу, если её еще нет
db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS gas_statuses (
            station_id TEXT PRIMARY KEY,
            has_gas INTEGER NOT NULL,
            updated_at TEXT NOT NULL
        )
    `);
});

// ЭНДПОИНТ 1: Получить все статусы заправок
app.get('/api/statuses', (req, res) => {
    db.all("SELECT * FROM gas_statuses", [], (err, rows) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(rows);
    });
});

// ЭНДПОИНТ 2: Обновить или добавить статус заправки (UPSERT)
// ЭНДПОИНТ 2: Обновить или добавить статус заправки (UPSERT)
app.post('/api/report', (req, res) => {
    const { station_id, has_gas } = req.body;
    const updatedAt = new Date().toISOString();
    
    // ИСПРАВЛЕНО: используем has_gas (с подчеркиванием), как и пришло в req.body
    const hasGasInt = has_gas ? 1 : 0; 

    const sql = `
        INSERT INTO gas_statuses (station_id, has_gas, updated_at)
        VALUES (?, ?, ?)
        ON CONFLICT(station_id) DO UPDATE SET
            has_gas = excluded.has_gas,
            updated_at = excluded.updated_at
    `;

    db.run(sql, [station_id, hasGasInt, updatedAt], function(err) {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ success: true, station_id, has_gas, updated_at: updatedAt });
    });
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`Сервер АЗС запущен на порту ${PORT}`);
});
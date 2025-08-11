const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// Раздача статических файлов (index.html, index.js, css и т.д.)
app.use(express.static(path.join(__dirname, 'public')));

// Чтобы сервер понимал JSON из POST-запросов
app.use(express.json());

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
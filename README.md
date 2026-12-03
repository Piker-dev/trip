# В дорогу — PWA семейных сборов

React 18 + TypeScript + Vite + Tailwind (локальная сборка) + lucide-react + vite-plugin-pwa + idb-keyval.
Шрифты Unbounded и Golos Text self-hosted через @fontsource — работают офлайн.

## Запуск

    npm install
    npm run dev            # http://localhost:5173/trip/
    npm run build
    npm run preview

Иконки PWA генерируются скриптом scripts/generate-icons.mjs без внешних зависимостей
и запускаются автоматически перед dev и build.

## GitHub-синхронизация без конфликтов

Настройки -> Синхронизация с GitHub: укажите owner, repo и fine-grained PAT
(Contents: Read and write) на закрытый репозиторий, например user/trip-data.

Структура репозитория:

    catalog.json   { "items": [...], "categories": [...], "trip": {...} }
    users.json     { "users": [{ id, name, color }] }
    history.json   { "trips": [{ id, title, dateFrom, dateTo, comment, itemIds }] }
    events/{timestamp}_{user}_{id}.json   — по одному событию на файл

Каждое действие пишется локально в IndexedDB и уходит отдельным файлом в events/.
Общие файлы не перезаписываются — одновременные сборы не затирают друг друга.
Чтение применяет события по времени поверх базы; кнопка Обновить и автопроверка
каждые 15 секунд на вкладке Сборы. Завершение поездки сжимает каталог, пишет архив
и очищает events/.

## Погода

Open-Meteo без ключей: геокодинг + дневной прогноз. Даты вне горизонта прогноза
помечаются как климатическая оценка. Последний прогноз кэшируется в IndexedDB.

## CSV

Экспорт: Категория,Название,Место хранения с UTF-8 BOM для Excel.
Импорт понимает запятую и точку с запятой, создаёт неизвестные категории автоматически.

## Деплой на GitHub Pages

base: '/trip/' уже задан. Публикуйте содержимое dist/ в ветку gh-pages.

# Farna Booking — C# / .NET 9 Backend

Система онлайн-записи для медицинской клиники, переписанная с Node.js (Express + Prisma) на ASP.NET Core 9 с применением Clean Architecture и принципов SOLID.

---

## 🏗 Архитектура

Проект разделён на 4 слоя — каждый имеет чёткую зону ответственности:

```
src/
├── FarnaBooking.Domain/         ← Сущности и enum'ы. Без зависимостей.
├── FarnaBooking.Application/    ← Бизнес-логика, интерфейсы, DTOs.
├── FarnaBooking.Infrastructure/ ← EF Core, JWT, SMS, фоновые задачи.
└── FarnaBooking.Api/            ← REST API: контроллеры, middleware.
tests/
└── FarnaBooking.Tests/          ← Unit-тесты на ключевые сервисы.
```

**Правило зависимостей:**
`Api → Infrastructure → Application → Domain`

Domain не зависит ни от чего. Это позволяет:
- Легко тестировать бизнес-логику
- При необходимости поменять PostgreSQL на другую БД без переписывания логики
- Понятно разделить ответственность

---

## ⚙️ Стек

| Категория | Технология |
|-----------|-----------|
| Платформа | .NET 9, ASP.NET Core |
| База данных | PostgreSQL 16 + Entity Framework Core 9 (Npgsql) |
| Аутентификация | JWT (access + refresh tokens) |
| Пароли | BCrypt |
| Валидация | FluentValidation |
| Логирование | Serilog |
| Документация API | Swagger / OpenAPI |
| Фоновые задачи | `BackgroundService` + `PeriodicTimer` |
| SMS | OSON SMS (продакшн) / Mock (dev) |
| Контейнеризация | Docker + docker-compose |
| Тесты | xUnit + Moq + FluentAssertions + EF InMemory |

---

## 🚀 Быстрый старт через Docker

```bash
# 1. Скопируйте файл окружения
cp .env.example .env

# 2. Откройте .env и поменяйте JWT-секреты (минимум 32 символа!)

# 3. Запустите всё одной командой
docker compose up -d

# 4. Проверьте здоровье API
curl http://localhost:4000/health

# 5. Откройте Swagger
# Браузер → http://localhost:4000/swagger
```

База данных и миграции применяются автоматически при старте.
Админ создаётся автоматически (логин/пароль из `.env`).

---

## 🧑‍💻 Запуск локально без Docker

Требуется: .NET 9 SDK + PostgreSQL 16

```bash
# 1. Запустите только PostgreSQL через docker
docker compose up -d postgres

# 2. Восстановите пакеты
dotnet restore

# 3. Запустите API
dotnet run --project src/FarnaBooking.Api
```

API будет на `http://localhost:5000` или `https://localhost:5001`.

---

## 🔐 Авторизация и роли

| Роль | Доступ |
|------|--------|
| `admin` | Полный доступ: врачи, услуги, SMS, статистика |
| `consultant` | Все записи, ручная запись по звонку, отмена/перенос |
| `doctor` | Только свои записи, блокировка слотов |
| `client` | Публичный виджет без логина |

### Получить токен:
```bash
curl -X POST http://localhost:4000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login":"admin","password":"admin123","remember":true}'
```

Ответ:
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": { "id": 1, "role": "Admin", "fullName": "Admin", "doctorId": null }
}
```

Используйте `Authorization: Bearer <accessToken>` в заголовках.

---

## 📡 Эндпоинты

### Публичные (без авторизации)
- `GET  /api/v1/public/doctors` — список активных врачей
- `GET  /api/v1/public/doctors/{id}/slots?date=2026-06-15` — свободные слоты
- `GET  /api/v1/public/categories?type=problem|service` — категории
- `GET  /api/v1/public/services?categoryId=` — услуги
- `GET  /api/v1/public/problems?categoryId=` — проблемы/симптомы
- `POST /api/v1/public/appointments` — запись клиента

### Auth
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `GET  /api/v1/auth/me`

### Записи (admin / consultant)
- `GET  /api/v1/appointments` — список с фильтрами
- `GET  /api/v1/appointments/{id}`
- `POST /api/v1/appointments` — ручная запись
- `POST /api/v1/appointments/{id}/cancel`
- `POST /api/v1/appointments/{id}/reschedule`
- `POST /api/v1/appointments/{id}/complete`

### Админка — врачи
- `GET/POST/PUT/DELETE /api/v1/admin/doctors`
- `POST /api/v1/admin/doctors/{id}/photo`

### Админка — услуги
- `GET/POST/PUT/DELETE /api/v1/admin/services`

### Админка — категории
- `GET/POST/PUT/DELETE /api/v1/admin/categories`
- `PUT  /api/v1/admin/categories/{id}/services` — заменить список услуг
- `PUT  /api/v1/admin/categories/{id}/problems` — заменить список проблем

### Админка — проблемы/симптомы
- `GET/POST/PUT/DELETE /api/v1/admin/problems`

### Админка — сотрудники (консультанты/врачи)
- `GET  /api/v1/admin/users` — список
- `POST /api/v1/admin/users` — создать (автогенерация логина и пароля)
- `PUT  /api/v1/admin/users/{id}`
- `DELETE /api/v1/admin/users/{id}`

### Админка — статистика и конфиг
- `GET  /api/v1/admin/stats` — дашборд (сегодня/неделя/месяц + по врачам)
- `GET  /api/v1/admin/config` — текущие настройки (длительность слота)
- `PUT  /api/v1/admin/config` — поменять длительность слота (15/30/45/60 мин)

### Кабинет врача (doctor)
- `GET  /api/v1/doctor/slots?date=...`
- `GET  /api/v1/doctor/appointments`
- `POST /api/v1/doctor/appointments/{id}/complete`
- `POST /api/v1/doctor/blocked-slots`
- `DELETE /api/v1/doctor/blocked-slots/{id}`

### SMS (admin)
- `GET  /api/v1/sms/logs`
- `GET/PUT /api/v1/sms/settings`
- `POST /api/v1/sms/send`

---

## 🧪 Тесты

```bash
dotnet test
```

Покрытие:
- `SlotService` — генерация слотов, проверка дат, занятость, выходные
- `AppointmentService` — создание/отмена/завершение записи + бизнес-правила

---

## 🔍 Ключевые архитектурные решения

### Защита от двойной брони (race condition)
Уникальный индекс в БД на `(doctorId, slotDate, slotTime, status)` гарантирует, что два клиента не смогут одновременно записаться на один слот. При гонке EF Core бросает `DbUpdateException` → конвертируется в `409 Conflict`.

### Часовой пояс Душанбе
Все операции с "сегодня" / "сейчас" идут через `IDateTimeProvider`. На Linux используется `Asia/Dushanbe`, на Windows — `West Asia Standard Time`, с фолбэком на UTC+5.

### Напоминания о приёме
`ReminderBackgroundService` запускается каждые 15 минут, находит записи через ~2 часа и шлёт SMS. Защищено `pg_advisory_lock(42)` — даже если запущено несколько инстансов API, выполнится только один.

### Soft delete
Врачи имеют поле `DeletedAt` — мягкое удаление сохраняет историю записей.

### SMS — best-effort
Падение SMS не отменяет основную операцию. Все попытки логируются в таблицу `sms_log`.

### Шаблоны SMS из БД
Тексты SMS хранятся в таблице `sms_settings` с placeholder'ами `{doctor}`, `{date}`, `{time}` и т.д. Админ может менять тексты через API без деплоя.

---

## 📊 Применение SOLID

| Принцип | Где |
|---------|-----|
| **S** | Каждый сервис делает одну тему: `SlotService` — слоты, `SmsService` — SMS |
| **O** | Новый SMS-провайдер = новый класс с `ISmsProvider`, существующий код не трогаем |
| **L** | `MockSmsProvider` и `OsonSmsProvider` взаимозаменяемы |
| **I** | Не один большой `IBookingService`, а отдельные `IAuthService`, `ISlotService` |
| **D** | Сервисы зависят от интерфейсов, реализации внедряются через DI |

---

## 📁 Структура папок Application

```
Application/
├── Appointments/
│   ├── Dtos/
│   └── Services/
├── Auth/
├── Catalog/
├── Common/
│   ├── Exceptions/
│   ├── Interfaces/
│   ├── Services/
│   └── Validators/
├── Doctors/
└── Slots/
```

Группировка по фичам, а не по типам файлов — легче ориентироваться.

---

## 🔧 Создание EF Core миграции

```bash
dotnet ef migrations add Initial \
  --project src/FarnaBooking.Infrastructure \
  --startup-project src/FarnaBooking.Api \
  --output-dir Persistence/Migrations
```

В этом проекте миграция автоприменяется при старте через `db.Database.MigrateAsync()`.

---

## 📝 Лицензия

MIT (или ваш выбор)

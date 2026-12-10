# Палеореестр

Веб-приложение для учёта палеонтологической коллекции: регистрация находок, передача между организациями, реставрация, согласование правок, вложения и журнал действий. Администратор может удалить находку из реестра с сохранением истории. Места обнаружения отображаются на Яндекс Картах.

## Стек и архитектура

**Frontend:** React 19, Vite, Motion. **Backend:** Java 21, Spring Boot, Spring Security, JPA/Hibernate и JDBC. **База данных:** PostgreSQL 17, Flyway, PL/pgSQL.

Бэкенд разделён на контроллеры, сервисы и репозитории. Регистрация объектов и перемещений использует функции PL/pgSQL второго этапа. Вход работает через JWT с обновлением и отзывом токенов; предусмотрены CSRF-защита и доступ по ролям.

## Структура

```text
frontend/src/       — страницы, компоненты, бизнес-правила и API-клиент
src/main/java/     — контроллеры, сервисы, репозитории, DTO и конфигурация
src/main/resources/ — настройки и миграции БД
src/test/          — Java-тесты
tests/            — проверки API и интерфейса
tools/            — запуск и обслуживание
deploy/postgres/  — настройка ролей БД
```

## Быстрый запуск

Нужны Docker Desktop и PowerShell 7. Запустите Docker и выполните из корня проекта:

```powershell
pwsh -File tools/configure-local.ps1
docker compose up --build -d
```

Откройте **[localhost:8080](http://localhost:8080)**. Настройки сохраняются в `.env`, схема и демонстрационные данные создаются автоматически. Остановка — `docker compose down`; данные остаются в томе PostgreSQL.

Для существующей локальной `.env` выполните `tools/configure-local.ps1` один раз: он дополнит настройки ключом `JWT_SECRET`, сохранив пароли БД.

Для обновления старой установки используйте `pwsh -File tools/upgrade-local-security.ps1`: он создаёт резервную копию перед обновлением.

<details>
<summary>Запуск без Docker на Windows</summary>

Нужны JDK 21, Node.js 22, PowerShell 7 и PostgreSQL 17; команды `initdb`, `pg_ctl`, `psql` должны быть в PATH.

```powershell
npm --prefix frontend ci
npm --prefix frontend run build
.\gradlew.bat bootJar
pwsh -File tools/start-local.ps1
```

Оставьте терминал открытым. Локальная БД и пароли её ролей хранятся в `.local`.

</details>

## Демонстрационные аккаунты

Общий пароль — `PaleoDemo2026`.

| Логин | Роль |
| --- | --- |
| `admin` | Администратор |
| `paleontologist` | Палеонтолог |
| `museum_employee` | Сотрудник музея |
| `restorer` | Реставратор |

## Карты и проверки

Для карты добавьте `YANDEX_MAPS_KEY=ваш_ключ` в `.env` и повторите `docker compose up -d`. В кабинете Яндекса разрешите домен, с которого открывается сайт.

- [Команды тестирования](tests/README.md)
- [Безопасность и публикация](docs/SECURITY.md)
- [Диаграмма классов](docs/architecture.mmd)

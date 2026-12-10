# Проверки проекта

Все команды выполняются из корня проекта.

```powershell
npm --prefix frontend test
npm --prefix frontend run build
.\gradlew.bat check
```

Тесты Java проверяют безопасность и границы слоёв: контроллеры не получают репозитории напрямую, хранилище не зависит от сервисов и веб-слоя, зависимости сервисов инкапсулированы, DTO неизменяемы.

Для браузерных и HTTP-проверок установите Python-зависимости:

```powershell
python -m pip install -r tests/requirements.txt
python tests/ui/check-jwt-auth.py http://localhost:8080
python tests/ui/check-hold-submit.py http://localhost:8080
python tests/ui/check-field-pickers.py http://localhost:8080
python tests/ui/check-specimen-scene.py http://localhost:8080
python tests/ui/check-map-interactions.py http://localhost:8080
python tests/ui/check-login-reveal.py http://localhost:8080
python tests/ui/check-liquid-backdrop.py http://localhost:8080
```

Браузерные проверки используют установленный Chrome. Если он не найден автоматически, укажите путь к исполняемому файлу в `CHROME_PATH`. Они рассчитаны на демонстрационные учётные записи, не создают карточки в БД и сохраняют скриншоты в `build/reports/ui`. Проверка карты требует действующего ключа Яндекс Карт и доступа к сервису.

Проверки `api` создают записи. Запускайте их только в отдельной демонстрационной БД. Например, после сборки основного Docker-образа:

```powershell
$env:APP_PORT = '58081'
docker compose -p paleo-test up -d --no-build
Remove-Item Env:\APP_PORT
# Дождитесь готовности приложения на порту 58081.
pwsh -File tests/api/smoke.ps1 -Base http://127.0.0.1:58081
python tests/api/check-security.py http://127.0.0.1:58081
python tests/api/check-jwt.py http://127.0.0.1:58081
python tests/api/check-delete-find.py http://127.0.0.1:58081
docker compose -p paleo-test down
```

Compose создаёт отдельную сеть и том `paleo-test_paleo_db`. Команда `down` останавливает тестовую установку и сохраняет том для разбора результатов. Основная установка продолжает работать на порту 8080.

Проверка удержания перехватывает POST-запросы: проверяет отмену, клавиатуру, касания, ошибку и повтор, подтверждение успеха и переход к карточке без создания записей.

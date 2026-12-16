# FURA PAY

Графік оплат перевізникам. Вхід лише за запрошенням, дані в окремому проєкті Supabase.
З FURA CRM береться тільки одне: назви перевізників для підказки в полі «Перевізник».

## Файли
- `index.html`, `app.js`, `config.js` — сайт (GitHub Pages)
- `sql/schema.sql` — таблиці, доступи, функції збереження
- `sql/import-december.sql` — оплати перевізникам за грудень 2026 (49 записів)
- `supabase/functions/carriers-search` — підказка перевізників з FURA (лише назви)
- `supabase/functions/invite-user` — адміністратор додає користувачів

## Налаштування (один раз)
1. **Новий проєкт Supabase** «fura-pay» (окремий від FURA!).
2. **SQL Editor** → вставити `sql/schema.sql` → Run.
3. **Authentication → Sign In / Providers** → вимкнути **Allow new users to sign up**.
4. **Authentication → URL Configuration** → Site URL: `https://romanmokeychuk.github.io/fura-pay/`
   і додати цю ж адресу в Redirect URLs.
5. **Створити себе**: Authentication → Users → Add user → Create new user (email + пароль, Auto Confirm).
   Потім у SQL Editor:
   `update public.profiles set role='admin', full_name='Мокейчук Роман' where email='ВАШ_EMAIL';`
6. **Edge Functions** → створити `carriers-search` і `invite-user`, вставити код з папки `supabase/functions`.
7. **Edge Functions → Secrets** (проєкт fura-pay):
   - `FURA_URL` — Project URL проєкту **FURA** (logistics-crm)
   - `FURA_SERVICE_KEY` — service_role key проєкту **FURA** (тільки сюди, ніколи в код сайту!)
8. **Імпорт грудня** (за бажанням): SQL Editor → `sql/import-december.sql` → Run (один раз).
9. **config.js**: Project URL і anon key проєкту **fura-pay** (Settings → API). Закомітити на GitHub.

## Користувачі
Налаштування → Користувачі: email, ПІБ, тимчасовий пароль → «Додати». Акаунт створюється одразу,
передайте людині email і пароль, вона змінить його в «Змінити пароль».
Без пароля сайт надсилає лист-запрошення, але для цього в Supabase треба підключити свій SMTP
(Authentication → Emails → SMTP), бо стандартна пошта Supabase листи стороннім людям не відправляє.
«Вимкнути доступ» — людина одразу перестає бачити дані.

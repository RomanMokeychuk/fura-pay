-- FURA PAY — імпорт оплат за грудень 2026 (49 записів)
-- Запускати ПІСЛЯ schema.sql: Supabase → SQL Editor → Run. Повторний запуск створить дублікати.
-- Номерів угод і відсотків у списку немає — вони порожні, їх можна дописати на сайті.
do $$
declare r jsonb; v_id uuid;
begin
  for r in select * from jsonb_array_elements($j$[
 {
  "carrier": "ФОП Венгловський В.В.",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ПП Транс-Атлас",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ТОВ Північ Трак",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ПП Комфортбуд",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ФОП Шпаковський Василь",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ФОП Белевич Андрей",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-07"
   }
  ]
 },
 {
  "carrier": "ПП Автоюрсервис",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-02"
   }
  ]
 },
 {
  "carrier": "ФОП Кузьмина Инна",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ФОП Матківський Дмитро",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-07"
   }
  ]
 },
 {
  "carrier": "ТОВ Геопростір Експерт",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ФОП Мицик Аліна",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 4,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ФОП Місанюк Олександр",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ПП Авто Пан",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 2,
    "date": "2026-12-09"
   }
  ]
 },
 {
  "carrier": "ФОП Пацай Юрий",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-16"
   }
  ]
 },
 {
  "carrier": "ФОП Мицик Аліна",
  "payments": [
   {
    "type": "Передоплата",
    "pct": null,
    "invoices": 4,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ФОП Подчернин Дмитрий",
  "payments": [
   {
    "type": "Передоплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-04"
   }
  ]
 },
 {
  "carrier": "ФОП Компанієць Максим",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ТОВ Тріо Транс",
  "payments": [
   {
    "type": "Передоплата",
    "pct": null,
    "invoices": 2,
    "date": "2026-12-09"
   },
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 5,
    "date": "2026-12-09"
   }
  ]
 },
 {
  "carrier": "ТОВ АгроТрансЛ",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ФОП Подчернин Дмитрий",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-14"
   }
  ]
 },
 {
  "carrier": "ФОП Венгловський В.В.",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ПП Агромашторг",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-09"
   }
  ]
 },
 {
  "carrier": "ТОВ Каяр Логистик",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 3,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ТОВ Вотранс",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 2,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ТОВ Автотрейд 2018",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ПП Нива Импульс",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 2,
    "date": "2026-12-09"
   }
  ]
 },
 {
  "carrier": "ПП Оливия Транс",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ТОВ ЮГАВТОТРАНС",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-14"
   }
  ]
 },
 {
  "carrier": "ФОП Сиротюк Назар",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ФОП Мороз Вячеслав",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ТОВ ЮГАВТОТРАНС",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-14"
   }
  ]
 },
 {
  "carrier": "ФОП Бондаренко Яна",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-11"
   }
  ]
 },
 {
  "carrier": "ТОВ Автотрейд 2018",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-14"
   }
  ]
 },
 {
  "carrier": "ТОВ Лакитрейд",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-14"
   }
  ]
 },
 {
  "carrier": "ДП Комфортбуд",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-25"
   }
  ]
 },
 {
  "carrier": "ФОП Коробка Олег",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-16"
   }
  ]
 },
 {
  "carrier": "ДВ Транс Груп",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-16"
   }
  ]
 },
 {
  "carrier": "ТОВ ВПМ Транс",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-23"
   }
  ]
 },
 {
  "carrier": "ТОВ АгроТрансЛ",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-23"
   }
  ]
 },
 {
  "carrier": "ФОП Троян Игорь",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-21"
   }
  ]
 },
 {
  "carrier": "ФОП Таран Александр",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ТОВ Геопростір Експерт",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-21"
   }
  ]
 },
 {
  "carrier": "ФОП Страшко Володимир",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-23"
   }
  ]
 },
 {
  "carrier": "ФОП Колупанов Ігор",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-21"
   }
  ]
 },
 {
  "carrier": "ПП Євро Марк",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 2,
    "date": "2026-12-23"
   }
  ]
 },
 {
  "carrier": "ТОВ Тайфун Сервіс",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 1,
    "date": "2026-12-23"
   }
  ]
 },
 {
  "carrier": "ТОВ Ексімп ТРАНС",
  "payments": [
   {
    "type": "Оплата",
    "pct": 100,
    "invoices": 4,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ФОП Саліонов О.В.",
  "payments": [
   {
    "type": "Доплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 },
 {
  "carrier": "ФОП Луценко Олександр",
  "payments": [
   {
    "type": "Передоплата",
    "pct": null,
    "invoices": 1,
    "date": "2026-12-18"
   }
  ]
 }
]$j$::jsonb) loop
    insert into public.deals (carrier, number, created_by) values (r->>'carrier', null, null) returning id into v_id;
    insert into public.payments (deal_id, type, pct, invoices, pay_date)
      select v_id, p->>'type', (p->>'pct')::numeric, (p->>'invoices')::int, (p->>'date')::date
      from jsonb_array_elements(r->'payments') p;
  end loop;
  insert into public.history (action, detail, user_id, user_name)
    values ('Імпорт оплат за грудень', '49 записів зі списку', null, 'Імпорт');
end $$;

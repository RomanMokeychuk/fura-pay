// FURA PAY → адміністратор додає нового користувача (реєстрації на сайті немає)
// Якщо вказано тимчасовий пароль — акаунт створюється одразу (лист не потрібен).
// Без пароля — надсилається лист-запрошення (потрібен налаштований SMTP у Supabase).
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") ?? "https://romanmokeychuk.github.io",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const caller = createClient(url, (Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"))!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: isAdmin } = await caller.rpc("is_admin");
    if (!isAdmin) return json({ error: "Лише адміністратор може додавати користувачів" }, 403);

    const body = await req.json().catch(() => ({}));
    const email = String(body.email ?? "").trim().toLowerCase();
    const full_name = String(body.full_name ?? "").trim().slice(0, 120);
    const password = String(body.password ?? "");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Невірний email" }, 400);
    if (password && password.length < 8) return json({ error: "Пароль — щонайменше 8 символів" }, 400);

    const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
    const { error } = password
      ? await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { full_name } })
      : await admin.auth.admin.inviteUserByEmail(email, {
          data: { full_name },
          redirectTo: Deno.env.get("SITE_URL") ?? "https://romanmokeychuk.github.io/fura-pay/",
        });
    if (error) return json({ error: /already/i.test(error.message) ? "Такий користувач уже є" : error.message }, 400);
    return json({ ok: true });
  } catch {
    return json({ error: "Помилка сервера" }, 500);
  }
});

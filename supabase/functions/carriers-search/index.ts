// FURA PAY → пошук назв перевізників у FURA CRM (лише назви, нічого більше)
// Secrets цієї функції: FURA_URL, FURA_SERVICE_KEY (ключ service_role проєкту FURA)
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
    // 1) хто питає: лише активний користувач FURA PAY
    const pay = createClient(Deno.env.get("SUPABASE_URL")!, (Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"))!, {
      global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
    });
    const { data: { user } } = await pay.auth.getUser();
    if (!user) return json({ error: "Потрібно увійти" }, 401);
    const { data: active } = await pay.rpc("is_active_user");
    if (!active) return json({ error: "Немає доступу" }, 403);

    // 2) що шукаємо
    const { q } = await req.json().catch(() => ({ q: "" }));
    const term = String(q ?? "").trim().slice(0, 60).replace(/[%_\\]/g, " ").trim();
    if (term.length < 2) return json({ names: [] });

    // 3) пошук у FURA — тільки колонка name, до 10 збігів
    const fura = createClient(Deno.env.get("FURA_URL")!, Deno.env.get("FURA_SERVICE_KEY")!, {
      auth: { persistSession: false },
    });
    const { data, error } = await fura.from("carriers").select("name").ilike("name", `%${term}%`).order("name").limit(10);
    if (error) return json({ error: "Пошук не вдався" }, 500);
    const names = [...new Set((data ?? []).map((r) => String(r.name ?? "").trim()).filter(Boolean))];
    return json({ names });
  } catch {
    return json({ error: "Помилка сервера" }, 500);
  }
});

// moodbook : gestion des comptes par l'administrateur (fonction Supabase « comptes »)
// Les inscriptions libres sont fermées dans Supabase : seuls les administrateurs créent les comptes, depuis le site.
// La clé de service de Supabase (SUPABASE_SERVICE_ROLE_KEY) est fournie automatiquement à la fonction par Supabase :
// elle reste sur le serveur et n'est jamais envoyée au site.
// Administrateurs : les comptes dont le profil a is_admin = true (table profiles), plus ceux du secret facultatif
// MOODBOOK_ADMINS (e-mails séparés par des virgules).
// Actions (POST, JSON) : list · create {email, password, name?, mode?} · password {id, password} · disable {id} · enable {id}
//   · delete {id} · profile {id, name?, mode?, admin?, lib?} · passkeys {id} · passkey-delete {id, passkey}
// lib : accès aux bibliothèques de couvertures et de mises en page (les administrateurs l'ont toujours).

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const URL_ = Deno.env.get("SUPABASE_URL") ?? "";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ADMINS = (Deno.env.get("MOODBOOK_ADMINS") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
const SVC = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json" };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function call(url: string, method = "GET", body?: unknown, extra: Record<string, string> = {}) {
  const r = await fetch(url, { method, headers: { ...SVC, ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text(); let j: any = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
  if (!r.ok) throw new Error((j && (j.msg || j.message || j.error_description || j.error)) || `erreur ${r.status}`);
  return j;
}
const admin = (path: string, method = "GET", body?: unknown) => call(`${URL_}/auth/v1/admin/${path}`, method, body);
const profiles = (query: string, method = "GET", body?: unknown) =>
  call(`${URL_}/rest/v1/profiles?${query}`, method, body, { Prefer: "return=representation" });

const view = (u: any, p?: any) => ({
  id: u.id, email: u.email, created_at: u.created_at, last_sign_in_at: u.last_sign_in_at || null,
  disabled: !!(u.banned_until && new Date(u.banned_until).getTime() > Date.now()),
  name: (p && p.display_name) || "", mode: (p && p.mode) || "expert", admin: !!(p && p.is_admin), lib: !!(p && p.lib), hue: p ? p.hue : 330,
});
const one = async (u: any) => { const p = await profiles(`id=eq.${u.id}&select=*`); return view(u, p && p[0]); };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  if (!SERVICE) return json({ error: "Clé de service indisponible dans la fonction." }, 500);

  // Who is calling: only a connected administrator
  const who = await fetch(`${URL_}/auth/v1/user`, { headers: { Authorization: req.headers.get("Authorization") || "", apikey: ANON } });
  if (!who.ok) return json({ error: "Connectez-vous." }, 401);
  const me = await who.json();
  let isAdmin = ADMINS.includes(String(me.email || "").toLowerCase());
  if (!isAdmin) { try { const p = await profiles(`id=eq.${me.id}&select=is_admin`); isAdmin = !!(p && p[0] && p[0].is_admin); } catch { isAdmin = false; } }
  if (!isAdmin) return json({ error: "Réservé à l'administrateur." }, 403);

  let a: any = {}; try { a = await req.json(); } catch { /* empty */ }
  const email = String(a.email || "").trim().toLowerCase();
  const password = String(a.password || "");
  const id = String(a.id || "");
  const name = a.name === undefined ? undefined : String(a.name).trim().slice(0, 60);
  const mode = a.mode === undefined ? undefined : (a.mode === "simple" ? "simple" : "expert");
  if (id && !UUID.test(id)) return json({ error: "Compte invalide." }, 400);
  const patch = () => { const p: any = { updated_at: new Date().toISOString() }; if (name !== undefined) p.display_name = name; if (mode !== undefined) p.mode = mode; return p; };
  try {
    switch (a.action) {
      case "list": {
        const r = await admin("users?per_page=1000");
        const ps = await profiles("select=*");
        const by = new Map((ps || []).map((p: any) => [p.id, p]));
        const users = (r.users || r || []).map((u: any) => view(u, by.get(u.id))).sort((x: any, y: any) => String(x.email).localeCompare(String(y.email)));
        return json({ users });
      }
      case "create": {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: "Adresse e-mail invalide." }, 400);
        if (password.length < 8) return json({ error: "Mot de passe de 8 caractères minimum." }, 400);
        const c = await admin("users", "POST", { email, password, email_confirm: true });
        const u = c.user || c;
        // the profile is created with the account; made here if the database trigger is not installed
        await profiles("on_conflict=id", "POST", [{ id: u.id, ...(name ? { display_name: name } : {}), ...(mode ? { mode } : {}) }])
          .catch(() => null);
        if (name || mode) await profiles(`id=eq.${u.id}`, "PATCH", patch()).catch(() => null);
        return json({ user: await one(u) });
      }
      case "password": {
        if (!id || password.length < 8) return json({ error: "Mot de passe de 8 caractères minimum." }, 400);
        const u = await admin(`users/${id}`, "PUT", { password });
        return json({ user: await one(u.user || u) });
      }
      case "disable": case "enable": {
        if (!id) return json({ error: "Compte manquant." }, 400);
        if (id === me.id) return json({ error: "Vous ne pouvez pas désactiver votre propre compte." }, 400);
        const u = await admin(`users/${id}`, "PUT", { ban_duration: a.action === "disable" ? "876000h" : "none" });
        return json({ user: await one(u.user || u) });
      }
      case "profile": {
        if (!id) return json({ error: "Compte manquant." }, 400);
        const p = patch();
        if (a.admin !== undefined) {
          if (id === me.id && !a.admin) return json({ error: "Vous ne pouvez pas retirer votre propre rôle d'administrateur." }, 400);
          p.is_admin = !!a.admin;
        }
        if (a.lib !== undefined) p.lib = !!a.lib;
        const rows = await profiles(`id=eq.${id}`, "PATCH", p);
        if (!rows || !rows.length) await profiles("on_conflict=id", "POST", [{ id, ...p }]);
        const u = await admin(`users/${id}`);
        return json({ user: await one(u.user || u) });
      }
      case "passkeys": {
        if (!id) return json({ error: "Compte manquant." }, 400);
        const r = await admin(`users/${id}/passkeys`).catch(() => []);
        return json({ passkeys: (r && r.passkeys) || r || [] });
      }
      case "passkey-delete": {
        const pk = String(a.passkey || "");
        if (!id || !UUID.test(pk)) return json({ error: "Clé d'accès manquante." }, 400);
        await admin(`users/${id}/passkeys/${pk}`, "DELETE");
        return json({ ok: true });
      }
      case "delete": {
        if (!id) return json({ error: "Compte manquant." }, 400);
        if (id === me.id) return json({ error: "Vous ne pouvez pas supprimer votre propre compte." }, 400);
        await admin(`users/${id}`, "DELETE");
        return json({ ok: true });
      }
      default: return json({ error: "Action inconnue." }, 400);
    }
  } catch (e) {
    return json({ error: (e as Error).message }, 400);
  }
});

// Dépôt de photos par un tiers, sans compte : le lien porte un jeton (table invites) valable un temps limité.
// La fonction vérifie le jeton elle-même, range la photo dans le dossier du propriétaire et l'inscrit dans la table photos.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const CORS = { "access-control-allow-origin": "*", "access-control-allow-headers": "authorization, x-client-info, apikey, content-type", "access-control-allow-methods": "POST, OPTIONS" };
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "content-type": "application/json" } });
const rid = () => { const a = new Uint8Array(16); crypto.getRandomValues(a); return Array.from(a, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 22); };
const MAX_PER_LINK = 400, MAX_BYTES = 8 * 1024 * 1024;

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "methode" }, 405);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const ct = req.headers.get("content-type") || "";
  let token = "", form: FormData | null = null;
  try {
    if (ct.includes("multipart/form-data")) { form = await req.formData(); token = String(form.get("token") || ""); }
    else token = String((await req.json()).token || "");
  } catch (_) { return json({ error: "requete" }, 400); }
  if (!/^[a-z0-9]{20,40}$/.test(token)) return json({ error: "lien", message: "Ce lien n'est pas valide." }, 404);
  const { data: inv } = await sb.from("invites").select("token,owner,book_id,label,expires_at").eq("token", token).maybeSingle();
  if (!inv) return json({ error: "lien", message: "Ce lien n'est pas valide." }, 404);
  if (new Date(inv.expires_at).getTime() < Date.now()) return json({ error: "expire", message: "Ce lien a expiré. Demandez-en un nouveau." }, 410);
  const via = "lien:" + token.slice(0, 8);
  const { count } = await sb.from("photos").select("id", { count: "exact", head: true }).eq("owner", inv.owner).eq("via", via);
  if (!form) return json({ ok: true, label: inv.label, expires_at: inv.expires_at, received: count || 0 });
  if ((count || 0) >= MAX_PER_LINK) return json({ error: "plein", message: "Ce lien a déjà reçu le maximum de photos." }, 429);
  const file = form.get("file"), thumb = form.get("thumb");
  if (!(file instanceof File) || !(thumb instanceof File)) return json({ error: "fichier" }, 400);
  if (file.type !== "image/jpeg" || thumb.type !== "image/jpeg" || file.size > MAX_BYTES || thumb.size > 600_000) return json({ error: "fichier", message: "Photo refusée (format ou taille)." }, 400);
  const id = rid(), dir = `${inv.owner}/${inv.book_id || "journal"}`;
  const path = `${dir}/${id}.jpg`, tpath = `${dir}/${id}_s.jpg`;
  const up1 = await sb.storage.from("photos").upload(path, file, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (up1.error) return json({ error: "stockage", message: up1.error.message }, 500);
  const up2 = await sb.storage.from("photos").upload(tpath, thumb, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (up2.error) return json({ error: "stockage", message: up2.error.message }, 500);
  const num = (k: string) => { const v = parseInt(String(form!.get(k) || ""), 10); return Number.isFinite(v) && v > 0 && v < 100000 ? v : null; };
  const taken = String(form.get("taken") || ""); const takenAt = taken && !isNaN(Date.parse(taken)) ? new Date(taken).toISOString() : null;
  const row = { id, owner: inv.owner, book_id: inv.book_id, path, thumb: tpath, w: num("w"), h: num("h"), name: String(form.get("name") || "").slice(0, 120), taken_at: takenAt, by_name: String(form.get("by") || "").slice(0, 60), via };
  const ins = await sb.from("photos").insert(row);
  if (ins.error) return json({ error: "base", message: ins.error.message }, 500);
  return json({ ok: true, id, received: (count || 0) + 1 });
});

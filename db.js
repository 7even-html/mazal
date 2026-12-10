// The way to the database, shared by the site and the admin panel. The key is the public one: what it may do is decided by the rules in tickets/schema.sql.
const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
const DB = { url: LOCAL ? location.origin : "https://mffcfnuoneoihbwsrjcj.supabase.co", key: "sb_publishable_i6W6zkjcUKxLjv-nAhf_Tw_613W6G-F" };

async function api(path, { method = "GET", body, token } = {}) {
  const r = await fetch(DB.url + path, {
    method, cache: "no-store", signal: AbortSignal.timeout(10000), body: body && JSON.stringify(body),
    headers: { apikey: DB.key, "Content-Type": "application/json", Prefer: "return=representation", ...(token && { Authorization: "Bearer " + token }) },
  });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch { /* an error page, not our data */ }
  if (!r.ok) throw Object.assign(new Error(data?.message || data?.msg || "HTTP " + r.status), { status: r.status, code: data?.code });
  return data;
}

/** 06..., 07..., 212..., 00... become +212... ; null when it is not a phone number */
function intlPhone(s) {
  let d = String(s).replace(/[^\d+]/g, "").replace(/^00/, "+").replace(/^\+?2120?(?=[5-7]\d{8}$)/, "+212");
  if (/^0[5-7]\d{8}$/.test(d)) d = "+212" + d.slice(1);
  return /^\+(212[5-7]\d{8}|(?!212)[1-9]\d{7,14})$/.test(d) ? d : null;
}
const whatsapp = (number, text) => `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`;

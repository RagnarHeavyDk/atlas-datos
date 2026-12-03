/* ATLAS · Registro público diario de la regla congelada.
   Uso: <div id="atlas-registro"></div><script src="registro/registro.js" data-base="registro/"></script>
   Lee registro.json, muestra las últimas entradas y verifica la cadena de huellas SHA-256 en el navegador del visitante.
   ES/EN según <html lang>. */
(function () {
  const me = document.currentScript, base = (me && me.dataset.base) || "registro/";
  const css = `.rg{border:1px solid #23252c;background:#0f1014;color:#f2efe9;font-family:Inter,"Helvetica Neue",Arial,sans-serif;padding:20px 22px;display:grid;gap:14px}
  .rg-top{display:flex;flex-wrap:wrap;gap:8px 16px;align-items:baseline;justify-content:space-between}
  .rg-ey{font:600 11px/1 "JetBrains Mono",Consolas,monospace;letter-spacing:.14em;color:#ff4757;text-transform:uppercase}
  .rg h3{margin:0;font:700 clamp(20px,2.6vw,28px)/1.1 "Space Grotesk","Helvetica Neue",Arial,sans-serif}
  .rg p{margin:0;color:#9095a0;font-size:14px;max-width:70ch}
  .rg-chain{font:600 12px/1.3 "JetBrains Mono",Consolas,monospace;padding:8px 10px;border:1px solid #23252c}
  .rg-chain.ok{color:#5be38c;border-color:#1f4a31}.rg-chain.bad{color:#ff4757;border-color:#5a1f27}.rg-chain.wait{color:#9095a0}
  .rg-wrap{overflow-x:auto}
  .rg table{width:100%;border-collapse:collapse;font:13px/1.3 "JetBrains Mono",Consolas,monospace;font-variant-numeric:tabular-nums}
  .rg th{color:#9095a0;font-weight:600;text-align:right;padding:8px 10px;border-bottom:1px solid #23252c;white-space:nowrap}
  .rg td{text-align:right;padding:8px 10px;border-bottom:1px solid #17181d;white-space:nowrap}
  .rg th:first-child,.rg td:first-child{text-align:left}
  .rg .y{color:#5be38c}.rg .n{color:#ff4757}.rg .m{color:#9095a0}
  .rg code{color:#4fd8e8}`;
  const T = {
    es: {ey: "Registro público", h: "Lo que dijo la regla, cada día", p: "Una línea por cierre diario (UTC), publicada cada noche unos 30 minutos después del cierre, tras la auditoría. Cada línea lleva la huella de la anterior: si alguien cambiara una cifra ya publicada, la comprobación de abajo fallaría; la hora de cada commit en GitHub sirve de sello de tiempo. Simulación, no es asesoramiento.",
         cols: ["Cierre", "Votos", "Exposición", "Entra con cierre >", "Sale con cierre ≤", "Mia", "TradingView", "Coincide", "Huella"],
         wait: "Comprobando la cadena en tu navegador…", ok: n => `✓ Cadena verificada en tu navegador: ${n} entradas, ninguna alterada.`, bad: m => `✗ La cadena no cuadra: ${m}`, none: "Todavía no hay entradas."},
    en: {ey: "Public log", h: "What the rule said, every day", p: "One line per daily close (UTC), published every night about 30 minutes after the close, after the audit. Each line carries the fingerprint of the previous one: if anyone changed a published number, the check below would fail; GitHub commit times serve as the timestamp. Simulation, not advice.",
         cols: ["Close", "Votes", "Exposure", "Enters on close >", "Exits on close ≤", "Mia", "TradingView", "Match", "Fingerprint"],
         wait: "Checking the chain in your browser…", ok: n => `✓ Chain verified in your browser: ${n} entries, none altered.`, bad: m => `✗ Chain does not match: ${m}`, none: "No entries yet."}
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));
  // mismo texto canónico que registro.py: claves ordenadas, sin espacios, no-ASCII escapado
  const canon = v => v === null || typeof v !== "object" ? JSON.stringify(v)
    : Array.isArray(v) ? "[" + v.map(canon).join(",") + "]"
    : "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canon(v[k])).join(",") + "}";
  const ascii = s => s.replace(/[\u0080-￿]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));
  async function sha(s) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  async function verify(entries) {
    let prev = "0".repeat(64);
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i], body = Object.assign({}, e); delete body.hash;
      if (e.prev !== prev) return [false, `${e.day}: no enlaza con la anterior / does not link`];
      if (await sha(ascii(canon(body))) !== e.hash) return [false, `${e.day}: contenido alterado / content altered`];
      prev = e.hash;
    }
    return [true, ""];
  }
  const fmt = (x, lang) => x == null ? "—" : Number(x).toLocaleString(lang === "es" ? "es-ES" : "en-US", {maximumFractionDigits: 2});
  async function go() {
    const el = document.getElementById("atlas-registro"); if (!el) return;
    if (!document.getElementById("rg-css")) { const s = document.createElement("style"); s.id = "rg-css"; s.textContent = css; document.head.appendChild(s); }
    const lang = (document.documentElement.lang || "es").startsWith("en") ? "en" : "es", L = T[lang];
    let D; try { const r = await fetch(base + "registro.json", {cache: "no-store"}); if (!r.ok) throw 0; D = await r.json(); } catch (e) { el.hidden = true; return; }
    const E = D.entries || [], rows = E.slice(-30).reverse();
    const cell = (v, cls) => `<td${cls ? ` class="${cls}"` : ""}>${v}</td>`;
    el.innerHTML = `<div class="rg"><div class="rg-top"><span class="rg-ey">${L.ey} · atlas-slow-ensemble-v1</span></div>
      <h3>${L.h}</h3><p>${L.p}</p><div class="rg-chain wait">${L.wait}</div>
      <div class="rg-wrap"><table><thead><tr>${L.cols.map(c => `<th>${c}</th>`).join("")}</tr></thead><tbody>${
      rows.length ? rows.map(e => { const r = e.rule || {}, mia = e.mia ? e.mia.verdict : null, tv = e.tv ? `${e.tv.votes}/38` : "—";
        return `<tr>${cell(esc(e.day))}${cell(`${r.votes}/${r.rules}`, r.votes >= 23 ? "y" : r.votes <= 15 ? "n" : "")}${cell(Math.round(r.exposure * 100) + " %")}`
          + cell(fmt(r.entry_level, lang)) + cell(fmt(r.exit_level, lang))
          + cell(mia ? esc(mia) : "—", mia === "OK" ? "y" : mia ? "n" : "m") + cell(tv, e.tv ? "" : "m")
          + cell(e.match === true ? "✓" : e.match === false ? "✗" : "—", e.match === true ? "y" : e.match === false ? "n" : "m")
          + `<td><code title="${esc(e.hash)}">${esc(e.hash.slice(0, 10))}</code></td></tr>`; }).join("")
      : `<tr><td colspan="9" class="m">${L.none}</td></tr>`}</tbody></table></div></div>`;
    const box = el.querySelector(".rg-chain");
    if (!(window.crypto && crypto.subtle)) { box.remove(); return; }
    const [ok, msg] = await verify(E);
    box.className = "rg-chain " + (ok ? "ok" : "bad"); box.textContent = ok ? L.ok(E.length) : L.bad(msg);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();

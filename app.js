const PIN = "827394629", KEY = "gift_atelier_v1", $ = (id) => document.getElementById(id);
const CATS = {
  "Compleanni": Array.from({ length: 100 }, (_, i) => `Compleanno ${i + 1}`),
  "Sacramenti religiosi": ["Battesimo", "Prima Comunione", "Cresima", "Matrimonio religioso"],
  "Festività civili e ricorrenze": ["Natale", "Capodanno", "Epifania", "San Valentino", "Festa della Mamma", "Festa del Papà", "Pasqua"],
  "Traguardi e momenti speciali": ["Laurea", "Diploma", "Anniversario", "Nuova casa", "Nuovo lavoro", "Pensionamento"]
};
let catalog = JSON.parse(localStorage.getItem(KEY) || "null") || [
  { id: "1", title: "Macinacaffè manuale", link: "https://www.amazon.it/s?k=macinacaffe+manuale", price: "34,90 €", image: "", keywords: ["caffè", "cucina"], description: "Ideale per caffè fresco a casa o in viaggio.", occasions: [{ category: "Compleanni", subcategory: "Compleanno 30" }] }
];
let unlocked = false, uOcc = new Map(), cOcc = new Map();
const norm = (s = "") => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const save = () => localStorage.setItem(KEY, JSON.stringify(catalog));

function bind(catId, subId, tagsId, map, empty, fn) {
  const c = $(catId), s = $(subId), t = $(tagsId);
  c.innerHTML = Object.keys(CATS).map((k) => `<option>${k}</option>`).join("");
  const subs = () => { s.innerHTML = (CATS[c.value] || []).map((v) => `<option ${map.has(`${c.value}|${v}`) ? "selected" : ""}>${v}</option>`).join(""); };
  const tags = () => {
    t.innerHTML = map.size ? "" : `<span class="empty-tags">${empty}</span>`;
    map.forEach((v, k) => {
      const el = document.createElement("span"); el.className = "tag";
      el.innerHTML = `<span>${v.category}: ${v.subcategory}</span><button type="button">×</button>`;
      el.querySelector("button").onclick = () => { map.delete(k); subs(); tags(); fn?.(); };
      t.appendChild(el);
    });
  };
  c.onchange = subs;
  s.onchange = () => {
    const set = new Set(CATS[c.value]);
    for (const [k, v] of map) if (v.category === c.value && set.has(v.subcategory)) map.delete(k);
    [...s.selectedOptions].forEach((o) => map.set(`${c.value}|${o.value}`, { category: c.value, subcategory: o.value }));
    tags(); fn?.();
  };
  subs(); tags();
  return { c, s, tags, subs };
}
const uB = bind("category-select", "subcategory-select", "selected-tags", uOcc, "Nessuna occasione selezionata.", render);
const cB = bind("creator-cat-select", "creator-subcat-select", "creator-selected-tags", cOcc, "Scegli almeno una sottocategoria.");

$("select-all-btn").onclick = () => { [...uB.s.options].forEach((o) => { o.selected = true; uOcc.set(`${uB.c.value}|${o.value}`, { category: uB.c.value, subcategory: o.value }); }); uB.tags(); render(); };
$("clear-subcats-btn").onclick = () => { uOcc.clear(); uB.subs(); uB.tags(); render(); };
$("creator-select-all").onclick = () => { [...cB.s.options].forEach((o) => { o.selected = true; cOcc.set(`${cB.c.value}|${o.value}`, { category: cB.c.value, subcategory: o.value }); }); cB.tags(); };
$("search-form").onsubmit = (e) => { e.preventDefault(); render(); };
$("reset-search-btn").onclick = () => { $("person-desc").value = ""; uOcc.clear(); uB.subs(); uB.tags(); render(); };
$("open-creator-btn").onclick = () => unlocked ? $("creator-panel").classList.remove("hidden") : ($("pin-input").value = "", $("pin-error").classList.add("hidden"), $("pin-modal").classList.remove("hidden"));
$("close-pin-modal").onclick = () => $("pin-modal").classList.add("hidden");
$("pin-form").onsubmit = (e) => { e.preventDefault(); if ($("pin-input").value.trim() === PIN) { unlocked = true; $("pin-modal").classList.add("hidden"); $("creator-panel").classList.remove("hidden"); $("open-creator-btn").textContent = "🔓 Area Creatore"; render(); } else $("pin-error").classList.remove("hidden"); };
$("lock-creator-btn").onclick = () => { unlocked = false; $("creator-panel").classList.add("hidden"); $("open-creator-btn").textContent = "🔒 Area Creatore"; render(); };

$("creator-form").onsubmit = (e) => {
  e.preventDefault(); if (!cOcc.size) return;
  catalog.unshift({ id: Date.now(), title: $("item-title").value.trim(), link: $("item-link").value.trim(), price: $("item-price").value.trim(), image: $("item-image").value.trim(), keywords: $("item-keywords").value.split(",").map((k) => k.trim().toLowerCase()).filter(Boolean), description: $("item-desc").value.trim(), occasions: [...cOcc.values()] });
  save(); $("creator-form").reset(); cOcc.clear(); cB.subs(); cB.tags(); render();
};
$("copy-json-btn").onclick = () => navigator.clipboard?.writeText(JSON.stringify(catalog, null, 2));

function render() {
  const q = norm($("person-desc").value.trim()), words = q.split(/\s+/).filter((w) => w.length > 3);
  const list = catalog.filter((it) => !uOcc.size || it.occasions?.some((o) => uOcc.has(`${o.category}|${o.subcategory}`)))
    .map((it) => { const m = (it.keywords || []).filter((k) => q && q.includes(norm(k))); return { it, m, sc: m.length * 2 + (q ? words.filter((w) => norm(`${it.title} ${it.description}`).includes(w)).length : 0) }; });
  if (q) list.sort((a, b) => b.sc - a.sc);
  $("results-count").textContent = `${list.length} articoli`;
  $("results").innerHTML = list.length ? "" : `<div class="empty-state">Nessun articolo trovato.</div>`;
  list.forEach(({ it, m }) => {
    const card = document.createElement("article"); card.className = "gift-card";
    card.innerHTML = `${it.image ? `<img class="gift-thumb" src="${it.image}" alt="${it.title}">` : `<div class="gift-thumb-placeholder">🎁</div>`}<div class="gift-body"><div class="gift-meta"><span class="gift-occasion-badge">${it.occasions?.[0]?.subcategory || "Tutte"}</span><span class="gift-price">${it.price || ""}</span></div><h3>${it.title}</h3><p>${it.description}</p><div class="gift-keywords">${(it.keywords || []).map((k) => `<span class="kw-chip ${m.includes(k) ? "matched" : ""}">#${k}</span>`).join("")}</div><div class="gift-actions"><a class="btn-amazon" href="${it.link}" target="_blank" rel="noopener noreferrer">Vedi su Amazon ↗</a>${unlocked ? `<button type="button" class="btn-delete">🗑</button>` : ""}</div></div>`;
    card.querySelector(".btn-delete")?.addEventListener("click", () => { catalog = catalog.filter((x) => x.id !== it.id); save(); render(); });
    $("results").appendChild(card);
  });
}
render();

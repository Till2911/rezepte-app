"use strict";
/* ---------- Abgleich über ein privates GitHub-Repository ----------
   Dort liegen rezepte.json und der Ordner fotos/. Favoriten bleiben auf dem Gerät. */
const lesen = (k, sonst) => { try { return JSON.parse(localStorage.getItem(k)) || sonst; } catch { return sonst; } };
const merken = (k, w) => localStorage.setItem(k, JSON.stringify(w));
let syncLaeuft = false, syncNochmal = false, syncStatus = "";

// Löschungen vormerken, bis sie hochgeladen sind.
function loeschungMerken(id) {
  if (lesen("sync", null)) merken("geloescht", { ...lesen("geloescht", {}), [id]: Date.now() });
}

async function api(k, pfad, { roh, ...opt } = {}) {
  const a = await fetch("https://api.github.com/repos/" + k.repo + pfad, { cache: "no-store", ...opt,
    headers: { Authorization: "Bearer " + k.token, Accept: roh ? "application/vnd.github.raw+json" : "application/vnd.github+json" } });
  if (!a.ok) throw Object.assign(new Error("GitHub " + a.status), { status: a.status });
  return roh ? a.blob() : a.json();
}
const oder404 = p => p.catch(e => { if (e.status === 404) return null; throw e; });
const base64 = async blob => (await blobZuDataUrl(blob)).split(",")[1];
const hochladen = async (k, pfad, blob, sha) => api(k, "/contents/" + pfad, { method: "PUT",
  body: JSON.stringify({ message: "Abgleich: " + pfad, content: await base64(blob), sha }) });

async function einAbgleich(k) {
  const datei = await oder404(api(k, "/contents/rezepte.json"));
  let inhalt = datei?.content;
  if (datei && !inhalt) inhalt = (await api(k, "/git/blobs/" + datei.sha)).content; // ab 1 MB
  const daten = datei ? JSON.parse(await dataUrlZuBlob("data:x;base64," + inhalt.replace(/\n/g, "")).text()) : { rezepte: {}, geloescht: {} };
  const vorher = JSON.stringify(daten);
  const lokal = await dbHolen("rezepte"), offen = lesen("geloescht", {});
  for (const [id, t] of Object.entries(offen)) daten.geloescht[id] = Math.max(t, daten.geloescht[id] || 0);

  // Erster Abgleich: gleicher Titel und gleicher Inhalt = dasselbe Rezept.
  // Bei abweichendem Inhalt bleiben beide erhalten und werden gemeldet.
  const doppelt = [];
  if (k.neu) {
    const kern = r => JSON.stringify([r.titel, r.kategorien, r.portionen, r.zeit_minuten, r.zutaten, r.schritte, r.notizen]);
    const vergeben = new Set(lokal.map(r => r.id));
    for (const l of lokal) {
      if (daten.rezepte[l.id] || daten.geloescht[l.id]) continue;
      const gleiche = Object.values(daten.rezepte).filter(r => !vergeben.has(r.id) && norm(r.titel) === norm(l.titel));
      const t = gleiche.find(r => kern(r) === kern(l));
      if (t) { l.altId = l.id; l.id = t.id; vergeben.add(t.id); }
      else if (gleiche.length) doppelt.push(l.titel);
    }
  }

  const map = new Map(lokal.map(r => [r.id, r])), holen = [], weg = [];
  let fotoListe;
  for (const id of new Set([...map.keys(), ...Object.keys(daten.rezepte)])) {
    const l = map.get(id), r = daten.rezepte[id], tot = daten.geloescht[id];
    if (tot) {
      if (tot >= Math.max(l?.geaendert || 0, r?.geaendert || 0)) { if (l) weg.push(l); delete daten.rezepte[id]; continue; }
      delete daten.geloescht[id]; // nach dem Löschen noch bearbeitet: bleibt
    }
    const fotoFehltDort = l?.altId && l.hatFoto && !r.hatFoto;
    if (l && (!r || (l.geaendert || 0) > (r.geaendert || 0) || fotoFehltDort)) {
      const { favorit, favorit_geaendert, altId, fotoDatei, ...rest } = l;
      if (fotoFehltDort) rest.geaendert = Date.now();
      if (l.hatFoto) {
        const foto = await dbFoto(altId || id);
        if (!foto) rest.fotoDatei = r?.fotoDatei;
        else {
          const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", await foto.arrayBuffer()));
          const name = Array.from(hash.slice(0, 16), b => b.toString(16).padStart(2, "0")).join("") + ".jpg";
          // Vorhandene Fotos überspringen, damit ein abgebrochener Abgleich weitermachen kann.
          fotoListe ||= new Set((await oder404(api(k, "/contents/fotos")) || []).map(f => f.name));
          if (!fotoListe.has(name)) { await hochladen(k, "fotos/" + name, foto); fotoListe.add(name); }
          rest.fotoDatei = name;
        }
      }
      daten.rezepte[id] = rest;
      if (altId) holen.push([rest, l]);
    } else if (r && (!l || l.altId || (r.geaendert || 0) > (l.geaendert || 0) || (r.fotoDatei && l.foto && !l.hatFoto))) holen.push([r, l]);
  }
  if (JSON.stringify(daten) !== vorher)
    await hochladen(k, "rezepte.json", new Blob([JSON.stringify(daten)]), datei?.sha);

  // Hochgeladene Löschungen nicht mehr vormerken.
  const rest = lesen("geloescht", {});
  for (const id of Object.keys(offen)) delete rest[id];
  merken("geloescht", rest);

  let geaendert = false;
  // Wurde während des Abgleichs lokal etwas geändert, kommt es erst beim nächsten dran.
  const unveraendert = async l => (await dbHolen("rezepte", l.altId || l.id))?.geaendert === l.geaendert;
  for (const l of weg) {
    if (editor || !await unveraendert(l)) continue;
    await dbLoeschen(l.altId || l.id); stand.loeschen(l.altId || l.id); geaendert = true;
  }
  for (const [r, l] of holen) {
    const foto = r.fotoDatei && (!l?.hatFoto || l.altId || l.fotoDatei !== r.fotoDatei)
      ? await api(k, "/contents/fotos/" + r.fotoDatei, { roh: true }) : null;
    if (editor || lesen("geloescht", {})[r.id] || (l ? !await unveraendert(l) : await dbHolen("rezepte", r.id))) continue;
    if (l?.altId) await dbLoeschen(l.altId);
    const neu = { ...r, favorit: l?.favorit, favorit_geaendert: l?.favorit_geaendert };
    if (foto) neu.fotoBlob = new Blob([foto], { type: "image/jpeg" });
    await dbSpeichern([neu], false); geaendert = true;
  }
  return { geaendert, doppelt };
}

function syncAnzeigen(status) {
  syncStatus = status;
  const fehler = status.startsWith("Fehler");
  $("b-einstellungen").classList.toggle("warnung", fehler);
  $("b-einstellungen").setAttribute("aria-label", fehler ? "Einstellungen, Abgleich fehlgeschlagen" : "Einstellungen");
  $("b-sync").textContent = syncLaeuft ? "Gleicht ab …" : status.startsWith("Fehler") ? "Abgleich ⚠" : "Abgleich";
}

async function abgleichen() {
  const k = lesen("sync", null);
  if (!k || editor) return;
  if (syncLaeuft) { syncNochmal = true; return; }
  syncLaeuft = true; syncAnzeigen("Gleicht ab …");
  let status;
  try {
    let erg;
    for (let versuch = 0; !erg; versuch++) {
      // 409/422: Ein anderes Gerät hat gleichzeitig gespeichert.
      try { erg = await einAbgleich(k); }
      catch (e) { if (versuch >= 2 || ![409, 422].includes(e.status)) throw e; }
    }
    if (lesen("sync", null)) merken("sync", { ...k, neu: false });
    status = "Zuletzt abgeglichen: " + new Date().toLocaleString("de-DE");
    if (erg.geaendert) { const y = scrollY; await laden(); scrollTo(0, y); }
    if (erg.doppelt.length) dialog("Bitte prüfen", [el("p", {}, "Diese Titel gibt es jetzt doppelt mit unterschiedlichem Inhalt. Lösche jeweils die falsche Fassung:"), punkte(erg.doppelt)], [["OK", null, true]]);
  } catch (e) {
    status = "Fehler: " + (e.status === 401 ? "Der Zugangscode ist ungültig oder abgelaufen."
      : e.status === 403 || e.status === 429 ? "GitHub bremst gerade oder dem Code fehlt das Schreibrecht. Später noch einmal versuchen."
      : "Keine Verbindung oder Speichern nicht möglich (" + e.message + ").");
  }
  syncLaeuft = false; syncAnzeigen(status);
  if (syncNochmal) { syncNochmal = false; abgleichen(); }
}

function syncDialog() {
  const k = lesen("sync", null);
  if (k) return dialog("Abgleich", [el("p", {}, "Verbunden mit " + k.repo), el("p", {}, syncStatus)], [
    ["Jetzt abgleichen", abgleichen, true],
    ["Code kopieren", () => navigator.clipboard.writeText(k.repo + ":" + k.token)
      .then(() => meldung("Kopiert", "Gib den Code nur an deine Familie weiter."), () => meldung("Nicht kopiert", "Der Browser erlaubt das nicht."))],
    ["Trennen", () => { localStorage.removeItem("sync"); localStorage.removeItem("geloescht"); syncAnzeigen(""); }],
    ["Schließen"]]);
  const feld = el("input", { type: "password", "aria-label": "Zugangscode", placeholder: "name/repository:github_pat_…", autocomplete: "off", style: "width:100%;min-height:44px" });
  dialog("Abgleich einrichten", [el("p", {}, "Füge den Zugangscode ein. Vorher am besten einmal „Sichern“."), feld], [
    ["Verbinden", async () => {
      const m = feld.value.trim().match(/^([\w.-]+\/[\w.-]+):(\S+)$/);
      if (!m) return meldung("Code unvollständig", "Er hat die Form name/repository:token.");
      const neu = { repo: m[1], token: m[2], neu: true };
      try {
        // Schutz davor, Rezepte versehentlich zu veröffentlichen.
        if (!(await api(neu, "")).private) return meldung("Repository ist öffentlich", "Bitte ein privates Repository verwenden.");
      } catch { return meldung("Keine Verbindung", "Prüfe Internet, Repository-Name und Token."); }
      merken("sync", neu);
      navigator.storage?.persist?.().catch(() => {});
      abgleichen();
    }, true], ["Abbrechen"]]);
}

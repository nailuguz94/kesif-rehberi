// Tarihi yerler veri tabanı (data/places.json) ve arama.
// Satır biçimi: [ad, açıklama, enlem, boylam, bölge, eş adlar, görsel parmak izi sırası (-1: yok)]

let placesPromise = null;

export function foldText(text) {
  return String(text || '')
    .toLocaleLowerCase('tr-TR')
    .replace(/ı/g, 'i')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`´]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function loadPlaces() {
  if (!placesPromise) {
    placesPromise = fetch(new URL('../data/places.json', import.meta.url))
      .then((r) => {
        if (!r.ok) throw new Error(`places.json ${r.status}`);
        return r.json();
      })
      .then((rows) => {
        const places = rows.map(([title, desc, lat, lon, region, aliases, vec], idx) => ({
          idx,
          title,
          desc,
          lat,
          lon,
          region,
          aliases,
          vec,
          names: [title, ...aliases].map(foldText),
          hay: foldText([title, ...aliases, desc, region].join(' '))
        }));
        const byName = new Map();
        // Asıl adlar eş adlardan önceliklidir
        for (const p of places) byName.set(p.names[0], p);
        for (const p of places) for (const n of p.names) if (!byName.has(n)) byName.set(n, p);
        return { places, byName };
      })
      .catch((err) => {
        placesPromise = null;
        throw err;
      });
  }
  return placesPromise;
}

export async function findPlaceRecord(name) {
  try {
    const { byName } = await loadPlaces();
    return byName.get(foldText(name)) || null;
  } catch {
    return null;
  }
}

// "Ani Harabeleri nerede?" gibi sorulardan yer adını bırakır
const QUESTION_WORDS = new Set(
  ('uzunlugu yuksekligi kimler neden onemli onemlidir nerede nerededir neresi neresidir nereye nerde nedir ne kim kimdir kimin tarafindan yapti yaptirdi yapildi yapilmis yapilmistir zaman ' +
    'hakkinda bilgi bilgisi bilgiler ver verir misin misiniz mi mu anlat anlatir soyle goster tarihi tarihcesi ' +
    'tarihce hangi sehirde ilde ulkede bana lutfen kac yasinda yillik yasindadir yili yilinda nasil gidilir icin ile ve bu su var onemi ozellikleri')
    .split(' ')
);

export function extractPlaceQuery(question) {
  const words = foldText(question).split(' ').filter(Boolean);
  const kept = words.filter((w) => !QUESTION_WORDS.has(w));
  return (kept.length ? kept : words).join(' ');
}

// "Efes antik kenti", "Ani örenyeri" gibi sonekler kayıt adında olmayabilir
const GENERIC_SUFFIX = / (antik (kenti|sehri)|harabe(leri|si)?|oren ?yeri|arkeolojik alani|kalintilari)$/;

function editDistanceAtMost(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return false;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const cur = [i];
    let best = i;
    for (let j = 1; j <= b.length; j += 1) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      best = Math.min(best, cur[j]);
    }
    if (best > max) return false;
    prev = cur;
  }
  return prev[b.length] <= max;
}

function tokenScore(token, words) {
  let best = 0;
  for (const w of words) {
    if (w === token) return 3;
    if (w.startsWith(token)) best = Math.max(best, 2);
    // Türkçe ekler: "kalesinin" → "kalesi"
    else if (w.length >= 4 && token.startsWith(w)) best = Math.max(best, 2);
    else if (token.length >= 5 && best < 1 && editDistanceAtMost(token, w, token.length >= 8 ? 2 : 1)) best = 1;
  }
  return best;
}

export function rankPlaces(places, question, limit = 8) {
  const q = extractPlaceQuery(question);
  if (q.length < 2) return [];
  const core = q.replace(GENERIC_SUFFIX, '');
  const tokens = q.split(' ');
  const scored = [];
  for (const p of places) {
    let score = 0;
    if (p.names.includes(q)) score = 100;
    else if (core !== q && p.names.includes(core)) score = 90;
    // Tek harflik yazım hatası: "Ayasofia"
    else if (q.length >= 6 && p.names.some((n) => editDistanceAtMost(q, n, 1))) score = 70;
    else if (q.length >= 10 && p.names.some((n) => editDistanceAtMost(q, n, 2))) score = 40;
    else if (p.names.some((n) => n.startsWith(q))) score = 60;
    else if (q.length >= 4 && p.names.some((n) => n.includes(q))) score = 45;
    else {
      const nameWords = p.names.join(' ').split(' ');
      const allWords = p.hay.split(' ');
      let sum = 0;
      let inName = 0;
      for (const t of tokens) {
        const n = tokenScore(t, nameWords);
        const s = n || tokenScore(t, allWords) * 0.5;
        if (!s) {
          sum = 0;
          break;
        }
        if (n) inName += 1;
        sum += s;
      }
      if (sum) score = (sum / tokens.length) * 8 + (inName / tokens.length) * 14;
    }
    if (score) {
      // Fotoğrafı olan ve adı kısa kayıtlar genellikle aranan asıl yerdir
      scored.push({ place: p, score: score + (p.vec >= 0 ? 2 : 0) + (p.region.includes('Türkiye') ? 3 : 0) - Math.min(4, p.names[0].length / 20) });
    }
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((s) => s.place);
}

export async function searchLocalPlaces(question, limit = 8) {
  const { places } = await loadPlaces();
  return rankPlaces(places, question, limit);
}

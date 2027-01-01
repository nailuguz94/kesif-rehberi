// Türkiye'deki tarihi yerler veri tabanı ve arama.
// data/places.json: Vikipedi'de sayfası olan yerler → [ad, açıklama, enlem, boylam, bölge, eş adlar]
// data/sites.json: az bilinen yerler → [ad, tür, enlem×1e5, boylam×1e5, il, ilçe, eş ad, başlangıç yılı, bitiş yılı]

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

// Adın son sözcüğünden türü çıkarır: "Cenevizliler Köprüsü" → "tarihi köprü"
const KIND_BY_NAME = [
  [/camii?$|mescidi?$/, 'tarihi cami veya mescit'],
  [/turbesi?$|kumbeti?$|kumbet$/, 'tarihi türbe'],
  [/kilisesi?$|sapeli?$|bazilikasi$|katedrali$/, 'tarihi kilise'],
  [/manastiri?$/, 'tarihi manastır'],
  [/sinagogu?$/, 'tarihi sinagog'],
  [/kopru(su)?$/, 'tarihi köprü'],
  [/kale(si)?$|hisari?$/, 'tarihi kale'],
  [/hamami?$/, 'tarihi hamam'],
  [/medresesi?$/, 'tarihi medrese'],
  [/hani?$|kervansarayi?$/, 'tarihi han veya kervansaray'],
  [/hoyu(k|gu)$|tepe(si)?$/, 'höyük veya arkeolojik yerleşim'],
  [/tumulusu?$/, 'tümülüs'],
  [/kulesi?$/, 'tarihi kule'],
  [/cesmesi?$/, 'tarihi çeşme'],
  [/tiyatrosu$/, 'antik tiyatro'],
  [/tapinagi?$/, 'antik tapınak'],
  [/kemeri?$/, 'tarihi kemer'],
  [/muzesi?$/, 'müze'],
  [/sarayi?$|kosku?$|kasri?$|konagi?$/, 'tarihi köşk, konak veya saray'],
  [/gari?$|istasyonu$/, 'tarihi istasyon']
];
const KIND_BY_TYPE = {
  historic_building: 'tarihi yapı',
  archaeological_site: 'arkeolojik alan',
  ruins: 'tarihi kalıntı',
  ancient_city: 'antik kent',
  museum: 'müze'
};

const yearText = (y) => (y < 0 ? `MÖ ${-y}` : `MS ${y}`);

function siteToRow(row, db) {
  const [title, type, lat, lon, prov, dist, alias, start, end] = row;
  const province = db.provinces[prov];
  const district = dist >= 0 ? db.districts[dist] : '';
  const base = foldText(title.replace(/\s*\(.*$|,.*$/, ''));
  const typeName = db.types[type];
  const byName = typeName === 'ancient_city' ? null : KIND_BY_NAME.find(([re]) => re.test(base));
  const kind = byName ? byName[1] : KIND_BY_TYPE[typeName];
  const where = district && !district.endsWith(' Merkez')
    ? `${province} ili, ${district} ilçesinde`
    : `${province} ili merkezinde`;
  const years = Number.isFinite(start) && Number.isFinite(end)
    ? ` Yaklaşık ${yearText(start)} – ${yearText(end)} arasında kullanıldığı biliniyor.`
    : '';
  const region = [district.replace(/ Merkez$/, ''), province, 'Türkiye'].filter((x, i, a) => x && a.indexOf(x) === i).join(', ');
  return { title, desc: `${where} bulunan ${kind}.${years}`, lat: lat / 1e5, lon: lon / 1e5, region, province, aliases: alias ? [alias] : [], site: true };
}

const fetchJson = (name) =>
  fetch(new URL(`../data/${name}`, import.meta.url)).then((r) => {
    if (!r.ok) throw new Error(`${name} ${r.status}`);
    return r.json();
  });

export function loadPlaces() {
  if (!placesPromise) {
    placesPromise = Promise.all([fetchJson('places.json'), fetchJson('sites.json')])
      .then(([rows, db]) => {
        const all = [
          ...rows.map(([title, desc, lat, lon, region, aliases]) => ({
            title, desc, lat, lon, region, aliases, site: false,
            province: region.split(', ').filter((x) => x !== 'Türkiye').pop() || ''
          })),
          ...db.rows.map((row) => siteToRow(row, db))
        ];
        const places = all.map((p, idx) => {
          const names = [p.title, ...p.aliases].map(foldText);
          return { ...p, idx, names, nameWords: names.join(' ').split(' '), allWords: foldText(`${p.desc} ${p.region}`).split(' ') };
        });
        const byName = new Map();
        // Asıl adlar eş adlardan önceliklidir
        for (const p of places) if (!byName.has(p.names[0])) byName.set(p.names[0], p);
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

export async function listProvinces() {
  const { places } = await loadPlaces();
  return [...new Set(places.filter((p) => p.site).map((p) => p.province))].sort((a, b) => a.localeCompare(b, 'tr'));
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
      let sum = 0;
      let inName = 0;
      for (const t of tokens) {
        const n = tokenScore(t, p.nameWords);
        const s = n || tokenScore(t, p.allWords) * 0.5;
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
      // Vikipedi'de sayfası olan ve adı kısa kayıtlar genellikle aranan asıl yerdir
      scored.push({ place: p, score: score + (p.site ? 0 : 12) + (p.desc.length > 60 ? 1 : 0) - Math.min(4, p.names[0].length / 20) });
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

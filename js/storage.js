const DB_NAME = 'kesif_rehberi_db';
const DB_VERSION = 1;
const SESSION_KEY = 'kesif_current_account_id';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('accounts')) {
        const accountStore = db.createObjectStore('accounts', { keyPath: 'id' });
        accountStore.createIndex('gmail', 'gmail', { unique: false });
        accountStore.createIndex('phone', 'phone', { unique: false });
      }
      if (!db.objectStoreNames.contains('places')) {
        const placeStore = db.createObjectStore('places', { keyPath: 'id' });
        placeStore.createIndex('accountId', 'accountId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txPromise(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export function generateId(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export async function hashPassword(password) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`kesif_salt_v1:${password}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash for environments without subtle crypto
  let hash = 5381;
  for (let i = 0; i < password.length; i += 1) {
    hash = (hash * 33) ^ password.charCodeAt(i);
  }
  return `fb_${(hash >>> 0).toString(16)}`;
}

export function validatePasswordRules(password) {
  const hasUpper = /[A-ZÇĞİÖŞÜ]/.test(password);
  const hasLower = /[a-zçğıöşü]/.test(password);
  const hasSpecial = /[^A-Za-z0-9ÇĞİÖŞÜçğıöşü\s]/.test(password);
  const hasMinLen = password.length >= 6;
  return {
    hasUpper,
    hasLower,
    hasSpecial,
    hasMinLen,
    isValid: hasUpper && hasLower && hasSpecial && hasMinLen
  };
}

export function normalizePhone(phone) {
  return (phone || '').replace(/[^\d+]/g, '').trim();
}

export function normalizeGmail(gmail) {
  return (gmail || '').trim().toLowerCase();
}

export function isValidGmail(gmail) {
  const clean = normalizeGmail(gmail);
  return /^[^\s@]+@(gmail\.com|googlemail\.com|[^\s@]+\.[^\s@]+)$/i.test(clean);
}

export function isValidPhone(phone) {
  const digits = (phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

export async function getAllAccounts() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accounts', 'readonly');
    const req = tx.objectStore('accounts').getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function getAccountById(id) {
  if (!id) return null;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accounts', 'readonly');
    const req = tx.objectStore('accounts').get(id);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function getCurrentAccount() {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  const acc = await getAccountById(id);
  if (!acc) {
    localStorage.removeItem(SESSION_KEY);
    return null;
  }
  return acc;
}

export function setCurrentAccountId(id) {
  if (id) {
    localStorage.setItem(SESSION_KEY, id);
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

export async function registerAccount({ method, contactValue, displayName, password }) {
  const accounts = await getAllAccounts();
  const cleanGmail = method === 'gmail' ? normalizeGmail(contactValue) : '';
  const cleanPhone = method === 'phone' ? normalizePhone(contactValue) : '';

  if (method === 'gmail') {
    if (!isValidGmail(cleanGmail)) {
      throw new Error('Lütfen geçerli bir Gmail adresi girin (ör. adiniz@gmail.com).');
    }
    if (accounts.some((a) => a.gmail && normalizeGmail(a.gmail) === cleanGmail)) {
      throw new Error('Bu Gmail adresi ile kayıtlı bir hesap zaten var.');
    }
  } else if (method === 'phone') {
    if (!isValidPhone(cleanPhone)) {
      throw new Error('Lütfen geçerli bir telefon numarası girin (en az 10 rakam).');
    }
    if (accounts.some((a) => a.phone && normalizePhone(a.phone) === cleanPhone)) {
      throw new Error('Bu telefon numarası ile kayıtlı bir hesap zaten var.');
    }
  }

  const rules = validatePasswordRules(password);
  if (!rules.isValid) {
    throw new Error('ŞİFRENİZDE BÜYÜK HARF KÜÇÜK HARF VE ÖZEL İŞARET OLMALIDIR (en az 6 karakter).');
  }

  const defaultName =
    (displayName || '').trim() ||
    (method === 'gmail' ? cleanGmail.split('@')[0] : `Gezgin ${cleanPhone.slice(-4)}`);

  const passwordHash = await hashPassword(password);
  const newAccount = {
    id: generateId('acc'),
    displayName: defaultName,
    gmail: cleanGmail,
    phone: cleanPhone,
    passwordHash,
    createdAt: new Date().toISOString()
  };

  const db = await openDb();
  const tx = db.transaction('accounts', 'readwrite');
  tx.objectStore('accounts').put(newAccount);
  await txPromise(tx);
  setCurrentAccountId(newAccount.id);
  return newAccount;
}

export async function loginAccount({ method, contactValue, password }) {
  const accounts = await getAllAccounts();
  let matched = null;

  if (method === 'gmail') {
    const clean = normalizeGmail(contactValue);
    matched = accounts.find((a) => a.gmail && normalizeGmail(a.gmail) === clean);
  } else {
    const clean = normalizePhone(contactValue);
    matched = accounts.find((a) => a.phone && normalizePhone(a.phone) === clean);
  }

  if (!matched) {
    throw new Error(
      method === 'gmail'
        ? 'Bu Gmail adresiyle kayıtlı hesap bulunamadı.'
        : 'Bu telefon numarasıyla kayıtlı hesap bulunamadı.'
    );
  }

  const hash = await hashPassword(password);
  if (matched.passwordHash !== hash) {
    throw new Error('Girdiğiniz şifre hatalı. Lütfen tekrar deneyin.');
  }

  setCurrentAccountId(matched.id);
  return matched;
}

export async function updateAccountInfo(accountId, { displayName, gmail, phone }) {
  const accounts = await getAllAccounts();
  const current = accounts.find((a) => a.id === accountId);
  if (!current) {
    throw new Error('Hesap bulunamadı.');
  }

  const cleanName = (displayName || '').trim();
  if (!cleanName) {
    throw new Error('Hesap adı boş bırakılamaz.');
  }

  const cleanGmail = gmail ? normalizeGmail(gmail) : '';
  const cleanPhone = phone ? normalizePhone(phone) : '';

  if (!cleanGmail && !cleanPhone) {
    throw new Error('En az bir Gmail adresi veya telefon numarası kayıtlı olmalıdır.');
  }

  if (cleanGmail && !isValidGmail(cleanGmail)) {
    throw new Error('Lütfen geçerli bir Gmail adresi girin.');
  }
  if (cleanPhone && !isValidPhone(cleanPhone)) {
    throw new Error('Lütfen geçerli bir telefon numarası girin (en az 10 rakam).');
  }

  if (
    cleanGmail &&
    accounts.some((a) => a.id !== accountId && a.gmail && normalizeGmail(a.gmail) === cleanGmail)
  ) {
    throw new Error('Bu Gmail adresi başka bir hesapta kullanılıyor.');
  }
  if (
    cleanPhone &&
    accounts.some((a) => a.id !== accountId && a.phone && normalizePhone(a.phone) === cleanPhone)
  ) {
    throw new Error('Bu telefon numarası başka bir hesapta kullanılıyor.');
  }

  const updated = {
    ...current,
    displayName: cleanName,
    gmail: cleanGmail,
    phone: cleanPhone,
    updatedAt: new Date().toISOString()
  };

  const db = await openDb();
  const tx = db.transaction('accounts', 'readwrite');
  tx.objectStore('accounts').put(updated);
  await txPromise(tx);
  return updated;
}

export async function findAccountByContact(method, contactValue) {
  const accounts = await getAllAccounts();
  let matched = null;
  if (method === 'gmail') {
    const clean = normalizeGmail(contactValue);
    if (!isValidGmail(clean)) {
      throw new Error('Lütfen geçerli bir Gmail adresi girin.');
    }
    matched = accounts.find((a) => a.gmail && normalizeGmail(a.gmail) === clean);
    if (!matched) {
      throw new Error('Bu Gmail adresiyle kayıtlı hesap bulunamadı.');
    }
  } else {
    const clean = normalizePhone(contactValue);
    if (!isValidPhone(clean)) {
      throw new Error('Lütfen geçerli bir telefon numarası girin (en az 10 rakam).');
    }
    matched = accounts.find((a) => a.phone && normalizePhone(a.phone) === clean);
    if (!matched) {
      throw new Error('Bu telefon numarasıyla kayıtlı hesap bulunamadı.');
    }
  }
  return matched;
}

export async function changeAccountPassword(accountId, oldPassword, newPassword) {
  const current = await getAccountById(accountId);
  if (!current) {
    throw new Error('Hesap bulunamadı.');
  }
  const oldHash = await hashPassword(oldPassword || '');
  if (current.passwordHash !== oldHash) {
    throw new Error('Eski şifreniz hatalı. Lütfen kontrol edin.');
  }
  const rules = validatePasswordRules(newPassword);
  if (!rules.isValid) {
    throw new Error('ŞİFRENİZDE BÜYÜK HARF KÜÇÜK HARF VE ÖZEL İŞARET OLMALIDIR (en az 6 karakter).');
  }
  const newHash = await hashPassword(newPassword);
  const updated = {
    ...current,
    passwordHash: newHash,
    updatedAt: new Date().toISOString()
  };
  const db = await openDb();
  const tx = db.transaction('accounts', 'readwrite');
  tx.objectStore('accounts').put(updated);
  await txPromise(tx);
  return updated;
}

export async function resetAccountPassword(accountId, newPassword) {
  const current = await getAccountById(accountId);
  if (!current) {
    throw new Error('Hesap bulunamadı.');
  }
  const rules = validatePasswordRules(newPassword);
  if (!rules.isValid) {
    throw new Error('ŞİFRENİZDE BÜYÜK HARF KÜÇÜK HARF VE ÖZEL İŞARET OLMALIDIR (en az 6 karakter).');
  }
  const newHash = await hashPassword(newPassword);
  const updated = {
    ...current,
    passwordHash: newHash,
    updatedAt: new Date().toISOString()
  };
  const db = await openDb();
  const tx = db.transaction('accounts', 'readwrite');
  tx.objectStore('accounts').put(updated);
  await txPromise(tx);
  setCurrentAccountId(updated.id);
  return updated;
}

export async function deleteAccountAndData(accountId) {
  const db = await openDb();
  const places = await getPlacesForAccount(accountId);
  const tx = db.transaction(['accounts', 'places'], 'readwrite');
  tx.objectStore('accounts').delete(accountId);
  const placeStore = tx.objectStore('places');
  for (const place of places) {
    placeStore.delete(place.id);
  }
  await txPromise(tx);
  setCurrentAccountId(null);
}

export async function savePlace(place) {
  const db = await openDb();
  const record = {
    id: place.id || generateId('place'),
    capturedAt: place.capturedAt || new Date().toISOString(),
    ...place
  };
  const tx = db.transaction('places', 'readwrite');
  tx.objectStore('places').put(record);
  await txPromise(tx);
  return record;
}

export async function getPlacesForAccount(accountId) {
  if (!accountId) return [];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('places', 'readonly');
    const index = tx.objectStore('places').index('accountId');
    const req = index.getAll(accountId);
    req.onsuccess = () => {
      const items = (req.result || []).sort(
        (a, b) => new Date(b.capturedAt).getTime() - new Date(a.capturedAt).getTime()
      );
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deletePlaceById(placeId) {
  const db = await openDb();
  const tx = db.transaction('places', 'readwrite');
  tx.objectStore('places').delete(placeId);
  await txPromise(tx);
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildDownloadableAlbumHtml(account, places) {
  const cardsHtml = places
    .map((place) => {
      const dateStr = new Date(place.capturedAt).toLocaleString('tr-TR');
      const highlightsHtml = (place.highlights || [])
        .map((item) => `<li>${escapeHtml(item)}</li>`)
        .join('');
      return `
        <article class="card">
          <img src="${place.imageDataUrl}" alt="${escapeHtml(place.placeName)}" />
          <div class="body">
            <span class="badge">${escapeHtml(place.category)}</span>
            <h2>${escapeHtml(place.placeName)}</h2>
            <p class="meta">${escapeHtml(place.locationLabel)} • ${escapeHtml(dateStr)}</p>
            <p>${escapeHtml(place.summary)}</p>
            <h3>Tarihçe ve Özellikler</h3>
            <p>${escapeHtml(place.historyText)}</p>
            ${highlightsHtml ? `<h3>Öne Çıkanlar</h3><ul>${highlightsHtml}</ul>` : ''}
            <p><strong>Ziyaret İpucu:</strong> ${escapeHtml(place.visitTip)}</p>
            <p><strong>En İyi Zaman:</strong> ${escapeHtml(place.bestTime)}</p>
            <p><strong>İlginç Bilgi:</strong> ${escapeHtml(place.funFact)}</p>
          </div>
        </article>
      `;
    })
    .join('\n');

  return `<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Keşif Rehberi - ${escapeHtml(account.displayName)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #faf7f2; color: #1d2a27; margin: 0; padding: 24px; }
    .wrap { max-width: 860px; margin: 0 auto; }
    header { background: #1f4e46; color: #fff; padding: 24px; border-radius: 20px; margin-bottom: 24px; }
    h1 { margin: 0 0 8px; font-size: 28px; }
    .card { background: #fff; border-radius: 20px; overflow: hidden; box-shadow: 0 8px 24px rgba(0,0,0,0.08); margin-bottom: 24px; }
    .card img { width: 100%; max-height: 440px; object-fit: cover; display: block; }
    .body { padding: 24px; line-height: 1.6; }
    .badge { display: inline-block; background: #f2e4d8; color: #9c4a1a; font-weight: 700; padding: 6px 12px; border-radius: 999px; font-size: 13px; }
    .meta { color: #5b6b66; font-size: 14px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <h1>Keşif Rehberi Albümüm</h1>
      <p>Hesap: ${escapeHtml(account.displayName)} • Kayıtlı Yer Sayısı: ${places.length}</p>
    </header>
    ${cardsHtml || '<p>Henüz kaydedilmiş yer bulunmuyor.</p>'}
  </div>
</body>
</html>`;
}

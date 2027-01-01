import {
  buildDownloadableAlbumHtml,
  changeAccountPassword,
  deleteAccountAndData,
  deletePlaceById,
  findAccountByContact,
  getAllAccounts,
  getCurrentAccount,
  getPlacesForAccount,
  loginAccount,
  registerAccount,
  resetAccountPassword,
  savePlace,
  setCurrentAccountId,
  updateAccountInfo,
  validatePasswordRules
} from './storage.js';
import {
  analyzePhotoAutomatically,
  buildVerifiedPlaceFromTitle,
  checkPlaceAgainstFix,
  formatDistance,
  getGeminiApiKey,
  buildExtraDetails,
  getPlaceDetailContent,
  needsExtraDetails,
  textToBlocks,
  searchWikipediaPlaces,
  setGeminiApiKey,
  suggestPlacesInProvince
} from './analyzer.js';
import { EXTRAS_VERSION } from './extras.js';
import { extractPlaceQuery, listProvinces, loadPlaces, searchLocalPlaces } from './places.js';

const VALID_SPEECH_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
function loadSavedSpeechRate() {
  try {
    const val = Number(localStorage.getItem('kesif_speech_rate'));
    return VALID_SPEECH_RATES.includes(val) ? val : 1;
  } catch {
    return 1;
  }
}

  const stateInitialRate = loadSavedSpeechRate();

const state = {
  account: null,
  places: [],
  activeView: 'home',
  previousView: 'home',
  selectedPlace: null,
  detailMode: 'normal',
  loginMethod: null,
  registerMethod: null,
  forgotMethod: null,
  pendingResetAccount: null,
  authFromSettings: false,
  prevAccountSnapshot: null,
  cameraStream: null,
  facingMode: 'environment',
  speechActive: false,
  speechSessionId: 0,
  speechAudio: null,
  speechAudioUrl: null,
  speechAbortController: null,
  currentUtterance: null,
  speechRate: stateInitialRate,
  speechMode: null,
  speechChunks: [],
  speechChunkIdx: 0,
  speechVoices: [],
  serverTtsAvailable: true
};

const el = {
  toast: document.getElementById('toast'),
  analyzingOverlay: document.getElementById('analyzing-overlay'),
  analyzingStatus: document.getElementById('analyzing-status'),
  modalBackdrop: document.getElementById('modal-backdrop'),
  modalTitle: document.getElementById('modal-title'),
  modalMessage: document.getElementById('modal-message'),
  modalExtra: document.getElementById('modal-extra'),
  modalActions: document.getElementById('modal-actions'),

  viewWelcome: document.getElementById('view-welcome'),
  viewLogin: document.getElementById('view-login'),
  viewRegister: document.getElementById('view-register'),
  viewForgot: document.getElementById('view-forgot'),
  viewResetPassword: document.getElementById('view-reset-password'),
  mainShell: document.getElementById('main-shell'),

  welcomeBackRow: document.getElementById('welcome-back-row'),
  btnWelcomeBack: document.getElementById('btn-welcome-back'),
  btnGoRegister: document.getElementById('btn-go-register'),
  btnGoLogin: document.getElementById('btn-go-login'),
  btnGoForgot: document.getElementById('btn-go-forgot'),

  btnLoginBack: document.getElementById('btn-login-back'),
  btnLoginPickGmail: document.getElementById('btn-login-pick-gmail'),
  btnLoginPickPhone: document.getElementById('btn-login-pick-phone'),
  formLogin: document.getElementById('form-login'),
  loginContactLabel: document.getElementById('login-contact-label'),
  loginContactInput: document.getElementById('login-contact-input'),
  loginPasswordInput: document.getElementById('login-password-input'),
  loginError: document.getElementById('login-error'),

  btnRegisterBack: document.getElementById('btn-register-back'),
  btnRegPickPhone: document.getElementById('btn-reg-pick-phone'),
  btnRegPickGmail: document.getElementById('btn-reg-pick-gmail'),
  formRegister: document.getElementById('form-register'),
  regNameInput: document.getElementById('reg-name-input'),
  regContactLabel: document.getElementById('reg-contact-label'),
  regContactInput: document.getElementById('reg-contact-input'),
  regPasswordInput: document.getElementById('reg-password-input'),
  regPasswordConfirm: document.getElementById('reg-password-confirm'),
  registerError: document.getElementById('register-error'),
  ruleUpper: document.getElementById('rule-upper'),
  ruleLower: document.getElementById('rule-lower'),
  ruleSpecial: document.getElementById('rule-special'),
  ruleLen: document.getElementById('rule-len'),
  ruleMatch: document.getElementById('rule-match'),

  btnForgotBack: document.getElementById('btn-forgot-back'),
  btnForgotPickGmail: document.getElementById('btn-forgot-pick-gmail'),
  btnForgotPickPhone: document.getElementById('btn-forgot-pick-phone'),
  formForgot: document.getElementById('form-forgot'),
  forgotContactLabel: document.getElementById('forgot-contact-label'),
  forgotContactInput: document.getElementById('forgot-contact-input'),
  forgotError: document.getElementById('forgot-error'),
  forgotMessageBox: document.getElementById('forgot-message-box'),
  forgotInboxBadge: document.getElementById('forgot-inbox-badge'),
  forgotInboxRecipient: document.getElementById('forgot-inbox-recipient'),
  linkOpenReset: document.getElementById('link-open-reset'),

  btnResetBack: document.getElementById('btn-reset-back'),
  resetAccountInfo: document.getElementById('reset-account-info'),
  formResetPassword: document.getElementById('form-reset-password'),
  resetPasswordInput: document.getElementById('reset-password-input'),
  resetPasswordConfirm: document.getElementById('reset-password-confirm'),
  resetError: document.getElementById('reset-error'),
  resetRuleUpper: document.getElementById('reset-rule-upper'),
  resetRuleLower: document.getElementById('reset-rule-lower'),
  resetRuleSpecial: document.getElementById('reset-rule-special'),
  resetRuleLen: document.getElementById('reset-rule-len'),
  resetRuleMatch: document.getElementById('reset-rule-match'),

  topbarUsername: document.getElementById('topbar-username'),
  btnTopbarSettings: document.getElementById('btn-topbar-settings'),

  viewHome: document.getElementById('view-home'),
  viewCamera: document.getElementById('view-camera'),
  viewHistory: document.getElementById('view-history'),
  viewDetail: document.getElementById('view-detail'),
  viewSettings: document.getElementById('view-settings'),
  viewFeedback: document.getElementById('view-feedback'),
  formFeedback: document.getElementById('form-feedback'),
  feedbackText: document.getElementById('feedback-text'),
  feedbackStatus: document.getElementById('feedback-status'),
  btnFeedbackSend: document.getElementById('btn-feedback-send'),
  btnFeedbackBack: document.getElementById('btn-feedback-back'),
  btnHomeFeedback: document.getElementById('btn-home-feedback'),
  btnSettingsFeedback: document.getElementById('btn-settings-feedback'),
  detailProvinceBox: document.getElementById('detail-province-box'),
  detailProvinceSelect: document.getElementById('detail-province-select'),
  detailProvinceResults: document.getElementById('detail-province-results'),

  homeGreeting: document.getElementById('home-greeting'),
  homeHistoryCount: document.getElementById('home-history-count'),
  btnOpenCamera: document.getElementById('btn-open-camera'),
  btnPickGallery: document.getElementById('btn-pick-gallery'),
  btnHomeGoHistory: document.getElementById('btn-home-go-history'),
  formPlaceSearch: document.getElementById('form-place-search'),
  placeSearchInput: document.getElementById('place-search-input'),
  placeSearchHint: document.getElementById('place-search-hint'),
  placeSearchResults: document.getElementById('place-search-results'),
  detailPhotoWrap: document.querySelector('.detail-photo-wrap'),
  detailCorrectionBox: document.getElementById('detail-correction-box'),
  detailActions: document.querySelector('.detail-actions'),
  inputGalleryFile: document.getElementById('input-gallery-file'),
  inputNativeCamera: document.getElementById('input-native-camera'),

  btnCameraBack: document.getElementById('btn-camera-back'),
  cameraVideo: document.getElementById('camera-video'),
  cameraFallbackBox: document.getElementById('camera-fallback-box'),
  cameraFallbackMsg: document.getElementById('camera-fallback-msg'),
  btnCameraNativeFallback: document.getElementById('btn-camera-native-fallback'),
  btnCameraGalleryFallback: document.getElementById('btn-camera-gallery-fallback'),
  btnCameraSwitch: document.getElementById('btn-camera-switch'),
  btnCameraCapture: document.getElementById('btn-camera-capture'),
  btnCameraGallery: document.getElementById('btn-camera-gallery'),

  btnHistoryBack: document.getElementById('btn-history-back'),
  historySearchInput: document.getElementById('history-search-input'),
  btnClearSearch: document.getElementById('btn-clear-search'),
  historyGrid: document.getElementById('history-grid'),
  historyEmpty: document.getElementById('history-empty'),
  historyEmptyTitle: document.getElementById('history-empty-title'),
  historyEmptyDesc: document.getElementById('history-empty-desc'),

  btnDetailBack: document.getElementById('btn-detail-back'),
  btnDetailSpeak: document.getElementById('btn-detail-speak'),
  btnDetailSpeed: document.getElementById('btn-detail-speed'),
  detailSpeedPanel: document.getElementById('detail-speed-panel'),
  speedButtons: document.querySelectorAll('.speed-btn'),
  btnDetailModeSummary: document.getElementById('btn-detail-mode-summary'),
  btnDetailModeDetailed: document.getElementById('btn-detail-mode-detailed'),
  detailPhoto: document.getElementById('detail-photo'),
  detailCategory: document.getElementById('detail-category'),
  detailTitle: document.getElementById('detail-title'),
  detailMeta: document.getElementById('detail-meta'),
  detailConfidenceBox: document.getElementById('detail-confidence-box'),
  detailConfidenceText: document.getElementById('detail-confidence-text'),
  detailCandidates: document.getElementById('detail-candidates'),
  detailLocationCheck: document.getElementById('detail-location-check'),
  formDetailWikiSearch: document.getElementById('form-detail-wiki-search'),
  detailWikiInput: document.getElementById('detail-wiki-input'),
  detailWikiResults: document.getElementById('detail-wiki-results'),
  detailSummary: document.getElementById('detail-summary'),
  detailHistory: document.getElementById('detail-history'),
  detailExtendedBlock: document.getElementById('detail-extended-block'),
  detailExtendedText: document.getElementById('detail-extended-text'),
  detailHighlights: document.getElementById('detail-highlights'),
  detailVisitTip: document.getElementById('detail-visit-tip'),
  detailBestTime: document.getElementById('detail-best-time'),
  detailFunFact: document.getElementById('detail-fun-fact'),
  btnDetailDownload: document.getElementById('btn-detail-download'),
  btnDetailShare: document.getElementById('btn-detail-share'),
  btnDetailDelete: document.getElementById('btn-detail-delete'),

  btnSettingsBack: document.getElementById('btn-settings-back'),
  settingsAccountSwitcher: document.getElementById('settings-account-switcher'),
  btnSettingsAddAccount: document.getElementById('btn-settings-add-account'),
  formSettingsAccount: document.getElementById('form-settings-account'),
  formSettingsPassword: document.getElementById('form-settings-password'),
  settingsOldPassword: document.getElementById('settings-old-password'),
  settingsNewPassword: document.getElementById('settings-new-password'),
  settingsNewPasswordConfirm: document.getElementById('settings-new-password-confirm'),
  settingsPwError: document.getElementById('settings-pw-error'),
  pwRuleUpper: document.getElementById('pw-rule-upper'),
  pwRuleLower: document.getElementById('pw-rule-lower'),
  pwRuleSpecial: document.getElementById('pw-rule-special'),
  pwRuleLen: document.getElementById('pw-rule-len'),
  pwRuleMatch: document.getElementById('pw-rule-match'),
  settingsMediaCard: document.getElementById('settings-media-card'),
  settingsDangerCard: document.getElementById('settings-danger-card'),
  settingsName: document.getElementById('settings-name'),
  settingsGmail: document.getElementById('settings-gmail'),
  settingsPhone: document.getElementById('settings-phone'),
  settingsError: document.getElementById('settings-error'),
  btnSettingsDownloadAll: document.getElementById('btn-settings-download-all'),
  btnSettingsShareAll: document.getElementById('btn-settings-share-all'),
  formSettingsAi: document.getElementById('form-settings-ai'),
  settingsGeminiKey: document.getElementById('settings-gemini-key'),
  btnSettingsClearAi: document.getElementById('btn-settings-clear-ai'),
  btnSettingsLogout: document.getElementById('btn-settings-logout'),
  btnSettingsDeleteAccount: document.getElementById('btn-settings-delete-account'),

  navItems: document.querySelectorAll('.nav-item')
};

let toastTimer = null;
function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toast.classList.add('hidden');
  }, 3200);
}

function formatSpeedLabel(rate) {
  const num = Number(rate);
  if (num === 1 || num === 2) return `${num}x`;
  return `${num.toFixed(2).replace('.', ',')}x`;
}

function updateSpeechSpeedUi() {
  const label = formatSpeedLabel(state.speechRate);
  if (el.btnDetailSpeed) {
    el.btnDetailSpeed.textContent = `⚡ Hız: ${label}`;
  }
  el.speedButtons.forEach((btn) => {
    const r = Number(btn.getAttribute('data-rate'));
    btn.classList.toggle('active', r === state.speechRate);
  });
}

function stopSpeech() {
  state.speechSessionId += 1;
  if ('speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
  state.currentUtterance = null;
  if (state.speechAbortController) {
    state.speechAbortController.abort();
    state.speechAbortController = null;
  }
  if (state.speechAudio) {
    try {
      state.speechAudio.pause();
      state.speechAudio.src = '';
    } catch {
      // ignore
    }
    state.speechAudio = null;
  }
  if (state.speechAudioUrl) {
    URL.revokeObjectURL(state.speechAudioUrl);
    state.speechAudioUrl = null;
  }
  state.speechActive = false;
  state.speechMode = null;
  state.speechChunks = [];
  state.speechChunkIdx = 0;
  el.btnDetailSpeak.textContent = '🔊 Bilgileri Sesli Oku';
  if (el.btnDetailSpeed) {
    el.btnDetailSpeed.classList.add('hidden');
    el.btnDetailSpeed.setAttribute('aria-expanded', 'false');
  }
  if (el.detailSpeedPanel) {
    el.detailSpeedPanel.classList.add('hidden');
  }
}

function splitSpeechChunks(text, maxLen = 220) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const sentences = clean.split(/(?<=[.!?])\s+/);
  const chunks = [];
  let current = '';

  for (const s of sentences) {
    if (!s) continue;
    if (s.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const parts = s.split(/,\s+/);
      let sub = '';
      for (const p of parts) {
        if (sub && sub.length + p.length + 2 > maxLen) {
          chunks.push(sub);
          sub = p;
        } else {
          sub = sub ? `${sub}, ${p}` : p;
        }
      }
      if (sub) chunks.push(sub);
    } else if (current && current.length + s.length + 1 > maxLen) {
      chunks.push(current);
      current = s;
    } else {
      current = current ? `${current} ${s}` : s;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

async function fetchTtsAudioBlob(text, signal) {
  const res = await fetch('/api/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
    signal
  });
  if (!res.ok) {
    throw new Error('TTS sunucu yanıtı başarısız');
  }
  return await res.blob();
}

async function speakViaServerTts(chunks, sessionId) {
  state.speechMode = 'server';
  let nextPromise = fetchTtsAudioBlob(chunks[0], state.speechAbortController?.signal);
  for (let i = 0; i < chunks.length; i += 1) {
    if (sessionId !== state.speechSessionId) return;
    state.speechChunkIdx = i;
    const blob = await nextPromise;
    if (sessionId !== state.speechSessionId) return;

    if (i + 1 < chunks.length) {
      nextPromise = fetchTtsAudioBlob(chunks[i + 1], state.speechAbortController?.signal).catch(
        () => null
      );
    }

    const url = URL.createObjectURL(blob);
    state.speechAudioUrl = url;
    await new Promise((resolve, reject) => {
      if (sessionId !== state.speechSessionId) {
        resolve();
        return;
      }
      const audio = new Audio(url);
      audio.preservesPitch = true;
      audio.playbackRate = state.speechRate;
      state.speechAudio = audio;
      audio.onended = () => resolve();
      audio.onerror = () => reject(new Error('Ses dosyası çalınamadı.'));
      audio.play().catch(reject);
    });
    if (state.speechAudioUrl === url) {
      URL.revokeObjectURL(url);
      state.speechAudioUrl = null;
    }
    state.speechAudio = null;
  }
}

async function getBrowserVoicesAsync(timeoutMs = 450) {
  if (!('speechSynthesis' in window)) return [];
  const existing = window.speechSynthesis.getVoices();
  if (existing && existing.length > 0) return existing;
  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener('voiceschanged', finish);
      resolve(window.speechSynthesis.getVoices() || []);
    };
    window.speechSynthesis.addEventListener('voiceschanged', finish);
    setTimeout(finish, timeoutMs);
  });
}

function speakViaWebSpeech(chunks, voices, sessionId, startIdx = 0) {
  state.speechMode = 'webspeech';
  state.speechVoices = voices;
  return new Promise((resolve, reject) => {
    if (!('speechSynthesis' in window)) {
      reject(new Error('Web Speech desteklenmiyor'));
      return;
    }
    const trVoice = voices.find((v) => v.lang && v.lang.toLowerCase().startsWith('tr'));
    let idx = startIdx;

    const speakNext = () => {
      if (sessionId !== state.speechSessionId) {
        resolve();
        return;
      }
      if (idx >= chunks.length) {
        resolve();
        return;
      }
      state.speechChunkIdx = idx;
      const utter = new SpeechSynthesisUtterance(chunks[idx]);
      state.currentUtterance = utter;
      if (trVoice) utter.voice = trVoice;
      utter.lang = 'tr-TR';
      utter.rate = state.speechRate;

      let started = false;
      const startedAt = Date.now();
      const watchdog = setTimeout(() => {
        if (!started && sessionId === state.speechSessionId) {
          try {
            window.speechSynthesis.cancel();
          } catch {
            // ignore
          }
          reject(new Error('Tarayıcı ses motoru yanıt vermedi'));
        }
      }, 1300);

      utter.onstart = () => {
        started = true;
        clearTimeout(watchdog);
      };
      utter.onend = () => {
        clearTimeout(watchdog);
        if (sessionId !== state.speechSessionId) {
          resolve();
          return;
        }
        const elapsed = Date.now() - startedAt;
        if (chunks[idx].length > 25 && elapsed < 200) {
          reject(new Error('Tarayıcı ses motoru ses üretmeden sonlandı'));
          return;
        }
        idx += 1;
        speakNext();
      };
      utter.onerror = (ev) => {
        clearTimeout(watchdog);
        if (sessionId !== state.speechSessionId || ev?.error === 'interrupted' || ev?.error === 'canceled') {
          resolve();
          return;
        }
        reject(new Error(ev?.error || 'Ses sentezi hatası'));
      };

      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utter);
      } catch (err) {
        clearTimeout(watchdog);
        reject(err);
      }
    };

    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
        setTimeout(speakNext, 70);
      } else {
        speakNext();
      }
    } catch (err) {
      reject(err);
    }
  });
}

function stopCamera() {
  if (state.cameraStream) {
    state.cameraStream.getTracks().forEach((track) => track.stop());
    state.cameraStream = null;
  }
  el.cameraVideo.srcObject = null;
}

function showAuthView(name) {
  stopCamera();
  stopSpeech();
  el.mainShell.classList.add('hidden');
  el.welcomeBackRow.classList.toggle('hidden', !state.authFromSettings);
  el.viewWelcome.classList.toggle('hidden', name !== 'welcome');
  el.viewLogin.classList.toggle('hidden', name !== 'login');
  el.viewRegister.classList.toggle('hidden', name !== 'register');
  el.viewForgot.classList.toggle('hidden', name !== 'forgot');
  el.viewResetPassword.classList.toggle('hidden', name !== 'reset');
}

function showMainView(viewName) {
  if (state.activeView === 'camera' && viewName !== 'camera') {
    stopCamera();
  }
  if (state.activeView === 'detail' && viewName !== 'detail') {
    stopSpeech();
  }

  if (viewName !== state.activeView && state.activeView !== 'camera') {
    state.previousView = state.activeView;
  }
  state.activeView = viewName;

  el.viewWelcome.classList.add('hidden');
  el.viewLogin.classList.add('hidden');
  el.viewRegister.classList.add('hidden');
  el.viewForgot.classList.add('hidden');
  el.viewResetPassword.classList.add('hidden');
  el.mainShell.classList.remove('hidden');

  el.viewHome.classList.toggle('hidden', viewName !== 'home');
  el.viewCamera.classList.toggle('hidden', viewName !== 'camera');
  el.viewHistory.classList.toggle('hidden', viewName !== 'history');
  el.viewDetail.classList.toggle('hidden', viewName !== 'detail');
  el.viewSettings.classList.toggle('hidden', viewName !== 'settings');
  el.viewFeedback.classList.toggle('hidden', viewName !== 'feedback');

  el.navItems.forEach((item) => {
    const target = item.getAttribute('data-view');
    const isActive =
      target === viewName ||
      (viewName === 'camera' && target === 'home') ||
      (viewName === 'detail' && target === state.previousView);
    item.classList.toggle('active', isActive);
  });

  if (viewName === 'home') {
    renderHome();
  } else if (viewName === 'history') {
    renderHistory();
  } else if (viewName === 'settings') {
    renderSettings();
  }
  window.scrollTo(0, 0);
}

function renderAccountHeader() {
  el.topbarUsername.textContent = state.account ? state.account.displayName : 'Hesap seçili değil';
}

function renderHome() {
  if (!state.account) return;
  el.homeGreeting.textContent = `Merhaba, ${state.account.displayName}!`;
  const count = state.places.length;
  el.homeHistoryCount.textContent =
    count === 0
      ? 'Henüz kaydedilmiş fotoğraf yok.'
      : `Bu hesapta toplam ${count} keşif kaydedildi.`;
}

function turkishLower(text) {
  return String(text || '').toLocaleLowerCase('tr-TR');
}

function renderHistory() {
  const query = turkishLower(el.historySearchInput.value.trim());
  el.btnClearSearch.classList.toggle('hidden', query.length === 0);

  const filtered = query
    ? state.places.filter((p) => {
        const hay = turkishLower(`${p.placeName} ${p.category} ${p.locationLabel}`);
        return hay.includes(query);
      })
    : state.places;

  el.historyGrid.innerHTML = '';

  if (filtered.length === 0) {
    el.historyEmpty.classList.remove('hidden');
    if (state.places.length > 0 && query) {
      el.historyEmptyTitle.textContent = 'Aramanızla eşleşen yer bulunamadı';
      el.historyEmptyDesc.textContent = `"${el.historySearchInput.value.trim()}" için kayıtlı fotoğraf yok. Farklı bir kelime deneyin.`;
    } else {
      el.historyEmptyTitle.textContent = 'Henüz kaydedilmiş yer yok';
      el.historyEmptyDesc.textContent =
        'Ana sayfadan “Fotoğraf Çek” veya “Galeriden Seç” tuşuna basarak ilk keşfinizi kaydedebilirsiniz.';
    }
    return;
  }

  el.historyEmpty.classList.add('hidden');
  for (const place of filtered) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'history-card';
    card.addEventListener('click', () => openPlaceDetail(place, 'history'));

    const img = document.createElement('img');
    img.src = place.imageDataUrl;
    img.alt = place.placeName;

    const body = document.createElement('div');
    body.className = 'history-card-body';

    const cat = document.createElement('span');
    cat.className = 'history-card-cat';
    cat.textContent = place.category;

    const title = document.createElement('h3');
    title.className = 'history-card-title';
    title.textContent = place.placeName;

    const meta = document.createElement('span');
    meta.className = 'history-card-meta';
    const dateStr = new Date(place.capturedAt).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    meta.textContent = `${place.locationLabel} • ${dateStr}`;

    body.append(cat, title, meta);
    card.append(img, body);
    el.historyGrid.appendChild(card);
  }
}

function renderExtraText(text) {
  el.detailExtendedText.textContent = '';
  textToBlocks(text).forEach(({ title, body }, i) => {
    if (i > 0) el.detailExtendedText.append('\n\n');
    if (title) {
      const heading = document.createElement('strong');
      heading.textContent = title;
      el.detailExtendedText.append(heading, '\n');
    }
    el.detailExtendedText.append(body);
  });
}

function renderPlaceDetailContent() {
  const place = state.selectedPlace;
  if (!place) return;
  const content = getPlaceDetailContent(place, state.detailMode);

  el.btnDetailModeSummary.classList.toggle('active', state.detailMode === 'summary');
  el.btnDetailModeDetailed.classList.toggle('active', state.detailMode === 'detailed');

  el.detailSummary.textContent = content.summaryText;
  el.detailHistory.textContent = content.historyText;

  if (content.extraText) {
    renderExtraText(content.extraText);
    el.detailExtendedBlock.classList.remove('hidden');
  } else {
    el.detailExtendedText.textContent = '';
    el.detailExtendedBlock.classList.add('hidden');
  }

  el.detailHighlights.innerHTML = '';
  for (const item of content.highlights) {
    const li = document.createElement('li');
    li.textContent = item;
    el.detailHighlights.appendChild(li);
  }
}

function openPlaceDetail(place, returnTo = 'history') {
  state.selectedPlace = place;
  state.detailMode = 'normal';
  state.previousView = returnTo;
  stopSpeech();

  // Arama ile açılan yerler geçmiş kaydı değildir: fotoğraf düzeltme/silme gösterilmez
  const isLookup = Boolean(place.isLookup);
  el.detailCorrectionBox.classList.toggle('hidden', isLookup);
  el.detailActions.classList.toggle('hidden', isLookup);
  el.detailPhoto.classList.toggle('hidden', !place.imageDataUrl);
  if (place.imageDataUrl) el.detailPhoto.src = place.imageDataUrl;
  else el.detailPhoto.removeAttribute('src');
  el.detailPhoto.alt = place.placeName;
  el.detailCategory.textContent = place.category;
  el.detailTitle.textContent = place.placeName;

  const dateStr = new Date(place.capturedAt).toLocaleString('tr-TR');
  const sourceLabel = place.source === 'gallery' ? 'Galeriden Seçildi' : 'Kamerayla Çekildi';
  el.detailMeta.textContent = isLookup
    ? [place.locationLabel, place.imageDataUrl ? 'Fotoğraf: Vikipedi' : ''].filter(Boolean).join(' • ')
    : `${place.locationLabel} • ${dateStr} • ${sourceLabel}`;

  // Confidence / Verification banner + candidate chips
  el.detailConfidenceBox.classList.remove('hidden', 'is-uncertain', 'is-not-landmark');
  if (place.notLandmark) {
    el.detailConfidenceBox.classList.add('is-not-landmark');
    el.detailConfidenceText.textContent = `⚠️ ${place.analysisNote || 'Bu fotoğrafta tarihi yapı veya doğal alan tespit edilemedi.'}`;
  } else if (place.isUncertain || place.confidence === 'low') {
    el.detailConfidenceBox.classList.add('is-uncertain');
    el.detailConfidenceText.textContent = `⚠️ ${place.analysisNote || 'Kesin yer doğrulanamadı; tahminî bilgi üretilmedi.'}`;
  } else if (place.analysisNote) {
    el.detailConfidenceText.textContent = `✅ ${place.analysisNote}`;
  } else {
    el.detailConfidenceBox.classList.add('hidden');
  }

  if (el.detailLocationCheck) {
    const lc = place.locationCheck;
    el.detailLocationCheck.classList.remove('is-verified', 'is-unverified', 'is-conflict');
    if (lc?.text) {
      el.detailLocationCheck.textContent = lc.text;
      el.detailLocationCheck.classList.add(
        lc.status === 'verified' || lc.status === 'plausible'
          ? 'is-verified'
          : lc.status === 'conflict' || lc.status === 'user_override'
            ? 'is-conflict'
            : 'is-unverified'
      );
      el.detailLocationCheck.classList.remove('hidden');
      el.detailConfidenceBox.classList.remove('hidden');
    } else {
      el.detailLocationCheck.classList.add('hidden');
    }
  }

  el.detailCandidates.innerHTML = '';
  const candidates = Array.isArray(place.candidates) ? place.candidates : [];
  if (candidates.length > 0) {
    el.detailCandidates.classList.remove('hidden');
    for (const cand of candidates) el.detailCandidates.appendChild(candidateChip(cand));
  } else {
    el.detailCandidates.classList.add('hidden');
  }

  // Konumu olmayan fotoğraflarda il seçmek, benzer yapıların karışmasını önler
  el.detailProvinceBox.classList.toggle('hidden', Boolean(place.isLookup || place.gps || !place.imageDataUrl));
  el.detailProvinceResults.textContent = '';
  el.detailProvinceSelect.value = '';
  fillProvinceSelect();

  el.detailWikiInput.value = '';
  el.detailWikiResults.innerHTML = '';
  el.detailWikiResults.classList.add('hidden');

  renderPlaceDetailContent();

  el.detailVisitTip.textContent = place.visitTip;
  el.detailBestTime.textContent = place.bestTime;
  el.detailFunFact.textContent = place.funFact;

  showMainView('detail');
}

function candidateChip(cand) {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'candidate-chip';
  chip.textContent = cand.dist !== null && cand.dist !== undefined
    ? `${cand.label || cand.title} (${formatDistance(cand.dist)})`
    : cand.label || cand.title;
  chip.addEventListener('click', () => applyVerifiedPlaceTitle(cand.title || cand.label));
  return chip;
}

async function fillProvinceSelect() {
  if (el.detailProvinceSelect.options.length > 1) return;
  const provinces = await listProvinces().catch(() => []);
  if (el.detailProvinceSelect.options.length > 1) return;
  el.detailProvinceSelect.replaceChildren(
    new Option('İl seçin...', ''),
    ...provinces.map((name) => new Option(name, name))
  );
}

async function showProvinceSuggestions() {
  const province = el.detailProvinceSelect.value;
  const place = state.selectedPlace;
  el.detailProvinceResults.textContent = '';
  if (!province || !place?.imageDataUrl) return;
  const isCurrent = () => state.selectedPlace === place && el.detailProvinceSelect.value === province;
  const note = (text) => {
    const p = document.createElement('p');
    p.className = 'wiki-result-snippet';
    p.textContent = text;
    el.detailProvinceResults.replaceChildren(p);
  };
  note('Bu ildeki yerlerle karşılaştırılıyor...');
  try {
    const list = await suggestPlacesInProvince(place.imageDataUrl, province);
    if (!isCurrent()) return;
    if (list.length) {
      note(`${province} ilindeki en benzer yerler:`);
      for (const c of list) el.detailProvinceResults.appendChild(candidateChip(c));
    } else {
      note(`${province} ilinde fotoğraftan tanınabilen yer henüz yok. Aşağıya yerin adını yazarak arayabilirsiniz.`);
    }
  } catch {
    if (isCurrent()) note('Karşılaştırma yapılamadı. İnternet bağlantınızı kontrol edin.');
  }
}

// ---------------- YER ARAMA ----------------
let placeSearchSession = 0;

function addPlaceResult(title, snippet) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'wiki-result-btn';
  const t = document.createElement('span');
  t.className = 'wiki-result-title';
  t.textContent = title;
  const s = document.createElement('span');
  s.className = 'wiki-result-snippet';
  s.textContent = snippet;
  btn.append(t, s);
  btn.addEventListener('click', () => openPlaceLookup(title));
  el.placeSearchResults.appendChild(btn);
}

function addPlaceSearchNote(text) {
  const p = document.createElement('p');
  p.className = 'wiki-result-snippet';
  p.textContent = text;
  el.placeSearchResults.appendChild(p);
  return p;
}

async function runPlaceSearch() {
  const question = el.placeSearchInput.value.trim();
  if (!question) {
    showToast('Lütfen sormak istediğiniz yerin adını yazın.');
    return;
  }
  placeSearchSession += 1;
  const session = placeSearchSession;
  el.placeSearchResults.innerHTML = '';
  el.placeSearchResults.classList.remove('hidden');
  const loading = addPlaceSearchNote('Aranıyor...');

  // Vikipedi araması, veri tabanında olmayan yerlerin de bulunmasını sağlar
  const wikiSearch = searchWikipediaPlaces(extractPlaceQuery(question));
  const local = await searchLocalPlaces(question, 6).catch(() => []);
  if (session !== placeSearchSession) return;
  for (const p of local) addPlaceResult(p.title, [p.desc, p.region].filter(Boolean).join(' • '));

  const wiki = await wikiSearch;
  if (session !== placeSearchSession) return;
  loading.remove();
  const known = new Set(local.map((p) => p.title));
  const others = wiki.filter((w) => !known.has(w.title)).slice(0, local.length ? 4 : 6);
  if (others.length) {
    addPlaceSearchNote(local.length ? 'Vikipedi’de bulunan diğer sonuçlar:' : 'Vikipedi’de bulunan sonuçlar:');
    for (const w of others) addPlaceResult(w.title, w.snippet);
  }
  if (!local.length && !others.length) {
    addPlaceSearchNote('Türkiye’de eşleşen yer bulunamadı. İnternet bağlantınızı kontrol edin veya daha kısa bir ad deneyin.');
  }
}

async function openPlaceLookup(title) {
  showToast(`"${title}" bilgileri getiriliyor...`);
  try {
    const place = await buildVerifiedPlaceFromTitle(title, {
      id: `lookup:${title}`,
      isLookup: true,
      source: 'lookup',
      capturedAt: new Date().toISOString()
    });
    if (state.activeView !== 'home') return;
    openPlaceDetail({ ...place, analysisNote: '' }, 'home');
  } catch {
    showToast('Yer bilgileri alınamadı. İnternet bağlantınızı kontrol edin.');
  }
}

async function applyVerifiedPlaceTitle(title) {
  if (!state.selectedPlace || !title) return;
  showToast(`"${title}" bilgileri getiriliyor...`);
  try {
    const updatedFields = await buildVerifiedPlaceFromTitle(title, state.selectedPlace);
    // Kullanıcının seçimi her zaman geçerlidir; ancak fotoğrafın konumuyla çelişiyorsa açıkça belirtilir
    const fix = state.selectedPlace.gps;
    const check = fix ? checkPlaceAgainstFix(updatedFields.placeName, updatedFields.placeCoords, fix) : null;
    if (check) {
      const distText = formatDistance(check.distance);
      updatedFields.locationCheck =
        check.status === 'far'
          ? {
              status: 'user_override',
              distanceM: Math.round(check.distance),
              text: `⚠️ Elle seçildi: "${updatedFields.placeName}" fotoğrafın çekildiği konuma ${distText} uzakta. Konum bu seçimle uyuşmuyor.`
            }
          : {
              status: check.status === 'near' ? 'verified' : 'plausible',
              distanceM: Math.round(check.distance),
              text: `📍 Elle seçildi ve konumla uyumlu: fotoğraf "${updatedFields.placeName}" konumuna ${distText} mesafede çekilmiş.`
            };

    } else if (fix) {
      updatedFields.locationCheck = {
        status: 'no_place_coords',
        text: `📍 Elle seçildi; "${updatedFields.placeName}" için koordinat bulunamadığından konum kontrolü yapılamadı.`
      };
    }
    updatedFields.analysisNote = 'Yer kullanıcı tarafından seçildi.';
    const saved = await savePlace(updatedFields);
    await refreshPlaces();
    openPlaceDetail(saved, state.previousView);
    if (saved.locationCheck?.status === 'user_override') {
      showToast(`Dikkat: "${saved.placeName}" fotoğrafın konumuna ${formatDistance(saved.locationCheck.distanceM)} uzakta. Yine de seçiminiz kaydedildi.`);
    } else {
      showToast(`"${saved.placeName}" olarak güncellendi!`);
    }
  } catch {
    showToast('Vikipedi bilgileri alınırken bir hata oluştu.');
  }
}

async function renderSettingsAccountSwitcher() {
  const accounts = await getAllAccounts();
  el.settingsAccountSwitcher.innerHTML = '';

  const activeId = state.account?.id || null;
  const sorted = [...accounts].sort((a, b) => {
    if (a.id === activeId) return -1;
    if (b.id === activeId) return 1;
    return (a.displayName || '').localeCompare(b.displayName || '', 'tr-TR');
  });

  if (sorted.length === 0) {
    const hint = document.createElement('p');
    hint.className = 'account-switch-empty';
    hint.textContent = 'Bu cihazda kayıtlı hesap bulunmuyor. Aşağıdaki tuşla yeni bir hesap açabilirsiniz.';
    el.settingsAccountSwitcher.appendChild(hint);
    return;
  }

  if (sorted.length === 1 && activeId) {
    const currentCard = createAccountSwitchElement(state.account, true);
    const hint = document.createElement('p');
    hint.className = 'account-switch-empty';
    hint.textContent = 'Bu cihazda kayıtlı başka hesap yok. Yeni hesap eklediğinizde buradan tek tuşla geçebilirsiniz.';
    el.settingsAccountSwitcher.append(currentCard, hint);
    return;
  }

  for (const acc of sorted) {
    el.settingsAccountSwitcher.appendChild(
      createAccountSwitchElement(acc, acc.id === activeId)
    );
  }
}

function createAccountSwitchElement(acc, isCurrent) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `account-switch-item${isCurrent ? ' active-account' : ''}`;
  btn.disabled = isCurrent;

  const left = document.createElement('div');
  left.className = 'account-switch-left';

  const avatar = document.createElement('span');
  avatar.className = 'account-avatar';
  avatar.textContent = ((acc.displayName || '?').trim().charAt(0) || '?').toLocaleUpperCase('tr-TR');

  const info = document.createElement('div');
  info.className = 'account-switch-info';

  const name = document.createElement('span');
  name.className = 'account-switch-name';
  name.textContent = acc.displayName;

  const contact = document.createElement('span');
  contact.className = 'account-switch-contact';
  const parts = [acc.gmail, acc.phone].filter(Boolean);
  contact.textContent = parts.join(' • ') || 'Kayıtlı hesap';

  info.append(name, contact);
  left.append(avatar, info);

  const pill = document.createElement('span');
  pill.className = 'account-switch-pill';
  pill.textContent = isCurrent ? 'Aktif Hesap' : 'Geçiş Yap →';

  btn.append(left, pill);

  if (!isCurrent) {
    btn.addEventListener('click', async () => {
      setCurrentAccountId(acc.id);
      el.historySearchInput.value = '';
      await enterSignedInApp(acc);
      showToast(`${acc.displayName} hesabına geçildi!`);
    });
  }

  return btn;
}

function renderSettings() {
  const hasAccount = Boolean(state.account);
  el.formSettingsAccount.classList.toggle('hidden', !hasAccount);
  el.formSettingsPassword.classList.toggle('hidden', !hasAccount);
  el.settingsMediaCard.classList.toggle('hidden', !hasAccount);
  el.settingsDangerCard.classList.toggle('hidden', !hasAccount);

  if (hasAccount) {
    el.settingsName.value = state.account.displayName || '';
    el.settingsGmail.value = state.account.gmail || '';
    el.settingsPhone.value = state.account.phone || '';
  } else {
    el.settingsName.value = '';
    el.settingsGmail.value = '';
    el.settingsPhone.value = '';
  }
  el.settingsError.classList.add('hidden');

  el.settingsOldPassword.value = '';
  el.settingsNewPassword.value = '';
  el.settingsNewPasswordConfirm.value = '';
  el.settingsPwError.classList.add('hidden');
  updateSettingsPasswordChecklist();

  if (el.settingsGeminiKey) {
    el.settingsGeminiKey.value = getGeminiApiKey();
  }

  renderSettingsAccountSwitcher();
}

async function refreshPlaces() {
  if (!state.account) {
    state.places = [];
    return;
  }
  state.places = await getPlacesForAccount(state.account.id);
}

async function enterSignedInApp(account) {
  state.account = account;
  state.authFromSettings = false;
  state.prevAccountSnapshot = null;
  await refreshPlaces();
  renderAccountHeader();
  showMainView('home');
}

// ---------------- AUTH LOGIC ----------------
function configureContactMethod(method, { btnGmail, btnPhone, formEl, errorEl, labelEl, inputEl }) {
  btnGmail.classList.toggle('selected', method === 'gmail');
  btnPhone.classList.toggle('selected', method === 'phone');
  formEl.classList.remove('hidden');
  errorEl.classList.add('hidden');

  if (method === 'gmail') {
    labelEl.textContent = 'Gmail Adresiniz';
    inputEl.type = 'email';
    inputEl.placeholder = 'ornek@gmail.com';
  } else {
    labelEl.textContent = 'Telefon Numaranız';
    inputEl.type = 'tel';
    inputEl.placeholder = '05XX XXX XX XX';
  }
  inputEl.value = '';
}

function selectLoginMethod(method) {
  state.loginMethod = method;
  configureContactMethod(method, {
    btnGmail: el.btnLoginPickGmail,
    btnPhone: el.btnLoginPickPhone,
    formEl: el.formLogin,
    errorEl: el.loginError,
    labelEl: el.loginContactLabel,
    inputEl: el.loginContactInput
  });
  el.loginPasswordInput.value = '';
  el.loginContactInput.focus();
}

function selectForgotMethod(method) {
  state.forgotMethod = method;
  el.forgotMessageBox.classList.add('hidden');
  configureContactMethod(method, {
    btnGmail: el.btnForgotPickGmail,
    btnPhone: el.btnForgotPickPhone,
    formEl: el.formForgot,
    errorEl: el.forgotError,
    labelEl: el.forgotContactLabel,
    inputEl: el.forgotContactInput
  });
  el.forgotContactInput.focus();
}

function selectRegisterMethod(method) {
  state.registerMethod = method;
  configureContactMethod(method, {
    btnGmail: el.btnRegPickGmail,
    btnPhone: el.btnRegPickPhone,
    formEl: el.formRegister,
    errorEl: el.registerError,
    labelEl: el.regContactLabel,
    inputEl: el.regContactInput
  });
  el.regNameInput.value = '';
  el.regPasswordInput.value = '';
  el.regPasswordConfirm.value = '';
  updateRegisterPasswordChecklist();
  el.regNameInput.focus();
}

function updateChecklistElements(pw, confirm, els) {
  const rules = validatePasswordRules(pw);
  els.upper.classList.toggle('ok', rules.hasUpper);
  els.lower.classList.toggle('ok', rules.hasLower);
  els.special.classList.toggle('ok', rules.hasSpecial);
  els.len.classList.toggle('ok', rules.hasMinLen);
  els.match.classList.toggle('ok', pw.length > 0 && pw === confirm);
}

function updateRegisterPasswordChecklist() {
  updateChecklistElements(el.regPasswordInput.value, el.regPasswordConfirm.value, {
    upper: el.ruleUpper,
    lower: el.ruleLower,
    special: el.ruleSpecial,
    len: el.ruleLen,
    match: el.ruleMatch
  });
}

function updateSettingsPasswordChecklist() {
  updateChecklistElements(el.settingsNewPassword.value, el.settingsNewPasswordConfirm.value, {
    upper: el.pwRuleUpper,
    lower: el.pwRuleLower,
    special: el.pwRuleSpecial,
    len: el.pwRuleLen,
    match: el.pwRuleMatch
  });
}

function updateResetPasswordChecklist() {
  updateChecklistElements(el.resetPasswordInput.value, el.resetPasswordConfirm.value, {
    upper: el.resetRuleUpper,
    lower: el.resetRuleLower,
    special: el.resetRuleSpecial,
    len: el.resetRuleLen,
    match: el.resetRuleMatch
  });
}

// ---------------- CAMERA & IMAGE ANALYSIS ----------------
async function startCameraView() {
  showMainView('camera');
  startLocationWarmup();
  el.cameraFallbackBox.classList.add('hidden');
  stopCamera();

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    el.cameraFallbackMsg.textContent =
      'Bu tarayıcıda canlı kamera desteklenmiyor. Aşağıdan cihaz kamerasını açabilir veya galeriden fotoğraf seçebilirsiniz.';
    el.cameraFallbackBox.classList.remove('hidden');
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: state.facingMode } },
      audio: false
    });
    state.cameraStream = stream;
    el.cameraVideo.srcObject = stream;
  } catch {
    el.cameraFallbackMsg.textContent =
      'Kamera izni verilmedi veya cihazda kamera bulunamadı. Cihaz kamerasını açabilir ya da galeriden fotoğraf seçebilirsiniz.';
    el.cameraFallbackBox.classList.remove('hidden');
  }
}

// ---------------- CANLI KONUM ----------------
// Kamera açılır açılmaz yüksek hassasiyetli konum takibi başlar; böylece deklanşöre
// basıldığında taze ve hassas bir konum hazır olur. Takip 3 dakika sonra kendiliğinden durur.
const geoState = {
  watchId: null,
  best: null, // { lat, lon, accuracy, timestamp }
  reason: '',
  stopTimer: null,
  warnedReason: ''
};

function geoErrorReason(err) {
  if (!err) return 'telefonun konumu alınamadı';
  if (err.code === 1) return 'konum izni verilmedi';
  if (err.code === 2) return 'konum belirlenemedi (cihazda konum/GPS kapalı olabilir)';
  if (err.code === 3) return 'konum zamanında alınamadı';
  return 'telefonun konumu alınamadı';
}

function geoUnsupportedReason() {
  if (typeof window !== 'undefined' && window.isSecureContext === false) {
    return 'sayfa güvenli bağlantıda (https veya localhost) açılmadığı için tarayıcı konuma izin vermiyor';
  }
  if (!navigator.geolocation) return 'bu tarayıcı konum özelliğini desteklemiyor';
  return '';
}

function acceptGeoPosition(pos) {
  const fix = {
    lat: pos.coords.latitude,
    lon: pos.coords.longitude,
    accuracy: Number.isFinite(pos.coords.accuracy) ? pos.coords.accuracy : 1000,
    timestamp: pos.timestamp || Date.now()
  };
  const prev = geoState.best;
  const prevStale = !prev || Date.now() - prev.timestamp > 60000;
  if (prevStale || fix.accuracy <= prev.accuracy || fix.timestamp - prev.timestamp > 15000) {
    geoState.best = fix;
  }
  geoState.reason = '';
}

function startLocationWarmup() {
  const unsupported = geoUnsupportedReason();
  if (unsupported) {
    geoState.reason = unsupported;
    return;
  }
  clearTimeout(geoState.stopTimer);
  geoState.stopTimer = setTimeout(stopLocationWarmup, 180000);
  if (geoState.watchId !== null) return;
  try {
    geoState.watchId = navigator.geolocation.watchPosition(
      acceptGeoPosition,
      (err) => {
        geoState.reason = geoErrorReason(err);
        if (err?.code === 1) stopLocationWarmup();
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 20000 }
    );
  } catch {
    geoState.reason = 'telefonun konumu alınamadı';
  }
}

function stopLocationWarmup() {
  clearTimeout(geoState.stopTimer);
  if (geoState.watchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(geoState.watchId);
  }
  geoState.watchId = null;
}

function freshBestFix(maxAgeMs = 60000) {
  const b = geoState.best;
  return b && Date.now() - b.timestamp <= maxAgeMs ? b : null;
}

/**
 * Fotoğraf çekildiği anda kullanılacak konumu döndürür.
 * Hassas (±50 m) bir konum gelene kadar en çok maxWaitMs bekler; gelmezse elindeki en iyisini verir.
 * Konum yoksa { fix: null, reason } döner.
 */
async function getCaptureLocation(maxWaitMs = 8000) {
  const unsupported = geoUnsupportedReason();
  if (unsupported) return { fix: null, reason: unsupported };

  startLocationWarmup();
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    const b = freshBestFix();
    if (b && b.accuracy <= 50) break;
    if (geoState.reason === 'konum izni verilmedi') break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const fix = freshBestFix();
  return fix ? { fix, reason: '' } : { fix: null, reason: geoState.reason || 'konum zamanında alınamadı' };
}

function warnLocationOnce(reason) {
  if (!reason || geoState.warnedReason === reason) return;
  geoState.warnedReason = reason;
  showToast(`📍 Konum kullanılamıyor: ${reason}. Tanıma yalnızca görsele dayanacak; konum iznini açmanız yanlış eşleşmeleri büyük ölçüde önler.`);
}

async function captureFromLiveVideo() {
  if (!state.cameraStream || !el.cameraVideo.videoWidth) {
    showToast('Kamera görüntüsü hazır değil. Galeriden Seç veya Cihaz Kamerasını kullanabilirsiniz.');
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = el.cameraVideo.videoWidth;
  canvas.height = el.cameraVideo.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(el.cameraVideo, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  processCapturedImage({ dataUrl, file: null, source: 'camera' });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Fotoğraf okunamadı.'));
    reader.readAsDataURL(file);
  });
}

async function handleSelectedFile(file, source) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Lütfen geçerli bir fotoğraf dosyası seçin.');
    return;
  }
  const dataUrl = await readFileAsDataUrl(file);
  await processCapturedImage({ dataUrl, file, source });
}

async function processCapturedImage({ dataUrl, file, source }) {
  stopCamera();
  if (el.analyzingStatus) {
    el.analyzingStatus.textContent = 'Fotoğraf içeriği ve konum bilgileri inceleniyor, lütfen bekleyin...';
  }
  el.analyzingOverlay.classList.remove('hidden');

  // Şimdi çekilen fotoğraflarda telefonun canlı konumu alınır.
  // Galeriden seçilen fotoğraflarda yalnızca fotoğrafın kendi GPS etiketi kullanılır.
  let deviceGps = null;
  let deviceLocationReason = '';
  if (source !== 'gallery') {
    if (el.analyzingStatus) el.analyzingStatus.textContent = '📍 Konumunuz alınıyor...';
    const loc = await getCaptureLocation();
    deviceGps = loc.fix;
    deviceLocationReason = loc.reason;
    stopLocationWarmup();
    if (!deviceGps) warnLocationOnce(deviceLocationReason);
  }

  try {
    const analysis = await analyzePhotoAutomatically({
      dataUrl,
      file,
      source,
      deviceGps,
      deviceLocationReason,
      onProgress: (msg) => {
        if (el.analyzingStatus && msg) {
          el.analyzingStatus.textContent = msg;
        }
      }
    });

    const saved = await savePlace({
      accountId: state.account.id,
      ...analysis
    });

    await refreshPlaces();
    el.analyzingOverlay.classList.add('hidden');
    showToast(
      saved.isUncertain
        ? 'Fotoğraf incelendi. Emin olunamayan yerler için uydurma bilgi üretilmedi.'
        : 'Yer analiz edildi ve geçmişe kaydedildi!'
    );
    openPlaceDetail(saved, 'home');
  } catch (err) {
    el.analyzingOverlay.classList.add('hidden');
    showToast(err.message || 'Fotoğraf analiz edilirken bir hata oluştu.');
    showMainView('home');
  }
}

// ---------------- DOWNLOAD & SHARE ----------------
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function downloadSinglePlace(place) {
  const html = buildDownloadableAlbumHtml(state.account, [place]);
  const safeSlug = place.placeName
    .toLowerCase()
    .replace(/[^a-z0-9ğüşöçı]+/gi, '-')
    .replace(/^-|-$/g, '') || 'kesif';
  triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), `${safeSlug}-rehber.html`);

  // Also download the image itself
  fetch(place.imageDataUrl)
    .then((r) => r.blob())
    .then((imgBlob) => triggerDownload(imgBlob, `${safeSlug}.jpg`))
    .catch(() => {});

  showToast('Fotoğraf ve yer bilgileri indirildi.');
}

function downloadAllPlaces() {
  if (!state.places.length) {
    showToast('İndirilecek kayıtlı fotoğraf bulunmuyor.');
    return;
  }
  const html = buildDownloadableAlbumHtml(state.account, state.places);
  triggerDownload(
    new Blob([html], { type: 'text/html;charset=utf-8' }),
    'kesif-rehberim-tum-fotograflar.html'
  );
  showToast(`${state.places.length} fotoğraf ve bilgi indirildi.`);
}

function buildShareSummaryText(places) {
  return places
    .map(
      (p, idx) =>
        `${idx + 1}. ${p.placeName} (${p.category})\n` +
        `Konum: ${p.locationLabel}\n` +
        `Özet: ${p.summary}\n` +
        `Tarihçe: ${p.historyText}`
    )
    .join('\n\n---\n\n');
}

async function sharePlaces(placesToShare) {
  if (!placesToShare.length) {
    showToast('Paylaşılacak kayıtlı fotoğraf bulunmuyor.');
    return;
  }

  const text = buildShareSummaryText(placesToShare);
  const title =
    placesToShare.length === 1
      ? `Keşif Rehberi: ${placesToShare[0].placeName}`
      : `Keşif Rehberim (${placesToShare.length} Yer)`;

  if (navigator.share) {
    try {
      const files = [];
      for (let i = 0; i < Math.min(placesToShare.length, 5); i += 1) {
        const res = await fetch(placesToShare[i].imageDataUrl);
        const blob = await res.blob();
        files.push(new File([blob], `kesif-${i + 1}.jpg`, { type: 'image/jpeg' }));
      }
      if (navigator.canShare && navigator.canShare({ files })) {
        await navigator.share({ title, text, files });
        return;
      }
      await navigator.share({ title, text });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  openModal({
    title: 'Fotoğraf ve Bilgileri Paylaş',
    message: 'Aşağıdaki gezi bilgilerini kopyalayabilir veya fotoğraflı rehber dosyasını indirip paylaşabilirsiniz.',
    extraHtml: `<textarea id="share-text-preview" readonly>${text.replace(/</g, '&lt;')}</textarea>`,
    buttons: [
      {
        label: '📋 Metni Kopyala',
        className: 'btn btn-primary',
        onClick: async () => {
          try {
            await navigator.clipboard.writeText(text);
            showToast('Bilgiler panoya kopyalandı!');
          } catch {
            const ta = document.getElementById('share-text-preview');
            ta?.select();
            document.execCommand('copy');
            showToast('Bilgiler kopyalandı!');
          }
          closeModal();
        }
      },
      {
        label: '⬇️ Dosya Olarak İndir',
        className: 'btn btn-secondary',
        onClick: () => {
          const html = buildDownloadableAlbumHtml(state.account, placesToShare);
          triggerDownload(new Blob([html], { type: 'text/html;charset=utf-8' }), 'paylasim-rehberi.html');
          closeModal();
          showToast('Paylaşılabilir rehber dosyası indirildi.');
        }
      },
      {
        label: 'Kapat',
        className: 'btn btn-outline',
        onClick: closeModal
      }
    ]
  });
}

// ---------------- MODAL ----------------
function openModal({ title, message, extraHtml = '', buttons = [] }) {
  el.modalTitle.textContent = title;
  el.modalMessage.textContent = message;

  if (extraHtml) {
    el.modalExtra.innerHTML = extraHtml;
    el.modalExtra.classList.remove('hidden');
  } else {
    el.modalExtra.innerHTML = '';
    el.modalExtra.classList.add('hidden');
  }

  el.modalActions.innerHTML = '';
  for (const b of buttons) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = b.className || 'btn btn-primary';
    btn.textContent = b.label;
    btn.addEventListener('click', b.onClick);
    el.modalActions.appendChild(btn);
  }

  el.modalBackdrop.classList.remove('hidden');
}

function closeModal() {
  el.modalBackdrop.classList.add('hidden');
}

// ---------------- EVENT LISTENERS ----------------
document.querySelectorAll('.toggle-pw').forEach((btn) => {
  btn.addEventListener('click', () => {
    const input = document.getElementById(btn.getAttribute('data-target'));
    if (!input) return;
    const isPw = input.type === 'password';
    input.type = isPw ? 'text' : 'password';
    btn.textContent = isPw ? 'Gizle' : 'Göster';
  });
});

el.btnWelcomeBack.addEventListener('click', async () => {
  const prevAcc = state.prevAccountSnapshot;
  state.authFromSettings = false;
  state.prevAccountSnapshot = null;
  if (prevAcc) {
    state.account = prevAcc;
    setCurrentAccountId(prevAcc.id);
    await refreshPlaces();
  }
  renderAccountHeader();
  showMainView('settings');
});

el.btnGoRegister.addEventListener('click', () => {
  state.registerMethod = null;
  el.formRegister.reset();
  el.regNameInput.value = '';
  el.regContactInput.value = '';
  el.regPasswordInput.value = '';
  el.regPasswordConfirm.value = '';
  el.btnRegPickPhone.classList.remove('selected');
  el.btnRegPickGmail.classList.remove('selected');
  el.formRegister.classList.add('hidden');
  el.registerError.classList.add('hidden');
  updateRegisterPasswordChecklist();
  showAuthView('register');
});

el.btnGoLogin.addEventListener('click', () => {
  state.loginMethod = null;
  el.btnLoginPickGmail.classList.remove('selected');
  el.btnLoginPickPhone.classList.remove('selected');
  el.formLogin.classList.add('hidden');
  el.loginError.classList.add('hidden');
  showAuthView('login');
});

el.btnGoForgot.addEventListener('click', () => {
  state.forgotMethod = null;
  state.pendingResetAccount = null;
  el.btnForgotPickGmail.classList.remove('selected');
  el.btnForgotPickPhone.classList.remove('selected');
  el.formForgot.classList.add('hidden');
  el.forgotError.classList.add('hidden');
  el.forgotMessageBox.classList.add('hidden');
  el.forgotContactInput.value = '';
  showAuthView('forgot');
});

el.btnLoginBack.addEventListener('click', () => showAuthView('welcome'));
el.btnRegisterBack.addEventListener('click', () => showAuthView('welcome'));
el.btnForgotBack.addEventListener('click', () => showAuthView('welcome'));
el.btnResetBack.addEventListener('click', () => showAuthView('forgot'));

el.btnLoginPickGmail.addEventListener('click', () => selectLoginMethod('gmail'));
el.btnLoginPickPhone.addEventListener('click', () => selectLoginMethod('phone'));

el.btnForgotPickGmail.addEventListener('click', () => selectForgotMethod('gmail'));
el.btnForgotPickPhone.addEventListener('click', () => selectForgotMethod('phone'));

el.btnRegPickPhone.addEventListener('click', () => selectRegisterMethod('phone'));
el.btnRegPickGmail.addEventListener('click', () => selectRegisterMethod('gmail'));

el.regPasswordInput.addEventListener('input', updateRegisterPasswordChecklist);
el.regPasswordConfirm.addEventListener('input', updateRegisterPasswordChecklist);

el.settingsNewPassword.addEventListener('input', updateSettingsPasswordChecklist);
el.settingsNewPasswordConfirm.addEventListener('input', updateSettingsPasswordChecklist);

el.resetPasswordInput.addEventListener('input', updateResetPasswordChecklist);
el.resetPasswordConfirm.addEventListener('input', updateResetPasswordChecklist);

el.formRegister.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.registerError.classList.add('hidden');

  if (!state.registerMethod) {
    el.registerError.textContent = 'Lütfen Telefon No veya Gmail seçin.';
    el.registerError.classList.remove('hidden');
    return;
  }

  const password = el.regPasswordInput.value;
  const confirm = el.regPasswordConfirm.value;
  if (password !== confirm) {
    el.registerError.textContent = 'Girdiğiniz şifreler birbiriyle eşleşmiyor.';
    el.registerError.classList.remove('hidden');
    return;
  }

  try {
    const account = await registerAccount({
      method: state.registerMethod,
      contactValue: el.regContactInput.value,
      displayName: el.regNameInput.value,
      password
    });
    el.formRegister.reset();
    el.regNameInput.value = '';
    showToast('Hesabınız oluşturuldu! Hoş geldiniz.');
    await enterSignedInApp(account);
  } catch (err) {
    el.registerError.textContent = err.message;
    el.registerError.classList.remove('hidden');
  }
});

el.formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.loginError.classList.add('hidden');

  if (!state.loginMethod) {
    el.loginError.textContent = 'Lütfen Gmail veya Telefon Numarası seçin.';
    el.loginError.classList.remove('hidden');
    return;
  }

  try {
    const account = await loginAccount({
      method: state.loginMethod,
      contactValue: el.loginContactInput.value,
      password: el.loginPasswordInput.value
    });
    showToast(`Tekrar hoş geldiniz, ${account.displayName}!`);
    await enterSignedInApp(account);
  } catch (err) {
    el.loginError.textContent = err.message;
    el.loginError.classList.remove('hidden');
  }
});

el.formForgot.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.forgotError.classList.add('hidden');
  el.forgotMessageBox.classList.add('hidden');

  if (!state.forgotMethod) {
    el.forgotError.textContent = 'Lütfen Gmail veya Telefon Numarası seçin.';
    el.forgotError.classList.remove('hidden');
    return;
  }

  try {
    const account = await findAccountByContact(state.forgotMethod, el.forgotContactInput.value);
    state.pendingResetAccount = account;
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const targetInfo =
      state.forgotMethod === 'gmail'
        ? `${account.gmail} adresine gönderildi`
        : `${account.phone} numarasına SMS gönderildi`;

    el.forgotInboxBadge.textContent =
      state.forgotMethod === 'gmail' ? '📧 Gelen Gmail Mesajı' : '📱 Gelen SMS Mesajı';
    el.forgotInboxRecipient.textContent = targetInfo;
    el.linkOpenReset.textContent = `https://kesif-rehberi.app/sifre-yenile?kod=${code}`;
    el.forgotMessageBox.classList.remove('hidden');
    showToast(
      state.forgotMethod === 'gmail'
        ? 'Gmail adresinize sıfırlama bağlantısı gönderildi!'
        : 'Telefonunuza SMS bağlantısı gönderildi!'
    );
  } catch (err) {
    el.forgotError.textContent = err.message;
    el.forgotError.classList.remove('hidden');
  }
});

el.linkOpenReset.addEventListener('click', (e) => {
  e.preventDefault();
  if (!state.pendingResetAccount) return;
  el.resetAccountInfo.textContent = `Hesap: ${state.pendingResetAccount.displayName}`;
  el.resetPasswordInput.value = '';
  el.resetPasswordConfirm.value = '';
  el.resetError.classList.add('hidden');
  updateResetPasswordChecklist();
  showAuthView('reset');
  el.resetPasswordInput.focus();
});

el.formResetPassword.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.resetError.classList.add('hidden');
  if (!state.pendingResetAccount) {
    el.resetError.textContent = 'Sıfırlanacak hesap bulunamadı. Lütfen baştan deneyin.';
    el.resetError.classList.remove('hidden');
    return;
  }

  const newPw = el.resetPasswordInput.value;
  const confirmPw = el.resetPasswordConfirm.value;
  if (newPw !== confirmPw) {
    el.resetError.textContent = 'Girdiğiniz şifreler birbiriyle eşleşmiyor.';
    el.resetError.classList.remove('hidden');
    return;
  }

  try {
    const updated = await resetAccountPassword(state.pendingResetAccount.id, newPw);
    state.pendingResetAccount = null;
    el.formResetPassword.reset();
    showToast(`Şifreniz güncellendi! Hoş geldiniz, ${updated.displayName}.`);
    await enterSignedInApp(updated);
  } catch (err) {
    el.resetError.textContent = err.message;
    el.resetError.classList.remove('hidden');
  }
});

// Home & Navigation
el.btnTopbarSettings.addEventListener('click', () => showMainView('settings'));
el.btnHomeGoHistory.addEventListener('click', () => showMainView('history'));
el.btnOpenCamera.addEventListener('click', startCameraView);
el.btnPickGallery.addEventListener('click', () => {
  el.inputGalleryFile.value = '';
  el.inputGalleryFile.click();
});

el.inputGalleryFile.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleSelectedFile(file, 'gallery');
});

el.inputNativeCamera.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (file) handleSelectedFile(file, 'camera');
});

// Camera Controls
el.btnCameraBack.addEventListener('click', () => showMainView('home'));
el.btnCameraCapture.addEventListener('click', captureFromLiveVideo);
el.btnCameraSwitch.addEventListener('click', () => {
  state.facingMode = state.facingMode === 'environment' ? 'user' : 'environment';
  startCameraView();
});
el.btnCameraGallery.addEventListener('click', () => {
  el.inputGalleryFile.value = '';
  el.inputGalleryFile.click();
});
el.btnCameraGalleryFallback.addEventListener('click', () => {
  el.inputGalleryFile.value = '';
  el.inputGalleryFile.click();
});
el.btnCameraNativeFallback.addEventListener('click', () => {
  startLocationWarmup();
  el.inputNativeCamera.value = '';
  el.inputNativeCamera.click();
});

// History & Search
el.btnHistoryBack.addEventListener('click', () => showMainView('home'));
el.historySearchInput.addEventListener('input', renderHistory);
el.btnClearSearch.addEventListener('click', () => {
  el.historySearchInput.value = '';
  renderHistory();
  el.historySearchInput.focus();
});

// Detail
el.btnDetailBack.addEventListener('click', () => {
  showMainView(state.previousView === 'history' ? 'history' : 'home');
});

el.btnDetailModeSummary.addEventListener('click', () => {
  stopSpeech();
  state.detailMode = state.detailMode === 'summary' ? 'normal' : 'summary';
  renderPlaceDetailContent();
});

el.btnDetailModeDetailed.addEventListener('click', async () => {
  stopSpeech();
  state.detailMode = state.detailMode === 'detailed' ? 'normal' : 'detailed';
  renderPlaceDetailContent();

  const p = state.selectedPlace;
  if (state.detailMode !== 'detailed' || !needsExtraDetails(p)) return;

  const showNote = (text) => {
    if (state.selectedPlace?.id !== p.id || state.detailMode !== 'detailed') return;
    el.detailExtendedBlock.classList.remove('hidden');
    el.detailExtendedText.textContent = text;
  };
  showNote('Ek bilgiler hazırlanıyor...');
  try {
    const { text, complete } = await buildExtraDetails(p);
    if (!text) {
      showNote(
        complete
          ? 'Bu yer için yukarıdakilerin dışında güvenilir ek bilgi bulunamadı.'
          : 'Ek bilgiler şu anda alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
      );
      return;
    }
    const enriched = { ...p, extendedDetails: text, extrasVersion: complete ? EXTRAS_VERSION : 0 };
    const saved = p.isLookup ? enriched : await savePlace(enriched);
    if (state.selectedPlace?.id === saved.id) {
      state.selectedPlace = saved;
      await refreshPlaces();
      renderPlaceDetailContent();
    }
  } catch (err) {
    console.warn('Ek bilgiler hazırlanamadı:', err);
    if (p.extendedDetails && p.extrasVersion !== undefined) {
      renderPlaceDetailContent();
      return;
    }
    showNote('Ek bilgiler şu anda alınamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.');
  }
});

el.formPlaceSearch.addEventListener('submit', (e) => {
  e.preventDefault();
  el.placeSearchInput.blur();
  runPlaceSearch();
});

loadPlaces()
  .then(({ places }) => {
    el.placeSearchHint.textContent =
      `Kayıtlı ${places.length.toLocaleString('tr-TR')} yer arasında ve Vikipedi’de arayın; fotoğraf gerekmez.`;
  })
  .catch(() => {});

el.formDetailWikiSearch.addEventListener('submit', async (e) => {
  e.preventDefault();
  const query = el.detailWikiInput.value.trim();
  if (!query) {
    showToast('Lütfen aramak istediğiniz yerin adını yazın.');
    return;
  }
  el.detailWikiResults.innerHTML = '<p class="wiki-result-snippet">Aranıyor...</p>';
  el.detailWikiResults.classList.remove('hidden');

  const [local, wiki] = await Promise.all([
    searchLocalPlaces(query, 6).catch(() => []),
    searchWikipediaPlaces(extractPlaceQuery(query))
  ]);
  const known = new Set(local.map((p) => p.title));
  const results = [
    ...local.map((p) => ({ title: p.title, snippet: [p.desc, p.region].filter(Boolean).join(' • ') })),
    ...wiki.filter((w) => !known.has(w.title)).slice(0, 4)
  ];
  el.detailWikiResults.innerHTML = '';
  if (!results.length) {
    el.detailWikiResults.innerHTML =
      '<p class="wiki-result-snippet">Eşleşen sonuç bulunamadı. Daha kısa veya farklı bir yer adı deneyin.</p>';
    return;
  }

  for (const r of results) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wiki-result-btn';

    const t = document.createElement('span');
    t.className = 'wiki-result-title';
    t.textContent = r.title;

    const s = document.createElement('span');
    s.className = 'wiki-result-snippet';
    s.textContent = r.snippet || 'Vikipedi kaydını seç ve doğrula';

    btn.append(t, s);
    btn.addEventListener('click', () => applyVerifiedPlaceTitle(r.title));
    el.detailWikiResults.appendChild(btn);
  }
});

el.btnDetailSpeed.addEventListener('click', () => {
  const isHidden = el.detailSpeedPanel.classList.toggle('hidden');
  el.btnDetailSpeed.setAttribute('aria-expanded', String(!isHidden));
});

el.speedButtons.forEach((btn) => {
  btn.addEventListener('click', async () => {
    const newRate = Number(btn.getAttribute('data-rate'));
    if (!VALID_SPEECH_RATES.includes(newRate)) return;
    state.speechRate = newRate;
    try {
      localStorage.setItem('kesif_speech_rate', String(newRate));
    } catch {
      // ignore
    }
    updateSpeechSpeedUi();

    if (state.speechActive && state.speechMode === 'server' && state.speechAudio) {
      state.speechAudio.preservesPitch = true;
      state.speechAudio.playbackRate = newRate;
      showToast(`Okuma hızı ${formatSpeedLabel(newRate)} olarak ayarlandı.`);
      return;
    }

    if (state.speechActive && state.speechMode === 'webspeech' && state.speechChunks.length) {
      const resumeIdx = state.speechChunkIdx;
      const chunks = state.speechChunks;
      const voices = state.speechVoices;
      const sessionId = state.speechSessionId + 1;
      state.speechSessionId = sessionId;
      if ('speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
      }
      showToast(`Okuma hızı ${formatSpeedLabel(newRate)} olarak ayarlandı.`);
      try {
        await speakViaWebSpeech(chunks, voices, sessionId, resumeIdx);
      } catch {
        if (sessionId === state.speechSessionId) {
          showToast('Sesli okuma hızı güncellenirken hata oluştu.');
        }
      } finally {
        if (sessionId === state.speechSessionId) {
          stopSpeech();
        }
      }
    }
  });
});

el.btnDetailSpeak.addEventListener('click', async () => {
  if (!state.selectedPlace) return;
  if (state.speechActive) {
    stopSpeech();
    return;
  }

  const p = state.selectedPlace;
  const content = getPlaceDetailContent(p, state.detailMode);
  const highlightsText = content.highlights.length
    ? `Öne çıkan detaylar: ${content.highlights.join('. ')}.`
    : '';
  const script = [
    `${p.placeName}.`,
    `${p.category}. Konum: ${p.locationLabel}.`,
    content.summaryText,
    `Tarihçe ve özellikler: ${content.historyText}`,
    content.extraText || '',
    highlightsText,
    `Ziyaret ipucu: ${p.visitTip}`,
    `En iyi ziyaret zamanı: ${p.bestTime}.`,
    `Biliyor muydunuz? ${p.funFact}`
  ]
    .filter(Boolean)
    .join(' ');

  const chunks = splitSpeechChunks(script, 220);
  if (!chunks.length) return;

  const sessionId = state.speechSessionId + 1;
  state.speechSessionId = sessionId;
  state.speechChunks = chunks;
  state.speechChunkIdx = 0;
  state.speechAbortController = new AbortController();
  state.speechActive = true;
  el.btnDetailSpeak.textContent = '⏹️ Okumayı Durdur';
  updateSpeechSpeedUi();
  if (el.btnDetailSpeed) {
    el.btnDetailSpeed.classList.remove('hidden');
    el.btnDetailSpeed.setAttribute('aria-expanded', 'true');
  }
  if (el.detailSpeedPanel) {
    el.detailSpeedPanel.classList.remove('hidden');
  }

  try {
    if (state.serverTtsAvailable) {
      try {
        await speakViaServerTts(chunks, sessionId);
        return;
      } catch {
        // Fallback to browser Web Speech API if /api/tts fails
      }
    }

    const voices = await getBrowserVoicesAsync(450);
    await speakViaWebSpeech(chunks, voices, sessionId, 0);
  } catch (err) {
    if (sessionId === state.speechSessionId) {
      showToast('Sesli okuma başlatılamadı. Lütfen cihaz sesini veya tarayıcı desteğini kontrol edin.');
    }
  } finally {
    if (sessionId === state.speechSessionId) {
      stopSpeech();
    }
  }
});

el.btnDetailDownload.addEventListener('click', () => {
  if (state.selectedPlace) downloadSinglePlace(state.selectedPlace);
});

el.btnDetailShare.addEventListener('click', () => {
  if (state.selectedPlace) sharePlaces([state.selectedPlace]);
});

el.btnDetailDelete.addEventListener('click', () => {
  if (!state.selectedPlace) return;
  const target = state.selectedPlace;
  openModal({
    title: 'Kaydı Sil',
    message: `"${target.placeName}" fotoğrafı ve bilgileri geçmişinizden silinsin mi?`,
    buttons: [
      {
        label: 'Evet, Sil',
        className: 'btn btn-danger',
        onClick: async () => {
          await deletePlaceById(target.id);
          await refreshPlaces();
          closeModal();
          showToast('Kayıt geçmişten silindi.');
          showMainView('history');
        }
      },
      {
        label: 'Vazgeç',
        className: 'btn btn-outline',
        onClick: closeModal
      }
    ]
  });
});

// Geri bildirim: mesaj, üreticinin Google Form'una yanıt olarak gider
const FEEDBACK_FORM_URL =
  'https://docs.google.com/forms/d/e/1FAIpQLScIZyB8HP8HVZ9lEm1zLflJ0AwIb5Vu1Eas8Kk1kLv87CPr3A';
const FEEDBACK_FIELD = 'entry.655996294';
let feedbackReturnView = 'home';

function setFeedbackStatus(text, kind = '') {
  el.feedbackStatus.textContent = text;
  el.feedbackStatus.classList.toggle('hidden', !text);
  el.feedbackStatus.classList.toggle('is-error', kind === 'error');
}

function openFeedback() {
  feedbackReturnView = state.activeView === 'settings' ? 'settings' : 'home';
  setFeedbackStatus('');
  showMainView('feedback');
  el.feedbackText.focus();
}

el.btnHomeFeedback.addEventListener('click', openFeedback);
el.btnSettingsFeedback.addEventListener('click', openFeedback);
el.btnFeedbackBack.addEventListener('click', () => showMainView(feedbackReturnView));

el.formFeedback.addEventListener('submit', async (e) => {
  e.preventDefault();
  const message = el.feedbackText.value.trim();
  if (!message) {
    setFeedbackStatus('Lütfen önce mesajınızı yazın.', 'error');
    el.feedbackText.focus();
    return;
  }
  el.btnFeedbackSend.disabled = true;
  setFeedbackStatus('Gönderiliyor...');
  try {
    const body = new FormData();
    body.append(FEEDBACK_FIELD, message);
    // Google yanıtın okunmasına izin vermez; bağlantı hatası olursa fetch hata verir
    await fetch(`${FEEDBACK_FORM_URL}/formResponse`, { method: 'POST', mode: 'no-cors', body });
    el.formFeedback.reset();
    setFeedbackStatus('Teşekkürler! Mesajınız gönderildi.');
  } catch {
    setFeedbackStatus('Mesaj gönderilemedi, yazdıklarınız duruyor. İnternet bağlantınızı kontrol edip yeniden deneyin.', 'error');
  } finally {
    el.btnFeedbackSend.disabled = false;
  }
});

el.detailProvinceSelect.addEventListener('change', showProvinceSuggestions);

// Settings
el.btnSettingsBack.addEventListener('click', () => {
  if (!state.account) {
    showToast('Devam etmek için bir hesap seçin veya yeni hesap açın.');
    return;
  }
  showMainView('home');
});

el.btnSettingsAddAccount.addEventListener('click', () => {
  state.authFromSettings = true;
  state.prevAccountSnapshot = state.account;
  el.historySearchInput.value = '';
  showAuthView('welcome');
});

el.formSettingsAccount.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.settingsError.classList.add('hidden');
  try {
    const updated = await updateAccountInfo(state.account.id, {
      displayName: el.settingsName.value,
      gmail: el.settingsGmail.value,
      phone: el.settingsPhone.value
    });
    state.account = updated;
    renderAccountHeader();
    renderHome();
    renderSettingsAccountSwitcher();
    showToast('Hesap bilgileriniz kaydedildi!');
  } catch (err) {
    el.settingsError.textContent = err.message;
    el.settingsError.classList.remove('hidden');
  }
});

el.formSettingsPassword.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.settingsPwError.classList.add('hidden');
  if (!state.account) return;

  const oldPw = el.settingsOldPassword.value;
  const newPw = el.settingsNewPassword.value;
  const confirmPw = el.settingsNewPasswordConfirm.value;

  if (newPw !== confirmPw) {
    el.settingsPwError.textContent = 'Girdiğiniz yeni şifreler birbiriyle eşleşmiyor.';
    el.settingsPwError.classList.remove('hidden');
    return;
  }

  try {
    const updated = await changeAccountPassword(state.account.id, oldPw, newPw);
    state.account = updated;
    el.formSettingsPassword.reset();
    updateSettingsPasswordChecklist();
    showToast('Şifreniz başarıyla değiştirildi!');
  } catch (err) {
    el.settingsPwError.textContent = err.message;
    el.settingsPwError.classList.remove('hidden');
  }
});

el.btnSettingsDownloadAll.addEventListener('click', downloadAllPlaces);
el.btnSettingsShareAll.addEventListener('click', () => sharePlaces(state.places));

el.formSettingsAi.addEventListener('submit', (e) => {
  e.preventDefault();
  const key = (el.settingsGeminiKey.value || '').trim();
  if (!key) {
    showToast('Lütfen geçerli bir Gemini API anahtarı girin.');
    return;
  }
  setGeminiApiKey(key);
  showToast('Gemini API anahtarı bu cihaza kaydedildi!');
});

el.btnSettingsClearAi.addEventListener('click', () => {
  setGeminiApiKey('');
  el.settingsGeminiKey.value = '';
  showToast('API anahtarı temizlendi. Yerleşik görsel analiz kullanılacak.');
});

el.btnSettingsLogout.addEventListener('click', () => {
  setCurrentAccountId(null);
  state.account = null;
  state.places = [];
  state.authFromSettings = false;
  state.prevAccountSnapshot = null;
  el.historySearchInput.value = '';
  showToast('Hesaptan çıkış yapıldı.');
  showAuthView('welcome');
});

el.btnSettingsDeleteAccount.addEventListener('click', () => {
  if (!state.account) return;
  openModal({
    title: 'Hesabı Kalıcı Olarak Sil',
    message: `"${state.account.displayName}" hesabınız ve bu hesapta saklanan ${state.places.length} fotoğraf ile tüm bilgiler kalıcı olarak silinecek. Emin misiniz?`,
    buttons: [
      {
        label: 'Evet, Hesabı Sil',
        className: 'btn btn-danger',
        onClick: async () => {
          await deleteAccountAndData(state.account.id);
          state.account = null;
          state.places = [];
          el.historySearchInput.value = '';
          closeModal();
          renderAccountHeader();
          renderSettings();
          showToast('Hesabınız ve tüm verileriniz silindi.');
        }
      },
      {
        label: 'Vazgeç',
        className: 'btn btn-outline',
        onClick: closeModal
      }
    ]
  });
});

// Bottom Nav
el.navItems.forEach((item) => {
  item.addEventListener('click', () => {
    const target = item.getAttribute('data-view');
    if (!state.account && target !== 'settings') {
      showToast('Devam etmek için bir hesap seçin veya yeni hesap açın.');
      return;
    }
    showMainView(target);
  });
});

// Init App
async function init() {
  updateSpeechSpeedUi();
  fetch('/api/health')
    .then((r) => (r.ok ? r.json() : null))
    .then((info) => {
      state.serverTtsAvailable = Boolean(info?.tts);
    })
    .catch(() => {
      state.serverTtsAvailable = false;
    });

  const existing = await getCurrentAccount();
  if (existing) {
    await enterSignedInApp(existing);
  } else {
    showAuthView('welcome');
  }
}

init();

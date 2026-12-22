const state = {
    mode: 'login',
    token: localStorage.getItem('wf_token') || '',
    user: JSON.parse(localStorage.getItem('wf_user') || 'null'),
    decks: [],
    selectedDeckId: '',
    cards: [],
    practiceIdx: 0
};

const $ = (id) => document.getElementById(id);

function toast(msg, type = 'info') {
    const el = $('toast');
    el.textContent = msg;
    el.style.borderLeftColor = type === 'err' ? 'var(--err)' : type === 'ok' ? 'var(--ok)' : 'var(--accent)';
    el.classList.remove('hidden');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.add('hidden'), 3200);
}

async function api(path, opts = {}) {
    const headers = { 'Content-Type': 'application/json', ...(opts.headers || {}) };
    if (state.token) headers.Authorization = `Bearer ${state.token}`;

    const res = await fetch(path, { ...opts, headers });
    if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
    return res.status === 204 ? null : res.json();
}

function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    }[m]));
}

function syncAuthUI() {
    const loggedIn = Boolean(state.user);
    $('authSection').classList.toggle('hidden', loggedIn);
    $('appSection').classList.toggle('hidden', !loggedIn);
    $('userBar').classList.toggle('hidden', !loggedIn);

    if (loggedIn) {
        $('userLabel').textContent = state.user.email || state.user.userName || 'Користувач';
        loadDecks();
    }
}

function setAuthMode(mode) {
    state.mode = mode;
    $('modeLoginBtn').className = mode === 'login' ? 'primary' : 'ghost';
    $('modeRegisterBtn').className = mode === 'register' ? 'primary' : 'ghost';
    $('authSubmitBtn').textContent = mode === 'login' ? 'Увійти' : 'Зареєструватися';
}

async function loadDecks() {
    try {
        state.decks = await api('/api/decks');
        renderDecks();
    } catch (e) {
        $('decksList').innerHTML = `<p class="muted">Ендпоінт /api/decks ще не готовий (${escapeHtml(e.message)}).</p>`;
    }
}

function renderDecks() {
    const list = $('decksList');
    if (!state.decks.length) {
        list.innerHTML = '<p class="muted">Колод поки немає — створіть першу вище.</p>';
    } else {
        list.innerHTML = state.decks.map(d => `
      <div class="list-item">
        <div>
          <b>${escapeHtml(d.title)}</b>
          <div class="muted">${escapeHtml(d.language || 'EN → UK')} · слів: ${escapeHtml(d.cardsCount ?? 0)}</div>
        </div>
        <button type="button" data-open-deck="${escapeHtml(d.id)}">Відкрити слова</button>
      </div>
    `).join('');
    }

    const opts = state.decks.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.title)}</option>`).join('');
    $('cardDeckSelect').innerHTML = opts || '<option value="">Немає колод</option>';
    $('practiceDeckSelect').innerHTML = opts || '<option value="">Немає колод</option>';

    const stillExists = state.decks.some(d => String(d.id) === String(state.selectedDeckId));
    const nextId = stillExists ? state.selectedDeckId : (state.decks[0]?.id ?? '');
    if (nextId) {
        loadCards(nextId);
    }
}

async function loadCards(deckId) {
    if (!deckId) return;
    state.selectedDeckId = String(deckId);
    $('cardDeckSelect').value = state.selectedDeckId;
    $('practiceDeckSelect').value = state.selectedDeckId;

    try {
        state.cards = await api(`/api/decks/${encodeURIComponent(deckId)}/cards`);
        state.practiceIdx = 0;
        renderCards();
        renderPractice();
    } catch (e) {
        $('cardsList').innerHTML = `<p class="muted">Картки ще не підключені (${escapeHtml(e.message)}).</p>`;
    }
}

function renderCards() {
    const box = $('cardsList');
    if (!state.cards.length) {
        box.innerHTML = '<p class="muted">У цій колоді поки немає слів.</p>';
        return;
    }
    box.innerHTML = state.cards.map(c => `
    <div class="list-item">
      <div><b>${escapeHtml(c.front)}</b> — <span class="muted">${escapeHtml(c.back)}</span></div>
      <button class="ghost" type="button" data-delete-card="${escapeHtml(c.id)}">Видалити</button>
    </div>
  `).join('');
}

function renderPractice() {
    const card = state.cards[state.practiceIdx];
    $('practiceBack').classList.add('hidden');
    if (!card) {
        $('practiceCounter').textContent = 'Картка 0 / 0';
        $('practiceFront').textContent = 'Немає карток для тренування';
        $('practiceBack').textContent = '';
        return;
    }
    $('practiceCounter').textContent = `Картка ${state.practiceIdx + 1} / ${state.cards.length}`;
    $('practiceFront').textContent = card.front;
    $('practiceBack').textContent = card.back;
}

$('decksList').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-open-deck]');
    if (!btn) return;
    document.querySelector('[data-tab="cards"]').click();
    loadCards(btn.dataset.openDeck);
});

$('cardsList').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete-card]');
    if (!btn || !state.selectedDeckId) return;
    try {
        await api(`/api/decks/${encodeURIComponent(state.selectedDeckId)}/cards/${encodeURIComponent(btn.dataset.deleteCard)}`, {
            method: 'DELETE'
        });
        toast('Картку видалено', 'ok');
        loadCards(state.selectedDeckId);
    } catch (err) {
        toast(err.message, 'err');
    }
});

$('modeLoginBtn').onclick = () => setAuthMode('login');
$('modeRegisterBtn').onclick = () => setAuthMode('register');

$('authForm').onsubmit = async (e) => {
    e.preventDefault();
    const payload = { email: $('authEmail').value.trim(), password: $('authPassword').value };
    try {
        const path = state.mode === 'login' ? '/api/auth/login' : '/api/auth/register';
        const data = await api(path, { method: 'POST', body: JSON.stringify(payload) });
        state.token = data.token || '';
        state.user = data.user || { email: payload.email };
        localStorage.setItem('wf_token', state.token);
        localStorage.setItem('wf_user', JSON.stringify(state.user));
        toast('Успішний вхід', 'ok');
        syncAuthUI();
    } catch (err) {
        toast(`Auth API ще не готовий (${err.message})`, 'err');
    }
};

$('demoLoginBtn').onclick = () => {
    state.user = { email: 'demo@wordforge.local' };
    localStorage.setItem('wf_user', JSON.stringify(state.user));
    toast('Увійшли в локальний демо-режим', 'ok');
    syncAuthUI();
};

$('logoutBtn').onclick = () => {
    state.token = '';
    state.user = null;
    state.selectedDeckId = '';
    localStorage.removeItem('wf_token');
    localStorage.removeItem('wf_user');
    syncAuthUI();
};

document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const tab = btn.dataset.tab;
        ['decks', 'cards', 'practice'].forEach(t => $(`tab-${t}`).classList.toggle('hidden', t !== tab));
    };
});

$('createDeckForm').onsubmit = async (e) => {
    e.preventDefault();
    try {
        await api('/api/decks', {
            method: 'POST',
            body: JSON.stringify({
                title: $('deckTitle').value.trim(),
                language: $('deckLang').value.trim() || 'EN → UK'
            })
        });
        $('deckTitle').value = '';
        toast('Колоду створено', 'ok');
        loadDecks();
    } catch (err) {
        toast(err.message, 'err');
    }
};

$('cardDeckSelect').onchange = (e) => loadCards(e.target.value);
$('practiceDeckSelect').onchange = (e) => loadCards(e.target.value);

$('createCardForm').onsubmit = async (e) => {
    e.preventDefault();
    if (!state.selectedDeckId) return toast('Спочатку створіть колоду', 'err');
    try {
        await api(`/api/decks/${encodeURIComponent(state.selectedDeckId)}/cards`, {
            method: 'POST',
            body: JSON.stringify({
                front: $('cardFront').value.trim(),
                back: $('cardBack').value.trim()
            })
        });
        $('cardFront').value = '';
        $('cardBack').value = '';
        toast('Слово додано', 'ok');
        loadCards(state.selectedDeckId);
    } catch (err) {
        toast(err.message, 'err');
    }
};

$('revealBtn').onclick = () => $('practiceBack').classList.toggle('hidden');
$('goodBtn').onclick = () => {
    if (state.cards.length) {
        state.practiceIdx = (state.practiceIdx + 1) % state.cards.length;
        renderPractice();
    }
};
$('againBtn').onclick = () => {
    if (state.cards.length) {
        state.practiceIdx = (state.practiceIdx + 1) % state.cards.length;
        renderPractice();
    }
};

fetch('/api/decks')
    .then(r => {
        $('apiStatus').textContent = r.ok ? 'API: онлайн' : `API: відповідь ${r.status} (очікує ендпоінти)`;
    })
    .catch(() => {
        $('apiStatus').textContent = 'API: недоступне';
    });

syncAuthUI();
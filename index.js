// Hide Top Bar — 상단 메뉴를 숨기고, 맨 위 손잡이를 아래로 끌어 여는 확장
// (처음 이름이 Top Bar Pull이라 설정 키 topBarPull·CSS 접두어 tbp-는 그대로 둔다. 다른 확장이 tbp- 클래스를 본다)
const KEY = 'topBarPull';
const DEFAULTS = Object.freeze({ enabled: true, closeOnChat: true, hideChatBar: false, handleOpacity: 0.35, handleLength: 1, handleThickness: 1 });
// 손잡이 길이·두께 슬라이더 (배율, 100% = 기본 크기)
const SIZES = Object.freeze({
    handleLength: { label: '손잡이 길이', min: 0.5, max: 2.5, css: '--tbp-len' },
    handleThickness: { label: '손잡이 두께', min: 0.5, max: 3, css: '--tbp-thick' },
});
const ctx = () => globalThis.SillyTavern.getContext();

let settings = { ...DEFAULTS };
let opened = false;
let height = 0;      // 메뉴 높이(px)
let shown = 0;       // 지금 보이는 높이(px)
let handle;
let drag = null;     // { id, startY, startShown, moved, fromBar }

const body = document.body;
const root = document.documentElement;

// ── 설정 ─────────────────────────────────────────────────
function loadSettings() {
    const saved = ctx().extensionSettings[KEY];
    settings = { ...DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) };
    settings.handleOpacity = Math.min(1, Math.max(0.05, Number(settings.handleOpacity) || DEFAULTS.handleOpacity));
    // 하나로 저장하던 예전 크기(handleScale)는 길이·두께 둘 다의 시작값으로 쓴다
    const legacy = Number(saved?.handleScale) || 1;
    for (const [key, size] of Object.entries(SIZES)) {
        settings[key] = Math.min(size.max, Math.max(size.min, Number(saved?.[key]) || legacy));
    }
    delete settings.handleScale;
}
function saveSettings() {
    const context = ctx();
    context.extensionSettings[KEY] = { ...settings };
    context.saveSettingsDebounced();
}

// ── 상태 ─────────────────────────────────────────────────
const clamp = value => Math.min(height, Math.max(0, value));
// 실리태번이 쓰는 기준과 같게: 고정(핀)하지 않은 서랍이 열려 있으면 메뉴를 숨기지 않는다
const drawerOpen = () => !!document.querySelector('.openDrawer:not(.pinnedOpen)');

function measure() {
    const bar = document.getElementById('top-bar');
    const holder = document.getElementById('top-settings-holder');
    height = Math.ceil(Math.max(bar?.offsetHeight || 0, holder?.offsetHeight || 0)) || 40;
    root.style.setProperty('--tbp-h', `${height}px`);
    setShown(opened ? height : 0);
}

// 위치는 세 요소의 top만 직접 바꾼다. (:root 변수를 바꾸면 화면 전체 스타일을 다시 계산해서 폰에서 끌기가 버벅인다)
let frame = 0;
function setShown(px) {
    shown = clamp(px);
    if (!frame) frame = requestAnimationFrame(paint);
}
function paint() {
    frame = 0;
    const top = `${shown - height}px`;
    for (const id of ['top-bar', 'top-settings-holder']) {
        const element = document.getElementById(id);
        if (element) element.style.top = top;
    }
    if (handle) handle.style.top = `${shown}px`;
}
function clearPaint() {
    cancelAnimationFrame(frame);
    frame = 0;
    for (const id of ['top-bar', 'top-settings-holder']) document.getElementById(id)?.style.removeProperty('top');
    handle?.style.removeProperty('top');
}

function setOpen(value) {
    if (!value && drawerOpen()) value = true;
    opened = value;
    body.classList.toggle('tbp-hidden', !value);
    // 끄는 동안에는 바뀌지 않는 '닫힘' 표시. Chat Top Bar 함께 숨기기가 이것을 본다(끌다가 화면이 들썩이지 않게)
    body.classList.toggle('tbp-closed', !value);
    handle?.setAttribute('aria-expanded', String(value));
    handle?.setAttribute('title', value ? '위로 밀거나 눌러서 메뉴 숨기기' : '아래로 끌거나 눌러서 메뉴 열기');
    setShown(value ? height : 0);
}

function applySizes() {
    for (const [key, size] of Object.entries(SIZES)) handle?.style.setProperty(size.css, String(settings[key]));
}

function applyEnabled() {
    body.classList.toggle('tbp-on', settings.enabled);
    body.classList.toggle('tbp-hide-chatbar', settings.enabled && settings.hideChatBar);
    root.style.setProperty('--tbp-handle-opacity', String(settings.handleOpacity));
    applySizes();
    if (settings.enabled) {
        measure();
        setOpen(drawerOpen());
    } else {
        body.classList.remove('tbp-hidden', 'tbp-closed', 'tbp-dragging');
        clearPaint();
        opened = false;
        drag = null;
    }
}

// ── 끌기 ─────────────────────────────────────────────────
// mode: handle = 손잡이(바로 끌기), bar = 열린 메뉴를 위로 밀기, edge = 숨긴 상태에서 채팅 맨 윗줄을 아래로 끌기
const START = { handle: 4, bar: 8, edge: 10 };
function startDrag(event, mode, target = event.currentTarget) {
    if (!settings.enabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
    // 손을 뗀 신호를 놓친 이전 끌기가 남아 있어도 새로 누르면 새로 시작한다(안 그러면 계속 안 내려옴)
    if (drag) body.classList.remove('tbp-dragging');
    drag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, startShown: shown, moved: false, mode, target };
    if (mode === 'handle') {
        event.preventDefault();
        target.setPointerCapture?.(event.pointerId);
    }
}

// 아직 끌기로 정하지 않은 손가락이 끌기 방향으로 충분히 움직였는지
function crossed(dx, dy) {
    const need = START[drag.mode];
    if (drag.mode === 'handle') return Math.abs(dy) >= need;
    if (Math.abs(dx) > Math.abs(dy)) return false;
    return drag.mode === 'bar' ? dy <= -need : dy >= need;
}

function beginMove(event) {
    drag.moved = true;
    body.classList.add('tbp-dragging');
    body.classList.remove('tbp-hidden');
    if (drag.mode !== 'handle') drag.target.setPointerCapture?.(event.pointerId);
}

function moveDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved) {
        if (!crossed(dx, dy)) return;
        beginMove(event);
    }
    event.preventDefault();
    setShown(drag.startShown + dy);
}

function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dy = event.clientY - drag.startY;
    // 폰이 바빠서 중간 움직임이 빠졌어도 손을 뗀 위치로 판단한다
    if (!drag.moved && event.type === 'pointerup' && crossed(event.clientX - drag.startX, dy)) drag.moved = true;
    const { moved, mode, startShown } = drag;
    drag = null;
    body.classList.remove('tbp-dragging');
    if (!moved) {
        if (mode === 'handle' && event.type === 'pointerup') setOpen(!opened); // 손잡이를 그냥 누르면 열고 닫기
        return;
    }
    swallowNextClick();
    if (event.type === 'pointercancel') return setOpen(opened);
    const final = clamp(startShown + dy);
    shown = final;
    setOpen(dy > 0 ? final > height * 0.25 : final > height * 0.75);
}

// 끌기를 마친 손가락이 아이콘 위에서 떨어져도 서랍이 열리지 않게
function swallowNextClick() {
    const block = event => { event.stopPropagation(); event.preventDefault(); };
    window.addEventListener('click', block, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', block, { capture: true }), 350);
}

// ── 채팅을 누르면 닫기 ───────────────────────────────────
function onAnyPointerDown(event) {
    if (!settings.enabled || !settings.closeOnChat || !opened || drag) return;
    if (!(event.target instanceof Element) || !event.target.closest('#sheld')) return;
    // 같은 터치로 서랍이 닫히는 경우가 있어서 조금 기다렸다가 판단
    setTimeout(() => { if (opened && !drag && !drawerOpen()) setOpen(false); }, 300);
}

// ── 서랍이 열리면 메뉴도 보이게 ─────────────────────────────
function watchDrawers() {
    let queued = false;
    const check = () => {
        queued = false;
        if (settings.enabled && !opened && drawerOpen()) setOpen(true);
    };
    const observer = new MutationObserver(() => {
        if (!queued) { queued = true; requestAnimationFrame(check); }
    });
    // 서랍은 상단 메뉴 안이나 #movingDivs에만 있으므로 그 둘만 본다(채팅 쪽 변화에는 반응하지 않게)
    for (const id of ['top-settings-holder', 'movingDivs']) {
        const element = document.getElementById(id);
        if (element) observer.observe(element, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
}

// ── 화면 만들기 ──────────────────────────────────────────
function buildHandle() {
    handle = document.createElement('div');
    handle.id = 'tbp-handle';
    handle.setAttribute('role', 'button');
    handle.setAttribute('aria-label', '상단 메뉴 열고 닫기');
    handle.tabIndex = 0;
    handle.addEventListener('pointerdown', event => startDrag(event, 'handle'));
    handle.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); setOpen(!opened); }
    });
    body.append(handle);

    for (const id of ['top-bar', 'top-settings-holder']) {
        document.getElementById(id)?.addEventListener('pointerdown', event => {
            if (!opened || event.target.closest?.('.drawer-content, input, select, textarea')) return;
            startDrag(event, 'bar');
        });
    }
    // 숨긴 상태에서는 채팅 맨 윗줄(Chat Top Bar 확장 줄)을 아래로 끌어도 열린다. 손잡이보다 훨씬 넓은 자리.
    document.addEventListener('pointerdown', event => {
        if (!settings.enabled || opened || !(event.target instanceof Element)) return;
        const zone = event.target.closest('#extensionTopBar, #extensionConnectionProfiles');
        if (!zone || event.target.closest('input, textarea')) return;
        startDrag(event, 'edge', zone);
    }, true);
    window.addEventListener('pointermove', moveDrag, { passive: false });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('pointerdown', onAnyPointerDown, true);
    window.addEventListener('resize', () => settings.enabled && measure());
}

function buildSettings() {
    const html = `
    <div id="tbp-settings" class="inline-drawer">
        <div class="inline-drawer-toggle inline-drawer-header">
            <b>Hide Top Bar</b>
            <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
        </div>
        <div class="inline-drawer-content">
            <label class="checkbox_label tbp-row"><input id="tbp-enabled" type="checkbox"> 상단 메뉴 숨기기</label>
            <div class="tbp-note">맨 위 가운데 손잡이를 아래로 끌거나 누르면 메뉴가 열립니다. 위로 밀면 다시 숨겨요.</div>
            <label class="checkbox_label tbp-row"><input id="tbp-close-chat" type="checkbox"> 채팅을 누르면 메뉴 닫기</label>
            <label class="checkbox_label tbp-row"><input id="tbp-hide-chatbar" type="checkbox"> Chat Top Bar 줄도 같이 숨기기</label>
            <div class="tbp-note">Chat Top Bar 확장이 있을 때만 쓰입니다. 메뉴를 열면 메뉴 아래에 같이 나옵니다.</div>
            <div class="tbp-row"><span>손잡이 진하기</span><input id="tbp-opacity" type="range" min="0.05" max="1" step="0.05"><span id="tbp-opacity-value"></span></div>
            ${Object.entries(SIZES).map(([key, size]) => `<div class="tbp-row"><span>${size.label}</span><input data-tbp-size="${key}" type="range" min="${size.min}" max="${size.max}" step="0.1"><span data-tbp-size-value="${key}"></span></div>`).join('')}
        </div>
    </div>`;
    const target = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    target?.insertAdjacentHTML('beforeend', html);

    const enabled = document.getElementById('tbp-enabled');
    const closeChat = document.getElementById('tbp-close-chat');
    const hideChatBar = document.getElementById('tbp-hide-chatbar');
    const opacity = document.getElementById('tbp-opacity');
    const opacityValue = document.getElementById('tbp-opacity-value');
    if (!enabled) return;
    enabled.checked = settings.enabled;
    closeChat.checked = settings.closeOnChat;
    hideChatBar.checked = settings.hideChatBar;
    opacity.value = String(settings.handleOpacity);
    opacityValue.textContent = `${Math.round(settings.handleOpacity * 100)}%`;

    enabled.addEventListener('change', () => { settings.enabled = enabled.checked; saveSettings(); applyEnabled(); });
    closeChat.addEventListener('change', () => { settings.closeOnChat = closeChat.checked; saveSettings(); });
    hideChatBar.addEventListener('change', () => { settings.hideChatBar = hideChatBar.checked; saveSettings(); applyEnabled(); });
    opacity.addEventListener('input', () => {
        settings.handleOpacity = Number(opacity.value);
        opacityValue.textContent = `${Math.round(settings.handleOpacity * 100)}%`;
        root.style.setProperty('--tbp-handle-opacity', String(settings.handleOpacity));
        saveSettings();
    });
    for (const key of Object.keys(SIZES)) {
        const slider = document.querySelector(`#tbp-settings [data-tbp-size="${key}"]`);
        const value = document.querySelector(`#tbp-settings [data-tbp-size-value="${key}"]`);
        const show = () => { value.textContent = `${Math.round(settings[key] * 100)}%`; };
        slider.value = String(settings[key]);
        show();
        slider.addEventListener('input', () => {
            settings[key] = Number(slider.value);
            show();
            applySizes();
            saveSettings();
        });
    }
}

let started = false;
function start() {
    if (started) return;
    started = true;
    loadSettings();
    buildHandle();
    buildSettings();
    watchDrawers();
    applyEnabled();
    // 글꼴·테마가 늦게 적용되면 높이가 바뀌므로 한 번 더 잼
    setTimeout(() => settings.enabled && measure(), 1500);
    const api = { open: () => setOpen(true), close: () => setOpen(false), toggle: () => setOpen(!opened) };
    globalThis.HideTopBar = api;
    globalThis.TopBarPull = api; // 예전 이름
}

const { eventSource, eventTypes } = ctx();
eventSource.on(eventTypes.APP_READY, start); // 이미 준비된 뒤라도 실리태번이 바로 한 번 불러 준다

/*
 * 메뉴 고르는 화면. 노래 '아무거나' 후렴에 맞춰 메뉴가 바뀌고, 멈추거나 후렴이 끝나면 그 메뉴로 정해짐
 */
(function () {
    'use strict';

    // 싫다고 할 때마다 밥그릇의 옷, 노래 빠르기, 춤의 크기가 바뀜
    const LOOKS = [
        { name: 'trot', rate: 1, energy: 1 },
        { name: 'techno', rate: 1.06, energy: 1.1 },
        { name: 'rock', rate: 1.12, energy: 1.25 },
        { name: 'gat', rate: 1.18, energy: 1.1 },
        { name: 'sad', rate: 0.88, energy: 0.6 },
        { name: 'worn', rate: 0.76, energy: 0.4 }
    ];
    const LAST_LOOK = LOOKS.length - 1;
    const CUP_NOODLE = { name: '컵라면', emoji: '🍜', isFromBoss: true };
    // 여섯 번 거절하면 나오는 사장님
    const BOSS_LOOK = 'boss';
    const BOSS_LINE = '여섯 번이나 싫다고요?';
    const BOSS_REPLIES = [
        { text: '죄송합니다', line: '괜찮아요 이거 드세요' },
        { text: '그래도 싫어요', style: 'line', line: '그냥 이거 드세요' }
    ];
    const CUSTOM_LINE = '네가 적은 것 중에서';
    const SENT_LINE = '친구가 고른 메뉴';

    // 노래의 마디 번호. 후렴 네 마디가 0 과 12 에서 시작하고, 24 부터는 나팔 반주로 끝남
    const HOOK_BARS = 4;
    const HOOK_STARTS = [0, 12];
    const VERSE = [0, 24];
    const BRASS = 24;
    const HOOK_LYRICS = ['아무 아무 아무거나', '짝 짝 짝 짝'];

    // 글자마다 칸을 나누면 보통 띄어쓰기는 폭이 사라져 안 줄어드는 빈칸을 씀
    const BLANK = '\u00a0';
    const MAX_NAME = 20;
    const DOUBLE_TAP = 250;
    const RAIN_COUNT = 16;

    const find = id => document.getElementById(id);
    const stage = find('song-stage');
    const intro = find('song-intro');
    const now = find('song-now');
    const title = find('song-title');
    const lyricBox = find('song-lyric');
    const buttonBox = find('song-buttons');
    const introButtons = [...buttonBox.children];
    const startButton = find('song-start');
    // 노래하는 동안에는 화면에서 빠지므로 미리 잡아 둠
    const flavorChips = [...document.querySelectorAll('[data-flavor]')];
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let round = createRound();
    let letterBoxes = [];
    let shownLyric = '';
    let isDrawing = false;
    // 친구가 보낸 메뉴로 들어온 사람은 다시 고를 때 원래 안내로 돌아감
    let resetIntro = () => { };

    function createRound(customNames) {
        return { used: new Set(), look: 0, menu: null, customNames, isRolling: false, section: null, flip: -1 };
    }

    /* ===== 진행 ===== */

    async function begin(source, customNames) {
        const opening = MenuSongPlayer.open();
        setButtons([{ text: '노래를 불러오는 중', style: 'wide', onClick: () => { } }]);
        await opening;
        MenuSongShare.track('menu_song_start', { source });
        round = createRound(customNames);
        intro.hidden = true;
        now.hidden = false;
    }

    async function start() {
        await begin('button');
        roll(HOOK_STARTS[0]);
    }

    // from 마디부터 후렴을 부르는 동안 메뉴가 반 박마다 바뀜
    function roll(from) {
        round.isRolling = true;
        round.flip = -1;
        round.landBar = HOOK_STARTS.findLast(start => start <= from) + HOOK_BARS;
        wear(round.look);
        title.classList.remove('landed');
        flipMenu();
        round.section = MenuSongPlayer.play({ from, loop: VERSE, rate: LOOKS[round.look].rate });
        const { section } = round;
        setTimeout(() => { if (round.section === section && MenuSongPlayer.isStuck()) land(); }, 1200);
        setButtons([{ text: '멈춰', style: 'wide', onClick: () => land('button') }]);
        if (!isDrawing) draw();
    }

    function land(by = 'song') {
        if (!round.isRolling) return;
        round.isRolling = false;
        round.used.add(round.menu.name);
        MenuSongPlayer.crash();
        MenuSongShare.track('menu_song_land', { menu_name: labelOf(round.menu), by });
        showOffer();
    }

    function showOffer() {
        showMenu();
        replay(title, 'landed');
        setLyric(round.menu.line);
        announce(`${round.menu.name} 어때요?`);
        setButtons([
            { text: '좋아, 먹자', onClick: accept },
            { text: '그건 좀 별론데', style: 'line', onClick: refuse }
        ]);
    }

    function refuse() {
        MenuSongPlayer.scratch();
        MenuSongShare.track('menu_song_refuse', { menu_name: labelOf(round.menu), refused: round.look + 1 });
        if (round.look === LAST_LOOK) {
            callBoss();
            return;
        }
        round.look += 1;
        // 두 번째부터는 후렴의 뒤 두 마디만 불러 빨리 정해지게 함
        roll(HOOK_STARTS[round.look % 2] + HOOK_BARS / 2);
    }

    // 노래를 끊고 사장님이 밥그릇을 밀어내며 나옴. 뭐라고 대답해도 컵라면을 줌
    function callBoss() {
        MenuSongPlayer.silence();
        MenuSongShare.track('menu_song_boss');
        stage.dataset.look = BOSS_LOOK;
        stage.dataset.mood = 'grumpy';
        find('song-count').textContent = `퇴짜 ${LOOKS.length}번`;
        round.menu = { name: '사장님 등장', emoji: '' };
        showMenu();
        replay(title, 'landed');
        setLyric(BOSS_LINE);
        announce(`사장님 등장. ${BOSS_LINE}`);
        setButtons(BOSS_REPLIES.map(({ text, style, line }) => ({
            text, style, onClick: () => {
                round.menu = { ...CUP_NOODLE, line };
                stage.dataset.mood = 'happy';
                finish(BOSS_LOOK);
            }
        })));
    }

    function accept() {
        MenuSongShare.track('menu_song_accept', { menu_name: labelOf(round.menu), refused: round.look });
        finish();
    }

    function finish(look = LOOKS[0].name) {
        const { menu } = round;
        round.section = MenuSongPlayer.play({ from: BRASS, rate: 1 });
        MenuSongPlayer.crash();
        stage.dataset.look = look;
        find('song-count').textContent = '오늘 메뉴';
        showMenu();
        replay(title, 'landed');
        setLyric(menu.line);
        rain(menu.emoji);
        announce(`오늘 메뉴는 ${menu.name}`);
        setButtons([
            { text: '카톡으로 보내기', style: 'wide', onClick: () => MenuSongShare.send(menu) },
            {
                text: '근처 식당 찾기', href: 'https://map.naver.com/p/search/' + encodeURIComponent(menu.name),
                onClick: () => MenuSongShare.track('menu_song_map', { menu_name: labelOf(menu) })
            },
            { text: '다시 고르기', style: 'line', onClick: () => round.customNames ? startCustom(round.customNames) : showIntro() }
        ]);
        if (!isDrawing) draw();
    }

    // 처음 화면으로. 국물·매운맛 고른 것은 그대로 남음
    function showIntro() {
        MenuSongPlayer.silence();
        resetIntro();
        stage.dataset.look = '';
        find('song-count').textContent = '';
        find('song-rain').replaceChildren();
        intro.hidden = false;
        now.hidden = true;
        buttonBox.replaceChildren(...introButtons);
        startButton.focus({ preventScroll: true });
    }

    /* ===== 메뉴 고르기 ===== */

    // 켜 둔 조건 단추. { soup: true, hot: false } 처럼 나옴
    function readFlavor() {
        const chosen = flavorChips.filter(chip => chip.getAttribute('aria-pressed') === 'true');
        return Object.fromEntries(chosen.map(({ dataset }) => [dataset.flavor, dataset.value === 'yes']));
    }

    function findCandidates() {
        if (round.customNames) return findCustom().map(name => createCustomMenu(name, CUSTOM_LINE));
        const flavor = Object.entries(readFlavor());
        const fresh = MENU_SONG_DATA.menus.filter(menu => !round.used.has(menu.name)
            && flavor.every(([kind, value]) => menu[kind] === value));
        const inTime = fresh.filter(menu => !MENU_SONG_DATA.time || menu.times.includes(MENU_SONG_DATA.time));
        return inTime.length ? inTime : fresh;
    }

    // 후보를 한 바퀴 다 거절하면 처음부터 다시 돌림
    function findCustom() {
        const names = round.customNames.filter(name => !round.used.has(name));
        if (names.length) return names;
        round.used.clear();
        return round.customNames;
    }

    function createCustomMenu(name, line) {
        return { name, emoji: '🍽️', line, isCustom: true };
    }

    // 방금 보인 메뉴가 이어서 또 나오지 않게 함
    function flipMenu() {
        const candidates = findCandidates();
        const others = candidates.filter(menu => !round.menu || menu.name !== round.menu.name);
        const list = others.length ? others : candidates;
        round.menu = list[Math.floor(Math.random() * list.length)];
        showMenu();
    }

    // 손님이 직접 적은 이름은 통계에 보내지 않음
    function labelOf(menu) {
        return menu.isCustom ? 'custom' : menu.name;
    }

    async function startCustom(names) {
        stage.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
        await begin('custom', names);
        roll(HOOK_STARTS[0]);
    }

    /* ===== 화면 ===== */

    // 바꾸기 전 글을 돌려줌
    function setIntro(...texts) {
        return ['song-heading', 'song-guide'].map((id, i) => {
            const before = find(id).textContent;
            find(id).textContent = texts[i];
            return before;
        });
    }

    function wear(look) {
        stage.dataset.look = LOOKS[look].name;
        find('song-count').textContent = look ? `퇴짜 ${look}번` : '';
    }

    function showMenu() {
        const { emoji, name } = round.menu;
        find('song-emoji').textContent = emoji;
        title.textContent = name;
        title.style.setProperty('--song-letters', measure(name));
    }

    // 글자 크기를 정하려고 셈. 띄어쓰기는 글자보다 좁음
    function measure(text) {
        return Math.max(3, [...text].reduce((sum, char) => sum + (char === ' ' ? 0.3 : 1), 0));
    }

    function announce(text) {
        find('song-status').textContent = text;
    }

    function replay(element, className) {
        element.classList.remove(className);
        void element.offsetWidth;
        element.classList.add(className);
    }

    // href 가 있으면 링크로 만듦
    function setButtons(list) {
        const hadFocus = buttonBox.contains(document.activeElement);
        const born = performance.now();
        const buttons = list.map(({ text, style, href, onClick }) => {
            const button = document.createElement(href ? 'a' : 'button');
            if (href) Object.assign(button, { href, target: '_blank', rel: 'noopener' });
            else button.type = 'button';
            button.className = 'song-button' + (style ? ' ' + style : '');
            button.textContent = text;
            // 같은 자리를 두 번 누른 손가락이 새로 바뀐 버튼까지 누르지 않게 함
            button.addEventListener('click', event => {
                if (performance.now() - born < DOUBLE_TAP) event.preventDefault();
                else onClick();
            });
            return button;
        });
        buttonBox.replaceChildren(...buttons);
        if (hadFocus) buttons[0].focus({ preventScroll: true });
    }

    function setLyric(text) {
        shownLyric = text;
        letterBoxes = [...text].map(char => {
            const box = document.createElement('span');
            box.textContent = char === ' ' ? BLANK : char;
            return box;
        });
        lyricBox.replaceChildren(...letterBoxes);
        lyricBox.style.setProperty('--song-letters', measure(text));
    }

    function rain(emoji) {
        if (isCalm) return;
        const drops = Array.from({ length: RAIN_COUNT }, (_, i) => {
            const drop = document.createElement('span');
            drop.textContent = emoji;
            drop.style.cssText = `left:${(i + Math.random()) * 100 / RAIN_COUNT}%;animation-delay:${Math.random() * 1.6}s;font-size:${24 + Math.random() * 22}px`;
            return drop;
        });
        find('song-rain').replaceChildren(...drops);
    }

    // 메뉴, 가사, 춤을 노래의 박자에 맞춤
    function draw() {
        const heard = MenuSongPlayer.look();
        isDrawing = Boolean(heard);
        if (!heard) {
            MenuSongBowl.rest();
            MenuSongBoss.rest();
            return;
        }
        requestAnimationFrame(draw);
        const isVoice = heard.bar < BRASS;
        const isHook = isVoice && HOOK_STARTS.some(start => heard.bar >= start && heard.bar < start + HOOK_BARS);
        const moment = { ...heard, isVoice, isHook };
        if (round.isRolling && heard.section === round.section) rollOn(moment);
        if (stage.dataset.look === BOSS_LOOK) {
            if (!isCalm) MenuSongBoss.dance(moment);
            return;
        }
        MenuSongBowl.sing(moment, MenuSongPlayer.loudness());
        if (!isCalm) MenuSongBowl.dance(moment, LOOKS[round.look].energy);
    }

    function rollOn({ beats, bar }) {
        if (bar >= round.landBar) {
            land();
            return;
        }
        const half = Math.floor(beats * 2);
        if (half === round.flip) return;
        round.flip = half;
        flipMenu();
        const lyric = HOOK_LYRICS[bar % 2];
        if (lyric !== shownLyric) setLyric(lyric);
        // 가사는 반 박에 한 글자, 박수는 한 박에 한 번
        paintLetters(bar % 2 ? Math.floor(half % 8 / 2) : half % 8);
    }

    function paintLetters(index) {
        letterBoxes.filter(box => box.textContent !== BLANK).forEach((box, i) => {
            box.className = i < index ? 'sung' : (i === index ? 'sung now' : '');
        });
    }

    /* ===== 소리 끄기와 조건 단추 ===== */

    function setMuted(muted) {
        MenuSongPlayer.setMuted(muted);
        const button = find('song-mute');
        button.textContent = muted ? '소리 켜기' : '소리 끄기';
        button.setAttribute('aria-pressed', muted);
    }

    function readMuted() {
        try { return localStorage.getItem('menuSongMuted') === 'yes'; } catch (error) { return false; }
    }

    find('song-mute').addEventListener('click', event => {
        const muted = event.currentTarget.getAttribute('aria-pressed') !== 'true';
        setMuted(muted);
        try { localStorage.setItem('menuSongMuted', muted ? 'yes' : 'no'); } catch (error) { /* 저장이 막힌 창에서는 기억만 못 함 */ }
    });
    setMuted(readMuted());

    // 국물 있게와 국물 없이는 같이 켜지지 않음
    flavorChips.forEach(chip => chip.addEventListener('click', () => {
        const isOn = chip.getAttribute('aria-pressed') === 'true';
        flavorChips.filter(other => other.dataset.flavor === chip.dataset.flavor).forEach(other => other.setAttribute('aria-pressed', false));
        chip.setAttribute('aria-pressed', !isOn);
    }));

    /* ===== 시작하는 길 네 가지: 버튼, 친구가 보낸 주소, 메뉴 목록, 직접 적은 후보 ===== */

    // 이미 정해진 메뉴는 돌리지 않고 바로 보여 줌
    async function playMenu(menu, source) {
        await begin(source);
        round.menu = menu;
        round.used.add(menu.name);
        wear(0);
        round.section = MenuSongPlayer.play({ from: HOOK_STARTS[0], loop: VERSE });
        showOffer();
        if (!isDrawing) draw();
    }

    function findSent() {
        const { shared, menus } = MENU_SONG_DATA;
        if (shared) return menus.find(menu => menu.name === shared.name);
        const name = (new URLSearchParams(location.hash.slice(1)).get('say') || '').trim();
        return name && name.length <= MAX_NAME ? createCustomMenu(name, SENT_LINE) : null;
    }

    const sent = findSent();
    if (sent) {
        const [heading, guide] = setIntro('친구가 메뉴를 보냈습니다', '싫으면 다른 메뉴로 바꿀 수 있습니다');
        resetIntro = () => setIntro(heading, guide);
        setButtons([{ text: '노래 듣기', style: 'wide', onClick: () => playMenu(sent, 'shared') }]);
    }
    startButton.addEventListener('click', start);

    document.querySelectorAll('[data-song]').forEach(button => button.addEventListener('click', () => {
        const menu = MENU_SONG_DATA.menus.find(item => item.name === button.dataset.song);
        stage.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
        playMenu(menu, 'list');
    }));

    // 화면을 다 받은 뒤에 노래를 받아 첫 화면이 늦어지지 않게 함
    if (document.readyState === 'complete') MenuSongPlayer.preload();
    else window.addEventListener('load', MenuSongPlayer.preload);

    window.MenuSong = { startCustom };
})();

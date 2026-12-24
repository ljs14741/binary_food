/*
 * 메뉴 고르는 화면. 들어오면 노래 '아무거나' 후렴에 맞춰 메뉴가 바로 돌고, 멈추면 그 메뉴로 정해짐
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
    const CUSTOM_LINE = '네가 담은 것 중에서';
    const STOP_BUTTON = { text: '멈춰', style: 'wide', onClick: () => land('button') };
    const SOUND_BUTTONS = { on: '소리 끄기', off: '소리 켜기', wait: '노래 듣기' };
    const SENT_HEADING = '친구가 보낸 메뉴';
    const SENT_LINE = '이거 먹자고 합니다';

    // 노래의 마디 번호. 1절(0~13), 나팔 연주(14~17), 가사의 메뉴만 다른 2절(18~31), 나팔 연주(32~39.5) 차례
    const HOOK_BARS = 4;
    const HOOK_STARTS = [0, 7, 18, 25];
    // '아 그건 좀 별론데' 두 마디. 12 는 여자 코러스. 30 에서도 부르지만 거기는 되풀이할 때 처음으로 돌아가는 자리라 안 씀
    const REFUSAL_BARS = 2;
    const REFUSAL_STARTS = [12, 5, 23];
    const VERSE = [0, 32];
    const INTERLUDE = [14, 18];
    const BRASS = 32;
    const WHOLE_SONG = [0, 39.5];

    // 글자를 부르는 때. 그 줄이 시작한 뒤로 몇 번째 반 박인지. 안 적은 줄은 반 박에 한 글자
    const EACH_BEAT = [0, 2, 4, 6];
    const REFUSAL = [2, 4, 5, 6, 8, 10, 12];
    const LYRICS = [
        ...createVerse(0, '김치찌개 먹자니까'),
        ...createNotes(INTERLUDE[0], INTERLUDE[1]),
        ...createVerse(18, '돈까스를 먹자니까'),
        ...createNotes(BRASS, WHOLE_SONG[1])
    ];

    // 글자마다 칸을 나누면 보통 띄어쓰기는 폭이 사라져 안 줄어드는 빈칸을 씀
    const BLANK = '\u00a0';
    const MAX_NAME = 20;
    const MUTED_KEY = 'menuSongMuted';
    const DOUBLE_TAP = 250;
    const RAIN_COUNT = 16;

    const find = id => document.getElementById(id);
    const stage = find('song-stage');
    const heading = find('song-heading');
    const defaultHeading = heading.textContent;
    const title = find('song-title');
    const lyricBox = find('song-lyric');
    const buttonBox = find('song-buttons');
    const flavorBox = find('song-flavors');
    const ownLink = find('song-own-link');
    // 노래하는 동안에는 화면에서 빠지므로 미리 잡아 둠
    const flavorChips = [...document.querySelectorAll('[data-flavor]')];
    const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    let round = createRound();
    let letterBoxes = [];
    let shownLyric = '';
    let isDrawing = false;
    let isOpening = false;
    let isMuted = readMuted();

    function createRound(customNames) {
        return { used: new Set(), look: 0, menu: null, customNames, isRolling: false, section: null, flip: -1 };
    }

    /* ===== 가사 ===== */

    function createVerse(start, menuLine) {
        return [
            ...createHook(start),
            { bar: start + 4, text: '뭐든 좋다 해 놓고' },
            { bar: start + 5, text: '아 그건 좀 별론데', times: REFUSAL },
            ...createHook(start + 7),
            { bar: start + 11, text: menuLine },
            { bar: start + 12, text: '아 그건 좀 별론데', times: REFUSAL }
        ];
    }

    function createHook(start) {
        return [0, 2].flatMap(bar => [
            { bar: start + bar, text: '아무 아무 아무거나' },
            { bar: start + bar + 1, text: '짝 짝 짝 짝', times: EACH_BEAT }
        ]);
    }

    function createNotes(start, end) {
        return Array.from({ length: Math.ceil(end - start) }, (_, i) => ({ bar: start + i, text: '♪ ♪ ♪ ♪', times: EACH_BEAT }));
    }

    /* ===== 진행 ===== */

    /*
     * 첫 화면. 누르지 않아도 메뉴가 돌고, 노래는 멈출 때까지 처음부터 끝까지 되풀이함. 친구가 보낸 메뉴가 있으면 돌리지 않고 보여 줌.
     * 다시 고를 때도 여기로 오고, 국물·매운맛 고른 것은 그대로 남음
     */
    function showOpening(sent) {
        isOpening = true;
        round = createRound();
        heading.textContent = sent ? SENT_HEADING : defaultHeading;
        stage.dataset.look = '';
        stage.dataset.opening = '';
        find('song-count').textContent = '';
        find('song-rain').replaceChildren();
        title.classList.remove('landed');
        if (sent) {
            round.menu = sent;
            round.used.add(sent.name);
            showOffer();
        } else {
            round.isRolling = true;
            round.landBar = Infinity;
            flipMenu();
            setButtons([STOP_BUTTON]);
            buttonBox.prepend(flavorBox);
            buttonBox.append(ownLink);
        }
        round.section = MenuSongPlayer.play({ from: WHOLE_SONG[0], loop: WHOLE_SONG });
        if (!isDrawing) draw();
    }

    function leaveOpening(source) {
        if (!isOpening) return;
        isOpening = false;
        delete stage.dataset.opening;
        MenuSongShare.track('menu_song_start', { source });
    }

    // 첫 화면 밖의 단추에서 시작할 때 씀
    function begin(source, customNames) {
        stage.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth' });
        MenuSongPlayer.open();
        isOpening = true;
        leaveOpening(source);
        round = createRound(customNames);
    }

    // from 마디부터 bars 마디를 부르는 동안 메뉴가 반 박마다 바뀜
    function roll(from, bars) {
        round.isRolling = true;
        round.flip = -1;
        round.landBar = from + bars;
        wear(round.look);
        title.classList.remove('landed');
        flipMenu();
        round.section = MenuSongPlayer.play({ from, loop: VERSE, rate: LOOKS[round.look].rate });
        setButtons([STOP_BUTTON]);
        if (!isDrawing) draw();
    }

    function land(by = 'song') {
        if (!round.isRolling) return;
        round.isRolling = false;
        round.used.add(round.menu.name);
        if (isOpening) {
            leaveOpening('stop');
            wear(0);
        }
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
        leaveOpening('shared');
        MenuSongPlayer.scratch();
        MenuSongShare.track('menu_song_refuse', { menu_name: labelOf(round.menu), refused: round.look + 1 });
        if (round.look === LAST_LOOK) {
            callBoss();
            return;
        }
        round.look += 1;
        // 노래가 '아 그건 좀 별론데' 로 받아침. 다 부른 뒤에 메뉴가 정해져 말이 중간에 안 잘림
        roll(REFUSAL_STARTS[(round.look - 1) % REFUSAL_STARTS.length], REFUSAL_BARS);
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
        leaveOpening('shared');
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
            { text: '다시 고르기', style: 'line', onClick: () => round.customNames ? startCustom(round.customNames) : showOpening() }
        ]);
        if (!isDrawing) draw();
    }

    /* ===== 메뉴 고르기 ===== */

    // 켜 둔 조건 단추. { soup: true, hot: false } 처럼 나옴
    function readFlavor() {
        const chosen = flavorChips.filter(chip => chip.getAttribute('aria-pressed') === 'true');
        return Object.fromEntries(chosen.map(({ dataset }) => [dataset.flavor, dataset.value === 'yes']));
    }

    function findCandidates() {
        if (round.customNames) return findCustom().map(findOrCreate);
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

    // 담은 이름이 메뉴 목록에 있으면 그 메뉴의 그림과 한 줄을 씀
    function findOrCreate(name) {
        return MENU_SONG_DATA.menus.find(menu => menu.name === name) || createCustomMenu(name, CUSTOM_LINE);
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

    function startCustom(names) {
        begin('custom', names);
        roll(HOOK_STARTS[0], HOOK_BARS);
    }

    /* ===== 화면 ===== */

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
        const isVoice = heard.bar < BRASS && !(heard.bar >= INTERLUDE[0] && heard.bar < INTERLUDE[1]);
        const hookStart = HOOK_STARTS.find(start => heard.bar >= start && heard.bar < start + HOOK_BARS);
        const isHook = hookStart !== undefined;
        // 후렴은 한 마디 부르고 한 마디 손뼉 치기를 되풀이함
        const isClap = isHook && (heard.bar - hookStart) % 2 === 1;
        const moment = { ...heard, isVoice, isHook, isClap };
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
        // 첫 화면은 읽을 수 있게 한 박에 한 번, 움직임을 줄인 기기는 두 박에 한 번 바꿈
        if (half % (isCalm ? 4 : isOpening ? 2 : 1) === 0) flipMenu();
        const line = LYRICS.findLast(item => item.bar <= bar);
        if (line.text !== shownLyric) setLyric(line.text);
        const passed = half - line.bar * 8;
        paintLetters(line.times ? line.times.findLastIndex(time => time <= passed) : passed);
    }

    function paintLetters(index) {
        letterBoxes.filter(box => box.textContent !== BLANK).forEach((box, i) => {
            box.className = i < index ? 'sung' : (i === index ? 'sung now' : '');
        });
    }

    /* ===== 소리와 조건 단추 ===== */

    function readMuted() {
        try { return localStorage.getItem(MUTED_KEY) === 'yes'; } catch (error) { return false; }
    }

    function setMuted(muted) {
        isMuted = muted;
        MenuSongPlayer.setMuted(muted);
        showSound();
    }

    // 브라우저가 소리를 막고 있으면(wait) 누르면 노래가 나온다고 알림
    function showSound() {
        const canHear = MenuSongPlayer.canHear();
        const sound = isMuted ? 'off' : (canHear ? 'on' : 'wait');
        if (sound === 'on' && !stage.dataset.heard) {
            stage.dataset.heard = 'yes';
            MenuSongShare.track('menu_song_sound', { how: navigator.userActivation?.hasBeenActive === false ? 'auto' : 'touch' });
        }
        stage.dataset.sound = sound;
        find('song-mute').textContent = SOUND_BUTTONS[sound];
    }

    find('song-mute').addEventListener('click', () => {
        setMuted(stage.dataset.sound === 'on');
        try { localStorage.setItem(MUTED_KEY, isMuted ? 'yes' : 'no'); } catch (error) { /* 저장이 막힌 창에서는 기억만 못 함 */ }
    });
    MenuSongPlayer.watch(showSound);
    // 무대 어디를 눌러도 막혀 있던 소리가 켜짐. 누른 단추가 할 일보다 먼저 켬
    stage.addEventListener('click', () => MenuSongPlayer.open(), true);

    // 국물 있게와 국물 없이는 같이 켜지지 않음
    flavorChips.forEach(chip => chip.addEventListener('click', () => {
        const isOn = chip.getAttribute('aria-pressed') === 'true';
        flavorChips.filter(other => other.dataset.flavor === chip.dataset.flavor).forEach(other => other.setAttribute('aria-pressed', false));
        chip.setAttribute('aria-pressed', !isOn);
        flipMenu();
    }));

    /* ===== 시작하는 길 네 가지: 첫 화면, 친구가 보낸 주소, 메뉴 목록, 직접 담은 후보 ===== */

    // 이미 정해진 메뉴는 돌리지 않고 바로 보여 줌
    function playMenu(menu, source) {
        begin(source);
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

    document.querySelectorAll('[data-song]').forEach(button => button.addEventListener('click', () => {
        const menu = MENU_SONG_DATA.menus.find(item => item.name === button.dataset.song);
        playMenu(menu, 'list');
    }));

    setMuted(isMuted);
    showOpening(findSent());
    // 화면을 다 받은 뒤에 노래를 받아 첫 화면이 늦어지지 않게 함
    if (document.readyState === 'complete') MenuSongPlayer.open();
    else window.addEventListener('load', MenuSongPlayer.open);

    window.MenuSong = { startCustom };
})();

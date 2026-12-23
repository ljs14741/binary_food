/*
 * 손님이 누르거나 적은 후보를 쪽지로 모아 두었다가 밥그릇에게 보냄
 */
(function () {
    'use strict';

    const MIN_NAMES = 2;
    const MAX_NAMES = 10;
    const PICK_COUNT = 8;

    const find = id => document.getElementById(id);
    const input = find('song-own-name');
    const drawButton = find('song-own-draw');
    const pickBox = find('song-own-picks');
    let names = [];
    let waiting = [];

    // 때별 화면에서는 그때 먹는 메뉴만 권함
    function findPicks() {
        const { menus, time } = MENU_SONG_DATA;
        return menus.filter(menu => !time || menu.times.includes(time));
    }

    // 섞어 둔 메뉴를 차례로 꺼냄. 다 꺼내면 다시 섞음
    function takePick() {
        const shown = [...pickBox.children].map(pick => pick.dataset.name);
        const isFree = menu => !names.includes(menu.name) && !shown.includes(menu.name);
        waiting = waiting.filter(isFree);
        if (!waiting.length) {
            waiting = findPicks().filter(isFree).map(menu => ({ ...menu, order: Math.random() })).sort((a, b) => a.order - b.order);
        }
        return waiting.pop();
    }

    // 누른 자리에는 새 메뉴가 들어와 계속 고를 수 있음
    function createPick({ name, emoji }) {
        const pick = document.createElement('button');
        pick.type = 'button';
        pick.dataset.name = name;
        pick.textContent = `${emoji} ${name}`;
        pick.addEventListener('click', () => {
            if (names.length === MAX_NAMES) return;
            add(name);
            const next = takePick();
            if (!next) {
                pick.remove();
                return;
            }
            const fresh = createPick(next);
            pick.replaceWith(fresh);
            fresh.focus({ preventScroll: true });
        });
        return pick;
    }

    function showPicks() {
        const picks = Array.from({ length: PICK_COUNT }, takePick).filter(Boolean);
        pickBox.replaceChildren(...picks.map(createPick));
    }

    function add(name) {
        if (!name || names.includes(name) || names.length === MAX_NAMES) return;
        names.push(name);
        const item = document.createElement('li');
        const note = document.createElement('button');
        note.type = 'button';
        note.textContent = name;
        note.setAttribute('aria-label', `${name} 빼기`);
        note.addEventListener('click', () => {
            names = names.filter(other => other !== name);
            item.remove();
            showCount();
            // 폰 자판이 튀어나오지 않게 적는 칸 대신 버튼으로 옮김
            find('song-own-more').focus({ preventScroll: true });
        });
        item.append(note);
        find('song-own-notes').append(item);
        showCount();
    }

    function showCount() {
        const isFull = names.length === MAX_NAMES;
        input.disabled = isFull;
        input.placeholder = isFull ? '열 개를 다 채웠습니다' : '여기 없으면 직접 적기';
        drawButton.disabled = names.length < MIN_NAMES;
        drawButton.textContent = drawButton.disabled ? '두 개 이상 담아 주세요' : `${names.length}개 중에서 뽑기`;
    }

    find('song-own-form').addEventListener('submit', event => {
        event.preventDefault();
        add(input.value.trim());
        input.value = '';
    });

    // 적어 놓고 넣기를 안 누른 이름도 후보에 넣음
    drawButton.addEventListener('click', () => {
        add(input.value.trim());
        input.value = '';
        MenuSong.startCustom(names);
    });

    find('song-own-more').addEventListener('click', showPicks);
    showPicks();
})();

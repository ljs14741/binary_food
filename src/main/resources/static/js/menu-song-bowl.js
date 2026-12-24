/*
 * 밥그릇의 춤과 입. 노래가 몇 번째 박자인지 받아 그 순간의 자세를 그림
 */
const MenuSongBowl = (function () {
    'use strict';

    const CLOSED = [16, 3.5];
    const VOWELS = { a: [20, 21], u: [8, 9], eo: [15, 16] };
    // '아무 아무 아무거나' 여덟 글자의 입 모양. 반 박에 하나씩
    const HOOK_MOUTHS = ['a', 'u', 'a', 'u', 'a', 'u', 'eo', 'a'];
    const BODY_MIDDLE = 160;
    const FLOOR = 246;

    const find = id => document.getElementById(id);
    let mouth = CLOSED;

    const wave = (beats, length) => Math.sin(beats * Math.PI * 2 / length);

    // 몸짓마다 옆으로 x, 뛰는 높이 hop, 기울기 tilt, 옆모습으로 도는 정도 turn
    const DANCES = {
        sing: beats => ({ x: wave(beats, 4) * 10, hop: 10, tilt: wave(beats, 4) * 8 }),
        clap: () => ({ x: 0, hop: 30, tilt: 0 }),
        step: beats => ({ x: wave(beats, 4) * 34, hop: 14, tilt: wave(beats, 4) * -6 }),
        shake: beats => ({ x: wave(beats, 1) * 9, hop: 6, tilt: wave(beats, 2) * 12 }),
        spin: beats => ({ x: 0, hop: 16, tilt: 0, turn: Math.cos((beats % 4) * Math.PI / 2) })
    };
    const VERSE = ['step', 'step', 'shake', 'spin'];

    function chooseDance({ bar, isHook, isClap }) {
        if (isHook) return isClap ? 'clap' : 'sing';
        return VERSE[bar % VERSE.length];
    }

    function dance(moment, energy) {
        const { beats } = moment;
        const { x, hop, tilt, turn = 1 } = DANCES[chooseDance(moment)](beats);
        const height = Math.abs(Math.sin(beats * Math.PI));
        // 땅에 닿는 순간 납작해짐
        const squash = 1 - (1 - height) ** 3 * 0.09 * energy;
        const y = -height * hop * energy;
        const left = x * energy;
        find('song-body').setAttribute('transform',
            `translate(${left + BODY_MIDDLE} ${y + FLOOR}) rotate(${tilt * energy}) scale(${(2 - squash) * turn} ${squash}) translate(${-BODY_MIDDLE} ${-FLOOR})`);
        moveLegs(left, y, Math.floor(beats) % 2 ? [9, 0] : [0, 9]);
    }

    function moveLegs(x, y, [leftLift, rightLift]) {
        find('song-leg-left').setAttribute('d', `M${130 + x} ${240 + y}L${130 + x * 0.6} ${280 - leftLift}h-14`);
        find('song-leg-right').setAttribute('d', `M${190 + x} ${240 + y}L${190 + x * 0.6} ${280 - rightLift}h14`);
    }

    function sing({ beats, isHook, isClap, isVoice }, loudness) {
        let target = CLOSED;
        if (isHook && !isClap) {
            const half = beats * 2 % 8;
            if (half % 1 < 0.8) target = VOWELS[HOOK_MOUTHS[Math.floor(half)]];
        } else if (isVoice && !isHook) {
            const size = Math.min(1, Math.max(0, (loudness - 0.45) * 4));
            target = [14 + size * 6, 4 + size * 16];
        }
        moveMouth(target, 0.5);
    }

    function moveMouth(target, speed) {
        mouth = mouth.map((size, i) => size + (target[i] - size) * speed);
        const [width, height] = mouth;
        setAttributes('song-mouth', { rx: width, ry: height });
        setAttributes('song-tongue', { rx: width * 0.55, ry: height * 0.4, cy: 200 + height * 0.5 });
    }

    function setAttributes(id, attributes) {
        Object.entries(attributes).forEach(([name, value]) => find(id).setAttribute(name, value));
    }

    function rest() {
        find('song-body').removeAttribute('transform');
        moveLegs(0, 0, [0, 0]);
        moveMouth(CLOSED, 1);
    }

    return { dance, sing, rest };
})();

/*
 * 사장님의 춤. 컵라면을 들고 박자마다 까딱이고 고개를 좌우로 흔듦
 */
const MenuSongBoss = (function () {
    'use strict';

    const FLOOR = 285;
    const NECK = 186;
    const MIDDLE = 160;

    const move = (id, value) => document.getElementById(id).setAttribute('transform', value);

    function dance({ beats }) {
        const height = Math.abs(Math.sin(beats * Math.PI));
        const squash = 0.95 + height * 0.06;
        const sway = Math.sin(beats * Math.PI / 2);
        move('song-boss-body', `translate(${MIDDLE + sway * 8} ${FLOOR}) scale(${2 - squash} ${squash}) translate(${-MIDDLE} ${-FLOOR})`);
        move('song-boss-head', `rotate(${sway * 7} ${MIDDLE} ${NECK})`);
        move('song-boss-cup', `translate(0 ${-height * 7})`);
    }

    function rest() {
        ['song-boss-body', 'song-boss-head', 'song-boss-cup'].forEach(id => document.getElementById(id).removeAttribute('transform'));
    }

    return { dance, rest };
})();

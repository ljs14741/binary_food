/*
 * 노래 '아무거나' 재생. 누른 때 바로 끊지 않고 다음 박자에 맞춰 다른 마디로 건너뜀
 */
const MenuSongPlayer = (function () {
    'use strict';

    const SONG_URL = '/audio/amu-song.mp3?v=2';
    // 녹음한 노래를 재서 얻은 값. 한 마디는 네 박
    const FIRST_BEAT = 0.401;
    const BEAT = 60 / 132.96;
    const SONG_LENGTH = 71.87;
    const VOLUME = 0.85;
    const FADE = 0.02;
    const READY = 0.05;
    const SILENT_MOUTH = 0.4;

    let context = null;
    let output = null;
    let analyser = null;
    let waves = null;
    let song = null;
    let download = null;
    let section = null;
    let waiting = null;
    let isMuted = false;
    let tellHearing = () => { };

    /*
     * 소리 장치를 켜고 노래를 준비함. 누르기 전에는 소리를 막는 브라우저가 많아 누를 때마다 다시 부름.
     * 소리 없이 돌던 구간이 있으면 그때부터 소리를 냄
     */
    function open() {
        if (!context) connect();
        // 아이폰은 무음 스위치가 켜져 있으면 이 표시가 있어야 노래로 보고 소리를 냄
        if (navigator.audioSession && navigator.userActivation?.hasBeenActive) navigator.audioSession.type = 'playback';
        if (!document.hidden) context.resume().then(startHearing);
        loadSong().then(startHearing);
    }

    // 노래를 못 받아도 메뉴는 고를 수 있게 소리 없는 노래로 진행함
    function loadSong() {
        if (!download) download = fetch(SONG_URL)
            .then(response => response.arrayBuffer())
            .then(file => context.decodeAudioData(file))
            .catch(() => context.createBuffer(1, Math.ceil(SONG_LENGTH * context.sampleRate), context.sampleRate))
            .then(sound => { song = sound; });
        return download;
    }

    function canHear() {
        return Boolean(song) && context.state === 'running';
    }

    function startHearing() {
        if (section && section.isSilent && canHear()) sound(section);
        tellHearing();
    }

    // 소리가 나기 시작하거나 끊길 때 부를 함수
    function watch(listener) {
        tellHearing = listener;
    }

    function connect() {
        context = new (window.AudioContext || window.webkitAudioContext)();
        context.addEventListener('statechange', () => tellHearing());
        output = context.createGain();
        output.connect(context.destination);
        analyser = context.createAnalyser();
        analyser.fftSize = 1024;
        waves = new Uint8Array(analyser.frequencyBinCount);
        applyMute();
    }

    function applyMute() {
        if (output) output.gain.value = isMuted ? 0 : VOLUME;
    }

    function setMuted(muted) {
        isMuted = muted;
        applyMute();
    }

    /*
     * from 마디부터 부름. loop 는 되풀이할 [첫 마디, 끝 마디], rate 는 빠르기.
     * 소리를 낼 수 없으면 소리 없이 박자만 감. 돌려주는 값은 look 이 지금 어느 구간인지 알려 줄 때 씀
     */
    function play({ from, loop, rate = 1 }) {
        const before = section;
        section = { from, loop, rate, isSilent: true, start: performance.now() / 1000 };
        waiting = null;
        if (canHear()) sound(section, before);
        else if (before && !before.isSilent) stop(before, context.currentTime);
        return section;
    }

    function sound(next, before) {
        const { from, loop, rate } = next;
        const isJoined = Boolean(before) && !before.isSilent;
        const start = isJoined ? findNextBeat(before) : context.currentTime + READY;
        if (isJoined) {
            stop(before, start);
            waiting = { section: before, until: start };
        }
        const source = context.createBufferSource();
        const gain = context.createGain();
        source.buffer = song;
        source.playbackRate.value = rate;
        if (loop) Object.assign(source, { loop: true, loopStart: toSeconds(loop[0]), loopEnd: toSeconds(loop[1]) });
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(1, start + FADE);
        source.connect(gain);
        gain.connect(output);
        gain.connect(analyser);
        source.start(start, toSeconds(from));
        Object.assign(next, { source, gain, start, isSilent: false });
    }

    function stop({ source, gain }, time) {
        gain.gain.cancelScheduledValues(time);
        gain.gain.setValueAtTime(1, time);
        gain.gain.linearRampToValueAtTime(0, time + FADE);
        source.stop(time + FADE);
    }

    function silence() {
        if (section && !section.isSilent) stop(section, context.currentTime);
        section = null;
        waiting = null;
    }

    function toSeconds(bar) {
        return FIRST_BEAT + bar * 4 * BEAT;
    }

    // 끊는 소리가 박자에 묻히게 다음 박자를 찾음
    function findNextBeat({ start, rate }) {
        const now = context.currentTime + READY;
        if (now < start) return now;
        const beat = BEAT / rate;
        return start + Math.ceil((now - start) / beat) * beat;
    }

    // 화면이 지금 그려야 할 것. 블루투스 이어폰처럼 소리가 늦게 나오는 만큼 화면도 늦춤
    function look() {
        if (!section) return null;
        const time = section.isSilent ? performance.now() / 1000 : context.currentTime - (context.outputLatency || 0);
        const shown = waiting && time < waiting.until ? waiting.section : section;
        const { from, loop, rate, start } = shown;
        let beats = from * 4 + Math.max(0, time - start) * rate / BEAT;
        if (loop && beats >= loop[1] * 4) beats = loop[0] * 4 + (beats - loop[0] * 4) % ((loop[1] - loop[0]) * 4);
        const isOver = !loop && toSeconds(beats / 4) >= SONG_LENGTH;
        return isOver ? null : { section: shown, beats, bar: Math.floor(beats / 4) };
    }

    // 사람 목소리가 있는 높이(300~3000Hz)의 크기. 0~1. 소리가 없을 때는 반 박마다 입을 벌림
    function loudness() {
        if (!section || section.isSilent) return SILENT_MOUTH * (1 - look()?.beats * 2 % 1 || 0);
        analyser.getByteFrequencyData(waves);
        const step = context.sampleRate / analyser.fftSize;
        const voice = waves.subarray(Math.round(300 / step), Math.round(3000 / step));
        return voice.reduce((sum, value) => sum + value, 0) / voice.length / 255;
    }

    // 메뉴가 정해질 때 심벌
    function crash() {
        const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = buffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = (Math.random() * 2 - 1) * Math.exp(-i / samples.length * 6);
        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        source.buffer = buffer;
        filter.type = 'highpass';
        filter.frequency.value = 4500;
        source.connect(filter).connect(createVolume(0.35)).connect(output);
        source.start();
        slide(130, 45, 0.25, 'sine', 0.8);
    }

    // 싫다고 할 때 레코드판 긁는 소리
    function scratch() {
        slide(900, 90, 0.2, 'sawtooth', 0.25);
    }

    function slide(high, low, length, type, level) {
        const time = context.currentTime;
        const oscillator = context.createOscillator();
        const volume = createVolume(level);
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(high, time);
        oscillator.frequency.exponentialRampToValueAtTime(low, time + length);
        volume.gain.exponentialRampToValueAtTime(0.001, time + length);
        oscillator.connect(volume).connect(output);
        oscillator.start(time);
        oscillator.stop(time + length);
    }

    function createVolume(level) {
        const volume = context.createGain();
        volume.gain.setValueAtTime(level, context.currentTime);
        return volume;
    }

    document.addEventListener('visibilitychange', () => {
        if (!context) return;
        if (document.hidden) context.suspend();
        else open();
    });

    return { open, canHear, watch, play, silence, look, loudness, crash, scratch, setMuted };
})();

/*
 * 메뉴송 보내기와 GA 이벤트. 카톡 → 휴대폰 공유 창 → 링크 복사 순서로 되는 것을 씀
 */
const MenuSongShare = (function () {
    'use strict';

    const PAGE_URL = 'https://food.binaryworld.kr/';
    // 카톡은 가로로 긴 그림의 양옆을 잘라서 정사각형을 따로 씀
    const KAKAO_IMAGE = { imageUrl: 'https://food.binaryworld.kr/img/menu-song-kakao.png', imageWidth: 800, imageHeight: 800 };
    const toastBox = document.getElementById('song-toast');
    let toastTimer = 0;

    function track(name, params) {
        if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    }

    function toast(text) {
        toastBox.textContent = text;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { toastBox.textContent = ''; }, 4000);
    }

    // 손님이 직접 적은 이름은 서버에 남지 않게 # 뒤에 붙임
    function buildUrl(menu, source) {
        const known = menu.isCustom ? {} : { song: menu.name };
        const params = new URLSearchParams({ ...known, utm_source: source, utm_medium: 'share', utm_campaign: 'menu_song' });
        const typed = menu.isCustom ? '#' + new URLSearchParams({ say: menu.name }) : '';
        return PAGE_URL + '?' + params + typed;
    }

    function buildTitle(menu) {
        return menu.isFromBoss ? '여섯 번 싫다고 했더니 사장님이 컵라면을 줬다' : `오늘은 ${menu.name} 먹자`;
    }

    function send(menu) {
        if (sendKakao(menu)) {
            track('menu_song_share', { method: 'kakao' });
            return;
        }
        if (navigator.share) {
            track('menu_song_share', { method: 'sheet' });
            navigator.share({ text: buildTitle(menu), url: buildUrl(menu, 'sheet') }).catch(error => {
                if (error.name !== 'AbortError') copyLink(menu);
            });
            return;
        }
        track('menu_song_share', { method: 'copy' });
        copyLink(menu);
    }

    function sendKakao(menu) {
        if (!window.Kakao) return false;
        const url = buildUrl(menu, 'kakao');
        const link = { mobileWebUrl: url, webUrl: url };
        try {
            if (!Kakao.isInitialized()) Kakao.init(MENU_SONG_DATA.kakaoJsKey);
            Kakao.Share.sendDefault({
                objectType: 'feed',
                content: { title: buildTitle(menu), description: '밥그릇이 노래하며 기다립니다', ...KAKAO_IMAGE, link },
                buttons: [{ title: '노래 듣기', link }]
            });
            return true;
        } catch (error) {
            return false;
        }
    }

    function copyLink(menu) {
        const url = buildUrl(menu, 'copy');
        const done = () => toast('링크를 복사했습니다. 카톡에 붙여 넣으세요');
        const fail = () => { copyWithSelection(url) ? done() : toast(url); };
        if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, fail);
        else fail();
    }

    // 클립보드 API 가 막힌 앱 안 브라우저용
    function copyWithSelection(text) {
        const area = document.createElement('textarea');
        area.value = text;
        area.readOnly = true;
        area.style.cssText = 'position:fixed;top:0;opacity:0';
        document.body.appendChild(area);
        area.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } catch (error) { copied = false; }
        area.remove();
        return copied;
    }

    return { send, track };
})();

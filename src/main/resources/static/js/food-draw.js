/*
 * 빠른 뽑기와 직접 고르기. 뽑기는 서버가 고르고, 직접 적은 후보는 화면에서 고름
 */
(function () {
    'use strict';

    const find = id => document.getElementById(id);
    const extraFoods = find('additionalFoods');
    const removeButton = find('removeFoodBtn');

    async function draw(url, resultId) {
        const result = find(resultId);
        try {
            const response = await fetch(url);
            if (!response.ok) throw new Error(response.status);
            const food = await response.json();
            result.textContent = food.foodCategoryName || food.foodName;
        } catch (error) {
            result.textContent = '뽑지 못했습니다. 잠시 뒤 다시 눌러 주세요';
        }
    }

    // 버튼, 부를 주소, 결과가 뜰 칸
    [
        ['randomCategoryBtn', '/food/randomCategory', 'randomCategoryName'],
        ['randomFoodBtn', '/food/randomFood', 'randomFoodName1'],
        ['randomLunchBtn', '/food/randomLunch', 'randomLunchName'],
        ['randomSnacksBtn', '/food/randomSnacks', 'randomSnacksName']
    ].forEach(([button, url, result]) => find(button).addEventListener('click', () => draw(url, result)));

    find('randomFoodFormBtn').addEventListener('click', () =>
        draw('/food/randomFood?categoryId=' + find('categoryId').value, 'randomFoodName2'));

    /* ===== 직접 적은 후보 ===== */

    find('addFoodBtn').addEventListener('click', () => {
        const number = extraFoods.children.length + 3;
        const row = document.createElement('div');
        row.innerHTML = `<label for="food${number}">음식 ${number}</label><input type="text" id="food${number}" name="foodName" maxlength="20">`;
        extraFoods.appendChild(row);
        row.querySelector('input').focus();
        removeButton.hidden = false;
    });

    removeButton.addEventListener('click', () => {
        extraFoods.lastElementChild.remove();
        removeButton.hidden = !extraFoods.children.length;
    });

    // 빈칸은 건너뜀. 후보가 둘은 있어야 고를 수 있음
    function readNames() {
        const names = [...document.querySelectorAll('#userInputForm input[name="foodName"]')]
            .map(input => input.value.trim()).filter(Boolean);
        const unique = [...new Set(names)];
        if (unique.length < 2) {
            find('randomUserFoodName').textContent = '음식을 두 개 이상 적어 주세요';
            return null;
        }
        return unique;
    }

    find('drawUserFoodBtn').addEventListener('click', () => {
        const names = readNames();
        if (names) find('randomUserFoodName').textContent = names[Math.floor(Math.random() * names.length)];
    });

    find('singUserFoodBtn').addEventListener('click', () => {
        const names = readNames();
        if (names) MenuSong.startCustom(names);
    });

    // 결과가 바뀌면 칸을 진하게 하고 살짝 튀게 함
    document.querySelectorAll('.random-user-food-result p').forEach(text => {
        const box = text.parentElement;
        new MutationObserver(() => {
            box.classList.add('has-result');
            box.classList.remove('is-pop');
            void box.offsetWidth;
            box.classList.add('is-pop');
        }).observe(text, { childList: true, characterData: true, subtree: true });
    });
})();

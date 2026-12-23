package com.example.food.service;

import com.example.food.dto.MealTime;
import com.example.food.dto.MenuSong;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MenuSongServiceTest {

    // 여섯 번 권하는 동안 같은 메뉴가 두 번 나오지 않는 데 필요한 수
    private static final int MENUS_PER_ROUND = 6;

    private final MenuSongService menuSongService = new MenuSongService(new ObjectMapper());

    MenuSongServiceTest() throws IOException {
    }

    @Test
    void 메뉴_이름은_겹치지_않고_빈칸이_없다() {
        List<MenuSong> songs = menuSongService.findAll();
        assertThat(songs).extracting(MenuSong::name).doesNotHaveDuplicates();
        assertThat(songs).allSatisfy(song -> {
            assertThat(song.line()).as(song.name()).isNotBlank();
            assertThat(song.emoji()).isNotBlank();
            assertThat(song.times()).isNotEmpty();
        });
    }

    @Test
    void 국물과_매운맛을_어떻게_골라도_메뉴가_충분하다() {
        for (boolean soup : List.of(true, false)) {
            for (boolean hot : List.of(true, false)) {
                assertThat(menuSongService.findAll())
                        .filteredOn(song -> song.soup() == soup && song.hot() == hot)
                        .hasSizeGreaterThanOrEqualTo(MENUS_PER_ROUND);
            }
        }
    }

    @Test
    void 때마다_뽑을_메뉴가_충분하다() {
        for (MealTime time : MealTime.values()) {
            assertThat(menuSongService.findByTime(time)).hasSizeGreaterThanOrEqualTo(MENUS_PER_ROUND);
        }
    }

    @Test
    void 친구가_보낸_메뉴는_아는_이름만_받는다() {
        assertThat(menuSongService.findShared("짬뽕")).map(MenuSong::name).contains("짬뽕");
        assertThat(menuSongService.findShared("없는메뉴")).isEmpty();
        assertThat(menuSongService.findShared(null)).isEmpty();
    }
}

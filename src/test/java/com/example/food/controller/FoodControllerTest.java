package com.example.food.controller;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class FoodControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void 첫_화면은_검색에_잡히던_랜덤_음식_뽑기를_제목에_둔다() throws Exception {
        mockMvc.perform(get("/"))
                .andExpect(status().isOk())
                .andExpect(contains("<title>랜덤 음식 뽑기, 오늘 뭐 먹지? 음식 추천 | Binary World</title>"))
                .andExpect(contains("shared: null"));
    }

    @ParameterizedTest
    @CsvSource({"lunch,점심 메뉴 추천", "dinner,저녁 메뉴 추천", "late-night,야식 메뉴 추천", "drink,술안주 추천"})
    void 때별_화면은_제목과_대표_주소가_따로_있다(String path, String topic) throws Exception {
        mockMvc.perform(get("/" + path))
                .andExpect(status().isOk())
                .andExpect(contains("<title>" + topic))
                .andExpect(contains("rel=\"canonical\" href=\"https://food.binaryworld.kr/" + path + "\""))
                .andExpect(contains("time: \"" + path + "\""));
    }

    @ParameterizedTest
    @CsvSource({"lunch,점심 메뉴 추천(점메추) 랜덤 뽑기", "dinner,저녁 메뉴 추천(저메추) 랜덤 뽑기", "late-night,야식 메뉴 추천 랜덤 뽑기"})
    void 줄임말이_있는_때는_제목과_화면에_줄임말을_같이_쓴다(String path, String heading) throws Exception {
        mockMvc.perform(get("/" + path))
                .andExpect(contains("<title>" + heading + ", 오늘"))
                .andExpect(contains("<p>" + heading + "</p>"));
    }

    @Test
    void 친구가_보낸_노래는_카톡_미리보기에_메뉴가_뜬다() throws Exception {
        mockMvc.perform(get("/").param("song", "김치찌개"))
                .andExpect(contains("og:title\" content=\"오늘은 김치찌개 먹자\""))
                .andExpect(contains("og:url\" content=\"https://food.binaryworld.kr/?song="))
                .andExpect(contains("rel=\"canonical\" href=\"https://food.binaryworld.kr/\""));
    }

    @ParameterizedTest
    @ValueSource(strings = {"없는메뉴", "<script>alert(1)</script>", ""})
    void 모르는_메뉴가_적힌_주소는_일반_첫_화면이_된다(String song) throws Exception {
        mockMvc.perform(get("/").param("song", song))
                .andExpect(status().isOk())
                .andExpect(contains("shared: null"))
                .andExpect(content().string(Matchers.not(containsString("alert(1)"))));
    }

    private ResultMatcher contains(String text) {
        return content().string(containsString(text));
    }
}

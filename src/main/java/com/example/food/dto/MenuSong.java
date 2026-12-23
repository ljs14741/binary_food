package com.example.food.dto;

import java.util.List;

/** 노래에 맞춰 뽑을 메뉴 하나. line 은 메뉴가 정해졌을 때 밑에 나오는 한 줄 */
public record MenuSong(String name, String emoji, boolean soup, boolean hot, List<MealTime> times, String line) {
}

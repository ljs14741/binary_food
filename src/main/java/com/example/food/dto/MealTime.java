package com.example.food.dto;

import com.fasterxml.jackson.annotation.JsonValue;
import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.util.Arrays;
import java.util.Optional;

/** 때마다 따로 있는 화면. 주소와 제목이 여기서 정해짐 */
@Getter
@RequiredArgsConstructor
public enum MealTime {
    LUNCH("lunch", "점심", "점심 메뉴 추천", "점메추", "오늘 점심 뭐 먹지?"),
    DINNER("dinner", "저녁", "저녁 메뉴 추천", "저메추", "오늘 저녁 뭐 먹지?"),
    LATE_NIGHT("late-night", "야식", "야식 메뉴 추천", null, "오늘 야식 뭐 먹지?"),
    DRINK("drink", "술안주", "술안주 추천", null, "오늘 안주 뭐 먹지?");

    /** 주소에도 쓰고 menu-songs.json 에도 쓰는 이름 */
    @JsonValue
    private final String path;
    private final String label;
    private final String topic;
    /** 사람들이 검색할 때 줄여 쓰는 말. 없으면 null */
    private final String nickname;
    private final String question;

    public String getHeading() {
        return topic + (nickname != null ? "(" + nickname + ")" : "") + " 랜덤 뽑기";
    }

    public static Optional<MealTime> findByPath(String path) {
        return Arrays.stream(values()).filter(time -> time.path.equals(path)).findFirst();
    }
}

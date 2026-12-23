package com.example.food.service;

import com.example.food.dto.MealTime;
import com.example.food.dto.MenuSong;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.util.List;
import java.util.Optional;

/** 노래에 맞춰 뽑을 메뉴를 menu-songs.json 에서 읽어 줌 */
@Service
public class MenuSongService {

    private final List<MenuSong> songs;

    public MenuSongService(ObjectMapper objectMapper) throws IOException {
        try (InputStream file = new ClassPathResource("menu-songs.json").getInputStream()) {
            songs = objectMapper.readValue(file, new TypeReference<>() { });
        }
    }

    public List<MenuSong> findAll() {
        return songs;
    }

    public List<MenuSong> findByTime(MealTime time) {
        return songs.stream().filter(song -> song.times().contains(time)).toList();
    }

    /** 공유 주소의 메뉴 이름이 제목에 그대로 나가므로 우리가 아는 메뉴만 받음 */
    public Optional<MenuSong> findShared(String name) {
        return songs.stream().filter(song -> song.name().equals(name)).findFirst();
    }
}

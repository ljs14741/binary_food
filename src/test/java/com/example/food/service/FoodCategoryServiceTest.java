package com.example.food.service;

import com.example.food.dto.FoodCategoryDTO;
import com.example.food.entity.FoodCategory;
import com.example.food.repository.FoodCategoryRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FoodCategoryServiceTest {

    @Mock
    private FoodCategoryRepository foodCategoryRepository;

    @InjectMocks
    private FoodCategoryService foodCategoryService;

    // DB 의 옛 png 주소를 webp 로 바꿔 내보냄
    @Test
    void menuPngUrlBecomesWebp() {
        when(foodCategoryRepository.findAll()).thenReturn(List.of(
                category("https://food.binaryworld.kr/img/menu/1.png"),
                category("https://food.binaryworld.kr/img/menu/13.webp"),
                category("https://food.binaryworld.kr/img/radish.png"),
                category(null)));

        List<String> urls = foodCategoryService.getAllCategories().stream().map(FoodCategoryDTO::getFoodCategoryImg).toList();

        assertThat(urls).containsExactly(
                "https://food.binaryworld.kr/img/menu/1.webp",
                "https://food.binaryworld.kr/img/menu/13.webp",
                "https://food.binaryworld.kr/img/radish.png",
                null);
    }

    private static FoodCategory category(String imgUrl) {
        FoodCategory category = new FoodCategory();
        category.setFoodCategoryImg(imgUrl);
        return category;
    }
}

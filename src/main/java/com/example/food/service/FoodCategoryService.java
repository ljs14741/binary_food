package com.example.food.service;

import java.util.List;
import java.util.Random;
import java.util.stream.Collectors;

import com.example.food.dto.FoodCategoryDTO;
import com.example.food.entity.FoodCategory;
import com.example.food.repository.FoodCategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service
public class FoodCategoryService {
    @Autowired
    private FoodCategoryRepository foodCategoryRepository;

    public List<FoodCategoryDTO> getAllCategories() {
        return foodCategoryRepository.findAll().stream().map(this::convertToDTO).collect(Collectors.toList());
    }

    public FoodCategory getCategoryById(Long id) {
        return foodCategoryRepository.findById(id).orElse(null);
    }

    public FoodCategoryDTO getRandomCategoryDTO() {
        List<FoodCategory> categories = foodCategoryRepository.findAll();
        FoodCategory randomCategory = categories.get(new Random().nextInt(categories.size()));
        return convertToDTO(randomCategory);
    }

    private FoodCategoryDTO convertToDTO(FoodCategory category) {
        return FoodCategoryDTO.builder()
                .id(category.getId())
                .foodCategoryName(category.getFoodCategoryName())
                .foodCategoryImg(toWebpUrl(category.getFoodCategoryImg()))
                .createdDate(category.getCreatedDate())
                .updatedDate(category.getUpdatedDate())
                .build();
    }

    // DB 에는 옛 주소(img/menu/1.png)가 그대로 있음. 그림은 webp 로 바꿨으니 주소 끝만 바꿈 (DB 를 고쳐도 그대로 동작)
    private static String toWebpUrl(String imgUrl) {
        if (imgUrl == null || !imgUrl.contains("/img/menu/") || !imgUrl.endsWith(".png")) return imgUrl;
        return imgUrl.substring(0, imgUrl.length() - ".png".length()) + ".webp";
    }
}

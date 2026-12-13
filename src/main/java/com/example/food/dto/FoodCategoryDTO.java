package com.example.food.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class FoodCategoryDTO {
    private Long id;
    private String foodCategoryName;
    private String foodCategoryImg;
    private LocalDateTime createdDate;
    private LocalDateTime updatedDate;
}
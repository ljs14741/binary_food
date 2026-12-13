package com.example.food.dto;

import lombok.*;

import java.time.LocalDateTime;

@Getter
@Setter
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class FoodDTO {
    private Long id;
    private String foodCategoryName;
    private String foodName;
    private String foodImg;
    private LocalDateTime createdDate;
    private LocalDateTime updatedDate;
}

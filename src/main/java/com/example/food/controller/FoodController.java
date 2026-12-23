package com.example.food.controller;

import org.springframework.web.servlet.view.RedirectView;
import org.springframework.http.HttpStatus;
import com.example.food.dto.FoodCategoryDTO;
import com.example.food.dto.FoodDTO;
import com.example.food.dto.MealTime;
import com.example.food.entity.Food;
import com.example.food.entity.FoodCategory;
import com.example.food.service.FoodCategoryService;
import com.example.food.service.FoodService;
import com.example.food.service.MenuSongService;
import com.example.food.service.VisitorService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.*;

@Controller
@RequiredArgsConstructor
public class FoodController {

    private final FoodCategoryService foodCategoryService;

    private final FoodService foodService;

    private final MenuSongService menuSongService;

    private final VisitorService visitorService;

    // 소개·문의·개인정보는 메인 한 곳에서 관리함 (영구 이동)
    @GetMapping({"/about", "/contact", "/privacy-policy"})
    public RedirectView legalPage(HttpServletRequest request) {
        RedirectView view = new RedirectView("https://binaryworld.kr" + request.getRequestURI());
        view.setStatusCode(HttpStatus.MOVED_PERMANENTLY);
        return view;
    }

    // song 은 친구가 보낸 메뉴. 모르는 값이면 일반 첫 화면이 됨
    @GetMapping("/")
    public String foodMain(@RequestParam(required = false) String song, Model model,
                           HttpServletRequest request, HttpServletResponse response) {
        model.addAttribute("shared", menuSongService.findShared(song).orElse(null));
        model.addAttribute("listedSongs", menuSongService.findAll());
        return showFood(model, request, response);
    }

    @GetMapping("/{path:lunch|dinner|late-night|drink}")
    public String foodByTime(@PathVariable String path, Model model,
                             HttpServletRequest request, HttpServletResponse response) {
        MealTime time = MealTime.findByPath(path).orElseThrow();
        model.addAttribute("time", time);
        model.addAttribute("listedSongs", menuSongService.findByTime(time));
        return showFood(model, request, response);
    }

    private String showFood(Model model, HttpServletRequest request, HttpServletResponse response) {
        model.addAttribute("categories", foodCategoryService.getAllCategories());
        model.addAttribute("songs", menuSongService.findAll());
        model.addAttribute("mealTimes", MealTime.values());
        visitorService.countVisitIfNeeded(request, response, "food");
        return "food";
    }

    @GetMapping("/food/randomCategory")
    @ResponseBody
    public FoodCategoryDTO getRandomCategory() {
        return foodCategoryService.getRandomCategoryDTO();
    }

    @GetMapping("/food/randomFood")
    @ResponseBody
    public FoodDTO getRandomFood(@RequestParam(required = false) Long categoryId) {
        Food randomFood;
        if (categoryId != null) {
            FoodCategory category = foodCategoryService.getCategoryById(categoryId);
            randomFood = foodService.getRandomFoodByCategory(category);
        } else {
            randomFood = foodService.getRandomFood();
        }
        return foodService.convertToDTO(randomFood);
    }

    @GetMapping("/food/randomLunch")
    @ResponseBody
    public FoodDTO getRandomLunch() {
        Food randomFood = foodService.getRandomFoodByType(Food.FoodType.점심);
        return foodService.convertToDTO(randomFood);
    }

    @GetMapping("/food/randomSnacks")
    @ResponseBody
    public FoodDTO getRandomSnacks() {
        Food randomFood = foodService.getRandomFoodByType(Food.FoodType.술안주);
        return foodService.convertToDTO(randomFood);
    }
}

# 오늘 뭐 먹지 (binary_food)
밥그릇이 노래로 메뉴를 골라 주는 음식 추천 사이트. · https://food.binaryworld.kr

## 실행
- 필요: Java 17, 로컬 MySQL 의 `bitcoin` DB
- 설정: `SPRING_DATASOURCE_URL`·`SPRING_DATASOURCE_USERNAME`·`SPRING_DATASOURCE_PASSWORD` 환경변수 (값은 여기 안 적음. `application.yml` 기본값은 로컬 MySQL 이고 운영에서는 compose 환경변수가 덮어씀)
- `./gradlew bootRun` → http://localhost:8080

## 배포
master 에 push → Jenkins `binaryworld-food` 잡이 `./gradlew clean build -x test` 후 Dockerfile 로 이미지 빌드 → `/home/binary/binaryworld/infra/docker-compose.yml` 의 `food` 서비스(컨테이너 `food-app`, 호스트 8083) 재시작. **push = 바로 실서비스 반영.**
운영 비밀값은 서버 `/home/binary/binaryworld/infra/.env` → compose → 환경변수. 이 저장소의 `docker-compose.yml` 은 예전 서버용이라 운영에 안 씀.

## 폴더 지도
| 기능 | 주소 | 코드 |
|---|---|---|
| 첫 화면·때별 화면 | `/` `/lunch` `/dinner` `/late-night` `/drink` | `controller/FoodController` · `templates/food.html` · `fragments/food-head.html`(제목·설명) · `css/food-ui.css` · `js/food-draw.js` |
| 메뉴송 | 위와 같음, 공유는 `/?song=메뉴` | `service/MenuSongService` · `menu-songs.json`(메뉴) · `static/audio/amu-song.mp3`(노래) · `fragments/menu-song.html` · `css/menu-song.css` · `js/menu-song*.js` |
| 무작위 추천 (JSON) | `/food/randomCategory` `/randomFood` `/randomLunch` `/randomSnacks` | `FoodController` · `service/FoodService`·`FoodCategoryService` |
| 메뉴 그림 | - | `static/img/menu/*.webp` |
| 방명록 API | `/api/guestbook` | `GuestbookController` · `GuestbookService`·`GuestbookPassword` (공용 복사본) |
| 방문자 수 | `/api/visit/...` | `VisitorController` · `VisitorService` (공용 복사본) |
| 소개·문의·개인정보 | `/about` 등 | binaryworld.kr 로 301 |
| DB 테이블 | - | `entity/` (food·food_category + 공용 Guestbook·daily_visitors·total_visitors) |

## 알아 둘 것
- 노래에 맞춰 뽑는 메뉴는 DB 가 아니라 `menu-songs.json` 에 더함
- 메뉴송 JS 순서: player(노래를 박자에 맞춰 재생) → bowl(밥그릇 춤) → boss(여섯 번 거절하면 나오는 사장님) → share(카톡) → menu-song(화면). 노래를 바꾸면 player 맨 위의 첫 박·빠르기와 menu-song 의 마디 번호도 다시 재야 함
- DB 설정은 `ddl-auto: validate`: 엔티티와 테이블이 다르면 **앱이 안 켜짐**. 테이블·칸을 바꾸려면 `src/main/resources/db/{날짜}_{내용}.sql` 을 만들어 **배포 전에 DB 에 먼저 실행** (코딩 표준 2.4)
- 방명록·방문자 클래스는 binaryworld·game·vote·food·quiz·face 6곳에 같은 내용으로 복사돼 있음. **고칠 때 6곳을 같이 고침** (같은 `Guestbook` 테이블을 씀)
- header·footer·방명록 화면·서비스 디자인은 `binaryworld.kr/common/` 의 공용 파일을 불러 씀 (binaryworld 저장소)

## 규칙
binary 코딩 표준: https://github.com/ljs14741/binaryworld/blob/master/CODING-STANDARD.md

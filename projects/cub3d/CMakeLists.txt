cmake_minimum_required(VERSION 3.20)
project(cub3d LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

if(EMSCRIPTEN)
  include(${CMAKE_CURRENT_LIST_DIR}/../_shared/wasm.cmake)
  add_executable(cub3d src/main.cpp)
  target_compile_options(cub3d PRIVATE -Wall -Wextra)
  portfolio_wasm_target(cub3d
    TITLE "Cub3D Raycaster"
    MODE canvas
    SDL2
    REQUIRES_WEBGL
    ACTIONS "Reset=1|Minimap=2|Next Map=3|Turn Left=4|Turn Right=5"
    FALLBACK_IMAGE "poster.svg")
else()
  enable_testing()
  add_executable(raycaster_test tests/raycaster_test.cpp)
  target_compile_options(raycaster_test PRIVATE -Wall -Wextra)
  add_test(NAME raycaster COMMAND raycaster_test)
endif()

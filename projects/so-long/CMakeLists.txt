cmake_minimum_required(VERSION 3.20)
project(so-long LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

if(EMSCRIPTEN)
  include(${CMAKE_CURRENT_LIST_DIR}/../_shared/wasm.cmake)
  add_executable(so-long src/main.cpp)
  target_compile_options(so-long PRIVATE -Wall -Wextra)
  portfolio_wasm_target(so-long
    TITLE "so_long (2D Tile Game)"
    MODE canvas
    SDL2
    REQUIRES_WEBGL
    ACTIONS "Reset=1|Next Level=2|Up=3|Down=4|Left=5|Right=6"
    FALLBACK_IMAGE "poster.svg")
else()
  enable_testing()
  add_executable(game_test tests/game_test.cpp)
  target_compile_options(game_test PRIVATE -Wall -Wextra)
  add_test(NAME game COMMAND game_test)
endif()

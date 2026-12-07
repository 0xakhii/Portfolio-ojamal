cmake_minimum_required(VERSION 3.20)
project(push-swap LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

if(EMSCRIPTEN)
  include(${CMAKE_CURRENT_LIST_DIR}/../_shared/wasm.cmake)
  add_executable(push-swap src/main.cpp)
  target_compile_options(push-swap PRIVATE -Wall -Wextra)
  portfolio_wasm_target(push-swap
    TITLE "push_swap Visualizer"
    MODE canvas
    SDL2
    REQUIRES_WEBGL
    ACTIONS "Shuffle 50=1|Shuffle 100=2|Faster=3|Slower=4|Restart=5"
    FALLBACK_IMAGE "poster.svg")
else()
  enable_testing()
  add_executable(sorter_test tests/sorter_test.cpp)
  target_compile_options(sorter_test PRIVATE -Wall -Wextra)
  add_test(NAME sorter COMMAND sorter_test)
endif()

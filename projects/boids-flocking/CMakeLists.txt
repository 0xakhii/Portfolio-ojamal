cmake_minimum_required(VERSION 3.20)
project(boids-flocking LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

if(EMSCRIPTEN)
  include(${CMAKE_CURRENT_LIST_DIR}/../_shared/wasm.cmake)
  add_executable(boids-flocking src/main.cpp)
  target_compile_options(boids-flocking PRIVATE -Wall -Wextra)
  portfolio_wasm_target(boids-flocking
    TITLE "Boids flocking"
    MODE canvas
    SDL2
    REQUIRES_WEBGL
    ACTIONS "Reset=1|More boids=2|Fewer boids=3"
    FALLBACK_IMAGE "poster.svg")
else()
  enable_testing()
  add_executable(flock_test tests/flock_test.cpp)
  target_compile_options(flock_test PRIVATE -Wall -Wextra)
  add_test(NAME flock COMMAND flock_test)
endif()

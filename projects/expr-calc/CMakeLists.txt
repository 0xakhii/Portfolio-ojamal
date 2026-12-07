cmake_minimum_required(VERSION 3.20)
project(expr-calc LANGUAGES CXX)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
if(NOT CMAKE_BUILD_TYPE)
  set(CMAKE_BUILD_TYPE Release)
endif()

if(EMSCRIPTEN)
  include(${CMAKE_CURRENT_LIST_DIR}/../_shared/wasm.cmake)
  add_executable(expr-calc src/main.cpp)
  target_compile_options(expr-calc PRIVATE -Wall -Wextra)
  portfolio_wasm_target(expr-calc
    TITLE "Expression calculator"
    MODE console
    CLI_EXPORT calc_eval
    FALLBACK_IMAGE "poster.svg")
else()
  enable_testing()
  add_executable(calc_test tests/calc_test.cpp)
  target_compile_options(calc_test PRIVATE -Wall -Wextra)
  add_test(NAME calc COMMAND calc_test)
endif()

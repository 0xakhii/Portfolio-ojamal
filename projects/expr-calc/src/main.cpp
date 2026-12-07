// expr-calc — command-line style C++ demo. The page (host.js) provides the terminal UI and calls calc_eval().
#include <cstdio>
#include <string>
#include <emscripten.h>
#include "calc.hpp"
#include "portfolio_host.h"

extern "C" {
EMSCRIPTEN_KEEPALIVE const char* calc_eval(const char* line) {
  static calc::Calculator calculator;   // state (variables, `ans`) persists between calls
  static std::string out;
  out = calculator.run(line ? line : "");
  return out.c_str();
}
}

int main() {
  std::puts("expr-calc (C++17 -> WebAssembly). Type 'help' for commands.");
  return 0;   // runtime stays alive (EXIT_RUNTIME=0); input arrives via calc_eval()
}

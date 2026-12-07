#include <cmath>
#include <cstdio>
#include <string>
#include "../src/calc.hpp"

static int g_fail = 0;
#define CHECK(c) do { if (!(c)) { std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #c); ++g_fail; } } while (0)
static std::string run(calc::Calculator& c, const std::string& s) { return c.run(s); }

int main() {
  calc::Calculator c;
  CHECK(run(c, "1+2*3") == "7");
  CHECK(run(c, "(1+2)*3") == "9");
  CHECK(run(c, "2^3^2") == "512");            // right associative
  CHECK(run(c, "-2^2") == "-4");              // unary minus binds looser than ^
  CHECK(run(c, "2^-1") == "0.5");
  CHECK(run(c, "10 % 4") == "2");
  CHECK(run(c, "sqrt(16)+abs(-3)") == "7");
  CHECK(run(c, "max(2, 9) - min(2, 9)") == "7");
  CHECK(run(c, "pi") == "3.14159265359");
  CHECK(run(c, "x = 3*4") == "12");
  CHECK(run(c, "x + 1") == "13");
  CHECK(run(c, "ans * 2") == "26");           // ans = last successful result
  CHECK(run(c, "vars").find("x = 12") != std::string::npos);
  CHECK(run(c, "1/0") == "error: division by zero");
  CHECK(run(c, "sqrt(-1)") == "error: math domain error");
  CHECK(run(c, "ln(0)") == "error: math domain error");
  CHECK(run(c, "1e308*10") == "error: math domain error");
  CHECK(run(c, "(1+2") == "error: missing ')'");
  CHECK(run(c, "1 +") == "error: unexpected end of input");
  CHECK(run(c, "foo") == "error: unknown name 'foo'");
  CHECK(run(c, "nope(1)") == "error: unknown function 'nope'");
  CHECK(run(c, "sqrt(1,2)") == "error: sqrt() takes 1 argument(s)");
  CHECK(run(c, "pi = 3") == "error: 'pi' is reserved");
  CHECK(run(c, "2 $ 3") == "error: unexpected '$'");
  CHECK(run(c, "\xC3\xA9 + 1") == "error: unexpected character");   // non-ASCII is never echoed raw
  CHECK(run(c, "1 \xC3\xA9") == "error: unexpected character");
  CHECK(run(c, "").empty());
  CHECK(run(c, "help").find("Operators") != std::string::npos);
  // hostile input must be rejected, not crash
  CHECK(run(c, std::string(5000, '1')) == "error: input too long");
  CHECK(run(c, std::string(200, '(') + "1" + std::string(200, ')')).find("error:") == 0);
  CHECK(run(c, std::string(200, '-') + "1").find("error:") == 0);
  { calc::Calculator d; for (int i = 0; i < 80; ++i) d.run("v" + std::to_string(i) + " = " + std::to_string(i)); CHECK(d.run("v70 = 1") == "error: too many variables"); }
  std::printf(g_fail ? "%d check(s) failed\n" : "calc: all tests passed\n", g_fail);
  return g_fail ? 1 : 0;
}

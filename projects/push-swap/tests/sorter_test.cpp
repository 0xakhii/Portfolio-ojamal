// Native unit tests for push-swap two-stack machine and chunk sort algorithm.
#include <algorithm>
#include <cstdio>
#include "../src/sorter.hpp"

static int g_fail = 0;
#define CHECK(cond) do { if (!(cond)) { std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #cond); ++g_fail; } } while (0)

static void verify_sort(int n, uint32_t seed) {
  auto input = pushswap::makeShuffledRanks(n, seed);
  auto ops = pushswap::computeSortOps(input);
  pushswap::Machine m;
  m.init(input);
  for (auto op : ops) m.apply(op);

  CHECK(m.isSorted());
  CHECK(m.b().empty());
  CHECK(int(m.a().size()) == n);

  std::vector<int> actual(m.a().begin(), m.a().end());
  std::sort(input.begin(), input.end());
  CHECK(actual == input);
}

int main() {
  verify_sort(1, 1);
  verify_sort(2, 7);
  verify_sort(3, 11);
  verify_sort(5, 42);
  verify_sort(20, 99);
  verify_sort(100, 1337);
  verify_sort(200, 2026);
  std::printf(g_fail ? "%d check(s) failed\n" : "push-swap: all tests passed\n", g_fail);
  return g_fail ? 1 : 0;
}

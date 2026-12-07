// Native unit tests for so-long map validation, flood-fill, and movement.
#include <cstdio>
#include "../src/game.hpp"

static int g_fail = 0;
#define CHECK(cond) do { if (!(cond)) { std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #cond); ++g_fail; } } while (0)

static void test_embedded_levels_valid() {
  solong::Game g;
  std::string err;
  CHECK(g.loadBerText(solong::kLevel1, &err));
  CHECK(g.totalCollectibles() == 3);
  CHECK(g.loadBerText(solong::kLevel2, &err));
  CHECK(g.totalCollectibles() == 5);
  CHECK(g.loadBerText(solong::kLevel3, &err));
  CHECK(g.totalCollectibles() > 5);
}

static void test_rejects_unreachable_collectible_or_exit() {
  solong::Game g;
  std::string err;
  const char* blockedCoin =
      "1111111\n"
      "1P01C01\n"
      "1001111\n"
      "10000E1\n"
      "1111111\n";
  CHECK(!g.loadBerText(blockedCoin, &err));

  // Collectible behind exit must fail (c_floodfill does not cross 'E')
  const char* behindExit =
      "1111111\n"
      "1P0EC01\n"
      "1111111\n";
  CHECK(!g.loadBerText(behindExit, &err));
}

static void test_movement_and_win() {
  solong::Game g;
  const char* tiny =
      "111111\n"
      "1P0CE1\n"
      "111111\n";
  CHECK(g.loadBerText(tiny));
  CHECK(!g.step(solong::Dir::Left));   // wall
  CHECK(g.moves() == 0);
  CHECK(g.step(solong::Dir::Right));   // onto '0'
  CHECK(g.step(solong::Dir::Right));   // onto 'C'
  CHECK(g.collected() == 1);
  CHECK(g.exitUnlocked());
  CHECK(g.step(solong::Dir::Right));   // onto 'E'
  CHECK(g.won());
  CHECK(g.moves() == 3);
}

int main() {
  test_embedded_levels_valid();
  test_rejects_unreachable_collectible_or_exit();
  test_movement_and_win();
  std::printf(g_fail ? "%d check(s) failed\n" : "so-long: all tests passed\n", g_fail);
  return g_fail ? 1 : 0;
}

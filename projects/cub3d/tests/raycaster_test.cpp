// Native unit tests for cub3d raycaster core. Run: ./build-browser.sh --test
#include <cmath>
#include <cstdio>
#include "../src/raycaster.hpp"

static int g_fail = 0;
#define CHECK(cond) do { if (!(cond)) { std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #cond); ++g_fail; } } while (0)

static void test_embedded_maps_parse_and_validate() {
  cub3d::Raycaster rc;
  std::string err;
  CHECK(rc.loadCubText(cub3d::kMapSanctuary, &err));
  CHECK(rc.width() == 18 && rc.height() == 13);
  CHECK(rc.loadCubText(cub3d::kMapOriginal, &err));
  CHECK(rc.width() >= 22 && rc.height() == 14);
}

static void test_rejects_unclosed_map() {
  cub3d::Raycaster rc;
  std::string err;
  const char* openMap =
      "C 10,10,10\nF 20,20,20\n\n"
      "11111\n"
      "10N00\n"
      "11111\n";
  CHECK(!rc.loadCubText(openMap, &err));
}

static void test_dda_ray_and_collision() {
  cub3d::Raycaster rc;
  const char* box =
      "C 0,0,0\nF 0,0,0\n\n"
      "11111\n"
      "10001\n"
      "10E01\n"
      "10001\n"
      "11111\n";
  CHECK(rc.loadCubText(box));
  const auto hit = rc.castRay(rc.pose().dirX, rc.pose().dirY);
  CHECK(hit.hit);
  CHECK(std::abs(hit.dist - 1.5) < 1e-4);
  CHECK(hit.side == cub3d::WallSide::East);

  // Attempting to sprint straight into the East wall must stop before entering it.
  for (int i = 0; i < 40; ++i) rc.move(0.2, 0.0);
  CHECK(rc.pose().x < 4.0);
  CHECK(rc.isWalkable(rc.pose().x, rc.pose().y));
}

int main() {
  test_embedded_maps_parse_and_validate();
  test_rejects_unclosed_map();
  test_dda_ray_and_collision();
  std::printf(g_fail ? "%d check(s) failed\n" : "cub3d: all tests passed\n", g_fail);
  return g_fail ? 1 : 0;
}

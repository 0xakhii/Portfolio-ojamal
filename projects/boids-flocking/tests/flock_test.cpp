// Native unit tests for the flock core. Run: ./build-browser.sh --test
// Optional: flock_test --svg out.svg  writes a poster image from a real simulation run.
#include <cmath>
#include <cstdio>
#include <cstring>
#include <fstream>
#include "../src/flock.hpp"

static int g_fail = 0;
#define CHECK(cond) do { if (!(cond)) { std::printf("FAIL %s:%d  %s\n", __FILE__, __LINE__, #cond); ++g_fail; } } while (0)

static bool all_finite_and_inside(const flock::Flock& f) {
  for (const auto& b : f.boids()) {
    if (!std::isfinite(b.x) || !std::isfinite(b.y) || !std::isfinite(b.vx) || !std::isfinite(b.vy)) return false;
    if (b.x < 0 || b.x > f.width() || b.y < 0 || b.y > f.height()) return false;
  }
  return true;
}

static void test_invariants() {
  flock::Flock f(42); f.resize(1280, 720); f.setCount(1500);
  CHECK(f.boids().size() == 1500);
  for (int i = 0; i < 600; ++i) f.step(1.f / 60.f);
  CHECK(all_finite_and_inside(f));
  const float vmax = f.params().maxSpeed * f.scale() * 1.001f, vmin = f.params().minSpeed * f.scale() * 0.999f;
  for (const auto& b : f.boids()) { const float s = std::hypot(b.vx, b.vy); CHECK(s <= vmax && s >= vmin); }
}

static void test_robustness() {
  flock::Flock f(7); f.resize(300, 200); f.setCount(500);
  f.step(0.f); f.step(-1.f); f.step(NAN); f.step(10.f);          // bad / huge dt must not corrupt state
  CHECK(all_finite_and_inside(f));
  f.resize(20, 20); for (int i = 0; i < 50; ++i) f.step(1.f / 60.f); CHECK(all_finite_and_inside(f));
  f.resize(2000, 1200); for (int i = 0; i < 50; ++i) f.step(1.f / 60.f); CHECK(all_finite_and_inside(f));
  f.setCount(flock::Flock::kMaxBoids + 1000); CHECK(f.boids().size() == flock::Flock::kMaxBoids);
  f.setCount(0); f.step(1.f / 60.f); CHECK(f.boids().empty());
}

static void test_determinism() {
  flock::Flock a(99), b(99); a.resize(800, 600); b.resize(800, 600); a.setCount(300); b.setCount(300);
  for (int i = 0; i < 120; ++i) { a.step(1.f / 60.f); b.step(1.f / 60.f); }
  bool same = true; for (size_t i = 0; i < 300; ++i) same &= a.boids()[i].x == b.boids()[i].x && a.boids()[i].vy == b.boids()[i].vy;
  CHECK(same);
}

static float mean_dist(const flock::Flock& f, float px, float py) {
  double s = 0; for (const auto& b : f.boids()) s += std::hypot(b.x - px, b.y - py); return float(s / double(f.boids().size()));
}
static void test_pointer() {
  auto run = [](bool pressed) {
    flock::Flock f(5); f.resize(800, 800); f.setCount(400);
    f.setPointer(400, 400, pressed);
    for (int i = 0; i < 120; ++i) f.step(1.f / 60.f);
    return mean_dist(f, 400, 400);
  };
  flock::Flock none(5); none.resize(800, 800); none.setCount(400);
  for (int i = 0; i < 120; ++i) none.step(1.f / 60.f);
  const float base = mean_dist(none, 400, 400), attract = run(true), repel = run(false);
  CHECK(attract < base); CHECK(repel > base);
}

static void write_svg(const char* path) {
  flock::Flock f(2024); f.resize(1280, 800); f.setCount(900); f.setPointer(640, 400, true);
  for (int i = 0; i < 420; ++i) { if (i == 240) f.setPointer(-1, -1, false); f.step(1.f / 60.f); }
  std::ofstream o(path);
  o << "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1280 800' width='1280' height='800'>"
       "<rect width='1280' height='800' fill='#05070d'/>";
  for (const auto& b : f.boids()) {
    const float sp = std::hypot(b.vx, b.vy) + 1e-4f, dx = b.vx / sp, dy = b.vy / sp, s = 6.f;
    const float hue = std::fmod(std::atan2(dy, dx) * 57.29578f + 360.f, 360.f);
    char buf[256];
    std::snprintf(buf, sizeof buf, "<polygon fill='hsl(%.0f,70%%,70%%)' points='%.1f,%.1f %.1f,%.1f %.1f,%.1f'/>", hue,
      b.x + dx * s * 1.6f, b.y + dy * s * 1.6f, b.x - dx * s * .6f - dy * s * .7f, b.y - dy * s * .6f + dx * s * .7f,
      b.x - dx * s * .6f + dy * s * .7f, b.y - dy * s * .6f - dx * s * .7f);
    o << buf;
  }
  o << "</svg>\n";
}

int main(int argc, char** argv) {
  for (int i = 1; i + 1 < argc; ++i) if (!std::strcmp(argv[i], "--svg")) { write_svg(argv[i + 1]); return 0; }
  test_invariants(); test_robustness(); test_determinism(); test_pointer();
  std::printf(g_fail ? "%d check(s) failed\n" : "flock: all tests passed\n", g_fail);
  return g_fail ? 1 : 0;
}

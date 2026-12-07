// Boids flocking — SDL2 renderer, compiled to WebAssembly with Emscripten.
// Simulation lives in flock.hpp (unit-tested natively); this file is the browser shell.
#include <SDL2/SDL.h>
#include <emscripten.h>
#include <emscripten/html5.h>

#include <cmath>
#include <vector>

#include "flock.hpp"
#include "portfolio_host.h"

namespace {
SDL_Window* g_window = nullptr;
SDL_Renderer* g_renderer = nullptr;
flock::Flock g_flock(0xB01D5u);
std::vector<SDL_Vertex> g_verts;
double g_last_ms = 0;
constexpr size_t kInitialBoids = 1200, kStep = 250;

SDL_Color hsv(float h, float s, float v) {   // h in [0,1)
  const float i = std::floor(h * 6.f), f = h * 6.f - i, p = v * (1 - s), q = v * (1 - f * s), t = v * (1 - (1 - f) * s);
  float r = v, g = t, b = p;
  switch (int(i) % 6) { case 1: r = q; g = v; b = p; break; case 2: r = p; g = v; b = t; break;
    case 3: r = p; g = q; b = v; break; case 4: r = t; g = p; b = v; break; case 5: r = v; g = p; b = q; break; }
  return SDL_Color{Uint8(r * 255), Uint8(g * 255), Uint8(b * 255), 255};
}

void sync_size() {
  int cw = 0, ch = 0;
  emscripten_get_canvas_element_size("#canvas", &cw, &ch);   // JS (host.js) owns the canvas pixel size
  if (cw <= 0 || ch <= 0) return;
  int ww = 0, wh = 0; SDL_GetWindowSize(g_window, &ww, &wh);
  if (ww != cw || wh != ch) SDL_SetWindowSize(g_window, cw, ch);
  if (int(g_flock.width()) != cw || int(g_flock.height()) != ch) g_flock.resize(float(cw), float(ch));
}

void frame() {
  const double now = emscripten_get_now();
  const float dt = g_last_ms > 0 ? float((now - g_last_ms) / 1000.0) : 0.f;
  g_last_ms = now;

  SDL_Event e;
  while (SDL_PollEvent(&e)) {
    if (e.type != SDL_KEYDOWN || e.key.repeat) continue;
    switch (e.key.keysym.sym) {
      case SDLK_r: g_flock.reset(); break;
      case SDLK_PLUS: case SDLK_EQUALS: case SDLK_KP_PLUS: g_flock.setCount(g_flock.boids().size() + kStep); break;
      case SDLK_MINUS: case SDLK_KP_MINUS: g_flock.setCount(g_flock.boids().size() > kStep ? g_flock.boids().size() - kStep : 1); break;
      default: break;
    }
  }
  sync_size();
  g_flock.step(dt);

  const float s = 5.5f * g_flock.scale(), back = 0.6f;
  g_verts.clear(); g_verts.reserve(g_flock.boids().size() * 3);
  for (const auto& b : g_flock.boids()) {
    const float sp = std::sqrt(b.vx * b.vx + b.vy * b.vy) + 1e-4f, dx = b.vx / sp, dy = b.vy / sp;
    const float hue = std::fmod(std::atan2(dy, dx) / 6.2831853f + 1.f, 1.f);
    const SDL_Color c = hsv(hue, 0.55f, 1.f);
    g_verts.push_back({{b.x + dx * s * 1.6f, b.y + dy * s * 1.6f}, c, {0, 0}});
    g_verts.push_back({{b.x - dx * s * back - dy * s * 0.7f, b.y - dy * s * back + dx * s * 0.7f}, c, {0, 0}});
    g_verts.push_back({{b.x - dx * s * back + dy * s * 0.7f, b.y - dy * s * back - dx * s * 0.7f}, c, {0, 0}});
  }
  SDL_SetRenderDrawColor(g_renderer, 5, 7, 13, 255);
  SDL_RenderClear(g_renderer);
  if (!g_verts.empty()) SDL_RenderGeometry(g_renderer, nullptr, g_verts.data(), int(g_verts.size()), nullptr, 0);
  SDL_RenderPresent(g_renderer);
}
}  // namespace

extern "C" {
EMSCRIPTEN_KEEPALIVE void demo_pointer(float x, float y, int pressed) { g_flock.setPointer(x, y, pressed != 0); }
EMSCRIPTEN_KEEPALIVE void demo_action(int id) {
  switch (id) {
    case 1: g_flock.reset(); break;
    case 2: g_flock.setCount(g_flock.boids().size() + kStep); break;
    case 3: g_flock.setCount(g_flock.boids().size() > kStep ? g_flock.boids().size() - kStep : 1); break;
    default: break;
  }
}
}

int main() {
  SDL_SetHint(SDL_HINT_EMSCRIPTEN_KEYBOARD_ELEMENT, "#canvas");   // keys only reach us while the canvas has focus
  if (SDL_Init(SDL_INIT_VIDEO) != 0) { SDL_Log("SDL_Init failed: %s", SDL_GetError()); return 1; }
  int w = 800, h = 600;
  emscripten_get_canvas_element_size("#canvas", &w, &h);
  g_window = SDL_CreateWindow("Boids", SDL_WINDOWPOS_UNDEFINED, SDL_WINDOWPOS_UNDEFINED, w, h, 0);
  g_renderer = g_window ? SDL_CreateRenderer(g_window, -1, SDL_RENDERER_ACCELERATED) : nullptr;
  if (!g_renderer) { SDL_Log("Renderer failed: %s", SDL_GetError()); return 1; }
  g_flock.resize(float(w), float(h));
  g_flock.setCount(kInitialBoids);
  emscripten_set_main_loop(frame, 0, 1);   // 0 fps => requestAnimationFrame
  return 0;
}

// Cub3D Raycaster — SDL2 + Emscripten browser demo.
// Raycasting math & .cub parser live in raycaster.hpp (unit-tested natively).
#include <SDL2/SDL.h>
#include <emscripten.h>
#include <emscripten/html5.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

#include "portfolio_host.h"
#include "raycaster.hpp"

namespace {
constexpr int kTexSize = 64;
constexpr int kRenderW = 480;
constexpr int kRenderH = 300;

SDL_Window* g_window = nullptr;
SDL_Renderer* g_renderer = nullptr;
SDL_Texture* g_frameTex = nullptr;
std::vector<uint32_t> g_pixels(kRenderW * kRenderH);
std::array<std::array<uint32_t, kTexSize * kTexSize>, 4> g_textures;

cub3d::Raycaster g_ray;
int g_mapIdx = 0;
bool g_showMinimap = true;
double g_lastMs = 0.0;

bool g_keyFwd = false, g_keyBack = false, g_keyLeft = false, g_keyRight = false;
bool g_keyRotL = false, g_keyRotR = false;
bool g_ptrPressed = false;
float g_ptrLastX = -1.f, g_ptrLastY = -1.f;
double g_turnImpulse = 0.0;

uint32_t argb(uint8_t r, uint8_t g, uint8_t b) {
  return (0xFFu << 24) | (uint32_t(r) << 16) | (uint32_t(g) << 8) | uint32_t(b);
}

uint32_t shade(uint32_t c, float factor) {
  factor = std::clamp(factor, 0.12f, 1.0f);
  const uint8_t r = uint8_t(((c >> 16) & 0xFFu) * factor);
  const uint8_t g = uint8_t(((c >> 8) & 0xFFu) * factor);
  const uint8_t b = uint8_t((c & 0xFFu) * factor);
  return argb(r, g, b);
}

void buildTextures() {
  for (int y = 0; y < kTexSize; ++y) {
    for (int x = 0; x < kTexSize; ++x) {
      const bool border = (x == 0 || y == 0 || x == kTexSize - 1 || y == kTexSize - 1);
      const bool brick = ((y % 16 == 0) || ((x + (y / 16) * 16) % 32 == 0));
      const bool inlay = ((x >= 18 && x <= 45) && (y >= 18 && y <= 45) &&
                          (x == 18 || x == 45 || y == 18 || y == 45 || ((x + y) % 12 == 0)));
      const int grain = ((x * 7 + y * 13) % 11) - 5;

      auto clamp8 = [](int v) -> uint8_t { return uint8_t(std::clamp(v, 0, 255)); };

      // North: Obsidian ashlar stone with subtle gold mortar
      {
        int base = border ? 52 : (brick ? 36 : 46 + grain);
        uint8_t r = clamp8(brick ? 140 : base);
        uint8_t g = clamp8(brick ? 116 : base + 2);
        uint8_t b = clamp8(brick ? 64 : base + 8);
        g_textures[0][y * kTexSize + x] = argb(r, g, b);
      }
      // South: Warm bronze slate brick
      {
        int base = border ? 48 : (brick ? 32 : 58 + grain);
        g_textures[1][y * kTexSize + x] = argb(clamp8(base + 22), clamp8(base + 12), clamp8(base));
      }
      // East: Architectural fluted pillar steel
      {
        bool flute = (x % 8) < 2;
        int base = border ? 40 : (flute ? 44 : 66 + grain);
        g_textures[2][y * kTexSize + x] = argb(clamp8(base), clamp8(base + 6), clamp8(base + 16));
      }
      // West: Antique gold inlaid panel
      {
        int base = border ? 92 : (inlay ? 201 : 54 + grain);
        uint8_t r = clamp8(inlay ? 212 : base + 14);
        uint8_t g = clamp8(inlay ? 172 : base + 8);
        uint8_t b = clamp8(inlay ? 78 : base);
        g_textures[3][y * kTexSize + x] = argb(r, g, b);
      }
    }
  }
}

void loadMap(int idx) {
  g_mapIdx = (idx % 2 + 2) % 2;
  g_ray.loadCubText(g_mapIdx == 0 ? cub3d::kMapSanctuary : cub3d::kMapOriginal);
}

void drawPixel(int x, int y, uint32_t c) {
  if (x >= 0 && y >= 0 && x < kRenderW && y < kRenderH) {
    g_pixels[y * kRenderW + x] = c;
  }
}

void drawLine(int x0, int y0, int x1, int y1, uint32_t c) {
  int dx = std::abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  int dy = -std::abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  int err = dx + dy;
  for (;;) {
    drawPixel(x0, y0, c);
    if (x0 == x1 && y0 == y1) break;
    int e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

void renderScene() {
  const auto ceilC = g_ray.ceiling();
  const auto floorC = g_ray.floor();

  // Gradient ceiling & floor for crisp spatial depth
  for (int y = 0; y < kRenderH; ++y) {
    const float t = (y < kRenderH / 2)
                        ? 1.0f - float(y) / float(kRenderH / 2) * 0.65f
                        : 0.35f + float(y - kRenderH / 2) / float(kRenderH / 2) * 0.65f;
    const auto base = (y < kRenderH / 2) ? ceilC : floorC;
    const uint32_t rowC = argb(uint8_t(base.r * t), uint8_t(base.g * t), uint8_t(base.b * t));
    std::fill_n(&g_pixels[y * kRenderW], kRenderW, rowC);
  }

  const auto& p = g_ray.pose();
  for (int x = 0; x < kRenderW; ++x) {
    const double camX = 2.0 * x / double(kRenderW) - 1.0;
    const double rdx = p.dirX + p.planeX * camX;
    const double rdy = p.dirY + p.planeY * camX;
    const cub3d::RayHit hit = g_ray.castRay(rdx, rdy);

    const int lineH = std::max(1, int(double(kRenderH) / hit.dist));
    const int drawStart = std::max(0, -lineH / 2 + kRenderH / 2);
    const int drawEnd = std::min(kRenderH - 1, lineH / 2 + kRenderH / 2);

    const int texIdx = int(hit.side);
    const int texX = std::clamp(int(hit.wallU * kTexSize), 0, kTexSize - 1);
    const double step = double(kTexSize) / double(lineH);
    double texPos = (drawStart - kRenderH / 2 + lineH / 2) * step;

    const float fog = std::clamp(1.0f / (1.0f + float(hit.dist * hit.dist) * 0.032f), 0.16f, 1.0f);
    const float sideDim = (hit.side == cub3d::WallSide::North || hit.side == cub3d::WallSide::South) ? 0.86f : 1.0f;

    for (int y = drawStart; y <= drawEnd; ++y) {
      const int texY = int(texPos) & (kTexSize - 1);
      texPos += step;
      g_pixels[y * kRenderW + x] = shade(g_textures[texIdx][texY * kTexSize + texX], fog * sideDim);
    }
  }

  if (g_showMinimap && g_ray.width() > 0 && g_ray.height() > 0) {
    const int maxDim = std::max(g_ray.width(), g_ray.height());
    const int cell = std::max(3, std::min(7, 112 / maxDim));
    const int ox = 10, oy = 10;
    const int mw = g_ray.width() * cell, mh = g_ray.height() * cell;

    for (int y = -2; y < mh + 2; ++y) {
      for (int x = -2; x < mw + 2; ++x) {
        drawPixel(ox + x, oy + y, argb(10, 12, 18));
      }
    }
    for (int gy = 0; gy < g_ray.height(); ++gy) {
      for (int gx = 0; gx < g_ray.width(); ++gx) {
        char ch = g_ray.at(gx, gy);
        if (ch == ' ') continue;
        uint32_t c = (ch == '1') ? argb(98, 92, 76) : argb(20, 22, 30);
        for (int py = 0; py < cell; ++py) {
          for (int px = 0; px < cell; ++px) {
            drawPixel(ox + gx * cell + px, oy + gy * cell + py, c);
          }
        }
      }
    }
    const int px = ox + int(p.x * cell);
    const int py = oy + int(p.y * cell);
    // 30-ray FOV cone mirroring Omar's ft_view()
    for (int i = 0; i < 30; ++i) {
      const double camX = 2.0 * i / 29.0 - 1.0;
      const cub3d::RayHit h = g_ray.castRay(p.dirX + p.planeX * camX, p.dirY + p.planeY * camX);
      drawLine(px, py, ox + int(h.hitX * cell), oy + int(h.hitY * cell), argb(198, 165, 76));
    }
    for (int dy = -2; dy <= 2; ++dy) {
      for (int dx = -2; dx <= 2; ++dx) {
        drawPixel(px + dx, py + dy, argb(245, 220, 140));
      }
    }
  }
}

void syncSize() {
  int cw = 0, ch = 0;
  emscripten_get_canvas_element_size("#canvas", &cw, &ch);
  if (cw <= 0 || ch <= 0) return;
  int ww = 0, wh = 0;
  SDL_GetWindowSize(g_window, &ww, &wh);
  if (ww != cw || wh != ch) SDL_SetWindowSize(g_window, cw, ch);
}

void frame() {
  const double now = emscripten_get_now();
  const double dt = g_lastMs > 0.0 ? std::clamp((now - g_lastMs) / 1000.0, 0.0, 0.05) : (1.0 / 60.0);
  g_lastMs = now;

  SDL_Event e;
  while (SDL_PollEvent(&e)) {
    if (e.type == SDL_KEYDOWN || e.type == SDL_KEYUP) {
      const bool down = (e.type == SDL_KEYDOWN);
      if (down && !e.key.repeat) {
        if (e.key.keysym.sym == SDLK_m) g_showMinimap = !g_showMinimap;
        else if (e.key.keysym.sym == SDLK_n) loadMap(g_mapIdx + 1);
        else if (e.key.keysym.sym == SDLK_r) g_ray.reset();
      }
      switch (e.key.keysym.sym) {
        case SDLK_w: case SDLK_UP: g_keyFwd = down; break;
        case SDLK_s: case SDLK_DOWN: g_keyBack = down; break;
        case SDLK_a: g_keyLeft = down; break;
        case SDLK_d: g_keyRight = down; break;
        case SDLK_LEFT: case SDLK_q: g_keyRotL = down; break;
        case SDLK_RIGHT: case SDLK_e: g_keyRotR = down; break;
        default: break;
      }
    }
  }

  const double moveSpd = 3.2 * dt;
  const double rotSpd = 2.2 * dt;
  double fwd = (g_keyFwd ? moveSpd : 0.0) - (g_keyBack ? moveSpd : 0.0);
  double strafe = (g_keyRight ? moveSpd : 0.0) - (g_keyLeft ? moveSpd : 0.0);
  double rot = (g_keyRotR ? rotSpd : 0.0) - (g_keyRotL ? rotSpd : 0.0) + g_turnImpulse;
  g_turnImpulse *= 0.72;
  if (std::abs(g_turnImpulse) < 1e-4) g_turnImpulse = 0.0;

  if (rot != 0.0) g_ray.rotate(rot);
  if (fwd != 0.0 || strafe != 0.0) g_ray.move(fwd, strafe);

  syncSize();
  renderScene();
  SDL_UpdateTexture(g_frameTex, nullptr, g_pixels.data(), kRenderW * int(sizeof(uint32_t)));
  SDL_RenderClear(g_renderer);
  SDL_RenderCopy(g_renderer, g_frameTex, nullptr, nullptr);
  SDL_RenderPresent(g_renderer);
}
}  // namespace

extern "C" {
EMSCRIPTEN_KEEPALIVE void demo_pointer(float x, float y, int pressed) {
  if (x < 0.f || y < 0.f || !pressed) {
    g_ptrPressed = false;
    g_ptrLastX = -1.f;
    g_ptrLastY = -1.f;
    return;
  }
  if (!g_ptrPressed) {
    g_ptrPressed = true;
    g_ptrLastX = x;
    g_ptrLastY = y;
    return;
  }
  const float dx = x - g_ptrLastX;
  const float dy = y - g_ptrLastY;
  g_ptrLastX = x;
  g_ptrLastY = y;
  g_ray.rotate(double(dx) * 0.0045);
  g_ray.move(double(-dy) * 0.015, 0.0);
}

EMSCRIPTEN_KEEPALIVE void demo_action(int id) {
  switch (id) {
    case 1: g_ray.reset(); break;
    case 2: g_showMinimap = !g_showMinimap; break;
    case 3: loadMap(g_mapIdx + 1); break;
    case 4: g_turnImpulse -= 0.16; break;
    case 5: g_turnImpulse += 0.16; break;
    default: break;
  }
}
}

int main() {
  SDL_SetHint(SDL_HINT_EMSCRIPTEN_KEYBOARD_ELEMENT, "#canvas");
  if (SDL_Init(SDL_INIT_VIDEO) != 0) {
    SDL_Log("SDL_Init failed: %s", SDL_GetError());
    return 1;
  }
  int w = 800, h = 500;
  emscripten_get_canvas_element_size("#canvas", &w, &h);
  g_window = SDL_CreateWindow("Cub3D", SDL_WINDOWPOS_UNDEFINED, SDL_WINDOWPOS_UNDEFINED, w, h, 0);
  g_renderer = g_window ? SDL_CreateRenderer(g_window, -1, SDL_RENDERER_ACCELERATED) : nullptr;
  if (!g_renderer) {
    SDL_Log("Renderer failed: %s", SDL_GetError());
    return 1;
  }
  g_frameTex = SDL_CreateTexture(g_renderer, SDL_PIXELFORMAT_ARGB8888, SDL_TEXTUREACCESS_STREAMING, kRenderW, kRenderH);
  if (!g_frameTex) {
    SDL_Log("Texture failed: %s", SDL_GetError());
    return 1;
  }
  buildTextures();
  loadMap(0);
  emscripten_set_main_loop(frame, 0, 1);
  return 0;
}

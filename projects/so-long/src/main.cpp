// so_long — SDL2 + Emscripten 2D tile adventure.
// Map parsing, dual flood-fill validation, and tile logic live in game.hpp.
#include <SDL2/SDL.h>
#include <emscripten.h>
#include <emscripten/html5.h>

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdio>
#include <string>

#include "game.hpp"
#include "portfolio_host.h"

namespace {
SDL_Window* g_window = nullptr;
SDL_Renderer* g_renderer = nullptr;
solong::Game g_game;
int g_levelIdx = 0;

struct BoardLayout {
  int ox = 0;
  int oy = 0;
  int tile = 24;
  int hudH = 38;
};

const char* levelText(int idx) {
  switch ((idx % 3 + 3) % 3) {
    case 0: return solong::kLevel1;
    case 1: return solong::kLevel2;
    default: return solong::kLevel3;
  }
}

void loadLevel(int idx) {
  g_levelIdx = (idx % 3 + 3) % 3;
  g_game.loadBerText(levelText(g_levelIdx));
}

// Compact 5x7 uppercase/digit bitmap font for crisp canvas HUD text without external fonts.
const uint8_t* glyph5x7(char c) {
  static const uint8_t kBlank[7] = {0, 0, 0, 0, 0, 0, 0};
  static const uint8_t kColon[7] = {0, 4, 4, 0, 4, 4, 0};
  static const uint8_t kSlash[7] = {1, 2, 2, 4, 8, 8, 16};
  static const uint8_t kDash[7] = {0, 0, 0, 14, 0, 0, 0};
  static const uint8_t kBang[7] = {4, 4, 4, 4, 4, 0, 4};
  static const uint8_t kDigits[10][7] = {
      {14, 17, 19, 21, 25, 17, 14}, {4, 12, 4, 4, 4, 4, 14},
      {14, 17, 1, 6, 8, 16, 31},    {30, 1, 1, 14, 1, 1, 30},
      {2, 6, 10, 18, 31, 2, 2},     {31, 16, 30, 1, 1, 17, 14},
      {14, 16, 16, 30, 17, 17, 14}, {31, 1, 2, 4, 8, 8, 8},
      {14, 17, 17, 14, 17, 17, 14}, {14, 17, 17, 15, 1, 1, 14},
  };
  struct Letter { char ch; uint8_t r[7]; };
  static const Letter kLetters[] = {
      {'C', {14, 17, 16, 16, 16, 17, 14}}, {'D', {28, 18, 17, 17, 17, 18, 28}},
      {'E', {31, 16, 16, 30, 16, 16, 31}}, {'G', {14, 17, 16, 23, 17, 17, 14}},
      {'I', {14, 4, 4, 4, 4, 4, 14}},      {'K', {17, 18, 20, 24, 20, 18, 17}},
      {'L', {16, 16, 16, 16, 16, 16, 31}}, {'M', {17, 27, 21, 21, 17, 17, 17}},
      {'N', {17, 25, 21, 19, 17, 17, 17}}, {'O', {14, 17, 17, 17, 17, 17, 14}},
      {'P', {30, 17, 17, 30, 16, 16, 16}}, {'R', {30, 17, 17, 30, 20, 18, 17}},
      {'S', {15, 16, 16, 14, 1, 1, 30}},   {'T', {31, 4, 4, 4, 4, 4, 4}},
      {'U', {17, 17, 17, 17, 17, 17, 14}}, {'V', {17, 17, 17, 17, 17, 10, 4}},
      {'W', {17, 17, 17, 21, 21, 27, 17}}, {'X', {17, 17, 10, 4, 10, 17, 17}},
  };
  if (c >= '0' && c <= '9') return kDigits[c - '0'];
  if (c == ':') return kColon;
  if (c == '/') return kSlash;
  if (c == '-') return kDash;
  if (c == '!') return kBang;
  if (c >= 'a' && c <= 'z') c = char(c - 'a' + 'A');
  for (const auto& l : kLetters) if (l.ch == c) return l.r;
  return kBlank;
}

void drawText(int x, int y, int scale, const std::string& txt) {
  int cx = x;
  for (char ch : txt) {
    const uint8_t* rows = glyph5x7(ch);
    for (int r = 0; r < 7; ++r) {
      for (int b = 0; b < 5; ++b) {
        if ((rows[r] >> (4 - b)) & 1) {
          SDL_Rect px{cx + b * scale, y + r * scale, scale, scale};
          SDL_RenderFillRect(g_renderer, &px);
        }
      }
    }
    cx += 6 * scale;
  }
}

BoardLayout computeLayout(int cw, int ch) {
  BoardLayout bl;
  bl.hudH = std::max(34, std::min(54, ch / 12));
  const int gw = std::max(1, g_game.width());
  const int gh = std::max(1, g_game.height());
  const int availW = std::max(64, cw - 32);
  const int availH = std::max(64, ch - bl.hudH - 28);
  bl.tile = std::max(8, std::min(availW / gw, availH / gh));
  bl.ox = (cw - gw * bl.tile) / 2;
  bl.oy = bl.hudH + (availH - gh * bl.tile) / 2;
  return bl;
}

void syncSize(int& cw, int& ch) {
  emscripten_get_canvas_element_size("#canvas", &cw, &ch);
  if (cw <= 0 || ch <= 0) { cw = 800; ch = 500; return; }
  int ww = 0, wh = 0;
  SDL_GetWindowSize(g_window, &ww, &wh);
  if (ww != cw || wh != ch) SDL_SetWindowSize(g_window, cw, ch);
}

void frame() {
  SDL_Event e;
  while (SDL_PollEvent(&e)) {
    if (e.type != SDL_KEYDOWN || e.key.repeat) continue;
    switch (e.key.keysym.sym) {
      case SDLK_w: case SDLK_UP: g_game.step(solong::Dir::Up); break;
      case SDLK_s: case SDLK_DOWN: g_game.step(solong::Dir::Down); break;
      case SDLK_a: case SDLK_LEFT: g_game.step(solong::Dir::Left); break;
      case SDLK_d: case SDLK_RIGHT: g_game.step(solong::Dir::Right); break;
      case SDLK_r: g_game.reset(); break;
      case SDLK_n: loadLevel(g_levelIdx + 1); break;
      default: break;
    }
  }

  int cw = 800, ch = 500;
  syncSize(cw, ch);
  const BoardLayout bl = computeLayout(cw, ch);
  const double sec = emscripten_get_now() / 1000.0;
  const float pulse = 0.5f + 0.5f * std::sin(float(sec) * 4.5f);

  SDL_SetRenderDrawColor(g_renderer, 11, 13, 19, 255);
  SDL_RenderClear(g_renderer);

  // HUD strip
  SDL_SetRenderDrawColor(g_renderer, 20, 22, 30, 255);
  SDL_Rect hudBg{0, 0, cw, bl.hudH};
  SDL_RenderFillRect(g_renderer, &hudBg);
  SDL_SetRenderDrawColor(g_renderer, 201, 168, 76, 255);
  const int scale = std::max(2, std::min(3, bl.hudH / 16));
  char buf[96];
  std::snprintf(buf, sizeof buf, "LVL %d/3   MOVES:%d   COINS:%d/%d",
                g_levelIdx + 1, g_game.moves(), g_game.collected(), g_game.totalCollectibles());
  drawText(16, (bl.hudH - 7 * scale) / 2, scale, buf);

  // Grid tiles
  for (int y = 0; y < g_game.height(); ++y) {
    for (int x = 0; x < g_game.width(); ++x) {
      const char chTile = g_game.at(x, y);
      const int tx = bl.ox + x * bl.tile;
      const int ty = bl.oy + y * bl.tile;
      const int ts = bl.tile;
      SDL_Rect cell{tx, ty, ts, ts};

      if (chTile == '1') {
        SDL_SetRenderDrawColor(g_renderer, 40, 42, 54, 255);
        SDL_RenderFillRect(g_renderer, &cell);
        SDL_SetRenderDrawColor(g_renderer, 62, 60, 56, 255);
        SDL_Rect inner{tx + 2, ty + 2, std::max(1, ts - 4), std::max(1, ts - 4)};
        SDL_RenderDrawRect(g_renderer, &inner);
      } else {
        SDL_SetRenderDrawColor(g_renderer, 16, 18, 25, 255);
        SDL_RenderFillRect(g_renderer, &cell);
        SDL_SetRenderDrawColor(g_renderer, 25, 28, 38, 255);
        SDL_RenderDrawRect(g_renderer, &cell);
      }

      if (chTile == 'C') {
        const int pad = std::max(3, ts / 4 + int((1.f - pulse) * (ts / 12.f)));
        const int sz = std::max(4, ts - 2 * pad);
        SDL_SetRenderDrawColor(g_renderer, uint8_t(200 + 40 * pulse), uint8_t(162 + 45 * pulse), 70, 255);
        SDL_Rect gem{tx + (ts - sz) / 2, ty + (ts - sz) / 2, sz, sz};
        SDL_RenderFillRect(g_renderer, &gem);
        SDL_SetRenderDrawColor(g_renderer, 250, 232, 165, 255);
        SDL_RenderDrawRect(g_renderer, &gem);
      } else if (chTile == 'E') {
        const bool open = g_game.exitUnlocked();
        SDL_SetRenderDrawColor(g_renderer, open ? 110 : 75, open ? 225 : 80, open ? 185 : 95, 255);
        SDL_Rect outer{tx + ts / 6, ty + ts / 6, std::max(4, ts * 2 / 3), std::max(4, ts * 2 / 3)};
        SDL_RenderFillRect(g_renderer, &outer);
        SDL_SetRenderDrawColor(g_renderer, 14, 16, 22, 255);
        const int hole = std::max(2, ts / 3);
        SDL_Rect core{tx + (ts - hole) / 2, ty + (ts - hole) / 2, hole, hole};
        SDL_RenderFillRect(g_renderer, &core);
      }
    }
  }

  // Player
  {
    const int tx = bl.ox + g_game.playerX() * bl.tile;
    const int ty = bl.oy + g_game.playerY() * bl.tile;
    const int ts = bl.tile;
    const int pad = std::max(2, ts / 7);
    SDL_SetRenderDrawColor(g_renderer, 240, 215, 140, 255);
    SDL_Rect body{tx + pad, ty + pad, std::max(4, ts - 2 * pad), std::max(4, ts - 2 * pad)};
    SDL_RenderFillRect(g_renderer, &body);
    // Directional visor indicator
    SDL_SetRenderDrawColor(g_renderer, 18, 20, 28, 255);
    const int eye = std::max(2, ts / 5);
    int ex = tx + ts / 2 - eye / 2;
    int ey = ty + ts / 2 - eye / 2;
    if (g_game.facing() == solong::Dir::Left) ex -= ts / 6;
    if (g_game.facing() == solong::Dir::Right) ex += ts / 6;
    if (g_game.facing() == solong::Dir::Up) ey -= ts / 6;
    if (g_game.facing() == solong::Dir::Down) ey += ts / 6;
    SDL_Rect visor{ex, ey, eye, eye};
    SDL_RenderFillRect(g_renderer, &visor);
  }

  if (g_game.won()) {
    SDL_SetRenderDrawColor(g_renderer, 14, 16, 22, 230);
    const int bw = std::min(cw - 40, 340);
    const int bh = 68;
    SDL_Rect box{(cw - bw) / 2, (ch - bh) / 2, bw, bh};
    SDL_RenderFillRect(g_renderer, &box);
    SDL_SetRenderDrawColor(g_renderer, 201, 168, 76, 255);
    SDL_RenderDrawRect(g_renderer, &box);
    drawText(box.x + 28, box.y + 18, 2, "EXIT REACHED! R OR NEXT");
  }

  SDL_RenderPresent(g_renderer);
}
}  // namespace

extern "C" {
EMSCRIPTEN_KEEPALIVE void demo_pointer(float x, float y, int pressed) {
  static bool wasPressed = false;
  if (!pressed || x < 0.f || y < 0.f) {
    wasPressed = false;
    return;
  }
  if (wasPressed) return;
  wasPressed = true;

  int cw = 800, ch = 500;
  emscripten_get_canvas_element_size("#canvas", &cw, &ch);
  const BoardLayout bl = computeLayout(cw, ch);
  const float pCx = float(bl.ox) + (float(g_game.playerX()) + 0.5f) * float(bl.tile);
  const float pCy = float(bl.oy) + (float(g_game.playerY()) + 0.5f) * float(bl.tile);
  const float dx = x - pCx;
  const float dy = y - pCy;
  if (std::abs(dx) < 4.f && std::abs(dy) < 4.f) return;
  if (std::abs(dx) >= std::abs(dy)) g_game.step(dx > 0 ? solong::Dir::Right : solong::Dir::Left);
  else g_game.step(dy > 0 ? solong::Dir::Down : solong::Dir::Up);
}

EMSCRIPTEN_KEEPALIVE void demo_action(int id) {
  switch (id) {
    case 1: g_game.reset(); break;
    case 2: loadLevel(g_levelIdx + 1); break;
    case 3: g_game.step(solong::Dir::Up); break;
    case 4: g_game.step(solong::Dir::Down); break;
    case 5: g_game.step(solong::Dir::Left); break;
    case 6: g_game.step(solong::Dir::Right); break;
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
  g_window = SDL_CreateWindow("so_long", SDL_WINDOWPOS_UNDEFINED, SDL_WINDOWPOS_UNDEFINED, w, h, 0);
  g_renderer = g_window ? SDL_CreateRenderer(g_window, -1, SDL_RENDERER_ACCELERATED) : nullptr;
  if (!g_renderer) {
    SDL_Log("Renderer failed: %s", SDL_GetError());
    return 1;
  }
  loadLevel(0);
  emscripten_set_main_loop(frame, 0, 1);
  return 0;
}

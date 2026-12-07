// push_swap Visualizer — SDL2 + Emscripten browser demo.
// Two-stack machine and chunk-range sorting live in sorter.hpp (unit-tested natively).
#include <SDL2/SDL.h>
#include <emscripten.h>
#include <emscripten/html5.h>

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <string>
#include <vector>

#include "portfolio_host.h"
#include "sorter.hpp"

namespace {
SDL_Window* g_window = nullptr;
SDL_Renderer* g_renderer = nullptr;
pushswap::Machine g_machine;
std::vector<pushswap::Op> g_ops;
size_t g_cursor = 0;
int g_count = 50;
uint32_t g_seed = 0x1337BEEFu;
double g_opsPerSec = 42.0;
double g_accum = 0.0;
double g_holdSec = 0.0;
double g_lastMs = 0.0;
const char* g_lastOp = "READY";

void startRun(int count, uint32_t seed) {
  g_count = std::clamp(count, 10, 200);
  g_seed = seed;
  auto init = pushswap::makeShuffledRanks(g_count, g_seed);
  g_machine.init(init);
  g_ops = pushswap::computeSortOps(init);
  g_cursor = 0;
  g_accum = 0.0;
  g_holdSec = 0.0;
  g_lastOp = "INIT";
}

void restartCurrent() {
  g_machine.reset();
  g_cursor = 0;
  g_accum = 0.0;
  g_holdSec = 0.0;
  g_lastOp = "RESET";
}

const uint8_t* glyph5x7(char c) {
  static const uint8_t kBlank[7] = {0, 0, 0, 0, 0, 0, 0};
  static const uint8_t kColon[7] = {0, 4, 4, 0, 4, 4, 0};
  static const uint8_t kSlash[7] = {1, 2, 2, 4, 8, 8, 16};
  static const uint8_t kPipe[7] = {4, 4, 4, 4, 4, 4, 4};
  static const uint8_t kDigits[10][7] = {
      {14, 17, 19, 21, 25, 17, 14}, {4, 12, 4, 4, 4, 4, 14},
      {14, 17, 1, 6, 8, 16, 31},    {30, 1, 1, 14, 1, 1, 30},
      {2, 6, 10, 18, 31, 2, 2},     {31, 16, 30, 1, 1, 17, 14},
      {14, 16, 16, 30, 17, 17, 14}, {31, 1, 2, 4, 8, 8, 8},
      {14, 17, 17, 14, 17, 17, 14}, {14, 17, 17, 15, 1, 1, 14},
  };
  struct Letter { char ch; uint8_t r[7]; };
  static const Letter kLetters[] = {
      {'A', {14, 17, 17, 31, 17, 17, 17}}, {'B', {30, 17, 17, 30, 17, 17, 30}},
      {'C', {14, 17, 16, 16, 16, 17, 14}}, {'D', {28, 18, 17, 17, 17, 18, 28}},
      {'E', {31, 16, 16, 30, 16, 16, 31}}, {'I', {14, 4, 4, 4, 4, 4, 14}},
      {'K', {17, 18, 20, 24, 20, 18, 17}}, {'N', {17, 25, 21, 19, 17, 17, 17}},
      {'O', {14, 17, 17, 17, 17, 17, 14}}, {'P', {30, 17, 17, 30, 16, 16, 16}},
      {'R', {30, 17, 17, 30, 20, 18, 17}}, {'S', {15, 16, 16, 14, 1, 1, 30}},
      {'T', {31, 4, 4, 4, 4, 4, 4}},      {'X', {17, 17, 10, 4, 10, 17, 17}},
      {'Y', {17, 17, 10, 4, 4, 4, 4}},
  };
  if (c >= '0' && c <= '9') return kDigits[c - '0'];
  if (c == ':') return kColon;
  if (c == '/') return kSlash;
  if (c == '|') return kPipe;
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

void syncSize(int& cw, int& ch) {
  emscripten_get_canvas_element_size("#canvas", &cw, &ch);
  if (cw <= 0 || ch <= 0) { cw = 800; ch = 500; return; }
  int ww = 0, wh = 0;
  SDL_GetWindowSize(g_window, &ww, &wh);
  if (ww != cw || wh != ch) SDL_SetWindowSize(g_window, cw, ch);
}

void drawStack(const std::deque<int>& stack, int x, int y, int w, int h, int maxRank, bool highlightTop) {
  if (stack.empty() || w <= 4 || h <= 4) return;
  const int n = std::max(g_count, int(stack.size()));
  const float rowH = float(h) / float(n);
  const int barH = std::max(2, int(std::floor(rowH)) - (rowH >= 4.0f ? 1 : 0));

  for (size_t i = 0; i < stack.size(); ++i) {
    const float ratio = float(stack[i] + 1) / float(std::max(1, maxRank));
    const int bw = std::max(6, int(ratio * float(w)));
    const int by = y + int(float(i) * rowH);
    const bool isTop = (i == 0 && highlightTop);

    const uint8_t r = isTop ? 250 : uint8_t(70 + ratio * 170.0f);
    const uint8_t g = isTop ? 232 : uint8_t(66 + ratio * 138.0f);
    const uint8_t b = isTop ? 160 : uint8_t(62 + ratio * 30.0f);
    SDL_SetRenderDrawColor(g_renderer, r, g, b, 255);
    SDL_Rect rect{x, by, bw, barH};
    SDL_RenderFillRect(g_renderer, &rect);
  }
}

void frame() {
  const double now = emscripten_get_now();
  const double dt = g_lastMs > 0.0 ? std::clamp((now - g_lastMs) / 1000.0, 0.0, 0.1) : (1.0 / 60.0);
  g_lastMs = now;

  SDL_Event e;
  while (SDL_PollEvent(&e)) {
    if (e.type != SDL_KEYDOWN || e.key.repeat) continue;
    switch (e.key.keysym.sym) {
      case SDLK_r: startRun(50, g_seed + 0x9E3779B9u); break;
      case SDLK_1: startRun(20, g_seed + 0x9E3779B9u); break;
      case SDLK_2: startRun(100, g_seed + 0x9E3779B9u); break;
      case SDLK_SPACE: restartCurrent(); break;
      case SDLK_PLUS: case SDLK_EQUALS: case SDLK_KP_PLUS:
        g_opsPerSec = std::min(600.0, g_opsPerSec * 1.4); break;
      case SDLK_MINUS: case SDLK_KP_MINUS:
        g_opsPerSec = std::max(6.0, g_opsPerSec / 1.4); break;
      default: break;
    }
  }

  if (g_cursor < g_ops.size()) {
    g_accum += dt * g_opsPerSec;
    while (g_accum >= 1.0 && g_cursor < g_ops.size()) {
      const pushswap::Op op = g_ops[g_cursor++];
      g_machine.apply(op);
      g_lastOp = pushswap::opName(op);
      g_accum -= 1.0;
    }
  } else {
    g_holdSec += dt;
    if (g_holdSec >= 2.6) startRun(g_count, g_seed + 0x9E3779B9u);
  }

  int cw = 800, ch = 500;
  syncSize(cw, ch);

  SDL_SetRenderDrawColor(g_renderer, 11, 13, 19, 255);
  SDL_RenderClear(g_renderer);

  const int hudH = std::max(36, std::min(54, ch / 11));
  SDL_SetRenderDrawColor(g_renderer, 20, 22, 30, 255);
  SDL_Rect hudBg{0, 0, cw, hudH};
  SDL_RenderFillRect(g_renderer, &hudBg);

  const int scale = std::max(2, std::min(3, hudH / 16));
  char buf[96];
  std::snprintf(buf, sizeof buf, "OPS:%zu/%zu | A:%zu B:%zu | %s",
                g_cursor, g_ops.size(), g_machine.a().size(), g_machine.b().size(),
                g_cursor >= g_ops.size() ? "SORTED" : g_lastOp);
  SDL_SetRenderDrawColor(g_renderer, 201, 168, 76, 255);
  drawText(16, (hudH - 7 * scale) / 2, scale, buf);

  // Stack labels & containers
  const int pad = 18;
  const int colGap = 24;
  const int colW = std::max(40, (cw - 2 * pad - colGap) / 2);
  const int topY = hudH + 30;
  const int stackH = std::max(40, ch - topY - 22);

  SDL_SetRenderDrawColor(g_renderer, 150, 145, 135, 255);
  drawText(pad, hudH + 10, 2, "STACK A");
  drawText(pad + colW + colGap, hudH + 10, 2, "STACK B");

  SDL_SetRenderDrawColor(g_renderer, 26, 29, 38, 255);
  SDL_Rect boxA{pad - 4, topY - 4, colW + 8, stackH + 8};
  SDL_Rect boxB{pad + colW + colGap - 4, topY - 4, colW + 8, stackH + 8};
  SDL_RenderDrawRect(g_renderer, &boxA);
  SDL_RenderDrawRect(g_renderer, &boxB);

  drawStack(g_machine.a(), pad, topY, colW, stackH, g_count, g_cursor < g_ops.size());
  drawStack(g_machine.b(), pad + colW + colGap, topY, colW, stackH, g_count, g_cursor < g_ops.size());

  // Subtle gold completion sweep & progress bar
  const float prog = g_ops.empty() ? 1.0f : float(g_cursor) / float(g_ops.size());
  SDL_SetRenderDrawColor(g_renderer, 28, 32, 42, 255);
  SDL_Rect track{0, ch - 6, cw, 6};
  SDL_RenderFillRect(g_renderer, &track);
  SDL_SetRenderDrawColor(g_renderer, 201, 168, 76, 255);
  SDL_Rect fill{0, ch - 6, int(float(cw) * prog), 6};
  SDL_RenderFillRect(g_renderer, &fill);

  if (g_cursor >= g_ops.size()) {
    const int sweepY = topY + int(std::fmod(g_holdSec * 160.0, double(std::max(1, stackH))));
    SDL_SetRenderDrawColor(g_renderer, 240, 215, 140, 255);
    SDL_Rect sweep{pad, sweepY, colW, 2};
    SDL_RenderFillRect(g_renderer, &sweep);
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
  if (g_cursor >= g_ops.size()) {
    startRun(g_count, g_seed + 0x9E3779B9u);
  } else {
    for (int step = 0; step < 15 && g_cursor < g_ops.size(); ++step) {
      const pushswap::Op op = g_ops[g_cursor++];
      g_machine.apply(op);
      g_lastOp = pushswap::opName(op);
    }
  }
}

EMSCRIPTEN_KEEPALIVE void demo_action(int id) {
  switch (id) {
    case 1: startRun(50, g_seed + 0x9E3779B9u); break;
    case 2: startRun(100, g_seed + 0x9E3779B9u); break;
    case 3: g_opsPerSec = std::min(600.0, g_opsPerSec * 1.5); break;
    case 4: g_opsPerSec = std::max(6.0, g_opsPerSec / 1.5); break;
    case 5: restartCurrent(); break;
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
  g_window = SDL_CreateWindow("push_swap", SDL_WINDOWPOS_UNDEFINED, SDL_WINDOWPOS_UNDEFINED, w, h, 0);
  g_renderer = g_window ? SDL_CreateRenderer(g_window, -1, SDL_RENDERER_ACCELERATED) : nullptr;
  if (!g_renderer) {
    SDL_Log("Renderer failed: %s", SDL_GetError());
    return 1;
  }
  startRun(50, 0x1337BEEFu);
  emscripten_set_main_loop(frame, 0, 1);
  return 0;
}

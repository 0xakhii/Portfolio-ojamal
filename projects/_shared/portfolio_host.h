// portfolio_host.h — the tiny C/C++ side of the portfolio "host protocol".
// Include in exactly ONE translation unit of a browser demo.
//
// Exports that host.js looks for (all optional, matched by name):
//   void demo_set_paused(int paused)        - provided here (main-loop demos)
//   void demo_pointer(float x, float y, int pressed)
//                                           - pointer in canvas pixels; x < 0 = pointer left
//   void demo_action(int id)                - toolbar buttons declared in CMake ACTIONS
//   void demo_resize(int w, int h)          - canvas pixel size changed (optional)
#pragma once
#ifdef __EMSCRIPTEN__
#include <emscripten.h>
#ifdef __cplusplus
extern "C" {
#endif
EMSCRIPTEN_KEEPALIVE void demo_set_paused(int paused) {
  if (paused) emscripten_pause_main_loop(); else emscripten_resume_main_loop();
}
#ifdef __cplusplus
}
#endif
#endif

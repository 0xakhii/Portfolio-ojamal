// flock.hpp — header-only boids simulation core. No SDL / Emscripten dependency, so it is unit-tested natively.
#pragma once
#include <algorithm>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

namespace flock {

struct Boid { float x = 0, y = 0, vx = 0, vy = 0; };

struct Params {
  float perception = 56.f;   // neighbour radius (px at 800px world height; scaled with the canvas)
  float separation = 20.f;   // personal-space radius
  float minSpeed = 80.f, maxSpeed = 210.f;
  float maxAccel = 520.f;
  float wSep = 2.2f, wAli = 1.0f, wCoh = 0.8f;
  float pointerRadius = 200.f, pointerForce = 900.f;
  float margin = 70.f, wallForce = 700.f;
};

class Flock {
 public:
  static constexpr size_t kMaxBoids = 6000;

  explicit Flock(uint32_t seed = 1u) : rng_(seed ? seed : 1u) {}

  void resize(float w, float h) {
    w_ = std::max(w, 16.f); h_ = std::max(h, 16.f);
    scale_ = std::max(0.4f, h_ / 800.f);
    for (auto& b : boids_) clampInside(b);
  }
  void setCount(size_t n) {
    n = std::min(n, kMaxBoids);
    while (boids_.size() < n) boids_.push_back(spawn());
    boids_.resize(n);
  }
  void reset() { const size_t n = boids_.size(); boids_.clear(); setCount(n); }
  // x < 0 means "no pointer". pressed -> attract, otherwise repel (mouse hover).
  void setPointer(float x, float y, bool pressed) { px_ = x; py_ = y; pressed_ = pressed; }

  void step(float dt) {
    if (!(dt > 0.f)) return;
    dt = std::min(dt, 1.f / 20.f);                         // survive tab switches / huge frames
    const size_t n = boids_.size();
    if (n == 0) return;
    const float R = p_.perception * scale_, R2 = R * R;
    const float S = p_.separation * scale_, S2 = S * S;
    buildGrid(R);

    accel_.assign(n, V2{0.f, 0.f});
    for (size_t i = 0; i < n; ++i) {
      const Boid& b = boids_[i];
      float sx = 0, sy = 0, ax = 0, ay = 0, cx = 0, cy = 0; int cnt = 0;
      const int gx = cellX(b.x), gy = cellY(b.y);
      for (int oy = std::max(gy - 1, 0); oy <= std::min(gy + 1, gh_ - 1); ++oy)
        for (int ox = std::max(gx - 1, 0); ox <= std::min(gx + 1, gw_ - 1); ++ox) {
          const int c = oy * gw_ + ox;
          for (int k = cellStart_[c]; k < cellStart_[c + 1]; ++k) {
            const size_t j = size_t(items_[k]); if (j == i) continue;
            const Boid& o = boids_[j];
            const float dx = o.x - b.x, dy = o.y - b.y, d2 = dx * dx + dy * dy;
            if (d2 >= R2 || d2 < 1e-6f) continue;
            ax += o.vx; ay += o.vy; cx += o.x; cy += o.y; ++cnt;
            if (d2 < S2) { sx -= dx / d2; sy -= dy / d2; }
          }
        }
      float fx = 0, fy = 0;
      if (cnt) {
        const float inv = 1.f / float(cnt);
        const float sepK = p_.wSep * S * 90.f * scale_;
        fx += p_.wAli * (ax * inv - b.vx) * 3.f + p_.wCoh * (cx * inv - b.x) * 2.f + sx * sepK;
        fy += p_.wAli * (ay * inv - b.vy) * 3.f + p_.wCoh * (cy * inv - b.y) * 2.f + sy * sepK;
      }
      if (px_ >= 0.f) {                                    // pointer: attract when pressed, else repel
        const float dx = px_ - b.x, dy = py_ - b.y, d = std::sqrt(dx * dx + dy * dy), r = p_.pointerRadius * scale_;
        if (d < r && d > 1e-3f) {
          const float s = (pressed_ ? 1.f : -1.f) * p_.pointerForce * scale_ * (1.f - d / r) / d;
          fx += dx * s; fy += dy * s;
        }
      }
      const float m = p_.margin * scale_, wf = p_.wallForce * scale_;   // soft walls
      if (b.x < m) fx += wf * (m - b.x) / m; else if (b.x > w_ - m) fx -= wf * (b.x - (w_ - m)) / m;
      if (b.y < m) fy += wf * (m - b.y) / m; else if (b.y > h_ - m) fy -= wf * (b.y - (h_ - m)) / m;
      const float amax = p_.maxAccel * scale_, a2 = fx * fx + fy * fy;
      if (a2 > amax * amax) { const float k = amax / std::sqrt(a2); fx *= k; fy *= k; }
      accel_[i] = V2{fx, fy};
    }
    const float vmin = p_.minSpeed * scale_, vmax = p_.maxSpeed * scale_;
    for (size_t i = 0; i < n; ++i) {
      Boid& b = boids_[i];
      b.vx += accel_[i].x * dt; b.vy += accel_[i].y * dt;
      float sp = std::sqrt(b.vx * b.vx + b.vy * b.vy);
      if (!(sp > 1e-4f)) { b.vx = vmin; b.vy = 0; sp = vmin; }
      const float t = std::clamp(sp, vmin, vmax) / sp; b.vx *= t; b.vy *= t;
      b.x += b.vx * dt; b.y += b.vy * dt;
      clampInside(b);
    }
  }

  const std::vector<Boid>& boids() const { return boids_; }
  std::vector<Boid>& boids() { return boids_; }
  float width() const { return w_; }
  float height() const { return h_; }
  float scale() const { return scale_; }
  Params& params() { return p_; }

 private:
  struct V2 { float x, y; };
  uint32_t next() { rng_ ^= rng_ << 13; rng_ ^= rng_ >> 17; rng_ ^= rng_ << 5; return rng_; }
  float rnd() { return float(next() & 0xFFFFFFu) / float(0x1000000); }
  Boid spawn() {
    const float a = rnd() * 6.2831853f, sp = (p_.minSpeed + rnd() * (p_.maxSpeed - p_.minSpeed)) * scale_;
    return Boid{rnd() * w_, rnd() * h_, std::cos(a) * sp, std::sin(a) * sp};
  }
  void clampInside(Boid& b) const { b.x = std::clamp(b.x, 0.f, w_); b.y = std::clamp(b.y, 0.f, h_); }
  int cellX(float x) const { return std::clamp(int(x / cell_), 0, gw_ - 1); }
  int cellY(float y) const { return std::clamp(int(y / cell_), 0, gh_ - 1); }
  void buildGrid(float cell) {
    cell_ = std::max(cell, 8.f);
    gw_ = std::max(1, int(std::ceil(w_ / cell_))); gh_ = std::max(1, int(std::ceil(h_ / cell_)));
    const size_t n = boids_.size(), cells = size_t(gw_) * size_t(gh_);
    cellStart_.assign(cells + 1, 0); items_.resize(n); cellOfBoid_.resize(n);
    for (size_t i = 0; i < n; ++i) {
      const int c = cellY(boids_[i].y) * gw_ + cellX(boids_[i].x);
      cellOfBoid_[i] = c; ++cellStart_[size_t(c) + 1];
    }
    for (size_t c = 0; c < cells; ++c) cellStart_[c + 1] += cellStart_[c];
    std::vector<int> fill(cellStart_.begin(), cellStart_.end() - 1);
    for (size_t i = 0; i < n; ++i) items_[size_t(fill[size_t(cellOfBoid_[i])]++)] = int(i);
  }

  Params p_;
  uint32_t rng_;
  float w_ = 800, h_ = 600, scale_ = 0.75f, cell_ = 56.f;
  float px_ = -1, py_ = -1; bool pressed_ = false;
  int gw_ = 1, gh_ = 1;
  std::vector<Boid> boids_;
  std::vector<V2> accel_;
  std::vector<int> cellStart_, items_, cellOfBoid_;
};

}  // namespace flock

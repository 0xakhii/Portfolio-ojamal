#pragma once
// Core .ber map parser, dual flood-fill path validator (from 42 so_long/path.c),
// and tile movement engine (from 42 so_long/p_move.c). Dependency-free C++17.
#include <algorithm>
#include <sstream>
#include <string>
#include <vector>

namespace solong {

inline const char* kLevel1 =
    "1111111111111\n"
    "10C10000000C1\n"
    "1000011111001\n"
    "1P0011E00C001\n"
    "1111111111111\n";

inline const char* kLevel2 =
    "1111111111111111111111111111111111\n"
    "1E0000000000000C00000C000000000001\n"
    "1010010010101010001001000000010101\n"
    "1P0000000C00C0000000000000000000C1\n"
    "1111111111111111111111111111111111\n";

inline const char* kLevel3 =
    "11111111111111111111111111111111111\n"
    "1E000000000000000000C00001C0000C001\n"
    "1110110000C0000011111000C1111000001\n"
    "1P0000000000000C000C00000100C000001\n"
    "11100C000100000000000000010000000C1\n"
    "10000000011000000000000000001111111\n"
    "100100000C000011100C000000001100001\n"
    "10C1C000111000001111101000000001101\n"
    "101110001C00000011C1101000000001101\n"
    "10010000111000001101101000000001101\n"
    "100C00000C111000000C1C1000C00000101\n"
    "11111111111111111111111111111111111\n";

enum class Dir { Up, Down, Left, Right };

class Game {
 public:
  bool loadBerText(const std::string& text, std::string* err = nullptr) {
    std::istringstream iss(text);
    std::string line;
    std::vector<std::string> rows;
    while (std::getline(iss, line)) {
      if (!line.empty() && line.back() == '\r') line.pop_back();
      if (line.empty()) continue;
      rows.push_back(line);
    }
    if (rows.size() < 3 || rows[0].size() < 3) {
      if (err) *err = "map too small";
      return false;
    }

    const size_t w = rows[0].size();
    const size_t h = rows.size();
    int pCount = 0, eCount = 0, cCount = 0;
    int px = 0, py = 0;

    for (size_t y = 0; y < h; ++y) {
      if (rows[y].size() != w) {
        if (err) *err = "map is not rectangular";
        return false;
      }
      for (size_t x = 0; x < w; ++x) {
        char ch = rows[y][x];
        if ((y == 0 || y == h - 1 || x == 0 || x == w - 1) && ch != '1') {
          if (err) *err = "map must be enclosed by walls";
          return false;
        }
        if (ch == 'P') {
          ++pCount;
          px = int(x);
          py = int(y);
        } else if (ch == 'E') {
          ++eCount;
        } else if (ch == 'C') {
          ++cCount;
        } else if (ch != '0' && ch != '1') {
          if (err) *err = std::string("invalid tile '") + ch + "'";
          return false;
        }
      }
    }

    if (pCount != 1 || eCount != 1 || cCount < 1) {
      if (err) *err = "map requires 1 player, 1 exit, and at least 1 collectible";
      return false;
    }

    // Dual flood-fill ported from 42 so_long/path.c:
    // 1) c_floodfill: collectibles must be reachable without stepping through 'E'.
    // 2) e_floodfill: exit must be reachable across visited floor tiles.
    std::vector<std::string> dup = rows;
    floodCollectibles(px, py, dup);
    for (const auto& r : dup) {
      if (r.find('C') != std::string::npos) {
        if (err) *err = "player cannot reach all collectibles";
        return false;
      }
    }
    floodExit(px, py, dup);
    for (const auto& r : dup) {
      if (r.find('E') != std::string::npos) {
        if (err) *err = "player cannot reach the exit";
        return false;
      }
    }

    initial_ = rows;
    grid_ = std::move(rows);
    width_ = int(w);
    height_ = int(h);
    px_ = initialPx_ = px;
    py_ = initialPy_ = py;
    totalCollectibles_ = cCount;
    collected_ = 0;
    moves_ = 0;
    won_ = false;
    facing_ = Dir::Right;
    return true;
  }

  void reset() {
    grid_ = initial_;
    px_ = initialPx_;
    py_ = initialPy_;
    collected_ = 0;
    moves_ = 0;
    won_ = false;
    facing_ = Dir::Right;
  }

  bool step(Dir dir) {
    if (won_ || width_ <= 0 || height_ <= 0) return false;
    facing_ = dir;
    int nx = px_, ny = py_;
    if (dir == Dir::Up) --ny;
    else if (dir == Dir::Down) ++ny;
    else if (dir == Dir::Left) --nx;
    else if (dir == Dir::Right) ++nx;

    if (nx < 0 || ny < 0 || nx >= width_ || ny >= height_) return false;
    const char target = grid_[ny][nx];
    if (target == '1') return false;
    if (target == 'E' && collected_ < totalCollectibles_) return false;

    ++moves_;
    if (target == 'E' && collected_ == totalCollectibles_) {
      grid_[py_][px_] = '0';
      px_ = nx;
      py_ = ny;
      won_ = true;
      return true;
    }

    if (target == 'C') ++collected_;
    grid_[py_][px_] = '0';
    grid_[ny][nx] = 'P';
    px_ = nx;
    py_ = ny;
    return true;
  }

  int width() const { return width_; }
  int height() const { return height_; }
  int playerX() const { return px_; }
  int playerY() const { return py_; }
  int moves() const { return moves_; }
  int collected() const { return collected_; }
  int totalCollectibles() const { return totalCollectibles_; }
  bool exitUnlocked() const { return collected_ >= totalCollectibles_; }
  bool won() const { return won_; }
  Dir facing() const { return facing_; }
  char at(int x, int y) const { return (x < 0 || y < 0 || x >= width_ || y >= height_) ? '1' : grid_[y][x]; }

 private:
  static void floodCollectibles(int x, int y, std::vector<std::string>& m) {
    // Iterative DFS/BFS avoids stack overflow on large maps while keeping exact path.c semantics.
    std::vector<std::pair<int, int>> stack{{x, y}};
    const int h = int(m.size()), w = int(m[0].size());
    while (!stack.empty()) {
      auto [cx, cy] = stack.back();
      stack.pop_back();
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      char ch = m[cy][cx];
      if (ch != '0' && ch != 'C' && ch != 'P') continue;
      m[cy][cx] = 'F';
      stack.push_back({cx + 1, cy});
      stack.push_back({cx - 1, cy});
      stack.push_back({cx, cy + 1});
      stack.push_back({cx, cy - 1});
    }
  }

  static void floodExit(int x, int y, std::vector<std::string>& m) {
    std::vector<std::pair<int, int>> stack{{x, y}};
    const int h = int(m.size()), w = int(m[0].size());
    while (!stack.empty()) {
      auto [cx, cy] = stack.back();
      stack.pop_back();
      if (cx < 0 || cy < 0 || cx >= w || cy >= h) continue;
      char ch = m[cy][cx];
      if (ch != '0' && ch != 'E' && ch != 'F') continue;
      m[cy][cx] = 'I';
      stack.push_back({cx + 1, cy});
      stack.push_back({cx - 1, cy});
      stack.push_back({cx, cy + 1});
      stack.push_back({cx, cy - 1});
    }
  }

  std::vector<std::string> initial_;
  std::vector<std::string> grid_;
  int width_ = 0, height_ = 0;
  int initialPx_ = 0, initialPy_ = 0;
  int px_ = 0, py_ = 0;
  int totalCollectibles_ = 0, collected_ = 0, moves_ = 0;
  bool won_ = false;
  Dir facing_ = Dir::Right;
};

}  // namespace solong

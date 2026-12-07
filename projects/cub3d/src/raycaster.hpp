#pragma once
// Core .cub map parser, closed-wall validator, sliding collision, and DDA raycaster.
// Dependency-free C++17 so it can be unit-tested natively and reused in the SDL2/Wasm shell.
#include <algorithm>
#include <cctype>
#include <cmath>
#include <cstdint>
#include <sstream>
#include <string>
#include <vector>

namespace cub3d {

struct Color {
  uint8_t r = 0;
  uint8_t g = 0;
  uint8_t b = 0;
};

enum class WallSide { North = 0, South = 1, East = 2, West = 3 };

struct RayHit {
  double dist = 1e6;
  double hitX = 0.0;
  double hitY = 0.0;
  double wallU = 0.0;
  WallSide side = WallSide::North;
  bool hit = false;
};

struct Pose {
  double x = 1.5;
  double y = 1.5;
  double dirX = 1.0;
  double dirY = 0.0;
  double planeX = 0.0;
  double planeY = 0.66;
};

inline const char* kMapSanctuary =
    "NO ./north.xpm\n"
    "SO ./south.xpm\n"
    "WE ./west.xpm\n"
    "EA ./east.xpm\n"
    "C 14,15,20\n"
    "F 28,25,20\n"
    "\n"
    "111111111111111111\n"
    "100000010000000001\n"
    "101101010110111001\n"
    "100001000000100001\n"
    "101000011010101101\n"
    "1000E0000010000001\n"
    "101011010011101101\n"
    "100000010000000001\n"
    "111101111101111011\n"
    "100000000000100001\n"
    "101101101110101101\n"
    "100001000000000001\n"
    "111111111111111111\n";

// Faithful layout from 0xakhii/Cub3d/maps/map1.cub with outer border sealed against void leaks.
inline const char* kMapOriginal =
    "WE ./path_to_the_west_texture.xpm\n"
    "NO ./path_to_the_north_texture.xpm\n"
    "SO ./path_to_the_south_texture.xpm\n"
    "EA ./path_to_the_east_texture.xpm\n"
    "C 140,50,60\n"
    "F 68,62,56\n"
    "\n"
    "        1111111111111111111111\n"
    "        1000000000110000000001\n"
    "        1011000001110000000001\n"
    "        1001000000000000000001\n"
    "111111110101100000111000000001\n"
    "100000000011000001110111110111\n"
    "11110111111111011100000010001 \n"
    "11110111111111011101010010001 \n"
    "11000000110101011100000000001 \n"
    "10000000000000001100000010001 \n"
    "10000000000000001101010010001 \n"
    "1100W000111010101111101111001 \n"
    "11110111111101011101111010001 \n"
    "11111111111111111111111111111 \n";

class Raycaster {
 public:
  static constexpr double kFovScale = 0.66;
  static constexpr double kMargin = 0.2;
  static constexpr int kMaxDdaSteps = 128;

  bool loadCubText(const std::string& text, std::string* err = nullptr) {
    std::istringstream iss(text);
    std::string line;
    Color ceilColor{14, 15, 20};
    Color floorColor{28, 25, 20};
    bool hasCeil = false, hasFloor = false;
    std::vector<std::string> rawMap;
    bool inMap = false;

    while (std::getline(iss, line)) {
      if (!line.empty() && line.back() == '\r') line.pop_back();
      const std::string trimmed = trim(line);
      if (!inMap) {
        if (trimmed.empty()) continue;
        if (startsWithToken(trimmed, "NO") || startsWithToken(trimmed, "SO") ||
            startsWithToken(trimmed, "WE") || startsWithToken(trimmed, "EA")) {
          continue;
        }
        if (startsWithToken(trimmed, "C")) {
          if (!parseColor(trimmed.substr(1), ceilColor)) {
            if (err) *err = "invalid ceiling color";
            return false;
          }
          hasCeil = true;
          continue;
        }
        if (startsWithToken(trimmed, "F")) {
          if (!parseColor(trimmed.substr(1), floorColor)) {
            if (err) *err = "invalid floor color";
            return false;
          }
          hasFloor = true;
          continue;
        }
        inMap = true;
      }
      if (trimmed.empty()) {
        if (err) *err = "empty line inside map";
        return false;
      }
      rawMap.push_back(line);
    }

    if (!hasCeil || !hasFloor || rawMap.size() < 3) {
      if (err) *err = "missing ceiling/floor colors or map rows";
      return false;
    }

    int maxW = 0;
    for (const auto& r : rawMap) maxW = std::max(maxW, int(r.size()));
    if (maxW < 3) {
      if (err) *err = "map too narrow";
      return false;
    }

    int h = int(rawMap.size());
    std::vector<std::string> padded(h, std::string(maxW, ' '));
    int spawns = 0;
    Pose startPose;

    for (int y = 0; y < h; ++y) {
      for (int x = 0; x < int(rawMap[y].size()); ++x) {
        char ch = rawMap[y][x];
        if (ch == ' ' || ch == '0' || ch == '1') {
          padded[y][x] = ch;
        } else if (ch == 'N' || ch == 'S' || ch == 'E' || ch == 'W') {
          ++spawns;
          startPose = makePose(x + 0.5, y + 0.5, ch);
          padded[y][x] = '0';
        } else {
          if (err) *err = std::string("unexpected map char '") + ch + "'";
          return false;
        }
      }
    }

    if (spawns != 1) {
      if (err) *err = "map must contain exactly one player spawn";
      return false;
    }

    // Closed-wall validation: every walkable tile must not touch boundary or space.
    for (int y = 0; y < h; ++y) {
      for (int x = 0; x < maxW; ++x) {
        if (padded[y][x] != '0') continue;
        if (y == 0 || y == h - 1 || x == 0 || x == maxW - 1) {
          if (err) *err = "map is not surrounded by walls";
          return false;
        }
        if (padded[y - 1][x] == ' ' || padded[y + 1][x] == ' ' ||
            padded[y][x - 1] == ' ' || padded[y][x + 1] == ' ') {
          if (err) *err = "map has an unclosed gap next to void";
          return false;
        }
      }
    }

    grid_ = std::move(padded);
    width_ = maxW;
    height_ = h;
    ceil_ = ceilColor;
    floor_ = floorColor;
    initial_ = startPose;
    pose_ = startPose;
    return true;
  }

  void reset() { pose_ = initial_; }

  bool isWallCell(int x, int y) const {
    if (x < 0 || y < 0 || x >= width_ || y >= height_) return true;
    return grid_[y][x] != '0';
  }

  bool isWalkable(double px, double py) const {
    const int minX = int(std::floor(px - kMargin));
    const int maxX = int(std::floor(px + kMargin));
    const int minY = int(std::floor(py - kMargin));
    const int maxY = int(std::floor(py + kMargin));
    for (int y = minY; y <= maxY; ++y) {
      for (int x = minX; x <= maxX; ++x) {
        if (isWallCell(x, y)) return false;
      }
    }
    return true;
  }

  void move(double forward, double strafe) {
    const double dx = pose_.dirX * forward - pose_.dirY * strafe;
    const double dy = pose_.dirY * forward + pose_.dirX * strafe;
    if (isWalkable(pose_.x + dx, pose_.y)) pose_.x += dx;
    if (isWalkable(pose_.x, pose_.y + dy)) pose_.y += dy;
  }

  void rotate(double angleRad) {
    const double c = std::cos(angleRad);
    const double s = std::sin(angleRad);
    const double oldDirX = pose_.dirX;
    pose_.dirX = pose_.dirX * c - pose_.dirY * s;
    pose_.dirY = oldDirX * s + pose_.dirY * c;
    const double oldPlaneX = pose_.planeX;
    pose_.planeX = pose_.planeX * c - pose_.planeY * s;
    pose_.planeY = oldPlaneX * s + pose_.planeY * c;
  }

  RayHit castRay(double rayDirX, double rayDirY) const {
    RayHit out;
    if (width_ <= 0 || height_ <= 0) return out;
    const double len = std::hypot(rayDirX, rayDirY);
    if (len < 1e-9) return out;

    int mapX = int(std::floor(pose_.x));
    int mapY = int(std::floor(pose_.y));
    const double deltaDistX = std::abs(rayDirX) < 1e-12 ? 1e30 : std::abs(1.0 / rayDirX);
    const double deltaDistY = std::abs(rayDirY) < 1e-12 ? 1e30 : std::abs(1.0 / rayDirY);

    int stepX = 0, stepY = 0;
    double sideDistX = 0.0, sideDistY = 0.0;
    if (rayDirX < 0) {
      stepX = -1;
      sideDistX = (pose_.x - mapX) * deltaDistX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1.0 - pose_.x) * deltaDistX;
    }
    if (rayDirY < 0) {
      stepY = -1;
      sideDistY = (pose_.y - mapY) * deltaDistY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1.0 - pose_.y) * deltaDistY;
    }

    int side = 0;
    for (int step = 0; step < kMaxDdaSteps; ++step) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaDistX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaDistY;
        mapY += stepY;
        side = 1;
      }
      if (isWallCell(mapX, mapY)) {
        out.hit = true;
        break;
      }
    }

    double perp = (side == 0) ? (sideDistX - deltaDistX) : (sideDistY - deltaDistY);
    if (!std::isfinite(perp) || perp < 1e-4) perp = 1e-4;
    out.dist = perp;
    out.hitX = pose_.x + rayDirX * perp;
    out.hitY = pose_.y + rayDirY * perp;

    double wallX = (side == 0) ? out.hitY : out.hitX;
    wallX -= std::floor(wallX);
    if (side == 0 && rayDirX > 0) wallX = 1.0 - wallX;
    if (side == 1 && rayDirY < 0) wallX = 1.0 - wallX;
    out.wallU = std::clamp(wallX, 0.0, 0.999999);

    if (side == 0) {
      out.side = (rayDirX > 0) ? WallSide::East : WallSide::West;
    } else {
      out.side = (rayDirY > 0) ? WallSide::South : WallSide::North;
    }
    return out;
  }

  int width() const { return width_; }
  int height() const { return height_; }
  char at(int x, int y) const { return (x < 0 || y < 0 || x >= width_ || y >= height_) ? ' ' : grid_[y][x]; }
  const Pose& pose() const { return pose_; }
  Color ceiling() const { return ceil_; }
  Color floor() const { return floor_; }

 private:
  static std::string trim(const std::string& s) {
    size_t a = 0;
    while (a < s.size() && std::isspace(static_cast<unsigned char>(s[a]))) ++a;
    size_t b = s.size();
    while (b > a && std::isspace(static_cast<unsigned char>(s[b - 1]))) --b;
    return s.substr(a, b - a);
  }

  static bool startsWithToken(const std::string& line, const std::string& tok) {
    if (line.size() <= tok.size()) return false;
    return line.compare(0, tok.size(), tok) == 0 &&
           std::isspace(static_cast<unsigned char>(line[tok.size()]));
  }

  static bool parseColor(const std::string& s, Color& out) {
    std::string clean = trim(s);
    for (char& ch : clean) {
      if (ch == ',') ch = ' ';
      else if (!std::isdigit(static_cast<unsigned char>(ch)) && !std::isspace(static_cast<unsigned char>(ch))) {
        return false;
      }
    }
    std::istringstream iss(clean);
    int r = -1, g = -1, b = -1;
    std::string extra;
    if (!(iss >> r >> g >> b) || (iss >> extra)) return false;
    if (r < 0 || r > 255 || g < 0 || g > 255 || b < 0 || b > 255) return false;
    out = Color{uint8_t(r), uint8_t(g), uint8_t(b)};
    return true;
  }

  static Pose makePose(double x, double y, char dir) {
    Pose p;
    p.x = x;
    p.y = y;
    switch (dir) {
      case 'N':
        p.dirX = 0.0; p.dirY = -1.0; p.planeX = kFovScale; p.planeY = 0.0;
        break;
      case 'S':
        p.dirX = 0.0; p.dirY = 1.0; p.planeX = -kFovScale; p.planeY = 0.0;
        break;
      case 'W':
        p.dirX = -1.0; p.dirY = 0.0; p.planeX = 0.0; p.planeY = -kFovScale;
        break;
      case 'E':
      default:
        p.dirX = 1.0; p.dirY = 0.0; p.planeX = 0.0; p.planeY = kFovScale;
        break;
    }
    return p;
  }

  std::vector<std::string> grid_;
  int width_ = 0;
  int height_ = 0;
  Color ceil_;
  Color floor_;
  Pose initial_;
  Pose pose_;
};

}  // namespace cub3d

#pragma once
// Two-stack machine and chunk-range sorting algorithm ported from 42 push_swap/sort.c.
// Dependency-free C++17 for native unit testing and WebAssembly visualization.
#include <algorithm>
#include <cstdint>
#include <deque>
#include <vector>

namespace pushswap {

enum class Op { Sa, Sb, Ss, Pa, Pb, Ra, Rb, Rr, Rra, Rrb, Rrr };

inline const char* opName(Op op) {
  switch (op) {
    case Op::Sa: return "sa";
    case Op::Sb: return "sb";
    case Op::Ss: return "ss";
    case Op::Pa: return "pa";
    case Op::Pb: return "pb";
    case Op::Ra: return "ra";
    case Op::Rb: return "rb";
    case Op::Rr: return "rr";
    case Op::Rra: return "rra";
    case Op::Rrb: return "rrb";
    case Op::Rrr: return "rrr";
  }
  return "";
}

class Machine {
 public:
  void init(std::vector<int> values) {
    initial_ = std::move(values);
    a_.assign(initial_.begin(), initial_.end());
    b_.clear();
  }

  void reset() {
    a_.assign(initial_.begin(), initial_.end());
    b_.clear();
  }

  void apply(Op op) {
    switch (op) {
      case Op::Sa: swapFront(a_); break;
      case Op::Sb: swapFront(b_); break;
      case Op::Ss: swapFront(a_); swapFront(b_); break;
      case Op::Pa: pushFront(b_, a_); break;
      case Op::Pb: pushFront(a_, b_); break;
      case Op::Ra: rotUp(a_); break;
      case Op::Rb: rotUp(b_); break;
      case Op::Rr: rotUp(a_); rotUp(b_); break;
      case Op::Rra: rotDown(a_); break;
      case Op::Rrb: rotDown(b_); break;
      case Op::Rrr: rotDown(a_); rotDown(b_); break;
    }
  }

  bool isSorted() const {
    if (!b_.empty()) return false;
    for (size_t i = 1; i < a_.size(); ++i) {
      if (a_[i - 1] > a_[i]) return false;
    }
    return true;
  }

  const std::deque<int>& a() const { return a_; }
  const std::deque<int>& b() const { return b_; }
  const std::vector<int>& initial() const { return initial_; }

 private:
  static void swapFront(std::deque<int>& s) {
    if (s.size() >= 2) std::swap(s[0], s[1]);
  }
  static void pushFront(std::deque<int>& from, std::deque<int>& to) {
    if (from.empty()) return;
    to.push_front(from.front());
    from.pop_front();
  }
  static void rotUp(std::deque<int>& s) {
    if (s.size() < 2) return;
    s.push_back(s.front());
    s.pop_front();
  }
  static void rotDown(std::deque<int>& s) {
    if (s.size() < 2) return;
    s.push_front(s.back());
    s.pop_back();
  }

  std::vector<int> initial_;
  std::deque<int> a_;
  std::deque<int> b_;
};

// Deterministic xorshift32 shuffle of ranks 0..(n-1).
inline std::vector<int> makeShuffledRanks(int n, uint32_t seed) {
  std::vector<int> v(std::max(0, n));
  for (int i = 0; i < int(v.size()); ++i) v[i] = i;
  uint32_t s = seed ? seed : 0x42A1337u;
  for (int i = int(v.size()) - 1; i > 0; --i) {
    s ^= s << 13;
    s ^= s >> 17;
    s ^= s << 5;
    const int j = int(s % uint32_t(i + 1));
    std::swap(v[i], v[j]);
  }
  return v;
}

// Compute sorting instructions mirroring 42 push_swap/sort.c (chunk range + max pullback).
inline std::vector<Op> computeSortOps(const std::vector<int>& input) {
  Machine m;
  m.init(input);
  std::vector<Op> ops;
  if (m.isSorted()) return ops;

  auto emit = [&](Op op) {
    m.apply(op);
    ops.push_back(op);
  };

  auto sortThree = [&]() {
    const auto& a = m.a();
    if (a.size() != 3) return;
    int x = a[0], y = a[1], z = a[2];
    if (x > y && y < z && x < z) emit(Op::Sa);
    else if (x > y && y > z) { emit(Op::Sa); emit(Op::Rra); }
    else if (x > y && y < z && x > z) emit(Op::Ra);
    else if (x < y && y > z && x < z) { emit(Op::Sa); emit(Op::Ra); }
    else if (x < y && y > z && x > z) emit(Op::Rra);
  };

  const size_t n = input.size();
  if (n == 2) {
    if (m.a()[0] > m.a()[1]) emit(Op::Sa);
    return ops;
  }
  if (n == 3) {
    sortThree();
    return ops;
  }
  if (n <= 5) {
    while (m.a().size() > 3) {
      size_t minIdx = 0;
      for (size_t i = 1; i < m.a().size(); ++i) {
        if (m.a()[i] < m.a()[minIdx]) minIdx = i;
      }
      if (minIdx <= m.a().size() / 2) {
        while (minIdx-- > 0) emit(Op::Ra);
      } else {
        size_t rev = m.a().size() - minIdx;
        while (rev-- > 0) emit(Op::Rra);
      }
      emit(Op::Pb);
    }
    sortThree();
    while (!m.b().empty()) emit(Op::Pa);
    return ops;
  }

  std::vector<int> sorted = input;
  std::sort(sorted.begin(), sorted.end());

  size_t range = 40;
  if (n <= 20) range = 4;
  else if (n <= 100) range = 15;

  size_t idx = 0;
  while (!m.a().empty()) {
    const int val = m.a().front();
    const size_t hi = std::min(idx + range, sorted.size() - 1);
    if (val <= sorted[idx]) {
      emit(Op::Pb);
      emit(Op::Rb);
      if (idx + 1 < sorted.size()) ++idx;
    } else if (val <= sorted[hi]) {
      emit(Op::Pb);
      if (idx + 1 < sorted.size()) ++idx;
    } else {
      emit(Op::Ra);
    }
  }

  while (!m.b().empty()) {
    size_t maxIdx = 0;
    for (size_t i = 1; i < m.b().size(); ++i) {
      if (m.b()[i] > m.b()[maxIdx]) maxIdx = i;
    }
    if (maxIdx <= m.b().size() / 2) {
      while (maxIdx-- > 0) emit(Op::Rb);
    } else {
      size_t rev = m.b().size() - maxIdx;
      while (rev-- > 0) emit(Op::Rrb);
    }
    emit(Op::Pa);
  }
  return ops;
}

}  // namespace pushswap

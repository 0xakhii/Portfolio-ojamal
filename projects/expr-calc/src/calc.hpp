// calc.hpp — small expression evaluator (recursive descent). Header-only, no platform dependencies.
#pragma once
#include <cmath>
#include <cstdio>
#include <map>
#include <string>
#include <vector>

namespace calc {

struct Result { bool ok = false; double value = 0; std::string error; };

class Calculator {
 public:
  static constexpr size_t kMaxInput = 256, kMaxDepth = 48, kMaxVars = 64;

  Result eval(const std::string& line) {
    Parser p{*this, line};
    Result r = p.run();
    if (r.ok) vars_["ans"] = r.value;
    return r;
  }

  // Human-readable response, including the built-in `help` and `vars` commands.
  std::string run(const std::string& line) {
    const std::string t = trim(line);
    if (t.empty()) return "";
    if (t == "help")
      return "Operators: + - * / % ^ ( )    Constants: pi e ans\n"
             "Functions: sqrt sin cos tan asin acos atan ln log exp abs floor ceil round min max pow\n"
             "Variables: x = 3*4   then use x    Commands: help, vars, clear";
    if (t == "vars") {
      std::string s;
      for (const auto& kv : vars_) s += kv.first + " = " + fmt(kv.second) + "\n";
      if (!s.empty()) s.pop_back();
      return s.empty() ? "(no variables)" : s;
    }
    const Result r = eval(t);
    return r.ok ? fmt(r.value) : "error: " + r.error;
  }

  static std::string fmt(double v) {
    char buf[64]; std::snprintf(buf, sizeof buf, "%.12g", v); return buf;
  }

 private:
  struct Parser {
    Calculator& c; const std::string& s; size_t i = 0; size_t depth = 0; std::string err;
    Parser(Calculator& calc, const std::string& str) : c(calc), s(str) {}

    Result run() {
      Result r;
      if (s.size() > kMaxInput) { r.error = "input too long"; return r; }
      std::string name;
      size_t save = i;
      if (ident(name)) {                      // assignment?  name = expr
        ws();
        if (peek() == '=') {
          ++i;
          if (reserved(name)) { r.error = "'" + name + "' is reserved"; return r; }
          if (c.vars_.size() >= kMaxVars && !c.vars_.count(name)) { r.error = "too many variables"; return r; }
          double v = expr();
          if (!err.empty()) { r.error = err; return r; }
          ws(); if (i != s.size()) { r.error = show(s[i]); return r; }
          if (!std::isfinite(v)) { r.error = "math domain error"; return r; }
          c.vars_[name] = v; r.ok = true; r.value = v; return r;
        }
        i = save;
      }
      double v = expr();
      if (!err.empty()) { r.error = err; return r; }
      ws(); if (i != s.size()) { r.error = show(s[i]); return r; }
      if (!std::isfinite(v)) { r.error = "math domain error"; return r; }
      r.ok = true; r.value = v; return r;
    }

    static bool reserved(const std::string& n) {
      static const char* k[] = {"pi", "e", "ans", "help", "vars", "clear", "sqrt", "sin", "cos", "tan", "asin", "acos",
                                "atan", "ln", "log", "exp", "abs", "floor", "ceil", "round", "min", "max", "pow"};
      for (auto* x : k) if (n == x) return true;
      return false;
    }
    void ws() { while (i < s.size() && (s[i] == ' ' || s[i] == '\t')) ++i; }
    char peek() { ws(); return i < s.size() ? s[i] : '\0'; }
    static std::string show(char ch) {   // never echo raw non-ASCII / control bytes back (could split UTF-8)
      const unsigned char u = (unsigned char)ch;
      return u >= 0x20 && u < 0x7f ? "unexpected '" + std::string(1, ch) + "'" : "unexpected character";
    }
    bool fail(const std::string& m) { if (err.empty()) err = m; return false; }
    bool ident(std::string& out) {
      ws(); size_t j = i;
      if (j < s.size() && (std::isalpha((unsigned char)s[j]) || s[j] == '_')) {
        while (j < s.size() && (std::isalnum((unsigned char)s[j]) || s[j] == '_')) ++j;
        out = s.substr(i, j - i); i = j; return true;
      }
      return false;
    }

    double expr() {
      double v = term();
      while (err.empty()) {
        char op = peek();
        if (op != '+' && op != '-') break;
        ++i; double r = term(); v = op == '+' ? v + r : v - r;
      }
      return v;
    }
    double term() {
      double v = unary();
      while (err.empty()) {
        char op = peek();
        if (op != '*' && op != '/' && op != '%') break;
        ++i; double r = unary();
        if (!err.empty()) break;
        if (op == '*') v *= r;
        else if (r == 0) { fail("division by zero"); break; }
        else v = op == '/' ? v / r : std::fmod(v, r);
      }
      return v;
    }
    double unary() {
      char c0 = peek();
      if (c0 == '-' || c0 == '+') {
        if (++depth > kMaxDepth) { fail("expression too deeply nested"); return 0; }
        ++i; double v = unary(); --depth; return c0 == '-' ? -v : v;
      }
      return power();
    }
    double power() {
      double b = primary();
      if (err.empty() && peek() == '^') {
        if (++depth > kMaxDepth) { fail("expression too deeply nested"); return 0; }
        ++i; double e = unary(); --depth; return std::pow(b, e);
      }
      return b;
    }
    double primary() {
      char c0 = peek();
      if (c0 == '(') {
        if (++depth > kMaxDepth) { fail("expression too deeply nested"); return 0; }
        ++i; double v = expr(); --depth;
        if (err.empty()) { if (peek() != ')') fail("missing ')'"); else ++i; }
        return v;
      }
      if (std::isdigit((unsigned char)c0) || c0 == '.') {
        const char* start = s.c_str() + i; char* end = nullptr;
        double v = std::strtod(start, &end);
        if (end == start) { fail("bad number"); return 0; }
        i += size_t(end - start); return v;
      }
      std::string name;
      if (ident(name)) {
        if (peek() == '(') { ++i; return call(name); }
        if (name == "pi") return 3.14159265358979323846;
        if (name == "e") return 2.71828182845904523536;
        auto it = c.vars_.find(name);
        if (it == c.vars_.end()) { fail("unknown name '" + name + "'"); return 0; }
        return it->second;
      }
      fail(c0 == '\0' ? "unexpected end of input" : show(c0));
      return 0;
    }
    double call(const std::string& fn) {
      std::vector<double> a;
      if (peek() != ')') {
        for (;;) {
          if (++depth > kMaxDepth) { fail("expression too deeply nested"); return 0; }
          a.push_back(expr()); --depth;
          if (!err.empty()) return 0;
          if (peek() == ',') { ++i; continue; }
          break;
        }
      }
      if (peek() != ')') { fail("missing ')'"); return 0; }
      ++i;
      auto need = [&](size_t n) { if (a.size() != n) { fail(fn + "() takes " + std::to_string(n) + " argument(s)"); return false; } return true; };
      if (fn == "sqrt") { if (!need(1)) return 0; if (a[0] < 0) { fail("math domain error"); return 0; } return std::sqrt(a[0]); }
      if (fn == "sin") return need(1) ? std::sin(a[0]) : 0;
      if (fn == "cos") return need(1) ? std::cos(a[0]) : 0;
      if (fn == "tan") return need(1) ? std::tan(a[0]) : 0;
      if (fn == "asin") return need(1) ? std::asin(a[0]) : 0;
      if (fn == "acos") return need(1) ? std::acos(a[0]) : 0;
      if (fn == "atan") return need(1) ? std::atan(a[0]) : 0;
      if (fn == "ln") { if (!need(1)) return 0; if (a[0] <= 0) { fail("math domain error"); return 0; } return std::log(a[0]); }
      if (fn == "log") { if (!need(1)) return 0; if (a[0] <= 0) { fail("math domain error"); return 0; } return std::log10(a[0]); }
      if (fn == "exp") return need(1) ? std::exp(a[0]) : 0;
      if (fn == "abs") return need(1) ? std::fabs(a[0]) : 0;
      if (fn == "floor") return need(1) ? std::floor(a[0]) : 0;
      if (fn == "ceil") return need(1) ? std::ceil(a[0]) : 0;
      if (fn == "round") return need(1) ? std::round(a[0]) : 0;
      if (fn == "pow") return need(2) ? std::pow(a[0], a[1]) : 0;
      if (fn == "min") return need(2) ? std::fmin(a[0], a[1]) : 0;
      if (fn == "max") return need(2) ? std::fmax(a[0], a[1]) : 0;
      fail("unknown function '" + fn + "'"); return 0;
    }
  };

  static std::string trim(const std::string& s) {
    size_t a = s.find_first_not_of(" \t\r\n"), b = s.find_last_not_of(" \t\r\n");
    return a == std::string::npos ? "" : s.substr(a, b - a + 1);
  }
  std::map<std::string, double> vars_;
};

}  // namespace calc

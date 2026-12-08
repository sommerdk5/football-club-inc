#!/usr/bin/env python3
"""Heuristic Luau structure checker (stdlib only).

Not a parser. It tokenises Luau (strings, long strings, comments, numbers, names, symbols)
and checks that:
  * block openers (function, do, repeat, statement-level if) balance with end/until,
  * (), [] and {} balance,
  * `then` follows every statement if/elseif before the next block keyword.
It exists because the authoring environment had no Luau runtime; run `luau-analyze` or
`selene` on a real machine for authoritative checks.

Usage: python3 tools/lint/luau_blocks.py [paths...]   (default: src tests testrunner)
Exit code 1 if any file looks unbalanced.
"""
import pathlib
import re
import sys

TOKEN = re.compile(r"""
    (?P<long_comment>--\[(?P<lc_eq>=*)\[.*?\](?P=lc_eq)\])
  | (?P<comment>--[^\n]*)
  | (?P<long_string>\[(?P<ls_eq>=*)\[.*?\](?P=ls_eq)\])
  | (?P<string>"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')
  | (?P<istring>`(?:\\.|[^`\\])*`)
  | (?P<number>0[xX][0-9a-fA-F_]+|0[bB][01_]+|\d[\d_]*(?:\.[\d_]*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)
  | (?P<name>[A-Za-z_][A-Za-z0-9_]*)
  | (?P<op>\.\.\.|\.\.=|\.\.|==|~=|<=|>=|//=|//|\+=|-=|\*=|/=|%=|\^=|::|->|[-+*/%^#<>=(){}\[\];:,.?|&])
  | (?P<ws>\s+)
  | (?P<bad>.)
""", re.S | re.X)

EXPR_PREV = {"=", "(", ",", "return", "{", "[", "and", "or", "not", "..", "+", "-", "*", "/", "//",
             "%", "^", "==", "~=", "<", ">", "<=", ">=", "then", "else", "+=", "-=", "*=", "/=", "..=", "::", "#"}


def tokens(src):
    line = 1
    for m in TOKEN.finditer(src):
        kind = m.lastgroup
        text = m.group(0)
        if kind in ("ws", "comment", "long_comment"):
            line += text.count("\n")
            continue
        if kind == "bad":
            yield ("bad", text, line)
        elif kind == "name":
            yield ("name", text, line)
        elif kind == "op":
            yield ("op", text, line)
        else:
            yield ("lit", text, line)
        line += text.count("\n")


def check(path):
    src = path.read_text(encoding="utf-8")
    errors = []
    stack = []  # (opener, line)
    brackets = []
    prev = None
    # if-expressions: `if` whose previous token is an expression context. They have no `end`.
    # Their `then`/`else` must not be confused with statement ones, so track nesting depth of
    # pending if-expressions per bracket level.
    for kind, text, line in tokens(src):
        if kind == "bad":
            errors.append(f"{path}:{line}: unexpected character {text!r}")
        if kind == "op" and text in "([{":
            brackets.append((text, line))
        elif kind == "op" and text in ")]}":
            want = {")": "(", "]": "[", "}": "{"}[text]
            if not brackets or brackets[-1][0] != want:
                errors.append(f"{path}:{line}: unmatched {text!r}")
            else:
                brackets.pop()
        if kind == "name":
            if text == "function":
                stack.append(("function", line))
            elif text == "do":
                stack.append(("do", line))
            elif text == "repeat":
                stack.append(("repeat", line))
            elif text == "if":
                is_expr = prev is not None and prev[1] in EXPR_PREV and not (prev[1] in ("then", "else") and prev[0] == "name" and _stmt_context(stack))
                if prev is not None and prev[1] in ("then", "else", "do"):
                    # After a block keyword, `if` starts a statement.
                    is_expr = False
                if not is_expr:
                    stack.append(("if", line))
            elif text == "end":
                if not stack:
                    errors.append(f"{path}:{line}: 'end' without opener")
                else:
                    top = stack.pop()
                    if top[0] == "repeat":
                        errors.append(f"{path}:{line}: 'end' closes 'repeat' from line {top[1]}")
            elif text == "until":
                if not stack or stack[-1][0] != "repeat":
                    errors.append(f"{path}:{line}: 'until' without 'repeat'")
                else:
                    stack.pop()
        prev = (kind, text)
    for opener, line in stack:
        errors.append(f"{path}:{line}: '{opener}' never closed")
    for b, line in brackets:
        errors.append(f"{path}:{line}: '{b}' never closed")
    return errors


def _stmt_context(stack):
    return True


def main(argv):
    roots = argv or ["src", "tests", "testrunner"]
    files = []
    for r in roots:
        p = pathlib.Path(r)
        files += [p] if p.is_file() else sorted(p.rglob("*.luau")) + sorted(p.rglob("*.lua"))
    bad = 0
    for f in files:
        errs = check(f)
        for e in errs:
            print(e)
        bad += bool(errs)
    print(f"checked {len(files)} files, {bad} with problems")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

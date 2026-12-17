"""Dryrun Python tracer.

Runs user code under sys.settrace and records one step per executed line
(plus function returns). Each step stores the line number, a size-capped
snapshot of the current frame's locals, the user's globals and the call stack.

Runs inside Pyodide in a Web Worker in the user's browser; the code is never
sent anywhere. The same file also runs on CPython, which the tests rely on.
"""

import builtins
import io
import json
import math
import sys
import time
import types
from collections import deque

FILENAME = "<dryrun>"

# Per-variable snapshot caps.
MAX_ITEMS = 100  # elements shown per container
MAX_DEPTH = 8  # nesting depth
MAX_NODES = 400  # total values serialized for one variable
MAX_STR = 200  # characters kept per string
MAX_STDOUT = 50_000  # characters of print() output kept


class _Stop(BaseException):
    """Raised inside user code to end a run (not catchable by `except Exception`)."""


class _Budget:
    __slots__ = ("left",)

    def __init__(self, n):
        self.left = n


def _encode(value, seen, budget, depth):
    """Turn a Python value into a JSON-able, size-capped description."""
    if budget.left <= 0:
        return {"t": "trunc"}
    budget.left -= 1

    if value is None:
        return {"t": "none"}
    if isinstance(value, bool):
        return {"t": "bool", "v": value}
    if isinstance(value, int):
        if abs(value) > 2**53:
            return {"t": "int", "v": None, "r": str(value) if value.bit_length() < 2000 else "<huge int>"}
        return {"t": "int", "v": value}
    if isinstance(value, float):
        if math.isnan(value) or math.isinf(value):
            return {"t": "float", "v": None, "r": repr(value)}
        return {"t": "float", "v": value}
    if isinstance(value, str):
        return {"t": "str", "v": value[:MAX_STR], "len": len(value)}

    oid = id(value)
    if oid in seen:
        return {"t": "ref", "id": seen[oid]}

    if depth >= MAX_DEPTH:
        return {"t": "trunc"}

    if isinstance(value, (list, tuple, set, frozenset, deque)):
        ref = len(seen)
        seen[oid] = ref
        kind = (
            "list"
            if isinstance(value, list)
            else "tuple"
            if isinstance(value, tuple)
            else "deque"
            if isinstance(value, deque)
            else "set"
        )
        items = value
        if kind == "set":
            try:
                items = sorted(value)
            except Exception:
                items = list(value)
        out = []
        for i, item in enumerate(items):
            if i >= MAX_ITEMS or budget.left <= 0:
                break
            out.append(_encode(item, seen, budget, depth + 1))
        return {"t": kind, "id": ref, "pid": oid, "items": out, "len": len(value)}

    if isinstance(value, dict):
        ref = len(seen)
        seen[oid] = ref
        entries = []
        for i, (k, v) in enumerate(value.items()):
            if i >= MAX_ITEMS or budget.left <= 0:
                break
            entries.append([_encode(k, seen, budget, depth + 1), _encode(v, seen, budget, depth + 1)])
        return {"t": "dict", "id": ref, "pid": oid, "entries": entries, "len": len(value)}

    if isinstance(value, (types.FunctionType, types.BuiltinFunctionType, types.MethodType)):
        return {"t": "fn", "name": getattr(value, "__name__", "function")}
    if isinstance(value, type):
        return {"t": "cls", "name": value.__name__}
    if isinstance(value, types.ModuleType):
        return {"t": "module", "name": value.__name__}

    attrs = getattr(value, "__dict__", None)
    if isinstance(attrs, dict):
        ref = len(seen)
        seen[oid] = ref
        out = {}
        for i, (k, v) in enumerate(attrs.items()):
            if i >= MAX_ITEMS or budget.left <= 0:
                break
            if k.startswith("__"):
                continue
            out[k] = _encode(v, seen, budget, depth + 1)
        return {"t": "obj", "id": ref, "pid": oid, "cls": type(value).__name__, "attrs": out}

    try:
        text = repr(value)
    except Exception:
        text = "<unprintable>"
    return {"t": "repr", "cls": type(value).__name__, "v": text[:MAX_STR]}


def snapshot(value):
    """Deep, size-capped copy of one variable's value."""
    return _encode(value, {}, _Budget(MAX_NODES), 0)


def _visible(name, value):
    if name.startswith("__") or name in ("_dryrun_input",):
        return False
    if isinstance(value, (types.ModuleType, types.FunctionType, types.BuiltinFunctionType, type)):
        return False
    return True


def _vars(mapping):
    return {k: snapshot(v) for k, v in list(mapping.items()) if _visible(k, v)}


def run(code, max_steps=5000, time_limit=3.0):
    """Trace `code` and return a dict (see TraceResult in tracer/types.ts)."""
    steps = []
    stdout = io.StringIO()
    result = {"steps": steps, "stdout": "", "error": None, "stopped": None}

    try:
        compiled = compile(code, FILENAME, "exec")
    except SyntaxError as e:
        result["error"] = {
            "type": "SyntaxError",
            "message": e.msg or "invalid syntax",
            "line": e.lineno or 1,
            "col": e.offset or 0,
        }
        return result

    user_globals = {"__name__": "__main__", "__builtins__": builtins}
    deadline = time.perf_counter() + time_limit
    state = {"stop": None}

    def frame_name(f):
        return "<module>" if f.f_code.co_name == "<module>" else f.f_code.co_name

    def record(frame, event, ret=None):
        stack = []
        f = frame
        while f is not None:
            if f.f_code.co_filename == FILENAME:
                stack.append({"name": frame_name(f), "line": f.f_lineno})
            f = f.f_back
        stack.reverse()
        is_module = frame.f_globals is frame.f_locals or frame.f_code.co_name == "<module>"
        step = {
            "line": frame.f_lineno,
            "event": event,
            "stack": stack,
            "locals": None if is_module else _vars(frame.f_locals),
            "globals": _vars(user_globals),
            "out": len(stdout.getvalue()),
        }
        if event == "return":
            step["ret"] = snapshot(ret)
        steps.append(step)

    def tracer(frame, event, arg):
        if frame.f_code.co_filename != FILENAME:
            return None
        if state["stop"] is not None:
            raise _Stop()
        if time.perf_counter() > deadline:
            state["stop"] = "time"
            raise _Stop()
        if event == "line" or (event == "return" and frame.f_code.co_name != "<module>"):
            if len(steps) >= max_steps:
                state["stop"] = "steps"
                raise _Stop()
            record(frame, event, arg)
        return tracer

    def fake_input(prompt=""):
        stdout.write(str(prompt))
        return ""

    old_stdout = sys.stdout
    old_input = builtins.input
    sys.stdout = stdout
    builtins.input = fake_input
    sys.settrace(tracer)
    try:
        exec(compiled, user_globals)
    except _Stop:
        pass
    except SystemExit:
        pass
    except RecursionError:
        sys.settrace(None)
        result["error"] = {
            "type": "RecursionError",
            "message": "maximum recursion depth exceeded (is there a missing base case?)",
            "line": steps[-1]["line"] if steps else 1,
        }
    except BaseException as e:  # noqa: BLE001 - report any user exception
        sys.settrace(None)
        line = None
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILENAME:
                line = tb.tb_lineno
            tb = tb.tb_next
        result["error"] = {
            "type": type(e).__name__,
            "message": str(e),
            "line": line or (steps[-1]["line"] if steps else 1),
        }
    finally:
        sys.settrace(None)
        sys.stdout = old_stdout
        builtins.input = old_input

    result["stopped"] = state["stop"]
    out = stdout.getvalue()
    if len(out) > MAX_STDOUT:
        out = out[:MAX_STDOUT] + "\n… output truncated"
    result["stdout"] = out
    return result


def run_json(code, max_steps=5000, time_limit=3.0):
    return json.dumps(run(code, max_steps, time_limit), separators=(",", ":"))

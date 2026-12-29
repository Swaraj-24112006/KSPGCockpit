"""Single-command launcher for KSPG Cockpit backend microservices and Frontend.

Starts infrastructure checks (PostgreSQL, Redis, MinIO), launches all 9 Django
backend microservices in parallel, waits until every backend port is listening,
and only then starts the Vite unified Frontend on port 5173.

Usage:
    python start_all.py
    python start_all.py --verify-once   # Start all services, verify HTTP/TCP readiness, then shut down
"""
from __future__ import annotations

import argparse
import os
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional, Tuple


ROOT_DIR = Path(__file__).resolve().parent
LOG_DIR = ROOT_DIR / "run_logs"

DEFAULT_MINIO_EXE = Path(os.environ.get("MINIO_EXE", r"C:\Users\Swaraj Matre\minio\minio.exe"))
DEFAULT_MINIO_DATA = Path(os.environ.get("MINIO_DATA_DIR", r"C:\Users\Swaraj Matre\minio\data"))


@dataclass(frozen=True)
class ServiceSpec:
    name: str
    port: int
    cwd: Path
    cmd: Tuple[str, ...]
    health_url: Optional[str] = None
    extra_ports: Tuple[int, ...] = ()


def build_backend_specs(python_exe: str) -> List[ServiceSpec]:
    return [
        ServiceSpec(
            name="core-backend",
            port=8000,
            cwd=ROOT_DIR / "Backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8000", "--noreload"),
            health_url="http://127.0.0.1:8000/api/v1/",
        ),
        ServiceSpec(
            name="mps",
            port=8001,
            cwd=ROOT_DIR / "MPS" / "Backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8001", "--noreload"),
            health_url="http://127.0.0.1:8001/api/",
        ),
        ServiceSpec(
            name="checklist",
            port=8002,
            cwd=ROOT_DIR / "Checklist-main" / "backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8002", "--noreload"),
            health_url="http://127.0.0.1:8002/api/v1/checklist/",
        ),
        ServiceSpec(
            name="redflag",
            port=8003,
            cwd=ROOT_DIR / "SFC-Final" / "backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8003", "--noreload"),
            health_url="http://127.0.0.1:8003/api/redflags/",
        ),
        ServiceSpec(
            name="safety",
            port=8004,
            cwd=ROOT_DIR / "Safety" / "backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8004", "--noreload"),
            health_url="http://127.0.0.1:8004/api/safety/",
        ),
        ServiceSpec(
            name="ford",
            port=8005,
            cwd=ROOT_DIR / "Ford" / "backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8005", "--noreload"),
            health_url="http://127.0.0.1:8005/",
        ),
        ServiceSpec(
            name="ncm",
            port=8007,
            cwd=ROOT_DIR / "NCM" / "Backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8007", "--noreload"),
            health_url="http://127.0.0.1:8007/api/v1/ncm/",
        ),
        ServiceSpec(
            name="daily-md",
            port=8008,
            cwd=ROOT_DIR / "dailyMDreportnew" / "backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8008", "--noreload"),
            health_url="http://127.0.0.1:8008/api/auth/status",
        ),
        ServiceSpec(
            name="five-s",
            port=8009,
            cwd=ROOT_DIR / "five-s" / "Backend",
            cmd=(python_exe, "manage.py", "runserver", "0.0.0.0:8009", "--noreload"),
            health_url="http://127.0.0.1:8009/api/v1/five-s/health/",
        ),
    ]


def is_port_open(host: str, port: int, timeout: float = 0.5) -> bool:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(timeout)
        try:
            sock.connect((host, port))
            return True
        except OSError:
            return False


def probe_http(url: str, timeout: float = 3.0) -> str:
    try:
        with urllib.request.urlopen(urllib.request.Request(url), timeout=timeout) as resp:
            return f"HTTP {resp.status}"
    except urllib.error.HTTPError as err:
        return f"HTTP {err.code}"
    except Exception as exc:
        return f"ERROR: {exc}"


def tail_log(log_path: Path, lines: int = 20) -> str:
    if not log_path.exists():
        return "(no log file created)"
    try:
        content = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
        return "\n".join(content[-lines:])
    except Exception as exc:
        return f"(failed reading log: {exc})"


def terminate_process_tree(proc: subprocess.Popen) -> None:
    if proc.poll() is not None:
        return
    if os.name == "nt":
        subprocess.run(
            ["taskkill", "/T", "/F", "/PID", str(proc.pid)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=False,
        )
    else:
        proc.terminate()
        try:
            proc.wait(timeout=5)
        except subprocess.TimeoutExpired:
            proc.kill()


def spawn_service(
    spec: ServiceSpec,
    env: Dict[str, str],
) -> Tuple[Optional[subprocess.Popen], Optional[object], Path, str]:
    log_path = LOG_DIR / f"{spec.name}.log"
    if is_port_open("127.0.0.1", spec.port):
        return None, None, log_path, "reused"

    if not spec.cwd.exists():
        raise FileNotFoundError(f"Service directory not found for {spec.name}: {spec.cwd}")

    log_file = log_path.open("w", encoding="utf-8", errors="replace")
    popen_kwargs: Dict[str, object] = {
        "cwd": str(spec.cwd),
        "stdout": log_file,
        "stderr": subprocess.STDOUT,
        "env": env,
    }
    if os.name == "nt":
        popen_kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP  # type: ignore[attr-defined]

    proc = subprocess.Popen(list(spec.cmd), **popen_kwargs)  # type: ignore[arg-type]
    return proc, log_file, log_path, "started"


def wait_for_services(
    entries: List[Tuple[ServiceSpec, Optional[subprocess.Popen], Path, str]],
    timeout_seconds: float = 45.0,
) -> None:
    pending = {spec.name: (spec, proc, log_path, state) for spec, proc, log_path, state in entries}
    deadline = time.monotonic() + timeout_seconds

    while pending and time.monotonic() < deadline:
        done_names: List[str] = []
        for name, (spec, proc, log_path, _state) in pending.items():
            if proc is not None and proc.poll() is not None:
                raise RuntimeError(
                    f"{name} (port {spec.port}) exited unexpectedly with code {proc.returncode}.\n"
                    f"Log tail ({log_path}):\n{tail_log(log_path)}"
                )
            if is_port_open("127.0.0.1", spec.port, timeout=0.35):
                done_names.append(name)
        for name in done_names:
            pending.pop(name, None)
        if pending:
            time.sleep(0.4)

    if pending:
        details = []
        for name, (spec, _proc, log_path, _state) in pending.items():
            details.append(f"- {name} (port {spec.port})\n{tail_log(log_path)}")
        raise TimeoutError(
            f"Timed out after {timeout_seconds:.0f}s waiting for services:\n" + "\n".join(details)
        )


def check_prerequisites() -> str:
    pg_ok = is_port_open("127.0.0.1", 5432, timeout=1.0)
    redis_ok = is_port_open("127.0.0.1", 6379, timeout=1.0)
    print(f"  PostgreSQL (127.0.0.1:5432) : {'UP' if pg_ok else 'NOT LISTENING (backends requiring PG may fail)'}")
    print(f"  Redis      (127.0.0.1:6379) : {'UP' if redis_ok else 'NOT LISTENING (warnings/session fallback)'}")

    npm_bin = shutil.which("npm.cmd") or shutil.which("npm")
    if not npm_bin:
        raise RuntimeError("npm was not found on PATH. Install Node.js before running the Frontend.")
    return npm_bin


def build_base_env() -> Dict[str, str]:
    env = os.environ.copy()
    env["PYTHONUTF8"] = "1"
    env["PYTHONIOENCODING"] = "utf-8"
    return env


def main() -> int:
    parser = argparse.ArgumentParser(description="Run all KSPG Cockpit backends and Vite Frontend.")
    parser.add_argument(
        "--verify-once",
        action="store_true",
        help="Start infrastructure, backends, and frontend, verify readiness, then shut everything down cleanly.",
    )
    args = parser.parse_args()

    LOG_DIR.mkdir(parents=True, exist_ok=True)
    python_exe = sys.executable
    base_env = build_base_env()

    started_procs: List[Tuple[str, subprocess.Popen, object]] = []

    try:
        print("[1/4] Checking prerequisites...")
        npm_bin = check_prerequisites()

        print("[2/4] Starting MinIO object storage...")
        remote_minio_up = is_port_open("10.23.92.83", 9000, timeout=0.4)
        local_minio_up = is_port_open("localhost", 9000, timeout=0.4) or is_port_open("127.0.0.1", 9000, timeout=0.4)
        active_minio_host = "10.23.92.83" if remote_minio_up else "localhost"
        minio_spec = ServiceSpec(
            name="minio",
            port=9000,
            cwd=ROOT_DIR,
            cmd=(
                str(DEFAULT_MINIO_EXE),
                "server",
                str(DEFAULT_MINIO_DATA),
                "--address",
                ":9000",
                "--console-address",
                ":9001",
            ),
            health_url=f"http://{active_minio_host}:9000/minio/health/live",
        )
        if not (remote_minio_up or local_minio_up):
            if not DEFAULT_MINIO_EXE.exists():
                raise FileNotFoundError(
                    f"MinIO executable not found at {DEFAULT_MINIO_EXE}. Set MINIO_EXE env var or start MinIO manually."
                )
            DEFAULT_MINIO_DATA.mkdir(parents=True, exist_ok=True)
            m_proc, m_log, m_log_path, m_state = spawn_service(minio_spec, base_env)
            if m_proc and m_log:
                started_procs.append((minio_spec.name, m_proc, m_log))
            wait_for_services([(minio_spec, m_proc, m_log_path, m_state)], timeout_seconds=20.0)
            print("  minio       :9000  [STARTED] (localhost:9000)")
        elif remote_minio_up:
            print("  minio       :9000  [REUSED] (10.23.92.83:9000)")
        else:
            print("  minio       :9000  [REUSED] (localhost:9000)")

        print("[3/4] Starting all 9 backend microservices and waiting for ports...")
        backend_specs = build_backend_specs(python_exe)
        launched_backends: List[Tuple[ServiceSpec, Optional[subprocess.Popen], Path, str]] = []
        for spec in backend_specs:
            proc, log_file, log_path, state = spawn_service(spec, base_env)
            if proc and log_file:
                started_procs.append((spec.name, proc, log_file))
            launched_backends.append((spec, proc, log_path, state))

        wait_for_services(launched_backends, timeout_seconds=45.0)
        for spec, _proc, _log_path, state in launched_backends:
            status = probe_http(spec.health_url) if spec.health_url else "TCP UP"
            print(f"  {spec.name:<12} :{spec.port}  [{state.upper()}] ({status})")

        print("[4/4] All backends ready. Starting Frontend (Vite on port 5173)...")
        frontend_spec = ServiceSpec(
            name="frontend",
            port=5173,
            cwd=ROOT_DIR / "Frontend",
            cmd=(npm_bin, "run", "dev"),
            health_url="http://127.0.0.1:5173/",
        )
        fe_proc, fe_log, fe_log_path, fe_state = spawn_service(frontend_spec, base_env)
        if fe_proc and fe_log:
            started_procs.append((frontend_spec.name, fe_proc, fe_log))
        wait_for_services([(frontend_spec, fe_proc, fe_log_path, fe_state)], timeout_seconds=35.0)
        fe_status = probe_http(frontend_spec.health_url or "http://127.0.0.1:5173/")
        print(f"  frontend     :5173  [{fe_state.upper()}] ({fe_status})")

        print("\n" + "=" * 68)
        print("KSPG Cockpit Stack is UP!")
        print("  Frontend URL : http://localhost:5173/")
        print("  Daily MD API : http://127.0.0.1:8008  (via /api/daily-md)")
        print("  5S Central   : http://127.0.0.1:8009  (via /api/v1/five-s)")
        print("  MinIO Console: http://127.0.0.1:9001")
        print(f"  Logs Folder  : {LOG_DIR}")
        print("=" * 68)

        if args.verify_once:
            print("Verification pass complete (--verify-once). Stopping started processes...")
            return 0

        print("Press Ctrl+C to stop all services launched by this script.\n")
        while True:
            for name, proc, _lf in started_procs:
                rc = proc.poll()
                if rc is not None:
                    log_p = LOG_DIR / f"{name}.log"
                    print(f"[WARN] Service '{name}' exited unexpectedly (code {rc}). Log:\n{tail_log(log_p, 15)}")
                    return 1
            time.sleep(2.0)

    except KeyboardInterrupt:
        print("\nShutting down services launched by start_all.py...")
        return 0
    except Exception as exc:
        print(f"\n[ERROR] {exc}", file=sys.stderr)
        return 1
    finally:
        for _name, proc, log_file in reversed(started_procs):
            terminate_process_tree(proc)
            try:
                log_file.close()  # type: ignore[attr-defined]
            except Exception:
                pass


if __name__ == "__main__":
    raise SystemExit(main())

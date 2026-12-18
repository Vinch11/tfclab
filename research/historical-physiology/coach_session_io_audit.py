"""Run the research CLI in-process while counting CPython-audited I/O intents.
This is a runtime smoke test, not a process sandbox or a system-call trace.
"""
import json
import os
import runpy
import sys
from pathlib import Path


def main():
    attempts = {"network":0,"filesystem_mutation":0,"subprocess":0}
    def guard(event,args):
        kind=None
        if event.startswith("socket."): kind="network"
        if event in {"subprocess.Popen","os.system","os.exec","os.posix_spawn"}: kind="subprocess"
        if event in {"os.remove","os.rename","os.mkdir","os.rmdir","os.link","os.symlink","os.chmod","os.truncate","os.utime"}:
            kind="filesystem_mutation"
        if event=="open" and args[2] & (os.O_WRONLY|os.O_RDWR|os.O_CREAT|os.O_TRUNC|os.O_APPEND):
            kind="filesystem_mutation"
        if kind:
            attempts[kind]+=1
            raise PermissionError("Blocked by research I/O audit: "+kind)
    # Resolve the feature path before installing the audit hook. No credentials loaded.
    script=Path(__file__).with_name("coach_session_console.py")
    sys.addaudithook(guard)
    import socket
    for kind, probe in [("network",socket.socket),("filesystem_mutation",lambda:open(os.devnull,"wb"))]:
        try: probe()
        except PermissionError: pass
        if attempts[kind]!=1: raise RuntimeError("I/O control probe failed")
        attempts[kind]=0
    sys.argv[0]=str(script)
    status=0
    try: runpy.run_path(str(script),run_name="__main__")
    except SystemExit as exc: status=exc.code
    print(json.dumps({"audited_attempts":attempts,"exit":status}),file=sys.stderr)
    return 3 if any(attempts.values()) else status


if __name__=="__main__":
    sys.exit(main())

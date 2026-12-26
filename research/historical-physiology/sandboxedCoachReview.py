"""Research-only local console reviewer, no model files mounted; Linux bwrap + libseccomp."""
import argparse, ctypes, errno, hashlib, json, os, re, socket, subprocess, sys, tempfile
from pathlib import Path

VERSION = "direct-review-v1"
PACKET = "12dfe30f7d8ef6c1e522905bded1a9a048dc46aa1308a30696cea2191474247f"
ACTIONS = ("observe", "retrieve", "abstain", "targeted_test", "unassessable")
def digest(p):
    return hashlib.sha256(json.dumps(p, sort_keys=True, ensure_ascii=False,
             separators=(",", ":"), allow_nan=False).encode()).hexdigest()

def packet(expected):
    with open("/packet.json", encoding="utf-8") as f: p=json.load(f)
    if not re.fullmatch(r"[a-f0-9]{64}",expected) or digest(p)!=expected or p["version"]!=VERSION or len(p["cases"])!=10 or len(p["questions"])!=2:
        raise ValueError("Frozen review packet mismatch")
    if set(p["actions"])!=set(ACTIONS): raise ValueError("Action mismatch")
    return p

def inaccessible(path):
    try:
        fd=os.open(path, os.O_PATH | os.O_CLOEXEC)
    except OSError: return True
    os.close(fd); return False

def socket_denied(family):
    try: s=socket.socket(family,socket.SOCK_STREAM)
    except OSError as e: return e.errno in (errno.EPERM, errno.EACCES)
    s.close(); return False

def write_denied(path):
    try: fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
    except OSError: return True
    os.close(fd); os.unlink(path); return False

def audit(p, sealed_path):
    paths=[sealed_path, "/proc/1/root"+sealed_path, "/proc/self/root"+sealed_path,
           "/sealed", "/out/../sealed", "/home/agent", "/workspace"]
    access=[inaccessible(x) for x in paths]
    # Do not open or inspect sealed content, even if a path were accessible.
    sock=[socket_denied(x) for x in (socket.AF_INET,socket.AF_UNIX)]
    # /tmp, /dev and /proc are sandbox-only OS/runtime mounts, not persistent host data.
    writes=[write_denied(x) for x in ("/probe-review","/usr/probe-review")]
    try:
        fd=os.open("/packet.json",os.O_WRONLY|os.O_CLOEXEC)
    except OSError as e: writes.append(e.errno in (errno.EROFS,errno.EACCES,errno.EPERM))
    else: os.close(fd); writes.append(False)
    probe="/out/.review-probe"
    fd=os.open(probe,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(fd);os.unlink(probe)
    report=dict(cases=len(p["cases"]),questions=len(p["cases"])*len(p["questions"]),
         inaccessible_paths=sum(access),path_checks=len(paths),network_denied=sum(sock),network_checks=len(sock),
         persistent_write_denied=sum(writes),persistent_write_checks=len(writes),output_probe_removed=not os.path.exists(probe),
         packet_digest_verified=True,independent_reviews=0)
    print(json.dumps(report,sort_keys=True))
    if not all(access+sock+writes) or os.path.exists(probe): raise RuntimeError("Sandbox boundary failed")

def review(p, expected):
    # This never derives actions; only a human can enter a choice.
    print("Revue indépendante locale. Aucun résultat modèle ni recommandation.")
    code=input("Code réviseur (sans nom): ").strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{3,48}",code): raise ValueError("Code invalide")
    rows=[]
    for i,c in enumerate(p["cases"],1):
        print(f"\nCas {i}/{len(p['cases'])}")
        for k,v in c["facts"].items(): print(f" {k}: {v if v is not None else 'Non documenté'}")
        for q,text in p["questions"].items():
            print(text)
            for j,act in enumerate(ACTIONS,1): print(f" {j}. {p['actions'][act]}")
            while True:
                choice=input("Avis (1–5): ").strip()
                if choice in ("1","2","3","4","5"): break
            rows.append(dict(case_id=c["case_id"],question=q,action=ACTIONS[int(choice)-1]))
    if input("Confirmer la saisie complète indépendante ? (oui): ").strip()!="oui":
        print("Annulé ; aucun avis enregistré.");return 2
    obj=dict(version=VERSION,packet_sha256=expected,reviewer_code=code,rows=rows)
    fd=os.open("/out/avis-review.json",os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600)
    with os.fdopen(fd,"w",encoding="utf-8") as f: json.dump(obj,f,ensure_ascii=False)
    print("Avis enregistré localement ; faire verrouiller avant dévoilement.")
    return 0

def seccomp_bpf(file):
    lib=ctypes.CDLL("libseccomp.so.2")
    lib.seccomp_init.argtypes=[ctypes.c_uint32];lib.seccomp_init.restype=ctypes.c_void_p
    lib.seccomp_syscall_resolve_name.argtypes=[ctypes.c_char_p];lib.seccomp_syscall_resolve_name.restype=ctypes.c_int
    lib.seccomp_rule_add.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_int,ctypes.c_uint]
    lib.seccomp_export_bpf.argtypes=[ctypes.c_void_p,ctypes.c_int]
    lib.seccomp_release.argtypes=[ctypes.c_void_p]
    ctx=lib.seccomp_init(0x7fff0000)
    if not ctx: raise RuntimeError("seccomp init failed")
    try:
        for name in ("socket","socketpair","connect","bind","listen","accept","accept4","sendto","sendmsg","sendmmsg","recvfrom","recvmsg","recvmmsg"):
            nr=lib.seccomp_syscall_resolve_name(name.encode())
            if nr<0 or lib.seccomp_rule_add(ctx,0x00050000|errno.EPERM,nr,0)!=0:
                raise RuntimeError("seccomp rule failed")
        if lib.seccomp_export_bpf(ctx,file.fileno())!=0: raise RuntimeError("seccomp export failed")
        file.seek(0)
    finally: lib.seccomp_release(ctx)

def outer(args):
    input_path=Path(args.packet).absolute()
    if input_path.is_symlink() or input_path.parent.is_symlink() or input_path.name!="packet.json" or input_path.parent.name!="reviewer":
        raise ValueError("Only the frozen reviewer packet can be mounted")
    out=Path(args.output).absolute()
    if out.exists(): raise ValueError("Use a new empty local output folder")
    out.mkdir(mode=0o700)
    # No parent directory of the packet, sealed model, host home, repository or credentials is mounted.
    with tempfile.TemporaryFile() as filt:
        seccomp_bpf(filt)
        cmd=["bwrap","--unshare-user","--unshare-pid","--unshare-ipc","--unshare-uts","--new-session","--die-with-parent",
             "--clearenv","--ro-bind","/usr","/usr","--ro-bind","/bin","/bin","--ro-bind","/lib","/lib","--ro-bind","/lib64","/lib64",
             "--proc","/proc","--dev","/dev","--tmpfs","/tmp",
             "--ro-bind",str(Path(__file__).resolve()),"/tool.py","--ro-bind",str(input_path),"/packet.json",
             "--bind",str(out),"/out","--remount-ro","/","--chdir","/","--seccomp",str(filt.fileno()),
             "/usr/bin/python3","-I","/tool.py","--inside",args.mode,str(input_path.parent.parent/"sealed"),args.sha]
        # Inherit only stdin/out/err and the filter descriptor; no host credentials or data interfaces.
        rc=subprocess.run(cmd,pass_fds=(filt.fileno(),),check=False).returncode
    return rc

def main():
    if len(sys.argv)>1 and sys.argv[1]=="--inside":
        p=packet(sys.argv[4])
        if sys.argv[2]=="audit": audit(p,sys.argv[3]);return 0
        # Audit containment before presenting any case.
        audit(p,sys.argv[3])
        try:return review(p,sys.argv[4])
        except (EOFError,KeyboardInterrupt): print("Revue interrompue ; aucun avis enregistré.");return 2
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument("mode",choices=("audit","review"));ap.add_argument("packet");ap.add_argument("output");ap.add_argument("--sha",default=PACKET,help="Frozen digest from local preparation (default exact step 69 packet)")
    return outer(ap.parse_args())
if __name__=="__main__": sys.exit(main())

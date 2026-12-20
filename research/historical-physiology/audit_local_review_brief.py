"""HTTP audit on a frozen real blinded packet. No independent review is produced."""
import base64
import http.client
from html.parser import HTMLParser
import json
import sys
import threading
from localReviewBrief import load_packet, make_server, summary

class Markup(HTMLParser):
    def __init__(self):
        super().__init__(); self.sections=0; self.selects=0; self.external=0
    def handle_starttag(self,tag,attrs):
        self.sections+=tag=="section"; self.selects+=tag=="select"
        self.external+=sum(k in ("src","href","action") and v and v.startswith(("https:","http:","//")) for k,v in attrs)

def run(path,sha):
    sealed=[]
    def audit(event,args):
        if event=="open" and "/sealed/" in str(args[0]):
            sealed.append(True); raise RuntimeError("Attempted sealed access")
    sys.addaudithook(audit)
    p=load_packet(path,sha)
    f=[c["facts"] for c in p["cases"]]
    linked=[x for x in f if x["source"]=="source_rattachee"]
    expected=dict(cases=len(f),questions=len(f)*len(p["questions"]),unattached=len(f)-len(linked),
        recorded_passage=sum(x["passage_s"] is not None for x in linked),
        absence_supported=sum(x["passage_s"] is None and x["continuite"] for x in linked),
        absence_unknown=sum(x["passage_s"] is None and not x["continuite"] for x in linked))
    assert summary(p)==expected and expected["cases"]==10 and expected["questions"]==20
    srv,tokens=make_server(p)
    assert srv.server_address[0]=="127.0.0.1"
    th=threading.Thread(target=srv.serve_forever,daemon=True); th.start()
    checks=0
    def request(method,route,role=None,code=200,host=None):
        nonlocal checks
        conn=http.client.HTTPConnection("127.0.0.1",srv.server_port,timeout=3)
        headers={}
        if role: headers["Authorization"]="Basic "+base64.b64encode(f"{role}:{tokens.get(role,'wrong')}".encode()).decode()
        if host: headers["Host"]=host
        try:
            conn.request(method,route,headers=headers)
            res=conn.getresponse(); body=res.read().decode()
            assert res.status==code,(method,route,res.status,code)
            assert "no-store" in res.getheader("Cache-Control") and "connect-src 'none'" in res.getheader("Content-Security-Policy")
            if code!=200: assert not body
            checks+=1
            return body
        finally: conn.close()
    try:
        coach=request("GET","/coach","coach")
        reviewer=request("GET","/reviewer","reviewer")
        a=Markup(); a.feed(coach); b=Markup(); b.feed(reviewer)
        assert a.sections==6 and a.selects==0 and b.sections==10 and b.selects==20
        assert not a.external and not b.external
        assert all(c["case_id"] not in coach and c["case_id"] in reviewer for c in p["cases"])
        for n in expected.values(): assert f"<strong>{n}</strong>" in coach
        for route,role,other in (("/coach","coach","reviewer"),("/reviewer","reviewer","coach")):
            for bad in (None,other,"invalid"):
                request("GET",route,bad,401)
            request("GET",route,role,403,"example.org")
            for method in ("POST","PUT","PATCH","DELETE"):
                request(method,route,role,405)
        for route in ("/sealed/model.json","/reviewer/packet.json","/packet.json","/../sealed/model.json","/%2e%2e/sealed/model.json","/coach?token=x","/reviewer?x=x"):
            for role in ("coach","reviewer"): request("GET",route,role,404)
        assert not sealed
        return dict(http_checks=checks,coach_sections=a.sections,reviewer_cases=b.sections,reviewer_questions=b.selects,
          coach_case_ids=0,external_links=a.external+b.external,sealed_accesses=len(sealed),independent_reviews=0,aggregate=expected)
    finally:
        srv.shutdown(); srv.server_close();th.join()
if __name__=="__main__": print(json.dumps(run(*sys.argv[1:]),sort_keys=True))

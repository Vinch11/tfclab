"""Generic G-Index acquisition *metadata only*. No study-file download or admission.
Network mode sends only fixed public search strings, never registry text or athlete data.
Usage: python public_pair_discovery.py --registry docs --cache-dir /private/cache
Replay: add --offline. Keep caches off Git. No automatic fit or license assumptions.
"""
import argparse
import concurrent.futures
import json
import pathlib
import re
import urllib.parse
import urllib.request

DOI = re.compile(r"10\.\d{4,9}/[A-Za-z0-9._;()/:+\-]+", re.I)
def norm(s): return str(s or "").lower().rstrip(".)")
def make_url(base, params): return base+"?"+urllib.parse.urlencode(params)
QUERIES = {
    "epmc": make_url("https://www.ebi.ac.uk/europepmc/webservices/rest/search", {
        "query": '(TITLE_ABS:wingate OR TITLE_ABS:sprint OR TITLE_ABS:"anaerobic capacity") AND (TITLE_ABS:lactate OR TITLE_ABS:glycolytic) AND (TITLE_ABS:VO2max OR TITLE_ABS:"oxygen uptake" OR TITLE_ABS:"aerobic capacity") AND OPEN_ACCESS:Y AND HAS_SUPPL:Y',
        "format":"json","resultType":"core","pageSize":100}),
    "dryad": make_url("https://datadryad.org/api/v2/search", {"q":"lactate sprint oxygen","per_page":100}),
    "datacite": make_url("https://api.datacite.org/dois", {"query":"(titles.title:(sprint OR wingate OR cyclist OR cycling OR runners) AND descriptions.description:(lactate AND (oxygen OR VO2max)))","page[size]":100}),
    "zenodo": make_url("https://zenodo.org/api/records", {"q":"(sprint OR Wingate) AND lactate AND (VO2 OR oxygen)","size":100,"type":"dataset"})
}

def known_dois(registry):
    if registry.is_file() and registry.suffix==".json":
        return {norm(x) for x in json.loads(registry.read_text())}
    paths = [registry] if registry.is_file() else registry.rglob("historical-physiology*.md")
    return {norm(d) for p in paths for d in DOI.findall(p.read_text(encoding="utf-8"))}

def fetch(source, url, cache, offline):
    p=cache/(source+".json")
    if offline:
        return json.loads(p.read_text())
    with urllib.request.urlopen(url,timeout=18) as res:
        data=json.load(res)
    p.write_text(json.dumps(data),encoding="utf-8")
    return data

def normalize_records(source, data):
    if source=="epmc":
        return [(norm(x.get("doi")),x.get("title",""),x.get("pmcid","")) for x in data["resultList"]["result"]]
    if source=="dryad":
        return [(norm(x.get("identifier","").removeprefix("doi:")),x.get("title",""),x.get("license","")) for x in data["_embedded"]["stash:datasets"]]
    if source=="datacite":
        return [(norm(x["attributes"].get("doi")),next((t.get("title","") for t in x["attributes"].get("titles",[])),""),"") for x in data["data"]]
    if source=="zenodo":
        return [(norm(x.get("doi")),x["metadata"].get("title",""),"") for x in data["hits"]["hits"]]
    raise ValueError(source)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--registry",type=pathlib.Path,required=True)
    parser.add_argument("--cache-dir",type=pathlib.Path,required=True)
    parser.add_argument("--offline",action="store_true")
    args=parser.parse_args()
    args.cache_dir.mkdir(mode=0o700,parents=True,exist_ok=True)
    known=known_dois(args.registry)
    seen=set()
    available=0
    novel=0
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures={k:pool.submit(fetch,k,v,args.cache_dir,args.offline) for k,v in QUERIES.items()}
        for name,f in futures.items():
            try: records=normalize_records(name,f.result())
            except Exception as e:
                print(json.dumps({"source":name,"status":"unavailable","error":type(e).__name__}))
                continue
            available+=1
            known_count=0; duplicate_count=0; unknown_count=0; new_count=0
            for doi,title,ref in records:
                if not doi:
                    unknown_count+=1
                    continue
                if doi in known:
                    known_count+=1
                    continue
                if doi in seen:
                    duplicate_count+=1
                    continue
                seen.add(doi);novel+=1;new_count+=1
                print(json.dumps({"source":name,"doi":doi,"title":title,"ref":ref,"status":"unreviewed_metadata"}))
            print(json.dumps({"source":name,"records":len(records),"known":known_count,"duplicate":duplicate_count,"no_doi":unknown_count,"new":new_count}))
    print(json.dumps({"sources_available":available,"new_dois_unreviewed":novel,"admitted_pairs":null_value()}))
def null_value():
    return None # this program cannot determine admission

if __name__=="__main__":
    main()

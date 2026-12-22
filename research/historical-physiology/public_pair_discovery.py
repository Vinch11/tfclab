"""Generic G-Index acquisition *metadata only*. No study-file download or admission.
Network mode sends only fixed public search strings, never registry text or athlete data.
Usage: python public_pair_discovery.py --registry docs --cache-dir /private/cache
Replay: add --offline. Optional --history-cache JSON files index reviewed DOI metadata only.
Keep caches off Git. Review flags are not cohort identity, admission, or denial of a new file.
"""
import argparse
import concurrent.futures
import json
import pathlib
import re
import urllib.parse
import urllib.request
import unicodedata
from collections import defaultdict, Counter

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

# DOI families are repository-specific. A version can contain new files.
FIGSHARE = re.compile(r"(10\.6084/m9\.figshare\.(?:c\.)?\d+)(?:\.v\d+)?$", re.I)

def doi_family(doi):
    doi = norm(doi)
    m = FIGSHARE.fullmatch(doi)
    return m.group(1).lower() if m else doi

def title_key(title):
    words = re.findall(r"[^\W_]+", unicodedata.normalize("NFKC", title).casefold())
    # Very short/generic titles are not informative enough to flag.
    return " ".join(words) if len(words) >= 5 else ""

def metadata_records(source, data):
    rows = normalize_records(source, data)
    if source == "epmc":
        raw = data["resultList"]["result"]
    elif source == "datacite":
        raw = [x["attributes"] for x in data["data"]]
    else:
        raw = [{} for _ in rows]
    for (doi, title, ref), x in zip(rows, raw):
        ids = set()
        if source == "epmc":
            if x.get("pmcid"): ids.add("pmcid:" + str(x["pmcid"]).upper())
            if x.get("pmid"): ids.add("pmid:" + str(x["pmid"]))
        links = {
            norm(y.get("relatedIdentifier"))
            for y in x.get("relatedIdentifiers", []) or []
            if y.get("relatedIdentifierType") == "DOI"
        }
        yield dict(doi=doi, title=title, ref=ref, ids=ids, links=links)

def history_records(paths):
    # Explicit public bibliography caches only, never scan directories for arbitrary data.
    for p in paths:
        data = json.loads(p.read_text(encoding="utf-8"))
        if "resultList" in data:
            yield from metadata_records("epmc", data)
        elif isinstance(data.get("data"), list) and all("attributes" in x for x in data["data"]):
            yield from metadata_records("datacite", data)
        elif "pmcid" in data and "doi" in data:
            ids = {"pmcid:" + str(data["pmcid"]).upper()}
            if data.get("pmid"): ids.add("pmid:" + str(data["pmid"]))
            yield dict(doi=norm(data["doi"]), title=data.get("title", ""), ref=data["pmcid"], ids=ids, links=set())
        else:
            raise ValueError(f"Unsupported bibliography cache: {p.name}")

def classify_batches(batches, known, history=()):
    """Output one status per notice; never suppress a different DOI by a review flag."""
    known = {norm(x) for x in known}
    families, titles, ids, linked_from = (defaultdict(set) for _ in range(4))
    seen = set()

    def index(r):
        doi = r["doi"]
        if not doi: return
        families[doi_family(doi)].add(doi)
        if title_key(r["title"]): titles[title_key(r["title"])].add(doi)
        for ident in r["ids"]: ids[ident].add(doi)
        for link in r["links"]: linked_from[link].add(doi)

    for doi in sorted(known):
        if doi: families[doi_family(doi)].add(doi)
    for r in history:
        if r["doi"] in known:
            index(r)
    for name, records in batches:
        for r in records:
            doi = r["doi"]
            possible = {}
            if not doi:
                status = "no_doi"
            elif doi in known:
                status = "known"
            elif doi in seen:
                status = "duplicate"
            else:
                possible = {
                    "version_family": families.get(doi_family(doi), set()) - {doi},
                    "bibliographic_id": set().union(*(ids.get(i, set()) for i in r["ids"])) - {doi},
                    "related_doi": ((r["links"] & (known | seen)) | linked_from.get(doi, set())) - {doi},
                    "exact_title": titles.get(title_key(r["title"]), set()) - {doi},
                }
                possible = {k: sorted(v) for k, v in possible.items() if v}
                status = "review_related_metadata" if possible else "unreviewed_metadata"
            if doi:
                seen.add(doi)
                index(r)
            yield dict(source=name, doi=doi, title=r["title"], ref=r["ref"],
                       status=status, review_matches=possible)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--registry",type=pathlib.Path,required=True)
    parser.add_argument("--cache-dir",type=pathlib.Path,required=True)
    parser.add_argument("--history-cache",type=pathlib.Path,action="append",default=[])
    parser.add_argument("--offline",action="store_true")
    args=parser.parse_args()
    args.cache_dir.mkdir(mode=0o700,parents=True,exist_ok=True)
    known=known_dois(args.registry)
    batches=[]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futures={k:pool.submit(fetch,k,v,args.cache_dir,args.offline) for k,v in QUERIES.items()}
        for name,f in futures.items():
            try: records=list(metadata_records(name,f.result()))
            except Exception as e:
                print(json.dumps({"source":name,"status":"unavailable","error":type(e).__name__}))
                continue
            batches.append((name, records))
    totals=Counter()
    counts=defaultdict(Counter)
    for row in classify_batches(batches,known,history_records(args.history_cache)):
        status=row["status"]
        totals[status]+=1
        counts[row["source"]][status]+=1
        if status in ("unreviewed_metadata","review_related_metadata"):
            print(json.dumps(row,ensure_ascii=False))
    for name,records in batches:
        n=counts[name]
        print(json.dumps({"source":name,"records":len(records),"known":n["known"],
            "duplicate":n["duplicate"],"no_doi":n["no_doi"],
            "new":n["unreviewed_metadata"],"review_related":n["review_related_metadata"]}))
    print(json.dumps({"sources_available":len(batches),
        "new_dois_unreviewed":totals["unreviewed_metadata"],
        "related_metadata_review_required":totals["review_related_metadata"],
        "admitted_pairs":null_value()}))

def null_value():
    return None # this program cannot determine admission

if __name__=="__main__":
    main()


"""Frozen CAP pilot: held intervention groups, aggregate-only output."""
import argparse, hashlib, json, math
from pathlib import Path
import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta, t

EXPECTED="acad40d6d782435148ef19b454dc57cae067f83141469d3e73f61dc4763663f7"
GROUPS=("Group HRV","Group DALDA","Group Traditional")
MODELS={"B0":(), "B1":(0,), "B2":(0,1), "B3":(0,2), "M1":(0,1,2)}
class Stop(ValueError): pass
def require(c, label):
    if not c: raise Stop(label)
def num(x,positive=True):
    require(isinstance(x,(int,float)) and not isinstance(x,bool) and math.isfinite(x) and (not positive or x>0),"bad_numeric")
    return float(x)
def read(path):
    require(hashlib.sha256(path.read_bytes()).hexdigest()==EXPECTED,"source_hash_mismatch")
    w=load_workbook(path,read_only=True,data_only=True)
    require([s.title.strip() for s in w]==["Data table 1","Data table 2","Data figure 1"],"bad_sheets")
    a,b,c=[list(s.iter_rows(min_row=1,max_row=40,max_col=15 if k==0 else (4 if k==1 else 2),values_only=True)) for k,s in enumerate(w)]
    w.close()
    h=a[1]
    require(tuple(h[i].split("\n")[0].strip() for i in [6,10,11,12,13,14])==("Vpeak_TF (PRE)","Vpeak_TF (POST)","Tlim (PRE)","Tlim (POST)","5km-TT  (PRE)","5km-TT (POST)"),"bad_headers")
    rows=[]; relative=[]; relative3=[]; seen=set(); raw_seen=set(); reconstructed=[]
    for g,start in enumerate([2,15,28]):
        require(a[start-1][0]==b[start-1][0]==c[start-1][0]==GROUPS[g],"bad_group")
        for i in range(start,start+12):
            idx=num(a[i][0])
            require(idx.is_integer() and a[i][0]==b[i][0]==c[i][0] and (g,idx) not in seen,"bad_id_pair")
            seen.add((g,idx))
            p,q,u,v,x,y=[num(a[i][j]) for j in [6,10,11,12,13,14]]
            require((g,p,q,u,v,x,y) not in raw_seen,"duplicate_row")
            raw_seen.add((g,p,q,u,v,x,y))
            rows.append((x*60,p,u*60,y*60,q,v*60,g))
            reconstructed.append((num(a[i][3])+num(a[i][5],False)/180,num(a[i][7])+num(a[i][9],False)/180))
            relative.append([num(b[i][j],False) for j in [1,2,3]])
            relative3.append(num(c[i][1],False))
    d=np.array(rows,float)
    require(d.shape==(36,7),"bad_count")
    changes=100*(d[:,[4,5,3]]/d[:,[1,2,0]]-1)
    report=np.array(relative); fig=np.array(relative3)
    # Amendment: two Vpeak summary inconsistencies preserved, not repaired.
    vpeak_ok=int(np.sum(np.abs(100*report[:,0]-changes[:,0])<=.1))
    require(vpeak_ok==34,"vpeak_summary_mismatch_count")
    require(np.max(np.abs(100*report[:,1]-changes[:,1]))<=.1,"tlim_summary_mismatch")
    require(np.max(np.abs(report[:,2]-100*(d[:,3]-d[:,0])/d[:,3]))<=.1,"chrono_summary_mismatch")
    require(np.max(np.abs(fig-report[:,2]))<=.1,"figure_summary_mismatch")
    require(np.max(np.abs(np.array(reconstructed)-d[:,[1,4]]))<=.1,"vpeak_reconstruction")
    target_vpeak=np.array([[13.5,14.4],[13.1,14.2],[13.5,14.2]])
    target_tlim=np.array([[7.,6.9],[6.7,6.7],[6.7,6.6]])
    target_5k=np.array([[1564.,1445.],[1591.,1410.],[1542.,1455.]])
    for g in range(3):
        v=d[d[:,6]==g]
        require(np.max(np.abs(v[:,[1,4]].mean(axis=0)-target_vpeak[g]))<=.1,"vpeak_mean_mismatch")
        require(np.max(np.abs(v[:,[2,5]].mean(axis=0)/60-target_tlim[g]))<=.05,"tlim_mean_mismatch")
        require(np.max(np.abs(v[:,[0,3]].mean(axis=0)-target_5k[g]))<=1.,"chrono_mean_mismatch")
    return d,{"vpeak_delta_agreement":vpeak_ok,"vpeak_reconstruction_pre_post":72,
        "tlim_delta_agreement":36,"chrono_delta_agreement":36,"figure_agreement":36,"published_mean_agreement":18}
def predict(train, test, cols):
    yy=np.log(train[:,3]); n=len(train)
    if not cols:
        pred=np.log(test[:,0])
        r=yy-np.log(train[:,0]); hw=t.ppf(.95,n)*np.sqrt(np.mean(r*r))*np.sqrt(1+1/n)
        return np.column_stack((np.exp(pred),np.exp(pred-hw),np.exp(pred+hw)))
    X=np.column_stack([np.ones(n),np.log(train[:,list(cols)])]); Z=np.column_stack([np.ones(len(test)),np.log(test[:,list(cols)])])
    coef,_,rank,_=np.linalg.lstsq(X,yy,rcond=None); p=X.shape[1]
    require(rank==p and n>p,"rank")
    resid=yy-X@coef
    var=np.sum(resid**2)/(n-p); inv=np.linalg.inv(X.T@X)
    pred=Z@coef; hw=t.ppf(.95,n-p)*np.sqrt(var*(1+np.einsum("ij,jk,ik->i",Z,inv,Z)))
    return np.column_stack([np.exp(pred),np.exp(pred-hw),np.exp(pred+hw)])
def ci(k,n):
    return [float(beta.ppf(.025,k,n-k+1)) if k else 0.,float(beta.ppf(.975,k+1,n-k)) if k<n else 1.]
def score(y,p):
    require(np.isfinite(p).all() and (p>0).all() and (p[:,1]<=p[:,0]).all() and (p[:,0]<=p[:,2]).all(),"bad_prediction")
    e=p[:,0]-y; n=len(y); k=int(np.sum(np.abs(e)/y<=.05)); c=int(np.sum((p[:,1]<=y)&(y<=p[:,2])))
    return {"n":n,"mae_s":float(np.mean(np.abs(e))),"rmse_s":float(np.sqrt(np.mean(e**2))),"mape_pct":float(100*np.mean(np.abs(e)/y)),
        "bias_s":float(e.mean()),"max_abs_s":float(np.max(np.abs(e))),"within_5pct":k,"within_ci95":ci(k,n),
        "covered_90nominal":c,"coverage_ci95":ci(c,n),"median_width_pct":float(100*np.median((p[:,2]-p[:,1])/y))}
def evaluate(d,grouped):
    predictions={m:np.empty((len(d),3)) for m in MODELS}
    fold=np.array(d[:,6],int) if grouped else np.arange(len(d))
    for f in np.unique(fold):
        tr=d[fold!=f]; test=d[fold==f]
        for m,cols in MODELS.items(): predictions[m][fold==f]=predict(tr,test,cols)
    y=d[:,3]; scores={m:score(y,p) for m,p in predictions.items()}
    e={m:np.abs(p[:,0]-y) for m,p in predictions.items()}
    arms={str(g):{m:score(y[d[:,6]==g],p[d[:,6]==g]) for m,p in predictions.items()} for g in range(3)}
    def contrast(m,b):
        base=scores[b]["mae_s"]; gain=base-scores[m]["mae_s"]
        require(base>0,"zero_baseline")
        return {"gain_s":gain,"gain_pct":100*gain/base,"individual_better":int(np.sum(e[m]<e[b])),
           "arm_gains_s":[arms[str(g)][b]["mae_s"]-arms[str(g)][m]["mae_s"] for g in range(3)]}
    contrasts={m+"_vs_"+b:contrast(m,b) for m,b in [("M1","B2"),("M1","B1"),("M1","B0"),("B2","B1"),("B3","B1")]}
    z=contrasts["M1_vs_B2"]; m=scores["M1"]
    gates={"gain_10pct":z["gain_pct"]>=10,"gain_15s":z["gain_s"]>=15,"beats_B1_and_B0":all(contrasts["M1_vs_"+b]["gain_s"]>0 for b in ["B0","B1"]),
       "better_24":z["individual_better"]>=24,"within_30":m["within_5pct"]>=30,"covered_33":m["covered_90nominal"]>=33,"width_le_10pct":m["median_width_pct"]<=10}
    if grouped: gates["each_arm_gain"]=all(x>0 for x in z["arm_gains_s"])
    return {"scores":scores,"arms":arms,"contrasts":contrasts,"gates":gates,"gates_met":sum(gates.values())}
def run(path):
    d,f=read(path)
    desc={}
    for name,i,j in [("Vpeak_TF",1,4),("Tlim_at_visit_Vpeak",2,5)]:
        diff=d[:,j]-d[:,i]
        desc[name]={"mean_abs_change":float(np.abs(diff).mean()),"bias_post_minus_pre":float(diff.mean()),"sd_change":float(diff.std(ddof=1))}
    return {"source_sha256":EXPECTED,"participants":36,"source_qc":f,"adults_attested":False,
        "held_intervention":evaluate(d,True),"loao_secondary":evaluate(d,False),"descriptive_not_repeatability":desc,"admission":False}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("xlsx",type=Path)
    try: print(json.dumps(run(p.parse_args().xlsx),indent=2,sort_keys=True,allow_nan=False))
    except (Stop,ValueError,TypeError,OSError,np.linalg.LinAlgError,KeyError,AttributeError) as e:
        p.exit(2,"STOP: "+(str(e) if isinstance(e,Stop) else "input_or_fit_failed")+"\n")
if __name__=="__main__": main()

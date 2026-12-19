"""Research only. Aggregate statistics from Meixner 2025, Table 2/3 (CC BY 4.0).
DOI 10.1016/j.cdnut.2025.104561. Derived estimates, not individual data.
"""
import json
from math import hypot, sqrt

N=25
# variable, placebo mean/SD, intervention mean/SD, printed half-unit, d magnitude
ROWS={
    'work_J': (12910,2662,13330,2780,.5,.944),
    'work_per_FFM_J_kg': (204.3,27.8,207.8,29.4,.05,.481),
    'delta_lactate': (8.59,2.25,8.54,2.32,.005,.055),
    'FFM': (62.9,8.4,63.9,8.5,.05,.906),
}
def minabs(lo,hi):
    return 0 if lo<=0<=hi else min(abs(lo),abs(hi))

def rms_bounds(bias, sd, n=N):
    if n<2 or sd[0]<0 or sd[1]<sd[0] or bias[1]<bias[0]:
        raise ValueError('invalid bounds')
    q=sqrt((n-1)/n)
    return [hypot(minabs(*bias),q*sd[0]),hypot(max(map(abs,bias)),q*sd[1])]

def change(row,scale=1):
    m0,s0,m1,s1,e,d=row
    delta=(m1-m0)
    b=[(delta-2*e)/scale,(delta+2*e)/scale]
    sd=[max(0,abs(s1-s0)-2*e)/scale,(s1+s0+2*e)/scale]
    # sensitivity only: unknown if published d is paired d_z.
    dz=[minabs(*b)/(d+.0005),max(map(abs,b))/(d-.0005)]
    usable=max(sd[0],dz[0])<=min(sd[1],dz[1])
    cond=[max(sd[0],dz[0]),min(sd[1],dz[1])] if usable else None
    ci=[b[0]-2.063898562*cond[1]/sqrt(N),b[1]+2.063898562*cond[1]/sqrt(N)] if cond else None
    return dict(mean_change=delta/scale,bias_bounds=b,sd_diff_bounds=sd,
                report_rmse_bounds=rms_bounds(b,sd),
                conditional_dz_sd=cond,conditional_dz_rmse=rms_bounds(b,cond) if cond else None,
                conditional_ci_envelope=ci)

def proxy():
    # fixed-rate reconstruction; proportional model fitted to placebo means.
    p0,sp0,p1,sp1,ep,_=ROWS['work_J']
    y0,sy0,y1,sy1,ey,_=ROWS['delta_lactate']
    k0=y0/11.5/p0
    k=[(y0-ey)/11.5/(p0+ep),(y0+ey)/11.5/(p0-ep)]
    b=[k[0]*(p1-ep)-(y1+ey)/11.5,k[1]*(p1+ep)-(y1-ey)/11.5]
    sx=[k[0]*(sp1-ep),k[1]*(sp1+ep)]
    sy=[(sy1-ey)/11.5,(sy1+ey)/11.5]
    sd=[max(0,sx[0]-sy[1],sy[0]-sx[1]),sx[1]+sy[1]]
    const_b=[(y0-y1-2*ey)/11.5,(y0-y1+2*ey)/11.5]
    return dict(predicted_mean=k0*p1,reference_mean=y1/11.5,
                bias_bounds=b,minimum_mae=minabs(*b),
                proxy_rmse_bounds=rms_bounds(b,sd),
                constant_rmse_bounds=rms_bounds(const_b,sy))

def run():
    return dict(work_W=change(ROWS['work_J'],15),
                work_per_FFM_W_kg=change(ROWS['work_per_FFM_J_kg'],15),
                delta_lactate=change(ROWS['delta_lactate']),
                fixed_rate=change(ROWS['delta_lactate'],11.5),
                FFM=change(ROWS['FFM']),proxy=proxy(),
                reported_union=6+13-1,reported_neither=7,
                conditional_opposite_change_error=.47/11.5)

if __name__=='__main__':
    print(json.dumps(run(),indent=2))

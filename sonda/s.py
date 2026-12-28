import urllib.request,urllib.parse,time,re
UA={"User-Agent":"playabrasil/1.0 (+https://github.com/pupiloco/playabrasil)"}
def b(u,t=90):
    a=time.time()
    with urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=t) as r: x=r.read(); print("OK",r.status,r.headers.get("content-type"),len(x),round(time.time()-a,1),u[:130]); return x
L=re.findall(r"href=['\"]([^'\"]*dam/v1[^'\"]*)",open("sonda/rm.html").read()); print(len(L))
for i,u in enumerate(L[:4]):
    try: open(f"sonda/v{i}.pdf","wb").write(b("https://www.cetesb.sp.gov.br"+u.replace("&amp;","&")))
    except Exception as e: print("MAL",i,e)

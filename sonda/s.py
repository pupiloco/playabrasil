import urllib.request,urllib.parse,ssl,time,json,re
UA={"User-Agent":"playabrasil/1.0 (+https://github.com/pupiloco/playabrasil)"}
def b(u,d=None,t=60):
    q=urllib.request.Request(u,headers=UA,data=urllib.parse.urlencode(d).encode() if d is not None else None); a=time.time()
    with urllib.request.urlopen(q,timeout=t) as r: x=r.read(); print("OK",r.status,r.headers.get("content-type"),len(x),round(time.time()-a,1),u[:130]); return x
def p(n,f):
    try: x=f(); open("sonda/"+n,"wb").write(x); return x
    except Exception as e: print("MAL",n,type(e).__name__,e)
p("sp.html",lambda:b("https://sistemasinter.cetesb.sp.gov.br/praias/qualipraias-web.html"))
x=p("rm.html",lambda:b("https://www.cetesb.sp.gov.br/cetesb/qualidade_ambiental/agua/praias_litoraneas/resultados_microbiologicos"))
if x:
    L=[u.replace("&amp;","&") for u in re.findall(r'href="([^"]*dam/v1[^"]*)"',x.decode("utf8","replace"))]; print(L[:4])
    for i,u in enumerate(L[:4]): p(f"v{i}.pdf",lambda:b(urllib.parse.urljoin("https://www.cetesb.sp.gov.br/",u)))
I="https://balneabilidade.ima.sc.gov.br/relatorio/"
m=p("mapa.json",lambda:b(I+"mapa",{}))
if m:
    j=json.loads(m); print(j[0]); p("an.json",lambda:b(I+"analisesPonto",{"codigo":j[0]["CODIGO"]}))
for i,(mu,l) in enumerate([("Balneário Camboriú","Praia Central"),("Florianópolis","Praia de Jurerê"),("Penha","Bacia da Vovó")]): p(f"c{i}.csv",lambda:b(I+"exportarCSV",{"municipioID":mu,"localID":l,"ano":"2026"}))
for u in ["https://www.inea.rj.gov.br/","https://www.inea.rj.gov.br/wp-content/uploads/2026/10/barra_e_zona_sul_historico-3.pdf","https://praialimpa.net/robots.txt"]: p("x"+str(abs(hash(u))%999),lambda:b(u,t=45))

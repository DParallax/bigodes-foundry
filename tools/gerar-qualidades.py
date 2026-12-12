"""
Gera as fontes JSON do compêndio de Qualidades e Defeitos a partir de
sistema/qualidades_e_defeitos.md (livreto v0.7) com as correções da v0.8:
Pata Manca com mínimo de 2 dados e a Qualidade Kheri-heb (2).
Uso: python3 tools/gerar-qualidades.py <caminho do .md>
"""
import hashlib, json, os, re, shutil, sys

md = open(sys.argv[1], encoding="utf-8").read()
saida = os.path.join(os.path.dirname(__file__), "..", "packs", "_fonte", "qualidades-e-defeitos")
shutil.rmtree(saida, ignore_errors=True)
os.makedirs(saida)

def gid(texto):
    return hashlib.sha1(texto.encode()).hexdigest()[:16]

def nome_bonito(n):
    return {"SETE-INTEIRAS": "Sete-Inteiras", "SEM-BALANÇA": "Sem-Balança"}.get(n, n)

pastas, itens = {}, []
def pasta(nome, pai=None, ordem=0):
    chave = (pai or "") + "/" + nome
    if chave not in pastas:
        _id = gid("pasta" + chave)
        pastas[chave] = {"_id": _id, "_key": f"!folders!{_id}", "name": nome, "type": "Item", "folder": pai,
                         "sorting": "m", "sort": ordem, "color": None, "description": "", "flags": {}}
    return pastas[chave]["_id"]

tipo = None; topo = None; sub = None; ordem = 0
for linha in md.splitlines():
    if linha.startswith("## QUALIDADES"):
        tipo = "qualidade"; topo = pasta("Qualidades", None, 1); continue
    if linha.startswith("## DEFEITOS"):
        tipo = "defeito"; topo = pasta("Defeitos", None, 2); continue
    m = re.match(r"^### (.+)$", linha)
    if m and tipo:
        titulo = m.group(1).strip()
        if titulo.lower().startswith("nota"):
            tipo = None; continue
        ordem += 1
        sub = pasta(titulo, topo, ordem); continue
    m = re.match(r"^\| \*\*(.+?)\*\*(?: \[Mesa Cheia\])? \| (\d) \| (.+) \|$", linha)
    if m and tipo:
        nome, pontos, efeito = nome_bonito(m.group(1)), int(m.group(2)), m.group(3)
        efeito = re.sub(r"\*\*(.+?)\*\*", r"\1", efeito)
        if nome == "Pata Manca":
            efeito = efeito.replace("mínimo de 3 dados", "mínimo de 2 dados")
        itens.append((tipo, nome, pontos, efeito, sub))

# v0.8: Kheri-heb
soc = [p for c, p in pastas.items() if c.endswith("/Sociedade & Cultos") and c.startswith(pastas["/Qualidades"]["_id"])]
itens.append(("qualidade", "Kheri-heb", 2, "Você conhece 2 rituais além do limite e faz rituais em meia cena sem penalidade.", soc[0]["_id"]))

for i, (tipo, nome, pontos, efeito, sub) in enumerate(itens):
    _id = gid(tipo + nome)
    doc = {
        "_id": _id, "_key": f"!items!{_id}", "name": nome, "type": tipo,
        "img": "icons/svg/upgrade.svg" if tipo == "qualidade" else "icons/svg/downgrade.svg",
        "system": {"pontos": pontos, "efeito": efeito} | ({"grande": nome in ("Sete-Inteiras", "Sem-Balança")} if tipo == "defeito" else {}),
        "folder": sub, "sort": (i + 1) * 100, "effects": [], "flags": {}, "ownership": {"default": 0}
    }
    json.dump(doc, open(os.path.join(saida, f"{tipo}_{_id}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)
for p in pastas.values():
    json.dump(p, open(os.path.join(saida, f"pasta_{p['_id']}.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=2)

q = sum(1 for t in itens if t[0] == "qualidade"); d = len(itens) - q
print(f"{q} Qualidades, {d} Defeitos, {len(pastas)} pastas")

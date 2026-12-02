#!/usr/bin/env python3
"""Controleert exams/index.json en alle examenbestanden.

Gebruik:  python3 tools/check.py            (alles)
          python3 tools/check.py r01-e02    (alleen dit examen, plus de index)

Stopt met foutcode 1 bij fouten. Waarschuwingen (bijv. scheve verdeling) stoppen niet.
"""
import json, os, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EX = os.path.join(ROOT, "exams")

ONDERWERPEN = {"gebruik-weg", "voorrang", "bijzonder", "veilig-rijden", "verkeerstekens", "verantwoord",
               "wetgeving", "voertuig"}
VAARDIGHEDEN = {"kennis", "inzicht", "gevaarherkenning"}
BORDEN = {"A1", "A2", "A4", "zone", "zone-einde", "B1", "B2", "B3", "B6", "B7", "C1", "C2", "D-rechts", "D-links",
          "D-rechtdoor", "E1", "E2", "E4", "H1", "H2", "J37", "J-licht", "J-drempel", "J-kinderen", "L8"}
MATRIX = {"kruis", "snelheid", "pijl-links", "pijl-rechts", "groen", "einde", "leeg"}
LAMPJES = {"abs", "olie", "temperatuur", "koffie", "rijstrook"}
BEELDEN = {"bord", "borden", "matrix", "matrixrij", "verkeerslicht", "lampje", "kruispunt", "rotonde", "weg",
           "snelweg", "scene"}
ARMEN = {"N", "E", "S", "W"}
SOORTEN = {"auto", "bestelbus", "vrachtwagen", "bus", "tram", "fiets", "brommer", "tractor", "ambulance", "politie"}
ELEMENTEN = {"weg", "stoep", "fietspad", "zand", "gras", "vlak", "veelhoek", "huis", "boom", "heg", "lijn",
             "haaientanden", "zebra", "wegpijl", "wegtekst", "rails", "voertuig", "persoon", "dier", "bal", "pijl",
             "bord", "licht", "label", "letter", "plek", "maat"}
GH = ["Remmen", "Gas loslaten", "Niets"]

fouten, waarsch = [], []
ALLE_IDS = set()  # alle vraag-id's uit alle examens (voor 'herhaalt')


def fout(m): fouten.append(m)
def let_op(m): waarsch.append(m)


def check_beeld(qid, b):
    t = b.get("type")
    if t not in BEELDEN:
        return fout(f"{qid}: onbekend beeldtype '{t}'")
    if t == "bord" and b.get("code") not in BORDEN:
        fout(f"{qid}: onbekend bord '{b.get('code')}'")
    if t == "borden":
        for it in b.get("items", []):
            if it.get("code") not in BORDEN:
                fout(f"{qid}: onbekend bord '{it.get('code')}'")
    if t == "matrix" and b.get("teken") not in MATRIX:
        fout(f"{qid}: onbekend matrixteken '{b.get('teken')}'")
    if t == "matrixrij":
        for it in b.get("items", []):
            if it.get("teken") not in MATRIX:
                fout(f"{qid}: onbekend matrixteken '{it.get('teken')}'")
    if t == "lampje" and b.get("soort") not in LAMPJES:
        fout(f"{qid}: onbekend lampje '{b.get('soort')}'")
    if t == "verkeerslicht" and b.get("licht") not in ("rood", "geel", "groen"):
        fout(f"{qid}: verkeerslicht moet rood, geel of groen zijn")
    if t in ("kruispunt", "rotonde"):
        for v in b.get("voertuigen", []):
            if v.get("arm") and v["arm"] not in ARMEN:
                fout(f"{qid}: onbekende arm '{v['arm']}'")
            if v.get("soort", "auto") not in SOORTEN:
                fout(f"{qid}: onbekend voertuig '{v.get('soort')}'")
            if v.get("beweging") and v["beweging"] not in ("rechtdoor", "links", "rechts"):
                fout(f"{qid}: beweging moet rechtdoor, links of rechts zijn")
        for a in b.get("armen", []):
            if a not in ARMEN:
                fout(f"{qid}: onbekende arm '{a}'")
        for brd in b.get("borden", []):
            if brd.get("code") not in BORDEN:
                fout(f"{qid}: onbekend bord '{brd.get('code')}'")
    for e in b.get("elementen", []) + b.get("extra", []):
        if e.get("el") not in ELEMENTEN:
            fout(f"{qid}: onbekend element '{e.get('el')}'")
        if e.get("el") == "voertuig" and e.get("soort", "auto") not in SOORTEN:
            fout(f"{qid}: onbekend voertuig '{e.get('soort')}'")
        if e.get("el") == "bord" and e.get("code") not in BORDEN:
            fout(f"{qid}: onbekend bord '{e.get('code')}'")
    jij = sum(1 for v in b.get("voertuigen", []) + b.get("elementen", []) + b.get("extra", []) if v.get("jij"))
    if jij > 1:
        fout(f"{qid}: meer dan één 'jij' in de tekening")


def check_examen(info, alle_teksten):
    pad = os.path.join(EX, info["bestand"])
    if not os.path.exists(pad):
        return fout(f"{info['id']}: bestand {info['bestand']} bestaat niet")
    try:
        ex = json.load(open(pad, encoding="utf-8"))
    except Exception as e:
        return fout(f"{info['bestand']}: geen geldige JSON ({e})")
    if ex.get("id") != info["id"]:
        fout(f"{info['bestand']}: id '{ex.get('id')}' komt niet overeen met index '{info['id']}'")
    V = ex.get("vragen", [])
    if len(V) != 50:
        let_op(f"{info['id']}: {len(V)} vragen (een echt examen heeft er 50)")
    ids = set()
    for i, q in enumerate(V, 1):
        qid = q.get("id", f"{info['id']}#{i}")
        if qid in ids:
            fout(f"{qid}: dubbele id")
        ids.add(qid)
        if not qid.startswith(info["id"] + "-"):
            fout(f"{qid}: id moet beginnen met '{info['id']}-' (nodig voor 'fouten oefenen')")
        for veld in ("vraag", "opties", "antwoord", "uitleg", "ezelsbrug", "onderwerp", "vaardigheid"):
            if veld not in q or q[veld] in ("", None, []):
                fout(f"{qid}: veld '{veld}' ontbreekt of is leeg")
        if q.get("onderwerp") not in ONDERWERPEN:
            fout(f"{qid}: onbekend onderwerp '{q.get('onderwerp')}'")
        if q.get("vaardigheid") not in VAARDIGHEDEN:
            fout(f"{qid}: onbekende vaardigheid '{q.get('vaardigheid')}'")
        o = q.get("opties", [])
        if not (2 <= len(o) <= 4):
            fout(f"{qid}: 2 tot 4 opties nodig, nu {len(o)}")
        if len(set(o)) != len(o):
            fout(f"{qid}: dubbele opties")
        a = q.get("antwoord")
        if not isinstance(a, int) or not (0 <= a < len(o)):
            fout(f"{qid}: antwoord moet een index 0..{len(o) - 1} zijn")
        if q.get("situatie") and o != GH and q.get("vaardigheid") != "gevaarherkenning":
            let_op(f"{qid}: situatievraag zonder vaardigheid 'gevaarherkenning'")
        if o == GH and not q.get("situatie"):
            let_op(f"{qid}: Remmen/Gas loslaten/Niets zonder 'situatie': true")
        if q.get("beeld"):
            check_beeld(qid, q["beeld"])
        h = q.get("herhaalt")
        if h is not None:
            if not isinstance(h, list) or not all(isinstance(x, str) for x in h):
                fout(f"{qid}: 'herhaalt' moet een lijst met vraag-id's zijn")
            else:
                for orig in h:
                    if orig not in ALLE_IDS:
                        fout(f"{qid}: 'herhaalt' verwijst naar onbekende vraag '{orig}'")
                    elif orig.split("-")[:2] == qid.split("-")[:2]:
                        fout(f"{qid}: 'herhaalt' moet naar een vraag uit een eerder examen verwijzen")
        sleutel = (q.get("vraag", "").strip().lower(), tuple(sorted(o)))
        if sleutel in alle_teksten and q.get("vraag", "").lower() not in ("wat betekent dit bord?",):
            let_op(f"{qid}: zelfde vraag en opties als {alle_teksten[sleutel]}")
        alle_teksten[sleutel] = qid
    return ex


def main():
    alleen = sys.argv[1] if len(sys.argv) > 1 else None
    idx = json.load(open(os.path.join(EX, "index.json"), encoding="utf-8"))
    alle_ids, alle_teksten = set(), {}
    for rk in idx.get("reeksen", []):
        for info in rk.get("examens", []):
            try:
                for q in json.load(open(os.path.join(EX, info["bestand"]), encoding="utf-8")).get("vragen", []):
                    ALLE_IDS.add(q.get("id"))
            except Exception:
                pass
    for rk in idx.get("reeksen", []):
        for info in rk.get("examens", []):
            if info["id"] in alle_ids:
                fout(f"index: dubbele examen-id {info['id']}")
            alle_ids.add(info["id"])
            ex = check_examen(info, alle_teksten)
            if not ex or (alleen and info["id"] != alleen):
                continue
            V = ex["vragen"]
            ond = collections.Counter(q["onderwerp"] for q in V)
            vd = collections.Counter(q["vaardigheid"] for q in V)
            letters = collections.Counter("ABCD"[q["antwoord"]] for q in V if q["opties"] not in (GH, ["Ja", "Nee"]))
            print(f"\n{info['id']} – {ex.get('titel')} ({len(V)} vragen, {sum(1 for q in V if q.get('beeld'))} met tekening)")
            print("  onderwerpen :", ", ".join(f"{k} {v}" for k, v in ond.most_common()))
            print("  vaardigheid :", ", ".join(f"{k} {v}" for k, v in vd.most_common()))
            print("  goede letter:", ", ".join(f"{k} {letters[k]}" for k in "ABCD" if letters[k]))
            nh = sum(1 for q in V if q.get("herhaalt"))
            if nh:
                print(f"  herhaling   : {nh} vragen herhalen eerdere fouten")
            if vd.get("gevaarherkenning", 0) < 6:
                let_op(f"{info['id']}: weinig gevaarherkenning ({vd.get('gevaarherkenning', 0)})")
            if letters and max(letters.values()) > 0.5 * sum(letters.values()):
                let_op(f"{info['id']}: het goede antwoord staat te vaak op dezelfde letter")
    for w in waarsch:
        print("LET OP:", w)
    for f in fouten:
        print("FOUT:", f)
    print(f"\n{len(fouten)} fouten, {len(waarsch)} waarschuwingen")
    sys.exit(1 if fouten else 0)


if __name__ == "__main__":
    main()

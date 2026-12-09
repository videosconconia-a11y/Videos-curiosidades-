"""Planos de las 5 ideas (reutiliza el dibujo de ../cuarto-reforma/planos.py)."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "..", "cuarto-reforma"))
import planos as P
A, C, M, E = P.C_ARM, P.C_CAMA, P.C_MESA, P.C_EST
RUG = (232, 228, 220)
P.PLANS.update({
    "idea1": P.PLANS["op1"],
    "idea2": [(1.65, 0.0, 2.25, 2.70, A, "Armario\n2,70 m"), (0.25, 2.78, 2.25, 3.70, C, "Cama"),
              (0.0, 2.78, 0.25, 3.70, E, ""), (0.0, 1.15, 0.60, 2.55, M, "Mesa"), (0.75, 0.95, 1.55, 2.65, RUG, "")],
    "idea3": [(1.65, 0.0, 2.25, 3.15, A, "Armario\n3,15 m"), (0.0, 1.15, 0.95, 3.10, C, "Cama"),
              (0.98, 3.15, 2.25, 3.70, M, "Escritorio")],
    "idea4": [(1.65, 0.0, 2.25, 1.62, A, "Armario\nen L"), (1.18, 0.0, 1.65, 0.60, A, ""),
              (1.25, 1.68, 2.25, 3.70, (120, 170, 220, 150), "Cama alta\n+ escritorio\ndebajo"),
              (0.0, 3.15, 1.15, 3.70, E, "Banco"), (0.25, 1.0, 1.05, 2.6, RUG, "")],
    "idea5": P.PLANS["op3"],
})
os.makedirs(os.path.join(HERE, "planos"), exist_ok=True)
for n in ["actual", "idea1", "idea2", "idea3", "idea4", "idea5"]:
    P.draw_plan(n).save(os.path.join(HERE, "planos", f"{n}.png"))

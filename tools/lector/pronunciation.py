"""Cómo se lee en voz alta lo que en pantalla se escribe de otra forma.

spoken(texto, contexto) recibe una frase y devuelve la versión que se envía a la voz.
El texto visible y el recuento de palabras NO cambian: esto solo afecta al audio.
Añade aquí las reglas de tu temario (siglas, números romanos, unidades, fórmulas...).
"""
import re

REGLAS = [
    # (patrón, sustitución)
    (r"\bp\.\s?ej\.", "por ejemplo"),
    (r"(?i)\baprox\.", "aproximadamente"),
    (r"\bvs\.?\b", "frente a"),
    (r"(\d+)\s?%", r"\1 por ciento"),
    (r"(\d+)\s?mm\b", r"\1 milímetros"),
    (r"(\d+)\s?cm\b", r"\1 centímetros"),
    (r"(\d+)\s?mg\b", r"\1 miligramos"),
    (r"(\d+)\s?kg\b", r"\1 kilos"),
    (r"\bsiglo XX\b", "siglo veinte"),
    (r"\bsiglo XXI\b", "siglo veintiuno"),
    (r"→", ", luego, "),
    (r"≥", " mayor o igual que "),
    (r"≤", " menor o igual que "),
]


def spoken(texto: str, contexto: str = "") -> str:
    t = texto
    for patron, sust in REGLAS:
        t = re.sub(patron, sust, t)
    return re.sub(r"\s+", " ", t).strip()


if __name__ == "__main__":
    print(spoken("Aprox. el 30 % mide ≥ 5 mm, p. ej. en el siglo XX."))

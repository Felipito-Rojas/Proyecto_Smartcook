"""
separador_ingredientes.py
Detecta cuando una línea contiene varios ingredientes y los separa.
"""
import re

def separar_ingredientes(texto: str) -> list:
    """
    Separa un texto en fragmentos candidatos a ser ingredientes
    utilizando conectores comunes como '+', ',', ' y ', ' o '.
    """
    # Expresión regular para separar por +, comas, ' y ' y ' o '
    parts = re.split(r'\s*\+\s*|\s*,\s*|\s+y\s+|\s+o\s+', texto)
    
    return [p.strip() for p in parts if p.strip()]

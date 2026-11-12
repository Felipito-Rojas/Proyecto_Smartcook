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
    # Primero separamos por comas, +, e 'y'
    parts = re.split(r'\s*\+\s*|\s*,\s*|\s+y\s+', texto)
    
    resultados_finales = []
    
    for part in parts:
        part = part.strip()
        if not part:
            continue
            
        # Para cada parte, analizamos si hay un "o" que indique alternativas
        subparts = re.split(r'\s+o\s+', part)
        
        if len(subparts) == 1:
            resultados_finales.append(subparts[0])
            continue
            
        # Si hay alternativas, intentamos distribuir el contexto nominal
        # Ej: "pan de molde blanco" o "integral"
        # subparts = ["pan de molde blanco", "integral"]
        resultados_finales.append(subparts[0])
        
        for i in range(1, len(subparts)):
            # Expandimos guiones bajos para contar las palabras reales
            prev_words = resultados_finales[-1].replace('_', ' ').split()
            curr_words = subparts[i].replace('_', ' ').split()
            
            # Heurística: Si la parte actual es corta (1 o 2 palabras) y la parte anterior 
            # tiene más palabras, le prestamos el prefijo de la parte anterior.
            if len(curr_words) <= 2 and len(prev_words) > len(curr_words):
                prefix_len = len(prev_words) - len(curr_words)
                prefix = prev_words[:prefix_len]
                # Reconstruimos curr_str con espacios
                curr_str = " ".join(prefix + curr_words)
                resultados_finales.append(curr_str)
            else:
                resultados_finales.append(subparts[i])
                
    return [p for p in resultados_finales if p.strip()]

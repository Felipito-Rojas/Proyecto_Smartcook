"""
ejecutar_normalizacion.py
Punto de entrada manual para ejecutar pruebas y luego la normalización real.
"""
from normalizar_recetas import main

if __name__ == "__main__":
    print("\n" + "="*50)
    print(" INICIANDO EJECUCIÓN MANUAL DE NORMALIZACIÓN")
    print("="*50 + "\n")
    
    try:
        main()
        print("\n>>> El proceso de normalización finalizó correctamente. <<<")
    except Exception as e:
        print(f"\n[!] Ocurrió un error durante la normalización: {e}")

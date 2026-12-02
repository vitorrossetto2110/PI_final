"""
Atalho para iniciar o Backend Bridge a partir da pasta Controle_Temperatura.
"""
import os
import sys
import subprocess

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "Frontend", "projeto-integrador", "backend"))
server_script = os.path.join(backend_dir, "server.py")

if __name__ == "__main__":
    print(f"Iniciando ThermoHouse Backend de: {server_script}")
    subprocess.run([sys.executable, server_script], cwd=backend_dir)

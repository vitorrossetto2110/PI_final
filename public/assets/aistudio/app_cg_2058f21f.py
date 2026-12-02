import time
from bs4 import BeautifulSoup
import pygame
import requests

# Substitua pelo endereço IP exato exibido no Monitor Serial da Arduino IDE
ESP32_URL = "http://192.168.137.48/"

# Inicialização do Pygame (Computação Gráfica)
pygame.init()
LARGURA, ALTURA = 600, 500
ecrã = pygame.display.set_mode((LARGURA, ALTURA))
pygame.display.set_caption("Computação Gráfica - ESP32 + BeautifulSoup")
fonte = pygame.font.SysFont("Arial", 26)
fonte_pequena = pygame.font.SysFont("Arial", 18)
clock = pygame.time.Clock()


def obter_dados_esp32():
  try:
    response = requests.get(ESP32_URL, timeout=3)
    if response.status_code == 200:
      # Análise do código HTML recebido utilizando o BeautifulSoup (Opção 1)
      soup = BeautifulSoup(response.text, "html.parser")

      temp_elem = soup.find(id="c")
      status_elem = soup.find(id="status")

      if temp_elem and status_elem:
        temp_val = temp_elem.text.strip()
        status_val = status_elem.text.strip()
        if temp_val != "--":
          return float(temp_val), status_val
  except Exception as e:
    print(f"Erro na requisição HTTP: {e}")
  return None, "SEM CONEXAO"


rodando = True
temperatura = 0.0
status_cooler = "DESLIGADO"
ultima_atualizacao = 0

while rodando:
  ecrã.fill((245, 245, 249))

  for evento in pygame.event.get():
    if evento.type == pygame.QUIT:
      rodando = False

  # Atualiza os dados a cada 2 segundos via requisição HTTP
  agora = time.time()
  if agora - ultima_atualizacao > 2.0:
    t, s = obter_dados_esp32()
    if t is not None:
      temperatura = t
      status_cooler = s
    ultima_atualizacao = agora

  # Regra de modelagem gráfica por faixa de temperatura exigida pelo projeto
  if temperatura < 25.0:
    cor_objeto = (0, 120, 255)  # Azul (Frio / Abaixo de 25°C)
    faixa_txt = "Faixa: Abaixo de 25 C (Frio)"
  elif 25.0 <= temperatura <= 28.0:
    cor_objeto = (46, 204, 113)  # Verde (Ideal / Entre 25°C e 28°C)
    faixa_txt = "Faixa: 25 C - 28 C (Ideal)"
  else:
    cor_objeto = (231, 76, 60)  # Vermelho (Quente / Acima de 28°C - Cooler Ligado)
    faixa_txt = "Faixa: Acima de 28 C (Quente / Alerta)"

  # Desenha um Cubo / Bloco central dinâmico no ecrã
  tamanho = 180
  x_pos = (LARGURA - tamanho) // 2
  y_pos = 110
  pygame.draw.rect(
      ecrã, cor_objeto, (x_pos, y_pos, tamanho, tamanho), border_radius=16
  )
  pygame.draw.rect(
      ecrã, (40, 40, 40), (x_pos, y_pos, tamanho, tamanho), 4, border_radius=16
  )

  # Textos informativos na interface gráfica
  titulo = fonte.render("Monitoramento de Temperatura - UNASP", True, (40, 40, 40))
  txt_temp = fonte.render(f"Temperatura: {temperatura:.2f} C", True, (40, 40, 40))
  txt_status = fonte.render(f"Cooler: {status_cooler}", True, (40, 40, 40))
  txt_faixa = fonte_pequena.render(faixa_txt, True, (90, 90, 90))

  ecrã.blit(titulo, (LARGURA // 2 - titulo.get_width() // 2, 30))
  ecrã.blit(txt_temp, (LARGURA // 2 - txt_temp.get_width() // 2, 330))
  ecrã.blit(txt_status, (LARGURA // 2 - txt_status.get_width() // 2, 370))
  ecrã.blit(txt_faixa, (LARGURA // 2 - txt_faixa.get_width() // 2, 420))

  pygame.display.flip()
  clock.tick(30)

pygame.quit()
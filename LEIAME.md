# Como Executar o ThermoHouse Dashboard no seu PC

Este projeto é um painel web industrial para monitoramento térmico do ESP32 com suporte a conexão em tempo real e modo de simulação para apresentações.

---

## ⚡ Solução para o erro "'tsx' não é reconhecido como um comando"

Se você tentou rodar `tsx` e o Windows informou que não reconheceu o comando, isso acontece porque:
1. O `tsx` fica dentro da pasta `node_modules\.bin` e não no PATH global do Windows.
2. Para resolver, basta rodar com **`node server.js`** ou **`npx tsx server.ts`**, ou simplesmente dar dois cliques em **`iniciar_dashboard.bat`** (ele agora foi atualizado para usar o Node.js nativo diretamente!).

---

## 1. Como Rodar com 1 Clique (Windows - Recomendado)

Na pasta do projeto, você encontrará o arquivo:
👉 **`iniciar_dashboard.bat`**

Basta dar **dois cliques** nele! Ele irá:
1. Verificar se o Node.js está instalado.
2. Baixar as dependências automaticamente (`npm install`) caso não existam.
3. Iniciar o servidor usando `node server.js` nativo (100% à prova de erros de comando).
4. Abrir o navegador automaticamente em `http://localhost:3000`.

---

## 2. Como Rodar Manualmente pelo Terminal (CMD, PowerShell ou VS Code)

Se preferir rodar pelos comandos de terminal no Windows/Mac/Linux:

1. Abra o terminal na pasta deste projeto:
   ```bash
   cd caminho/para/a/pasta/do/projeto
   ```

2. Instale as dependências (necessário apenas na primeira vez):
   ```bash
   npm install
   ```

3. Inicie o servidor com qualquer uma das opções abaixo:

   **Opção A (Mais recomendada - Nativa sem depender de tsx):**
   ```bash
   node server.js
   ```

   **Opção B (Via NPX):**
   ```bash
   npx tsx server.ts
   ```

   **Opção C (Via NPM script):**
   ```bash
   npm run dev
   ```

4. Acesse no seu navegador:
   ```
   http://localhost:3000
   ```

---

## 3. Conectando com o ESP32 Físico

1. Ligue o ESP32 e confira o IP no Monitor Serial da Arduino IDE (ex: `192.168.137.48`).
2. Se você usa o script Python de backend, execute o seu arquivo **`iniciar_backend.bat`**.
3. No painel web (`http://localhost:3000`):
   - Clique no ícone de **engrenagem (Configurações)** no canto superior direito.
   - Digite o IP do seu ESP32 (ex: `http://192.168.137.48/`).
   - Clique em **"Testar Ping"** para validar a comunicação.
   - Clique em **"Salvar Configurações"**.
   - No topo da tela, alterne para **"Modo ESP32 Real"**.

---

## 4. Modo Apresentação / Simulador (Sem ESP32)

Se você for apresentar o trabalho e o hardware não estiver ligado:
- Deixe ativado o **"Modo Simulação"**.
- Utilize os botões rápidos (**Frio <25°C**, **Ideal 25-28°C**, **Quente >28°C**) ou o **Ciclo Térmico Dinâmico** para demonstrar o gráfico, a régua e o cooler girando automaticamente!

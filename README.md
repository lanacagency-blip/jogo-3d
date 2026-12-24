# LIGHT WAR — jogo multiplayer de câmera

Protótipo funcional de laser tag virtual 1 contra 1. Cada pessoa abre o link no próprio celular ou computador, permite o uso da câmera e entra na mesma sala. Para acertar, o jogador toca/clica no vídeo do adversário. Cada acerto causa 34 de dano; o terceiro acerto elimina. O jogador renasce após 5 segundos.

## Requisitos
- Node.js 18 ou superior
- Navegador moderno
- Câmera
- HTTPS para acesso à câmera em produção (Render fornece HTTPS)

## Rodar no computador
1. Extraia o ZIP.
2. Abra um terminal na pasta `light-war`.
3. Execute `npm install`.
4. Execute `npm start`.
5. Acesse `http://localhost:3000`.

Para testar com dois aparelhos na mesma rede, use o IP local do computador. Para câmera funcionar em outro aparelho, normalmente será necessário HTTPS; publique no Render conforme abaixo.

## Publicar e gerar um link público grátis
1. Crie uma conta em https://github.com e https://render.com.
2. Crie um repositório GitHub e envie todos os arquivos desta pasta.
3. No Render, escolha **New + → Web Service** e conecte o repositório.
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Crie o serviço. O Render fornecerá um endereço HTTPS `https://...onrender.com`.
7. Abra o endereço no primeiro aparelho, crie uma sala e toque em **Copiar convite**. Envie o link ao amigo.
8. O amigo abre o convite, autoriza a câmera e entra na mesma sala.

## Como funciona
- Express serve a interface e Socket.IO sincroniza sala, vida, pontuação, eliminações e renascimento.
- WebRTC transmite vídeo diretamente entre os dois navegadores quando a conexão permite.
- Um servidor STUN público ajuda a estabelecer a conexão de vídeo.
- A câmera é usada para vídeo ao vivo; os disparos são ações virtuais feitas tocando no vídeo do adversário.

## Limitações importantes deste MVP
- Este protótipo não detecta armas, gestos ou impactos físicos pela câmera. O toque na tela registra o disparo virtual.
- Para redes restritivas, vídeo WebRTC pode precisar de um servidor TURN.
- Salas e partidas ficam em memória: reiniciar o servidor encerra as partidas.
- Não use armas reais nem faça movimentos perigosos. É um jogo de tela/laser tag virtual.
- Para um jogo público robusto, adicione autenticação, rate limiting, TURN próprio, reconexão, validação anti-trapaça e persistência.

## Estrutura
- `server.js` — servidor, salas, regras de dano e respawn
- `public/index.html` — interface
- `public/style.css` — visual
- `public/app.js` — câmera, WebRTC e controles

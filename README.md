# LIGHT WAR AR — atualização de câmera traseira

## O que mudou
- Usa preferencialmente a câmera traseira (`facingMode: environment`).
- Mostra a imagem ao vivo como fundo da arena.
- Interface HUD inspirada em jogos de laser tag em realidade aumentada: mira, blaster virtual, medidores de vida, placar e câmera do amigo.
- Mantém salas privadas de dois jogadores, vídeo WebRTC, disparo virtual, 34 de dano por acerto, eliminação no terceiro acerto e renascimento após 5 segundos.

## Atualizar o GitHub
Substitua os arquivos antigos pelos arquivos desta pasta e faça commit/push. Se o Render estiver conectado ao repositório e com Auto-Deploy ativo, ele publicará a atualização automaticamente. Caso contrário, no Render abra o serviço e escolha Manual Deploy → Deploy latest commit.

## Publicar
- Build Command: `npm install`
- Start Command: `npm start`
- Root Directory: vazio, se `package.json` e `server.js` estiverem na raiz do repositório.

## Testar
Abra a URL HTTPS do Render em dois celulares. Crie uma sala no primeiro aparelho e envie o link/código ao segundo. Autorize a câmera. Em celulares compatíveis, o navegador pedirá a câmera traseira. Se o navegador não oferecer uma câmera traseira, ele poderá usar a câmera disponível.

## Limitações honestas
Este é um protótipo de laser tag virtual: a câmera traseira mostra o ambiente, mas não detecta automaticamente o corpo do amigo, armas, drones reais ou impactos. Para registrar um acerto, toque no botão TAG; o servidor aplica 34 de dano ao adversário da sala. O vídeo do amigo aparece em uma janela pequena. WebRTC pode precisar de TURN em algumas redes.

## Segurança
Somente em espaço privado, bem iluminado e sem obstáculos. Fique parado enquanto joga. Não use armas reais, não corra nem aponte o telefone para pessoas que não estejam jogando. Este protótipo é para maiores de 18 anos.

const socket = io();
const $ = id => document.getElementById(id);
let myId = null, roomCode = null, myName = "Jogador";
let localStream = null, peer = null, remoteId = null;
let players = [], joined = false, makingOffer = false;
const rtcConfig = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

function showError(message) { $("lobbyError").textContent = message; }
function makeCode() { return Math.random().toString(36).slice(2, 8).toUpperCase(); }
function sendSignal(to, data) { socket.emit("signal", { to, data }); }

async function join(code) {
  showError("");
  myName = $("playerName").value.trim() || "Jogador";
  try {
    localStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    $("localVideo").srcObject = localStream;
  } catch (e) {
    showError("Não foi possível abrir a câmera. Autorize o acesso e use HTTPS.");
    return;
  }
  socket.emit("join-room", { code, name: myName });
}
$("joinBtn").onclick = () => join($("roomCode").value);
$("createBtn").onclick = () => {
  const code = makeCode();
  $("roomCode").value = code;
  join(code);
};
$("roomCode").addEventListener("keydown", e => { if (e.key === "Enter") join($("roomCode").value); });

socket.on("join-error", msg => { showError(msg); stopCamera(); });
socket.on("joined", ({ code, id }) => {
  roomCode = code; myId = id; joined = true;
  $("lobby").classList.add("hidden"); $("game").classList.remove("hidden");
  $("roomLabel").textContent = "SALA " + code;
  $("myNameLabel").textContent = myName;
  $("gameMessage").textContent = "Convide seu amigo para começar.";
  updateInvite();
});
socket.on("state", data => {
  players = data.players;
  const me = players.find(p => p.id === myId);
  const enemy = players.find(p => p.id !== myId);
  if (me) {
    $("myHp").textContent = me.hp + " HP";
    $("myHpBar").style.width = me.hp + "%";
    $("myScore").textContent = me.score;
    $("myStatus").textContent = me.alive ? "NA ARENA" : "ELIMINADO";
    $("shootSurface").disabled = !enemy || !me.alive || !enemy.alive;
  }
  if (enemy) {
    remoteId = enemy.id;
    $("enemyNameLabel").textContent = enemy.name;
    $("enemyHp").textContent = enemy.hp + " HP";
    $("enemyHpBar").style.width = enemy.hp + "%";
    $("theirScore").textContent = enemy.score;
    $("enemyStatus").textContent = enemy.alive ? "NA ARENA" : "ELIMINADO";
    $("remotePlaceholder").style.display = "none";
  } else {
    remoteId = null;
    $("enemyNameLabel").textContent = "Aguardando...";
    $("enemyStatus").textContent = "AGUARDANDO";
    $("remotePlaceholder").style.display = "grid";
    $("shootSurface").disabled = true;
  }
  if (data.started && me && enemy) $("gameMessage").textContent = "Partida valendo! Toque no vídeo do adversário para disparar.";
});
socket.on("peer-joined", async ({ id }) => {
  remoteId = id;
  await createPeer(true);
});
socket.on("signal", async ({ from, data }) => {
  remoteId = from;
  if (!peer) await createPeer(false);
  try {
    if (data.type === "offer") {
      await peer.setRemoteDescription(data);
      const answer = await peer.createAnswer();
      await peer.setLocalDescription(answer);
      sendSignal(from, peer.localDescription);
    } else if (data.type === "answer") {
      await peer.setRemoteDescription(data);
    } else if (data.candidate) {
      await peer.addIceCandidate(data);
    }
  } catch (err) { console.error("WebRTC signaling:", err); }
});
async function createPeer(initiator) {
  if (peer) peer.close();
  peer = new RTCPeerConnection(rtcConfig);
  localStream.getTracks().forEach(track => peer.addTrack(track, localStream));
  peer.ontrack = e => {
    $("remoteVideo").srcObject = e.streams[0];
    $("remotePlaceholder").style.display = "none";
  };
  peer.onicecandidate = e => { if (e.candidate && remoteId) sendSignal(remoteId, e.candidate); };
  if (initiator) {
    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);
    sendSignal(remoteId, peer.localDescription);
  }
}
socket.on("peer-left", () => {
  if (peer) { peer.close(); peer = null; }
  $("remoteVideo").srcObject = null;
  $("remotePlaceholder").style.display = "grid";
  $("gameMessage").textContent = "Seu amigo saiu. Compartilhe o código para outra partida.";
});
$("shootSurface").onclick = () => {
  if (!remoteId || $("shootSurface").disabled) return;
  socket.emit("shoot", { targetId: remoteId });
  $("gameMessage").textContent = "DISPARO VIRTUAL!";
  setTimeout(() => { if (joined) $("gameMessage").textContent = "Toque no vídeo do adversário para disparar."; }, 700);
};
socket.on("hit", ({ victimId, hp }) => {
  if (victimId === myId) showFlash("ATINGIDO!", false, 450);
});
socket.on("elimination", ({ victimId, killerId, victimName, killerName }) => {
  if (victimId === myId) {
    $("gameMessage").textContent = "Você foi eliminado! Voltando em 5 segundos...";
    showFlash("VOCÊ MORREU", false, 1800);
  } else if (killerId === myId) {
    $("gameMessage").textContent = "Você eliminou " + victimName + "!";
    showFlash("ELIMINADO!", true, 1400);
  }
});
socket.on("respawn", ({ playerId }) => {
  if (playerId === myId) $("gameMessage").textContent = "Você voltou à arena. Boa sorte!";
});
function showFlash(text, win, duration) {
  const el = $("flash");
  el.textContent = text; el.classList.remove("hidden", "win");
  if (win) el.classList.add("win");
  setTimeout(() => el.classList.add("hidden"), duration);
}
function updateInvite() {
  const url = new URL(location.href);
  url.searchParams.set("room", roomCode);
  $("shareBtn").dataset.url = url.toString();
}
$("shareBtn").onclick = async () => {
  const url = $("shareBtn").dataset.url || location.href;
  try { await navigator.clipboard.writeText(url); $("shareBtn").textContent = "LINK COPIADO!"; }
  catch { prompt("Copie este convite:", url); }
};
function stopCamera() {
  if (localStream) localStream.getTracks().forEach(t => t.stop());
  localStream = null;
}
function leave() {
  joined = false;
  if (peer) peer.close();
  peer = null;
  stopCamera();
  socket.disconnect();
  location.href = location.pathname;
}
$("leaveBtn").onclick = leave;
window.addEventListener("beforeunload", stopCamera);
const inviteRoom = new URLSearchParams(location.search).get("room");
if (inviteRoom) $("roomCode").value = inviteRoom.toUpperCase();
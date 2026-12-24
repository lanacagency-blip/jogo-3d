const socket = io();
const $ = id => document.getElementById(id);
let myId=null, roomCode=null, myName="Jogador", localStream=null, peer=null, remoteId=null, joined=false;
const rtcConfig={iceServers:[{urls:"stun:stun.l.google.com:19302"}]};
function error(t){$("lobbyError").textContent=t}
function newCode(){return Math.random().toString(36).slice(2,6).toUpperCase()}
async function join(code){
  error(""); myName=$("playerName").value.trim()||"Jogador";
  if(!navigator.mediaDevices?.getUserMedia){error("Abra o jogo por HTTPS para liberar a câmera traseira.");return}
  try{
    // Prefer the rear/environment camera on phones. Fall back only if the device has no rear camera.
    try{
      localStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{exact:"environment"},width:{ideal:1280},height:{ideal:720}},audio:false});
    }catch(firstError){
      localStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment",width:{ideal:1280},height:{ideal:720}},audio:false});
    }
    $("localVideo").srcObject=localStream;
    await $("localVideo").play().catch(()=>{});
    socket.emit("join-room",{code,name:myName});
  }catch(e){error("Não foi possível abrir a câmera. Autorize o acesso à câmera traseira nas configurações do navegador.");stopCamera()}
}
$("joinBtn").onclick=()=>join($("roomCode").value);
$("createBtn").onclick=()=>{$("roomCode").value=newCode();join($("roomCode").value)};
$("roomCode").addEventListener("keydown",e=>{if(e.key==="Enter")join($("roomCode").value)});
socket.on("join-error",m=>{error(m);stopCamera()});
socket.on("joined",({code,id})=>{
  myId=id;roomCode=code;joined=true;$("lobby").classList.add("hidden");$("game").classList.remove("hidden");
  $("roomLabel").textContent="SALA "+code;updateInvite();$("gameMessage").textContent="Convide seu amigo. A câmera traseira está ativa.";
});
socket.on("state",({players,started})=>{
  const me=players.find(p=>p.id===myId), enemy=players.find(p=>p.id!==myId);
  if(me){$("myHp").textContent=me.hp;$("myHpBar").style.height=me.hp+"%";$("myScore").textContent=me.score}
  if(enemy){
    remoteId=enemy.id;$("enemyHp").textContent=enemy.hp;$("enemyHpBar").style.height=enemy.hp+"%";$("theirScore").textContent=enemy.score;
    $("remoteWait").style.display="none";
  }else{remoteId=null;$("enemyHp").textContent="--";$("remoteWait").style.display="grid"}
  $("fireBtn").disabled=!(me&&enemy&&me.alive&&enemy.alive);
  if(started&&me&&enemy)$("gameMessage").textContent="Partida iniciada! Mire com a câmera e toque em TAG para marcar.";
});
socket.on("peer-joined",async({id})=>{remoteId=id;await createPeer(true)});
socket.on("signal",async({from,data})=>{
  remoteId=from;if(!peer)await createPeer(false);
  try{
    if(data.type==="offer"){await peer.setRemoteDescription(data);const answer=await peer.createAnswer();await peer.setLocalDescription(answer);sendSignal(from,peer.localDescription)}
    else if(data.type==="answer")await peer.setRemoteDescription(data);
    else if(data.candidate)await peer.addIceCandidate(data);
  }catch(e){console.warn("WebRTC",e)}
});
function sendSignal(to,data){socket.emit("signal",{to,data})}
async function createPeer(initiator){
  if(peer)peer.close();peer=new RTCPeerConnection(rtcConfig);
  localStream.getTracks().forEach(t=>peer.addTrack(t,localStream));
  peer.ontrack=e=>{$("remoteVideo").srcObject=e.streams[0];$("remoteWait").style.display="none"};
  peer.onicecandidate=e=>{if(e.candidate&&remoteId)sendSignal(remoteId,e.candidate)};
  if(initiator){const offer=await peer.createOffer();await peer.setLocalDescription(offer);sendSignal(remoteId,peer.localDescription)}
}
$("fireBtn").onclick=()=>{
  if(!remoteId||$("fireBtn").disabled)return;
  socket.emit("shoot",{targetId:remoteId});
  $("gameMessage").textContent="TAG! Disparo virtual enviado.";
  $("fireBtn").classList.add("firing");setTimeout(()=>$("fireBtn").classList.remove("firing"),180);
};
socket.on("shot-fired",({shooterId})=>{if(shooterId!==myId){$("game").classList.add("hit-shake");setTimeout(()=>$("game").classList.remove("hit-shake"),180)}});
socket.on("hit",({victimId,hp})=>{if(victimId===myId){flash("VOCÊ FOI ATINGIDO",false,700);$("gameMessage").textContent="Você recebeu um acerto! Vida: "+hp+"."}});
socket.on("elimination",({victimId,killerId,victimName})=>{
  if(victimId===myId){flash("VOCÊ FOI ELIMINADO",false,1900);$("gameMessage").textContent="Você foi eliminado. Retorno em 5 segundos."}
  else if(killerId===myId){flash("TAG CONFIRMADO!",true,1400);$("gameMessage").textContent=victimName+" foi eliminado!"}
});
socket.on("respawn",({playerId})=>{if(playerId===myId){flash("VOCÊ VOLTOU!",true,1000);$("gameMessage").textContent="Você voltou à partida!"}});
socket.on("peer-left",()=>{if(peer){peer.close();peer=null}$("remoteVideo").srcObject=null;$("remoteWait").style.display="grid";$("gameMessage").textContent="Seu amigo saiu da sala."});
function flash(t,win,d){const el=$("flash");el.textContent=t;el.classList.remove("hidden","win");if(win)el.classList.add("win");setTimeout(()=>el.classList.add("hidden"),d)}
function updateInvite(){const u=new URL(location.href);u.searchParams.set("room",roomCode);$("shareBtn").dataset.url=u.toString()}
$("shareBtn").onclick=async()=>{const u=$("shareBtn").dataset.url||location.href;try{await navigator.clipboard.writeText(u);$("shareBtn").textContent="LINK COPIADO!"}catch{prompt("Copie o convite:",u)}};
$("pauseBtn").onclick=()=>{$("pausePanel").classList.remove("hidden");$("pauseText").textContent="Sala "+roomCode+" • compartilhe o convite com seu amigo."};
$("resumeBtn").onclick=()=>$("pausePanel").classList.add("hidden");
$("reloadBtn").onclick=()=>{$("gameMessage").textContent="A energia virtual está carregada."};
function stopCamera(){if(localStream){localStream.getTracks().forEach(t=>t.stop());localStream=null}}
$("leaveBtn").onclick=()=>{joined=false;if(peer)peer.close();stopCamera();socket.disconnect();location.href=location.pathname};
$("localVideo").addEventListener("click",()=>{});window.addEventListener("beforeunload",stopCamera);
const invite=new URLSearchParams(location.search).get("room");if(invite)$("roomCode").value=invite.toUpperCase();
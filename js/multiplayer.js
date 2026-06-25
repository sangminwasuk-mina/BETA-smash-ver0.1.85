let currentRoomId = null;
let isHost = false;
let roomUnsubscribe = null;
let roomsListInterval = null; // onSnapshot 대신 주기적 갱신용 타이머

// WebRTC Variables
let peerConnection = null;
let dataChannel = null;
let isWebRTCConnected = false;
let gameSessionStarted = false; // 게임 세션 중복 시작 방지
let callerCandidatesUnsubscribe = null;
let calleeCandidatesUnsubscribe = null;

const rtcConfig = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        {
            urls: "turn:openrelay.metered.ca:80",
            username: "openrelayproject",
            credential: "openrelayproject"
        },
        {
            urls: "turn:openrelay.metered.ca:443",
            username: "openrelayproject",
            credential: "openrelayproject"
        },
        {
            urls: "turn:openrelay.metered.ca:443?transport=tcp",
            username: "openrelayproject",
            credential: "openrelayproject"
        }
    ]
};

// ============================================
// 로비 및 방 관리
// ============================================

window.openMultiplayerLobby = function(btn) {
    if (!window.currentUserData) {
        alert("멀티플레이를 하려면 로그인이 필요합니다.");
        openAccountMenu();
        return;
    }
    
    if(btn) {
        btn.style.transform = 'scale(0.9)';
        setTimeout(() => btn.style.transform = '', 100);
    }
    document.getElementById('main-menu').classList.add('hidden');
    document.getElementById('multi-lobby-overlay').classList.remove('hidden');
    
    refreshRoomList();
    // 10초마다 자동 갱신 (onSnapshot 대신 → 읽기 횟수 90% 절감)
    if (roomsListInterval) clearInterval(roomsListInterval);
    roomsListInterval = setInterval(refreshRoomList, 10000);
};

window.closeMultiplayerLobby = function() {
    if (roomsListInterval) clearInterval(roomsListInterval);
    document.getElementById('multi-lobby-overlay').classList.add('hidden');
    document.getElementById('main-menu').classList.remove('hidden');
};

window.refreshRoomList = async function() {
    const container = document.getElementById('room-list-container');
    container.innerHTML = '<div style="color:#bdc3c7; text-align:center; padding:20px;">불러오는 중...</div>';
    
    try {
        // Supabase DB 쿼리
        const { data: snapshot, error } = await window.supabaseClient
            .from('rooms')
            .select('*')
            .in('status', ['waiting', 'playing']);
            
        if (error) throw error;
        
        container.innerHTML = '';
        let count = 0;
        
        snapshot.forEach((data) => {
            if (data.status === 'waiting' || data.status === 'playing') {
                count++;
                const isFull = data.players && data.players.length >= 2;
                const lockIcon = data.password ? '🔒' : '🔓';
                const statusText = data.status === 'playing' ? '<span style="color:#e74c3c">게임 중</span>' : 
                                   (isFull ? '<span style="color:#e74c3c">가득 참</span>' : '<span style="color:#2ecc71">대기 중</span>');
                
                const btnHtml = `
                    <div style="background:rgba(255,255,255,0.05); border:1px solid #7f8c8d; border-radius:5px; padding:15px; display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <div style="font-size:20px; font-weight:bold; color:white; margin-bottom:5px;">
                                ${lockIcon} ${data.name}
                            </div>
                            <div style="font-size:14px; color:#bdc3c7;">
                                방장: ${data.hostName} | 인원: ${data.players ? data.players.length : 0}/2 | 상태: ${statusText}
                            </div>
                        </div>
                        <button class="menu-btn" onclick="openJoinRoomModal('${data.id}', ${data.password ? 'true' : 'false'})" 
                            style="font-size:16px; padding:8px 20px; width:auto; min-width:auto; border-color:${isFull || data.status==='playing' ? '#7f8c8d' : '#3498db'}; ${isFull || data.status==='playing' ? 'pointer-events:none; opacity:0.5;' : ''}">
                            입장하기
                        </button>
                    </div>
                `;
                container.innerHTML += btnHtml;
            }
        });
        
        if (count === 0) {
            container.innerHTML = '<div style="color:#bdc3c7; text-align:center; padding:20px;">현재 생성된 방이 없습니다.</div>';
        }
    } catch(error) {
        console.error("방 목록 로드 실패:", error);
        container.innerHTML = '<div style="color:#e74c3c; text-align:center; padding:20px;">방 목록을 불러오지 못했습니다.</div>';
    }
};

window.openCreateRoomModal = function() {
    document.getElementById('create-room-name').value = `${window.currentUserData.nickname}의 방`;
    document.getElementById('create-room-pw').value = '';
    document.getElementById('create-room-overlay').classList.remove('hidden');
};

window.handleCreateRoom = async function() {
    const name = document.getElementById('create-room-name').value.trim();
    const pw = document.getElementById('create-room-pw').value;
    
    if (!name || !pw) {
        alert("방 제목과 비밀번호를 모두 입력해주세요.");
        return;
    }
    
    try {
        const { data: newRoom, error } = await window.supabaseClient
            .from('rooms')
            .insert([{
                name: name,
                password: pw,
                host_id: window.currentUserData.id,
                host_name: window.currentUserData.nickname,
                players: [window.currentUserData.id],
                status: 'waiting',
                p1Ready: false,
                p2Ready: false,
                p1Char: null,
                p2Char: null,
                p1Name: window.currentUserData.nickname,
                p2Name: null
            }])
            .select()
            .single();
            
        if (error) throw error;
        
        document.getElementById('create-room-overlay').classList.add('hidden');
        joinRoomInternal(newRoom.id, true);
    } catch(e) {
        console.error(e);
        alert("방 생성 실패: " + e.message);
    }
};

window.openJoinRoomModal = function(roomId, hasPassword) {
    if (!hasPassword) {
        joinRoomInternal(roomId, false, "");
        return;
    }
    document.getElementById('join-room-id').value = roomId;
    document.getElementById('join-room-pw').value = '';
    document.getElementById('room-pw-overlay').classList.remove('hidden');
};

window.handleJoinRoom = async function() {
    const roomId = document.getElementById('join-room-id').value;
    const pw = document.getElementById('join-room-pw').value;
    if (!pw) { alert("비밀번호를 입력해주세요."); return; }
    document.getElementById('room-pw-overlay').classList.add('hidden');
    joinRoomInternal(roomId, false, pw);
};

async function joinRoomInternal(roomId, isCreatingHost, password = "") {
    try {
        if (!isCreatingHost) {
            const { data, error } = await window.supabaseClient
                .from('rooms')
                .select('*')
                .eq('id', roomId)
                .single();
                
            if (error || !data) {
                alert("방이 존재하지 않습니다.");
                return;
            }
            if (data.password && data.password !== password) {
                alert("비밀번호가 틀렸습니다.");
                return;
            }
            if (data.players && data.players.length >= 2) {
                alert("방이 가득 찼습니다.");
                return;
            }
            
            const newPlayers = [...data.players, window.currentUserData.id];
            const { error: updateError } = await window.supabaseClient
                .from('rooms')
                .update({
                    players: newPlayers,
                    p2Name: window.currentUserData.nickname
                })
                .eq('id', roomId);
                
            if (updateError) throw updateError;
        }
        
        currentRoomId = roomId;
        isHost = isCreatingHost;
        
        goToMultiplayerCharSelect();
    } catch(e) {
        alert("방 접속 에러: " + e.message);
    }
}

function goToMultiplayerCharSelect() {
    document.getElementById('multi-lobby-overlay').classList.add('hidden');
    currentMode = 'multiplayer';
    const label = document.getElementById('char-select-mode-label');
    label.textContent = '멀티 플레이 - ' + (isHost ? '방장' : '참가자');
    label.style.color = '#3498db';
    
    const cpuBlock = document.getElementById('cpu-select-block');
    if (cpuBlock) cpuBlock.style.display = 'none';
    
    document.getElementById('char-select-screen').classList.remove('hidden');
}

window.confirmCharacterSelection = async function(btn) {
    if (!selectedCharId) {
        alert("캐릭터를 선택해주세요!");
        return;
    }
    
    if(btn) {
        btn.style.transform = 'scale(0.9)';
        setTimeout(() => btn.style.transform = '', 100);
    }
    
    try {
        if (isHost) {
            await window.supabaseClient.from('rooms').update({ p1Char: selectedCharId, p1Ready: true }).eq('id', currentRoomId);
            window.p1CharId = selectedCharId;
        } else {
            await window.supabaseClient.from('rooms').update({ p2Char: selectedCharId, p2Ready: true }).eq('id', currentRoomId);
            window.p2CharId = selectedCharId;
        }
        
        document.getElementById('char-select-screen').classList.add('hidden');
        document.getElementById('multi-waiting-room').classList.remove('hidden');
        
        startWaitingRoomListener();
        
    } catch(e) {
        console.error(e);
        alert("캐릭터 확정 실패: " + e.message);
    }
};

function startWaitingRoomListener() {
    if (roomUnsubscribe) roomUnsubscribe();
    
    // 최초 1회 로드
    window.supabaseClient.from('rooms').select('*').eq('id', currentRoomId).single().then(({data}) => {
        if (data) updateWaitingRoomUI(data);
    });

    // Supabase Realtime 구독 (채널 이름에 방 ID 포함 → 방 간 간섭 방지)
    const roomChannel = window.supabaseClient.channel('waiting-room-' + currentRoomId)
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rooms', filter: 'id=eq.' + currentRoomId }, payload => {
            updateWaitingRoomUI(payload.new);
        })
        .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'rooms', filter: 'id=eq.' + currentRoomId }, () => {
            alert("방장이 방을 폭파했습니다.");
            leaveMultiplayerRoom();
        })
        .subscribe();
        
    roomUnsubscribe = () => { window.supabaseClient.removeChannel(roomChannel); };
}

async function updateWaitingRoomUI(data) {
        
        // P1/P2 CharId 기록 (게임 시작 시 사용)
        if (data.p1Char) window.p1CharId = data.p1Char;
        if (data.p2Char) window.p2CharId = data.p2Char;
        
        const myCharId = isHost ? data.p1Char : data.p2Char;
        const myName = isHost ? data.p1Name : data.p2Name;
        
        if (myCharId && CHAR_COMPENDIUM[myCharId]) {
            document.getElementById('waiting-my-char').innerHTML = `<div style="width:100px; height:100px;">${CHAR_COMPENDIUM[myCharId].svgIcon}</div>`;
        }
        document.getElementById('waiting-my-name').textContent = myName || '알 수 없음';
        
        const oppName = isHost ? data.p2Name : data.p1Name;
        const oppReady = isHost ? data.p2Ready : data.p1Ready;
        
        const oppCharEl = document.getElementById('waiting-opp-char');
        const oppNameEl = document.getElementById('waiting-opp-name');
        const oppStatusEl = document.getElementById('waiting-opp-status');
        
        if (oppName) {
            oppNameEl.textContent = '??? (비공개)';
            if (oppReady) {
                oppCharEl.innerHTML = `<span style="font-size:80px;">✅</span>`;
                oppStatusEl.textContent = "준비 완료!";
                oppStatusEl.style.color = "#2ecc71";
            } else {
                oppCharEl.innerHTML = `<span style="font-size:80px;">⏳</span>`;
                oppStatusEl.textContent = "캐릭터 고르는 중...";
                oppStatusEl.style.color = "#f39c12";
            }
        } else {
            oppCharEl.innerHTML = '?';
            oppNameEl.textContent = '비공개';
            oppStatusEl.textContent = "접속 대기 중...";
            oppStatusEl.style.color = "#95a5a6";
        }
        
        if (isHost && data.p1Ready && data.p2Ready && data.status !== 'playing') {
            document.getElementById('btn-start-multi').style.display = 'block';
            document.getElementById('waiting-room-message').textContent = '상대방이 준비를 마쳤습니다! 게임을 시작하세요.';
        } else if (!isHost && data.p1Ready && data.p2Ready && data.status !== 'playing') {
            document.getElementById('waiting-room-message').textContent = '방장이 게임을 시작하기를 기다리는 중...';
        }
        
        // 게임 세션 시작 트리거
        // !peerConnection → !gameSessionStarted 로 수정 (WebRTC 변수 대신 게임 시작 여부로 판단)
        if (data.status === 'playing' && !gameSessionStarted) {
            document.getElementById('btn-start-multi').style.display = 'none';
            document.getElementById('waiting-room-message').textContent = '서버 연결 중... 잠시만 기다려주세요.';
            initWebRTC();
        }
}

window.startMultiplayerGame = async function() {
    if (!isHost || !currentRoomId) return;
    try {
        await window.supabaseClient.from('rooms').update({ status: 'playing' }).eq('id', currentRoomId);
    } catch(e) {
        console.error(e);
        alert("게임 시작 실패: " + e.message);
    }
};

window.leaveMultiplayerRoom = async function() {
    if (roomUnsubscribe) { roomUnsubscribe(); roomUnsubscribe = null; }
    if (signalChannel) { window.supabaseClient.removeChannel(signalChannel); signalChannel = null; }
    
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }
    if (dataChannel) {
        dataChannel.close();
        dataChannel = null;
    }
    isWebRTCConnected = false;
    
    if (currentRoomId) {
        try {
            if (isHost) {
                await window.supabaseClient.from('rooms').delete().eq('id', currentRoomId);
            } else {
                const { data } = await window.supabaseClient.from('rooms').select('*').eq('id', currentRoomId).single();
                if (data && data.players) {
                    const newPlayers = data.players.filter(uid => uid !== window.currentUserData.id);
                    await window.supabaseClient.from('rooms').update({
                        players: newPlayers, p2Name: null, p2Char: null, p2Ready: false
                    }).eq('id', currentRoomId);
                }
            }
        } catch(e) { console.error("방 나가기 오류:", e); }
    }
    
    currentRoomId = null;
    isHost = false;
    gameSessionStarted = false; // 플래그 초기화
    currentMode = 'vscpu'; // 솔로 플레이로 복귀
    window.p1CharId = null;
    window.p2CharId = null;
    
    document.getElementById('btn-start-multi').style.display = 'none';
    document.getElementById('multi-waiting-room').classList.add('hidden');
    document.getElementById('char-select-screen').classList.add('hidden');
    document.getElementById('multi-lobby-overlay').classList.remove('hidden');
    
    refreshRoomList();
};

// ============================================
// WebRTC 통신 로직
// ============================================

let gameChannel = null;
let isGameChannelConnected = false;

async function initWebRTC() {
    // WebRTC(P2P) 방화벽 차단 문제를 원천 해결하기 위해
    // Supabase의 초고속 WebSocket Broadcast를 게임 데이터 통신망으로 바로 사용합니다.
    
    if (gameChannel) {
        window.supabaseClient.removeChannel(gameChannel);
    }
    
    gameChannel = window.supabaseClient.channel('game-' + currentRoomId);
    
    // 게임 데이터 수신 대기
    gameChannel.on('broadcast', { event: 'gameData' }, ({ payload }) => {
        if (payload.sender === window.currentUserData.id) return;
        handleNetworkMessage(payload.data);
    });

    // 채널 접속 성공 시 바로 게임 시작
    gameChannel.subscribe((status) => {
        if (status === 'SUBSCRIBED') {
            isGameChannelConnected = true;
            isWebRTCConnected = true; // 메인 게임 루프 호환성 유지
            
            document.getElementById('waiting-room-message').textContent = '서버 연결 완료! 게임을 시작합니다...';
            
            if (!gameSessionStarted) {
                gameSessionStarted = true;
                setTimeout(() => {
                    if (window.startMultiplayerGameSession) window.startMultiplayerGameSession();
                }, 500);
            }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
            isGameChannelConnected = false;
            isWebRTCConnected = false;
            alert("게임 서버 통신망에 연결하지 못했습니다.");
            leaveMultiplayerRoom();
        }
    });
}

let lastNetworkSendTime = 0;

// 네트워크 메시지 발송 헬퍼 (Host -> Guest, Guest -> Host)
window.sendNetworkMessage = function(data) {
    const now = Date.now();
    let isUrgent = false;

    // 참가자(Guest)가 키를 방금 눌렀을 때는 무조건 즉시 발송 (입력 씹힘 방지)
    if (data.type === 'input' && data.justPressed) {
        for (const key in data.justPressed) {
            if (data.justPressed[key]) {
                isUrgent = true;
                break;
            }
        }
    }

    // 급한 입력(새로 누른 키)이 아니면서, 이전 발송 후 40ms(초당 25회 제한)가 지나지 않았다면 서버 폭주 방지를 위해 무시 (429 에러 방지)
    if (!isUrgent && now - lastNetworkSendTime < 40) {
        return;
    }

    if (isGameChannelConnected && gameChannel) {
        lastNetworkSendTime = now;
        gameChannel.send({
            type: 'broadcast',
            event: 'gameData',
            payload: { sender: window.currentUserData.id, data: JSON.stringify(data) }
        });
    }
};

function handleNetworkMessage(rawData) {
    try {
        const msg = JSON.parse(rawData);
        if (isHost && msg.type === 'input') {
            // 방장은 참가자(P2)의 키보드 입력을 받아온다
            window.p2NetworkKeys = msg.keys;
            window.p2NetworkJustPressed = msg.justPressed;
        } else if (!isHost && msg.type === 'sync') {
            // 참가자는 방장으로부터 물리 좌표, 상태, 공격 이펙트 등을 받아 화면을 업데이트한다
            const players = window.getMultiPlayers ? window.getMultiPlayers() : null;
            if (players && msg.state) {
                // 공통 상태 적용 함수
                const applyGameState = (player, s) => {
                    if (!player || !s) return;
                    // 게임 판정 상태 (항상 방장 권위)
                    player.state = s.state; player.stateTimer = s.stateTimer;
                    player.facing = s.facing;
                    player.damagePct = s.damagePct; player.stocks = s.stocks;
                    player.isInvincible = s.isInvincible;
                    player.invincibleTimer = s.invincibleTimer;
                    player.currentAttack = s.currentAttack;
                    player._currentAttackKey = s._currentAttackKey;
                    player.currentAttackIndex = s.currentAttackIndex;
                    player.isChargingFludd = s.isChargingFludd;
                    player.fluddCharge = s.fluddCharge;
                    player.isAttacking = s.isAttacking;
                    player.attackPhase = s.attackPhase;
                    player.attackPhaseTime = s.attackPhaseTime;
                    player.isChargingSmash = s.isChargingSmash;
                    player.smashChargeTimer = s.smashChargeTimer;
                    if (s.attackData) {
                        player.attackData = player.attackData || {};
                        player.attackData.startup = s.attackData.startup;
                        player.attackData.active = s.attackData.active;
                        player.attackData.endlag = s.attackData.endlag;
                        player.attackData.color = s.attackData.color;
                    } else {
                        if (!s.isAttacking) player.activeHitbox = null;
                    }
                    player.activeHitbox = s.activeHitbox;
                };

                // p1 (방장 캐릭터): 위치 + 모든 상태 직접 적용 (완전 권위)
                if (players.p1 && msg.state.p1) {
                    const s = msg.state.p1;
                    players.p1.x = s.x; players.p1.y = s.y;
                    players.p1.vx = s.vx; players.p1.vy = s.vy;
                    applyGameState(players.p1, s);
                }

                // p2 (게스트 자신): 위치는 lerp 보간, 게임 상태는 방장 권위
                // 클라이언트 예측으로 이미 로컬에서 움직였기 때문에 부드럽게 보정
                if (players.p2 && msg.state.p2) {
                    const s = msg.state.p2;
                    const dx = s.x - players.p2.x;
                    const dy = s.y - players.p2.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist > 150) {
                        // 차이가 너무 크면 즉시 스냅 (텔레포트 수준)
                        players.p2.x = s.x; players.p2.y = s.y;
                    } else if (dist > 8) {
                        // 부드럽게 보간 (25%씩 접근)
                        players.p2.x += dx * 0.25;
                        players.p2.y += dy * 0.25;
                    }
                    // 속도 벡터는 서버 권위 (물리 발산 방지)
                    players.p2.vx = s.vx; players.p2.vy = s.vy;
                    applyGameState(players.p2, s);
                }
            }
        }
    } catch(e) {}
}




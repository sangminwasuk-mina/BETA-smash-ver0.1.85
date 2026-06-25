async function handleLogin() {
    const e = document.getElementById('login-email').value;
    const p = document.getElementById('login-pw').value;
    if(!e || !p) return alert("이메일과 비밀번호를 입력해주세요.");
    const ok = await window.doLogin(e, p);
    if(ok) {
        document.getElementById('auth-overlay').classList.add('hidden');
        document.getElementById('login-email').value = '';
        document.getElementById('login-pw').value = '';
    }
}
async function handleRegister() {
    const e = document.getElementById('reg-email').value;
    const p = document.getElementById('reg-pw').value;
    const n = document.getElementById('reg-nickname').value;
    if(!e || !p || !n) return alert("모든 항목을 입력해주세요.");
    if(p.length < 6) return alert("비밀번호는 6자리 이상이어야 합니다.");
    const ok = await window.doRegister(e, p, n);
    if(ok) {
        document.getElementById('register-overlay').classList.add('hidden');
        document.getElementById('reg-email').value = '';
        document.getElementById('reg-pw').value = '';
        document.getElementById('reg-nickname').value = '';
    }
}
async function handleLogout() {
    await window.doLogout();
    document.getElementById('profile-overlay').classList.add('hidden');
}
function openAccountMenu() {
    if(window.currentUserData) {
        document.getElementById('profile-nickname').innerText = window.currentUserData.nickname;
        document.getElementById('profile-email').innerText = window.currentUserData.email;
        
        const adminContainer = document.getElementById('admin-buttons-container');
        if (window.currentUserData.email === 'sangminwasuk@gmail.com') {
            adminContainer.style.display = 'flex';
        } else {
            adminContainer.style.display = 'none';
        }

        document.getElementById('profile-overlay').classList.remove('hidden');
    } else {
        document.getElementById('auth-overlay').classList.remove('hidden');
    }
}

// ===== 愿由ъ옄 계정 珥앷큵 愿由?濡쒖쭅 =====
let currentAdminTarget = null;
async function openAdminScreen() {
    document.getElementById('profile-overlay').classList.add('hidden');
    document.getElementById('admin-users-overlay').classList.remove('hidden');
    await renderAdminUsers();
}

async function renderAdminUsers() {
    const listDiv = document.getElementById('admin-users-list');
    listDiv.innerHTML = '<div style="color:white; font-size:20px;">유저 목록 불러오는 중...</div>';
    
    try {
        const { data: users, error } = await window.supabaseClient.from('users').select('*');
        if (error) throw error;
        
        listDiv.innerHTML = '';
        users.forEach((data) => {
            const id = data.id;
            const isBanned = data.banned === true;
            
            const card = document.createElement('div');
            card.style.cssText = `
                background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);
                border-radius: 8px; padding: 15px; margin-bottom: 10px;
                display: flex; justify-content: space-between; align-items: center;
                cursor: pointer; transition: background 0.2s;
            `;
            if (isBanned) card.style.border = "2px solid #e74c3c";
            
            card.onmouseover = () => card.style.background = 'rgba(255,255,255,0.2)';
            card.onmouseout = () => card.style.background = 'rgba(255,255,255,0.1)';
            card.onclick = () => openAdminAction(id, data);
            
            card.innerHTML = `
                <div>
                    <div style="font-size:20px; font-weight:bold; color:${isBanned ? '#e74c3c' : '#f1c40f'};">
                        ${data.nickname} ${isBanned ? '(정지됨)' : ''}
                    </div>
                    <div style="font-size:14px; color:#bdc3c7;">${data.email}</div>
                </div>
                <div style="font-size:24px; color:rgba(255,255,255,0.5);">등급</div>
            `;
            listDiv.appendChild(card);
        });
    } catch (e) {
        listDiv.innerHTML = `<div style="color:#e74c3c;">오류 발생: ${e.message}</div>`;
    }
}

function openAdminAction(id, data) {
    currentAdminTarget = { id, data };
    const isBanned = data.banned === true;
    
    document.getElementById('admin-users-overlay').classList.add('hidden');
    document.getElementById('admin-action-overlay').classList.remove('hidden');
    
    document.getElementById('admin-target-info').innerText = `${data.nickname} (${data.email})`;
    
    const banBtn = document.getElementById('admin-ban-btn');
    if (isBanned) {
        banBtn.innerText = "정지 해제";
        banBtn.style.background = "#2ecc71"; // 초록
    } else {
        banBtn.innerText = "계정 임시 정지";
        banBtn.style.background = "#e74c3c"; // 빨강
    }
}

async function adminResetStats() {
    if (!currentAdminTarget) return;
    if (!confirm(`${currentAdminTarget.data.nickname} 유저의 기록을 정말 초기화하시겠습니까?`)) return;
    
    try {
        const { error } = await window.supabaseClient.from('users').update({ wins: 0, losses: 0, play_time: 0 }).eq('id', currentAdminTarget.id);
        if (error) throw error;
        alert("기록이 초기화되었습니다.");
        
        if (currentAdminTarget.id === window.currentUserData.uid) {
            window.currentUserData.stats = zeroStats;
        }
        
    } catch (e) {
        alert("초기화 실패: " + e.message);
    }
}

async function adminToggleBan() {
    if (!currentAdminTarget) return;
    const isBanned = currentAdminTarget.data.banned === true;
    const actionText = isBanned ? "정지를 해제" : "임시 정지";
    
    if (!confirm(`${currentAdminTarget.data.nickname} 유저를 정말 ${actionText}하시겠습니까?`)) return;
    
    try {
        const { error } = await window.supabaseClient.from('users').update({ banned: !isBanned }).eq('id', currentAdminTarget.id);
        if (error) throw error;
        alert(`계정 ${actionText} 泥섎━媛 ?꾨즺?섏뿀?듬땲??`);
        
        document.getElementById('admin-action-overlay').classList.add('hidden');
        document.getElementById('admin-users-overlay').classList.remove('hidden');
        await renderAdminUsers();
        
    } catch (e) {
        alert("처리 실패: " + e.message);
    }
}

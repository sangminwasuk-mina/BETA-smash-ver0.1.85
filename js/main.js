// ?占?占??占쎌떆占?以묎퀎 ?占쎌뒪?좏깮?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?

let currentAiDialogue = "";
let aiDialogueTimer = 0;

function setAiDialogue(type) {
    if (!SHOW_AI_DIALOGUE) return;
    const list = AI_DIALOGUES[type];
    if (list) {
        if (aiDialogueTimer > 1.0 && (type === 'hit_light' || type === 'idle')) return;
        currentAiDialogue = list[Math.floor(Math.random() * list.length)];
        aiDialogueTimer = 2.5; 
    }
}

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

let GAME_STATE = 'MENU';

// ----------------------
// BGM Audio Manager
// ----------------------
let currentBGM = null;
let currentBGMId = null;

function playBGM(charId) { return; // BGM 임시 비활성화
    if (currentBGMId === charId) return; // 이미 재생 중이면 무시
    
    // 이전 BGM 서서히 정지 (Fade Out)
    if (currentBGM) {
        const oldBgm = currentBGM;
        let vol = oldBgm.volume;
        const fadeOut = setInterval(() => {
            if (vol > 0.05) {
                vol -= 0.05;
                try { oldBgm.volume = vol; } catch(e){}
            } else {
                clearInterval(fadeOut);
                oldBgm.pause();
                oldBgm.currentTime = 0;
            }
        }, 50);
    }

    currentBGMId = charId;
    
    // none 이면 정지만 하고 끝
    if (charId === 'none' || !charId) {
        currentBGM = null;
        return;
    }

    // 새 BGM 재생 (Fade In)
    let newBgm = document.getElementById('bgm-' + charId);
    
    // 지정된 브금이 DOM에 없으면 기본 브금(Mob Smash)으로 대체
    if (!newBgm) {
        charId = 'mobsmash';
        newBgm = document.getElementById('bgm-' + charId);
    }

    if (!newBgm) {
        alert("치명적 오류: 오디오 태그 bgm-" + charId + " 를 찾을 수 없습니다!");
        return;
    }

    if (newBgm) {
        newBgm.volume = 0;
        console.log("Playing BGM:", charId, newBgm);
        
        const playPromise = newBgm.play();
        if (playPromise !== undefined) {
            playPromise.then(_ => {
                currentBGM = newBgm;
                let vol = 0;
                const fadeIn = setInterval(() => {
                    if (vol < 0.45) {
                        vol += 0.05;
                        try { newBgm.volume = vol; } catch(e){}
                    } else {
                        try { newBgm.volume = 0.5; } catch(e){}
                        clearInterval(fadeIn);
                    }
                }, 50);
            }).catch(error => {
                console.error('BGM Play blocked or failed:', error);
                alert("브금 재생 실패! 에러: " + error.message);
            });
        }
    }
}

function stopBGM() {
    playBGM('none');
}

function previewBGM(val) {
    if (val === 'random') {
        stopBGM();
        return;
    }
    playBGM(val);
}
// ----------------------

let currentMode = 'vscpu'; 
let WINNER = null;

const GRAVITY       = 980 * 1.5;
let currentStage = stages.battlefield;
const projectiles = []; 
const summons = []; 
const parrySparks = [];
const smokeParticles = []; // 스매시 이펙트 파티클
        let parryFlash = 0; // 패리 성공 시 화면 번쩍임 타이머
let finalDeath = { active: false, target: null, timer: 0, shockwaves: [], flash: 0 };
let stageTime = 0; 

// 100인 스매시 전역 변수
        let enemiesLeft = 100;
let enemiesOnScreen = 0;
let smash100StartTime = 0;
let smash100Ended = false;

// ?占?占??占쎌젙 (Settings) ?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
// ?占?占?移대찓?좏깮?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
const CAM_LERP     = 0.08;  
const CAM_ZOOM_MIN = 0.55;  
const CAM_ZOOM_MAX = 1.0;   
const CAM_PADDING  = 180;   
const CAM_Y_OFFSET = -100;  
const cam = { x: 640, y: 400, scale: 1.0 }; 

function updateCamera(players) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of players) {
        const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx;
        if (cy < minY) minY = cy; if (cy > maxY) maxY = cy;
    }
    let targetX = (minX + maxX) / 2;
    let targetY = (minY + maxY) / 2 + CAM_Y_OFFSET;

    const MAX_CAM_X_DIST = 400; 
    const MAX_CAM_Y_DIST = 350; 
    const centerStageX = currentStage.mainFloor.x + currentStage.mainFloor.w / 2;
    const centerStageY = currentStage.mainFloor.y;

    if (targetX < centerStageX - MAX_CAM_X_DIST) targetX = centerStageX - MAX_CAM_X_DIST;
    if (targetX > centerStageX + MAX_CAM_X_DIST) targetX = centerStageX + MAX_CAM_X_DIST;
    if (targetY < centerStageY - MAX_CAM_Y_DIST) targetY = centerStageY - MAX_CAM_Y_DIST;
    if (targetY > centerStageY + MAX_CAM_Y_DIST) targetY = centerStageY + MAX_CAM_Y_DIST;

    const spanX = (maxX - minX) + CAM_PADDING * 2;
    const spanY = (maxY - minY) + CAM_PADDING * 2;
    const scaleX = canvas.width  / spanX;
    const scaleY = canvas.height / spanY;
    const targetScale = Math.min(scaleX, scaleY, CAM_ZOOM_MAX);
    const clampedScale = Math.max(CAM_ZOOM_MIN, targetScale);

    cam.x     += (targetX     - cam.x)     * CAM_LERP;
    cam.y     += (targetY     - cam.y)     * CAM_LERP;
    cam.scale += (clampedScale - cam.scale) * CAM_LERP;

    const floorY = currentStage.mainFloor.y + currentStage.mainFloor.h;
    const minCamY = floorY + 60 - (canvas.height / 2) / cam.scale;
    if (cam.y < minCamY) cam.y = minCamY;
}

function applyCameraTransform() {
    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(cam.scale, cam.scale);
    ctx.translate(-cam.x, -cam.y);
}

function resetCameraTransform() {
    ctx.restore();
}

function getScreenCoords(worldX, worldY) {
    const screenX = (worldX - cam.x) * cam.scale + canvas.width / 2;
    const screenY = (worldY - cam.y) * cam.scale + canvas.height / 2;
    return { x: screenX, y: screenY };
}

// ?占?占??占쎄꺽媛??占쎌뒪?좏깮(Hitstop + Spark) ?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
const STAMP_PCT_THRESHOLD  = 50;  
const NORMAL_PCT_THRESHOLD = 120; 
let hitstopTimer    = 0;        
let hitstopShakeAmt = 0;        
let hitstopTargetRef = null;    
let hitstopPendingVx = 0;       
let hitstopPendingVy = 0;       

const sparks = []; 
const darkSmokes = []; // 데미지 100% 이상일 때 나는 검은 연기

function getDamageColor(pct) {
    let r, g, b;
    if (pct < 40) {
        const t = pct / 40;
        r = 255; g = 255; b = Math.floor(255 * (1 - t));
    } else if (pct < 80) {
        const t = (pct - 40) / 40;
        r = 255; g = Math.floor(255 - (255 - 165) * t); b = 0;
    } else if (pct < 150) {
        const t = (pct - 80) / 70;
        r = 255; g = Math.floor(165 * (1 - t)); b = 0;
    } else {
        const t = Math.min((pct - 150) / 150, 1.0);
        r = Math.floor(255 - (255 - 139) * t); g = 0; b = 0;
    }
    return `rgb(${r},${g},${b})`;
}

// ?占쎈ℓ?좏깮?占쎌쇅 ?좏깮占쏙옙 占쎌꽑?앾옙???占쎌떆 ?占쎄낵
let deathLasers = [];
let stockDisplayTimer = 0;
function triggerHitstop(target, vx, vy, duration, sparkX, sparkY, isSmash, isLethal = false) {
    hitstopTimer     = duration;
    hitstopShakeAmt  = isLethal ? 10 : (isSmash ? 5 : 3);
    hitstopTargetRef = target;
    hitstopPendingVx = vx;
    hitstopPendingVy = vy;
    sparks.push({
        x: sparkX, y: sparkY,
        life: duration + (isLethal ? 0.15 : 0.05),
        maxLife: duration + (isLethal ? 0.15 : 0.05),
        color: isLethal ? '#FF0000' : (isSmash ? '#FFE000' : '#FF8800'),
        size: isLethal ? 80 : (isSmash ? 48 : 34)
    });
}

function checkClash(pA, pB) {
    if (!pA.activeHitbox || !pB.activeHitbox) return false;
    if (pA.hitLanded || pB.hitLanded) return false;

    const isRecovery = (p) => p.attackData && (
        (p._attackTable && p.attackData === p._attackTable['upB']) || 
        (p.attackData.name && (p.attackData.name.includes('복귀') || p.attackData.name.includes('상승'))) 
    );
    if (isRecovery(pA) || isRecovery(pB)) return false;

    const hbsA = Array.isArray(pA.activeHitbox) ? pA.activeHitbox : [pA.activeHitbox];
    const hbsB = Array.isArray(pB.activeHitbox) ? pB.activeHitbox : [pB.activeHitbox];

    for (let hbA of hbsA) {
        for (let hbB of hbsB) {
            if (!hbA || !hbB) continue;
            
            if (hbA.x < hbB.x + hbB.w && hbA.x + hbA.w > hbB.x &&
                hbA.y < hbB.y + hbB.h && hbA.y + hbA.h > hbB.y) {
                
                const getDmg = (p, hb) => {
                    let d = (hb.damage !== undefined ? hb.damage : p.attackData.damage) * (p.chargeMult || 1.0);
                    if (p.damageMult) d *= p.damageMult;
                    if (p.buffActive) d *= 1.2;
                    return d;
                };
                
                const dmgA = getDmg(pA, hbA);
                const dmgB = getDmg(pB, hbB);
                
                if (Math.abs(dmgA - dmgB) <= 7) {
                    pA.hitLanded = true;
                    pB.hitLanded = true;
                    
                    const sparkX = (Math.max(hbA.x, hbB.x) + Math.min(hbA.x + hbA.w, hbB.x + hbB.w)) / 2;
                    const sparkY = (Math.max(hbA.y, hbB.y) + Math.min(hbA.y + hbA.h, hbB.y + hbB.h)) / 2;
                    
                    sparks.push({
                        x: sparkX, y: sparkY,
                        life: 0.25, maxLife: 0.25,
                        color: '#E0FFFF',
                        size: 70
                    });
                    sparks.push({
                        x: sparkX, y: sparkY,
                        life: 0.2, maxLife: 0.2,
                        color: '#FFFFFF',
                        size: 40
                    });
                    
                    triggerHitstop(pB, pB.vx, pB.vy, 0.20, sparkX, sparkY, true, false);
                    
                    pA.vx -= pA.facing * 300;
                    pB.vx -= pB.facing * 300;

                    return true;
                } else {
                    const sparkX = (Math.max(hbA.x, hbB.x) + Math.min(hbA.x + hbA.w, hbB.x + hbB.w)) / 2;
                    const sparkY = (Math.max(hbA.y, hbB.y) + Math.min(hbA.y + hbA.h, hbB.y + hbB.h)) / 2;
                    if (dmgA > dmgB) {
                        pB.hitLanded = true; // B's attack is crushed
                        sparks.push({ x: sparkX, y: sparkY, life: 0.15, maxLife: 0.15, color: '#FF4444', size: 35 });
                    } else {
                        pA.hitLanded = true; // A's attack is crushed
                        sparks.push({ x: sparkX, y: sparkY, life: 0.15, maxLife: 0.15, color: '#FF4444', size: 35 });
                    }
                    // Do not return true, so checkHit can process the winning attack.
                }
            }
        }
    }
    return false;
}

const keys        = {};
const justPressed = {};
window.addEventListener('keydown', e => { 
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (!e.repeat) justPressed[e.code] = true; 
    keys[e.code] = true; 
    e.preventDefault(); 
}, { passive: false });
window.addEventListener('keyup',   e => { 
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    keys[e.code] = false; 
});

class DoubleTap {
    constructor(key, ms = 200) { this.key = key; this.ms = ms; this.last = 0; this.fired = false; }
    check() {
        this.fired = false;
        if (justPressed[this.key]) {
            const now = performance.now();
            if (now - this.last < this.ms) this.fired = true;
            this.last = now;
        }
    }
}
const dtLeft  = new DoubleTap('ArrowLeft');
const dtRight = new DoubleTap('ArrowRight');

function effectiveAngle(angleDeg, facing) {
    if (facing === 1) return angleDeg;
    let a = -(180 + angleDeg);
    while (a < -180) a += 360;
    while (a >  180) a -= 360;
    return a;
}



let selectedCharId = 'mario';
let selectedCpuId = 'mario';
let p1 = new Player(400, 300, '#3498db', true);
let p2 = new Player(800, 300, '#e74c3c', false);
let lastTime = 0;
function checkHit(attacker, target) {
    if (!attacker.activeHitbox) return;
    const d = attacker.attackData;
    if (attacker.hitTargets && attacker.hitTargets.has(target) && d && d.name !== '다단히트') return;
    if (!target.canBeHit) return;

    const hitboxes = Array.isArray(attacker.activeHitbox) ? attacker.activeHitbox : [attacker.activeHitbox];

    for (let hb of hitboxes) {
        if (!hb) continue;
        // 면적(AABB) 겹침 체크: 겹쳐 있어도 공격이 가능하도록 수정
        if (target.x < hb.x + hb.w && target.x + target.w > hb.x &&
            target.y < hb.y + hb.h && target.y + target.h > hb.y) {
            
            // ?占쎈뱶 媛?좏깮占쎌꽑?앾옙留?泥댄겕
            const isShielding = target.state === 'shield';
            const canParry = target.parryTimer > 0;
            
            if ((isShielding || canParry) && d.name !== '잡기') {
                const r = 15 + (target.shieldHp / target.shieldMax) * 40;
                const closestX = Math.max(hb.x, Math.min(target.cx, hb.x + hb.w));
                const closestY = Math.max(hb.y, Math.min(target.cy, hb.y + hb.h));
                const dx = target.cx - closestX;
                const dy = target.cy - closestY;
                
                // ?占쎈쭅?占??占쎈뱶 踰붿쐞?占?臾댐옙?좏깮占쎄쾶 紐몄껜?좏깮?占쎌쑝占?臾댁“占?諛쒕룞
                if (canParry || (dx * dx + dy * dy) <= (r * r)) {
                    target.lastAttacker = attacker;
                    if (canParry) {
                        // 패링 성공!
                        target.parryTimer = 0;
                        attacker.hitTargets = attacker.hitTargets || new Set();
                        attacker.hitTargets.add(target);
                        attacker.hitLanded = true; // 다단히트 방지
                        
                        // 怨듦꺽?좏깮寃쎌쭅: 0.5占쎌꽑?앾옙???占쎌쟾 ?占쎈룞 遺덌옙?
                        attacker.isAttacking = false;
                        attacker.activeHitbox = null;
                        attacker.state = 'hitstun';
                        attacker.stateTimer = 1.0;
                        attacker.vx = -attacker.vx * 0.5; // ?占쎄컙 ?占쎄꺼?좏깮                        attacker.vy = -80;
                        
                        // ?占쎈쭅 ?占쎌텧
                        parryFlash = 0.15; // ?占쎈㈃ 踰덉찉?좏깮                        parrySparks.push({x: target.cx, y: target.cy, timer: 0.45});
                        if (target === p1) setAiDialogue('danger');
                        else if (attacker === p2) setAiDialogue('danger');
                        return;
                    }

                    // ?占쎈컲 ?占쏀삎 ?占쎈뱶?좏깮?占쎌븯?좏깮-> 媛?좏깮?占쎄났 (?占쏙옙?吏 鍮꾬옙? ?占쎈뱶 媛먯냼)
                    const damage = (hb.damage !== undefined ? hb.damage : d.damage) * (attacker.chargeMult || 1.0);
                    target.shieldHp -= damage;
                    if (target.shieldHp <= 0) { target.shieldHp = 0; target.enterShieldBreak(); }
                    attacker.hitTargets = attacker.hitTargets || new Set();
                    attacker.hitTargets.add(target);
                    attacker.hitLanded = true;
                    return; // 일반 넉백/데미지 무시
                }
                // ?占쎈뱶?덈젴??占쎄퀬 諛붿슫?좏깮諛뺤뒪?占쎈쭔 ?占쎌븯?占쎈㈃ '?占쎈뱶 ?占쏀겕(Shield Poke)'占?媛꾩＜?占쎌뿬 ?占쎈옒?좏깮?占쎈컲 ?占쎄꺽 吏꾪뻾
            }

            // 잡기 ?占쎄났 濡쒖쭅
            if (d.name === '잡기') {
                if (!(target instanceof Player)) return; // 플레이어(또는 몹)만 잡을 수 있음
                if (attacker.attackPhase === 'active' && !attacker.hitLanded) {
                    attacker.hitTargets = attacker.hitTargets || new Set();
                    attacker.hitTargets.add(target);
                    attacker.hitLanded = true;
                    attacker.isAttacking = false; // 잡기 모션(후딜레이) 즉시 취소
                    attacker.grabTarget = target;
                    target.grabbedBy = attacker;
                    attacker.state = 'grabbing';
                    target.state = 'grabbed';
                    attacker.grabTimer = 2.0; // 2초 유지
                    target.x = attacker.x + (attacker.facing === 1 ? attacker.w + 5 : -target.w - 5);
                    target.y = attacker.y + attacker.h - target.h;
                    target.vx = 0; target.vy = 0;
                    attacker.vx = 0; attacker.vy = 0;
                }
                return;
            }

            // ?占쎌씠?占쏀듃 ?占쎌쐷 (?좏깮?占쏙옙?占? ?占쎌쇅 泥섎━
            if (d.name === '다단히트') {
                if (target === attacker.grabTarget) {
                    if (attacker.attackPhase === 'startup') return; // ?占쎌궗?占쎈뒗 ?占쎌쟾 占?startup)?좏깮?占쏙옙?吏 ?占쎌쓬
                } else {
                    // 二쇽옙? ?占쎈뱾?占??占쎌쟾 占?startup)?占쎈쭔 留욊퀬 ?占쏙옙?덈젴?ο옙媛?active)?占쎈뒗 ?좏깮留욎쓬
                    if (attacker.attackPhase === 'active') return; 
                }
            }


            
            // ?좏깮?占쎌궡占?(?占쏀띁 ?占쏀봽 ?占쏙옙? ?占쎌닔 泥섎━: ?占쎄퀬 ?占쎈씪媛占?& 留됵옙?
            if (d.name === '다단히트') {
                if (attacker.attackPhase === 'active') {
                    const isLastHit = attacker.attackPhaseTime >= d.startup + d.active - 0.05; // 留덌옙?占?0.05占쎌꽑?앾옙?덉꽑??                   
        if (isLastHit) {
                        if (!attacker.upBLastHitLanded) {
                            target.lastAttacker = attacker;
                            target.takeDamage(4, 300, 40, attacker.facing === 1 ? -45 : -135); // ?占쎄컖??45?占쎈줈 留됵옙? ?占쎈┝
                            attacker.upBLastHitLanded = true;
                            attacker.hitTargets = attacker.hitTargets || new Set();
                            attacker.hitTargets.add(target);
                            attacker.hitLanded = true;
                        }
                    } else if (!attacker.hitTargets || !attacker.hitTargets.has(target)) {
                        target.lastAttacker = attacker;
                        target.takeDamage(3, 0, 0, 0); // ?占쎈갚 ?占쎌씠 3 ?占쏙옙?吏占?(?占쎌뼱?占쏙옙?)
                        target.vy = attacker.vy; // 怨듦꺽?占쎌쓽 ?占쎈룄?占??占쎄컳?좏깮留욎떠?좏깮?占쎄퀬 ?占쎈씪占?                        target.vx = attacker.vx; 
                        target.y = attacker.y - 10; // 공격자보다 살짝 위에 고정
                        target.state = 'hitstun'; 
                        target.stateTimer = 0.2;
                        attacker.hitTargets = attacker.hitTargets || new Set();
                        attacker.hitTargets.add(target);
                        attacker.hitLanded = true;
                    }
                }
                return; // 복귀 중엔 다른 행동 안 함
            }

            const mult = attacker.chargeMult || 1.0;
            
            // ?占쏀듃諛뺤뒪 媛쒕퀎 ?占쎌꽦 ?占쎌꽑 ?占쎌슜
            const baseAngle = hb.angleDeg !== undefined ? hb.angleDeg : d.angleDeg;
            // kbDir?좏깮?占쎌쓽?좏깮寃쎌슦(?좏깮 ?占쎈옒 媛뺢났占? ?占쎈갚 諛⑺뼢?좏깮媛뺤젣 吏?좏깮            
        const kbFacing = d.kbDir ? d.kbDir(attacker) : attacker.facing;
            const angle = effectiveAngle(baseAngle, kbFacing);
            const kbMult = 1.0 + (mult - 1.0) * 1.5; 
            
            let damage   = (hb.damage    !== undefined ? hb.damage    : d.damage)    * mult;
            if (attacker.damageMult !== undefined) damage *= attacker.damageMult;
            if (attacker.buffActive) damage *= 1.2;
            const baseKb   = (hb.baseKb   !== undefined ? hb.baseKb   : d.baseKb)   * kbMult;
            const kbScaling = (hb.kbScaling !== undefined ? hb.kbScaling : d.kbScaling) * kbMult;

            // ?좏깮占쏙옙占?諛쒕룞 議곌굔 ?占쎈퀎
            const isSmashAtk  = d.name.includes('스매시');
            const isStampHit  = (hb.angleDeg !== undefined && hb.angleDeg > 60) || d.name.includes('메테오') || d.name.includes('찍기');


            target.lastAttacker = attacker;
            const result = target.takeDamage(damage, baseKb, kbScaling, angle, true);
            
            if (result.hit && isStampHit && attacker === p1 && window.matchStats) {
                window.matchStats.stampAttacks++;
            }
            
            if (result.hit) {
                attacker.hitTargets = attacker.hitTargets || new Set();
                attacker.hitTargets.add(target);
                attacker.hitLanded = true;
                
                const isSpecial = ['파이어볼', '망토', '슈퍼 점프 펀치', '펌프 충전', '펌프 발사'].includes(d.name);
                const shouldHitstop = !d.noHitstop && (result.isLethal || (!isSpecial && (
                    isSmashAtk || 
                    (isStampHit && target.damagePct >= STAMP_PCT_THRESHOLD) || 
                    (!isSmashAtk && !isStampHit && target.damagePct >= NORMAL_PCT_THRESHOLD)
                )));

                if (shouldHitstop) {
                    // 100인 스매시 전역 변수
                    const isMidMob = currentMode === '100man' && !target.isP1 && enemiesLeft > 1;
                    if (!isMidMob) {
                        const sparkX = (hb.x + hb.x + hb.w) / 2;
                        const sparkY = (hb.y + hb.y + hb.h) / 2;
                        let hitstopDur = result.isLethal ? 0.35 : (isSmashAtk ? 0.15 : 0.10);
                        triggerHitstop(target, result.vx, result.vy, hitstopDur, sparkX, sparkY, isSmashAtk, result.isLethal);
                    } else {
                        target.vx = result.vx;
                        target.vy = result.vy;
                    }
                    
                    if (result.isLethal && target.stocks === 1) {
                        // 100?좏깮?占쎈ℓ?占쎌뿉?占쎈뒗 留덌옙?占쎌꽑??enemiesLeft===1)?좏깮?占쎈쭔 ?占쎌텧 諛쒕룞
                        const isLastMob = currentMode === '100man' && !target.isP1 && enemiesLeft === 1;
                        const isNormalMode = currentMode !== '100man' || target.isP1;
                        if (isLastMob || isNormalMode) {
                            finalDeath.active = true;
                            finalDeath.target = target;
                            finalDeath.timer = 0;
                            finalDeath.shockwaves = [];
                            finalDeath.flash = 0;
                        }
                    }
                } else {
                    // ?좏깮占쏙옙占?議곌굔 誘몃떖?占쎈㈃ 硫덉땄 ?占쎌씠 ?占쎈갚 諛붾줈 ?占쎌슜
                    target.vx = result.vx;
                    target.vy = result.vy;
                }
                
                // P2(AI)가 때렸을 때 대사 트리거
        if (attacker === p2) {
                    setAiDialogue(isSmashAtk || result.isLethal ? 'smash' : 'attack');
                }

                if (attacker._currentAttackKey === 'sideB' && attacker.constructor.name === 'Mario') { 
                    target.facing = -target.facing; 
                    target.confusionTimer = 0.5; 
                }
                return;
            }
        }

}
}
function gameLoop(timestamp) {
  try {
    let rawDelta = Math.min((timestamp - lastTime) / 1000, 0.1);
    let delta = rawDelta;
    lastTime = timestamp;

    if (GAME_STATE === 'MENU' || GAME_STATE === 'SELECT') {
        // 메뉴 화면 중에는 게임 루프를 멈추거나 백그라운드만 그린다.
        const bg = ctx.createLinearGradient(0,0,0,canvas.height);
        bg.addColorStop(0,'#1a1a2e'); bg.addColorStop(1,'#16213e');
        ctx.fillStyle = bg; ctx.fillRect(0,0,canvas.width,canvas.height);
        requestAnimationFrame(gameLoop);
        return;
    }

    if (GAME_STATE === 'GAMEOVER') {
        delta = 0; // 물리 업데이트 정지
    }

    // ?占?占??좏깮占쏙옙占?Hitstop) ?占쎌뒪?좏깮?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
    let unscaledDelta = rawDelta;
    if (finalDeath.active && hitstopTimer <= 0) {
        finalDeath.timer += unscaledDelta;
        
        // 1.5占쎌꽑?앾옙???占쎄컙) ?占쎌긽 吏?占쎈릺嫄곕굹 ?占쏀듃?占쏀꽩?좏깮?占쎈━硫??占쎌텧 醫낅즺 (?占쎌〈?좏깮
        if (finalDeath.target.state !== 'hitstun' || finalDeath.timer > 1.5) {
            finalDeath.active = false;
        } else {
            delta *= 0.15; // ?占쎌껌?좏깮?占쎈줈?占쎈え?좏깮(15% ?占쎈룄)
            
            // 二쇨린?占쎌쑝占쎌꽑?앾옙??占쎌씠占?諛⑹텧
            if (Math.random() < 0.4) {
                finalDeath.shockwaves.push({
                    radius: 10,
                    thickness: 20 + Math.random() * 40,
                    speed: 1500 + Math.random() * 1000,
                    alpha: 1.0,
                    color: Math.random() < 0.2 ? 'white' : 'rgba(255, 30, 30, 0.8)'
                });
            }
        }
    }

    if (hitstopTimer > 0) {
        hitstopTimer -= unscaledDelta; // 역경직은 원래 속도로
        if (hitstopTimer <= 0) {
            // 메테오: 스테이지 밖에서 맞거나 너무 강하게 맞아서 바운스 없이 떨어질 때
            if (hitstopTargetRef) {
                hitstopTargetRef.vx = hitstopPendingVx;
                hitstopTargetRef.vy = hitstopPendingVy;
            }
            hitstopTimer = 0; hitstopTargetRef = null;
        }
        // ?좏깮占쏙옙占?以묒뿉?좏깮update 嫄대时不占?(double-tap 媛먲옙?占쎌꽑?앾옙??占쏀듃)
        dtLeft.check(); dtRight.check();
    } else {
        if (currentMode === 'multiplayer') {
            if (isHost) {
                // 멀티플레이: 방장만 물리 연산 담당, AI 없음
                p1.update(delta);
                if (p2) {
                    // 참가자 입력을 받아서 p2를 조종
                    if (window.p2NetworkKeys) {
                        const savedKeys = Object.assign({}, keys);
                        const savedJP = Object.assign({}, justPressed);
                        for (const k in keys) delete keys[k];
                        for (const k in justPressed) delete justPressed[k];
                        Object.assign(keys, window.p2NetworkKeys);
                        if (window.p2NetworkJustPressed) Object.assign(justPressed, window.p2NetworkJustPressed);
                        window.p2NetworkJustPressed = {};
                        p2.isP1 = true; // 키 입력 받도록
                        p2.update(delta);
                        p2.isP1 = false;
                        for (const k in keys) delete keys[k];
                        for (const k in justPressed) delete justPressed[k];
                        Object.assign(keys, savedKeys);
                        Object.assign(justPressed, savedJP);
                    } else {
                        p2.update(delta); // 아직 입력 없으면 그냥 물리만
                    }
                }
            } else if (p2 && !isHost) {
                // 클라이언트 사이드 예측:
                // p1(방장 캐릭터)은 유령 공격 버그를 막기 위해 키 차단
                // p2(게스트 자신)은 로컬 키로 즉시 반응 → 입력 딜레이 제거
                const savedKeys = Object.assign({}, keys);
                const savedJP = Object.assign({}, justPressed);

                // p1: 키 완전 차단 후 물리만 실행
                for (const k in keys) delete keys[k];
                for (const k in justPressed) delete justPressed[k];
                p1.isP1 = false;
                p1.update(delta);

                // p2: 로컬 키 그대로 즉시 예측 실행 (p2.isP1은 createChar에서 true로 생성됨)
                Object.assign(keys, savedKeys);
                Object.assign(justPressed, savedJP);
                p2.update(delta);

                // 키 복원
                for (const k in keys) delete keys[k];
                for (const k in justPressed) delete justPressed[k];
                Object.assign(keys, savedKeys);
                Object.assign(justPressed, savedJP);
            }
        } else {
            if (currentMode === 'cpuvscpu' && p2) p1.updateAI(delta, p2);
            p1.update(delta);
            if (p2) {
                if (currentMode !== 'training') p2.updateAI(delta, p1);
                p2.update(delta);
            }
        }

        if (currentMode === '100man' && !smash100Ended) {
            // Update UI
            document.getElementById('100man-count').innerText = enemiesLeft;
            const elapsed = Date.now() - smash100StartTime;
            const m = Math.floor(elapsed / 60000).toString().padStart(2, '0');
            const s = Math.floor((elapsed % 60000) / 1000).toString().padStart(2, '0');
            const ms = Math.floor((elapsed % 1000) / 10).toString().padStart(2, '0');
            document.getElementById('100man-time').innerText = `${m}:${s}.${ms}`;
            
            // Spawn mobs
            if (mobs.length < 4 && (enemiesLeft - mobs.length) > 0) {
                const floor = currentStage.mainFloor;
                const spawnPoints = [
                    {x: floor.x + 50, y: floor.y - 100},
                    {x: floor.x + floor.w - 100, y: floor.y - 100},
                    {x: floor.x + floor.w/2, y: floor.y - 400}
                ];
                const pt = spawnPoints[Math.floor(Math.random() * spawnPoints.length)];
                let mob = new Mob(pt.x, pt.y, '#bdc3c7'); // Wireframe 느낌 회색
                mob.setInvincible(1.0);
                mobs.push(mob);
            }
            
            for (let i = mobs.length - 1; i >= 0; i--) {
                let m = mobs[i];
                m.updateAi(delta, p1);
                m.update(delta);
                if (m.x === -9999) { // ?占쎌쇅占쎌꽑?앾옙?꾧? dead 泥섎━?좏깮占?                    mobs.splice(i, 1);
                    enemiesLeft--;
                }
            }
            
            if (enemiesLeft <= 0) {
                smash100Ended = true;
                const overlay = document.getElementById('100man-result-overlay');
                overlay.innerText = 'COMPLETE!';
                overlay.style.color = '#f1c40f';
                overlay.classList.remove('hidden');
                setTimeout(() => backToSoloMenu(null), 3000);
            }
            
            if (p1.stocks < 1) { // 100man?占쎌꽑 ?占쎈젅?占쎌뼱?좏깮1?占쏀넚
                smash100Ended = true;
                const overlay = document.getElementById('100man-result-overlay');
                overlay.innerText = 'GAME OVER';
                overlay.style.color = '#e74c3c';
                overlay.classList.remove('hidden');
                setTimeout(() => backToSoloMenu(null), 3000);
            }
        }
    }

    if (aiDialogueTimer > 0) aiDialogueTimer -= delta;

    // ?占쎌궗占?媛깆떊 占?異⑸룎
    for (let i = projectiles.length - 1; i >= 0; i--) {
        let p = projectiles[i];
        p.update(delta);
        if (p.active) {
            const targets = currentMode === '100man' ? (p.owner === p1 ? mobs : [p1]) : (p2 ? [p.owner === p1 ? p2 : p1] : [p1]);
            for (const target of targets) {
                if (target && target.canBeHit && 
                    target.x < p.x + p.w && target.x + target.w > p.x &&
                    target.y < p.y + p.h && target.y + target.h > p.y) {
                    
                    if (p.type === 'fireball') {
                        target.lastAttacker = p.owner;
                        target.takeDamage(6, 100, 10, p.facing === 1 ? -30 : -150);
                        p.active = false;
                        break;
                    } else if (p.type === 'drone_missile') {
                        const angle = p.facing === 1 ? p.angleDeg : -180 - p.angleDeg;
                        target.lastAttacker = p.owner;
                        target.takeDamage(p.damage, p.baseKb, p.kbScaling, angle);
                        sparks.push({x: p.x, y: p.y, life: 0.2, maxLife: 0.2, color: '#e74c3c', size: 30});
                        p.active = false;
                        break;
                    } else if (p.type === 'drone_grenade' || p.type === 'kuroko_grenade') {
                        p.explode();
                        break;
                    } else if (p.type === 'water') {
                        const owner = p.owner;
                        if (owner.fluddFireTimer <= 0) {
                            const force = 600 + (p.vx / 1400) * 400;
                            target.vx = p.facing * force;
                            target.vy = Math.min(target.vy, -50);
                            owner.fluddFireTimer = 0.08;
                        }
                    } else if (p.type === 'bullet' || p.type === 'kuroko_laser' || p.type === 'kuroko_shotgun') {
                        const angle = p.type === 'kuroko_shotgun'
                            ? Math.atan2(p.vy, p.vx) * 180 / Math.PI
                            : (p.facing === 1 ? p.angleDeg : -180 - p.angleDeg);
                        target.lastAttacker = p.owner;
                        target.takeDamage(p.damage, p.baseKb, p.kbScaling, angle);
                        p.active = false;
                        break;
                    } else if (p.type === 'robot') {
                        const hitDir = (target.x + target.w/2) > (p.x + p.w/2) ? 1 : -1;
                        const angle = hitDir === 1 ? p.angleDeg : -180 - p.angleDeg;
                        target.lastAttacker = p.owner;
                        target.takeDamage(p.damage, p.baseKb, p.kbScaling, angle, false);
                        p.explode();
                        break;
                    } else if (p.type === 'explosion') {
                        if (!p.hitTargets) p.hitTargets = new Set();
                        if (!p.hitTargets.has(target)) {
                            p.hitTargets.add(target);
                            const hitDir = (target.x + target.w/2) > (p.x + p.w/2) ? 1 : -1;
                            const angle = hitDir === 1 ? p.angleDeg : -180 - p.angleDeg;
                            target.lastAttacker = p.owner;
                            target.takeDamage(p.damage || 11, p.baseKb || 110, p.kbScaling || 10, angle, false);
                            // ??컻 ?寃??댄럺?? 쿠로코?섎쪟??寃??? 濡쒕큸=鍮④컙?? 洹???二쇳솴
                            const expColor = p.owner && p.owner.constructor && p.owner.constructor.name === 'Miyako' ? '#cc0000' : '#222222';
                            sparks.push({x: target.cx, y: target.cy, life: 0.5, maxLife: 0.5, color: expColor, size: 100});
                        }
                    } else if (p.type === 'bella_explosion') {
                        if (!p.hitTargets) p.hitTargets = new Set();
                        if (!p.hitTargets.has(target)) {
                            p.hitTargets.add(target);
                            // facing 湲곤옙?좏깮占쎈줈 ?占쎈━?좏깮諛⑺뼢 寃곗젙 (?占쎈꼫媛 ?占쎈Ⅸ占?諛붾씪遊ㅼ쑝占쎌꽑?앾옙瑜몌옙?좏깮? ?占쎌そ?占쎈㈃ ?占쎌そ ?좏깮
                            const angle = p.facing === 1 ? p.angleDeg : (-180 - p.angleDeg);
                            target.lastAttacker = p.owner;
                            target.takeDamage(p.damage, p.baseKb, p.kbScaling, angle, false);
                        }
                    } else if (p.type === 'ner_slash' || p.type === 'ner_halberd_strike') {
                        if (!p.hitTargets) p.hitTargets = new Set();
                        if (!p.hitTargets.has(target)) {
                            p.hitTargets.add(target);
                            const angle = p.facing === 1 ? p.angleDeg : (-180 - p.angleDeg);
                            target.lastAttacker = p.owner;
                            target.takeDamage(p.damage, p.baseKb, p.kbScaling, angle, false);
                        }
                    } else if (p.type === 'callisto_trap') {
                        if (!p.isTriggered) {
                            p.isTriggered = true; // 트랩 발동! 가시 솟아오름
                            p.y -= 120; // 가시 높이만큼 트랩 영역 위로 확장
                            p.h += 120;
                            p.lifeTimer = Math.max(p.lifeTimer, p.maxLife - 5.0); // 5초간 더 유지 후 소멸
                            target.lastAttacker = p.owner;
                            target.takeDamage(p.damage, 0, 0, 0, false);
                            target.enterShieldBreak(); // 5초 기절 상태로 만듦
                            // 적을 트랩 중앙에 강제 고정
                            target.x = p.x + p.w / 2 - target.w / 2;
                            target.y = p.y + p.h - target.h;
                            target.vx = 0; target.vy = 0;
                            sparks.push({x: target.cx, y: target.cy, life: 0.3, maxLife: 0.3, color: '#8b0000', size: 60});
                        }
                    }
                }
            }
        }
        
        // 망토 반사 (마리오 전용 등)
        if (p.active && p2) {
            const opp = p.owner === p1 ? p2 : p1;
            // Mario 또는 특정 캐릭터만 sideB로 반사하도록 수정 (현재 범용 sideB 반사로 인해 버그 발생)
            if (opp && opp.isAttacking && opp.attackData && opp._currentAttackKey === 'sideB' && opp.constructor.name === 'Mario' && opp.activeHitbox) {
                const hb = opp.activeHitbox;
                if (p.x + p.w > hb.x && p.x < hb.x + hb.w && p.y + p.h > hb.y && p.y < hb.y + hb.h) {
                    p.vx = -p.vx; // 속도 반전
                    p.facing = -p.facing; // 방향 반전
                    p.owner = opp; // 소유권 이전
                }
            }
        }

        if (!p.active) projectiles.splice(i, 1);
    }
    
    if (typeof summons !== 'undefined') {
        for (let i = summons.length - 1; i >= 0; i--) {
            let s = summons[i];
            const target = (s.owner === p1) ? p2 : p1;
            s.updateAI(delta, target);
            s.update(delta);
            if (s.active === false || s.stocks <= 0 || (s.damagePct >= (s.maxDamagePct !== undefined ? s.maxDamagePct : 55)) || s.y > 3000) {
                summons.splice(i, 1);
            }
        }
    }

    if (p2) {
        checkClash(p1, p2);
        // 멀티플레이 게스트 화면에서는 데미지 판정을 방장 서버에 위임
        // (게스트가 로컬로 데미지 계산하면 방장 sync와 충돌하여 데이터 꼬임 발생)
        if (currentMode !== 'multiplayer' || isHost) {
            checkHit(p1, p2);
            checkHit(p2, p1);
        }
    } else if (currentMode === '100man') {
        for (let m of mobs) {
            checkClash(p1, m);
            checkHit(p1, m);
            checkHit(m, p1);
        }
    }
    
    if (typeof summons !== 'undefined') {
        for (let s of summons) {
            const target = (s.owner === p1) ? p2 : p1;
            if (target) {
                checkHit(s, target);
                checkHit(target, s);
            }
            if (currentMode === '100man' && s.owner === p1) {
                for (let m of mobs) {
                    checkHit(s, m);
                    checkHit(m, s);
                }
            }
        }
    }

    // 잡기 ?占쏀떚?좏깮?占쎌꽦 (?占쏀듃?占쏀꽩 / 怨듭쨷?占쎈났 占?怨듭쨷?좏깮?占쎌쓣 ?좏깮
    const smokePlayers = [p1];
    if (p2) smokePlayers.push(p2);
    if (currentMode === '100man') smokePlayers.push(...mobs);
    for (const p of smokePlayers) {
        if (['hitstun', 'aerial_recovery'].includes(p.state) && !p.isOnFloor) {
            const spd = Math.hypot(p.vx, p.vy);
            // 속도 빠를 때만, 그리고 확률로 생성 수 줄임
            if (spd < 150) continue; // 너무 느리면 생성 안 함
        if (Math.random() > 0.5) continue; // 50% ?占쎈쪧占쎌꽑?앾옙??(?좏깮?占쎈컲)

            // 180% 기준으로 색상 단계 조정
            const pct = Math.min(p.damagePct, 180);
            let r, g, b;
            const gray = 50; // 항상 섞이는 회색 베이스
        if (pct < 60) {
                // 諛앾옙? ?占쎌깋 ?좏깮?占쎌깋+二쇳솴
                const t = pct / 60;
                r = Math.round(210 + t * 30);
                g = Math.round(210 - t * 60);
                b = Math.round(210 - t * 80);
            } else if (pct < 120) {
                // ?占쎌깋+二쇳솴 ?좏깮?占쎌깋+鍮④컙
                const t = (pct - 60) / 60;
                r = Math.round(240 - t * 10);
                g = Math.round(150 + gray - t * (150));
                b = Math.round(130 + gray - t * (130));
            } else {
                // ?占쎌깋+鍮④컙 (180%?占쎌꽌?좏깮?占쎌깋占쎌꽑?앾옙占?)
                const t = Math.min((pct - 120) / 60, 1);
                r = 255;
                g = Math.round(gray + (1 - t) * 30); // 최소 50 유지 → 회색기
        b = Math.round(gray + (1 - t) * 20);
            }
            smokeParticles.push({
                x: p.cx - (p.vx / (spd||1)) * p.w * 0.6 + (Math.random() - 0.5) * p.w * 0.4,
                y: p.cy - (p.vy / (spd||1)) * p.h * 0.4 + (Math.random() - 0.5) * p.h * 0.4,
                vx: -p.vx * 0.04 + (Math.random() - 0.5) * 30,
                vy: -p.vy * 0.04 + (Math.random() - 0.5) * 30,
                r, g, b,
                life: 0.2 + Math.random() * 0.15,
                maxLife: 0.35,
                size: 8 + Math.random() * 8 + (pct / 30),
            });
        }
    }

    // ?占쎈쭅 ?占쏀뙆?좏깮?占쎈뜲?占쏀듃
    for (let i = parrySparks.length - 1; i >= 0; i--) {
        let ps = parrySparks[i];
        ps.timer -= delta;
        if (ps.timer <= 0) parrySparks.splice(i, 1);
    }
    if (parryFlash > 0) parryFlash -= delta;

    // ?占?占?諛곌꼍 (?占쎌쟾?좏깮- ?좏깮占쏙옙?占?怨좑옙? ?占쎌쟻) ?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
    stageTime += delta;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const W = canvas.width, H = canvas.height;

    if (finalDeath.active) {
        // 諛곌꼍?좏깮?占쎌쟾?좏깮吏꾪븳 鍮④컯-寃?좏깮洹몃씪?占쎌씠?占쎌쑝占쎌꽑??占쏙옙
        const bg = ctx.createRadialGradient(W/2, H/2, 100, W/2, H/2, W);
        bg.addColorStop(0, '#550000');
        bg.addColorStop(1, '#000000');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
        
        // ?占쎈㈃ 以묒븰(罹먮┃?좏깮 諛⑹궗?좏깮?占쎄낵 (異⑷꺽?좏깮
        const activePlayers = [p1];
        if (p2) activePlayers.push(p2);
        if (currentMode === '100man') activePlayers.push(...mobs);
        updateCamera(activePlayers);
        const sC = getScreenCoords(finalDeath.target.cx, finalDeath.target.cy);
        
        // 異⑷꺽?좏깮占쎌꽑?앾옙??
        for (let i = finalDeath.shockwaves.length - 1; i >= 0; i--) {
            let sw = finalDeath.shockwaves[i];
            sw.radius += sw.speed * unscaledDelta; 
            sw.alpha -= 0.8 * unscaledDelta;
            if (sw.alpha <= 0) {
                finalDeath.shockwaves.splice(i, 1);
                continue;
            }
            ctx.save();
            ctx.beginPath();
            ctx.arc(sC.x, sC.y, sw.radius, 0, Math.PI * 2);
            ctx.lineWidth = sw.thickness * sw.alpha;
            ctx.strokeStyle = sw.color === 'white' ? `rgba(255, 255, 255, ${sw.alpha})` : `rgba(255, 30, 30, ${sw.alpha})`;
            ctx.stroke();
            ctx.restore();
        }

        applyCameraTransform();
    } else {
        if (currentStage === stages.battlefield) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0,    '#7ab8ff');
            bg.addColorStop(0.5,  '#a8d3ff');
            bg.addColorStop(1,    '#d6ecff');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

            ctx.fillStyle = '#ffffff';
            ctx.beginPath(); ctx.arc(150, 100, 25, 0, Math.PI*2); ctx.fill();
            ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff9d6';
            ctx.beginPath(); ctx.arc(150, 100, 50, 0, Math.PI*2); ctx.fill(); ctx.restore();

            ctx.fillStyle = '#9cb8c9';
            ctx.beginPath();
            ctx.moveTo(0, H*0.6); ctx.lineTo(W, H*0.6); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
            
            ctx.save();
            const falls = [
                {x: 100, w: 120, a: 0.6}, {x: 350, w: 80, a: 0.4}, 
                {x: 700, w: 150, a: 0.7}, {x: 1000, w: 90, a: 0.5}, {x: 1150, w: 130, a: 0.65}
            ];
            for (const f of falls) {
                const fallG = ctx.createLinearGradient(0, H*0.6, 0, H);
                fallG.addColorStop(0, `rgba(230,245,255,${f.a})`);
                fallG.addColorStop(1, 'rgba(200,230,255,0)');
                ctx.fillStyle = fallG;
                ctx.fillRect(f.x, H*0.6, f.w, H*0.4);
                
                ctx.fillStyle = `rgba(255,255,255,${f.a * 0.8})`;
                for(let j=0; j<3; j++) {
                    const dropY = H*0.6 + ((stageTime * 100 + j*150) % (H*0.4));
                    ctx.fillRect(f.x + 10 + j*(f.w/4), dropY, 5, 20);
                }
            }
            ctx.restore();

            const fog = ctx.createLinearGradient(0, H*0.7, 0, H);
            fog.addColorStop(0, 'rgba(214,236,255,0)');
            fog.addColorStop(1, 'rgba(214,236,255,0.9)');
            ctx.fillStyle = fog; ctx.fillRect(0, H*0.7, W, H*0.3);
        } else if (currentStage === stages.final) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#0a0a2a');
            bg.addColorStop(1, '#1a1a4a');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = 'white';
            for(let i=0; i<50; i++) {
                ctx.fillRect(Math.abs(Math.sin(i*123)*W + stageTime*20) % W, Math.abs(Math.cos(i*321)*H) % H, 2, 2);
            }
        } else if (currentStage === stages.academy) {
            const bg = ctx.createLinearGradient(0, 0, 0, H);
            bg.addColorStop(0, '#e0f7fa');
            bg.addColorStop(1, '#b2ebf2');
            ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#b0bec5';
            ctx.fillRect(100, H*0.4, 300, H*0.6);
            ctx.fillRect(500, H*0.3, 400, H*0.7);
            ctx.fillRect(1000, H*0.5, 200, H*0.5);
        }

        const activePlayers = [p1];
        if (p2) activePlayers.push(p2);
        if (currentMode === '100man') activePlayers.push(...mobs);
        updateCamera(activePlayers);
        applyCameraTransform();

        const mf = currentStage.mainFloor;
        const pW = mf.w, pH = mf.h, pX = mf.x, pY = mf.y;
        const midX = pX + pW/2;

        if (currentStage === stages.battlefield) {
            ctx.fillStyle = '#6a7678';
            ctx.beginPath(); ctx.moveTo(pX+100, pY); ctx.lineTo(pX+180, pY-120); ctx.lineTo(pX+240, pY); ctx.fill();
            ctx.fillStyle = '#596566';
            ctx.beginPath(); ctx.moveTo(pX+600, pY); ctx.lineTo(pX+680, pY-150); ctx.lineTo(pX+750, pY); ctx.fill();
            
            ctx.fillStyle = '#7acfff';
            ctx.beginPath(); ctx.moveTo(pX+700, pY); ctx.lineTo(pX+720, pY-80); ctx.lineTo(pX+760, pY); ctx.fill();

            const gearY = pY + 220;
            ctx.save();
            ctx.translate(midX, gearY);
            ctx.rotate(stageTime * 0.5);
            
            ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI*2);
            ctx.fillStyle = '#2a353a'; ctx.fill();
            ctx.lineWidth = 15; ctx.strokeStyle = '#4a555a'; ctx.stroke();
            
            const neonGlow = 0.5 + 0.5*Math.sin(stageTime*3);
            ctx.beginPath(); ctx.arc(0, 0, 50, 0, Math.PI*2);
            ctx.fillStyle = `rgba(255, 180, 0, ${neonGlow})`; ctx.fill();
            
            ctx.fillStyle = '#111';
            ctx.fillRect(-80, -10, 160, 20);
            ctx.fillRect(-10, -80, 20, 160);
            ctx.restore();

            ctx.fillStyle = '#5ac0ff';
            ctx.beginPath(); ctx.moveTo(pX+200, gearY-40); ctx.lineTo(pX+150, gearY+120); ctx.lineTo(pX+280, gearY); ctx.fill();
            ctx.beginPath(); ctx.moveTo(pX+pW-280, gearY-20); ctx.lineTo(pX+pW-150, gearY+100); ctx.lineTo(pX+pW-180, gearY); ctx.fill();
            
            ctx.fillStyle = '#9cddff';
            ctx.beginPath(); ctx.moveTo(pX+200, gearY-40); ctx.lineTo(pX+150, gearY+120); ctx.lineTo(pX+180, gearY); ctx.fill();

            const mainG = ctx.createLinearGradient(pX, pY, pX, pY+220);
            mainG.addColorStop(0,   '#8a959a');
            mainG.addColorStop(0.3, '#7a858a');
            mainG.addColorStop(0.8, '#4a555a');
            mainG.addColorStop(1,   '#2a353a'); 
            
            ctx.fillStyle = mainG;
            ctx.beginPath();
            ctx.moveTo(pX, pY);
            ctx.lineTo(pX+pW, pY);
            ctx.lineTo(pX+pW-80, pY+100);
            ctx.lineTo(midX+80, gearY);
            ctx.lineTo(midX-80, gearY);
            ctx.lineTo(pX+80, pY+100);
            ctx.closePath();
            ctx.fill();

            ctx.save();
            ctx.globalAlpha = 0.3; ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
            for(let b=1; b<10; b++) {
                ctx.beginPath(); ctx.moveTo(pX+b*(pW/10), pY); ctx.lineTo(pX+b*(pW/10), pY+25); ctx.stroke();
            }
            ctx.beginPath(); ctx.moveTo(pX+10, pY+25); ctx.lineTo(pX+pW-10, pY+25); ctx.stroke();
            
            ctx.globalAlpha = 0.6; ctx.strokeStyle = '#222'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(pX, pY); ctx.lineTo(pX+80, pY+100); ctx.lineTo(midX-80, gearY); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(pX+pW, pY); ctx.lineTo(pX+pW-80, pY+100); ctx.lineTo(midX+80, gearY); ctx.stroke();
            ctx.restore();

            const grassG = ctx.createLinearGradient(pX, pY, pX, pY+15);
            grassG.addColorStop(0, '#58a038');
            grassG.addColorStop(1, '#386028');
            ctx.fillStyle = grassG;
            ctx.fillRect(pX, pY, pW, 15);
            
            ctx.fillStyle = '#489028';
            ctx.beginPath(); ctx.arc(pX+50, pY+10, 25, Math.PI, 0); ctx.fill();
            ctx.beginPath(); ctx.arc(pX+200, pY+5, 15, Math.PI, 0); ctx.fill();
            ctx.beginPath(); ctx.arc(pX+pW-100, pY+10, 30, Math.PI, 0); ctx.fill();
            
            ctx.strokeStyle = '#386028'; ctx.lineWidth = 4;
            ctx.beginPath(); ctx.moveTo(pX+30, pY+15); ctx.quadraticCurveTo(pX+40, pY+60, pX+70, pY+90); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(pX+pW-30, pY+15); ctx.quadraticCurveTo(pX+pW-40, pY+60, pX+pW-70, pY+90); ctx.stroke();

            ctx.fillStyle = '#6a757a';
            ctx.fillRect(pX-5, pY, 15, 30);
            ctx.fillRect(pX+pW-10, pY, 15, 30);
        } else if (currentStage === stages.final) {
            ctx.fillStyle = '#2c3e50';
            ctx.fillRect(pX, pY, pW, 40);
            ctx.fillStyle = '#8e44ad';
            ctx.fillRect(pX, pY, pW, 5);
            ctx.fillStyle = '#1a252f';
            ctx.beginPath();
            ctx.moveTo(pX, pY+40);
            ctx.lineTo(pX+pW, pY+40);
            ctx.lineTo(midX + 50, pY+200);
            ctx.lineTo(midX - 50, pY+200);
            ctx.fill();
        } else if (currentStage === stages.academy) {
            ctx.fillStyle = '#bdc3c7';
            ctx.fillRect(pX, pY, pW, pH);
            ctx.fillStyle = '#f39c12';
            ctx.fillRect(pX, pY, pW, 10);
            ctx.fillStyle = '#e67e22';
            ctx.fillRect(pX, pY+10, pW, 10);
        }
    }

    // ?좏깮占쏙옙占?占?罹붾쾭?좏깮吏꾨룞
    const inHitstop = hitstopTimer > 0;
    if (inHitstop) {
        const shakeAmt = hitstopShakeAmt * (hitstopTimer / 0.15);
        ctx.save();
        ctx.translate((Math.random()-0.5)*shakeAmt*2, (Math.random()-0.5)*shakeAmt*2);
    }

    // 중립 스페셜(불길 난사) 차지 관련
    for (let i = smokeParticles.length - 1; i >= 0; i--) {
        const s = smokeParticles[i];
        s.life -= delta;
        if (s.life <= 0) { smokeParticles.splice(i, 1); continue; }
        s.x += s.vx * delta;
        s.y += s.vy * delta;
        s.size += 12 * delta;
        const t = s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = t * 0.55;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgb(${s.r},${s.g},${s.b})`;
        ctx.fill();
        ctx.restore();
    }

    // 발사 중 차징량(수위) 시각적 감소
    for (let i = darkSmokes.length - 1; i >= 0; i--) {
        let s = darkSmokes[i];
        if (s.isUI) continue; // UI 스모크는 나중에 그림
        s.x += s.vx * unscaledDelta;
        s.y += s.vy * unscaledDelta;
        s.life -= unscaledDelta;
        if (s.life <= 0) {
            darkSmokes.splice(i, 1);
            continue;
        }
        const alpha = (s.life / s.maxLife) * 0.6;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#222';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (s.life / s.maxLife), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    if (p2) p2.draw(ctx);
    if (currentMode === '100man') {
        for (let m of mobs) m.draw(ctx);
    }
    p1.draw(ctx);

    for (let p of projectiles) p.draw(ctx);
    if (typeof summons !== 'undefined') { for (let s of summons) s.draw(ctx); }
    
    // hitstop으로 화면 흔들림(translate)을 주었을 경우 원상복구
    if (inHitstop) ctx.restore();

    // ?占?占??占쎈쭅 ?占쏀뙆?좏깮?占쎈뜑占쎌꽑?앾옙?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
    for (let i = 0; i < parrySparks.length; i++) {
        let ps = parrySparks[i];
        const prog = ps.timer / 0.45; // 0?좏깮 (?占썩넂?占쎌옉)
        ctx.save();
        ctx.translate(ps.x, ps.y);
        
        // 중립 스페셜(불길 난사) 차지 관련
        ctx.globalAlpha = prog * 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, (1 - prog) * 100 + 10, 0, Math.PI * 2);
        ctx.lineWidth = 12 * prog;
        ctx.strokeStyle = '#f1c40f';
        ctx.stroke();
        
        // ?占쎌そ ?좏깮占?
                ctx.beginPath();
        ctx.arc(0, 0, (1 - prog) * 60 + 5, 0, Math.PI * 2);
        ctx.lineWidth = 6 * prog;
        ctx.strokeStyle = 'white';
        ctx.stroke();
        
        ctx.restore();
    }
    
    // ?占쎈쭅 ?占쎈㈃ 踰덉찉?좏깮    
        if (parryFlash > 0) {
        ctx.save();
        ctx.globalAlpha = (parryFlash / 0.15) * 0.5;
        ctx.fillStyle = '#f1c40f';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
    }
    
    // ?占쎈쭅 ?占쎄났 ?좏깮"PARRY!" ?占쎌뒪?좏깮    
        for (let i = 0; i < parrySparks.length; i++) {
        let ps = parrySparks[i];
        if (ps.timer > 0.25) { // 처음 0.2초만 표시
            const prog = (ps.timer - 0.25) / 0.2;
            ctx.save();
            const sC = getScreenCoords(ps.x, ps.y - 60);
            ctx.globalAlpha = prog;
            ctx.font = `bold ${Math.round(36 + (1-prog)*10)}px Arial`;
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f1c40f';
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 5;
            ctx.strokeText('PARRY!', sC.x, sC.y - (1-prog)*30);
            ctx.fillText('PARRY!', sC.x, sC.y - (1-prog)*30);
            ctx.restore();
        }
    }

    // ?占?占??占쏀뙆?좏깮?占쏀럺?좏깮?占쎈뜑占쎌꽑?앾옙?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
    for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.life -= delta;
        if (sp.life <= 0) { sparks.splice(i, 1); continue; }
        const t = sp.life / sp.maxLife;      // 1=?占쎌옉(諛앹쓬) ?좏깮0=?좏깮?占쎈챸)
        const alpha = t;
        const currentSize = sp.size * (0.3 + 0.7 * t); // 처음에 크고 끝에 작아짐
                ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(sp.x, sp.y);
        // 8방향 날카로운 라인 스파크
        const arms = 8;
        for (let a = 0; a < arms; a++) {
            const ang = (a / arms) * Math.PI * 2;
            const len = currentSize * (a % 2 === 0 ? 1.0 : 0.5); // 교차로 짧고 김
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(Math.cos(ang) * len, Math.sin(ang) * len);
            ctx.strokeStyle = a % 2 === 0 ? sp.color : 'white';
            ctx.lineWidth = a % 2 === 0 ? 4 : 2;
            ctx.lineCap = 'round';
            ctx.stroke();
        }
        // 以묒븰 ?占쎄렐 ?좏깮
                ctx.beginPath();
        ctx.arc(0, 0, currentSize * 0.18, 0, Math.PI * 2);
        ctx.fillStyle = 'white';
        ctx.fill();
        ctx.restore();
    }

    // 카메라 transform 해제 (이후는 화면 좌표계)
    resetCameraTransform();

    // ── 하단 HUD ─────────────────────────────────────────────
    const hudY = canvas.height - 95;
    const centerX = canvas.width / 2;
    const hudGap = 80;
    const portraitSize = 60;

    // 캐릭터별 이름 & 문양 헬퍼
    function getCharInfo(p) {
        if (p instanceof Ricardo)  return { name: 'RICARDO',  symbol: '\u26a1', color: '#d7bde2', border: '#9b59b6', bg: '#4a235a' };
        if (p instanceof Miyako)   return { name: 'MIYAKO',   symbol: '\ud83c\udf38', color: '#f9c9d4', border: '#e91e8c', bg: '#6d1e3f' };
        if (p instanceof Bella)    return { name: 'BELLA',    symbol: '\ud83c\udf19', color: '#a9cce3', border: '#2980b9', bg: '#1a3a5c' };
        if (p instanceof Noehoeng) return { name: 'NOEHOENG', symbol: '\u2694\ufe0f', color: '#abebc6', border: '#27ae60', bg: '#1a472a' };
        if (p instanceof Kuroko)   return { name: 'KUROKO',   symbol: '\ud83d\udd25', color: '#f0b27a', border: '#e67e22', bg: '#6e2f0a' };
        if (p instanceof Ner)      return { name: 'NER',      symbol: '\ud83c\udf00', color: '#c39bd3', border: '#8e44ad', bg: '#4a235a' };
        if (p instanceof Callisto) return { name: 'CALLISTO', symbol: '\u2744\ufe0f', color: '#aed6f1', border: '#1a8fc1', bg: '#0d3349' };
        return { name: 'PLAYER', symbol: '\u2b50', color: '#85c1e9', border: '#3498db', bg: '#1a5276' };
    }

    // ── P1 (왼쪽) ──
    const p1BaseX = centerX - hudGap - 180;
    const p1PortY = hudY + 10;
    const p1Info = getCharInfo(p1);

    // P1 배경 패널
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath(); ctx.roundRect(p1BaseX - 5, hudY, 215, 90, 8); ctx.fill();
    ctx.strokeStyle = p1Info.border; ctx.lineWidth = 2;
    ctx.stroke();

    // P1 초상화 (캐릭터 실제 그림)
    {
        const portCX = p1BaseX + portraitSize / 2;
        const portCY = p1PortY + portraitSize / 2;
        // 배경 원
        ctx.save();
        ctx.beginPath();
        ctx.arc(portCX, portCY, portraitSize / 2, 0, Math.PI * 2);
        ctx.fillStyle = p1Info.bg; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = p1Info.border; ctx.stroke();
        ctx.restore();
        // 캐릭터 그림 (원 안에 클립)
        if (p1.drawPortrait) p1.drawPortrait(ctx, portCX, portCY, portraitSize / 2 - 2);
        // 이름 (원 아래)
        ctx.textAlign = 'center';
        ctx.font = 'bold 11px Arial';
        ctx.fillStyle = p1Info.color;
        ctx.fillText(p1Info.name, portCX, hudY + 75);
    }

    // P1 % 숫자
    ctx.textAlign = 'left';
    ctx.fillStyle = getDamageColor(p1.damagePct); ctx.font = '900 52px Arial';
    const p1PctStr = `${p1.damagePct.toFixed(0)}`;
    const p1PctW = ctx.measureText(p1PctStr).width;
    ctx.fillText(p1PctStr, p1BaseX + portraitSize + 15, hudY + 58);
    ctx.font = '900 30px Arial';
    ctx.fillText('%', p1BaseX + portraitSize + 15 + p1PctW + 2, hudY + 58);

    // P1 HUD 연기 파티클
    if (p1.damagePct >= 100 && Math.random() < (p1.damagePct - 50) / 500) {
        darkSmokes.push({
            x: p1BaseX + portraitSize + 15 + Math.random() * (p1PctW + 30),
            y: hudY + 58 - Math.random() * 40,
            vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 30,
            life: 0.5 + Math.random() * 0.5, maxLife: 1.0,
            size: 15 + Math.random() * 15, isUI: true
        });
    }

    // P1 스톡
    ctx.textAlign = 'left';
    for (let i = 0; i < p1.stocks; i++) {
        ctx.fillStyle = p1Info.border;
        ctx.beginPath(); ctx.arc(p1BaseX + 10 + i * 20, hudY + 80, 7, 0, Math.PI * 2); ctx.fill();
    }

    // P1 리카르도 스택 게이지 (HUD에 표시)
    if (p1 instanceof Ricardo && p1.midStack > 0) {
        const visible = [false, false, false, false, false];
        if(p1.midStack >= 1) visible[0] = true;
        if(p1.midStack >= 2) visible[1] = true;
        if(p1.midStack >= 3) visible[2] = true;
        if(p1.midStack >= 4) visible[3] = true;
        if(p1.midStack >= 5) visible[4] = true;
        ctx.save();
        for (let i = 0; i < 5; i++) {
            ctx.fillStyle = visible[i] ? (i === 4 ? '#ff00ff' : '#a855f7') : 'rgba(255,255,255,0.15)';
            ctx.fillRect(p1BaseX + 10 + i * 14, hudY - 16, 10, 12);
            ctx.strokeStyle = 'white'; ctx.lineWidth = 1;
            ctx.strokeRect(p1BaseX + 10 + i * 14, hudY - 16, 10, 12);
        }
        ctx.restore();
    }

    // ── P2 (오른쪽) ──
    if (p2) {
        const p2BaseX = centerX + hudGap;
        const p2PortY = hudY + 10;
        const p2Info = getCharInfo(p2);

        // P2 배경 패널
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.beginPath(); ctx.roundRect(p2BaseX - 5, hudY, 215, 90, 8); ctx.fill();
        ctx.strokeStyle = p2Info.border; ctx.lineWidth = 2;
        ctx.stroke();

        // P2 초상화 (캐릭터 실제 그림)
        {
            const portCX = p2BaseX + portraitSize / 2;
            const portCY = p2PortY + portraitSize / 2;
            ctx.save();
            ctx.beginPath();
            ctx.arc(portCX, portCY, portraitSize / 2, 0, Math.PI * 2);
            ctx.fillStyle = p2Info.bg; ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = p2Info.border; ctx.stroke();
            ctx.restore();
            if (p2.drawPortrait) p2.drawPortrait(ctx, portCX, portCY, portraitSize / 2 - 2);
            ctx.textAlign = 'center';
            ctx.font = 'bold 11px Arial';
            ctx.fillStyle = p2Info.color;
            ctx.fillText(p2Info.name, portCX, hudY + 75);
        }

        // P2 % 숫자
        ctx.textAlign = 'left';
        ctx.fillStyle = getDamageColor(p2.damagePct); ctx.font = '900 52px Arial';
        const p2PctStr = `${p2.damagePct.toFixed(0)}`;
        const p2PctW = ctx.measureText(p2PctStr).width;
        ctx.fillText(p2PctStr, p2BaseX + portraitSize + 15, hudY + 58);
        ctx.font = '900 30px Arial';
        ctx.fillText('%', p2BaseX + portraitSize + 15 + p2PctW + 2, hudY + 58);

        // P2 HUD 연기 파티클
        if (p2.damagePct >= 100 && Math.random() < (p2.damagePct - 50) / 500) {
            darkSmokes.push({
                x: p2BaseX + portraitSize + 15 + Math.random() * (p2PctW + 30),
                y: hudY + 58 - Math.random() * 40,
                vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 30,
                life: 0.5 + Math.random() * 0.5, maxLife: 1.0,
                size: 15 + Math.random() * 15, isUI: true
            });
        }

        // P2 스톡
        ctx.textAlign = 'left';
        for (let i = 0; i < p2.stocks; i++) {
            ctx.fillStyle = p2Info.border;
            ctx.beginPath(); ctx.arc(p2BaseX + 10 + i * 20, hudY + 80, 7, 0, Math.PI * 2); ctx.fill();
        }

        // P2 리카르도 스택 게이지 (HUD에 표시)
        if (p2 instanceof Ricardo && p2.midStack > 0) {
            const stackColors = ['#a855f7','#a855f7','#a855f7','#a855f7','#ff00ff'];
            const visible = [false, false, false, false, false];
            if(p2.midStack >= 1) visible[0] = true;
            if(p2.midStack >= 2) visible[1] = true;
            if(p2.midStack >= 3) visible[2] = true;
            if(p2.midStack >= 4) visible[3] = true;
            if(p2.midStack >= 5) visible[4] = true;
            ctx.save();
            for (let i = 0; i < 5; i++) {
                ctx.fillStyle = visible[i] ? (i === 4 ? '#ff00ff' : '#a855f7') : 'rgba(255,255,255,0.15)';
                ctx.fillRect(p2BaseX + 10 + i * 14, hudY - 16, 10, 12);
                ctx.strokeStyle = 'white'; ctx.lineWidth = 1;
                ctx.strokeRect(p2BaseX + 10 + i * 14, hudY - 16, 10, 12);
            }
            ctx.restore();
        }
    }

    // 무적 게이지 (P1 HUD 아래)
    if (p1.isInvincible) {
        const r = p1.invincibleTimer / 0.5;
        ctx.fillStyle = 'rgba(52,152,219,0.25)'; ctx.fillRect(p1BaseX + 10, hudY + 83, 200 * r, 4);
    }

    // UI 다크스모크 (HUD 위)

    for (let i = darkSmokes.length - 1; i >= 0; i--) {
        let s = darkSmokes[i];
        if (!s.isUI) continue; 
        s.x += s.vx * unscaledDelta;
        s.y += s.vy * unscaledDelta;
        s.life -= unscaledDelta;
        if (s.life <= 0) {
            darkSmokes.splice(i, 1);
            continue;
        }
        const alpha = (s.life / s.maxLife) * 0.5;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (s.life / s.maxLife), 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.globalAlpha = 1.0;

    // ???怨듦꺽 ?由????(P1) - ?????
    if (p1.attackNameTimer > 0 && p1.attackData) {
        const alpha = Math.min(p1.attackNameTimer / 0.4, 1.0);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p1.attackData.color; ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(p1.attackData.name, 40, 30);
        ctx.globalAlpha = 1.0;
    }

    // 현재 공격 이름 표시 (P2) - 상단 유지
    if (p2 && p2.attackNameTimer > 0 && p2.attackData) {
        const alpha = Math.min(p2.attackNameTimer / 0.4, 1.0);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p2.attackData.color; ctx.font = 'bold 18px Arial';
        ctx.textAlign = 'right';
        ctx.fillText(p2.attackData.name, canvas.width - 40, 30);
        ctx.textAlign = 'left';
        ctx.globalAlpha = 1.0;
    }

    // ── UI ──────────────────────────────────────────────────
        if (SHOW_AI_DIALOGUE && aiDialogueTimer > 0) {
        aiDialogueTimer -= delta;
        const boxW = 800;
        const boxX = canvas.width / 2 - boxW / 2;
        const boxY = 40;
        
        ctx.save();
        ctx.globalAlpha = Math.min(aiDialogueTimer * 2, 1.0); // 페이드 아웃 효과
        
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
        ctx.beginPath();
        ctx.roundRect(boxX, boxY, boxW, 40, 5);
        ctx.fill();
        ctx.strokeStyle = '#f1c40f';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = 'white';
        ctx.font = 'bold 20px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("AI: " + currentAiDialogue, canvas.width / 2, boxY + 20);
        ctx.restore();
    }

    // 무적 게이지 (P1 HUD 아래)
    if (p1.isInvincible) {
        const r = p1.invincibleTimer / 0.5;
        ctx.fillStyle = 'rgba(52,152,219,0.25)'; ctx.fillRect(p1BaseX + 10, hudY + 68, 200 * r, 4);
    }

    // 중앙 남은 스톡 표시 (1초간)
    if (stockDisplayTimer > 0) {
        stockDisplayTimer -= unscaledDelta;
        ctx.save();
        const alpha = Math.min(stockDisplayTimer * 2, 1);
        ctx.globalAlpha = alpha;
        
        ctx.font = '900 120px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        ctx.fillStyle = '#3498db';
        ctx.fillText(p1.stocks, canvas.width/2 - 120, canvas.height/2);
        
        ctx.fillStyle = 'white';
        ctx.fillText('-', canvas.width/2, canvas.height/2 - 10);
        
        if (p2) {
            ctx.fillStyle = '#e74c3c';
            ctx.fillText(p2.stocks, canvas.width/2 + 120, canvas.height/2);
        }
        
        ctx.restore();
    }

    // ── 게임 오버 화면 (최상단 렌더링) ──────────────────────────
    if (GAME_STATE === 'GAMEOVER') {
        if (finalDeath.active && finalDeath.flash > 0) {
            finalDeath.flash -= unscaledDelta * 1.5;
            const alpha = Math.min(finalDeath.flash, 1);
            
            if (finalDeath.flash > 0.8) {
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
            } else {
                ctx.fillStyle = `rgba(0, 0, 0, ${1 - alpha})`;
            }
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const isFlashing = finalDeath.flash > 0.8;
            ctx.fillStyle = isFlashing ? '#ff0000' : 'white';
            ctx.font = '900 100px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('GAME SET!!', canvas.width / 2, canvas.height / 2 - 20);

            if (finalDeath.flash < 0.4) {
                ctx.fillStyle = WINNER === 'P1' ? '#3498db' : '#e74c3c';
                ctx.font = 'bold 48px Arial';
                ctx.fillText(`${WINNER} WINS!`, canvas.width / 2, canvas.height / 2 + 60);
                
                ctx.fillStyle = 'rgba(255,255,255,0.7)';
                ctx.font = '24px Arial';
                ctx.fillText('Press any key to return to menu', canvas.width / 2, canvas.height - 40);
            }
        } else {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            ctx.fillStyle = 'white';
            ctx.font = '900 100px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('GAME SET!!', canvas.width / 2, canvas.height / 2 - 20);
            
            ctx.fillStyle = WINNER === 'P1' ? '#3498db' : '#e74c3c';
            ctx.font = 'bold 48px Arial';
            ctx.fillText(`${WINNER} WINS!`, canvas.width / 2, canvas.height / 2 + 60);
            
            ctx.fillStyle = 'rgba(255,255,255,0.7)';
            ctx.font = '24px Arial';
            ctx.fillText('Press any key to return to menu', canvas.width / 2, canvas.height - 40);
        }
        
        if (Object.values(justPressed).some(v => v)) {
            if (window.syncStatsToFirebase) window.syncStatsToFirebase();
            GAME_STATE = 'MENU';
            stopBGM();
            document.getElementById('main-menu').classList.remove('hidden');
            document.getElementById('training-overlay').classList.add('hidden');
        }
    }

    // 트레이닝 모드: R키 리셋

    // ?????紐⑤뱶: R?좏깮由ъ뀑
    if (GAME_STATE === 'PLAYING' && currentMode === 'training' && justPressed['KeyR']) {
        trainingReset();
    }

    // 紐⑤뱺 ?占쎈젰 泥섎━媛 ?占쎈궃 ?占쎈젅?좏깮留덌옙?留됱뿉 justPressed 珥덇린?좏깮    
                // [WebRTC Sync 발송]
        if (currentMode === 'multiplayer') {
            if (isHost && window.sendNetworkMessage) {
                window.sendNetworkMessage({
                    type: 'sync',
                    state: {
                        p1: extractSyncData(p1),
                        p2: extractSyncData(p2)
                    }
                });
            } else if (!isHost && window.sendNetworkMessage) {
                window.sendNetworkMessage({
                    type: 'input',
                    keys: keys,
                    justPressed: justPressed
                });
            }
        }

        for (const k in justPressed) justPressed[k] = false;

    requestAnimationFrame(gameLoop);
  } catch(e) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#ff0000';
    ctx.font = 'bold 20px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('ERROR: ' + e.message, 20, 50);
    const stack = (e.stack || '').split('\n');
    stack.forEach((line, i) => ctx.fillText(line, 20, 80 + i * 24));
    // 발사 중 차징량(수위) 시각적 감소
    requestAnimationFrame(gameLoop);
  }
}

// ?占?占??占쎈㈃ ?占쏀솚 濡쒖쭅 ?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?占?
function flashTransition(btnElement, callback) {
    if (typeof audioCtx !== 'undefined' && audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    
    // 踰꾪듉 諛섏쭩?좏깮?占쎄낵
    if (btnElement) {
        const oldBg = btnElement.style.backgroundColor;
        const oldColor = btnElement.style.color;
        const oldTransform = btnElement.style.transform;
        const oldBoxShadow = btnElement.style.boxShadow;
        const oldTransition = btnElement.style.transition;

        btnElement.style.transition = 'all 0.1s';
        btnElement.style.backgroundColor = 'white';
        btnElement.style.color = 'black';
        btnElement.style.transform = 'scale(1.1)';
        btnElement.style.boxShadow = '0 0 30px white';

        setTimeout(() => {
            btnElement.style.transition = oldTransition;
            btnElement.style.backgroundColor = oldBg;
            btnElement.style.color = oldColor;
            btnElement.style.transform = oldTransform;
            btnElement.style.boxShadow = oldBoxShadow;
            
            // 0.3占쎌꽑?앾옙?덊썕?⑥옣?占쎈㈃ ?占쎌씠?占쎌븘?좏깮(釉붾옓)
            setTimeout(() => {
                const flash = document.getElementById('flash-overlay');
                flash.classList.remove('flash-fade');
                flash.classList.add('flash-active');
                
                // 0.3占쎌꽑?앾옙?쒖??좏깮?占쎄컙) ?좏깮?占쎌슜占?援먯껜 占쎌꽑?앾옙??占쎌씤
                setTimeout(() => {
                    try { callback(); } catch(cbErr) { console.error('startGame error:', cbErr); }
                    flash.classList.remove('flash-active');
                    flash.classList.add('flash-fade');
                }, 300);
            }, 300);
        }, 150); // 踰덉찉?좏깮0.15占쎌꽑?앾옙占?
    } else {
        callback();
    }
}

function backToMainMenu(btn) {
    flashTransition(btn, () => {
        document.getElementById('solo-menu').classList.add('hidden');
        document.getElementById('main-menu').classList.remove('hidden');
    });
}

function goToSoloMenu(btn) {
    flashTransition(btn, () => {
        document.getElementById('main-menu').classList.add('hidden');
        document.getElementById('solo-menu').classList.remove('hidden');
    });
}

function openNotesScreen(btn) {
    flashTransition(btn, () => {
        document.getElementById('solo-menu').classList.add('hidden');
        document.getElementById('notes-screen').classList.remove('hidden');
    });
}

function closeNotesScreen(btn) {
    flashTransition(btn, () => {
        document.getElementById('notes-screen').classList.add('hidden');
        document.getElementById('solo-menu').classList.remove('hidden');
    });
}

function backToSoloMenu(btn) {
    if (window.syncStatsToFirebase) window.syncStatsToFirebase();
    flashTransition(btn, () => {
        document.getElementById('char-select-screen').classList.add('hidden');
        document.getElementById('solo-menu').classList.remove('hidden');
    });
}

function backToCharSelect(btn) {
    flashTransition(btn, () => {
        document.getElementById('select-screen').classList.add('hidden');
        document.getElementById('char-select-screen').classList.remove('hidden');
    });
}

function goToChallengeMode(btn) {
    if (!SaveManager.hasAnyCharacterAchievementUnlocked()) {
        alert('캐릭터 업적 중 하나라도 달성해야 챌린지 모드가 해금됩니다!');
        return;
    }
    goToSelectScreen(btn, 'challenge');
}

function goToSelectScreen(btn, mode) {
    flashTransition(btn, () => {
        currentMode = mode || 'vscpu';
        document.getElementById('solo-menu').classList.add('hidden');
        document.getElementById('char-select-screen').classList.remove('hidden');
        // 紐⑤뱶 ?占쎈꺼 ?占쎈뜲?占쏀듃
        const label = document.getElementById('char-select-mode-label');
        if (currentMode === 'training') {
            label.textContent = '자유 트레이닝 모드';
            label.style.color = '#27ae60';
            document.getElementById('cpu-select-block').style.display = 'flex';
        } else if (currentMode === '100man') {
            label.textContent = '100인 베기 기록';
            label.style.color = '#e74c3c';
            document.getElementById('cpu-select-block').style.display = 'none'; // 100??踰좉린 紐⑤뱶??CPU ?좏깮 ?놁쓬
        } else if (currentMode === 'challenge') {
            label.textContent = '🔥 챌린지 모드 🔥';
            label.style.color = '#f39c12';
            document.getElementById('cpu-select-block').style.display = 'flex';
        } else if (currentMode === 'cpuvscpu') {
            label.textContent = 'CPU VS CPU (테스트)';
            label.style.color = '#3498db';
            document.getElementById('cpu-select-block').style.display = 'flex';
        } else {
            label.textContent = 'VS CPU';
            label.style.color = '#95a5a6';
            document.getElementById('cpu-select-block').style.display = 'flex';
        }
        GAME_STATE = 'SELECT';
    });
}

function selectChar(btn, id) {
    if (btn) {
        btn.style.transform = 'scale(0.9)';
        setTimeout(() => btn.style.transform = '', 100);
    }
    selectedCharId = id;
    document.querySelectorAll('.char-select-wrap').forEach((wrap, i) => {
        if(i===0) {
            wrap.querySelectorAll('.char-card').forEach(c => c.classList.remove('selected'));
        }
    });
    document.getElementById('char-' + id).classList.add('selected');
}

function selectCpuChar(btn, id) {
    if (btn) {
        btn.style.transform = 'scale(0.9)';
        setTimeout(() => btn.style.transform = '', 100);
    }
    selectedCpuId = id;
    document.querySelectorAll('#cpu-select-block .char-card').forEach(c => c.classList.remove('selected'));
    document.getElementById('cpu-char-' + id).classList.add('selected');
}

let selectedStageId = 'battlefield';
function selectStage(id) {
    selectedStageId = id;
    document.querySelectorAll('.stage-btn').forEach(b => b.classList.remove('selected'));
    document.getElementById('btn-' + id).classList.add('selected');
}

function goToStageSelect(btn) {
    if (currentMode === 'multiplayer') {
        if (typeof window.confirmCharacterSelection === 'function') {
            window.confirmCharacterSelection(btn);
        }
        return;
    }
    flashTransition(btn, () => {
        document.getElementById('char-select-screen').classList.add('hidden');
        document.getElementById('select-screen').classList.remove('hidden');
    });
}

function startGame(btn) {
    // BGM 시작 (솔로 모드) - 클릭 이벤트 직후에 실행되어야 브라우저 정책에 안 막힘
    const bgmSelect = document.getElementById('solo-bgm-select');
    if (bgmSelect) {
        let val = bgmSelect.value;
        if (val === 'random') {
            const candidates = ['mario', 'ricardo', 'miyako', 'bella', 'noehoeng', 'kuroko', 'ner', 'callisto'];
            val = candidates[Math.floor(Math.random() * candidates.length)];
        }
        playBGM(val);
    }

    flashTransition(btn, () => {
        document.getElementById('select-screen').classList.add('hidden');
        GAME_STATE = 'PLAYING';
        currentStage = stages[selectedStageId] || stages.battlefield;

        window.matchStats = {
            totalDamageDealt: 0,
            totalDamageTaken: 0,
            stampAttacks: 0,
            stocksTaken: 0,
            stocksLost: 0,
            characterPlayed: selectedCharId, // p1 character
            // ?占쎌쟻?좏깮?占쎈옒?좏깮蹂?占쎈뱾
            // ??곸꽑???섏꽑?앸????
            normalAttacks: 0,
            specialsUsed: 0,
            marioInvalidSpecialUsed: false,
            ricardoStacks: 0,
            miyakoBullets: 0,
            bellaSideB: 0,
            noehoengGanggiDamage: 0,
            kurokoDroneMissiles: 0,
            bellaDamageDealt: 0,
            diedInMatch: false,
            matchWon: false,
            is1vs1: (currentMode === 'vscpu' && mobs.length === 0 && p2)
        };

        // 실시간 중계 UI 렌더링
        const trainingOverlay = document.getElementById('training-overlay');
        if (currentMode === 'training') {
            trainingOverlay.classList.remove('hidden');
        } else {
            trainingOverlay.classList.add('hidden');
        }

    finalDeath = { active: false, target: null, timer: 0, shockwaves: [], flash: 0 };
    darkSmokes.length = 0;
    projectiles.length = 0;
    if (typeof summons !== 'undefined') summons.length = 0;
    sparks.length = 0;
    mobs.length = 0;

    const p1IsRealPlayer = currentMode !== 'cpuvscpu';
    if (selectedCharId === 'ricardo') {
        p1 = new Ricardo(400, 300, p1IsRealPlayer);
    } else if (selectedCharId === 'miyako') {
        p1 = new Miyako(400, 300, p1IsRealPlayer);
    } else if (selectedCharId === 'bella') {
        p1 = new Bella(400, 300, p1IsRealPlayer);
    } else if (selectedCharId === 'noehoeng') {
        p1 = new Noehoeng(400, 300, p1IsRealPlayer);
    } else if (selectedCharId === 'kuroko') {
        p1 = new Kuroko(400, 300, p1IsRealPlayer);
    } else if (selectedCharId === 'ner') {
        p1 = new Ner(400, 300, p1IsRealPlayer);
    } else if (selectedCharId === 'callisto') {
        p1 = new Callisto(400, 300, p1IsRealPlayer);
    } else {
        p1 = new Player(400, 300, '#3498db', p1IsRealPlayer);
    }

    const floor = currentStage.mainFloor;

    if (currentMode === '100man') {
        currentStage.platforms = [
            {x: floor.x + 100, y: floor.y - 150, w: 200, h: 10},
            {x: floor.x + floor.w - 300, y: floor.y - 150, w: 200, h: 10},
            {x: floor.x + floor.w/2 - 100, y: floor.y - 300, w: 200, h: 10}
        ];
        p2 = null; // p2는 없음
        enemiesLeft = 100;
        enemiesOnScreen = 0;
        smash100StartTime = Date.now();
        smash100Ended = false;
        document.getElementById('100man-overlay').classList.remove('hidden');
        document.getElementById('100man-result-overlay').classList.add('hidden');
    } else {
        currentStage.platforms = [];
        
        // ?占?占??占쏀깮?좏깮罹먮┃?占쎈줈 CPU(P2) ?占쎌꽦 ?占?占?
        if (selectedCpuId === 'ricardo') {
            p2 = new Ricardo(800, 300, false);
            p2.color = '#e74c3c';
        } else if (selectedCpuId === 'miyako') {
            p2 = new Miyako(800, 300, false);
            p2.color = '#e74c3c';
        } else if (selectedCpuId === 'bella') {
            p2 = new Bella(800, 300, false);
            p2.color = '#e74c3c';
        } else if (selectedCpuId === 'noehoeng') {
            p2 = new Noehoeng(800, 300, false);
            p2.color = '#e74c3c';
        } else if (selectedCpuId === 'kuroko') {
            p2 = new Kuroko(800, 300, false);
            p2.color = '#e74c3c';
        } else if (selectedCpuId === 'ner') {
            p2 = new Ner(800, 300, false);
            p2.color = '#e74c3c';
        } else if (selectedCpuId === 'callisto') {
            p2 = new Callisto(800, 300, false);
            p2.color = '#e74c3c';
        } else {
            p2 = new Player(800, 300, '#e74c3c', false);
        }

        document.getElementById('100man-overlay').classList.add('hidden');
    }

    // ?占쏀넚/?占쏙옙?吏 珥덇린?덈젴?λ컮???좏깮諛곗튂 (respawn ?占쎌텧?占쎈㈃ stocks-- ?占쎌꽌 吏곸젒 ?占쏀똿)
    function placePlayer(p, spawnX) {
        if (!p) return;
        p.stocks = currentMode === '100man' ? 1 : 3; p.damagePct = 0;
        p.x = spawnX; p.y = floor.y - p.h;
        p.vx = 0; p.vy = 0;
        p.isAttacking = false; p.isCountering = false;
        p.counterHit = false;
        p.state = 'normal';
        p.jumpsLeft = p.maxJumps;
        p.isOnFloor = true;
        if (p.buffActive !== undefined) { p.buffActive = false; p.buffTimer = 0; p.buffUsedThisStock = false; p.fatalHitIgnored = false; }
        if (p.midStackAuraActive !== undefined) { p.midStackAuraActive = false; p.midJumpPhase = null; p.midStack = 0; }
    }
    placePlayer(p1, floor.x + floor.w * 0.35);
    placePlayer(p2, floor.x + floor.w * 0.65);

    // ?占쎌옉 臾댁쟻
    p1.setInvincible(2);
    if(p2) p2.setInvincible(2);

    setAiDialogue('start');
    });
}

const mobs = [];

function trainingReset() {
    if (!p1 || !p2) return;
    const floor = currentStage.mainFloor;
    function resetPlayer(p, spawnX) {
        p.damagePct = 0;
        p.x = spawnX; p.y = floor.y - p.h;
        p.vx = 0; p.vy = 0;
        p.isAttacking = false; p.isCountering = false;
        p.counterHit = false;
        p.state = 'normal';
        p.jumpsLeft = p.maxJumps;
        p.isOnFloor = true;
        p.facing = p.isP1 ? 1 : -1;
        if (p.buffActive !== undefined) { p.buffActive = false; p.buffTimer = 0; p.buffUsedThisStock = false; p.fatalHitIgnored = false; }
        if (p.midStackAuraActive !== undefined) { p.midStackAuraActive = false; p.midJumpPhase = null; p.midStack = 0; }
    }
    resetPlayer(p1, floor.x + floor.w * 0.35);
    resetPlayer(p2, floor.x + floor.w * 0.65);
    
    // ?占쏀럺?좏깮珥덇린?좏깮    projectiles.length = 0;
    if (typeof summons !== 'undefined') summons.length = 0;
    sparks.length = 0;
    darkSmokes.length = 0;
    deathLasers.length = 0;
}

requestAnimationFrame(gameLoop);
window.startMultiplayerGameSession = function() {
    // 이전 게임 상태 완전 초기화
    GAME_STATE = 'MENU';
    WINNER = null;
    p1 = null;
    p2 = null;
    projectiles.length = 0;
    sparks.length = 0;
    darkSmokes.length = 0;
    mobs.length = 0;
    if (typeof summons !== 'undefined') summons.length = 0;
    finalDeath = { active: false, target: null, timer: 0, shockwaves: [], flash: 0 };

    currentMode = 'multiplayer';
    currentStage = stages['battlefield'];

    window.matchStats = {
        totalDamageDealt: 0, totalDamageTaken: 0, stampAttacks: 0,
        stocksTaken: 0, stocksLost: 0, characterPlayed: selectedCharId,
        normalAttacks: 0, specialsUsed: 0, marioInvalidSpecialUsed: false,
        ricardoStacks: 0, miyakoBullets: 0, bellaSideB: 0,
        noehoengGanggiDamage: 0, kurokoDroneMissiles: 0, bellaDamageDealt: 0,
        diedInMatch: false, matchWon: false, is1vs1: true
    };

    // Supabase에서 캐릭터 정보 가져오기
    window.supabaseClient.from('rooms').select('p1Char, p2Char').eq('id', currentRoomId).single()
    .then(({ data, error }) => {
        if (error) { console.error("캐릭터 정보 로드 실패:", error); return; }
        const p1Char = data.p1Char;
        const p2Char = data.p2Char;

        function createChar(id, x, y, isReal) {
            if (id === 'ricardo') return new Ricardo(x, y, isReal);
            if (id === 'miyako')  return new Miyako(x, y, isReal);
            if (id === 'bella')   return new Bella(x, y, isReal);
            if (id === 'noehoeng') return new Noehoeng(x, y, isReal);
            if (id === 'kuroko')  return new Kuroko(x, y, isReal);
            if (id === 'ner')     return new Ner(x, y, isReal);
            if (id === 'callisto') return new Callisto(x, y, isReal);
            if (id) console.warn('알 수 없는 캐릭터 id:', id);
            return new Player(x, y, '#3498db', isReal);
        }

        p1 = createChar(p1Char, 400, 300, isHost);
        p2 = createChar(p2Char, 800, 300, !isHost);

        // 카메라 강제 리셋
        if (typeof camera !== 'undefined') {
            camera.x = 0; camera.y = 0;
            camera.targetX = 0; camera.targetY = 0;
            camera.zoom = 1; camera.targetZoom = 1;
        }

        // 대기실 UI 닫기
        document.getElementById('bgm-roulette-container').style.display = 'none';
        document.getElementById('multi-waiting-room').classList.add('hidden');

        // 바로 게임 시작
        GAME_STATE = 'PLAYING';
        p1.setInvincible(2);
        p2.setInvincible(2);
        setAiDialogue('start');
    });
};

// multiplayer.js에서 let p1/p2에 접근하기 위한 헬퍼
window.getMultiPlayers = function() { return { p1, p2 }; };

function extractSyncData(p) {
    if (!p) return null;
    
    // 공격 이펙트/판정 시각화를 위한 hitbox 정보만 안전하게 추출 (무한 참조 방지)
    let safeHitbox = null;
    if (p.activeHitbox) {
        if (Array.isArray(p.activeHitbox)) {
            safeHitbox = p.activeHitbox.map(hb => ({ x: hb.x, y: hb.y, w: hb.w, h: hb.h }));
        } else {
            safeHitbox = { x: p.activeHitbox.x, y: p.activeHitbox.y, w: p.activeHitbox.w, h: p.activeHitbox.h };
        }
    }
    
    let safeAttackData = null;
    if (p.attackData) {
        safeAttackData = {
            startup: p.attackData.startup,
            active: p.attackData.active,
            endlag: p.attackData.endlag,
            color: p.attackData.color
        };
    }

    return {
        x: p.x, y: p.y, vx: p.vx, vy: p.vy,
        state: p.state, stateTimer: p.stateTimer, facing: p.facing,
        damagePct: p.damagePct, stocks: p.stocks,
        isInvincible: p.isInvincible, invincibleTimer: p.invincibleTimer,
        currentAttack: p.currentAttack,
        _currentAttackKey: p._currentAttackKey,
        currentAttackIndex: p.currentAttackIndex,
        isChargingFludd: p.isChargingFludd, fluddCharge: p.fluddCharge,
        
        // 렌더링용 어택 이펙트/스매시 차징 상태 동기화 추가
        isAttacking: p.isAttacking,
        attackPhase: p.attackPhase,
        attackPhaseTime: p.attackPhaseTime,
        attackData: safeAttackData,
        activeHitbox: safeHitbox,
        isChargingSmash: p.isChargingSmash,
        smashChargeTimer: p.smashChargeTimer
    };
}



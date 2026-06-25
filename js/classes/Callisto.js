class Callisto extends Player {
    constructor(x, y, isRealPlayer) {
        // 치명적 조작 버그 원인: Player의 생성자는 (x, y, color, isP1) 입니다.
        // isRealPlayer가 color 자리로 들어가버려서 isP1이 undefined가 되어 조작이 안 됐던 것입니다.
        super(x, y, '#ffffff', isRealPlayer);
        this.color = '#ffffff'; 
        // 움직임이 안 되던 버그 수정: Player 클래스의 표준 변수명(walkSpeed, runSpeed, jumpVel)을 명시적으로 사용합니다.
        this.walkSpeed = 260; 
        this.runSpeed = 460;
        this.jumpVel = -650; 
        this.weight = 120; // 치명적 버그 수정: 1.1로 되어 있어서 넉백을 비정상적으로 많이 받았음 (기본 100 기준 120)
        
        // 생체재료 (최대 200)
        this.biomaterial = 0;
        this.downBCooldown = 0;
        this.paejangUsed = false; // 스톡당 1회 폐장 사용 여부
        this.paejangGlobalTimer = 0; // 폐장 적중 시 전역 찌르기 지속시간 (6초)
        this.paejangTickTimer = 0; // 전역 찌르기 간격 타이머
        this.activePaejangTraps = []; // 화면에 그려질 전역 가시들
        
        // 피드백 반영: 평타(찌르기) 및 앞 강공격(내려찍기) 공격 데이터 추가
        this._attackTable = {
            'jab': {
                name: '뼈 가시 찌르기',
                startup: 0.02, 
                active: 0.15,
                endlag: 0.15, 
                damage: 2,
                baseKb: 200,     // 넉백 대폭 상향
                kbScaling: 30,
                angleDeg: 35, 
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    let forwardOffset = prog * 60; 
                    return {
                        x: p.x + (p.facing === 1 ? -5 + forwardOffset : -27 - forwardOffset),
                        y: p.y + 10,
                        w: 70, 
                        h: 30
                    };
                }
            },
            'ftilt': {
                name: '가시 내려찍기',
                startup: 0.02, 
                active: 0.15,
                endlag: 0.3,
                damage: 4,
                baseKb: 340,     // 넉백 대폭 상향
                kbScaling: 50,
                angleDeg: 45, // 피드백 반영: 앞 아래로 꽂음 (메테오 스매시 판정)
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    let angle = -Math.PI * 0.7 + prog * (Math.PI * 0.6);
                    let hiltX = 20 + prog * 10;
                    let hiltY = -20 + prog * 50;
                    
                    let tipX = hiltX - Math.sin(angle) * 70;
                    let tipY = hiltY + Math.cos(angle) * 70;
                    
                    let minX = Math.min(hiltX, tipX);
                    let maxX = Math.max(hiltX, tipX);
                    let minY = Math.min(hiltY, tipY);
                    let maxY = Math.max(hiltY, tipY);
                    
                    let w = maxX - minX + 20; 
                    let h = maxY - minY + 20;
                    let localX = minX - 10;
                    let localY = minY - 10;
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + localY,
                        w: w,
                        h: h
                    };
                }
            },
            'utilt': {
                name: '위로 휘두르기',
                startup: 0.05, 
                active: 0.15,
                endlag: 0.2,
                damage: 5,
                baseKb: 320,     // 넉백 대폭 상향
                kbScaling: 46,
                angleDeg: -90, // 피드백 반영: 위로
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    // 피드백 반영: 애니메이션의 오버헤드 스윙 각도(0.5 ~ 1.6)를 따라가도록 히트박스 계산
                    let angle = Math.PI * 0.5 + prog * Math.PI * 1.1;
                    let hiltX = 20;
                    let hiltY = 20;
                    
                    // 검 길이 약 70을 적용하여 검 끝(tip)의 좌표 계산
                    let tipX = hiltX - Math.sin(angle) * 70;
                    let tipY = hiltY + Math.cos(angle) * 70;
                    
                    let minX = Math.min(hiltX, tipX);
                    let maxX = Math.max(hiltX, tipX);
                    let minY = Math.min(hiltY, tipY);
                    let maxY = Math.max(hiltY, tipY);
                    
                    let w = maxX - minX + 30; // 두께감 부여
                    let h = maxY - minY + 30;
                    let localX = minX - 15;
                    let localY = minY - 15;
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + localY,
                        w: w,
                        h: h
                    };
                }
            },
            'dtilt': {
                name: '가시 수평 찍기',
                startup: 0.05, 
                active: 0.15,
                endlag: 0.2,
                damage: 3,
                baseKb: 270,     // 넉백 대폭 상향
                kbScaling: 40,
                angleDeg: -90, // 피드백 반영: 위로
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    let downOffset = prog * 20; 
                    let hiltY = 15 + downOffset;
                    
                    let w = 70; 
                    let localX = -5; 
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + hiltY - 5,
                        w: w,
                        h: 25
                    };
                }
            },
            'dash': {
                name: '가시 슬라이드',
                startup: 0.1, 
                active: 0.2,
                endlag: 0.3,
                damage: 4,
                baseKb: 360,     // 넉백 대폭 상향
                kbScaling: 54,
                angleDeg: -45, // 피드백 반영: 위로 띄움
                onStart: (p) => {
                    p.vx = p.facing * 700;
                },
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    let w = 70; // 검 실제 길이(100 * 0.7)에 맞춤
                    let localX = 10 + prog * 20; 
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + p.h - 20,
                        w: w,
                        h: 20
                    };
                }
            },
            'dsmash': {
                name: '수평으로 들었다가 강하게 내려찍기',
                startup: 0.1, 
                active: 0.1, 
                endlag: 0.35,
                damage: 9,
                baseKb: 360,
                kbScaling: 65,
                angleDeg: 80, // 바닥으로 꽂아버리는 메테오 스매시
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    // 수평(-90도)에서 수직(0도)으로 호를 그리며 찍어내림
                    let angle = -Math.PI / 2 + prog * (Math.PI / 2);
                    let hiltX = 15;
                    let hiltY = -40 + prog * 75;
                    
                    let tipX = hiltX - Math.sin(angle) * 70;
                    let tipY = hiltY + Math.cos(angle) * 70;
                    
                    let minX = Math.min(hiltX, tipX);
                    let maxX = Math.max(hiltX, tipX);
                    let minY = Math.min(hiltY, tipY);
                    let maxY = Math.max(hiltY, tipY);
                    
                    let w = maxX - minX + 20;
                    let h = maxY - minY + 20;
                    let localX = minX - 10;
                    let localY = minY - 10;
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + localY,
                        w: w,
                        h: h
                    };
                }
            },
            'usmash': {
                name: '가시 위로 찌르기',
                startup: 0.1, 
                active: 0.15,
                endlag: 0.35,
                damage: 10,
                baseKb: 360,
                kbScaling: 60,
                angleDeg: -90, // 수직 위
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    let upOffset = prog * 90; 
                    let w = 40;
                    let h = 70; // 시각적 검 길이(100 * 0.7)에 맞춤
                    
                    // 검이 Y=20부터 시작해서 위로 70만큼 뻗음
                    return {
                        x: p.x + (p.facing === 1 ? -5 : p.w + 5 - w),
                        y: p.y - 50 - upOffset, // top of the sword
                        w: w,
                        h: h
                    };
                }
            },
            'fsmash': {
                name: '가시 강하게 찌르기',
                startup: 0.05, // 0.15 -> 0.05 발동 속도 대폭 증가
                active: 0.05,  // 0.15 -> 0.05 찌르는 속도 대폭 증가
                endlag: 0.35,
                damage: 9,
                baseKb: 380,
                kbScaling: 65,
                angleDeg: -35,
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0;
                    if (prog > 1) prog = 1;
                    
                    let forwardOffset = prog * 60; 
                    let localX = -10 + forwardOffset;
                    let w = 70; // 100 -> 70
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + 5,
                        w: w,
                        h: 35
                    };
                }
            },
            'nair': {
                name: '검날로 한바퀴 휘두르기',
                startup: 0.05, active: 0.25, endlag: 0.2, damage: 5, baseKb: 250, kbScaling: 35, angleDeg: 45,
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0; if (prog > 1) prog = 1;
                    
                    // 회전하는 검의 각도 (0 ~ 360도)
                    let angle = prog * Math.PI * 2;
                    let hiltX = 19; let hiltY = 21;
                    
                    // 검은 기본적으로 +Y축(아래) 방향으로 그려지므로 회전 반영
                    let tipX = hiltX - Math.sin(angle) * 70;
                    let tipY = hiltY + Math.cos(angle) * 70;
                    
                    let minX = Math.min(hiltX, tipX); let maxX = Math.max(hiltX, tipX);
                    let minY = Math.min(hiltY, tipY); let maxY = Math.max(hiltY, tipY);
                    
                    let w = maxX - minX + 30; let h = maxY - minY + 30;
                    let localX = minX - 15; let localY = minY - 15;
                    return { x: p.x + (p.facing === 1 ? localX : p.w - localX - w), y: p.y + localY, w: w, h: h };
                }
            },
            'fair': {
                name: '가시 크게 올려치기',
                startup: 0.08, active: 0.2, endlag: 0.3, damage: 6, baseKb: 300, kbScaling: 45, angleDeg: -45,
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0; if (prog > 1) prog = 1;
                    
                    // 몸 뒤쪽 아래부터 위쪽 앞까지 거대하게 호를 그림
                    let swingAngle = Math.PI * 0.25 - prog * Math.PI; 
                    let hiltX = 19; let hiltY = 21;
                    
                    let tipX = hiltX - Math.sin(swingAngle) * 70;
                    let tipY = hiltY + Math.cos(swingAngle) * 70;
                    
                    let minX = Math.min(hiltX, tipX); let maxX = Math.max(hiltX, tipX);
                    let minY = Math.min(hiltY, tipY); let maxY = Math.max(hiltY, tipY);
                    
                    let w = maxX - minX + 30; let h = maxY - minY + 30;
                    let localX = minX - 15; let localY = minY - 15;
                    return { x: p.x + (p.facing === 1 ? localX : p.w - localX - w), y: p.y + localY, w: w, h: h };
                }
            },
            'uair': {
                name: '가시 위로 올리기',
                startup: 0.05, active: 0.15, endlag: 0.2, damage: 7, baseKb: 260, kbScaling: 45, angleDeg: -90,
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0; if (prog > 1) prog = 1;
                    // 검의 중앙(19)을 잡고 수평(가로)으로 눕힌 상태!
                    let upOffset = prog * 40;
                    let w = 70; let h = 30; // 가로 70, 두께 30
                    let localX = 19 - w/2;
                    let localY = 0 - upOffset - h; 
                    return { x: p.x + (p.facing === 1 ? localX : p.w - localX - w), y: p.y + localY, w: w, h: h };
                }
            },
            'dair': {
                name: '가시 아래로 내리기',
                startup: 0.08, active: 0.15, endlag: 0.2, damage: 7, baseKb: 260, kbScaling: 45, angleDeg: 90,
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0; if (prog > 1) prog = 1;
                    // 검의 중앙(19)을 잡고 수평(가로)으로 눕힌 상태!
                    let downOffset = prog * 40;
                    let w = 70; let h = 30; // 가로 70, 두께 30
                    let localX = 19 - w/2;
                    let localY = 42 + downOffset;
                    return { x: p.x + (p.facing === 1 ? localX : p.w - localX - w), y: p.y + localY, w: w, h: h };
                }
            },
            'bair': {
                name: '가시 뒤로 찌르기',
                startup: 0.05, active: 0.15, endlag: 0.2, damage: 8, baseKb: 300, kbScaling: 40, angleDeg: 135,
                hitbox: (p) => {
                    let d = p.attackData;
                    let prog = (p.attackPhaseTime - d.startup) / d.active;
                    if (prog < 0) prog = 0; if (prog > 1) prog = 1;
                    
                    let hiltX = 20 - prog * 60; // 뒤로 60 찌름
                    let w = 70; let h = 30;
                    let localX = hiltX - w; // 검이 뒤(-X)를 향함
                    
                    return { x: p.x + (p.facing === 1 ? localX : p.w - localX - w), y: p.y + 5, w: w, h: h };
                }
            },
            'downB': {
                name: '신체관극',
                startup: 0.15, active: 0.2, endlag: 0.5, damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
                isGrabAttack: true, // 적중 시 상대를 찌르고 3초 포박
                onStart: (p) => {
                    p._downBTrapSpawned = false;
                },
                hitbox: (p) => {
                    let w = 140; let h = 60; // 전방으로 조금 긴 네모박스 (200에서 140으로 축소)
                    return { x: p.x + (p.facing === 1 ? p.w : -w), y: p.y + p.h - 60, w: w, h: h };
                }
            },
            'upB': {
                name: '대회전 도약',
                startup: 0.4, active: 0.2, endlag: 0.3, damage: 10, baseKb: 140, kbScaling: 35, angleDeg: 75,
                hitbox: (p) => {
                    // 주변 전체를 커버하는 넓은 판정 (검을 한 바퀴 휘두름)
                    return { x: p.x - 60, y: p.y - 40, w: p.w + 120, h: p.h + 80 }; 
                }
            },
            'sideB': {
                name: '가시 잡기', // 이름 변경 (main.js의 기본 잡기와 분리)
                startup: 0.1, active: 0.8, endlag: 0.4, 
                damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0, // 첫 타격은 데미지/넉백 없이 속박만
                isGrabAttack: true, // 추가: 공격 종료 시 강제 releaseGrab 호출
                onStart: (p) => {
                    p.vx = p.facing * 600; // 사용 시 앞으로 대쉬
                },
                hitbox: (p) => {
                    let w = 40; let h = 40;
                    return { x: p.x + (p.facing === 1 ? p.w : -w), y: p.y, w: w, h: h };
                }
            },
            'paejang': {
                name: '폐장',
                startup: 0.1, active: 1.5, endlag: 0.6,
                damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
                isGrabAttack: true,
                onStart: (p) => {
                    p.vx = p.facing * 800; // 전방을 향해 쾌속 대쉬 찌르기
                    p._paejangStage = 0;
                },
                hitbox: (p) => {
                    if (p.attackPhase === 'active' && !p.grabTarget) {
                        return { x: p.x + (p.facing === 1 ? p.w : -80), y: p.y, w: 80, h: p.h };
                    }
                    return null;
                }
            },
            'neutralB_t1': {
                name: '대쉬 찌르기',
                startup: 0.1, active: 0.15, endlag: 0.25, damage: 5, baseKb: 150, kbScaling: 20, angleDeg: 45,
                onStart: (p) => {
                    p.vx = p.facing * 500; // 살짝 대쉬하면서 찌르기
                },
                hitbox: (p) => {
                    let w = 80; let h = 30;
                    return { x: p.x + (p.facing === 1 ? p.w : -w), y: p.y + 10, w: w, h: h };
                }
            },
            'neutralB_t2': {
                name: '거대화 내려찍기',
                startup: 0.1, active: 0.8, endlag: 0.4, damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0, // 피드백 반영: 넉백 없이 바닥으로 끌고 오는 잡기로 변경
                onStart: (p) => { p._t2DamageApplied = false; },
                hitbox: (p) => {
                    let d = p.attackData;
                    let pTime = p.attackPhaseTime;
                    if (p.attackPhase !== 'active') return null;

                    let prog = Math.min((pTime - d.startup) / (d.active * 0.15), 1.0); // 15%로 속도 대폭 상향
                    if (prog >= 1.0) return null; // 꽂힌 후에는 공격판정 없음

                    // 수직 위(-Math.PI) -> 수평(-Math.PI/2)
                    let angle = -Math.PI + Math.pow(prog, 2) * (Math.PI / 2);
                    let scale = p.chargeMult || 1.0;
                    
                    let tipX = 19 - (70 * scale) * Math.sin(angle);
                    let tipY = 21 + (70 * scale) * Math.cos(angle);
                    
                    let minX = Math.min(19, tipX);
                    let maxX = Math.max(19, tipX);
                    let minY = Math.min(21, tipY);
                    let maxY = Math.max(21, tipY);
                    
                    let w = maxX - minX + 20;
                    let h = maxY - minY + 20;
                    let localX = minX - 10;
                    let localY = minY - 10;
                    
                    return {
                        x: p.x + (p.facing === 1 ? localX : p.w - localX - w),
                        y: p.y + localY,
                        w: w,
                        h: h
                    };
                }
            },
            'neutralB_t3': {
                name: '티비아의 멜로디', 
                startup: 0.1, active: 2.0, endlag: 0.6, // 총 2.7초의 거대한 시네마틱
                damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
                isGrabAttack: true, 
                onStart: (p) => {
                    p.attackData.endlag = 0.6; // 기본값 복구
                    p._t3Scale = 1.0;
                    p._t3HitFlag = false;
                    p._t3Failed = false;
                    p._t3Damage1 = false;
                    p._t3Damage2 = false;
                    p._t3StepBack = false;
                    p._t3Leap = false;
                    p._t3Final = false;
                    p._t3PinnedX = null;
                    p._t3PinnedY = null;
                },
                hitbox: (p) => {
                    let w = 75; let h = 60; // 피드백 반영: 찌르기 판정(히트박스) 크기 상향
                    return { x: p.x + (p.facing === 1 ? p.w : -w), y: p.y, w: w, h: h };
                }
            }
        };
    }

    respawn() {
        super.respawn();
        this.paejangUsed = false;
        this.paejangGlobalTimer = 0;
        this.activePaejangTraps = [];
    }

    update(delta, keys, justPressed, isP1) {
        if (this.downBCooldown > 0) {
            this.downBCooldown -= delta;
            if (this.downBCooldown <= 0) {
                this.downBCooldown = 0;
                this.hitFlashTimer = 0.1;
            }
        }
        
        let wasActive = this.attackPhase === 'active';
        super.update(delta, keys, justPressed, isP1);

        // 폐장 전역 공격 로직 (단발성, 6초간 매달림)
        if (this._paejangGlobalTrigger) {
            this._paejangGlobalTrigger = false;
            
            let targets = [];
            if (typeof p1 !== 'undefined' && p1 !== this && p1.state !== 'dead_waiting') targets.push(p1);
            if (typeof p2 !== 'undefined' && p2 !== this && p2.state !== 'dead_waiting') targets.push(p2);
            if (typeof mobs !== 'undefined') {
                for (let m of mobs) {
                    if (m.active && m.state !== 'dead_waiting') targets.push(m);
                }
            }
            
            for (let target of targets) {
                let cx = target.cx;
                let floorY = target.y + target.h; // 공중에 있어도 현재 높이를 기준으로 박힘
                
                let dir = (cx > this.cx) ? 1 : -1;
                let spikeH = 240;
                
                // 가시 생성 (위치: 대상의 바로 아래)
                let p = new Projectile('callisto_impalement', cx - 10, floorY - spikeH, dir, this);
                projectiles.push(p);
                                // 찌르기 데미지 적용 (피해 없음, 속박만)
                    target.takeDamage(0, 0, 0, 90, false); 
                    sparks.push({x: cx, y: target.cy, life: 0.3, maxLife: 0.3, color: '#8b0000', size: 50});
                
                // 공중/지상 상관없이 즉시 매달기 (잡혀있는 대상 포함 모두 속박)
                target.isImpaled = true;
                target.impaleTimer = 6.0; // 6초간 유지
                
                target.impaleX = target.x;
                target.impaleY = target.y;
                target.vx = 0; target.vy = 0;
            }
        }
        
        if (this.isAttacking && this._currentAttackKey === 'sideB' && this.attackPhase === 'endlag' && !this.grabTarget) {
            // 실패 시 후딜레이 50% 증가 (시간이 1.5배 걸리도록 진행도를 차감)
            this.attackPhaseTime -= delta * (1 / 3);
        }
        
        if (this.isAttacking && this._currentAttackKey === 'neutralB_t1' && this.attackPhase === 'endlag' && this._t1HitFlag) {
            // 적중 시 후딜레이가 2배로 증가하여 혼자만 강한 딜레이에 걸리는 느낌
            this.attackPhaseTime -= delta * 0.5;
            
            // 후딜레이 초반에 강하게 뒤로 빠지기
            let d = this.attackData;
            let endlagProg = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
            if (endlagProg < 0.5) {
                this.vx = -this.facing * 400 * (1 - (endlagProg / 0.5));
            }
        }

        if (this.state === 'dead_waiting') return;
    }

    onTargetHit(target, damage) {
        // 생체재료 수급 (적중 시 1~7 랜덤 획득)
        let gain = Math.floor(Math.random() * 7) + 1;
        this.biomaterial = Math.min(200, this.biomaterial + gain);
    }

    startSpecial(key) {
        if (key === 'downB') {
            if (this.biomaterial >= 180 && !this.paejangUsed) {
                // 폐장 발동
                this.paejangUsed = true;
                this.startAttack('paejang');
            } else {
                if (this.downBCooldown > 0) return;
                if (this.biomaterial >= 20) {
                    this.biomaterial -= 20;
                    this.downBCooldown = 14.0;
                    this.startAttack('downB');
                }
            }
        } else if (key === 'upB') {
            this.vy = -850; // 거의 수직 높은 점프 (기존 -750에서 상향)
            this.vx = this.facing * 200; // 약간 보는 방향으로 이동 (기존 300에서 감소)
            this.startAttack('upB');
        } else if (key === 'sideB') {
            this.startAttack('sideB');
            if (this.biomaterial >= 120) {
                this.isEnhancedSideB = true;
                // 강화판은 연출 시간이 길기 때문에 active 시간을 동적으로 1.2초로 늘려줌
                this.attackData = Object.assign({}, this.attackData);
                this.attackData.active = 1.2;
            } else {
                this.isEnhancedSideB = false;
            }
        } else if (key === 'neutralB') {
            if (this.biomaterial < 100) {
                this._neutralTier = 1;
                this.startAttack('neutralB_t1');
            } else if (this.biomaterial < 200) {
                this._neutralTier = 2;
                this.startSmashCharge('neutralB_t2'); // 차징 가능
                this.smashMaxChargeTime = 2.5; // 피드백 반영: 차징 속도 기존 대비 10% 상향 (2.8초 -> 2.5초)
                this.smashMaxChargeMult = 2.5; // 최대 2.5배까지 거대해짐
            } else {
                this._neutralTier = 3;
                this.biomaterial -= 30; // 빗나갔을 때의 페널티 (-30) 선 차감
                this.startAttack('neutralB_t3');
            }
        }
    }

    updateAttack(delta) {
        super.updateAttack(delta);
        if (!this.isAttacking) return;
        
        let d = this.attackData;
        let pTime = this.attackPhaseTime;
        let key = this._currentAttackKey;

        // onStart 콜백 지원 (startup 진입 시 1회 호출)
        if (this.attackPhase === 'startup' && pTime <= delta) {
            this._grabRegistered = false; // 새로운 공격 시작 시 초기화
            // 플래그들 확실히 초기화
            this._sideBHit1 = false; this._sideBThrow = false;
            this._t3HitFlag = false; this._t3Smash1 = false; this._t3Jump = false; this._t3Final = false;
            if (d.onStart) d.onStart(this);
        }

        // neutralB_t1 추가 수급 및 살점 뜯기 이펙트
        if (key === 'neutralB_t1' && this.hitLanded && !this._t1HitFlag) {
            this._t1HitFlag = true;
            this.biomaterial = Math.min(200, this.biomaterial + 12);
            if (this.hitTargets && this.hitTargets.size > 0 && typeof sparks !== 'undefined') {
                let t = Array.from(this.hitTargets)[0];
                for (let i = 0; i < 15; i++) {
                    sparks.push({
                        x: t.cx, y: t.cy, 
                        life: 0.5 + Math.random() * 0.3, maxLife: 0.8, 
                        color: '#8b0000', size: 5 + Math.random() * 15,
                        vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300
                    });
                }
            }
        }
        if (key === 'neutralB_t1' && this.attackPhase === 'startup') this._t1HitFlag = false;

        // 커스텀 잡기 대상 등록 (거리 제한 추가: 투사체/트랩으로 인한 맵 건너편 대상 잡기 방지)
        if (this.hitLanded && !this.grabTarget && !this._grabRegistered && this.hitTargets && this.hitTargets.size > 0 && (key === 'sideB' || key === 'neutralB_t3' || key === 'neutralB_t2' || key === 'downB' || key === 'paejang')) {
            let t = Array.from(this.hitTargets)[0];
            // 대상과의 거리가 충분히 가까울 때만 잡기 성립 (X축 150 이내, downB는 전방 판정이 기니까 250까지 허용)
            let maxDist = (key === 'downB' || key === 'paejang') ? 250 : 150;
            if (Math.abs(t.cx - this.cx) < maxDist) {
                this.grabTarget = t;
                this.grabTarget.state = 'grabbed'; // 강제 속박 상태로 변경
                this.grabTarget.grabbedBy = this;
                this._grabRegistered = true; // 중복 잡기 방지
                
                // 피드백 반영: 거리에 따라 늦게 적중 시 애니메이션이 중간부터 시작되어 적이 허공에 뜨는 버그 수정
                // 잡기에 성공하면 즉시 애니메이션 타이머를 active 시작점으로 초기화하여 찌르기부터 완벽히 재생되게 함
                this.attackPhaseTime = this.attackData.startup;
                
                // 피드백 반영: 티비아 외에는 생체재료를 소모하지 않음 (강화 조건으로만 사용)
            }
        }

        // 잡기 연출 로직 (sideB, neutralB_t3)
        if (!this.grabTarget && key === 'sideB' && this.attackPhase === 'active') {
            let activeProg = (pTime - d.startup) / d.active;
            // 실패 시 처음에만 히트박스를 활성화하고 곧바로(15% 지점) 지움
            if (activeProg > 0.15 && this.activeHitbox) {
                this.activeHitbox = null;
            }
            // 전체 지속시간(0.8초)의 50%인 0.4초 동안 가만히 있다가 헛스윙 없이 즉시 후딜레이로 넘어감
            if (activeProg >= 0.5) {
                this.attackPhase = 'endlag';
                this.attackPhaseTime = d.startup + d.active;
            }
        } else if (!this.grabTarget && key === 'paejang' && this.attackPhase === 'active') {
            let activeProg = (pTime - d.startup) / d.active;
            if (activeProg > 0.15 && this.activeHitbox) this.activeHitbox = null;
            // 폐장 실패 처리: 잠시 대기 후 바로 endlag로 넘어가며 20 감소
            if (activeProg >= 0.3) {
                this.attackPhase = 'endlag';
                this.attackPhaseTime = d.startup + d.active;
                this.biomaterial = Math.max(0, this.biomaterial - 20); // 적중 실패 페널티
            }
        } else if (this.grabTarget && (key === 'sideB' || key === 'neutralB_t3' || key === 'neutralB_t2' || key === 'downB' || key === 'paejang')) {
            this.activeHitbox = null; // 판정 잔상 제거
            let t = this.grabTarget;
            let totalActive = d.active;
            let activeProg = Math.min((pTime - d.startup) / totalActive, 1.0);
            
            if (key === 'sideB') {
                if (this.isEnhancedSideB) {
                    // 강화 형태 연출 (총 1.2초)
                    if (activeProg < 0.2) {
                        // 0.0 ~ 0.2: 지면에서 정확히 앞으로 찌른 상태 유지
                        let angle = -Math.PI / 2; // -90도 (정면)
                        let tipX = 20 - 60 * Math.sin(angle); // 검 길이 보정 85 -> 60
                        let tipY = 20 + 60 * Math.cos(angle);
                        t.x = (this.facing === 1) ? (this.x + tipX - t.w/2) : (this.x + this.w - tipX - t.w/2);
                        t.y = this.y + tipY - t.h/2;
                    } else if (activeProg < 0.4) {
                        // 0.2 ~ 0.4: 서서히 대각선 위로 올림 (검 끝에 꽂힌 채로 따라감)
                        let liftProg = (activeProg - 0.2) / 0.2; // 0 to 1
                        let angle = -Math.PI / 2 - liftProg * (Math.PI / 4); // -90 -> -135 (대각선 위)
                        let tipX = 20 - 60 * Math.sin(angle);
                        let tipY = 20 + 60 * Math.cos(angle);
                        t.x = (this.facing === 1) ? (this.x + tipX - t.w/2) : (this.x + this.w - tipX - t.w/2);
                        t.y = this.y + tipY - t.h/2;
                    } else {
                        // 0.4 이후: 다 들어올린 상태 유지 (-135도)
                        let angle = -Math.PI * 3/4; // -135도
                        let tipX = 20 - 60 * Math.sin(angle);
                        let tipY = 20 + 60 * Math.cos(angle);
                        t.x = (this.facing === 1) ? (this.x + tipX - t.w/2) : (this.x + this.w - tipX - t.w/2);
                        t.y = this.y + tipY - t.h/2;
                    }
                    
                    if (this.attackPhase === 'active') {
                        // 피터지는 데미지 (0.5에 발생 - 약 0.6초)
                        if (activeProg >= 0.5 && !this._sideBHit1) { 
                            this._sideBHit1 = true; 
                            t.takeDamage(6, 0, 0, 0, false); 
                            sparks.push({x: t.cx, y: t.cy, life: 0.4, maxLife: 0.4, color: '#8b0000', size: 100});
                        }
                        
                        // 딜레이 후 던지기 (0.8에 발생 - 약 0.96초)
                        if (activeProg >= 0.8 && !this._sideBThrow) {
                            this._sideBThrow = true;
                            // 넉백 조정: 초반부터 휙 날아가도록 baseKb 상향
                            let throwDmg = this.isEnhancedSideB ? 12 : 6;
                            let res = t.takeDamage(throwDmg, 750, 30, this.facing === 1 ? -135 : -45, false);
                            if (res && res.hit) { t.vx = res.vx; t.vy = res.vy; }
                            this.releaseGrab();
                        }
                    }
                } else {
                    // 일반 형태: 잠깐 딜레이 후 등 뒤로 날림
                    t.x = this.x + (this.facing === 1 ? 20 : -20 - t.w);
                    t.y = this.y;
                    if (this.attackPhase === 'active') {
                        // 일반판: 0.5 비율(약 0.4초)에 아주 일찍 던짐
                        if (activeProg >= 0.5 && !this._sideBThrow) {
                            this._sideBThrow = true;
                            // 넉백 조정: 초반부터 휙 날아가도록 baseKb 상향
                            let res = t.takeDamage(10, 600, 20, this.facing === 1 ? -135 : -45, false);
                            if (res && res.hit) { t.vx = res.vx; t.vy = res.vy; }
                            this.releaseGrab();
                        }
                    }
                }
            } else if (key === 'downB') {
                if (!this._downBTrapSpawned) {
                    this._downBTrapSpawned = true;
                    // 트랩이 항상 바닥에서 솟구치는 느낌을 주기 위해 바닥(floorY) 계산
                    let floorY = (typeof currentStage !== 'undefined' && currentStage.mainFloor) ? currentStage.mainFloor.y : 520;
                    if (this.isOnFloor) floorY = this.y + this.h;
                    else if (t.isOnFloor) floorY = t.y + t.h;
                    
                    let spikeH = 240;
                    let cx = t.cx;
                    // 트랩 생성: 바닥에서 spikeH만큼 뺀 위치가 y (baseY가 바닥이 됨)
                    projectiles.push(new Projectile('callisto_impalement', cx - 10, floorY - spikeH, this.facing, this));
                    
                    // 적을 신체관극 가시의 정중앙에 매달리도록 이동
                    // 가시는 바닥(cx, floorY)을 기준으로 15도(Math.PI/12) 기울어짐
                    // 중간 지점은 가시 길이(240)의 절반인 120 지점
                    let rad = Math.PI / 12;
                    let localY = -120; // 솟구치는 방향
                    let deltaX = Math.sin(rad) * -localY * this.facing;
                    let deltaY = Math.cos(rad) * localY;
                    
                    t.isImpaled = true;
                    t.impaleTimer = 3.5; // 3.5초간 유지
                    // 적의 새로운 중앙 좌표
                    let targetCx = cx + deltaX;
                    let targetCy = floorY + deltaY;
                    t.impaleX = targetCx - t.w / 2;
                    t.impaleY = targetCy - t.h / 2;
                    
                    // 칼리스토의 잡기는 즉시 종료하고 자유롭게 움직일 수 있도록 함
                    this.releaseGrab();
                    
                    // Callisto의 모션은 endlag로 넘김
                    this.attackPhase = 'endlag';
                    this.attackPhaseTime = d.startup + d.active;
                }
            } else if (key === 'paejang') {
                this.vx = 0; // 잡은 즉시 정지
                if (activeProg < 0.2) {
                    // 대상 앞쪽 바닥
                    t.x = this.x + (this.facing === 1 ? this.w : -t.w);
                    t.y = this.y + this.h - t.h;
                } else if (activeProg < 0.4) {
                    // 대각선 위로 들어올림
                    let lift = (activeProg - 0.2) / 0.2;
                    let targetX = this.x + (this.facing === 1 ? 60 : -60 - t.w);
                    let targetY = this.y - 40;
                    t.x = this.x + (this.facing === 1 ? this.w : -t.w) + (targetX - (this.x + (this.facing === 1 ? this.w : -t.w))) * lift;
                    t.y = (this.y + this.h - t.h) + (targetY - (this.y + this.h - t.h)) * lift;
                } else {
                    if (activeProg >= 0.6) {
                        // 0.6 지점(거대화)부터 거대화된 검의 중앙에 대상 위치 고정
                        t.x = this.x + (this.facing === 1 ? 108 - t.w/2 : -108 - t.w/2);
                        t.y = this.y - 68 - t.h/2;
                    } else {
                        // 다 들어올린 상태 유지
                        t.x = this.x + (this.facing === 1 ? 60 : -60 - t.w);
                        t.y = this.y - 40;
                    }
                }

                // 0.6 지점(약 0.9초)에서 거대화 찌르기 피해 및 전역 가시 발동
                if (activeProg >= 0.6 && this._paejangStage === 0) {
                    this._paejangStage = 1;
                    this.biomaterial = Math.max(0, this.biomaterial - 150);
                    // 폭발적 데미지 (넉백 없이 그 자리에 둠, 바로 가시에 매달리게 됨)
                    t.takeDamage(25, 0, 0, 0, false);
                    // this.releaseGrab() 제거: 잡기 상태를 active가 끝날 때까지 유지해야 애니메이션이 스킵되지 않고 거대화가 그려집니다.
                    
                    // 단발성 전역 타겟 매달기 발동
                    this._paejangGlobalTrigger = true;
                }
            } else if (key === 'neutralB_t3') {
                if (this.attackPhase === 'startup' && !this._t3HitFlag) {
                    this._t3HitFlag = true;
                }
                
                let prog = activeProg; 
                
                if (prog >= 0.1 && !this.grabTarget) {
                    // 찌르기 실패 시 페널티 (1.5초 못 움직이고 모자 푹 눌러씀)
                    this.attackPhase = 'endlag';
                    this.attackPhaseTime = d.startup + d.active;
                    d.endlag = 1.5;
                    this._t3Failed = true;
                    return;
                }
                
                if (this.grabTarget) {
                    this.activeHitbox = null; // 판정 잔상 제거
                }
                
                if (prog < 0.1) {
                    // 1. 적을 찌름
                    let tipX = 19 - 70 * Math.sin(-Math.PI / 2);
                    let tipY = 21 + 70 * Math.cos(-Math.PI / 2);
                    t.x = (this.facing === 1) ? (this.x + tipX - t.w/2) : (this.x + this.w - tipX - t.w/2);
                    t.y = this.y + tipY - t.h/2;
                } else if (prog < 0.3) {
                    // 2. 대각선 위로 들어올림
                    let liftProg = (prog - 0.1) / 0.2;
                    let angle = -Math.PI / 2 - liftProg * (Math.PI / 4); 
                    let tipX = 19 - 70 * Math.sin(angle);
                    let tipY = 21 + 70 * Math.cos(angle);
                    t.x = (this.facing === 1) ? (this.x + tipX - t.w/2) : (this.x + this.w - tipX - t.w/2);
                    t.y = this.y + tipY - t.h/2;
                } else if (prog < 0.5) {
                    // 3. 검이 커지면서 피해 (한번에 뽝!)
                    let growProg = Math.min((prog - 0.3) / 0.02, 1.0); // 0.02 비율(약 0.04초)만에 순식간에 최대치 도달
                    this._t3Scale = 1.0 + growProg * 1.5; // 2.5배
                    
                    let angle = -Math.PI * 3/4;
                    // 적이 검 끝이 아닌 중간에 찔려 있도록 고정 (검이 2.5배(약 175) 커지므로 90이면 대략 중간 위치)
                    let impaleDist = 70 + growProg * 20; 
                    let tipX = 19 - impaleDist * Math.sin(angle);
                    let tipY = 21 + impaleDist * Math.cos(angle);
                    t.x = (this.facing === 1) ? (this.x + tipX - t.w/2) : (this.x + this.w - tipX - t.w/2);
                    t.y = this.y + tipY - t.h/2;
                    
                    if (!this._t3Damage1 && growProg >= 1.0) {
                        this._t3Damage1 = true;
                        t.takeDamage(20, 0, 0, 0, false); // 넉백 없음 (총합 72 타격의 첫 20)
                        sparks.push({x: t.cx, y: t.cy, life: 0.5, maxLife: 0.5, color: '#8b0000', size: 200});
                    }
                } else if (prog < 0.6) {
                    // 4. 적을 땅에 던짐 (튕겨 날아가지 않음)
                    if (!this._t3PinnedX) {
                        this._t3PinnedX = t.x;
                        this._t3PinnedY = this.y + this.h - t.h; // 바닥에 고정
                    }
                    t.x = this._t3PinnedX;
                    t.y = this._t3PinnedY;
                    
                    if (!this._t3Damage2) {
                        this._t3Damage2 = true;
                        t.takeDamage(12, 0, 0, 0, false); // (총합 72 타격의 두번째 12)
                        sparks.push({x: t.cx, y: t.cy, life: 0.3, maxLife: 0.3, color: '#8b0000', size: 100});
                    }
                } else if (prog < 0.7) {
                    // 5. 뒤로 빠짐
                    t.x = this._t3PinnedX; t.y = this._t3PinnedY;
                    
                    if (!this._t3StepBack) {
                        this._t3StepBack = true;
                        this.vx = -this.facing * 350; 
                        this.vy = -150; // 살짝 뒤로 뜀
                    }
                } else if (prog < 0.9) {
                    // 6. 앞으로 뛰어들면서 도약
                    t.x = this._t3PinnedX; t.y = this._t3PinnedY;
                    
                    if (!this._t3Leap) {
                        this._t3Leap = true;
                        let dist = (t.x - this.x) - (this.facing * 80); // 적 약간 앞까지
                        this.vx = dist / (0.2 * d.active); // 0.7~0.9 구간(0.4초) 동안 도달
                        this.vy = -600; // 크게 도약
                    }
                } else {
                    // 7. 검을 수평으로 내려찍으며 공격
                    t.x = this._t3PinnedX || t.x; t.y = this._t3PinnedY || t.y;
                    
                    if (prog >= 0.95 && !this._t3Final) {
                        this._t3Final = true;
                        this.vx = 0; this.vy = 0; // 공중 제동
                        
                        // 강타 시 바닥으로 급낙하
                        if (this._t3PinnedY) {
                            this.y = this._t3PinnedY + t.h - this.h;
                        }
                        
                        let res = t.takeDamage(40, 800, 100, this.facing === 1 ? -15 : -165, false); // 수평 강타 (총합 72 타격의 마지막 40)
                        if (res && res.hit) { t.vx = res.vx; t.vy = res.vy; }
                        sparks.push({x: t.cx, y: t.cy, life: 0.8, maxLife: 0.8, color: '#ff0000', size: 250});
                        this.biomaterial = 0; // 공격 완료 후 생체연료 수치 초기화
                        this.releaseGrab();
                    }
                }
            } else if (key === 'neutralB_t2') {
                // 피드백 반영: 땅에 수평으로 강하게 찍고 고정
                let slamProg = Math.min(activeProg / 0.15, 1.0); // 15%로 속도 상향
                let angle = -Math.PI + Math.pow(slamProg, 2) * (Math.PI / 2); // 수직 위(-180도)에서 수평(-90도)까지만
                
                let chargeScale = this.chargeMult || 1.0;
                // 피드백 반영: 검 끝(70)이 아니라 검 중앙(35)에 오도록 변경
                let midX = 19 - (35 * chargeScale) * Math.sin(angle);
                let midY = 21 + (35 * chargeScale) * Math.cos(angle);
                
                t.x = (this.facing === 1) ? (this.x + midX - t.w/2) : (this.x + this.w - midX - t.w/2);
                t.y = this.y + midY - t.h/2;
                
                if (slamProg >= 1.0 && !this._t2DamageApplied) {
                    this._t2DamageApplied = true;
                    // 차징 스케일에 따라 9부터 16까지 오르는 로직 (maxMult가 1.4일 때 기준)
                    let dmg = 9 + (chargeScale - 1.0) * 17.5;
                    t.takeDamage(dmg, 0, 0, 0, false); 
                    sparks.push({x: t.cx, y: t.cy, life: 0.3, maxLife: 0.3, color: '#e74c3c', size: 80});
                }
                
                if (this.attackPhase === 'endlag') {
                    // endlag 시에는 묶어둔 것만 해제
                    this.releaseGrab();
                }
            }
        }
    }

    draw(ctx) {
        if (this.invincible > 0 && Math.floor(this.invincible * 10) % 2 === 0) return;

        ctx.save();
        
        // 공통 스매시 차징 모션 (몸 전체 떨림)
        let shake = 0;
        if (this.isChargingSmash) {
            shake = Math.sin(this.smashChargeTimer * 50) * 2;
        }
        ctx.translate(this.x + shake, this.y);
        
        // 공통 스매시 차징 이펙트 (노란색/흰색 오라)
        if (this.isChargingSmash) {
            ctx.globalAlpha = 0.4 + Math.sin(this.smashChargeTimer * 20) * 0.3;
            ctx.fillStyle = this.smashChargeTimer >= 1.0 ? 'white' : '#f1c40f';
            ctx.fillRect(-4, -4, this.w + 8, this.h + 8);
            ctx.globalAlpha = 1.0;
        }
        
        // 방향 전환 (표준 변수 facing 사용)
        const centerX = this.w / 2;
        if (this.facing === -1) {
            ctx.translate(centerX, 0);
            ctx.scale(-1, 1);
            ctx.translate(-centerX, 0);
        }

        // 피격 시 날아가는 모션 (마리오처럼 하얗게 깜빡이며 회전하는 상자)
        if (this.state === 'hitstun' || this.state === 'aerial_recovery') {
            ctx.translate(centerX, this.h / 2);
            ctx.rotate(this.spinAngle);
            ctx.fillStyle = this.color || '#2c3e50';
            ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            if (this.state === 'hitstun') {
                ctx.globalAlpha = 0.45; ctx.fillStyle = 'white';
                ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            } else {
                ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2;
                ctx.strokeRect(-this.w/2, -this.h/2, this.w, this.h);
            }
            ctx.restore();
            return;
        }

        // 넘어짐/구르기 모션 (대표색 상자)
        const isDown = ['down','rolling','tech_attack','spot_dodge'].includes(this.state);
        if (isDown) {
            const dw = this.h + 12, dh = Math.round(this.w * 0.55);
            const dx = centerX - dw/2, dy = this.h - dh;
            ctx.fillStyle = this.color || '#2c3e50';
            ctx.fillRect(dx, dy, dw, dh);
            ctx.restore();
            return;
        }

        // --- 1. 기본 몸통 ---
        ctx.fillStyle = '#ecf0f1'; 
        ctx.fillRect(0, 0, this.w, this.h);
        
        ctx.strokeStyle = '#f1c40f'; 
        ctx.lineWidth = 2;
        ctx.strokeRect(0, 0, this.w, this.h);

        // --- 2. 가슴 코어 갑주 ---
        ctx.fillStyle = '#e74c3c'; 
        ctx.beginPath();
        ctx.arc(this.w, 24, 4, Math.PI / 2, Math.PI * 1.5, false); 
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 1;
        ctx.stroke();

        // --- 3. 얼굴 네모눈 ---
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1;
        ctx.fillRect(24, 8, 7, 7);
        ctx.strokeRect(24, 8, 7, 7);

        // --- 4. 펄럭이는 망토 ---
        let localVx = this.facing === 1 ? this.vx : -this.vx;
        let swayX = (localVx / 300) * 18; 
        let swayY = (this.vy / 600) * 15; 
        let timeSway = Math.sin(Date.now() / 250) * 3;

        ctx.fillStyle = '#f5f6fa'; 
        ctx.beginPath();
        ctx.moveTo(10, 0); 
        
        let endX = -12 - swayX - timeSway;
        let endY = this.h - swayY;
        
        ctx.quadraticCurveTo(-5 - swayX/2, 20 - swayY/2, endX, endY);
        ctx.lineTo(8, this.h); 
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = '#dcdde1';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // --- 5. 기괴한 다공성 모자 ---
        const hatY = -2;
        
        let hatAngle = 0;
        if (this.isAttacking && this._currentAttackKey === 'sideB' && this.isEnhancedSideB) {
            let pTime = this.attackPhaseTime;
            let d = this.attackData;
            if (this.attackPhase === 'active' && this.grabTarget) {
                let prog = Math.min((pTime - d.startup) / d.active, 1.0);
                let throwProg = 0.9;
                if (prog >= throwProg) {
                    let swingProg = Math.min((prog - throwProg) / ((1 - throwProg) * 0.5), 1.0);
                    hatAngle = swingProg * (Math.PI / 6); // 앞으로 기울어짐
                }
            } else if (this.attackPhase === 'endlag') {
                let prog = Math.min((pTime - d.startup - d.active) / d.endlag, 1.0);
                hatAngle = (Math.PI / 6) * (1 - prog); // 서서히 돌아옴
            }
        } else if (this.isAttacking && this._currentAttackKey === 'upB') {
            if (this.attackPhase === 'startup') {
                hatAngle = Math.PI / 6; // 모자를 앞으로 기울임
            } else if (this.attackPhase === 'active') {
                let d = this.attackData;
                let prog = Math.min((this.attackPhaseTime - d.startup) / d.active, 1.0);
                hatAngle = (Math.PI / 6) * (1 - prog); // 서서히 돌아옴
            }
        }
        
        ctx.save();
        ctx.translate(centerX, hatY);
        ctx.rotate(hatAngle);

        ctx.fillStyle = '#fdfdfd';
        ctx.strokeStyle = '#dcdde1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1e272e';
        const holes = [
            [-16, 0, 2], [-8, 2, 2], [-3, -1, 1.5], [5, 1, 2.5],
            [12, -1, 2], [18, 1, 2]
        ];
        holes.forEach(hole => {
            ctx.beginPath();
            ctx.ellipse(hole[0], hole[1], hole[2], hole[2] * 0.8, 0, 0, Math.PI * 2);
            ctx.fill();
        });

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-10, -14, 20, 14);
        ctx.strokeRect(-10, -14, 20, 14);
        ctx.restore();

        // --- 6. 생체 대검 ---
        ctx.save();
        
        if (this.isAttacking) {
            let pTime = this.attackPhaseTime;
            let d = this.attackData;
            let prog = 0;

            if (this._currentAttackKey === 'jab') {
                if (this.attackPhase === 'startup') {
                    ctx.translate(-5, 25);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(-5 + prog * 60, 25);
                    ctx.rotate(-Math.PI / 2); 
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(55 - prog * 60, 25 - prog * 35);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2)); 
                }
            } else if (this._currentAttackKey === 'ftilt') {
                if (this.attackPhase === 'startup') {
                    ctx.translate(20, -20);
                    ctx.rotate(-Math.PI * 0.7); 
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(20 + prog * 10, -20 + prog * 50);
                    ctx.rotate(-Math.PI * 0.7 + prog * (Math.PI * 0.6)); 
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(30 - prog * 35, 30 - prog * 40);
                    ctx.rotate(-Math.PI * 0.1 + prog * (Math.PI * 0.1)); 
                }
            } else if (this._currentAttackKey === 'fsmash') {
                if (this.attackPhase === 'startup') {
                    // 차징 상태에서 유지
                    ctx.translate(-10, 20);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    // 앞으로 빠르고 짧게 찌름
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(-10 + prog * 60, 20); // 130 -> 60
                    ctx.rotate(-Math.PI / 2); 
                } else {
                    // 거두어들임
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(50 - prog * 50, 20 - prog * 30);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2)); 
                }
            } else if (this._currentAttackKey === 'dsmash') {
                if (this.attackPhase === 'startup') {
                    // 머리 위에서 수평으로 들고 유지
                    prog = pTime / d.startup;
                    ctx.translate(15, -40);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    // 수평에서부터 크게 호를 그리며 바닥으로 강하게 내리찍음
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(15, -40 + prog * 75);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2)); 
                } else {
                    // 검을 천천히 뽑음
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(15, 35 - prog * 30);
                    ctx.rotate(0 - prog * (Math.PI / 6)); 
                }
            } else if (this._currentAttackKey === 'usmash') {
                let verticalAngle = Math.PI * 0.9; // 곡도(굽은 칼날)를 보정하여 정확히 수직을 가리키도록 회전 조정
                if (this.attackPhase === 'startup') {
                    // 밑으로 당겨서 위로 찌를 준비
                    prog = pTime / d.startup;
                    ctx.translate(15, 10 + prog * 10);
                    ctx.rotate(verticalAngle); 
                } else if (this.attackPhase === 'active') {
                    // 위로 빠르고 강하게 찌름
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(15, 20 - prog * 90);
                    ctx.rotate(verticalAngle); 
                } else {
                    // 거둠
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(15, -70 + prog * 80);
                    ctx.rotate(verticalAngle); 
                }
            } else if (this._currentAttackKey === 'utilt') {
                // 피드백 반영: 뒤에서 앞으로 위에서 휘두르는 오버헤드 스윙
                if (this.attackPhase === 'startup') {
                    prog = pTime / d.startup;
                    ctx.translate(20, 20); // 어깨/몸통 중심축
                    ctx.rotate(Math.PI * 0.4 + prog * 0.1); // 뒤쪽 아래로 준비
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(20, 20);
                    // 등 뒤(0.5)에서 머리 위를 지나 앞(1.6)으로 크게 휘두름
                    ctx.rotate(Math.PI * 0.5 + prog * Math.PI * 1.1); 
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(20 - prog * 25, 20 + prog * 5);
                    // 스윙을 끝마치고 거둠
                    ctx.rotate(Math.PI * 1.6 + prog * Math.PI * 0.4); 
                }
            } else if (this._currentAttackKey === 'dtilt') {
                // 피드백 반영: 아래 강공격 (수평으로 찍어내림)
                if (this.attackPhase === 'startup') {
                    // 칼날을 앞을 향해 수평으로 눕힘
                    prog = pTime / d.startup;
                    ctx.translate(0, 15);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    // 수평 상태를 유지하며 수직으로 확 내려찍음 (발 밑으로)
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(0, 15 + prog * 20);
                    ctx.rotate(-Math.PI / 2); 
                } else {
                    // 거두어들임
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(0 - prog * 5, 35 - prog * 45);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2)); 
                }
            } else if (this._currentAttackKey === 'dash') {
                // 피드백 반영: 대시 공격
                if (this.attackPhase === 'startup') {
                    // 바닥에 내려놓고 찌를 준비
                    prog = pTime / d.startup;
                    ctx.translate(0 + prog * 10, 35);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    // 바닥을 긁으면서 앞으로 찌름
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(10 + prog * 20, 35);
                    ctx.rotate(-Math.PI / 2); 
                } else {
                    // 거두어들임
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(30 - prog * 35, 35 - prog * 10);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2 + Math.PI / 3)); 
                }
            } else if (this._currentAttackKey === 'nair') {
                if (this.attackPhase === 'startup') {
                    ctx.translate(19, 21); // 몸 중앙
                    ctx.rotate(0);
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(19, 21);
                    ctx.rotate(prog * Math.PI * 2); // 360도 팽이처럼 회전
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(19, 21);
                    ctx.rotate(Math.PI * 2 + prog * Math.PI * 0.2); 
                }
            } else if (this._currentAttackKey === 'fair') {
                if (this.attackPhase === 'startup') {
                    prog = pTime / d.startup;
                    ctx.translate(19, 21);
                    ctx.rotate(Math.PI * 0.25); // 몸 뒤쪽 아래 방향
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(19, 21);
                    ctx.rotate(Math.PI * 0.25 - prog * Math.PI); // 뒤쪽 아래에서 위쪽 앞으로 거대한 호를 그림
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(19, 21);
                    ctx.rotate(-Math.PI * 0.75 - prog * (Math.PI / 4));
                }
            } else if (this._currentAttackKey === 'uair') {
                if (this.attackPhase === 'startup') {
                    prog = pTime / d.startup;
                    ctx.translate(19, 0); // 머리 (y=0)
                    ctx.rotate(-Math.PI / 2); // 수평 
                    ctx.translate(0, -50); // 검의 정중앙 잡기!
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(19, 0 - prog * 40); // 머리 위로 올림
                    ctx.rotate(-Math.PI / 2);
                    ctx.translate(0, -50); 
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(19, -40 + prog * 40);
                    ctx.rotate(-Math.PI / 2);
                    ctx.translate(0, -50); 
                }
            } else if (this._currentAttackKey === 'dair') {
                if (this.attackPhase === 'startup') {
                    prog = pTime / d.startup;
                    ctx.translate(19, 42); // 발끝 (y=42)
                    ctx.rotate(-Math.PI / 2); 
                    ctx.translate(0, -50); // 검의 정중앙 잡기!
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(19, 42 + prog * 40); // 발끝 아래로 내림
                    ctx.rotate(-Math.PI / 2);
                    ctx.translate(0, -50); 
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(19, 82 - prog * 40);
                    ctx.rotate(-Math.PI / 2);
                    ctx.translate(0, -50); 
                }
            } else if (this._currentAttackKey === 'bair') {
                if (this.attackPhase === 'startup') {
                    prog = pTime / d.startup;
                    ctx.translate(20, 20);
                    ctx.rotate(Math.PI / 2); // 뒤로 준비
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(20 - prog * 60, 20); // 뒤로 강하게 찌름 (히트박스와 동기화)
                    ctx.rotate(Math.PI / 2);
                } else if (this.attackPhase === 'endlag') {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(-40 + prog * 60, 20);
                    ctx.rotate(Math.PI / 2);
                }
            } else if (this._currentAttackKey === 'paejang') {
                if (this.attackPhase === 'startup') {
                    ctx.translate(20, 20);
                    ctx.rotate(-Math.PI / 2); // 찌르기 대기
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    if (!this.grabTarget) {
                        ctx.translate(20, 20);
                        ctx.rotate(-Math.PI / 2); // 찌른 상태 유지
                    } else {
                        if (prog < 0.2) {
                            ctx.translate(20, 20);
                            ctx.rotate(-Math.PI / 2);
                        } else if (prog < 0.4) {
                            let liftProg = (prog - 0.2) / 0.2;
                            ctx.translate(20, 20);
                            ctx.rotate(-Math.PI / 2 - liftProg * (Math.PI / 4)); 
                        } else if (prog < 0.6) {
                            ctx.translate(20, 20);
                            ctx.rotate(-Math.PI * 3/4);
                        } else {
                            // 0.6 지점(전역 가시 발동)부터 검이 2.5배로 커짐
                            ctx.translate(20, 20);
                            ctx.rotate(-Math.PI * 3/4);
                            ctx.scale(2.5, 2.5);
                        }
                    }
                } else if (this.attackPhase === 'endlag') {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(20, 20);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2));
                }
                // Removed duplicate sideB block
            } else if (this._currentAttackKey === 'downB') {
                // 트랩 생성 모션: 바닥에 검을 꽂음
                if (this.attackPhase === 'startup') {
                    ctx.translate(15, 30);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    ctx.translate(15, 45); // 바닥에 푹
                    ctx.rotate(-Math.PI / 2);
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(15, 45 - prog * 20);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2));
                }
            } else if (this._currentAttackKey === 'upB') {
                // 대회전 도약 (점프 중 뒤쪽 대각선 위 대기, 이후 한 바퀴 휘두름)
                if (this.attackPhase === 'startup') {
                    ctx.translate(20, 20);
                    ctx.rotate(Math.PI / 4); // 뒤쪽 대각선 위
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(20, 20);
                    // 한 바퀴(360도) 쾌속 회전
                    ctx.rotate(Math.PI / 4 + prog * Math.PI * 2);
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(20, 20);
                    ctx.rotate(Math.PI / 4); // 다시 원상복귀
                }
            } else if (this._currentAttackKey === 'neutralB_t3') {
                let d = this.attackData;
                let scale = this._t3Scale || 1.0;
                
                if (this.attackPhase === 'startup') {
                    ctx.translate(19, 21);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    let prog = Math.min((pTime - d.startup) / d.active, 1.0);
                    ctx.translate(19, 21);
                    
                    if (prog < 0.1) {
                        // 1. 찌름
                        ctx.rotate(-Math.PI / 2);
                    } else if (prog < 0.3) {
                        // 2. 대각선 위로 들어올림
                        let liftProg = (prog - 0.1) / 0.2;
                        ctx.rotate(-Math.PI / 2 - liftProg * (Math.PI / 4));
                    } else if (prog < 0.5) {
                        // 3. 커지며 유지
                        ctx.rotate(-Math.PI * 3/4);
                        let shake = (Math.random() - 0.5) * (5 * scale);
                        ctx.translate(shake, shake);
                    } else if (prog < 0.6) {
                        // 4. 땅에 던짐 (위에서 아래로 확 내림)
                        let dropProg = (prog - 0.5) / 0.1;
                        ctx.rotate(-Math.PI * 3/4 + dropProg * (Math.PI * 3/4)); // -135도에서 0도(아래)로
                    } else if (prog < 0.7) {
                        // 5. 뒤로 빠짐 (바닥에 긁으며 자세 낮춤)
                        ctx.rotate(0); 
                    } else if (prog < 0.9) {
                        // 6. 도약 (뛰어들며 검을 등 뒤로 젖힘)
                        let leapProg = Math.min((prog - 0.7) / 0.1, 1.0); // 0.7~0.8 구간에서 젖힘
                        ctx.rotate(leapProg * (Math.PI / 2)); // 등 뒤 수평 (90도)
                    } else {
                        // 7. 수평으로 내려찍기
                        let slamProg = Math.min((prog - 0.9) / 0.05, 1.0); // 0.9~0.95 구간에서 아주 빠르게 휙!
                        // 피드백 반영: 아래가 아닌 위(오버헤드)로 크게 휘둘러 가시로 내려찍기
                        // 90도(뒤) -> 180도(머리 위) -> 270도(-90도, 앞 수평)
                        ctx.rotate(Math.PI / 2 + Math.pow(slamProg, 2) * Math.PI); 
                    }
                    ctx.scale(scale, scale);
                } else {
                    ctx.translate(19, 21);
                    ctx.rotate(-Math.PI / 2); // 수평 유지
                    ctx.scale(scale, scale);
                }
            } else if (this._currentAttackKey === 'sideB') {
                if (this.attackPhase === 'startup') {
                    ctx.translate(20, 20);
                    ctx.rotate(-Math.PI / 2); // 찌르듯이
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;

                        let throwProg = this.isEnhancedSideB ? 0.8 : 0.5;
                        
                        if (!this.grabTarget) {
                            // 피드백 반영: 잡기 실패 시 허공에 던지는 모션 없이 찌른 상태 그대로 가만히 대기
                            ctx.translate(20, 20);
                            ctx.rotate(-Math.PI / 2);
                        } else if (prog < throwProg) {
                            if (this.isEnhancedSideB) {
                                if (prog < 0.2) {
                                    // 처음에 앞으로 정확히 찌른 상태
                                    ctx.translate(20, 20);
                                    ctx.rotate(-Math.PI / 2);

                                } else if (prog < 0.4) {
                                    // 서서히 대각선 위로 들어올림 (-90도 -> -135도)
                                    let liftProg = (prog - 0.2) / 0.2;
                                    ctx.translate(20, 20);
                                    ctx.rotate(-Math.PI / 2 - liftProg * (Math.PI / 4)); 
                                    let scale = 1.0 + liftProg * 0.4; // 1.4배까지 서서히 커짐
                                    ctx.scale(scale, scale);
                                } else {
                                    // 대각선 위 -135도로 들어올린 상태 유지 (크기 커진 상태에서 약간 진동)
                                    ctx.translate(20, 20);
                                    ctx.rotate(-Math.PI * 3/4);
                                    let scale = 1.4 + Math.sin(performance.now() / 30) * 0.08;
                                    ctx.scale(scale, scale);
                                }
                            } else {
                                ctx.translate(20, 20);
                                ctx.rotate(-Math.PI / 2); // 일반판도 처음엔 앞으로 찌름
                            }
                        } else {
                            // 던질 때 퐉! 뒤로 엄청난 속도로 휘두름
                            // 피드백 반영: 휘두르는 시간을 전체 남은 시간의 절반(0.1비율)으로 단축하고, Ease-Out 적용(초반에 확 휘두름)
                            let swingProg = Math.min((prog - throwProg) / ((1 - throwProg) * 0.5), 1.0);
                            swingProg = Math.pow(swingProg, 0.5); // 시작하자마자 순식간에 휘둘러짐
                            if (this.isEnhancedSideB) {
                                ctx.translate(20, 20);
                                // 대각선 앞 위(-135도)에서 등 뒤 바닥(+135도)으로 크게 휙!
                                ctx.rotate(-Math.PI * 3/4 + swingProg * Math.PI * 1.5);
                                ctx.scale(1.4, 1.4); // 강화판 크기 유지
                            } else {
                                ctx.translate(20, 20);
                                ctx.rotate(-Math.PI / 2 + swingProg * Math.PI * 1.5);
                            }
                        }
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(-10 + prog * 30, 20);
                    ctx.rotate(Math.PI / 2 - prog * (Math.PI / 2));
                    if (this.isEnhancedSideB) {
                        ctx.scale(1.4, 1.4); // 후딜레이 동안에도 강화 크기 유지
                    }
                }
            } else if (this._currentAttackKey === 'neutralB_t1') {
                // 대쉬 찌르기
                if (this.attackPhase === 'startup') {
                    ctx.translate(-5, 25);
                    ctx.rotate(-Math.PI / 2); 
                } else if (this.attackPhase === 'active') {
                    prog = (pTime - d.startup) / d.active;
                    ctx.translate(-5 + prog * 60, 25);
                    ctx.rotate(-Math.PI / 2); 
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(55 - prog * 60, 25 - prog * 35);
                    ctx.rotate(-Math.PI / 2 + prog * (Math.PI / 2)); 
                }
            } else if (this._currentAttackKey === 'neutralB_t2') {
                // 거대화 내려찍기
                let scale = this.chargeMult || 1.0;
                if (this.attackPhase === 'startup') {
                    // 수직 위(-180도)로 든 상태 유지
                    prog = pTime / d.startup;
                    ctx.translate(19, 21);
                    ctx.rotate(-Math.PI); 
                    ctx.scale(scale, scale);
                } else if (this.attackPhase === 'active') {
                    // 수직 위(-180도)에서 수평(-90도)으로 15% 시간 동안 찍어내리고 고정
                    prog = Math.min((pTime - d.startup) / (d.active * 0.15), 1.0);
                    ctx.translate(19, 21);
                    ctx.rotate(-Math.PI + Math.pow(prog, 2) * (Math.PI / 2)); 
                    ctx.scale(scale, scale);
                } else {
                    prog = (pTime - d.startup - d.active) / d.endlag;
                    ctx.translate(19, 21);
                    ctx.rotate(-Math.PI / 2); // 수평 상태 유지하다 거둠
                    // 피드백 반영: 크기 줄어드는 버그 수정 (거둘 때까지 크기 유지)
                    ctx.scale(scale, scale);
                }
            } else {
                ctx.translate(-5, 25); 
                ctx.rotate(Math.PI / 3); 
            }
            
            // 피드백 반영: uair일 경우에만 가시가 위로 가도록 반전 해제 (scale 0.7, 0.7)
            if (this._currentAttackKey === 'dash' || this._currentAttackKey === 'uair') {
                ctx.scale(0.7, 0.7); 
            } else {
                ctx.scale(-0.7, 0.7); 
            }
        } else if (this.isChargingSmash && this.smashKey === 'fsmash') {
            // 앞 스매시 차징 이펙트: 칼을 뒤로 당긴 채 덜덜 떨림
            let prog = Math.min(this.smashChargeTimer / 0.5, 1.0);
            let shake = prog > 0.5 ? (Math.random() - 0.5) * 4 : 0;
            ctx.translate(20 - prog * 30 + shake, 20 + shake); 
            ctx.rotate(-Math.PI / 2);
            ctx.scale(-0.7, 0.7); 
        } else if (this.isChargingSmash && this.smashKey === 'dsmash') {
                // 아래 스매시 차징 이펙트: 머리 위로 수평으로 들고 덜덜 떨기
                let prog = Math.min(this.smashChargeTimer / 0.5, 1.0);
                let shake = prog > 0.5 ? (Math.random() - 0.5) * 4 : 0;
                ctx.translate(15 + shake, -40 + shake); 
                ctx.rotate(-Math.PI / 2);
                ctx.scale(-0.7, 0.7); 
            } else if (this.isChargingSmash && this.smashKey === 'usmash') {
                // 위 스매시 차징 이펙트: 아래로 당긴 채 위를 향해 덜덜 떨림
                let prog = Math.min(this.smashChargeTimer / 0.5, 1.0);
                let shake = prog > 0.5 ? (Math.random() - 0.5) * 4 : 0;
                ctx.translate(15 + shake, 20 + shake); 
                ctx.rotate(Math.PI * 0.9);
                ctx.scale(-0.7, 0.7); 
            } else if (this.isChargingSmash && this.smashKey === 'neutralB_t2') {
                // 거대화 내려찍기 차징 이펙트: 수직으로 들어 올리고 모으는 정도에 따라 거대해짐
                let scale = this.chargeMult || 1.0; 
                let prog = (scale - 1.0) / 1.5; // 0 ~ 1
                let shake = prog > 0.5 ? (Math.random() - 0.5) * (4 + prog * 4) : 0;
                ctx.translate(19 + shake, 21 + shake); 
                // 수직 위(-180도)를 향함
                ctx.rotate(-Math.PI);
                ctx.scale(-0.7 * scale, 0.7 * scale);
            } else {
            // 피드백 반영: 평소 대기 시 칼을 뒤쪽(-5) 위쪽(-10)에서 들고 있도록 변경
            ctx.translate(-5, -10); 
            ctx.rotate(0); 
            ctx.scale(-0.7, 0.7); // 칼 좌우 반전 적용
        }
        
        const cX = (x, y) => x - (y > 0 ? 35 * Math.pow(y / 100, 2) : 0); // +에서 -로 변경하여 반대로 휨

        // a. 뼈 코어 (피드백 반영: 검 전체 부피/두께 대폭 증가)
        ctx.fillStyle = '#f5f0e6'; 
        ctx.beginPath();
        // 너비를 기존 -5~3에서 -8~6으로 대폭 확장
        ctx.moveTo(-8, -12); 
        ctx.lineTo(6, -12);
        ctx.lineTo(6, 0);
        ctx.quadraticCurveTo(6, 45, cX(6, 90), 90);
        ctx.lineTo(cX(0, 100), 100);  
        ctx.lineTo(cX(-8, 90), 90);
        ctx.quadraticCurveTo(-8, 45, -8, 0); 
        ctx.closePath();
        ctx.fill();
        
        ctx.strokeStyle = '#bdc3c7';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // b. 살점과 속이 깊게 파인 곡선 가시
        ctx.fillStyle = '#8b0000'; 
        ctx.beginPath();
        ctx.moveTo(1, 0); 

        for (let i = 0; i < 4; i++) {
            let startY = 10 + i * 20;   
            let endY = 25 + i * 20;     
            let spikeLenBase = 22 + i * 12; 
            let tipY = startY - 18; // 확 휨
            
            let bxStart = cX(6, startY);
            let bxEnd = cX(6, endY);
            let tipX = cX(spikeLenBase, tipY);
            
            ctx.lineTo(bxStart, startY);
            
            // 피드백 반영: 윗면이 부풀지 않고 안으로 푹 파이게 수정 (오목함 극대화)
            // 제어점의 Y값을 tipY가 아니라 startY 아래로 푹 내려서 텅 비게 깎아냄
            let ctrl1X = cX(spikeLenBase * 0.7, startY + 5);
            ctx.quadraticCurveTo(ctrl1X, startY + 5, tipX, tipY); 
            
            // 아랫면: 둥글게 부풀지 않도록 제어점을 뼈대에 가깝게 붙여 날렵하게 뺌
            let ctrl2X = cX(spikeLenBase * 0.7, endY - 15);
            ctx.quadraticCurveTo(ctrl2X, endY - 15, bxEnd, endY);
        }

        ctx.lineTo(cX(3, 90), 90);
        ctx.lineTo(cX(0, 100), 100);
        ctx.lineTo(cX(1, 90), 90);
        ctx.quadraticCurveTo(1, 45, 1, 0); 
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#4a0000'; 
        ctx.lineWidth = 2;
        ctx.stroke();

        // c. 가시 안쪽 노출 뼈 조각 (파인 살점에 맞춤)
        ctx.fillStyle = '#f5f0e6'; 
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            let startY = 16 + i * 20;   
            let endY = 21 + i * 20;     
            let boneLenBase = (22 + i * 12) * 0.35; 
            let tipY = startY - 10; 
            
            let bxStart = cX(4, startY);
            let bxEnd = cX(4, endY);
            let tipX = cX(boneLenBase, tipY);
            
            ctx.moveTo(bxStart, startY);
            
            // 뼈 조각도 살점처럼 부풀지 않게 파임
            let ctrl1X = cX(boneLenBase * 0.7, startY + 2);
            ctx.quadraticCurveTo(ctrl1X, startY + 2, tipX, tipY);
            
            let ctrl2X = cX(boneLenBase * 0.7, endY - 5);
            ctx.quadraticCurveTo(ctrl2X, endY - 5, bxEnd, endY);
        }
        ctx.fill();
        ctx.strokeStyle = '#bdc3c7';
        ctx.lineWidth = 1;
        ctx.stroke();

        // 손잡이
        ctx.fillStyle = '#2c3e50';
        ctx.fillRect(-8, -10, 14, 14);

        ctx.restore(); // 대검 상태 복구

        ctx.restore(); // 캐릭터 전체 상태 복구

        // 피드백 반영: 공격 시 다른 캐릭터들처럼 공격 판정(네모 히트박스) 시각화
        if (this.isAttacking && this.attackPhase === 'active' && this.activeHitbox) {
            const hitboxes = Array.isArray(this.activeHitbox) ? this.activeHitbox : [this.activeHitbox];
            let col = this.attackData && this.attackData.color ? this.attackData.color : '#ffffff';
            const d = this.attackData;
            ctx.save();
            const progress = Math.min((this.attackPhaseTime - d.startup) / d.active, 1.0);
            
            for (let hb of hitboxes) {
                if (!hb) continue;
                let renderX = hb.x, renderY = hb.y, renderW = hb.w, renderH = hb.h;
                
                // hitbox(p) 함수 자체에서 움직이도록 수정했으므로, 여기서 이중 적용하지 않음
                
                ctx.globalAlpha = 0.6 * (1 - progress); 
                ctx.fillStyle = col;
                ctx.fillRect(renderX, renderY, renderW, renderH);
                
                ctx.globalAlpha = 1.0 * (1 - Math.pow(progress, 2));
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 2 + 3 * (1 - progress);
                ctx.strokeRect(renderX, renderY, renderW, renderH);
            }
            ctx.restore();
        }

        // 실드 그리기
        if (this.state === 'shield') {
            const r = 15 + (this.shieldHp / this.shieldMax) * 40;
            ctx.save();
            ctx.globalAlpha = 0.4 + (this.shieldHp / this.shieldMax) * 0.4;
            ctx.fillStyle = '#6a5acd';
            ctx.beginPath();
            ctx.arc(this.x + this.w / 2, this.y + this.h / 2, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = '#b0a0ff'; ctx.stroke();
            ctx.restore();
        }

        // 생체재료 UI 그리기 (캐릭터 위)
        let cx = this.x + this.w / 2;
        ctx.save();
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.fillRect(cx - 25, this.y - 35, 50, 6);
        
        let fillColor = '#ff3333';
        if (this.biomaterial >= 200) {
            // 최대치 도달 시 윙윙거리는 점멸 효과 (크기와 색상, 그림자 변화)
            const pulse = (Math.sin(performance.now() / 80) + 1) / 2; 
            const r = 255;
            const g = Math.floor(51 + pulse * 100); 
            const b = Math.floor(51 + pulse * 100);
            fillColor = `rgb(${r}, ${g}, ${b})`;
            ctx.shadowBlur = 8 + pulse * 12;
            ctx.shadowColor = '#ff0000';
        }
        
        ctx.fillStyle = fillColor; 
        ctx.fillRect(cx - 25, this.y - 35, 50 * (this.biomaterial / 200), 6);
        
        ctx.shadowBlur = 0; // 테두리 그리기 전 그림자 초기화
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(cx - 25, this.y - 35, 50, 6);
        ctx.restore();
    }
}

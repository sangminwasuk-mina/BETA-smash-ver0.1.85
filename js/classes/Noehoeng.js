class Noehoeng extends Player {
    constructor(x, y, isP1) {
        super(x, y, '#8b0000', isP1);
        this.w = 44;
        this.h = 44;
        this.color = '#8b0000'; // Dark Red (Suit color)
        
        // Base stats for Noehoeng
        this.baseSpeed = 320;
        this.jumpForce = 600;
        this.weight = 130; // Heavy (기본 100 기준 130)
        
        // Noehoeng visual properties
        this.coatColor = '#1a1a1a'; // Black overcoat
        this.suitColor = '#8b0000'; // Red suit
        this.shirtColor = '#111111'; // Black shirt
        this.hairColor = '#1a1a1a';
        this.streakColor = '#f1c40f'; // 노란색 브릿지 (복구)
        this.skinColor = '#f5d0b5';
        
        this.weaponImg = null; // Will be loaded later
        
        // 탄환 관리 시스템 (장전 기믹)
        this.ammoCount = 0; // 최대 12발
        this.ammoType = 'none'; // 'ho-pyo' | 'maeng-ho-pyo'
        this.currentAttackIsBuffed = false; // 현재 공격이 버프를 받는지 여부
        this.currentAttackAmmoType = 'none';
        this.isOverheated = false; // 오버히트 디버프 (탄환 다 쓰면 발동)
        this.reloadCooldown = 0; // 장전 쿨다운 (45초)
        
        // 뇌횡 전용 상태 (망)
        this.mangTimer = 0;
        this.mangHitRequired = 0; // 망 재사용을 위해 필요한 타격 횟수
        this.kbScaleMult = 1.0;
        this.selfShakeTimer = 0;
        
        // 뇌횡 전용 공격 오버라이드
        this._attackTable = Object.assign({}, ATTACKS);

        // ── 뇌횡 전용 잡기/던지기 ──
        this._attackTable['fthrow'] = Object.assign({}, ATTACKS['fthrow'], { name: '앞 던지기' });
        this._attackTable['bthrow'] = Object.assign({}, ATTACKS['bthrow'], { name: '뒤 던지기' });
        this._attackTable['uthrow'] = Object.assign({}, ATTACKS['uthrow'], { name: '위 던지기' });
        this._attackTable['dthrow'] = Object.assign({}, ATTACKS['dthrow'], { name: '아래 던지기' });
        
        // 뇌횡 전용 일반 공격 (기본 5%)
        this._attackTable['jab'] = Object.assign({}, ATTACKS['jab'], { 
            name: 'N_jab', 
            damage: 5 
        });

        // 뇌횡 전용 강공격 (마리오와 분리)
        this._attackTable['ftilt'] = Object.assign({}, ATTACKS['ftilt'], { name: 'N_ftilt', damage: 11 });
        this._attackTable['utilt'] = Object.assign({}, ATTACKS['utilt'], { name: 'N_utilt', damage: 10 });
        this._attackTable['dtilt'] = Object.assign({}, ATTACKS['dtilt'], { name: 'N_dtilt', damage: 7 });

        // 앞 스매시
        this._attackTable['fsmash'] = {
            name: '앞 스매시',
            damage: 18, 
            baseKb: 450, 
            kbScaling: 85, 
            angleDeg: 45, // 정석적인 스매시 날리기 각도
            startup: 0.1, // 차징 끝난 후 준비 딜레이
            active: 0.1, // 굉장히 빠르게 쾅!
            endlag: 0.5, // 큰 후딜레이
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.1) / 0.1));
                const handOffset = 20 + progress * 20; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 15;
                
                // 뒤쪽 위(+54도)에서 시작해 앞쪽 바닥(-153도)으로 거대한 반원을 그리며 내리찍음
                const startRot = Math.PI * 0.3; 
                const endRot = -Math.PI * 0.85; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 위 스매시
        this._attackTable['usmash'] = {
            name: '위 스매시',
            damage: 20, 
            baseKb: 400, 
            kbScaling: 80, 
            angleDeg: -90, // 수직 위로 강하게 띄움
            startup: 0.05,
            active: 0.1, // 빠르게 후려침
            endlag: 0.4,
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.05) / 0.1));
                const handOffset = 15; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 15;
                
                // 보는 방향(전방 수평, -90도)에서 머리 위 수직(0도)까지 후려침
                const startRot = -Math.PI * 0.5; 
                const endRot = 0; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 아래 스매시
        this._attackTable['dsmash'] = {
            name: '아래 스매시',
            damage: 19, 
            baseKb: 350, 
            kbScaling: 75, 
            angleDeg: 15, // 낮게 튕겨냄
            startup: 0.1,
            active: 0.2, // 0.1초 앞찌르기, 0.1초 뒤찌르기
            endlag: 0.3,
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.1) / 0.2));
                let rot, handOffset;
                if (progress < 0.5) {
                    // 전반부 50%: 앞으로 수평 찌르기
                    const subProg = progress * 2; 
                    rot = -Math.PI * 0.5; // 전방 수평
                    handOffset = -10 + Math.sin(subProg * Math.PI) * 45; 
                } else {
                    // 후반부 50%: 뒤로 수평 찌르기
                    const subProg = (progress - 0.5) * 2; 
                    rot = Math.PI * 0.5; // 후방 수평
                    // 뒤쪽으로 밀어내기 위해 빼기
                    handOffset = -10 - Math.sin(subProg * Math.PI) * 45;
                }
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 5; // 하단
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 쾌도난마 (특수기믹 궁극기)
        this._attackTable['kwaedo'] = {
            name: '쾌도난마',
            damage: 20, // 기본 피해량 (이후 탄환에 비례하여 곱해짐)
            baseKb: 450,
            kbScaling: 70,
            angleDeg: 70, // 강하게 띄워 날림
            startup: 1.0, // 1초간 슈퍼아머 대기
            active: 5.0,  // 착지할 때까지 유지되도록 길게 설정, 착지 시 강제 endlag 전환
            endlag: 1.5,  // 후딜레이 및 오버히트 적용
            color: '#ff4400',
            hitbox: p => {
                // 낙하 찍기(2.2초 이후) 및 바닥에 닿은 직후(endlag 초기 0.15초) 타격 판정 유지
                const isActiveFall = p.attackPhase === 'active' && p.attackPhaseTime >= 2.2;
                const isImpact = p.attackPhase === 'endlag' && p.attackPhaseTime < 0.15;
                if (!isActiveFall && !isImpact) return null;
                
                return {
                    x: p.x - 70, 
                    y: p.y - 30, 
                    w: p.w + 140, // 넓은 광역 판정
                    h: p.h + 60 
                };
            }
        };

        // 쾌도난마 (특수기믹 궁극기)
        this._attackTable['kwaedo'] = {
            name: '쾌도난마',
            damage: 20, // 기본 피해량 (이후 탄환에 비례하여 곱해짐)
            baseKb: 450,
            kbScaling: 70,
            angleDeg: 70, // 강하게 띄워 날림
            startup: 1.0, // 1초간 슈퍼아머 대기
            active: 5.0,  // 공중에서 내려찍을 때까지 유지 (지면 충돌 시 수동으로 endlag 전환)
            endlag: 1.5,  // 후딜레이 (이후 오버히트)
            color: '#ff4400',
            hitbox: p => {
                // 낙하 찍기(2.1초 이후) 상태에서만 타격 판정 발생
                if (p.attackPhase !== 'active' || p.attackPhaseTime < 2.1) return null;
                
                return {
                    x: p.x - 70, 
                    y: p.y - 30, 
                    w: p.w + 140, // 넓은 광역 판정
                    h: p.h + 60 
                };
            }
        };

        // 공중 중립 (nair)
        this._attackTable['nair'] = {
            name: '공중 중립 공격',
            damage: 10, 
            baseKb: 200, 
            kbScaling: 40, 
            angleDeg: 45, // 적당히 날림
            startup: 0.05,
            active: 0.25, // 360도를 돌아야 하므로 살짝 김
            endlag: 0.15,
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.05) / 0.25));
                const handOffset = 0; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h / 2; // 공중이라 허리춤 중심에서 돌림
                
                // 머리 위(0도)에서 시작해 앞으로 크게 한 바퀴(-360도) 삥 돔
                const startRot = 0; 
                const endRot = -Math.PI * 2; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 공중 앞 (fair)
        this._attackTable['fair'] = {
            name: '공중 앞 공격',
            damage: 16, 
            baseKb: 200, 
            kbScaling: 50, 
            angleDeg: 90, // 스파이크(메테오) 판정! 맞으면 아래로 수직 낙하
            startup: 0.1, // 마리오 페어처럼 잠시 뒤로 젖히며 기 모으기
            active: 0.1, // 빠르게 전방 하단으로 쾅!
            endlag: 0.3,
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.1) / 0.1));
                const handOffset = 10 + progress * 20; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 20; 
                
                // 등 뒤 위쪽(+36도)에서 전방 하단(-144도)으로 크게 내려찍음
                const startRot = Math.PI * 0.2; 
                const endRot = -Math.PI * 0.8; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 공중 뒤 (bair)
        this._attackTable['bair'] = {
            name: '공중 뒤 공격',
            damage: 14, 
            baseKb: 250, 
            kbScaling: 50, 
            angleDeg: 145, // 뒤쪽 방향으로 타격하여 날림
            startup: 0.05, // 매우 빠름
            active: 0.15, // 찌르는 유지 시간
            endlag: 0.2, // 후딜레이 적음
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.05) / 0.15));
                const rot = Math.PI * 0.5; // 등 뒤(후방 수평)
                
                // 찌르기 모션: progress 0.5일 때 가장 멀리 나감
                const thrustAmt = Math.sin(progress * Math.PI); 
                const handOffset = -10 - thrustAmt * 40; 
                
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h / 2; // 가슴 높이 부근
                
                const centerDist = 45; 
                // rot = -90도이므로, sin(-90) = -1. p.facing * (-45 * -1) = p.facing * 45
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 공중 위 (uair)
        this._attackTable['uair'] = {
            name: '공중 위 공격',
            damage: 13, 
            baseKb: 250, 
            kbScaling: 60, 
            angleDeg: -90, // 수직 위로 띄움
            startup: 0.05, 
            active: 0.15, 
            endlag: 0.2, 
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.05) / 0.15));
                const rot = 0; // 수직 위 조준
                
                const thrustAmt = Math.sin(progress * Math.PI);
                const handX = p.x + p.w / 2 + p.facing * (-5);
                const handY = p.y + p.h - 15 - (thrustAmt * 40); // 위로 쑥 찌름
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 공중 아래 (dair)
        this._attackTable['dair'] = {
            name: '공중 아래 공격',
            damage: 15, 
            baseKb: 200, 
            kbScaling: 50, 
            angleDeg: 90, // 아래로 수직 낙하 (메테오 스매시)
            startup: 0.05, 
            active: 0.15, 
            endlag: 0.2, 
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.05) / 0.15));
                // 히트박스는 캐릭터 정중앙 아래, 좌우 이동 없음
                const centerX = p.x + p.w / 2;
                const thrustAmt = Math.sin(progress * Math.PI);
                const tipY = p.y + p.h + 20 + thrustAmt * 50; // 발 아래로 쭉 찌름
                const boxW = 44;
                const boxH = 50;
                return { x: centerX - boxW/2, y: p.y + p.h - 10, w: boxW, h: tipY - (p.y + p.h - 10) };
            }
        };

        // 옆 스페셜 (장거리 가로베기 돌진)
        this._attackTable['sideB'] = {
            name: '하늘 베기',
            damage: 18, 
            baseKb: 300, 
            kbScaling: 60, 
            angleDeg: 45, 
            startup: 0.5, // 뒤로 빠지면서 존버하는 시간 증가 (기존 0.3 -> 0.5)
            active: 0.2,
            endlag: 0.4, 
            color: '#8a1c1c', 
            hitbox: p => {
                const centerDist = 90; // 몸 앞으로 90
                const centerX = p.x + p.w / 2 + p.facing * centerDist;
                const centerY = p.y + p.h / 2;
                
                // 돌진하며 가로로 넓게 베는 범위
                const boxW = 140;
                const boxH = 60;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 중립 스페셜 (장전)
        this._attackTable['neutralB'] = {
            name: '장전',
            damage: 0, 
            baseKb: 0, 
            kbScaling: 0, 
            angleDeg: 0, 
            startup: 0.1, 
            active: 0.5,
            endlag: 0.3,
            color: 'transparent', 
            hitbox: p => null
        };

        // 아래 스페셜 (망)
        this._attackTable['downB'] = {
            name: '뇌격',
            damage: 0,
            baseKb: 0,
            kbScaling: 0,
            angleDeg: 0,
            startup: 0.5,
            active: 0.1,
            endlag: 0.3,
            color: 'transparent',
            hitbox: p => null
        };

        // 대시 공격 (도약 내려찍기)
        this._attackTable['dash'] = {
            name: '대쉬 공격',
            damage: 12, 
            baseKb: 200, 
            kbScaling: 45, 
            angleDeg: 30, // 사선 위로 날려버림
            startup: 0.02, // 유저 요청: 이동하다 공격하는 느낌 없애기 위해 즉발로 변경
            active: 0.08, // 타격 동작 속도 대폭 상승
            endlag: 0.40, // 유저 요청: 딜레이 조금 큼
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.02) / 0.08));
                const handOffset = 10 + progress * 30; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 15;
                
                // 위쪽에서 바닥으로 찍어내림
                const startRot = 0; 
                const endRot = -Math.PI * 0.8; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                // 지면 아래로 뚫리지 않도록 Y 클램프
                const floorY = p.y + p.h;
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                const rawTop = centerY - boxH/2;
                const rawBot = centerY + boxH/2;
                const clampedBot = Math.min(rawBot, floorY);
                const clampedH = Math.max(0, clampedBot - rawTop);
                return { x: centerX - boxW/2, y: rawTop, w: boxW, h: clampedH };
            }
        };

        this._attackTable['jab'] = {
            name: '평타',
            damage: 8,  
            baseKb: 180, 
            kbScaling: 30, 
            angleDeg: -30, 
            startup: 0.04, 
            active: 0.10, 
            endlag: 0.08, 
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.04) / 0.10));
                const handOffset = 25;
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 15;
                
                const rot = -progress * (Math.PI * 0.6); // 0 -> -108도 회전
                
                // 회전하는 검(직사각형)을 감싸는 정확한 최소 크기 AABB(Axis-Aligned Bounding Box) 계산
                const centerDist = 42; // 칼날 중심
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos; // 검 길이 85, 두께 15 기준으로 투영
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 앞 강공격 (올려치기)
        this._attackTable['ftilt'] = {
            name: '앞 강공격',
            damage: 15, 
            baseKb: 320, 
            kbScaling: 55, 
            angleDeg: -60, 
            startup: 0.02, // 즉발
            active: 0.12, 
            endlag: 0.45, // 유저 요청: 후딜레이를 매우 길게 (빗나가면 큰 빈틈)
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.02) / 0.12));
                const handOffset = -5 + progress * 25;
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 15;
                
                const startRot = Math.PI; 
                const endRot = Math.PI * 1.7; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 42; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 아래 강공격 (하단 찌르기)
        this._attackTable['dtilt'] = {
            name: '아래 강공격',
            damage: 9, 
            baseKb: 150, 
            kbScaling: 35, 
            angleDeg: -15, 
            startup: 0.02, 
            active: 0.08, 
            endlag: 0.35, // 찌르고 멈춰있는 큰 딜레이
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.02) / 0.08));
                const handOffset = -10 + progress * 50; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 5; 
                
                const rot = -Math.PI * 0.65; 
                
                const centerDist = 45; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 90 * absSin + 15 * absCos;
                const boxH = 90 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 위 강공격 (상단 후리기)
        this._attackTable['utilt'] = {
            name: '위 강공격',
            damage: 10, 
            baseKb: 260, 
            kbScaling: 40, 
            angleDeg: -90, 
            startup: 0.02, 
            active: 0.12, 
            endlag: 0.40, // 쳐올리고 나서 폼을 오래 잡음
            color: '#8a1c1c', 
            hitbox: p => {
                const progress = Math.max(0, Math.min(1, (p.attackPhaseTime - 0.02) / 0.12));
                const handOffset = 0; 
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 25; 
                
                const startRot = -Math.PI * 0.5; 
                const endRot = Math.PI * 0.2; 
                const rot = startRot + progress * (endRot - startRot);
                
                const centerDist = 42; 
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 85 * absSin + 15 * absCos;
                const boxH = 85 * absCos + 15 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 위 필살기 (뇌염승)
        this._attackTable['upB'] = {
            name: '도약',
            damage: 18, 
            baseKb: 400, 
            kbScaling: 80, 
            angleDeg: -70, // 위로 베어 날림
            startup: 0.15, // 등 뒤에서 검을 뽑는 준비
            active: 0.55, // 솟구치며 베기 (0.55초로 늘려 스윙을 부드럽게)
            endlag: 0.05, // 무방비 추락 전 딜레이
            color: '#ff3300', 
            hitbox: p => {
                const progress = (p.attackPhaseTime - 0.15) / 0.55;
                
                // 올라가는 동안에는 피해를 주지 않음 (로켓 페이즈: 0.0 ~ 0.5)
                if (progress <= 0.5) return null;

                // 최고점 도달 시 등 뒤에서 앞으로 휘두르는 마무리 일격 (0.5 ~ 1.0)
                const subProg = (progress - 0.5) / 0.5; // 0 ~ 1
                
                // 손 위치
                const handOffset = 10 - subProg * 10;
                const handX = p.x + p.w / 2 + p.facing * (-5 + handOffset);
                const handY = p.y + p.h - 15;
                
                // 각도 (한 바퀴를 베듯이 넓게)
                const startRot = Math.PI * 0.8;
                const endRot = -Math.PI * 1.2; // 0.8 PI에서 -1.2 PI까지 정확히 360도 회전
                const rot = startRot + subProg * (endRot - startRot);
                
                // 0.85 시각적 스케일이 적용된 검의 크기에 맞춘 중심점 및 투영 박스 계산
                const centerDist = 36; // 42.5 * 0.85
                const centerX = handX - p.facing * (centerDist * Math.sin(rot));
                const centerY = handY - (centerDist * Math.cos(rot));
                
                const absSin = Math.abs(Math.sin(rot));
                const absCos = Math.abs(Math.cos(rot));
                const boxW = 72 * absSin + 17 * absCos; // 길이 85*0.85=72, 두께 20*0.85=17
                const boxH = 72 * absCos + 17 * absSin;
                
                return { x: centerX - boxW/2, y: centerY - boxH/2, w: boxW, h: boxH };
            }
        };

        // 쾌도난마
        this._attackTable['kwaedo'] = {
            name: '전장',
            damage: 16,
            baseKb: 450,
            kbScaling: 70,
            angleDeg: 60, // 양쪽 대각선 위로!
            kbDir: (attacker, target) => {
                if (!target) return attacker.facing;
                return (target.x + target.w/2) > (attacker.x + attacker.w/2) ? 1 : -1;
            },
            startup: 0.3,
            active: 3.8, // 전체 동작 시간 확장
            endlag: 0.5,
            color: '#ff0000',
            hitbox: p => {
                if (p.attackPhase === 'active' && p.attackPhaseTime >= 3.4) {
                    return { x: p.x - 70, y: p.y - 30, w: p.w + 140, h: p.h + 60 };
                }
                return null;
            }
        };

        // 유저 요청: 기본 상태일 때 공격력 0.6배로 감소
        for (const key in this._attackTable) {
            if (this._attackTable[key].damage) {
                this._attackTable[key].damage = Math.floor(this._attackTable[key].damage * 0.6);
            }
        }
    }

    respawn() {
        super.respawn();
        this.ammoCount = 0;
        this.ammoType = 'none';
        this.currentAttackIsBuffed = false;
        this.isOverheated = false;
        this.reloadCooldown = 0; // 죽으면 쿨다운 리셋
        this.mangTimer = 0;
        this.mangHitRequired = 0; // 죽으면 망 재사용 타격 횟수도 리셋
        this.kbScaleMult = 1.0;
        this.selfShakeTimer = 0;
    }

    startSpecial(key) {
        if (key === 'sideB') {
            if (keys['ArrowLeft']) this.facing = -1;
            else if (keys['ArrowRight']) this.facing = 1;
        }
        this.startAttack(key);
    }

    startAttack(key, chargeMult = 1.0) {
        if (key === 'neutralB') {
            if (this.reloadCooldown > 0) {
                // 쿨다운 중일 때
                if (!this.isOverheated && this.ammoCount > 0) {
                    super.startAttack(key, chargeMult);
                    this.currentAttackIsBuffed = false;
                    this.currentAttackAmmoType = 'none';
                    
                    // 재사용 대기시간 중 중립B 입력 -> 쾌도난마 발동!
                    this._currentAttackKey = 'kwaedo';
                    this.attackData = this._attackTable['kwaedo'];
                    this.isAttacking = true;
                    this.attackPhase = 'startup';
                    this.attackPhaseTime = 0;
                    
                    // 현재 탄환 상태 기억
                    this.kwaedoStartAmmo = this.ammoCount;
                    this.kwaedoAmmoType = this.ammoType;
                    this.kwaedoLanded = false;
                    
                    // 최종 배율 계산 (기본 1.0 + 소모한 탄환에 따른 추가 배율)
                    this.kwaedoMult = 1.0;
                    if (this.ammoType === 'maeng-ho-pyo') {
                        this.kwaedoMult += this.ammoCount * 0.3;
                    } else {
                        this.kwaedoMult += this.ammoCount * 0.2;
                    }
                    return;
                } else {
                    // 쾌도난마 조건을 만족하지 못하는데(탄환 부족 등) 장전을 시도한 경우 무시
                    return;
                }
            }
        }

        if (key === 'downB' && this.mangHitRequired > 0) {
            return; // 타격 횟수를 채우지 못했으면 망 스킬 무시
        }

        super.startAttack(key, chargeMult);
        
        this.currentAttackIsBuffed = false;
        this.currentAttackAmmoType = 'none';

        if (key === 'neutralB') {
            this.ammoCount = 12;
            this.isOverheated = false; // 장전 시 오버히트 해제
            this.reloadCooldown = 45.0; // 장전 후 45초 쿨다운 시작
            if (this.damagePct >= 180) {
                this.ammoType = 'maeng-ho-pyo';
            } else {
                this.ammoType = 'ho-pyo';
            }
        }

        if (key === 'dash') {
            // 미끄러지는 거리를 크게 늘리기 위해 매우 높은 관성 부여
            this.vx = this.facing * 1200; 
        }
        
        if (key === 'sideB') {
            // 준비 모션에서 뒤로 살짝 밀려나는 관성
            this.vx = -this.facing * 500;
        }

        // 탄환 소모 로직 (평타 'jab' 제외, 버프 스킬 제외)
        if (this.isAttacking && this.attackData && key !== 'jab' && key !== 'neutralB' && key !== 'downB') {
            if (this.ammoCount > 0) {
                this.ammoCount--;
                this.currentAttackIsBuffed = true;
                this.currentAttackAmmoType = this.ammoType;
                
                // 오버히트 예약 (공격이 완전히 끝난 후 update 함수에서 적용됨)
                if (this.ammoCount === 0) {
                    // 예약됨
                }
            }
        }
    }

    onTargetHit(target, damage) {
        if (this.mangHitRequired > 0) {
            this.mangHitRequired--;
            if (this.mangHitRequired < 0) this.mangHitRequired = 0;
        }

        // 업적을 위해 망 버프 중 타격 횟수 누적
        if (this.mangTimer > 0) {
            if (window.matchStats) {
                window.matchStats.noehoengMangHits = (window.matchStats.noehoengMangHits || 0) + 1;
            }
        }

        // 업적: 강기-신 (damagePct >= 180) 상태에서 가한 피해량 누적
        if (this === p1 && this.damagePct >= 180 && window.matchStats) {
            window.matchStats.noehoengGanggiDamage = (window.matchStats.noehoengGanggiDamage || 0) + damage;
        }
    }

    update(delta) {
        if (this.mangTimer > 0) {
            this.mangTimer -= delta;
            if (this.mangTimer < 0) this.mangTimer = 0;
        }

        if (this.selfShakeTimer > 0) {
            this.selfShakeTimer -= delta;
            if (this.selfShakeTimer < 0) this.selfShakeTimer = 0;
        }

        if (this.reloadCooldown > 0) {
            this.reloadCooldown -= delta;
            if (this.reloadCooldown <= 0) {
                this.reloadCooldown = 0;
                this.hitFlashTimer = 0.1;
            }
        }
        
        // --- 오버히트 발동 조건 (탄환 0 & 공격 종료 후) ---
        if (this.ammoCount === 0 && this.ammoType !== 'none' && !this.isAttacking && !this.isOverheated) {
            this.isOverheated = true;
        }
        
        // --- 패시브: 강기 & 강기-신 (이동속도 증가) ---
        let moveMult = 1.0;
        if (this.damagePct >= 180) {
            moveMult = 1.2; // 강기-신: 20% 증가
        } else if (this.damagePct >= 90) {
            moveMult = 1.1; // 강기: 10% 증가
        }
        
        // --- 디버프: 오버히트 (이동속도 15% 감소) ---
        if (this.isOverheated) {
            moveMult *= 0.85; 
        }
        
        this.walkSpeed = 320 * moveMult;
        this.runSpeed = 620 * moveMult;
        this.walkAccel = 1800 * moveMult;
        this.runAccel = 2800 * moveMult;

        super.update(delta);
    }
    
    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred = false) {
        let finalDamage = damage;
        // 오버히트 시 받는 피해량 40% 증가
        if (this.isOverheated) {
            finalDamage *= 1.40;
        }
        return super.takeDamage(finalDamage, baseKb, kbScaling, angleDeg, deferred);
    }

    updateAttack(delta) {
        const prevPhase = this.attackPhase;
        
        // 쾌도난마 방어력/슈퍼아머 관리 및 damageMult 초기화
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'kwaedo') {
            if (this.attackPhase === 'startup' || this.attackPhase === 'active') {
                this.isSuperArmor = true;
                this.defenseMult = 0.2; // 80% 감소
            } else {
                this.isSuperArmor = false;
                this.defenseMult = 1.0;
            }
            // active 중 3.4초 이후(찍기) 혹은 endlag 충격파 발생 시 데미지 배율 적용
            const isSlamming = (this.attackPhase === 'active' && this.attackPhaseTime >= 3.4) || 
                               (this.attackPhase === 'endlag' && this.attackPhaseTime < 0.15);
            if (isSlamming) {
                this.damageMult = this.kwaedoMult;
            } else {
                this.damageMult = 1.0;
            }
        } else {
            this.isSuperArmor = false;
            this.defenseMult = 1.0;
            if (!this.isAttacking || !this.attackData) {
                this.damageMult = 1.0;
            }
        }
        
        // --- 쾌도난마(특수기믹) 페이즈별 조작/물리 덮어쓰기 ---
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'kwaedo') {
            const t = this.attackPhaseTime;
            if (this.attackPhase === 'startup') {
                this.vx = 0; // 정지
            } else if (this.attackPhase === 'active') {
                if (t < 1.5) {
                    // 탄환 소모 중
                    const consumeRatio = t / 1.5;
                    const remaining = Math.max(0, Math.floor(this.kwaedoStartAmmo * (1 - consumeRatio)));
                    if (this.ammoCount > remaining) {
                        this.ammoCount = remaining;
                    }
                    this.vx = 0; 
                    // 공중에서 시전 시 낙하(중력 적용)하도록 vy=0 제거
                } else if (t < 2.5) {
                    // 1초 대기 시간 (검 불태우며 정지)
                    this.vx = 0;
                    // 여기서도 공중일 경우 계속 낙하
                } else if (t < 2.8) {
                    // 공중 도약 (0.3초간 로켓 상승)
                    this.vy = -4000;
                    this.vx = 0; // 관성 제거
                    if (typeof keys !== 'undefined') {
                        if (keys['ArrowLeft']) this.vx = -1200;
                        if (keys['ArrowRight']) this.vx = 1200;
                    }
                } else if (t < 3.4) {
                    // 체공 (0.6초간 여유)
                    this.vy = 0;
                    this.vx = 0; // 관성 제거
                    if (typeof keys !== 'undefined') {
                        if (keys['ArrowLeft']) this.vx = -1000;
                        if (keys['ArrowRight']) this.vx = 1000;
                    }
                } else {
                    // 급강하 내려찍기
                    if (!this.kwaedoLanded) {
                        const mf = (typeof currentStage !== 'undefined' && currentStage.mainFloor) ? currentStage.mainFloor : {x:-9999, y:9999, w:0, h:0};
                        
                        this.vx = 0;
                        if (this.x + this.w > mf.x && this.x < mf.x + mf.w) {
                            const nextY = this.y + 8000 * delta;
                            // 터널링 방지: 다음 프레임에 바닥을 관통하면 바닥에 딱 맞게 vy 조절
                                if (nextY + this.h >= mf.y && this.y + this.h <= mf.y) {
                                    if (delta > 0) this.vy = (mf.y - (this.y + this.h)) / delta;
                                    else this.vy = 8000;
                                } else {
                                    this.vy = 8000;
                                }
                        } else {
                            this.vy = 8000;
                        }
                        
                        if (this.isOnFloor) {
                            this.kwaedoLanded = true;
                            this.selfShakeTimer = 0.8; // 강한 화면 흔들림 효과
                            // 바닥에 닿는 순간, activePhaseTime을 3.6초로 맞춰 충돌/폭발 타이밍을 고정
                            if (this.attackPhaseTime < 3.6) this.attackPhaseTime = 3.6;
                        }
                    } else {
                        // 땅에 닿은 후 active 잔류 시간
                        this.vx = 0; 
                        this.vy = 0;
                    }
                }
            } else if (this.attackPhase === 'endlag') {
                this.vx = 0;
                if (t === 0 && prevPhase === 'active') {
                    // 공격이 종료되는 시점에 즉시 오버히트 및 쿨다운
                    this.isOverheated = true;
                    this.ammoCount = 0;
                }
            }
        }
        
        // 유저 요청: 기본 상태일 때 공격속도 1.1배 증가
        let speedMult = 1.1;
        if (this.currentAttackIsBuffed) {
            // 장전 시 너프된 1.1배속 기준에서 추가로 곱연산
            if (this.currentAttackAmmoType === 'ho-pyo') speedMult *= 1.2;
            else if (this.currentAttackAmmoType === 'maeng-ho-pyo') speedMult *= 1.5;
        }
        super.updateAttack(delta * speedMult);
        
        // --- 데미지 버프 로직 적용 ---
        if (this.attackPhase === 'active' && this.activeHitbox) {
            let finalDmgMult = 1.0;
            if (this.currentAttackIsBuffed) {
                 if (this.currentAttackAmmoType === 'ho-pyo') finalDmgMult *= 1.6;
                 else if (this.currentAttackAmmoType === 'maeng-ho-pyo') finalDmgMult *= 2.1;
            }

            // 망 버프 (데미지 1.6배)
            if (this.mangTimer > 0) {
                finalDmgMult *= 1.6;
                this.kbScaleMult = 1.1; // 넉백 스케일링 1.1배
            } else {
                this.kbScaleMult = 1.0;
            }

            if (this.isOverheated) {
                this.kbScaleMult *= 0.9; // 오버히트 시 날리기 위력(넉백) 10% 감소
            }

            // 히트박스 또는 공격 데이터의 데미지를 직접 변조
            let baseDamage = this.activeHitbox.damage !== undefined ? this.activeHitbox.damage : this.attackData.damage;
            if (baseDamage !== undefined) {
                let modifiedDamage = baseDamage * finalDmgMult;
                if (finalDmgMult !== 1.0) {
                    modifiedDamage = Math.ceil(modifiedDamage); // 버프 시 소수점 올림 적용
                }
                this.activeHitbox.damage = modifiedDamage;
            }
        }
        
        const isSideB = this._currentAttackKey === 'sideB';
        if (isSideB) {
            if (this.attackPhase === 'active' && prevPhase === 'startup') {
                // 발동 순간 초고속 돌진 (속도 10% 감소)
                this.vx = this.facing * 3150;
            } else if (this.attackPhase === 'endlag' && prevPhase === 'active') {
                // 돌진 끝, 브레이크
                this.vx = 0;
            }
        }
        
        const isUpB   = this._currentAttackKey === 'upB';
        if (isUpB) {
            if (this.attackPhase === 'active' && prevPhase === 'startup') {
                // 기본 복귀력 (선딜레이 동안 낙하하는 것을 감안하여 40% 증가)
                let jumpVel = -980; 
                
                // 버프에 따른 복귀력 추가 상승
                if (this.currentAttackIsBuffed) {
                    if (this.currentAttackAmmoType === 'ho-pyo') {
                        jumpVel *= 1.15; // 15% 추가 상승
                    } else if (this.currentAttackAmmoType === 'maeng-ho-pyo') {
                        jumpVel *= 1.35; // 35% 추가 상승
                    }
                }
                
                this.vy = jumpVel;
                this.vx = this.facing * 300; // 앞으로 도약 관성
            } else if (this.attackPhase === 'active') {
                // 솟구치는 동안 공중 좌우 컨트롤 살짝 허용
                if (keys['ArrowLeft']) this.vx -= 1000 * delta;
                if (keys['ArrowRight']) this.vx += 1000 * delta;
                this.vx = Math.max(-400, Math.min(400, this.vx));
            } else if (this.attackPhase === 'endlag' && prevPhase === 'active') {
                // 기술 끝 → 관성은 그대로 유지. 중력이 자연스럽게 감속시켜 조금만 더 올라갔다 떨어짐
                this.vx = 0;
                // vy는 건드리지 않음 → 올라가던 속도가 중력에 의해 서서히 줄고 정점 후 낙하
                if (typeof this.enterSpecialFall === 'function') {
                    this.enterSpecialFall();
                } else {
                    this.state = 'special_fall';
                }
            }
        }
        
        const isDownB = this._currentAttackKey === 'downB';
        if (isDownB) {
            if (this.attackPhase === 'active' && prevPhase === 'startup') {
                // 망 버프 생성 시 (10초 동안 대미지 효과)
                this.mangTimer = 10.0;
                this.mangHitRequired = 25;
                // 뇌횡 자신만 강하게 흔들리도록 타이머 설정
                this.selfShakeTimer = 0.3;
            }
        }

        // 도약 내려찍기가 끝나는 순간(바닥에 쾅 찍히고 후딜레이 진입 시) 강제로 브레이크
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'dash') {
            if (prevPhase === 'active' && this.attackPhase === 'endlag') {
                this.vx = 0; // 즉시 이동 멈춤
            }
        }
    }



    draw(ctx) {
        ctx.save();
        if (this.selfShakeTimer > 0) {
            const shake = 15 * (this.selfShakeTimer / 0.3); // 진폭을 15로 더 강하게
            ctx.translate((Math.random()-0.5)*shake*2, (Math.random()-0.5)*shake*2);
        }

        // 1. 기본 마리오(Player) 외형 먼저 그리기
        super.draw(ctx);

        if (this.state === 'dead_waiting') {
            ctx.restore(); // 전체 화면(selfShakeTimer) 캔버스 되돌리기 (조기 리턴 시 누락 방지)
            return;
        }

        ctx.save();
        const blink = this.isInvincible && Math.floor(this.invincibleTimer * 15) % 2 === 0;
        if (blink) ctx.globalAlpha = 0.3;

        // 히트스턴 등 회전 상태일 때 똑같이 기준점 잡고 회전
        if (this.state === 'hitstun' || this.state === 'aerial_recovery') {
            const cx = this.x + this.w / 2, cy = this.y + this.h / 2;
            ctx.translate(cx, cy);
            ctx.rotate(this.spinAngle);
            ctx.translate(-cx, -cy);
        }

        let drawX = this.x; let drawY = this.y;
        let dw = this.w; let dh = this.h;

        // --- 패시브 오라 이펙트 (강기 & 강기-신) ---
        ctx.save();
        if (this.isOverheated) {
            // 오버히트 디버프 이펙트 (과열된 붉은색)
            ctx.shadowColor = '#ff0000';
            // ctx.shadowBlur removed for performance
            ctx.fillStyle = `rgba(255, 0, 0, ${0.3 + Math.random() * 0.2})`;
            ctx.fillRect(drawX, drawY, dw, dh);
            
            ctx.strokeStyle = `rgba(255, 0, 0, ${0.5 + Math.random() * 0.5})`;
            ctx.lineWidth = 2;
            ctx.strokeRect(drawX - 2 + Math.random()*4, drawY - 2 + Math.random()*4, dw + 4, dh + 4);
        } else if (this.damagePct >= 180) {
            // 강기-신: 밝은 노란색 + 밝은 빨간색 오라
            ctx.shadowColor = '#ffcc00';
            // ctx.shadowBlur removed for performance
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.8)';
            ctx.lineWidth = 3;
            ctx.strokeRect(drawX - 4, drawY - 4, dw + 8, dh + 8);
            
            // 잔상 느낌의 떨리는 윤곽선
            ctx.strokeStyle = 'rgba(255, 204, 0, 0.5)';
            ctx.lineWidth = 1;
            ctx.strokeRect(drawX - 8 + Math.random() * 2, drawY - 8 + Math.random() * 2, dw + 16, dh + 16);
        } else if (this.damagePct >= 90) {
            // 강기: 밝은 빨간색 오라
            ctx.shadowColor = '#ff3333';
            // ctx.shadowBlur removed for performance
            ctx.strokeStyle = 'rgba(255, 50, 50, 0.6)';
            ctx.lineWidth = 2;
            ctx.strokeRect(drawX - 2, drawY - 2, dw + 4, dh + 4);
        }
        ctx.restore();

        const isDown = ['down', 'rolling', 'tech_attack', 'spot_dodge'].includes(this.state);
        if (isDown) {
            dw = this.h + 12;
            dh = Math.round(this.w * 0.55);
            drawX = this.x + this.w / 2 - dw / 2;
            drawY = this.y + this.h - dh;
        } else if (this.state !== 'hitstun' && this.state !== 'aerial_recovery') {
            let scaleX = 1.0, scaleY = 1.0;
            let rot = 0;
            let shiftX = 0, shiftY = 0;

            if (this.isAttacking && this.attackData) {
                const d = this.attackData;
                const name = this._currentAttackKey || '';
                let progress = 0;

                if (this.attackPhase === 'startup') {
                    progress = this.attackPhaseTime / d.startup;
                    if (name === 'bthrow') {
                        rot = progress * Math.PI * 2 * 3;
                    } else if (name.includes('smash') || name.includes('tilt')) {
                        rot = -this.facing * 0.15 * progress;
                        scaleY = 0.95 + 0.05 * (1 - progress);
                        scaleX = 1.05 - 0.05 * (1 - progress);
                    }
                } else if (this.attackPhase === 'active') {
                    progress = (this.attackPhaseTime - d.startup) / d.active;
                    if (name.includes('smash') || name === 'dash') {
                        rot = this.facing * 0.25;
                        scaleX = 1.15; scaleY = 0.85;
                        shiftX = this.facing * 8;
                    } else if (name.includes('tilt') || name === 'jab') {
                        rot = this.facing * 0.1;
                        shiftX = this.facing * 4;
                    }
                } else if (this.attackPhase === 'endlag') {
                    progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                    rot = this.facing * 0.1 * (1 - progress);
                    shiftX = this.facing * 4 * (1 - progress);
                }
            } else if (this.isChargingSmash) {
                rot = -this.facing * 0.2;
                scaleY = 0.85; scaleX = 1.15;
            }

            const cx2 = drawX + this.w / 2, cy2 = drawY + this.h / 2;
            ctx.translate(cx2, cy2);
            ctx.rotate(rot);
            ctx.scale(scaleX, scaleY);
            ctx.translate(-cx2 + shiftX, -cy2 + shiftY);
        }

        // 1. 어깨에 밀착해서 걸친 붉은 코트
        ctx.fillStyle = '#b30000'; // 선명한 붉은색 코트
        const coatSway = (this.vx !== 0) ? -this.facing * 5 : -this.facing * 1; 
        
        ctx.beginPath();
        if (this.facing > 0) {
            ctx.moveTo(drawX + 15, drawY - 2);
            ctx.lineTo(drawX - 4, drawY + 5);
            ctx.lineTo(drawX - 8 + coatSway, drawY + dh + 4);
            ctx.lineTo(drawX - 2 + coatSway, drawY + dh + 2);
            ctx.lineTo(drawX + 8, drawY + 15);
        } else {
            ctx.moveTo(drawX + dw - 15, drawY - 2);
            ctx.lineTo(drawX + dw + 4, drawY + 5);
            ctx.lineTo(drawX + dw + 8 + coatSway, drawY + dh + 4);
            ctx.lineTo(drawX + dw + 2 + coatSway, drawY + dh + 2);
            ctx.lineTo(drawX + dw - 8, drawY + 15);
        }
        ctx.fill();

        ctx.fillStyle = '#f1c40f';
        if (this.facing > 0) {
            ctx.fillRect(drawX + 4, drawY + 18, 4, 4);
            ctx.fillRect(drawX + 4, drawY + 28, 4, 4);
        } else {
            ctx.fillRect(drawX + dw - 8, drawY + 18, 4, 4);
            ctx.fillRect(drawX + dw - 8, drawY + 28, 4, 4);
        }

        // 2. 검은 머리카락
        ctx.fillStyle = this.hairColor || '#1a1a1a';
        ctx.beginPath();
        ctx.moveTo(drawX, drawY + 15);
        ctx.lineTo(drawX, drawY - 2);
        ctx.lineTo(drawX + dw * 0.2, drawY - 6);
        ctx.lineTo(drawX + dw * 0.4, drawY - 2);
        ctx.lineTo(drawX + dw * 0.6, drawY - 8);
        ctx.lineTo(drawX + dw * 0.8, drawY - 2);
        ctx.lineTo(drawX + dw, drawY - 5);
        ctx.lineTo(drawX + dw + 2, drawY + 15);
        ctx.lineTo(drawX + dw - 5, drawY + 8);
        ctx.lineTo(drawX + 5, drawY + 8);
        ctx.fill();

        // 3. 노란 브릿지
        ctx.fillStyle = this.streakColor || '#f1c40f';
        ctx.beginPath();
        if (this.facing > 0) {
            ctx.moveTo(drawX + dw - 15, drawY - 2);
            ctx.lineTo(drawX + dw, drawY - 5);
            ctx.lineTo(drawX + dw + 4, drawY + 10);
            ctx.lineTo(drawX + dw - 8, drawY + 15);
            ctx.lineTo(drawX + dw - 10, drawY + 5);
        } else {
            ctx.moveTo(drawX + 15, drawY - 2);
            ctx.lineTo(drawX, drawY - 5);
            ctx.lineTo(drawX - 4, drawY + 10);
            ctx.lineTo(drawX + 8, drawY + 15);
            ctx.lineTo(drawX + 10, drawY + 5);
        }
        ctx.fill();

        // 3.5 물고 있는 붉은 담배 꽁초
        ctx.fillStyle = '#cc0000';
        if (this.facing > 0) {
            ctx.fillRect(drawX + dw - 2, drawY + 16, 12, 3);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(drawX + dw + 10, drawY + 16, 3, 3);
        } else {
            ctx.fillRect(drawX - 10, drawY + 16, 12, 3);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(drawX - 13, drawY + 16, 3, 3);
        }

        // 4. 건블레이드 대검 (천퇴성도)
        ctx.save();
        
        let handOffset = 0;
        let swordRot = Math.PI / 2 + Math.PI / 12; // 기본 각도 (뒤로 눕혀짐)
        let flipSword = 1; // 칼날 반전 여부
        let yOffset = 15; // 기본 무기 높이

        if (this.isChargingSmash && this.smashKey === 'fsmash') {
            // 차징 중: 검을 등 뒤로 크게 젖히고 힘을 모음
            handOffset = 10;
            swordRot = Math.PI * 0.3; // 뒤쪽 위를 향함 (+54도)
            
            // 차징이 길어질수록 덜덜 떨리는 효과 추가
            const shakeAmt = Math.min(1.0, this.smashChargeTimer / 1.5) * 3;
            const shakeX = (Math.random() - 0.5) * shakeAmt;
            const shakeY = (Math.random() - 0.5) * shakeAmt;
            ctx.translate(shakeX, shakeY);
        } else if (this.isChargingSmash && this.smashKey === 'usmash') {
            flipSword = -1; // 올려칠 것이므로 칼날 반전
            handOffset = 15;
            swordRot = -Math.PI * 0.5; // 전방을 향해 뻗고 대기
            
            const shakeAmt = Math.min(1.0, this.smashChargeTimer / 1.5) * 3;
            const shakeX = (Math.random() - 0.5) * shakeAmt;
            const shakeY = (Math.random() - 0.5) * shakeAmt;
            ctx.translate(shakeX, shakeY);
        } else if (this.isChargingSmash && this.smashKey === 'dsmash') {
            // 하단 찌르기 준비: 바닥에 낮게 깔고 대기
            handOffset = -10;
            swordRot = -Math.PI * 0.5; // 전방 수평
            
            const shakeAmt = Math.min(1.0, this.smashChargeTimer / 1.5) * 3;
            const shakeX = (Math.random() - 0.5) * shakeAmt;
            const shakeY = (Math.random() - 0.5) * shakeAmt;
            ctx.translate(shakeX, shakeY);
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'ftilt') {
            flipSword = -1; // 위로 올려치므로 칼날 반전
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = progress * -5;
                swordRot = Math.PI; // 아래로 대기
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                handOffset = -5 + progress * 25;
                const startActiveRot = Math.PI;
                swordRot = startActiveRot + progress * (Math.PI * 0.7); // 1.7 PI 까지
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 20 * (1 - progress);
                const endActiveRot = Math.PI * 1.7;
                const baseRot = Math.PI * 2.5 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'bair') {
            const d = this.attackData;
            let progress = 0;
            // 히트박스 코드와 시각적 handOffset 동기화 (-10에서 최대 -50까지)
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = -10 + (1 - progress) * 20; // 앞에서 뒤로 장전
                swordRot = Math.PI * 0.5; 
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                const easeOut = Math.sin(progress * Math.PI);
                handOffset = -10 - easeOut * 40; // 히트박스 코드(-10 - thrustAmt * 40)와 일치
                swordRot = Math.PI * 0.5; 
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = -10 + progress * 20; // 회수
                swordRot = Math.PI * 0.5; 
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dtilt') {
            const d = this.attackData;
            let progress = 0;
            swordRot = -Math.PI * 0.65; 
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = -10 * progress; 
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                handOffset = -10 + progress * 50; 
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 40 * (1 - progress); 
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'fair') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 10 * progress; 
                swordRot = Math.PI * 0.2; // 등 뒤 대기
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                handOffset = 10 + progress * 20; 
                const startRot = Math.PI * 0.2; 
                const endRot = -Math.PI * 0.8; 
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 30 * (1 - progress);
                const endActiveRot = -Math.PI * 0.8;
                const baseRot = -(Math.PI * 1.5 - Math.PI / 12);
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'jab') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                // 검을 머리 위(0도)로 즉시 치켜듬
                handOffset = 10; 
                swordRot = 0;
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                // 머리 위에서 앞쪽으로 강하게 휘둘러 수평(-90도)으로 쾅 내려찍음
                handOffset = 10 + progress * 20; 
                const startRot = 0; 
                const endRot = -Math.PI * 0.5; // 전방 수평
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                const endActiveRot = -Math.PI * 0.5;
                
                // 수평으로 땅에 박힌 채 대기
                if (progress < 0.8) {
                    handOffset = 30;
                    swordRot = endActiveRot;
                } else {
                    // 마지막 순간에 거둬들임
                    const returnProgress = (progress - 0.8) / 0.2;
                    handOffset = 30 * (1 - returnProgress);
                    const baseRot = Math.PI / 2 + Math.PI / 12;
                    swordRot = endActiveRot + returnProgress * (baseRot - endActiveRot);
                }
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'fsmash') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                // 차징 때 뒤로 젖힌 각도(Math.PI * 0.3)를 그대로 유지
                handOffset = 10; 
                swordRot = Math.PI * 0.3;
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                // 뒤에서부터 전방 바닥(-Math.PI * 0.85)으로 굉장히 빠르게 쾅!
                handOffset = 10 + progress * 30; 
                const startRot = Math.PI * 0.3; 
                const endRot = -Math.PI * 0.85; 
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                const endActiveRot = -Math.PI * 0.85;
                
                // 땅에 박힌 채로 딜레이
                if (progress < 0.7) {
                    handOffset = 40;
                    swordRot = endActiveRot;
                } else {
                    // 후딜레이 마지막 30% 동안 거둬들임
                    const returnProgress = (progress - 0.7) / 0.3;
                    handOffset = 40 * (1 - returnProgress);
                    // -각도에서 +각도로 자연스럽게 돌아가기 위해 보정
                    const baseRot = -(Math.PI * 2 - (Math.PI / 2 + Math.PI / 12));
                    swordRot = endActiveRot + returnProgress * (baseRot - endActiveRot);
                }
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'usmash') {
            flipSword = -1; // 위로 후려치므로 칼날 방향 반전
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 15; 
                swordRot = -Math.PI * 0.5; // 전방 대기 유지
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                handOffset = 15; 
                const startRot = -Math.PI * 0.5; // 전방 수평
                const endRot = 0; // 머리 위 수직
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                const endActiveRot = 0;
                
                // 수직으로 치켜든 채 폼 잡기
                if (progress < 0.6) {
                    handOffset = 15;
                    swordRot = endActiveRot;
                } else {
                    const returnProgress = (progress - 0.6) / 0.4;
                    handOffset = 15 * (1 - returnProgress);
                    const baseRot = Math.PI / 2 + Math.PI / 12;
                    swordRot = endActiveRot + returnProgress * (baseRot - endActiveRot);
                }
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dsmash') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = -10; 
                swordRot = -Math.PI * 0.5; // 전방 수평 대기
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                if (progress < 0.5) {
                    const subProg = progress * 2;
                    swordRot = -Math.PI * 0.5; 
                    handOffset = -10 + Math.sin(subProg * Math.PI) * 45; 
                } else {
                    const subProg = (progress - 0.5) * 2;
                    swordRot = Math.PI * 0.5; // 칼날이 갑자기 뒤를 향함
                    handOffset = -10 - Math.sin(subProg * Math.PI) * 45; 
                }
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                const endActiveRot = Math.PI * 0.5;
                if (progress < 0.5) {
                    handOffset = -10;
                    swordRot = endActiveRot;
                } else {
                    const returnProgress = (progress - 0.5) / 0.5;
                    handOffset = -10 * (1 - returnProgress);
                    const baseRot = Math.PI / 2 + Math.PI / 12;
                    swordRot = endActiveRot + returnProgress * (baseRot - endActiveRot);
                }
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'upB') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                // 검을 등 뒤로 젖힘 (아래를 향하게)
                handOffset = 10;
                swordRot = Math.PI * 0.8; // 거의 아래쪽/뒤쪽을 향함
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                if (progress <= 0.5) {
                    // 상승 중 (로켓 페이즈): 검을 계속 아래로 향하며 추진
                    handOffset = 10;
                    swordRot = Math.PI * 0.8; 
                } else {
                    // 최고점 (마무리 베기): 뒤에서 앞(위쪽)으로 크고 묵직하게 휘두름 (0.5 ~ 1.0 비율로 천천히)
                    const subProg = (progress - 0.5) / 0.5; // 0~1
                    handOffset = 10 - subProg * 10;
                    const startRot = Math.PI * 0.8;
                    const endRot = -Math.PI * 1.2; // 한 바퀴(360도) 풀 스윙
                    swordRot = startRot + subProg * (endRot - startRot);
                }
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                // 베고 난 후 폼에서 원래 상태로 복구
                const endActiveRot = -Math.PI * 1.2;
                const baseRot = Math.PI / 2 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
                handOffset = 0;
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'nair') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 0; 
                swordRot = 0; // 머리 위 대기
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                handOffset = 0; 
                const startRot = 0; 
                const endRot = -Math.PI * 2; // 앞쪽으로 360도 회전
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 0;
                const endActiveRot = -Math.PI * 2;
                // -360도에서 원래 각도(약 105도)로 돌아오려면 보정이 필요함
                const baseRot = -(Math.PI * 2 - (Math.PI / 2 + Math.PI / 12)); 
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'uair') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 5; 
                swordRot = 0; // 위로 대기
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                handOffset = 5; 
                swordRot = 0; // 수직 위
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 5 * (1 - progress);
                const endActiveRot = 0;
                const baseRot = Math.PI / 2 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dair') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 0; 
                swordRot = Math.PI; // 수직 아래 조준
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                swordRot = Math.PI; 
                handOffset = 0; 
                // 수직 아래로 내려가는 건 yOffset에서 처리됨
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 0;
                const endActiveRot = Math.PI;
                const baseRot = Math.PI / 2 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'utilt') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 0; 
                swordRot = -Math.PI * 0.5; // 전방 수평 대기
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                const startRot = -Math.PI * 0.5;
                const endRot = Math.PI * 0.5;
                swordRot = startRot + progress * (endRot - startRot); 
                handOffset = 0; 
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 0;
                const endActiveRot = Math.PI * 0.5;
                const baseRot = Math.PI / 2 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dash') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                handOffset = 10; 
                swordRot = 0; // 수직 위
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                const startRot = 0;
                const endRot = -Math.PI * 0.8;
                swordRot = startRot + progress * (endRot - startRot); 
                handOffset = 10 + progress * 30; 
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                const endActiveRot = -Math.PI * 0.8;
                if (progress < 0.7) {
                    handOffset = 40;
                    swordRot = endActiveRot; // 지면에 딱 닿고 정지
                } else {
                    const returnProg = (progress - 0.7) / 0.3;
                    handOffset = 40 * (1 - returnProg);
                    const baseRot = -(Math.PI * 1.5 - Math.PI / 12);
                    swordRot = endActiveRot + returnProg * (baseRot - endActiveRot);
                }
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'neutralB') {
            const d = this.attackData;
            let progress = 0;
            // 장전 시 검을 수직으로 꽂아세움
            handOffset = 10;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                const startRot = Math.PI / 2 + Math.PI / 12; // 기본 자세
                const endRot = -Math.PI * 0.1; 
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                swordRot = -Math.PI * 0.1;
                // 검 분리 연출은 아래 draw 영역에서 처리
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                const endActiveRot = -Math.PI * 0.1;
                const baseRot = Math.PI / 2 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'sideB') {
            const d = this.attackData;
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                // 검을 뒤로 젖힘
                handOffset = -10 - progress * 20; 
                swordRot = Math.PI * 0.6; // 등 뒤 사선
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                // 가로로 베며 돌진 (팔을 앞으로 뻗음)
                handOffset = -30 + progress * 50; 
                const startRot = Math.PI * 0.6; 
                const endRot = -Math.PI * 0.7; // 앞으로 베어 넘김
                swordRot = startRot + progress * (endRot - startRot);
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                handOffset = 20 * (1 - progress);
                const endActiveRot = -Math.PI * 0.7;
                const baseRot = Math.PI / 2 + Math.PI / 12;
                swordRot = endActiveRot + progress * (baseRot - endActiveRot);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'downB') {
            // 망 시전 모션 (검을 세워서 집중)
            handOffset = 5;
            swordRot = Math.PI * 0.1; // 위쪽-살짝 앞
            yOffset = -5;
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'kwaedo') {
            const t = this.attackPhaseTime;
            if (this.attackPhase === 'startup') {
                // 발동 대기: 검을 위로 잡는 자세
                swordRot = 0; 
                handOffset = 10;
                yOffset = 10;
            } else if (this.attackPhase === 'active') {
                if (t < 2.5) {
                    // 탄환 소모 및 1초 대기: 위로 유지
                    swordRot = 0; 
                    handOffset = 10;
                    yOffset = 10;
                    
                    // 탄환 소모 중(1.5초 이내)에는 덜덜 떨리는 이펙트 추가
                    if (t < 1.5) {
                        handOffset += (Math.random() - 0.5) * 8;
                        yOffset += (Math.random() - 0.5) * 8;
                        swordRot += (Math.random() - 0.5) * 0.15;
                    }
                } else if (t < 3.4) {
                    // 공중 도약 및 체공: 검을 아래로 향해 쥘 준비 (뒤로 젖힘)
                    swordRot = -Math.PI * 0.2; 
                    handOffset = -10;
                    yOffset = 10;
                } else {
                    // 강하 찍기
                    swordRot = -Math.PI * 0.8; // 아래를 향해 찍음
                    handOffset = 20;
                    yOffset = -30;
                }
            } else if (this.attackPhase === 'endlag') {
                // 바닥에 박힌 검
                swordRot = -Math.PI * 0.8;
                handOffset = 20;
                yOffset = -10;
            }
        }
  
        const handX = (this.facing > 0) ? drawX + dw / 2 - 5 + handOffset : drawX + dw / 2 + 5 - handOffset;
        
        // 하단 공격일 경우 검을 바닥에 가깝게 내림
        if (this.isChargingSmash && this.smashKey === 'dsmash') yOffset = 5;
        if (this.isAttacking && this.attackData) {
            if (this._currentAttackKey === 'dtilt' || this._currentAttackKey === 'dsmash' || this._currentAttackKey === 'sideB' || this._currentAttackKey === 'dash') {
                yOffset = 5;
            } else if (this._currentAttackKey === 'nair') {
                yOffset = dh / 2; // 몸통 중심
            } else if (this._currentAttackKey === 'bair') {
                yOffset = dh / 2 + 10; // 가슴 높이로 올려서 검이 발밑 허공에 뜨지 않게 함
            } else if (this._currentAttackKey === 'uair') {
                yOffset = dh / 2;
                if (this.attackPhase === 'active') {
                    const progress = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                    const thrustAmt = Math.sin(progress * Math.PI);
                    yOffset += thrustAmt * 40; // 위로 쑥 올림
                }
            } else if (this._currentAttackKey === 'fsmash' || this._currentAttackKey === 'ftilt' || this._currentAttackKey === 'utilt') {
                if (this.attackPhase === 'active') {
                    const progress = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                    const thrustAmt = Math.sin(progress * Math.PI);
                    yOffset = 15 + thrustAmt * 40; // 칼을 위로 쑥 올림
                }
            } else if (this._currentAttackKey === 'dair') {
                if (this.attackPhase === 'active') {
                    const progress = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                    const thrustAmt = Math.sin(progress * Math.PI);
                    yOffset = 15 - thrustAmt * 40; // 칼을 아래로 쑥 내림
                }
            }
        }
        
        const handY = drawY + dh - yOffset;
        ctx.translate(handX, handY);

        const scaleXDir = (this.facing > 0) ? -1 : 1; 
        ctx.scale(scaleXDir, 1); 

        ctx.rotate(swordRot);
        
        // 반전이 필요한 스윙(올려치기 등)일 경우, 검 기하학 자체를 좌우로 뒤집어 칼날이 이동 방향을 향하게 함
        if (flipSword === -1) {
            ctx.scale(-1, 1);
        }

        const boneCol = '#e5d1a4'; // 뼈대 베이지색
        const bladeCol = '#8a1c1c'; // 칼날 짙은 붉은색
        
        ctx.scale(0.85, 0.85); // 무기 크기 축소 (기존 1.2 -> 0.85)
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#000';

        // (1) 손잡이
        ctx.fillStyle = boneCol;
        ctx.beginPath();
        ctx.rect(-3, 0, 6, 18);
        ctx.fill(); ctx.stroke();
        
        // 장전 분리 연출
        let reloadProgress = 0;
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'neutralB') {
            const d = this.attackData;
            if (this.attackPhase === 'active') {
                const progress = (this.attackPhaseTime - d.startup) / d.active;
                reloadProgress = Math.sin(progress * Math.PI); // 0 -> 1 -> 0
                
                // 장전 중 실린더 중심부에서 뿜어져 나오는 화약빛
                if (reloadProgress > 0.1) {
                    ctx.save();
                    ctx.fillStyle = (this.damagePct >= 180) ? '#ff3333' : '#ffaa00';
                    ctx.globalAlpha = reloadProgress;
                    ctx.beginPath();
                    // 힌지 반대편 열린 틈새(x=2, y=-18 부근)에서 빛남
                    ctx.arc(2, -18, 8 + Math.random()*8, 0, Math.PI*2);
                    ctx.fill();
                    ctx.restore();
                }
            }
        }
        
        // (2) 실린더 하단 가드 및 실린더 본체 (이 부분은 고정)
        ctx.beginPath();
        ctx.rect(-8, -4, 16, 4);
        ctx.fill(); ctx.stroke();
        
        ctx.beginPath();
        ctx.rect(-6, -18, 12, 14);
        ctx.fill(); ctx.stroke();
        
        ctx.beginPath(); ctx.moveTo(-2, -18); ctx.lineTo(-2, -4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(2, -18); ctx.lineTo(2, -4); ctx.stroke();

        const openAngle = reloadProgress * (Math.PI * 0.6); // 최대 108도 뒤로 확 꺾임

        ctx.save();
        // 힌지 위치: 실린더 왼쪽 위 모서리 (-6, -18)
        ctx.translate(-6, -18);
        ctx.rotate(-openAngle); // 뚜껑이 열리듯 왼쪽(뒤)으로 꺾임
        ctx.translate(6, 18);

        // (3) 붉은 칼날
        ctx.fillStyle = bladeCol;
        ctx.beginPath();
        ctx.moveTo(-6, -18); // 시작점
        ctx.lineTo(-6, -50); // 칼등 직선 구간
        ctx.quadraticCurveTo(-6, -75, 2, -90); 
        ctx.lineTo(17, -75); 
        ctx.quadraticCurveTo(10, -65, 10, -50); 
        ctx.lineTo(10, -18); // 칼날 하단 직선 구간
        ctx.fill(); ctx.stroke();

        // (4) 뼈대 (칼등)
        ctx.fillStyle = boneCol;
        ctx.beginPath();
        ctx.moveTo(-6, -18);
        ctx.lineTo(-6, -50);
        ctx.quadraticCurveTo(-6, -75, 2, -90);
        ctx.lineTo(5, -86); 
        ctx.quadraticCurveTo(-1, -68, -1, -50);
        ctx.lineTo(-1, -18);
        ctx.fill(); ctx.stroke();

        // (5) 갈비뼈 장식 (가로뼈들)
        for (let i = 1; i <= 5; i++) {
            let y, xCurve;
            if (i <= 3) {
                y = -18 - i * 10;
                xCurve = -6;
            } else {
                const t = (i - 3) / 2.5; 
                y = -50 - t * 25;
                xCurve = Math.pow(1-t, 2) * (-6) + 2*(1-t)*t * (-6) + Math.pow(t, 2) * 2;
            }
            ctx.beginPath();
            ctx.rect(xCurve, y, 16, 3);
            ctx.fill(); ctx.stroke();
            
            if (this.currentAttackIsBuffed && (this.attackPhase === 'active' || this.attackPhase === 'startup')) {
                ctx.save();
                const flameColor = this.currentAttackAmmoType === 'maeng-ho-pyo' ? '#8b0000' : '#ff3300';
                ctx.fillStyle = flameColor;
                ctx.globalAlpha = 0.6 + Math.random() * 0.4;
                ctx.beginPath();
                ctx.moveTo(xCurve + 16, y);
                ctx.lineTo(xCurve + 16 + Math.random()*25 + 10, y + 1.5 + (Math.random()-0.5)*8);
                ctx.lineTo(xCurve + 16, y + 3);
                ctx.fill();
                ctx.restore();
            }
            
            // 쾌도난마 시전 중 화염 이펙트 폭발
            if (this.isAttacking && this.attackData && this._currentAttackKey === 'kwaedo') {
                const t = this.attackPhaseTime;
                if (this.attackPhase === 'active' || this.attackPhase === 'endlag') {
                    ctx.save();
                    // 맹호표탄이 섞여있으면 불길이 더 붉고 거세짐
                    const flameColor = this.kwaedoAmmoType === 'maeng-ho-pyo' ? '#ff0000' : '#ff6600';
                    ctx.fillStyle = flameColor;
                    
                    let intensity = 1.0;
                    let burst = 0;
                    if (this.attackPhase === 'active' && t < 1.5) {
                        intensity = t / 1.5; // 탄환 소모하며 점점 거세짐
                        if (this.kwaedoStartAmmo > 0) {
                            // 각 탄환이 소모되는 순간에 맞춰 burst 파동 생성
                            const burstPhase = (t / 1.5 * this.kwaedoStartAmmo) % 1;
                            if (burstPhase < 0.3) {
                                burst = (0.3 - burstPhase) / 0.3; // 1.0 -> 0 으로 감소
                            }
                        }
                    } else if (this.attackPhase === 'endlag') {
                        intensity = 1.0 - (t / 1.5); // 잔불
                    }
                    
                    ctx.globalAlpha = (0.5 + Math.random() * 0.5) * Math.min(1.0, intensity + burst);
                    ctx.beginPath();
                    ctx.moveTo(-6, y);
                    // burst가 있을 때 불길이 순간적으로 엄청 길어지고 두꺼워짐
                    const flameLength = 80 * intensity + burst * 200;
                    const flameWidth = 30 + burst * 100;
                    ctx.lineTo(16 + Math.random() * flameLength, y + (Math.random()-0.5) * flameWidth);
                    ctx.lineTo(10, y + 3);
                    ctx.fill();
                    
                    // burst가 터질 때는 칼등 쪽에 추가 섬광 폭발
                    if (burst > 0) {
                        ctx.beginPath();
                        ctx.fillStyle = this.kwaedoAmmoType === 'maeng-ho-pyo' ? `rgba(255, 0, 0, ${burst * 0.6})` : `rgba(255, 150, 0, ${burst * 0.6})`;
                        ctx.arc(10, y, 20 + burst * 50, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    
                    ctx.restore();
                }
            }
        }

        ctx.restore(); // 뚜껑 회전 복구
        
        // 망(Mang) 버프 이펙트 (노란빛 둥근 고리)
        if (this.mangTimer > 0) {
            ctx.save();
            // 칼날 중앙 부근 (중심이 y = -60 정도)
            const ringY = -55;
            // 시간에 따른 펄스(크기 및 투명도) 애니메이션
            const pulse = Math.abs(Math.sin(performance.now() / 150));
            const ringScaleX = 1.0 + pulse * 0.2;
            const ringScaleY = 0.3 + pulse * 0.1;
            
            ctx.translate(0, ringY);
            ctx.scale(ringScaleX, ringScaleY);
            
            // 고리 내부 원 (투명) 및 테두리 (야광 노란색)
            ctx.beginPath();
            ctx.arc(0, 0, 20, 0, Math.PI * 2);
            ctx.lineWidth = 4 + pulse * 2;
            ctx.strokeStyle = `rgba(255, 230, 0, ${0.6 + pulse * 0.4})`;
            ctx.stroke();
            
            // 바깥쪽 후광 효과
            ctx.shadowColor = '#ffff00';
            // ctx.shadowBlur removed for performance
            ctx.strokeStyle = `rgba(255, 255, 100, ${0.4 + pulse * 0.3})`;
            ctx.lineWidth = 2;
            ctx.stroke();
            
            ctx.restore();
        }

        ctx.restore();

        ctx.restore();

        // 쾌도난마 지면 파괴 임팩트
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'kwaedo') {
            if (this.kwaedoLanded || this.attackPhase === 'endlag') {
                let impactProg = 0;
                if (this.attackPhase === 'active') {
                    impactProg = (this.attackPhaseTime - 3.6) / 0.2; // 3.6 ~ 3.8
                } else if (this.attackPhase === 'endlag') {
                    impactProg = 1 + (this.attackPhaseTime / 1.5); // 1.0 ~ 2.0
                }
                
                if (impactProg >= 0 && impactProg < 2.0) {
                    ctx.save();
                    const alpha = Math.max(0, 1 - (impactProg / 2.0));
                    ctx.globalAlpha = alpha;
                    
                    const craterColor = this.kwaedoAmmoType === 'maeng-ho-pyo' ? '#ff3300' : '#ff8800';
                    ctx.strokeStyle = craterColor;
                    ctx.fillStyle = '#110000'; // 짙은 파편 그림자
                    
                    // 땅이 갈라지는 지그재그 선 (균열)
                    ctx.lineWidth = 4 * alpha;
                    const numCracks = 8 + Math.floor(Math.random() * 4);
                    for (let i = 0; i < numCracks; i++) {
                        const angle = (Math.PI * 2 / numCracks) * i + Math.random() * 0.5;
                        const dist = 50 + impactProg * 250;
                        
                        ctx.beginPath();
                        ctx.moveTo(drawX + dw/2, drawY + dh);
                        let curX = drawX + dw/2;
                        let curY = drawY + dh;
                        for (let j = 0; j < 4; j++) {
                            curX += Math.cos(angle + (Math.random()-0.5)) * (dist / 4);
                            curY += Math.sin(angle + (Math.random()-0.5)) * (dist / 4);
                            // 균열은 위로 올라가지 않도록 Y축 제한
                            if (curY < drawY + dh - 10) curY = drawY + dh - 10;
                            ctx.lineTo(curX, curY);
                        }
                        ctx.stroke();
                    }
                    
                    // 파편들 튀어오름
                    ctx.fillStyle = '#443333'; // 돌멩이 색상
                    for (let i = 0; i < 15; i++) {
                        const angle = Math.random() * Math.PI; // 위쪽 반원
                        const dist = impactProg * (100 + Math.random() * 100);
                        const px = drawX + dw/2 + Math.cos(angle) * dist;
                        const py = drawY + dh - Math.sin(angle) * dist - (impactProg * 50); // 중력 느낌
                        
                        ctx.beginPath();
                        ctx.arc(px, py, 2 + Math.random() * 4, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    
                    // 강한 충격파 선 (가로로 길게)
                    ctx.beginPath();
                    ctx.strokeStyle = craterColor;
                    ctx.lineWidth = 10 * alpha;
                    ctx.moveTo(drawX + dw/2 - impactProg * 300, drawY + dh);
                    ctx.lineTo(drawX + dw/2 + impactProg * 300, drawY + dh);
                    ctx.stroke();
                    
                    ctx.restore();
                }
            }
        }

        // (6) 머리 위 탄환 UI 표시
        if (this.ammoCount > 0) {
            ctx.save();
            const uiColor = this.ammoType === 'maeng-ho-pyo' ? '#660000' : '#ff3333';
            ctx.fillStyle = uiColor;
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 1;
            
            const startX = drawX + dw / 2 - (this.ammoCount * 6) / 2;
            for (let i = 0; i < this.ammoCount; i++) {
                ctx.beginPath();
                ctx.arc(startX + i * 6, drawY - 15, 2.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        }
        
        ctx.restore(); // 전체 화면(selfShakeTimer) 캔버스 되돌리기
    }
}

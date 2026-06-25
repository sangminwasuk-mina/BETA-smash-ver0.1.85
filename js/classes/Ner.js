class Ner extends Player {
    constructor(x, y, isP1) {
        // 네르 메인 색상: 짙은 남색 (수녀복)
        super(x, y, '#2c3e50', isP1);

        this.w = 40; this.h = 45;
        this.weight = 95;
        this.walkSpeed = 300;
        this.runSpeed  = 600;
        this.walkAccel = 1800;
        this.runAccel  = 2800;
        this.friction  = 1400;
        this.jumpVel   = -650;
        this.maxFall   = 850;
        this.kbDecay   = 850;

        this._neutralBUsedInStock = false;

        // 공격 데이터 딥카피 (버프 등에 의해 개별 복사본 필요) 공격 테이블 복사본 사용
        this._attackTable = Object.assign({}, ATTACKS_NER);
    }

    determineAttack() {
        const key = super.determineAttack();
        if (key === 'nair') return 'N_nair';
        if (key === 'fair') return 'N_fair';
        if (key === 'uair') return 'N_uair';
        if (key === 'bair') return 'N_bair';
        if (key === 'dair') return 'N_dair';
        return key;
    }

    determineSpecial() {
        if (keys['ArrowDown']) {
            return this._flagUsedInStock ? 'none' : 'downB';
        }
        const baseKey = super.determineSpecial();
        if (baseKey === 'neutralB') {
            return this._neutralBUsedInStock ? 'none' : 'neutralB';
        }
        return baseKey;
    }

    respawn() {
        super.respawn();
        this._flagUsedInStock = false; // 스톡당 1회 초기화
        this._neutralBUsedInStock = false; // 중립 스페셜 스톡당 1회 초기화
        if (this.activeFlag) {
            this.activeFlag.active = false;
            this.activeFlag = null;
        }
    }

    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred = false) {
        if (this.activeFlag && this.activeFlag.active) {
            // 네르가 받는 데미지 50% 깃발로 이전
            const flagDamage = damage * 0.5;
            this.activeFlag.takeDamage(flagDamage);
            damage *= 0.5;
        }
        return super.takeDamage(damage, baseKb, kbScaling, angleDeg, deferred);
    }

    update(delta) {
        // 깃발 존재 시 공격력 10% 증가 버프
        if (this.activeFlag && this.activeFlag.active) {
            this.damageMult = 1.1;
        } else {
            this.damageMult = 1.0;
        }
        super.update(delta);
        
        // 공중 공격 중일 때 좌우 이동(Drift) 허용
        if (this.isAttacking && !this.isOnFloor) {
            let dir = 0;
            if (keys['ArrowLeft']) dir -= 1;
            if (keys['ArrowRight']) dir += 1;
            
            if (dir !== 0) {
                // 플레이어가 답답함을 느끼지 않도록 공중 제어력(가속도)을 기존 600에서 1500으로 대폭 상향
                this.vx += dir * 1500 * delta; 
                this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));
            }
        }
        
        if (this.isOnFloor) {
            this.upBUsed = false;
        }

        if (this._nerBuffTimer > 0) {
            this._nerBuffTimer -= delta;
            if (this._isLastStockBuff) {
                this.defenseMult = 0.8;
            } else {
                this.defenseMult = 1.0;
            }
            if (this._nerBuffTimer <= 0) {
                this._nerBuffTimer = 0;
                this._isLastStockBuff = false;
                this.defenseMult = 1.0;
            }
        } else {
            this.defenseMult = 1.0;
        }
    }

    startSpecial(key) {
        if (key === 'none') return; // 이미 사용한 경우 무시
        if (key === 'downB') {
            if (this._flagUsedInStock) return;
            this.startAttack('downB');
            return;
        }
        if (key === 'sideB') {
            this.startAttack('sideB');
            return;
        }
        if (key === 'neutralB') {
            if (this._neutralBUsedInStock) return;
            this._neutralBUsedInStock = true;
            this.startAttack('neutralB');
            return;
        }
        if (key === 'upB') {
            if (this.upBUsed) return;
            this.upBUsed = true;
            this.vy = -950; // 확 올라가게 하되 너무 높지 않게
            this.startAttack('upB');
            return;
        }
        super.startSpecial(key);
    }

    startAttack(key, chargeMult = 1.0) {
        if (key === 'nair') key = 'N_nair';
        if (key === 'fair') key = 'N_fair';
        if (key === 'uair') key = 'N_uair';
        if (key === 'bair') key = 'N_bair';
        if (key === 'dair') key = 'N_dair';
        super.startAttack(key, chargeMult);
        
        // 버프 상태면 데미지 20% 증가
        if (this._nerBuffTimer > 0 && this.attackData && this.attackData.damage) {
            this.attackData = Object.assign({}, this.attackData);
            this.attackData.damage *= 1.2;
        }
        
        if (key === 'downB') {
            this._downBJumped = false;
        }
        if (key === 'sideB') {
            this._sideB_fired = false;
        }
        if (key === 'neutralB') {
            this._neutralB_buffed = false;
        }
        if (key === 'upB') {
            this._upBTimer = 0;
        }
    }

    updateAttack(delta) {
        if (!this.isAttacking) return; // 공격 중이 아닐 때는 하위 공격 로직도 조기 종료!
        super.updateAttack(delta);
        
        if (this._currentAttackKey === 'downB') {
            if (this.attackPhase === 'startup') {
                if (!this._downBJumped) {
                    this.vy = -550; // 점프 높이 증가 (기존 -350에서 -550)
                    this.isOnFloor = false;
                    this._downBJumped = true;
                }
            } else if (this.attackPhase === 'active') {
                this.vy = 1800; // 급낙하
                if (this.isOnFloor) {
                    this._flagUsedInStock = true; // 스톡당 1회 사용 체크
                    
                    // 바닥에 닿으면 깃발 생성 및 체력 회복
                    if (typeof summons !== 'undefined') {
                        if (this.activeFlag) this.activeFlag.active = false;
                        
                        this.activeFlag = new NerFlag(this.x + this.w/2 - 25, this.y + this.h - 80, this);
                        summons.push(this.activeFlag);
                    }
                    this.damagePct = Math.max(0, this.damagePct - 15); // 15% 체력 회복
                    
                    // 엔진 타이머를 강제로 active 종료 시점으로 넘김
                    this.attackPhaseTime = this.attackData.startup + this.attackData.active;
                    this.attackPhase = 'endlag';
                    
                    // 착지하는 프레임 즉시 충격파 생성
                    this.activeHitbox = {
                        x: this.x - 40,
                        y: this.y + this.h - 20,
                        w: this.w + 80,
                        h: 20
                    };
                }
            } else if (this.attackPhase === 'endlag') {
                // endlag 진입 후 0.1초 동안 충격파 유지
                const endlagTimeElapsed = this.attackPhaseTime - (this.attackData.startup + this.attackData.active);
                if (endlagTimeElapsed <= 0.1) {
                    this.activeHitbox = {
                        x: this.x - 40,
                        y: this.y + this.h - 20,
                        w: this.w + 80,
                        h: 20
                    };
                }
            }
        } else if (this._currentAttackKey === 'sideB') {
            if (this.attackPhase === 'active' && !this._sideB_fired) {
                if (typeof projectiles !== 'undefined') {
                    if (this._nerBuffTimer > 0) {
                        // 강화된 옆 스페셜: 대각선 아래로 거대한 빛의 할버드를 꽂아내림
                        const proj = new Projectile('ner_halberd_strike', this.x + this.w/2 + (this.w/2 * this.facing) - 50, this.y - 150, this.facing, this);
                        projectiles.push(proj);
                        
                        // 마지막 스톡 버프 중이고 피해량이 120% 이상이면 두 번째 강화공격 발사
                        if (this._isLastStockBuff && this.damagePct >= 120) {
                            // 두 번째는 좀 더 앞에서, 약간 더 늦게(더 높은 곳에서) 떨어지도록 생성
                            const proj2 = new Projectile('ner_halberd_strike', this.x + this.w/2 + (this.w/2 * this.facing) - 50 + (90 * this.facing), this.y - 300, this.facing, this);
                            projectiles.push(proj2);
                        }
                    } else {
                        // 일반 옆 스페셜: 짧은 참격 발사
                        const proj = new Projectile('ner_slash', this.x + this.w/2 + (this.w/2 * this.facing), this.y + this.h/2 - 40, this.facing, this);
                        projectiles.push(proj);
                    }
                }
                this._sideB_fired = true;
            }
        } else if (this._currentAttackKey === 'utilt') {
            if (this.attackPhase === 'active' && this.attackPhaseTime < 0.1) {
                this.vy -= 800 * delta; 
            }
        } else if (this._currentAttackKey === 'upB') {
            if (this.isOnFloor && this.attackPhase !== 'startup') {
                this.isAttacking = false;
                this.enterDown(); // 땅에 닿으면 쓰러지도록 원상복구
                return;
            }
            if (this.attackPhase === 'active') {
                // 공중 이동 제어 (좌우로 약간씩 이동 가능하게)
                if (keys['ArrowLeft']) this.vx -= 1000 * delta;
                if (keys['ArrowRight']) this.vx += 1000 * delta;
                
                // 최고 속도 제한
                this.vx = Math.max(-400, Math.min(400, this.vx));

                // 다단 히트를 위한 로직
                if (!this._upBTimer) this._upBTimer = 0;
                this._upBTimer += delta;
                if (this._upBTimer > 0.08) { // 0.08초마다 타격 판정 갱신
                    this.hitLanded = false; 
                    this._upBTimer = 0;
                }
            } else if (this.attackPhase === 'endlag') {
                this.enterSpecialFall(); // 끝나면 무방비 상태로 자유낙하
            }
        } else if (this._currentAttackKey === 'neutralB') {
            if (this.attackPhase === 'active' && !this._neutralB_buffed) {
                // 마지막 스톡일 경우 지속시간 35초 및 방어력 버프 적용
                if (this.stocks === 1) {
                    this._nerBuffTimer = 35.0; 
                    this._isLastStockBuff = true;
                } else {
                    this._nerBuffTimer = 15.0; 
                    this._isLastStockBuff = false;
                }
                this._neutralB_buffed = true;
                
                // 버프 이펙트 (반짝임 흩뿌리기 - 흰색 계열)
                if (typeof sparks !== 'undefined') {
                    for (let i = 0; i < 15; i++) {
                        sparks.push({ 
                            x: this.x + this.w/2 + (Math.random()-0.5)*80, 
                            y: this.y + this.h/2 + (Math.random()-0.5)*80, 
                            timer: 0.5 + Math.random()*0.3, 
                            color: '#ffffff' 
                        });
                    }
                }
            }
        }
    }

    draw(ctx) {
        if (this.state === 'dead_waiting') return;
        
        ctx.save();
        
        // 버프 효과 오라 (몸체 주위에 흰색/은빛)
        if (this._nerBuffTimer > 0) {
            ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
            ctx.shadowBlur = 15 + Math.sin(Date.now() / 150) * 10;
        }

        // --- Body (수녀복 느낌의 다크 네이비 / 화이트) ---
        ctx.translate(this.x + this.w/2, this.y + this.h/2);
        ctx.scale(this.facing, 1);
        
        // --- 1. 무기 (도끼) 그리기 ---
        let axeAngle = Math.PI / 8; 
        let axeX = 15; 
        let axeY = 5; 
        let gripShiftY = 0; // 무기 자루를 쥐는 위치 조절 (길게 빼기 위함)
        
        // 스매시 차징 중일 때 (X키를 누르고 있는 도중)
        if (this.isChargingSmash) {
            if (this.smashKey === 'fsmash') {
                axeAngle = -Math.PI / 2.5; 
            } else if (this.smashKey === 'usmash') {
                axeAngle = Math.PI / 2; 
            } else if (this.smashKey === 'dsmash') {
                axeAngle = Math.PI / 4; 
                axeX += 10;
                axeY -= 10;
            }
        } else if (this.isAttacking) {
            if (this.attackPhase === 'startup') {
                // 스매시 공격이 방금 시작된 직후(startup 프레임)
                if (this._currentAttackKey === 'fsmash') {
                    axeAngle = -Math.PI / 2.5; 
                } else if (this._currentAttackKey === 'usmash') {
                    axeAngle = Math.PI / 2; 
                } else if (this._currentAttackKey === 'dsmash') {
                    axeAngle = Math.PI / 4; 
                    axeX += 10;
                    axeY -= 10;
                }
            } else if (this.attackPhase === 'active') {
                const d = this.attackData;
                const t = this.attackPhaseTime - d.startup;
                const progress = Math.min(t / d.active, 1.0);
                
                if (this._currentAttackKey === 'jab' || this._currentAttackKey === 'dash') {
                    axeAngle = Math.PI / 2; 
                    let reach = this._currentAttackKey === 'dash' ? 45 : 35;
                    axeX += reach * Math.sin(progress * Math.PI); 
                    axeY -= 15; 
                } else if (this._currentAttackKey === 'ftilt') {
                    axeAngle = -Math.PI / 4 + Math.PI * 1.0 * progress;
                    axeX += 20 * Math.sin(progress * Math.PI); 
                    axeY += 15 * Math.sin(progress * Math.PI); 
                } else if (this._currentAttackKey === 'fsmash') {
                    // 앞 스매시: -Math.PI / 2.5 (시작 시 고정된 위치)
                    axeAngle = -Math.PI / 2.5 + Math.PI * 1.3 * progress;
                    axeX += 20 * Math.sin(progress * Math.PI); 
                    axeY += 15 * Math.sin(progress * Math.PI); 
                } else if (this._currentAttackKey === 'usmash') {
                    // 위 스매시: Math.PI / 2 (시작 시 고정된 위치)에서 앞 스매시각도(-Math.PI/2.5)로
                    axeAngle = Math.PI / 2 - Math.PI * 0.9 * progress;
                    axeX += 15 * Math.sin(progress * Math.PI); 
                    axeY -= 15 * Math.sin(progress * Math.PI); 
                } else if (this._currentAttackKey === 'dsmash') {
                    // 아래 스매시 연격
                    if (progress < 0.5) {
                        let p1 = progress * 2; // 0~1
                        // 시작 위치: Math.PI / 4 (시작 시 고정된 위치)에서 바닥 찍기
                        axeAngle = Math.PI / 4 + Math.PI * 0.6 * p1; 
                        axeX += 10 + 10 * Math.sin(p1 * Math.PI); // 시작 X +10 유지
                        axeY += -10 + 30 * p1; // 시작 Y -10 유지, 그 후 +20로 찍음 (이동폭 증가)
                    } else {
                        let p2 = (progress - 0.5) * 2; // 0~1
                        axeAngle = -Math.PI / 2; // 뒤로 쭉 찌르기
                        axeX -= 40 * Math.sin(p2 * Math.PI); 
                        axeY -= 5;
                    }
                } else if (this._currentAttackKey === 'dtilt') {
                    // 아래 강공격: 할버드를 앞으로 아래 대각선으로 찔러넣기
                    axeAngle = Math.PI / 4; 
                    axeX += 25 * Math.sin(progress * Math.PI); 
                    axeY += 25 * Math.sin(progress * Math.PI); 
                } else if (this._currentAttackKey === 'utilt') {
                    // 위 강공격: 할버드를 위로 찌르기
                    axeAngle = 0; 
                    axeX = 0; // 몸통 정중앙에서 들어올리도록 X좌표 중앙 고정
                    axeY -= 45 * Math.sin(progress * Math.PI); 
                } else if (this._currentAttackKey === 'N_nair') {
                    // 공중 일반 공격: 할버드를 3바퀴 회전 (단일 타격, 중심에서 회전)
                    axeAngle = Math.PI * 6 * progress; 
                    axeX = 0; // 몸 중심
                    axeY = 0; 
                } else if (this._currentAttackKey === 'N_fair') {
                    // 공중 앞 공격: 위에서 아래로 크게 휘두르기 (사거리 증가)
                    axeAngle = -Math.PI / 6 + Math.PI * 1.18 * progress; 
                    axeX = 15; 
                    axeY = 5; 
                    gripShiftY = -25; // 자루를 더 길게 쥠 (무기를 25픽셀 밖으로 밀어냄)
                } else if (this._currentAttackKey === 'N_uair') {
                    // 공중 위 공격: 수평으로 머리 위로 들어올리기
                    axeAngle = -Math.PI / 2; // 수평 (날이 위를 향함)
                    axeX = 0; // 몸 중심
                    axeY = -10 - 45 * Math.sin(progress * Math.PI); // 머리 위로 포물선 이동
                    gripShiftY = 0; // 무기의 중앙을 잡음
                } else if (this._currentAttackKey === 'N_bair') {
                    // 공중 뒤 공격: 등 뒤에서 프로펠러처럼 회전
                    axeAngle = Math.PI * 8 * progress; // 빠르게 여러 번 회전 (4바퀴)
                    axeX = -35; // 등 뒤쪽
                    axeY = 5;
                    gripShiftY = 0; // 중심을 잡고 돌림
                } else if (this._currentAttackKey === 'N_dair') {
                    // 공중 아래 공격: 몸 중심에서부터 수직으로 아래로 길게 밀어내듯이 내리찍기
                    axeAngle = Math.PI; // 수직 아래 방향 (180도)
                    axeX = 0; // 몸 중심
                    axeY = 40 * progress; // 몸 안쪽에서 바깥으로 뻗음
                    gripShiftY = -25 * progress; // 미끄러지듯 자루 끝부분으로 손을 옮겨 길게 뻗음
                } else if (this._currentAttackKey === 'sideB') {
                    // 옆 스페셜: 앞으로 크게 휘두르기 (참격 발사 모션)
                    // 뒤에서 앞으로 크게 180도 회전
                    axeAngle = -Math.PI / 1.5 + Math.PI * 1.2 * progress;
                    axeX += 25 * Math.sin(progress * Math.PI);
                    axeY += 15 * Math.sin(progress * Math.PI);
                    gripShiftY = -15; // 길게 쥠
                } else if (this._currentAttackKey === 'neutralB') {
                    // 중립 스페셜 (기도): 할버드를 바닥에 내려놓고 기도하는 자세
                    axeAngle = 0;
                    axeX += 20 * this.facing;
                    axeY += 15;
                    gripShiftY = 15; // 손을 아래로 내림
                } else if (this._currentAttackKey === 'upB') {
                    // 위 스페셜: 할버드를 머리 위로 들어올리고 프로펠러처럼 돌림
                    // progress (0~1) 동안 엄청나게 여러 바퀴 회전
                    axeAngle = Math.PI * 12 * progress; // 6바퀴 회전
                    axeX = 0; // 몸 중심
                    axeY = -25; // 머리 위
                    gripShiftY = 0; // 중앙을 잡음
                } else {
                    axeAngle = Math.PI / 8 - Math.PI * 1.5 * progress;
                    axeX += 15 * Math.sin(progress * Math.PI);
                }
            }
        }

        
        ctx.save();
        ctx.translate(axeX, axeY);
        ctx.rotate(axeAngle);
        ctx.translate(0, gripShiftY); // 무기를 길게 잡는 보정 적용
        
        // 긴 자루 (길이 증가)
        ctx.fillStyle = '#34495e'; 
        ctx.fillRect(-2, -45, 4, 85);
        // 자루 맨 위 핑크색 보석 장식
        ctx.fillStyle = '#e84393';
        ctx.beginPath();
        ctx.moveTo(0, -50); ctx.lineTo(4, -45); ctx.lineTo(0, -40); ctx.lineTo(-4, -45);
        ctx.fill();
        
        // 도끼 머리 중앙 베이스
        ctx.fillStyle = '#ecf0f1';
        ctx.fillRect(-8, -35, 16, 20);
        // 중앙 핑크 보석
        ctx.fillStyle = '#fd79a8';
        ctx.fillRect(-3, -28, 6, 6);
        
        // 앞쪽 날 (길이를 살짝 줄임)
        ctx.fillStyle = '#bdc3c7';
        ctx.beginPath();
        ctx.moveTo(8, -40);
        ctx.lineTo(26, -30);
        ctx.lineTo(26, -20);
        ctx.lineTo(8, -10);
        ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke();
        
        // 뒤쪽 날 (길이를 살짝 줄임)
        ctx.fillStyle = '#ecf0f1';
        ctx.beginPath();
        ctx.moveTo(-8, -30);
        ctx.lineTo(-18, -40);
        ctx.lineTo(-12, -25);
        ctx.lineTo(-18, -20);
        ctx.lineTo(-8, -20);
        ctx.fill();
        
        ctx.restore();

        // 움직임에 따른 옷/머리카락 흔들림 계산
        let swayX = -Math.abs(this.vx) * 0.015; 
        let swayY = -this.vy * 0.015; 
        if (this.state === 'idle') {
            swayY += Math.sin(Date.now() / 200) * 1.5;
            swayX += Math.cos(Date.now() / 250) * 1.0;
        }

        // --- 2. 등 뒤 땋은 머리와 날개 ---
        ctx.save();
        ctx.translate(swayX * 0.5, swayY * 0.5);
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(-this.w/2 + 5, -5);
        ctx.lineTo(-this.w/2 - 20, -15);
        ctx.lineTo(-this.w/2 - 5, 0);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-this.w/2 + 5, 5);
        ctx.lineTo(-this.w/2 - 20, 5);
        ctx.lineTo(-this.w/2 - 5, 10);
        ctx.fill();
        ctx.restore();

        // 땋은 금발
        ctx.fillStyle = '#f5deb3';
        ctx.beginPath();
        ctx.arc(-15 + swayX, 15 + swayY, 6, 0, Math.PI*2);
        ctx.arc(-20 + swayX * 1.5, 25 + swayY * 1.5, 5, 0, Math.PI*2);
        ctx.arc(-15 + swayX * 2.0, 33 + swayY * 2.0, 4, 0, Math.PI*2);
        ctx.fill();
        
        ctx.restore(); // 무기/날개 변환 초기화

        // --- 3. 기본 몸체 ---
        super.draw(ctx);

        // --- 4. 몸통 덧그리기 (수녀 베일, 흉갑, 앞머리) ---
        ctx.save();
        ctx.translate(this.cx, this.cy);
        
        // 공격 애니메이션 시 몸통 변화(찌그러짐, 회전)를 옷에도 동일하게 적용
        let bScaleX = 1.0, bScaleY = 1.0;
        let bRot = 0;
        let bShiftX = 0, bShiftY = 0;

        if (this.isAttacking && this.attackData) {
            const d = this.attackData;
            const name = this._currentAttackKey || '';
            let progress = 0;
            if (this.attackPhase === 'startup') {
                progress = this.attackPhaseTime / d.startup;
                if (name === 'nair') bRot = progress * Math.PI * 2 * 3;
                else if (name.includes('smash') || name.includes('strong') || name.includes('tilt')) {
                    bRot = -this.facing * 0.15 * progress;
                    bScaleY = 0.95 + 0.05 * (1 - progress);
                    bScaleX = 1.05 - 0.05 * (1 - progress);
                }
            } else if (this.attackPhase === 'active') {
                progress = (this.attackPhaseTime - d.startup) / d.active;
                if (name.includes('smash') || name.includes('strong') || name.includes('tilt')) {
                    bRot = this.facing * 0.25;
                    bScaleX = 1.15; bScaleY = 0.85; 
                    bShiftX = this.facing * 8; 
                } else if (name === 'nair') {
                    bRot = progress * Math.PI * 2;
                } else if (name.includes('nair') || name.includes('neutral')) {
                    bRot = this.facing * 0.1;
                    bShiftX = this.facing * 4;
                }
            } else if (this.attackPhase === 'endlag') {
                progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                bRot = this.facing * 0.1 * (1 - progress);
                bShiftX = this.facing * 4 * (1 - progress);
            }
        } else if (this.isChargingSmash) {
            bRot = -this.facing * 0.2;
            bScaleY = 0.85; bScaleX = 1.15;
        }

        ctx.translate(bShiftX, bShiftY);
        ctx.rotate(bRot);
        ctx.scale(bScaleX, bScaleY);
        ctx.scale(this.facing, 1);

        if (this.state !== 'dead_waiting') {
            // 하얀색 베일
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-this.w/2, -this.h/2, this.w, 6); 
            ctx.fillRect(-this.w/2, -this.h/2, 10, this.h); 
            
            // 금발 앞머리
            ctx.fillStyle = '#f5deb3';
            ctx.fillRect(-this.w/2 + 10, -this.h/2 + 6, this.w - 10, 4);

            // 은색 판금 흉갑
            ctx.fillStyle = '#ecf0f1';
            ctx.fillRect(-this.w/2 + 5, 0, this.w - 5, 15);
            ctx.fillStyle = '#bdc3c7'; 
            ctx.fillRect(-this.w/2 + 5, 12, this.w - 5, 3);
            
            // 흉갑 중앙 핑크 보석
            ctx.fillStyle = '#e84393';
            ctx.fillRect(0, 3, 5, 5);
            // 금색 테두리 장식
            ctx.fillStyle = '#f1c40f';
            ctx.fillRect(-this.w/2 + 5, 0, this.w - 5, 2);
        }
        
        ctx.restore();
    }
}

// 일단 더미 데이터(미야코)를 복사한 뒤 평타(jab)만 오버라이드
const ATTACKS_NER = typeof ATTACKS_MIYAKO !== 'undefined' ? Object.assign({}, ATTACKS_MIYAKO) : {};

// 공중 일반 공격 (할버드를 몸을 중심으로 3번 회전, 단일 타격 지속)
ATTACKS_NER.N_nair = {
    name: '할버드 풍차',
    damage: 8, baseKb: 180, kbScaling: 25, angleDeg: 45, 
    startup: 0.05, active: 0.45, endlag: 0.20,
    color: '#e84393',
    hitbox: p => {
        // 무기가 몸을 중심으로 도는 전체 범위를 타격 판정으로 설정 (단일 히트)
        return { 
            x: p.x + p.w / 2 - 45, 
            y: p.y + p.h / 2 - 45, 
            w: 90, 
            h: 90 
        };
    }
};

// 공중 앞 공격 (할버드를 위에서 아래로 크게 휘두름)
ATTACKS_NER.N_fair = {
    name: '할버드 하강 타격',
    damage: 10, baseKb: 180, kbScaling: 25, angleDeg: -45, 
    startup: 0.15, active: 0.20, endlag: 0.25,
    color: '#e84393',
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        
        let axeAngle = -Math.PI / 6 + Math.PI * 1.18 * progress;
        let cx = 15;
        let cy = 5;
        
        // 도끼 날 중심점의 로컬 좌표 (x: 오른쪽으로 15, y: 기본 -35에 gripShiftY -25 합산해서 -60)
        let lx = 15;
        let ly = -60;
        
        // 회전 변환 행렬 적용 (수학적으로 눈에 보이는 도끼 날과 히트박스를 100% 일치시킴)
        let bx = cx + lx * Math.cos(axeAngle) - ly * Math.sin(axeAngle);
        let by = cy + lx * Math.sin(axeAngle) + ly * Math.cos(axeAngle);
        
        let worldX = p.x + p.w / 2 + bx * p.facing;
        let worldY = p.y + p.h / 2 + by;
        
        let hitboxObj = { x: worldX - 30, y: worldY - 30, w: 60, h: 60 };
        
        // 공격 전체 구간을 스탬프(메테오) 판정으로 통일
        hitboxObj.angleDeg = 90; // 메테오 스매시 (아래로 꽂음)
        hitboxObj.damage = 15;
        hitboxObj.baseKb = 250;
        hitboxObj.kbScaling = 40;
        hitboxObj.color = '#e74c3c'; // 강렬한 빨간색
        
        return hitboxObj;
    }
};

// 공중 위 공격 (할버드를 수평으로 위로 들어올림)
ATTACKS_NER.N_uair = {
    name: '할버드 상승타',
    damage: 11, baseKb: 200, kbScaling: 30, angleDeg: -90, // 위로 띄움
    startup: 0.10, active: 0.15, endlag: 0.15,
    color: '#e84393',
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        
        let cy = -10 - 45 * Math.sin(progress * Math.PI); // 머리 위로 쑥 들어올림
        let worldX = p.x + p.w / 2;
        let worldY = p.y + p.h / 2 + cy;
        
        // 무기가 수평(날이 위를 향함)이므로, 몸을 중심으로 좌우로 넓고 위쪽으로 솟은 타격 판정
        // -Math.PI/2 회전 시: 도끼 끝부분은 x축 양방향으로 뻗고, 날은 위쪽(-y)을 향함
        // 무기 폭 전체(약 90px)와 솟아오른 날(위로 약 30px)을 감싸는 박스 생성
        return { 
            x: worldX - 55, 
            y: worldY - 35, // 날이 하늘을 향하고 있으므로 판정을 위로 올림
            w: 110, 
            h: 45 
        };
    }
};

// 공중 뒤 공격 (할버드를 뒤에서 회전시킴)
ATTACKS_NER.N_bair = {
    name: '할버드 백 프로펠러',
    damage: 13, baseKb: 210, kbScaling: 35, angleDeg: -140, // 뒤쪽 대각선 위로 강하게 날림
    startup: 0.12, active: 0.35, endlag: 0.20,
    color: '#e84393',
    hitbox: p => {
        // 등 뒤에서 도는 전체 반경을 단일 지속 타격으로 설정
        let cx = -35; // 등 뒤쪽
        let cy = 5;
        let worldX = p.x + p.w / 2 + cx * p.facing;
        let worldY = p.y + p.h / 2 + cy;
        
        return { 
            x: worldX - 45, 
            y: worldY - 45, 
            w: 90, 
            h: 90 
        };
    }
};

// 공중 아래 공격 (할버드를 수직으로 아래로 길게 뻗어 내리찍음)
ATTACKS_NER.N_dair = {
    name: '할버드 다이브',
    damage: 16, baseKb: 260, kbScaling: 45, angleDeg: 90, // 완전한 수직 메테오 스매시
    startup: 0.08, active: 0.20, endlag: 0.15, // 공격속도 약 2배 상향
    color: '#e74c3c',
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        
        let cy = 40 * progress; // 몸 중심에서 아래로 밀어냄
        
        let worldX = p.x + p.w / 2;
        let worldY = p.y + p.h / 2 + cy;
        
        // 날 끝점 world Y 계산 (회전과 gripShiftY가 적용된 시각적 끝점과 완벽히 일치)
        let tipY = worldY + 45 + 25 * progress;
        
        // 시작점은 캐릭터 중심 약간 아래
        let startY = p.y + p.h / 2 + 10;
        
        return { 
            x: worldX - 20, 
            y: startY, 
            w: 40, 
            h: tipY - startY // 무기가 길어짐에 따라 타격 판정도 길어짐
        };
    }
};

ATTACKS_NER.jab = {
    name: '할버드 찌르기',
    damage: 5,  baseKb: 160, kbScaling: 25, angleDeg: -30,
    startup: 0.06, active: 0.12, endlag: 0.15,
    color: '#bdc3c7', // 은색 이펙트
    hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -45), y: p.y + 15, w: 45, h: 15 })
};

// 앞 강공격 (위에서 아래로 내려찍기)
ATTACKS_NER.ftilt = {
    name: '할버드 내려찍기',
    damage: 12, baseKb: 250, kbScaling: 35, angleDeg: -45,
    startup: 0.10, active: 0.15, endlag: 0.20,
    color: '#bdc3c7', 
    hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -55), y: p.y - 20, w: 55, h: 65 })
};

// 위 강공격 (수직으로 들어 올리기)
ATTACKS_NER.utilt = {
    name: '할버드 올려치기',
    damage: 9, baseKb: 200, kbScaling: 30, angleDeg: -90, // 위로 띄움
    startup: 0.08, active: 0.15, endlag: 0.15,
    color: '#bdc3c7',
    hitbox: p => ({ x: p.x + 5, y: p.y - 50, w: 30, h: 60 }) // 판정을 다시 약간 키우고 몸통 중앙으로 이동
};

// 아래 강공격 (앞쪽 아래 대각선으로 찌르기)
ATTACKS_NER.dtilt = {
    name: '할버드 하단 찌르기',
    damage: 8, baseKb: 150, kbScaling: 25, angleDeg: -20, // 살짝 앞쪽 위로 띄움
    startup: 0.08, active: 0.12, endlag: 0.15,
    color: '#bdc3c7',
    // 애니메이션에 맞춰 무기 날을 따라 대각선으로 이동하는 1개의 타격 박스
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        let animProgress = Math.sin(progress * Math.PI); 
        
        let isRight = p.facing === 1;
        let moveX = animProgress * 40; // 앞으로 찌르는 거리
        let moveY = animProgress * 30; // 아래로 찌르는 거리
        
        return { 
            x: p.x + (isRight ? p.w - 15 + moveX : -30 - moveX), 
            y: p.y + 5 + moveY, 
            w: 45, 
            h: 45 
        };
    }
};

// 대쉬 공격 (달리면서 앞으로 강하게 찌르기)
ATTACKS_NER.dash = {
    name: '할버드 돌진 찌르기',
    damage: 10, baseKb: 220, kbScaling: 35, angleDeg: -35,
    startup: 0.10, active: 0.15, endlag: 0.20,
    color: '#bdc3c7',
    // 평타보다 더 멀리 내찌르는 이동형 히트박스
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        let animProgress = Math.sin(progress * Math.PI); 
        
        let isRight = p.facing === 1;
        let moveX = animProgress * 50; // 대쉬의 추진력을 받아 더 길게 뻗음
        
        return { 
            x: p.x + (isRight ? p.w - 10 + moveX : -35 - moveX), 
            y: p.y + 15, 
            w: 45, 
            h: 15 
        };
    }
};

// 앞 스매시 (뒤에서 크게 들어 앞으로 찍음)
ATTACKS_NER.fsmash = {
    name: '할버드 내리찍기',
    damage: 18, baseKb: 350, kbScaling: 45, angleDeg: -35,
    startup: 0.123, active: 0.161, endlag: 0.192,
    color: '#e84393',
    // 무기 날을 따라가는 동적 타격 박스
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        
        let axeAngle = -Math.PI / 2.5 + Math.PI * 1.3 * progress;
        let cx = 15 + 20 * Math.sin(progress * Math.PI);
        let cy = 5  + 15 * Math.sin(progress * Math.PI);
        
        let bx = cx + 50 * Math.sin(axeAngle);
        let by = cy - 50 * Math.cos(axeAngle);
        
        let worldX = p.x + p.w / 2 + bx * p.facing;
        let worldY = p.y + p.h / 2 + by;
        
        return { x: worldX - 25, y: worldY - 25, w: 50, h: 50 };
    }
};

// 위 스매시 (앞쪽 바닥에서 뒤쪽 대각선 위로 퍼올림)
ATTACKS_NER.usmash = {
    name: '할버드 올려베기',
    damage: 16, baseKb: 300, kbScaling: 40, angleDeg: -90,
    startup: 0.115, active: 0.154, endlag: 0.192,
    color: '#e84393',
    // 퍼올리는 무기 날을 따라가는 동적 타격 박스
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        
        let axeAngle = Math.PI / 2 - Math.PI * 0.9 * progress;
        let cx = 15 + 15 * Math.sin(progress * Math.PI);
        let cy = 5  - 15 * Math.sin(progress * Math.PI);
        
        let bx = cx + 50 * Math.sin(axeAngle);
        let by = cy - 50 * Math.cos(axeAngle);
        
        let worldX = p.x + p.w / 2 + bx * p.facing;
        let worldY = p.y + p.h / 2 + by;
        
        return { x: worldX - 25, y: worldY - 25, w: 50, h: 50 };
    }
};

// 아래 스매시 (앞쪽 아래로 찍고 뒤로 찌르는 연격)
ATTACKS_NER.dsmash = {
    name: '할버드 전후 타격',
    damage: 14, baseKb: 280, kbScaling: 35, angleDeg: -20, // 1타 기본 각도
    startup: 0.115, active: 0.269, endlag: 0.231,
    color: '#e84393',
    hitbox: p => {
        let t = p.attackPhaseTime - p.attackData.startup;
        let progress = Math.min(Math.max(t / p.attackData.active, 0), 1);
        let isRight = p.facing === 1;

        if (progress === 0) p.dsmashSecondHitReady = false;
        
        // 50% 진행 시점에서 2타로 넘어가며 타격 판정을 리셋
        if (!p.dsmashSecondHitReady && progress > 0.5) {
            p.hitLanded = false; 
            p.dsmashSecondHitReady = true;
            p.attackData.angleDeg = -150; // 2타는 뒤쪽 대각선 위로 날려버림 (150은 바닥으로 찍음)
        } else if (progress <= 0.5) {
            p.attackData.angleDeg = -20; // 1타는 앞쪽 대각선 위로 살짝 띄움
        }

        if (progress < 0.5) {
            // 1타: 앞쪽 아래 찍기 (draw 로직과 동일하게 추적)
            let p1 = progress * 2;
            let cx = 15 + 10 + 10 * Math.sin(p1 * Math.PI);
            let cy = 5 - 10 + 30 * p1; // draw의 axeY 오프셋 변화 완벽 반영!
            let axeAngle = Math.PI / 4 + Math.PI * 0.6 * p1;
            
            let bx = cx + 50 * Math.sin(axeAngle);
            let by = cy - 50 * Math.cos(axeAngle);
            
            let worldX = p.x + p.w / 2 + bx * p.facing;
            let worldY = p.y + p.h / 2 + by;
            return { x: worldX - 25, y: worldY - 25, w: 50, h: 50 };
        } else {
            // 2타: 뒤로 찌르기 (draw 로직과 동일하게 추적)
            let p2 = (progress - 0.5) * 2;
            let cx = 15 - 40 * Math.sin(p2 * Math.PI);
            let cy = 5 - 5; // draw에서 base Y 5, Y offset -5
            let axeAngle = -Math.PI / 2;
            
            let bx = cx + 50 * Math.sin(axeAngle); 
            let by = cy - 50 * Math.cos(axeAngle); 
            
            let worldX = p.x + p.w / 2 + bx * p.facing;
            let worldY = p.y + p.h / 2 + by;
            // 찌르기이므로 폭을 가로로 약간 길게
            return { x: worldX - 35, y: worldY - 20, w: 70, h: 40 };
        }
    }
};

ATTACKS_NER.downB = {
    name: '깃발 꽂기', // hitstop 방지 위해 스매시 키워드 뺌
    damage: 10,
    baseKb: 100,
    kbScaling: 1.0,
    angleDeg: 30, // 약간 위로 튕겨나감
    startup: 0.1, // 점프 후 낙하 시작까지
    active: 1.5, // 낙하 지속 시간 최대
    endlag: 0.4,
    color: '#a29bfe'
};

ATTACKS_NER.sideB = {
    name: '참격',
    damage: 8,
    baseKb: 80,
    kbScaling: 2.0,
    angleDeg: 30,
    startup: 0.2, // 휘두르기 전
    active: 0.2,  // 휘두르는 모션
    endlag: 0.3,  // 후딜
    color: '#a29bfe'
};

ATTACKS_NER.neutralB = {
    name: '기도',
    damage: 0,
    baseKb: 0,
    kbScaling: 0,
    angleDeg: 0,
    startup: 0.3,
    active: 0.1,
    endlag: 0.4,
    color: '#f1c40f'
};

ATTACKS_NER.upB = {
    name: '상승 헬리콥터',
    damage: 2,
    baseKb: 40,
    kbScaling: 1.5,
    angleDeg: -80, // 위로 약간 띄움
    startup: 0.1,
    active: 0.6,
    endlag: 0.4,
    color: '#a29bfe',
    // 무기를 머리 위로 돌리므로 위쪽 판정
    hitbox: p => ({ x: p.x - 30, y: p.y - 40, w: p.w + 60, h: 50 })
};

class NerFlag {
    constructor(x, y, owner) {
        this.x = x;
        this.y = y;
        this.w = 50;
        this.h = 80;
        this.owner = owner;
        this.active = true;
        this.stocks = 1;
        this.damagePct = 0;
        this.maxDamagePct = 150;
        this.canBeHit = true;
        this.vx = 0;
        this.vy = 0;
        this.timer = 0;
    }
    
    updateAI(delta, target) {}
    
    update(delta) {
        this.timer += delta;
        const floor = currentStage.mainFloor;
        if (this.y + this.h < floor.y) {
            this.y += 500 * delta;
            if (this.y + this.h >= floor.y) {
                this.y = floor.y - this.h;
            }
        }
    }
    
    draw(ctx) {
        if (!this.active) return;
        
        // 깃대 (은색)
        ctx.fillStyle = '#bdc3c7';
        ctx.fillRect(this.x + 5, this.y, 6, this.h);
        
        // 깃발 천 (밝은 보라빛 테두리, 하얀색 바탕, 안쪽으로 파인 삼각형 끝부분)
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#a29bfe';
        ctx.lineWidth = 3;
        
        ctx.beginPath();
        ctx.moveTo(this.x + 11, this.y + 5);
        ctx.lineTo(this.x + this.w, this.y + 5);
        ctx.lineTo(this.x + this.w - 15, this.y + 25);
        ctx.lineTo(this.x + this.w, this.y + 45);
        ctx.lineTo(this.x + 11, this.y + 45);
        ctx.closePath();
        
        ctx.fill();
        ctx.stroke();
        
        // 빛나는 효과
        ctx.shadowColor = '#a29bfe';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
        
        // 반짝이는 이펙트 (Sparkles)
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < 4; i++) {
            const offset = i * (Math.PI / 2);
            const sparkleX = this.x + 25 + Math.sin(this.timer * 3 + offset) * 25;
            const sparkleY = this.y + 25 + Math.cos(this.timer * 2 + offset) * 20;
            const size = 1.5 + Math.sin(this.timer * 6 + offset) * 1.5;
            
            if (size > 0.5) {
                ctx.beginPath();
                ctx.arc(sparkleX, sparkleY, size, 0, Math.PI * 2);
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 5;
                ctx.fill();
                ctx.shadowBlur = 0;
            }
        }
        
        // 체력바
        const hpPct = this.damagePct / this.maxDamagePct;
        ctx.fillStyle = 'red';
        ctx.fillRect(this.x, this.y - 15, this.w, 5);
        ctx.fillStyle = 'lime';
        ctx.fillRect(this.x, this.y - 15, this.w * (1 - hpPct), 5);
    }
    
    // index.html에서 takeDamage를 직접 호출하진 않지만, 범용적으로 사용
    takeDamage(damage) {
        if (!this.active) return { hit: false };
        this.damagePct += damage * 0.5;
        if (typeof sparks !== 'undefined') {
            sparks.push({ x: this.x + this.w / 2, y: this.y + this.h / 2, timer: 0.2 });
        }
        return { hit: true };
    }
}

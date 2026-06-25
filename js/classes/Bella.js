class Bella extends Player {
    constructor(x, y, isP1) {
        super(x, y, '#c8b8e8', isP1); // 연보라-백색 기본 컬러
        this.w = 36; this.h = 44;
        this.weight = 85;
        this.walkSpeed = 350;
        this.runSpeed  = 620;
        this.walkAccel = 1800;
        this.runAccel  = 3000;
        this.friction  = 1400;
        this.jumpVel   = -650;
        this.maxFall   = 780;
        this.kbDecay   = 800;

        this._attackTable = ATTACKS_BELLA;

        // 특수 상태 플래그
        this.haloTimer = 0;
        this.usedLantern = false; // 스톡당 1회 랜턴 사용 여부
        this.isLantern = false;
        this.lanternTimer = 0;
        this.lanternEnterTime = 0; // 랜턴 진입 시각 (줄어드는 애니메이션용)
        this.lanternTotalHeal = 0;
        this.isFreeFlight = false;
        
        // 중립 스페셜(불길 난사) 차지 관련
        this.isChargingNeutral = false;
        this.neutralChargeTimer = 0;

        // ── AI 스페셜 우선순위: 옆B → 중립B → 아래B (위B는 복귀 전용, 별도 처리)
        this.aiSpecialPriority = ['sideB', 'neutralB', 'downB'];
    }

    pickSpecialByPriority() {
        let list = [...this.aiSpecialPriority];
        if (this.damagePct < 40 || this.usedLantern) {
            list = list.filter(sp => sp !== 'downB');
        }
        if (list.length === 0) return null;
        
        const weights = [0.40, 0.30, 0.20, 0.10];
        const r = Math.random();
        let cumul = 0;
        for (let i = 0; i < list.length; i++) {
            cumul += (weights[i] !== undefined ? weights[i] : 0.10);
            if (r < cumul) return list[i];
        }
        return list[list.length - 1];
    }

    respawn() {
        this.usedLantern = false; // 스톡 리셋 시 랜턴 재사용 가능
        this.isLantern = false;
        this.lanternTotalHeal = 0;
        this.isFreeFlight = false;
        super.respawn();
    }

    startSpecial(key) {
        // 비행 중엔 upB(해제)만 허용, 다른 특수기 차단
        if (this.isFreeFlight) {
            if (key === 'upB') {
                this.isFreeFlight = false;
                this.isAttacking = false;
                this.enterSpecialFall(); // 천천히 떨어지는 무방비 상태
            }
            return;
        }

        if (key === 'neutralB') {
            this.isChargingNeutral = true;
            this.neutralChargeTimer = 0;
            this.vx = 0; // 발 고정
            this.startAttack('neutralB_charge');
            return;
        }
        
        if (key === 'sideB') {
            if (this === p1 && window.matchStats) window.matchStats.bellaSideB = (window.matchStats.bellaSideB || 0) + 1;
            // facing은 determineSpecial에서 이미 설정됨
            this.sideBFacing = this.facing; // 돌진 중 방향 고정
            this.vy = -430;
            this.vx = this.facing * 1000;
        } else if (key === 'upB') {
            // 자유 비행 돌입
            this.isFreeFlight = true;
            this.vy = -350; // 초기 상승 (위로 확 떠오름)
        } else if (key === 'downB') {
            if (this.usedLantern) {
                // 이미 스톡당 1회 썼으면 불발
                return;
            }
            this.usedLantern = true;
            this.isLantern = true;
            this.lanternTimer = 0;
            this.lanternEnterTime = 0; // 줄어드는 애니메이션 타이머 초기화
            this.lanternTotalHeal = 0; // 회복량 초기화 (진입 후 첫 프레임에 계산)
            this.vx = 0;
            this.vy = 0;
        }

        this.startAttack(key);
    }

    startAttack(key, chargeMult = 1.0) {
        if (this.isFreeFlight) return; // 비행 중 일반 공격 불가능

        super.startAttack(key, chargeMult);
        if (key === 'dair') {
            this.vy = -250;
            this.vx = 0;
        }
        // sideB는 startSpecial에서 이미 처리했으므로 여기서 또 건드리지 않음
    }

    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred = false) {
        if (this.isLantern) return false; // 랜턴 중 무적

        if (this.isFreeFlight) {
            damage *= 2.0; // 비행 중 피격 시 데미지 2배
            this.isFreeFlight = false; // 즉시 해제 (일반 히트스턴)
        }
        
        if (this.isChargingNeutral) {
            this.isChargingNeutral = false;
            this.neutralChargeTimer = 0; // 피격 시 차지 완전 초기화
        }

        return super.takeDamage(damage, baseKb, kbScaling, angleDeg, deferred);
    }

    update(delta) {
        // ── 위 스페셜 (자유 비행) 상태 체크 ──
        if (this.isFreeFlight && this.isOnFloor) {
            this.isFreeFlight = false; // 착지 시 비행 종료
            this.enterNormal();
        }

        super.update(delta); // 물리 엔진 및 기본 로직 (공격 판정 포함) 실행

        // ── 아래 스페셜 (랜턴) 로직 ──
        if (this.isLantern) {
            this.vy = 30; // 아주 천천히 낙하
            this.vx = 0;
            this.isInvincible = true;
            this.invincibleTimer = 0.1;
            this.lanternEnterTime += delta; // 줄어드는 애니메이션 타이머

            // 3초에 걸쳐 (현재 데미지% × 5% + 20%) 만큼 서서히 회복
            if (!this.lanternTotalHeal) {
                this.lanternTotalHeal = this.damagePct * 0.05 + 20;
            }
            const healPerSec = this.lanternTotalHeal / 3.0;
            this.damagePct = Math.max(0, this.damagePct - healPerSec * delta);
        }

        // ── 위 스페셜 (자유 비행) 이동 로직 ──
        if (this.isFreeFlight) {
            const accel = 2500;
            const maxSpeed = 500;

            // super.update()에서 적용된 기본 중력의 일부 상쇄 (살짝만 아래로 끌어당김)
            this.vy -= 1200 * delta * 0.8; // GRAVITY가 약 1800이라 가정할 때 80% 상쇄

            if (keys['ArrowUp']) this.vy -= accel * delta;
            if (keys['ArrowDown']) this.vy += accel * delta;
            
            if (keys['ArrowLeft']) { this.vx -= accel * delta; this.facing = -1; }
            if (keys['ArrowRight']) { this.vx += accel * delta; this.facing = 1; }

            // 입력 없을 때 공중 마찰(관성 감속)
            if (!keys['ArrowLeft'] && !keys['ArrowRight']) this.vx *= Math.pow(0.05, delta);
            if (!keys['ArrowUp'] && !keys['ArrowDown']) this.vy *= Math.pow(0.3, delta);

            // 속도 제한
            if (this.vx > maxSpeed) this.vx = maxSpeed;
            if (this.vx < -maxSpeed) this.vx = -maxSpeed;
            if (this.vy > maxSpeed) this.vy = maxSpeed;
            if (this.vy < -maxSpeed) this.vy = -maxSpeed;
            
            // 화면 밖으로 나가지 않도록 보정
            const stage = currentStage.mainFloor;
            if (this.x < stage.x - 400) this.vx = Math.max(0, this.vx);
            if (this.x > stage.x + stage.w + 400) this.vx = Math.min(0, this.vx);
        }
        this.haloTimer += delta;

        // 중립 스페셜 차징 중 파티클/시각 효과
        if (this.isChargingNeutral && Math.random() < 0.2) {
            const size = 10 + 20 * (this.neutralChargeTimer / 2.0);
            sparks.push({
                x: this.cx + (Math.random() - 0.5) * 40,
                y: this.cy + (Math.random() - 0.5) * 40,
                life: 0.3, maxLife: 0.3, color: '#9b59b6', size: size
            });
        }
    }

    updateAttack(delta) {
        super.updateAttack(delta);
        if (!this.isAttacking || !this.attackData) return;

        const d = this.attackData;

        // ── 중립 스페셜 (에너지 방출 차지) ──
        if (this._currentAttackKey === 'neutralB_charge') {
            this.isChargingNeutral = true;
            this.neutralChargeTimer += delta;
            if (this.neutralChargeTimer >= 2.0) this.neutralChargeTimer = 2.0;

            // startup 페이즈에 계속 머물도록 타이머 조작 (차지 무한 유지)
            if (this.attackPhase === 'startup') {
                this.attackPhaseTime = 0; 
            }

            // 특수기 버튼(KeyC)을 떼거나 풀차지 시 폭발
            if (!keys['KeyC'] || this.neutralChargeTimer >= 2.0) {
                this.isChargingNeutral = false;
                
                const chargeRatio = this.neutralChargeTimer / 2.0; // 0.0 ~ 1.0
                
                // 후딜레이 상태로 전환
                this.startAttack('neutralB_fire');

                // 차지량에 따른 폭발 위력 계산 (범위 및 데미지 조정)
                const size = 60 + 100 * chargeRatio; // 60 ~ 160 크기 (대폭 감소)
                const damage = (5 + 25 * chargeRatio) / 0.7; // 5 ~ 30 뎀 (풀차지 30%, 0.7배율 보정)
                const kb = 100 + 300 * chargeRatio; // 100 ~ 400 넉백
                const scaling = 15 + 35 * chargeRatio; // 15 ~ 50 스케일링
                
                // 폭발 생성 (자신을 중심으로)
                const exX = this.x + this.w / 2 - size / 2;
                const exY = this.y + this.h / 2 - size / 2;
                
                const proj = new Projectile('bella_explosion', exX, exY, this.facing, this);
                proj.w = size; 
                proj.h = size;
                proj.damage = damage;
                proj.baseKb = kb;
                proj.kbScaling = scaling;
                proj.angleDeg = -45; // 대각선 위로 날림
                proj.maxLife = 0.3 + 0.2 * chargeRatio; // 폭발 잔류 시간 증가 (0.3초 ~ 0.5초)
                projectiles.push(proj);
            }
        }

        // ── 중립 스페셜 (폭발 후 후딜레이) ──
        if (this._currentAttackKey === 'neutralB_charge') {
            // 아무것도 안 함 (endlag 대기)
        }

        // ── 앞 스페셜 (이마 박치기) ──
        if (this._currentAttackKey === 'sideB') {
            if (this.sideBFacing) this.facing = this.sideBFacing;

            this.attackPhase = 'active';
            // 날아가는 내내 계속 한 바퀴씩 빙글빙글 회전
            this.spinAngle = (this.attackPhaseTime / 0.4) * Math.PI * 2 * this.facing;
            this.vy += 800 * delta;

            // 적과의 직접 충돌 검사 (hitbox가 null이라 hitLanded 안 쓰고 직접 체크)
            const opponent = this.isP1 ? p2 : p1;
            const touchEnemy = opponent && opponent.state !== 'dead' && opponent.state !== 'dead_waiting'
                && this.x < opponent.x + opponent.w && this.x + this.w > opponent.x
                && this.y < opponent.y + opponent.h && this.y + this.h > opponent.y;

            // 바닥 닿거나 적 몸에 닿으면 즉시 공격 종료
            if ((this.isOnFloor || touchEnemy) && !this.headbuttHit) {
                this.headbuttHit = true;
                // 적에게 닿은 경우에만 폭발 생성 (폭발 자체가 데미지를 줌)
                if (touchEnemy) {
                    const ex = this.x + this.w/2 - 90;
                    const ey = this.y + this.h/2 - 90;
                    const proj = new Projectile('bella_explosion', ex, ey, this.facing, this);
                    proj.damage = 11 / 0.7; // 11% 딜 (0.7배율 보정)
                    proj.baseKb = 350;
                    proj.kbScaling = 55;
                    proj.angleDeg = -40; // 폭발 충돌 로직에서 hitDir에 따라 자동 반전됨
                    projectiles.push(proj);
                }
                
                this.vy = -300;
                this.vx = 0;
                this.spinAngle = 0;
                this.sideBFacing = null;
                this.headbuttHit = false;
                this.activeHitbox = null;
                if (touchEnemy) {
                    // 적 적중 시 → 공격 딜레이 상태로 전환 (공격 연사 불가)
                    this.startAttack('sideB_hit');
                } else {
                    // 바닥에 닿은 경우 → 즉시 normal 복귀
                    this.isAttacking = false;
                    this.attackData = null;
                    this.enterNormal();
                }
            }
        } else {
            if (this._currentAttackKey !== 'sideB') this.spinAngle = 0;
            this.headbuttHit = false;
        }

        // ── 아래 스페셜 (랜턴화) ──
        if (this._currentAttackKey === 'downB') {
            if (this.attackPhase === 'active') {
                this.isLantern = true;
                // 타이머가 흘러서 3초 후 종료되도록 놔둠 (타이머 조작 없음)
            } else if (this.attackPhase === 'endlag') {
                // active가 끝나는 순간 (3초 후)
                if (this.isLantern) {
                    this.isLantern = false;
                    this.lanternTotalHeal = 0;
                    this.isAttacking = false;
                    this.attackData = null;
                    this.enterNormal(); // 다시 돌아옴
                }
            }
        }
    }

    draw(ctx) {
        if (this.state === 'dead_waiting') return;
        if (this.state === 'respawn_platform') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fillRect(this.x - 10, this.y + this.h, this.w + 20, 10);
        }

        const blink = this.isInvincible && Math.floor(this.invincibleTimer * 15) % 2 === 0;
        if (blink) ctx.globalAlpha = 0.3;



        ctx.save();

        // ── 랜턴 변신 상태: 작아지면서 랜턴으로 표시 ──
        if (this.isLantern) {
            const cx = this.x + this.w / 2;
            const cy = this.y + this.h / 2;
            const pulse = 0.7 + 0.3 * Math.sin(Date.now() / 150);
            
            // 0.3초에 걸쳐 점점 작아지는 애니메이션
            const shrinkT = Math.min(this.lanternEnterTime / 0.3, 1.0);
            
            const targetW = 40 + 10 * (pulse - 0.7); // 맥동하는 랜턴 크기
            const targetH = 40 + 10 * (pulse - 0.7);
            
            const drawW = (1.0 - shrinkT) * this.w + shrinkT * targetW;
            const drawH = (1.0 - shrinkT) * this.h + shrinkT * targetH;

            // 바깥 글로우 유지
            const glowR = Math.max(drawW, drawH);
            const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowR);
            glow.addColorStop(0, `rgba(220, 180, 255, ${0.6 * pulse})`);
            glow.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, glowR, 0, Math.PI * 2);
            ctx.fill();

            // 랜턴 직접 그리기 (Canvas API)
            ctx.save();
            ctx.translate(cx, cy);
            
            // 축소 애니메이션일 땐 전체 스케일 조절
            const scale = drawW / 40; 
            // 살짝 기울어진 디자인 (이미지처럼)
            ctx.rotate(Math.PI / 12);
            ctx.scale(scale, scale);

            // 랜턴 윗부분 (어두운 보라색)
            ctx.fillStyle = '#1a1025';
            ctx.beginPath();
            ctx.moveTo(-12, -15);
            ctx.lineTo(12, -15);
            ctx.lineTo(16, -5);
            ctx.lineTo(-16, -5);
            ctx.closePath();
            ctx.fill();

            // 손잡이 링
            ctx.strokeStyle = '#1a1025';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(-2, -18, 5, 0, Math.PI * 2);
            ctx.stroke();

            // 랜턴 몸체 프레임
            ctx.fillStyle = '#2d1b4e';
            ctx.beginPath();
            ctx.moveTo(-16, -5);
            ctx.lineTo(16, -5);
            ctx.lineTo(10, 15);
            ctx.lineTo(-10, 15);
            ctx.closePath();
            ctx.fill();

            // 빛나는 코어 보석 (보라빛 맥동)
            const corePulse = 0.8 + 0.2 * Math.sin(Date.now() / 100);
            ctx.fillStyle = '#d47aff';
            ctx.beginPath();
            ctx.moveTo(0, -2);
            ctx.lineTo(7 * corePulse, 5);
            ctx.lineTo(0, 12);
            ctx.lineTo(-7 * corePulse, 5);
            ctx.closePath();
            ctx.fill();
            
            // 코어 내부 흰색 하이라이트
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(0, 1);
            ctx.lineTo(3 * corePulse, 5);
            ctx.lineTo(0, 9);
            ctx.lineTo(-3 * corePulse, 5);
            ctx.closePath();
            ctx.fill();

            // 하단 유리/얼음 장식 (푸른빛)
            ctx.fillStyle = 'rgba(150, 200, 255, 0.6)';
            ctx.beginPath();
            ctx.moveTo(-10, 15);
            ctx.lineTo(10, 15);
            ctx.lineTo(6, 25);
            ctx.lineTo(-6, 25);
            ctx.closePath();
            ctx.fill();

            // 하단 검은 프레임 선
            ctx.strokeStyle = '#1a1025';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-10, 15); ctx.lineTo(-6, 25);
            ctx.moveTo(10, 15); ctx.lineTo(6, 25);
            ctx.moveTo(-8, 20); ctx.lineTo(8, 20);
            ctx.stroke();

            // 우측 푸른 영혼/불꽃 모양
            ctx.fillStyle = 'rgba(150, 220, 255, 0.8)';
            ctx.beginPath();
            ctx.moveTo(12, 0);
            ctx.quadraticCurveTo(20 + 5 * Math.sin(Date.now()/120), -5, 25, -15);
            ctx.quadraticCurveTo(15, -10, 14, 5);
            ctx.fill();

            ctx.restore();

            ctx.restore();
            ctx.globalAlpha = 1.0;
            return; // 나머지 렌더링 스킵
        }

        const isDown = ['down','rolling','tech_attack','spot_dodge'].includes(this.state);

        if (isDown) {
            const dw = this.h + 12, dh = Math.round(this.w * 0.55);
            const dx = this.x + this.w/2 - dw/2, dy = this.y + this.h - dh;
            ctx.fillStyle = this.color;
            ctx.fillRect(dx, dy, dw, dh);
        } else if (this.state === 'hitstun' || this.state === 'aerial_recovery') {
            const cx = this.x + this.w/2, cy = this.y + this.h/2;
            ctx.translate(cx, cy);
            ctx.rotate(this.spinAngle);
            ctx.fillStyle = this.color;
            ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            if (this.state === 'hitstun') {
                ctx.globalAlpha = 0.45; ctx.fillStyle = 'white';
                ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            } else {
                ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2;
                ctx.strokeRect(-this.w/2, -this.h/2, this.w, this.h);
            }
        } else {
            let drawX = this.x, drawY = this.y;
            let rot = 0, scaleX = 1, scaleY = 1, shiftX = 0, shiftY = 0;
            let bodyColor = this.color;
            const isDashing = this._currentAttackKey === 'dash' && this.attackPhase === 'active';

            if (this.isChargingSmash) {
                ctx.globalAlpha = 0.8;
                bodyColor = this.smashChargeTimer >= 1.0 ? '#ffffff' : '#d8c8f0';
                rot = -this.facing * 0.2; scaleY = 0.85; scaleX = 1.15;
            } else if (isDashing) {
                ctx.globalAlpha = 0.8;
                bodyColor = '#ffffff';
            }

            const cx = drawX + this.w/2, cy = drawY + this.h/2;
            ctx.save();
            // spinAngle(이마 박치기 회전 등)도 rot에 합산해서 적용
            ctx.translate(cx, cy); ctx.rotate(rot + this.spinAngle); ctx.scale(scaleX, scaleY);
            ctx.translate(-cx + shiftX, -cy + shiftY);

            const isRight = this.facing === 1;

            // ── 뒤쪽 긴 머리카락 (등 뒤로 흘러내리는 백발) ──
            const hairBackX = isRight ? drawX - 8 : drawX + this.w - 14;
            const hairGrad = ctx.createLinearGradient(hairBackX, drawY - 5, hairBackX, drawY + this.h + 30);
            if (isDashing) {
                hairGrad.addColorStop(0, '#ffffff');
                hairGrad.addColorStop(1, '#ffffff');
            } else {
                hairGrad.addColorStop(0, '#e8e0f0');   // 상단: 밝은 백발
                hairGrad.addColorStop(0.4, '#d0c0e8');  // 중간: 연보라
                hairGrad.addColorStop(1, '#1a1a5e');    // 하단: 남색으로 그라데이션
            }
            ctx.fillStyle = hairGrad;

            // 긴 머리카락 가닥들 (뒤쪽, 물결 모양)
            const wave = Math.sin(this.haloTimer * 2) * 3;
            const wave2 = Math.sin(this.haloTimer * 2.5 + 1) * 4;

            // 중앙 큰 가닥
            ctx.beginPath();
            ctx.moveTo(hairBackX + 4, drawY + 2);
            ctx.quadraticCurveTo(hairBackX + 2 + wave, drawY + this.h * 0.5, hairBackX + wave2, drawY + this.h + 25);
            ctx.lineTo(hairBackX + 20 + wave2, drawY + this.h + 22);
            ctx.quadraticCurveTo(hairBackX + 22 + wave, drawY + this.h * 0.4, hairBackX + 20, drawY + 2);
            ctx.closePath();
            ctx.fill();

            // 바깥쪽 가닥 (더 길게)
            ctx.beginPath();
            ctx.moveTo(hairBackX - 2, drawY + 6);
            ctx.quadraticCurveTo(hairBackX - 6 + wave2, drawY + this.h * 0.6, hairBackX - 4 + wave, drawY + this.h + 32);
            ctx.lineTo(hairBackX + 6 + wave, drawY + this.h + 30);
            ctx.quadraticCurveTo(hairBackX + 4 + wave2, drawY + this.h * 0.5, hairBackX + 6, drawY + 6);
            ctx.closePath();
            ctx.fill();

            // ── 몸체 (심플한 사각형) ──
            ctx.fillStyle = bodyColor;
            ctx.fillRect(drawX, drawY, this.w, this.h);

            // ── 앞 머리카락 (이마 위 + 옆머리) ──
            const frontHairGrad = ctx.createLinearGradient(drawX, drawY - 10, drawX, drawY + 20);
            if (isDashing) {
                frontHairGrad.addColorStop(0, '#ffffff');
                frontHairGrad.addColorStop(1, '#ffffff');
            } else {
                frontHairGrad.addColorStop(0, '#f0e8f8');  // 밝은 백발
                frontHairGrad.addColorStop(1, '#c8b0e0');  // 연보라
            }

            ctx.fillStyle = frontHairGrad;

            // 윗머리 (볼륨감 있게)
            ctx.beginPath();
            ctx.moveTo(drawX - 4, drawY + 8);
            ctx.quadraticCurveTo(drawX + this.w * 0.2, drawY - 12, drawX + this.w * 0.5, drawY - 10);
            ctx.quadraticCurveTo(drawX + this.w * 0.8, drawY - 12, drawX + this.w + 4, drawY + 8);
            ctx.lineTo(drawX + this.w + 2, drawY + 14);
            ctx.lineTo(drawX - 2, drawY + 14);
            ctx.closePath();
            ctx.fill();

            // 앞머리 가르마 (얼굴 쪽 앞머리 한 가닥)
            const bangX = isRight ? drawX + this.w * 0.15 : drawX + this.w * 0.55;
            ctx.beginPath();
            ctx.moveTo(bangX, drawY - 6);
            ctx.quadraticCurveTo(bangX + (isRight ? -8 : 8), drawY + 10, bangX + (isRight ? -4 : 4), drawY + 22);
            ctx.lineTo(bangX + (isRight ? 6 : -6), drawY + 18);
            ctx.quadraticCurveTo(bangX + (isRight ? 2 : -2), drawY + 6, bangX + 4, drawY - 4);
            ctx.closePath();
            ctx.fill();

            // 옆머리 (얼굴 양쪽으로 내려오는 가닥)
            const sideX = isRight ? drawX + this.w + 1 : drawX - 9;
            ctx.beginPath();
            ctx.moveTo(sideX, drawY + 4);
            ctx.quadraticCurveTo(sideX + (isRight ? 4 : -4) + wave * 0.5, drawY + this.h * 0.4, sideX + (isRight ? 2 : -2) + wave, drawY + this.h * 0.7);
            ctx.lineTo(sideX + 8, drawY + this.h * 0.65);
            ctx.quadraticCurveTo(sideX + 6 + wave * 0.3, drawY + this.h * 0.3, sideX + 6, drawY + 4);
            ctx.closePath();
            ctx.fill();

            // ── 눈 (흰색 점 하나) ──
            ctx.fillStyle = 'white';
            const eyeX = isRight ? drawX + this.w * 0.62 : drawX + this.w * 0.08;
            ctx.fillRect(eyeX, drawY + this.h * 0.2, 7, 7);

            // ── 헤일로 (왕관+촛불 모양, 머리 위에 둥둥) ──
            const haloY = drawY - 18 + Math.sin(this.haloTimer * 3) * 3; // 둥둥 떠다님
            const haloCx = drawX + this.w / 2;

            // 헤일로 링 (남색-보라 빛)
            ctx.strokeStyle = '#6a5acd';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.ellipse(haloCx, haloY, 16, 5, 0, 0, Math.PI * 2);
            ctx.stroke();

            // 헤일로 글로우
            ctx.save();
            ctx.globalAlpha = 0.3 + Math.sin(this.haloTimer * 4) * 0.15;
            ctx.strokeStyle = '#b0a0ff';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.ellipse(haloCx, haloY, 18, 6, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();

            // 촛불 (헤일로 위 작은 불꽃)
            const flameFlicker = Math.sin(this.haloTimer * 8) * 2;
            ctx.fillStyle = '#e8d44d';
            ctx.beginPath();
            ctx.moveTo(haloCx - 3, haloY - 4);
            ctx.quadraticCurveTo(haloCx + flameFlicker, haloY - 16, haloCx + 3, haloY - 4);
            ctx.closePath();
            ctx.fill();
            // 불꽃 코어
            ctx.fillStyle = '#fff8dc';
            ctx.beginPath();
            ctx.moveTo(haloCx - 1.5, haloY - 5);
            ctx.quadraticCurveTo(haloCx + flameFlicker * 0.5, haloY - 12, haloCx + 1.5, haloY - 5);
            ctx.closePath();
            ctx.fill();

            ctx.restore();

            // 달리기 잔상 (유령처럼 반투명)
            if (this.isRunning && this.isOnFloor) {
                ctx.globalAlpha = 0.15; ctx.fillStyle = '#d0c0f0';
                ctx.fillRect(this.x - this.facing * 16, this.y + 5, this.w, this.h - 10);
                ctx.globalAlpha = 0.08; ctx.fillStyle = '#a090d0';
                ctx.fillRect(this.x - this.facing * 28, this.y + 8, this.w, this.h - 16);
                ctx.globalAlpha = blink ? 0.3 : 1.0;
            }
            // RUN 라벨
            if (this.isRunning) { ctx.fillStyle = '#b0a0ff'; ctx.font = 'bold 10px Arial'; ctx.fillText('RUN', this.x, this.y - 4); }
        }

        ctx.restore();
        ctx.globalAlpha = 1.0;

        // ── 활성 히트박스 (반달 모양 참격 렌더링) ──
        if (this.isAttacking && this.attackPhase === 'active' && this.activeHitbox) {
            let col = this.attackData && this.attackData.color ? this.attackData.color : '#c8b8ff';
            if (col !== 'transparent') {
                const hitboxes = Array.isArray(this.activeHitbox) ? this.activeHitbox : [this.activeHitbox];
                ctx.save();
                const d = this.attackData;
            const progress = Math.max(0, Math.min((this.attackPhaseTime - d.startup) / d.active, 1.0)); // active 내의 진행도
            
            for (let hb of hitboxes) {
                const cx = hb.x + hb.w/2;
                const cy = hb.y + hb.h/2;

                // 원형 폭발(circle)은 원으로 그리기
                if (d.shape === 'circle') {
                    const r = Math.max(hb.w, hb.h) / 2;
                    ctx.save();
                    ctx.globalAlpha = 0.7 * (1 - progress);
                    ctx.fillStyle = col;
                    ctx.shadowColor = col;
                    ctx.shadowBlur = 15;
                    ctx.beginPath();
                    ctx.arc(cx, cy, r * (0.6 + progress * 0.8), 0, Math.PI * 2);
                    ctx.fill();
                    ctx.globalAlpha = 0.9 * (1 - progress);
                    ctx.strokeStyle = 'white';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.restore();
                    continue;
                }



                // 일반 반달 참격 렌더링
                const radiusX = hb.w / 2;
                const radiusY = hb.h / 2;
                // 타격감을 위한 ease-out 연출 (순식간에 커지고 나중에 천천히)
                const easeOut = 1 - Math.pow(1 - progress, 5);
                const scaleVal = 0.8 + easeOut * 0.7; // 0.8에서 1.5로 훅 커짐
                const vAngle = d.visualAngleDeg !== undefined ? d.visualAngleDeg : (d.angleDeg || 0);
                let angle = vAngle * Math.PI / 180;
                if (this.facing === -1) angle = Math.PI - angle;

                ctx.save();
                ctx.translate(cx, cy);
                ctx.rotate(angle);
                // 초반엔 진하게 유지되다 마지막에 훅 사라짐
                ctx.globalAlpha = 1.0 - Math.pow(progress, 3);
                ctx.scale(radiusX * scaleVal, radiusY * scaleVal);

                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.arc(0, 0, 1, -Math.PI/2, Math.PI/2, false);
                ctx.quadraticCurveTo(0.4, 0, 0, -1);
                ctx.fill();

                ctx.shadowColor = col;
                ctx.shadowBlur = 5;
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 0.1;
                ctx.stroke();

                ctx.restore();
            }
            ctx.restore();
            }
        }

        // 쉴드
        if (this.state === 'shield') {
            const r = 15 + (this.shieldHp / this.shieldMax) * 40;
            ctx.save();
            ctx.globalAlpha = 0.4 + (this.shieldHp / this.shieldMax) * 0.4;
            ctx.fillStyle = '#6a5acd';
            ctx.beginPath();
            ctx.arc(this.x + this.w/2, this.y + this.h/2, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = '#b0a0ff'; ctx.stroke();
            ctx.restore();
        }
    }
}

// ══════════════════════════════════════════════════════════════
//  벨라 공격 정의
// ══════════════════════════════════════════════════════════════
const ATTACKS_BELLA = {
    // ── 지상 기본 공격 ──
    jab: {
        name: '유령 참격',
        damage: 5,  baseKb: 140, kbScaling: 20, angleDeg: -20, visualAngleDeg: 0,
        startup: 0.05, active: 0.15, endlag: 0.18,
        color: '#b0a0ff',
        hitbox: p => ({ x: p.facing === 1 ? p.x + p.w : p.x - 60, y: p.y + p.h * 0.1, w: 60, h: 45 })
    },
    ftilt: {
        name: '올려베기 참격',
        damage: 8, baseKb: 220, kbScaling: 35, angleDeg: -50, visualAngleDeg: -50,
        startup: 0.08, active: 0.2, endlag: 0.22,
        color: '#9b59b6',
        // active 진행도(0→1)에 따라 히트박스가 아래(p.y+p.h)에서 위(p.y-40)로 쓸어올라감
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const startY = p.y + p.h;          // 맨 아래
            const endY   = p.y - 40;           // 머리 위
            const currentY = startY + (endY - startY) * progress;
            return { x: p.facing === 1 ? p.x + p.w - 10 : p.x - 60, y: currentY, w: 60, h: 55 };
        }
    },
    utilt: {
        name: '위로 솟구치는 불길',
        damage: 7,  baseKb: 240, kbScaling: 35, angleDeg: -55, // 앞 방향 비중 증가
        startup: 0.07, active: 0.14, endlag: 0.15,
        color: '#b0a0ff',
        hitbox: p => ({ x: p.x - 5, y: p.y - 45, w: p.w + 10, h: 50 })
    },
    dtilt: {
        name: '바닥 불길',
        damage: 7, baseKb: 250, kbScaling: 40, angleDeg: -20, // 살짝 위쪽으로 반대 방향 날리기
        startup: 0.07, active: 0.14, endlag: 0.20,
        color: '#e67e22',
        // 바로 앞 바닥에 불길 생성, 넉백은 바라보는 방향의 반대(-facing)
        hitbox: p => ({ x: p.facing === 1 ? p.x + p.w : p.x - 55, y: p.y + p.h - 30, w: 55, h: 30 }),
        kbDir: p => -p.facing // 바라보는 방향의 반대로 날림
    },
    dash: {
        name: '유령 통과 돌진',
        damage: 9, baseKb: 0, kbScaling: 0, angleDeg: 0, // 넉백 없음 (스턴만 줌)
        startup: 0.08, active: 0.25, endlag: 0.15,
        color: '#d0c0e8', noHitstop: true, // 상대의 퍼센트와 무관하게 역경직 무시
        hitbox: p => ({ x: p.x, y: p.y, w: p.w, h: p.h }) // 몸통 자체가 타격 판정
    },

    // ── 스매시 공격 ──
    fsmash: {
        name: '앞으로 가로 참격',
        damage: 15, baseKb: 350, kbScaling: 65, angleDeg: -30, visualAngleDeg: 0, // 앞으로 날림
        startup: 0.22, active: 0.20, endlag: 0.40,
        color: '#6a5acd',
        // 빡 하고 전방으로 순간적으로 뻗어나가는 참격
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const easeOut = 1 - Math.pow(1 - progress, 5); // 순식간에 끝까지 뻗음
            const startX = p.facing === 1 ? p.x + p.w / 2 : p.x - 20;
            const endX = p.facing === 1 ? p.x + p.w + 40 : p.x - 80;
            const currentX = startX + (endX - startX) * easeOut;
            return { x: currentX, y: p.y + 10, w: 60, h: p.h - 20 };
        }
    },
    usmash: {
        name: '위로 솟구치는 참격',
        damage: 16, baseKb: 360, kbScaling: 60, angleDeg: -60, visualAngleDeg: -90, // 보는 방향 대각선 위로 날림
        startup: 0.18, active: 0.25, endlag: 0.35,
        color: '#1a1a5e',
        // 발밑에서 머리 위로 순식간에 베어올리기
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const easeOut = 1 - Math.pow(1 - progress, 5);
            const startY = p.y + p.h - 10;
            const endY   = p.y - 70;
            const currentY = startY + (endY - startY) * easeOut;
            return { x: p.x - 10, y: currentY, w: p.w + 20, h: 50 };
        }
    },
    dsmash: {
        name: '양옆 솟구치는 참격',
        damage: 14, baseKb: 340, kbScaling: 50, angleDeg: -90, visualAngleDeg: -90, // 수직으로 날림
        startup: 0.15, active: 0.25, endlag: 0.35,
        color: '#b0a0ff',
        // 양쪽 바닥에서 위로 쾅 하고 솟구치는 참격
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const easeOut = 1 - Math.pow(1 - progress, 5);
            const startY = p.y + p.h;
            const endY   = p.y - 20;
            const currentY = startY + (endY - startY) * easeOut;
            return [
                { x: p.x - 55, y: currentY, w: 45, h: 50 },
                { x: p.x + p.w + 10, y: currentY, w: 45, h: 50 }
            ];
        }
    },

    // ── 공중 공격 ──
    nair: {
        name: '작은 원형 폭발',
        damage: 7, baseKb: 180, kbScaling: 30, angleDeg: -45,
        startup: 0.05, active: 0.15, endlag: 0.15,
        color: '#d0c0e8', shape: 'circle', // 원형 폭발로 그리기
        hitbox: p => ({ x: p.x - 15, y: p.y - 15, w: p.w + 30, h: p.h + 30 })
    },
    fair: {
        name: '앞 공중 올려치기',
        damage: 10, baseKb: 220, kbScaling: 35, angleDeg: -55, // 앞 대각선 위로 날림
        startup: 0.10, active: 0.20, endlag: 0.20,
        color: '#9b59b6',
        // 전방에서 아래→위로 쓸어올리는 참격
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const startY = p.y + p.h;     // 발 아래에서 시작
            const endY   = p.y - 30;      // 머리 위까지
            const currentY = startY + (endY - startY) * progress;
            return { x: p.facing === 1 ? p.x + p.w - 10 : p.x - 55, y: currentY, w: 55, h: 50 };
        }
    },
    bair: {
        name: '뒤 공중 내려치기',
        damage: 12, baseKb: 250, kbScaling: 45, angleDeg: -55, visualAngleDeg: 125, // 뒤 대각선 아래를 향하는 이펙트 (내려치는 참격)
        startup: 0.08, active: 0.18, endlag: 0.25,
        color: '#6a5acd',
        // 등 뒤에서 위→아래로 쓸어내리는 참격
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const startY = p.y - 30;      // 머리 위에서 시작
            const endY   = p.y + p.h;     // 발 아래까지
            const currentY = startY + (endY - startY) * progress;
            return { x: p.facing === 1 ? p.x - 55 : p.x + p.w - 10, y: currentY, w: 55, h: 50 };
        },
        kbDir: p => -p.facing // 바라보는 방향의 반대(등 뒤)로 넉백
    },
    uair: {
        name: '위쪽 둥근 불길',
        damage: 9, baseKb: 220, kbScaling: 35, angleDeg: -90,
        startup: 0.08, active: 0.15, endlag: 0.20,
        color: '#b0a0ff',
        hitbox: p => ({ x: p.x - 15, y: p.y - 45, w: p.w + 30, h: 45 })
    },
    dair: {
        name: '아래로 향하는 참격',
        damage: 8, baseKb: 100, kbScaling: 10, angleDeg: 90, visualAngleDeg: 90, // 메테오(스파이크)가 아닌 살짝 아래로 끌어내리는 판정
        startup: 0.12, active: 0.20, endlag: 0.30,
        color: '#6a5acd',
        // 위쪽에서 발 아래로 찍어내리는 좁고 긴 참격
        hitbox: p => {
            const progress = Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1);
            const startY = p.y - 10;
            const endY   = p.y + p.h + 20;
            const currentY = startY + (endY - startY) * progress;
            return { x: p.x + p.w / 2 - 30, y: currentY, w: 60, h: 50 };
        }
    },

    // ── 특수 필살기 (판정 및 처리는 updateAttack과 update 로직에서) ──
    neutralB_charge: {
        name: '에너지 방출 차지', // 중립 B
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 2.0, active: 0.5, endlag: 0.2, // 2초 차지 가능
        color: 'transparent', hitbox: p => null
    },
    neutralB_fire: {
        name: '에너지 방출 폭발',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0, active: 0, endlag: 0.5, // 폭발 후 0.5초 고정 후딜
        color: 'transparent', hitbox: p => null // 폭발 타격은 Projectile이 담당
    },
    sideB: {
        name: '이마 박치기', // 앞 B
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0, // 몸통 판정 없음. 오직 폭발 투사체가 데미지!
        startup: 0.05, active: 9.0, endlag: 0.6,
        color: 'transparent',
        hitbox: p => null // 히트박스 없음 - 폭발로만 처리
    },
    sideB_hit: {
        name: '이마 박치기 후딜', // 적중 후 공격 딜레이
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0, active: 0, endlag: 1.0, // 1초 동안 공격 불가
        color: 'transparent', hitbox: p => null
    },
    upB: {
        name: '자유 비행', // 위 B
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.1, active: 0, endlag: 0,
        color: 'transparent', hitbox: p => null
    },
    downB: {
        name: '랜턴화', // 아래 B
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.1, active: 3.0, endlag: 0.5, // 3초 지속, 0.5초 후딜
        color: 'transparent', hitbox: p => null
    }
};


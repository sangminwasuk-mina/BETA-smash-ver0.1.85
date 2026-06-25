class Miyako extends Player {
    constructor(x, y, isP1) {
        super(x, y, '#4a90d9', isP1);

        // ── 미야코 고유 스탯 (추후 수정) ──
        this.w = 38; this.h = 42;
        this.weight = 100;
        this.walkSpeed = 320;
        this.runSpeed  = 620;
        this.walkAccel = 1800;
        this.runAccel  = 2800;
        this.friction  = 1400;
        this.jumpVel   = -650;
        this.maxFall   = 850;
        this.kbDecay   = 850;

        this._attackTable = ATTACKS_MIYAKO;

        // ── 탄창 시스템 ──
        this.ammoMax = 20;
        this.ammo = 20;
        this.reloadCooldownMax = 30; // 30초
        this.reloadTimer = 0;
        
        this.shootCooldown = 0;
        this.muzzleFlashTimer = 0;
        this.ammoShowTimer = 0;
        this.reloadShowTimer = 0;
        this.hasReloaded = false;
        this.droneUsed = false;

        // ── AI 스페셜 우선순위: 중립B → 옆B → 아래B (위B는 복귀 전용, 별도 처리)
        this.aiSpecialPriority = ['neutralB', 'sideB', 'downB'];
    }

    updateAttack(delta) {
        super.updateAttack(delta);
        if (!this.isAttacking) return;
        const d = this.attackData;

        // active 단계 첫 프레임 판정
        if (this.attackPhase === 'active' && this.attackPhaseTime - delta < d.startup) {
            if (this._currentAttackKey === 'dash') {
                this.vx = this.facing * 750;
            }
            if (this._currentAttackKey === 'sideB') {
                if (!this.controlledRobot) {
                    projectiles.push(new RobotProjectile(this.x, this.y + this.h - 34, this.facing, this));
                }
            }
            if (this._currentAttackKey === 'upB') {
                this.droneUsed = true; // 사용으로 표시
            }
        }

        if (this.attackPhase === 'active' && this._currentAttackKey === 'upB') {
            if (this.attackPhaseTime > d.startup + 0.2 && justPressed['KeyC'] && keys['ArrowUp'] && this.isP1) {
                this.enterSpecialFall(); // 즉시 무방비 낙하
            } else {
                // 가속도 로직: 초기엔 천천히, 이후 서서히 가속
                const activeTime = this.attackPhaseTime - d.startup;
                let targetVy = -100; // 처음에 아주 무겁게 천천히 올라감
                if (activeTime > 0.3) {
                    targetVy = -100 - (activeTime - 0.3) * 600; // 서서히 속도 붙음
                }
                if (targetVy < -550) targetVy = -550; // 최대 상승 속도
                
                this.vy = targetVy;

                if (this.isP1) {
                    if (keys['ArrowLeft']) this.vx -= 1200 * delta;
                    if (keys['ArrowRight']) this.vx += 1200 * delta;
                }
                this.vx = Math.max(-300, Math.min(300, this.vx)); // 최대 수평 속도 제한
            }
        }
    }

    update(delta) {
        super.update(delta);
        
        // 부활 시 탄환 및 쿨타임 초기화
        if (this.state === 'dead_waiting' || this.state === 'respawn_platform') {
            this.ammo = this.ammoMax;
            this.reloadTimer = 0;
        }
        
        // 보급 쿨타임 감소
        if (this.reloadTimer > 0) {
            this.reloadTimer -= delta;
            if (this.reloadTimer <= 0) {
                this.reloadTimer = 0;
                this.hitFlashTimer = 0.1;
            }
        }
        
        if (this.shootCooldown > 0) this.shootCooldown -= delta;
        if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer -= delta;
        if (this.ammoShowTimer > 0) this.ammoShowTimer -= delta;
        if (this.reloadShowTimer > 0) this.reloadShowTimer -= delta;

        // 연사 로직: 이동 중 연사 (로봇 조종 중이거나 다른 공격 중일 때는 발사 안함)
        const isDroneFlight = this.isAttacking && this._currentAttackKey === 'upB' && this.attackPhase === 'active';
        if (this.isP1 && typeof keys !== 'undefined' && keys['KeyC'] && !keys['ArrowDown'] && !isDroneFlight && !this.controlledRobot && !this.isAttacking) {
            if (this.shootCooldown <= 0 && this.state !== 'dead_waiting' && this.state !== 'respawn_platform' && this.state !== 'hitstun') {
                this.startSpecial('neutralB');
            }
        }

        // 재장전 처리 (아래B 모션 중)
        if (this.isAttacking && this.attackPhase === 'startup' && this._currentAttackKey === 'neutralB' && !this.hasReloaded) {
            this.hasReloaded = true;
            this.ammo = this.ammoMax;
            this.reloadTimer = this.reloadCooldownMax;
        }
    }

    startSpecial(key) {
        if (key === 'neutralB') {
            // 공격 상태로 진입하지 않고 즉시 발사 (이동하며 연사 가능)
            if (this.ammo > 0 && this.shootCooldown <= 0) {
                this.ammo--;
                this.shootCooldown = 0.15; // 연사 쿨타임
                this.ammoShowTimer = 1.5;
                this.muzzleFlashTimer = 0.05;
                projectiles.push(new Projectile('bullet', this.x + (this.facing===1 ? this.w : -12), this.y + 18, this.facing, this));
                if (this === p1 && window.matchStats) window.matchStats.miyakoBullets++;
            } else if (this.ammo <= 0 && this.shootCooldown <= 0) {
                this.shootCooldown = 0.5;
                this.ammoShowTimer = 1.5;
                if (this.isP1) setAiDialogue('탄환 부족!');
            }
        } else if (key === 'downB') {
            if (this.reloadTimer <= 0) {
                this.hasReloaded = false;
                this.startAttack(key);
                if (this.isP1) setAiDialogue('재장전!');
            } else {
                this.reloadShowTimer = 1.5; // 남은 쿨타임 UI 표시
                if (this.isP1) setAiDialogue('보급 대기중! (' + Math.ceil(this.reloadTimer) + '초)');
            }
        } else if (key === 'upB') {
            if (this.droneUsed) return; // 이미 사용한 경우 차단
            this.vy = -850;
            this.vx = this.facing * 350;
            this.startAttack(key);
            if (!this.isP1 && key === 'upB') setAiDialogue('recover');
        } else {
            this.startAttack(key);
        }
    }

    startAttack(key, chargeMult = 1.0) {
        super.startAttack(key, chargeMult);
        if (this === p1 && window.matchStats) {
            if (key === 'neutralB') {
                window.matchStats.miyakoBullets += 1;
            }
        }
    }

    draw(ctx) {
        if (this.state === 'dead_waiting') return;

        if (this.state === 'respawn_platform') {
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fillRect(this.x - 10, this.y + this.h, this.w + 20, 10);
        }

        const blink = this.isInvincible && Math.floor(this.invincibleTimer * 15) % 2 === 0;
        if (blink) ctx.globalAlpha = 0.3;

        ctx.save();
        const isDown = ['down','rolling','tech_attack','spot_dodge'].includes(this.state);

        if (isDown) {
            const dw = this.h + 12, dh = Math.round(this.w * 0.55);
            const dx = this.x + this.w/2 - dw/2, dy = this.y + this.h - dh;
            ctx.fillStyle = '#4a90d9'; ctx.fillRect(dx, dy, dw, dh);
        } else if (this.state === 'hitstun' || this.state === 'aerial_recovery') {
            const cx = this.x + this.w/2, cy = this.y + this.h/2;
            ctx.translate(cx, cy); ctx.rotate(this.spinAngle);
            ctx.fillStyle = '#4a90d9'; ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            if (this.state === 'hitstun') {
                ctx.globalAlpha = 0.45; ctx.fillStyle = 'white';
                ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            } else {
                ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2;
                ctx.strokeRect(-this.w/2, -this.h/2, this.w, this.h);
            }
        } else {
            let drawX = this.x, drawY = this.y;
            if (this.isChargingSmash) {
                const shake = Math.sin(this.smashChargeTimer * 50) * 2; drawX += shake;
                ctx.globalAlpha = 0.4 + Math.sin(this.smashChargeTimer * 20) * 0.3;
                ctx.fillStyle = this.smashChargeTimer >= 1.0 ? 'white' : '#7ec8e3';
                ctx.fillRect(drawX - 4, drawY - 4, this.w + 8, this.h + 8); ctx.globalAlpha = 1.0;
            }
            if (this.isRunning && this.isOnFloor) {
                ctx.globalAlpha = 0.2; ctx.fillStyle = '#4a90d9';
                ctx.fillRect(this.x - this.facing*14, this.y+5, this.w, this.h-10);
                ctx.globalAlpha = blink ? 0.3 : 1.0;
            }

            ctx.save();
            let scaleX = 1.0, scaleY = 1.0, rot = 0, shiftX = 0, shiftY = 0;
            let bodyColor = '#4a90d9';
            if (this.isAttacking && this.attackData) {
                const name = this._currentAttackKey || '';
                if (this.attackPhase === 'startup') {
                    ctx.globalAlpha = 0.7;
                    const prog = this.attackPhaseTime / this.attackData.startup;
                    if (name.includes('smash') || name.includes('tilt')) {
                        rot = -this.facing * 0.15 * prog; scaleY = 0.95 + 0.05*(1-prog); scaleX = 1.05 - 0.05*(1-prog);
                    }
                    if (name === '하단 찌르기') {
                        rot = this.facing * 0.2 * prog; shiftX = this.facing * 5 * prog; scaleY = 0.9;
                    }
                    if (name === '공중 구르기') rot = Math.PI * 0.5 * prog * this.facing;
                } else if (this.attackPhase === 'active') {
                    const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                    if (name.includes('smash')) { rot = this.facing*0.25; scaleX=1.15; scaleY=0.85; shiftX=this.facing*8; }
                    else if (name === '하단 찌르기') {
                        rot = this.facing * 0.3; // 살짝 몸을 들이밂
                        shiftX = this.facing * 12; // 찌르면서 앞으로 약간 체중을 실음
                        scaleY = 0.85; // 자세를 낮춤
                    }
                    else if (name.includes('강공격')) { rot=this.facing*0.1; shiftX=this.facing*4; }
                    else if (name === '공중 구르기') rot = Math.PI * 0.5 * this.facing + Math.PI * prog * this.facing;
                } else if (this.attackPhase === 'endlag') {
                    ctx.globalAlpha = 0.6;
                    const prog = (this.attackPhaseTime - this.attackData.startup - this.attackData.active) / this.attackData.endlag;
                    if (name === 'fair') rot = Math.PI * 1.5 * this.facing + Math.PI * 0.5 * prog * this.facing;
                }
            }
            if (this.isChargingSmash) { bodyColor='#7ec8e3'; scaleY=0.85; scaleX=1.15; }

            const cx2=drawX+this.w/2, cy2=drawY+this.h/2;
            ctx.translate(cx2,cy2); ctx.rotate(rot); ctx.scale(scaleX,scaleY);
            ctx.translate(-cx2+shiftX,-cy2+shiftY);

            const isRight = this.facing === 1;

            // ── 몸통 (회색 갑옷 + 검은 줄무늬) ──
            ctx.fillStyle = bodyColor === '#4a90d9' ? '#a0a0a0' : bodyColor;
            ctx.fillRect(drawX, drawY + 14, this.w, this.h - 14);
            ctx.fillStyle = '#222222';
            ctx.fillRect(drawX + 3, drawY + 18, this.w - 6, 3);
            ctx.fillRect(drawX + 3, drawY + 26, this.w - 6, 3);
            ctx.fillRect(drawX + 3, drawY + 34, this.w - 6, 3);

            // ── 머리 (파란색) ──
            ctx.fillStyle = bodyColor;
            ctx.fillRect(drawX + 2, drawY, this.w - 4, 16);

            // ── 눈 (흰색) ──
            const eyeX = isRight ? drawX + this.w*0.6 : drawX + this.w*0.15;
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(eyeX, drawY + 4, 6, 6);

            // ── 토끼귀 모자 (장식, 히트박스 아님) ──
            ctx.fillStyle = '#ddeeff';
            ctx.fillRect(drawX+3, drawY-8, this.w-6, 9);   // 모자 본체
            ctx.fillStyle = '#c8ddf0';
            ctx.fillRect(drawX-2, drawY-1, this.w+4, 3);   // 챙
            // 왼쪽 귀
            ctx.fillStyle = '#ddeeff';
            ctx.fillRect(drawX+7, drawY-24, 6, 17);
            ctx.fillStyle = '#ffb6c1';
            ctx.fillRect(drawX+9, drawY-22, 2, 13);
            // 오른쪽 귀
            ctx.fillStyle = '#ddeeff';
            ctx.fillRect(drawX+this.w-13, drawY-24, 6, 17);
            ctx.fillStyle = '#ffb6c1';
            ctx.fillRect(drawX+this.w-11, drawY-22, 2, 13);

            // ── 타격 이펙트 (부채꼴 궤적 등) ──
            if (this.isAttacking && this.attackPhase === 'active' && this.attackData && 
               (this._currentAttackKey === 'jab' || this._currentAttackKey === 'ftilt')) {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                // 개머리판이 위에서 아래 앞쪽으로 내려치는 궤적
                ctx.arc(0, 0, 48, -Math.PI/2, -Math.PI/2 + (Math.PI * 0.8) * prog, false);
                ctx.fillStyle = 'rgba(208, 220, 232, 0.5)';
                ctx.fill();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'utilt') {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                // 개머리판이 아래앞에서 위로(뒤로) 올려치는 궤적
                ctx.arc(0, 0, 50, Math.PI/3, Math.PI/3 - (Math.PI * 0.9) * prog, true);
                ctx.fillStyle = 'rgba(208, 220, 232, 0.5)';
                ctx.fill();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'dtilt') {
                // 찌르기 이펙트 궤적은 gunRot과 일치시키기 위해 총을 그리는 안쪽(gunRot 회전 이후)으로 이동시킴
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'fair') {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 55, -Math.PI/3, -Math.PI/3 + (Math.PI * 0.8) * prog, false);
                ctx.fillStyle = 'rgba(230, 126, 34, 0.5)';
                ctx.fill();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'bair') {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 55, Math.PI * 0.7, Math.PI * 0.7 + (Math.PI * 0.6) * prog, false);
                ctx.fillStyle = 'rgba(155, 89, 182, 0.5)';
                ctx.fill();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'fsmash') {
                ctx.save();
                ctx.translate(drawX + this.w/2 + this.facing*20, drawY + 14);
                for (let i=0; i<4; i++) {
                    const rndX = Math.random() * 80;
                    const rndY = (Math.random() - 0.5) * 30;
                    ctx.fillStyle = Math.random() > 0.5 ? '#f39c12' : '#e74c3c';
                    ctx.beginPath();
                    ctx.arc(this.facing * rndX, rndY, 10 + Math.random()*15, 0, Math.PI*2);
                    ctx.fill();
                }
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'usmash') {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.beginPath(); ctx.moveTo(0, 0);
                ctx.arc(0, 0, 75, -Math.PI/4, -Math.PI/4 - Math.PI * 0.8 * prog, true);
                ctx.fillStyle = 'rgba(211, 84, 0, 0.6)'; ctx.fill();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'dsmash') {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.fillStyle = 'rgba(192, 57, 43, 0.6)';
                if (prog < 0.5) {
                    const subProg = prog * 2;
                    ctx.beginPath(); ctx.moveTo(0, 0);
                    ctx.arc(0, 0, 60, -Math.PI/2, -Math.PI/2 + Math.PI/2 * subProg, false); ctx.fill();
                } else {
                    const subProg = (prog - 0.5) * 2;
                    ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0,0, 60, -Math.PI/2, 0, false); ctx.fill();
                    ctx.beginPath(); ctx.moveTo(0, 0);
                    ctx.arc(0, 0, 60, -Math.PI/2, -Math.PI/2 - Math.PI/2 * subProg, true); ctx.fill();
                }
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'upB') {
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY - 30); // 머리 위 드론
                ctx.fillStyle = '#7f8c8d';
                ctx.fillRect(-20, -10, 40, 20); // 본체
                ctx.fillStyle = '#34495e';
                ctx.fillRect(-25, -5, 5, 10); // 좌 모터
                ctx.fillRect(20, -5, 5, 10); // 우 모터
                ctx.fillStyle = 'rgba(236, 240, 241, 0.6)';
                const propPhase = (Date.now() % 100) / 100;
                ctx.fillRect(-35 + propPhase*10, -15, 20 - propPhase*10, 5);
                ctx.fillRect(15 - propPhase*10, -15, 20 + propPhase*10, 5);
                // 줄 (미야코의 총과 연결)
                ctx.strokeStyle = '#95a5a6'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(this.facing*20, 50); ctx.stroke();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'dair') {
                const prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                ctx.save();
                ctx.translate(drawX + this.w/2, drawY + 28);
                ctx.scale(this.facing, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, 50, Math.PI * 0.2, Math.PI * 0.2 + (Math.PI * 0.6) * prog, false);
                ctx.fillStyle = 'rgba(192, 57, 43, 0.5)';
                ctx.fill();
                ctx.restore();
            } else if (this.isAttacking && this.attackPhase === 'active' && this._currentAttackKey === 'uair') {
                // 위로 총구를 뻗는 직선 찌르기 이펙트
                ctx.save();
                const lineLen = 55 + 10 * Math.random();
                ctx.strokeStyle = 'rgba(142, 68, 173, 0.7)';
                ctx.lineWidth = 5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(drawX + this.w/2, drawY - 5);
                ctx.lineTo(drawX + this.w/2, drawY - lineLen);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(drawX + this.w/2, drawY - 5);
                ctx.lineTo(drawX + this.w/2, drawY - lineLen);
                ctx.stroke();
                ctx.restore();
            }

            // ── RABBIT 소총 (품에 들고 있음, 공격시 앞) ──
            ctx.save();
            const gunCx = drawX + this.w/2;
            const gunCy = drawY + 28; // 총을 조금 더 아래로 내려서 얼굴을 안 가리게
            ctx.translate(gunCx, gunCy);
            ctx.scale(this.facing, 1); // 항상 오른쪽을 바라보는 기준으로 그리기
            
            let gunRot = -Math.PI / 6; // 눈을 가리지 않게 위로 30도 정도만 비스듬히 듦
            
            let isShooting = false;
            // 이동 중 사격 겨냥 로직 (B버튼 유지 중이거나 사격 쿨타임 중일 때 정면 겨냥)
            if (this.shootCooldown > 0 || (this.isP1 && typeof keys !== 'undefined' && keys['KeyC'] && !keys['ArrowUp'] && !keys['ArrowDown'])) {
                isShooting = true;
            }

            if (this.isAttacking && this.attackData) {
                const name = this._currentAttackKey || '';
                // 현재 페이즈의 진행률 (0.0 ~ 1.0)
                let prog = 0;
                if (this.attackPhase === 'startup') prog = this.attackPhaseTime / this.attackData.startup;
                else if (this.attackPhase === 'active') prog = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                else if (this.attackPhase === 'endlag') prog = (this.attackPhaseTime - this.attackData.startup - this.attackData.active) / this.attackData.endlag;

                if (name === '개머리판 타격' || name === '앞 개머리판 타격') {
                    if (this.attackPhase === 'startup') {
                        gunRot = -Math.PI / 6 + (Math.PI / 2 + Math.PI / 6) * prog; 
                    } else if (this.attackPhase === 'active') {
                        gunRot = Math.PI / 2 + (Math.PI * 0.7) * prog; 
                    } else {
                        const endR = Math.PI / 2 + Math.PI * 0.7;
                        gunRot = endR + (-Math.PI / 6 - endR) * prog;
                    }
                } else if (name === '개머리판 올려치기') {
                    if (this.attackPhase === 'startup') {
                        gunRot = -Math.PI / 6 + (Math.PI / 2) * prog; // 총구를 앞으로 살짝 내림
                    } else if (this.attackPhase === 'active') {
                        gunRot = (-Math.PI / 6 + Math.PI / 2) - Math.PI * 1.2 * prog; // 강하게 위로(뒤로) 쳐올림
                    } else {
                        const endR = (-Math.PI / 6 + Math.PI / 2) - Math.PI * 1.2;
                        gunRot = endR + (-Math.PI / 6 - endR) * prog; // 원상태 복귀
                    }
                } else if (name === '하단 찌르기') {
                    if (this.attackPhase === 'startup') {
                        gunRot = -Math.PI / 6 + (Math.PI / 4 + Math.PI / 6) * prog; // 총구를 내릴 준비
                    } else if (this.attackPhase === 'active') {
                        gunRot = Math.PI / 5; // 약 36도 대각선 아래로 확 찌름
                        ctx.save();
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                        ctx.fillRect(34, -2, 30 + 15*Math.random(), 4);
                        ctx.restore();
                    } else {
                        const endR = Math.PI / 5;
                        gunRot = endR + (-Math.PI / 6 - endR) * prog;
                    }
                } else if (name === '상단 찌르기') {
                    if (this.attackPhase === 'startup') {
                        gunRot = -Math.PI / 6 - (Math.PI / 3) * prog; // 위로 향할 준비
                    } else if (this.attackPhase === 'active') {
                        gunRot = -Math.PI / 2; // 완전히 위로 향함
                        ctx.save();
                        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                        ctx.fillRect(34, -2, 40 + 15*Math.random(), 4); // 위로 쭉 뻗는 잔상
                        ctx.restore();
                    } else {
                        const endR = -Math.PI / 2;
                        gunRot = endR + (-Math.PI / 6 - endR) * prog;
                    }
                } else if (name === '공중 내려치기') {
                    if (this.attackPhase === 'startup') gunRot = -Math.PI / 2 + (Math.PI / 6) * prog;
                    else if (this.attackPhase === 'active') gunRot = -Math.PI / 3 + (Math.PI * 0.8) * prog;
                    else gunRot = Math.PI / 2 - (Math.PI / 6) * prog;
                } else if (name === '공중 올려치기') {
                    if (this.attackPhase === 'startup') gunRot = Math.PI * 0.7; // 뒤쪽 아래
                    else if (this.attackPhase === 'active') gunRot = Math.PI * 0.7 + (Math.PI * 0.6) * prog; // 뒤쪽 아래에서 위로
                    else gunRot = Math.PI * 1.3;
                } else if (name === 'M_앞스매시') {
                    gunRot = 0;
                } else if (name === 'M_위스매시') {
                    if (this.attackPhase === 'startup') gunRot = Math.PI * 0.1;
                    else if (this.attackPhase === 'active') gunRot = Math.PI * 0.1 - Math.PI * 0.8 * prog;
                    else gunRot = -Math.PI * 0.7;
                } else if (name === 'M_아래스매시') {
                    if (this.attackPhase === 'startup') gunRot = -Math.PI * 0.5;
                    else if (this.attackPhase === 'active') {
                        if (prog < 0.5) gunRot = -Math.PI * 0.5 + Math.PI/2 * (prog*2);
                        else gunRot = Math.PI * 1.5 - Math.PI/2 * ((prog-0.5)*2);
                    }
                    else gunRot = Math.PI;
                } else if (name === 'M_드론상승') {
                    gunRot = -Math.PI * 0.4 * this.facing; // 드론 쪽으로 위로 향함
                } else if (name === '하단 휩쓸기') {
                    if (this.attackPhase === 'startup') gunRot = Math.PI * 0.2;
                    else if (this.attackPhase === 'active') gunRot = Math.PI * 0.2 + (Math.PI * 0.6) * prog; // 아래로 휩씀
                    else gunRot = Math.PI * 0.8;
                } else if (name === '공중 구르기') {
                    gunRot = -Math.PI / 6; // 구를 때는 총을 가슴에 품고 있음
                } else if (name === '재장전') {
                    gunRot = Math.PI / 4; // 총을 기울이고 장전 모션
                } else {
                    gunRot = isShooting ? 0 : 0; // 다른 공격 중일 때는 기본 겨냥
                }
            } else if (isShooting) {
                gunRot = 0; // 정면 겨냥
                if (this.muzzleFlashTimer > 0) {
                    // 총구 화염
                    ctx.save();
                    ctx.fillStyle = '#f39c12';
                    ctx.beginPath();
                    ctx.arc(34, -4, 6 + Math.random()*4, 0, Math.PI*2);
                    ctx.fill();
                    ctx.fillStyle = '#f1c40f';
                    ctx.beginPath();
                    ctx.arc(34, -4, 3 + Math.random()*2, 0, Math.PI*2);
                    ctx.fill();
                    ctx.restore();
                }
            }
            ctx.rotate(gunRot);

            const gX = -8; // 총 중심 위치 조정
            const gY = -4;
            
            ctx.fillStyle = '#f0f4f8';
            ctx.fillRect(gX, gY+3, 34, 8);
            ctx.fillStyle = '#d0dce8';
            ctx.fillRect(gX-6, gY+1, 6, 12);
            ctx.fillStyle = '#b0bcc8';
            ctx.fillRect(gX+4, gY, 22, 3);
            ctx.fillStyle = '#4a90d9';
            ctx.fillRect(gX+9, gY+4, 5, 5);
            const suppX = gX+34;
            ctx.fillStyle = '#1e2a38';
            ctx.fillRect(suppX, gY+2, 14, 8);
            ctx.fillStyle = '#4a90d9';
            ctx.font = 'bold 4px Arial'; ctx.textAlign='left';
            ctx.fillText('RABBIT', suppX+1, gY+7);

            ctx.restore();

            ctx.restore();
        }

        ctx.restore();
        ctx.globalAlpha = 1.0;

        if (this.isAttacking && this.attackPhase==='active' && this.activeHitbox) {
            const hitboxes = Array.isArray(this.activeHitbox)?this.activeHitbox:[this.activeHitbox];
            const col = this.attackData&&this.attackData.color?this.attackData.color:'#ffffff';
            ctx.save();
            const d=this.attackData;
            const progress=Math.min((this.attackPhaseTime-d.startup)/d.active,1.0);
            for (let hb of hitboxes){
                if (!hb) continue;
                ctx.globalAlpha=0.6*(1-progress); ctx.fillStyle=col; ctx.fillRect(hb.x,hb.y,hb.w,hb.h);
                ctx.globalAlpha=0.9; ctx.strokeStyle=col; ctx.lineWidth=2; ctx.strokeRect(hb.x,hb.y,hb.w,hb.h);
            }
            ctx.restore();
        }
        ctx.globalAlpha=1.0;

        // ── 탄창 UI 표시 (머리 위) ──
        if (this.state !== 'respawn_platform') {
            ctx.save();
            ctx.textAlign = 'center';
            if (this.ammoShowTimer > 0) {
                ctx.fillStyle = this.ammo > 0 ? '#ffffff' : '#e74c3c';
                ctx.font = 'bold 12px Arial';
                const uiText = this.ammo > 0 ? `[ ${this.ammo} / ${this.ammoMax} ]` : `[ 0 / ${this.ammoMax} ]`;
                ctx.fillText(uiText, this.x + this.w/2, this.y - 12);
            }
            if (this.reloadShowTimer > 0 && this.reloadTimer > 0) {
                ctx.fillStyle = '#f1c40f';
                ctx.font = '10px Arial';
                ctx.fillText(`보급: ${Math.ceil(this.reloadTimer)}s`, this.x + this.w/2, this.y - 26);
            }
            ctx.restore();
        }

        if (this.state==='shield') {
            const r=15+(this.shieldHp/this.shieldMax)*40;
            ctx.save();
            ctx.globalAlpha=0.4+(this.shieldHp/this.shieldMax)*0.4;
            ctx.fillStyle='#4a90d9';
            ctx.beginPath(); ctx.arc(this.x+this.w/2,this.y+this.h/2,r,0,Math.PI*2); ctx.fill();
            ctx.lineWidth=3; ctx.strokeStyle='#e0f0ff'; ctx.stroke();
            ctx.restore();
        }

        if (this.isInvincible) {
            ctx.globalAlpha=0.18; ctx.fillStyle='#7ec8e3';
            ctx.fillRect(this.x-5,this.y-5,this.w+10,this.h+10);
            ctx.globalAlpha=1.0; ctx.strokeStyle='#7ec8e3'; ctx.lineWidth=1.5;
            ctx.strokeRect(this.x-5,this.y-5,this.w+10,this.h+10);
        }
    }
}

// ── Projectile ───────────────────────────────────────────────

const ATTACKS_MIYAKO = {
    jab: {
        name: '개머리판 타격',
        damage: 5,  baseKb: 160, kbScaling: 25, angleDeg: -35,
        startup: 0.05, active: 0.12, endlag: 0.15,
        color: '#d0dce8', // 금속 개머리판 색
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-5 : -45), y: p.y - 5, w: 45, h: 50 })
    },
    ftilt: {
        name: '앞 개머리판 타격',
        damage: 10, baseKb: 280, kbScaling: 45, angleDeg: -35,
        startup: 0.08, active: 0.14, endlag: 0.20,
        color: '#b0bcc8',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-5 : -55), y: p.y - 10, w: 55, h: 55 })
    },
    utilt: {
        name: '개머리판 올려치기',
        damage: 9,  baseKb: 240, kbScaling: 40, angleDeg: -80,
        startup: 0.07, active: 0.12, endlag: 0.18,
        color: '#b0bcc8',
        hitbox: p => ({ x: p.x - 16, y: p.y - 50, w: p.w + 32, h: 55 })
    },
    dtilt: {
        name: '하단 찌르기',
        damage: 7,  baseKb: 200, kbScaling: 30, angleDeg: -20, // 살짝 낮게 찌름
        startup: 0.05, active: 0.10, endlag: 0.15,
        color: '#3498db',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -45), y: p.y + p.h - 15, w: 45, h: 15 })
    },
    dash: {
        name: 'M_슬라이딩',
        damage: 10, baseKb: 250, kbScaling: 40, angleDeg: -30, // 슬라이딩으로 퍼올림
        startup: 0.05, active: 0.20, endlag: 0.25,
        color: '#e74c3c',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -70), y: p.y + p.h - 20, w: 70, h: 20 })
    },
    fsmash: {
        name: 'M_앞스매시',
        damage: 16, baseKb: 380, kbScaling: 65, angleDeg: -30,
        startup: 0.15, active: 0.25, endlag: 0.30,
        color: '#e67e22',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -120), y: p.y + 10, w: 120, h: 40 })
    },
    usmash: {
        name: 'M_위스매시',
        damage: 15, baseKb: 400, kbScaling: 60, angleDeg: -90,
        startup: 0.12, active: 0.15, endlag: 0.35,
        color: '#d35400',
        hitbox: p => ({ x: p.x - 20, y: p.y - 70, w: p.w + 40, h: 70 })
    },
    dsmash: {
        name: 'M_아래스매시',
        damage: 13, baseKb: 350, kbScaling: 55, angleDeg: -40,
        startup: 0.10, active: 0.30, endlag: 0.35,
        color: '#c0392b',
        hitbox: p => {
            const d = p.attackData;
            const prog = p.attackPhaseTime / d.active;
            // 전반부(앞쪽 타격), 후반부(뒤쪽 타격)
            if (prog < 0.5) {
                return { x: p.x + (p.facing===1 ? p.w : -60), y: p.y + p.h - 30, w: 60, h: 30 };
            } else {
                return { x: p.x + (p.facing===1 ? -60 : p.w), y: p.y + p.h - 30, w: 60, h: 30 };
            }
        }
    },
    nair: {
        name: '공중 구르기',
        damage: 8,  baseKb: 200, kbScaling: 35, angleDeg: -45,
        startup: 0.05, active: 0.15, endlag: 0.15,
        color: '#3498db',
        hitbox: p => ({ x: p.x - 18, y: p.y + p.h/4, w: p.w + 36, h: p.h/2 })
    },
    fair: {
        name: '공중 내려치기',
        startup: 0.08, active: 0.12, endlag: 0.20,
        color: '#e67e22',
        hitbox: p => {
            const prog = p.attackPhase === 'active' && p.attackData
                ? Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1) : 0;
            const ang = -Math.PI * 0.5 + Math.PI * prog; // -90도(위)에서 +90도(아래)로 호 궤적
            const tx = (p.x + p.w/2) + Math.cos(ang) * p.facing * 55;
            const ty = (p.y + p.h/2 - 10) + Math.sin(ang) * 55;
            const isStamp = prog < 0.45;
            return { x: tx - 35, y: ty - 10, w: 70, h: 22,
                damage: isStamp ? 13 : 9,
                baseKb: isStamp ? 250 : 200,
                kbScaling: isStamp ? 50 : 30,
                angleDeg: isStamp ? 80 : -45 };
        }
    },
    bair: {
        name: '공중 올려치기',
        startup: 0.07, active: 0.11, endlag: 0.18,
        color: '#9b59b6',
        hitbox: p => {
            const prog = p.attackPhase === 'active' && p.attackData
                ? Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1) : 0;
            const ang = Math.PI * 0.6 - Math.PI * 0.9 * prog; // 뒤 아래에서 뒤 위로 호 궤적
            const tx = (p.x + p.w/2) - Math.cos(ang) * p.facing * 55;
            const ty = (p.y + p.h/2) + Math.sin(ang) * 55;
            const isSweet = prog > 0.55;
            return { x: tx - 35, y: ty - 10, w: 70, h: 22,
                damage: isSweet ? 12 : 8,
                baseKb: isSweet ? 250 : 200,
                kbScaling: isSweet ? 45 : 35,
                angleDeg: isSweet ? -90 : -135 };
        }
    },
    uair: {
        name: '상단 찌르기',
        damage: 10, baseKb: 280, kbScaling: 40, angleDeg: -90,
        startup: 0.05, active: 0.15, endlag: 0.15,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x - 5, y: p.y - 65, w: p.w + 10, h: 22 }) // 가로 넓고 세로 짧게
    },
    dair: {
        name: '하단 휩쓸기',
        startup: 0.08, active: 0.12, endlag: 0.20,
        color: '#c0392b',
        hitbox: p => {
            const prog = p.attackPhase === 'active' && p.attackData
                ? Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1) : 0;
            const ang = -Math.PI * 0.1 + Math.PI * 0.8 * prog; // 앞에서 뒤로 아래를 휩씀
            const tx = (p.x + p.w/2) + Math.cos(ang) * p.facing * 50;
            const ty = (p.y + p.h - 5) + Math.sin(ang) * 50;
            return { x: tx - 35, y: ty - 10, w: 70, h: 22,
                damage: 10, baseKb: 220, kbScaling: 40, angleDeg: -35 };
        }
    },
    neutralB: {
        name: '사격',
        damage: 2, baseKb: 80, kbScaling: 0, angleDeg: -80,
        startup: 0.10, active: 0.15, endlag: 0.20,
        color: '#f1c40f',
        hitbox: p => null // 투사체로 타격
    },
    sideB: {
        name: 'M_로봇소환',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.2, active: 0.1, endlag: 0.5,
        color: '#7f8c8d',
        hitbox: p => null // 로봇 객체가 직접 타격
    },
    upB: {
        name: 'M_드론상승',
        damage: 5, baseKb: 100, kbScaling: 10, angleDeg: -90,
        startup: 0.1, active: 1.7, endlag: 0.5,
        color: '#3498db',
        hitbox: p => ({ x: p.x + p.w/2 - 25, y: p.y - 30, w: 50, h: 40 }) // 프로펠러 타격판정
    },
    downB: {
        name: '재장전',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.1, active: 0.3, endlag: 0.3,
        color: '#95a5a6'
    },
    grab: {
        name: '잡기',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.10, active: 0.10, endlag: 0.30,
        color: '#95a5a6',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -55), y: p.y + 5, w: 55, h: 30 })
    },
    pummel: {
        name: '잡기 타격',
        damage: 2, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.05, active: 0.05, endlag: 0.15,
        color: '#7f8c8d',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -30), y: p.y + 10, w: 30, h: 20 })
    },
    fthrow: {
        name: '앞 던지기',
        damage: 8, baseKb: 300, kbScaling: 40, angleDeg: -45,
        startup: 0.1, active: 0.1, endlag: 0.3, color: '#e67e22',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -40), y: p.y + 10, w: 40, h: 30 })
    },
    bthrow: {
        name: '뒤 던지기',
        damage: 10, baseKb: 350, kbScaling: 50, angleDeg: -135,
        startup: 0.8, active: 0.1, endlag: 0.3, color: '#e67e22',
        hitbox: p => ({ x: p.x - 40, y: p.y - 10, w: p.w + 80, h: p.h + 20 })
    },
    uthrow: {
        name: '위 던지기',
        damage: 7, baseKb: 320, kbScaling: 45, angleDeg: -90,
        startup: 0.1, active: 0.1, endlag: 0.3, color: '#e67e22',
        hitbox: p => ({ x: p.x - 10, y: p.y - 30, w: p.w + 20, h: 40 })
    },
    dthrow: {
        name: '아래 던지기',
        damage: 6, baseKb: 250, kbScaling: 35, angleDeg: -60,
        startup: 0.1, active: 0.1, endlag: 0.3, color: '#e67e22',
        hitbox: p => ({ x: p.x, y: p.y + p.h - 10, w: p.w, h: 20 })
    }
};

class Player {
    constructor(x, y, color, isP1) {
        Object.defineProperty(this, 'cx', { get: function() { return this.x + this.w/2; } });
        Object.defineProperty(this, 'cy', { get: function() { return this.y + this.h/2; } });
        this.x = x; this.y = y;
        this.w = 38; this.h = 42;
        this.color = color;
        this.isP1 = isP1;
        this.stocks = 3; 

        this.vx = 0; this.vy = 0;

        this.walkSpeed  = 320; this.runSpeed   = 620;
        this.friction   = 1400;
        this.walkAccel  = 1800; this.runAccel   = 2800;
        this.isRunning  = false;
        this.dashTimer  = 0; 
        this.rarTimer   = 0; 

        this.jumpVel      = -620;
        this.maxFall      = 850;
        this.fastFall     = 1300;
        this.kbDecay      = 850;

        this.maxJumps  = 2; this.jumpsLeft = 2;

        this.damagePct = 0;
        this.weight    = 100;
        this.isOnFloor = false;
        this.facing    = 1;

        this.state      = 'normal';
        this.stateTimer = 0;

        this.shieldHp = 100;
        this.shieldMax = 100;
        this.parryTimer = 0;

        this.dodgeStale = 0; 

        this.ledgeDropTimer = 0;
        this.ledgeGrabDir = 1;

        this.airDodgeUsed          = false; 
        this.airDodgeTimer         = 0;     
        this.isDirectionalAirDodge = false; 

        this.grabTarget = null;
        this.grabbedBy = null;
        this.grabTimer = 0;
        this.grabEscapeCharge = 0; // ?? ? ??(0~1)

        this.isAttacking     = false;
        this.attackData      = null;
        this.attackPhase     = null; 
        this.attackPhaseTime = 0;
        this.activeHitbox    = null; 
        this.hitLanded       = false;
        this.hitTargets      = new Set();
        this.attackNameTimer = 0;
        this.attackNameStr   = '';
        
        this.isChargingSmash = false;
        this.smashChargeTimer = 0;
        this.smashKey        = null;
        this.chargeMult      = 1.0;

        // ??B) ?
        this.fluddCharge      = 0;    // 0 ~ 2.0
        this.isChargingFludd  = false;
        this.fluddAngle       = 0;    //   (?? ??-30 ~ ?=+30)
        this.fluddSpawnTimer  = 0;    // 연속 발사 타이머
        this.fluddCapturedCharge = 0; // 발사 순간의 차징량 저장용

        // ?? ?
        this.spinAngle = 0; this.spinSpeed = 0;

        // 
        this.isInvincible    = false;
        this.invincibleTimer = 0;
        this.cooldownReadyFlash = 0;
        this.invincibleBlink = 0;

        // 혼란 (좌우 조작 반전)
        this.confusionTimer  = 0;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }
    get canBeHit() { return !this.isInvincible; }

    setInvincible(t = 0.5) { this.isInvincible = true; this.invincibleTimer = t; this.invincibleBlink = 0; }

    // ??   ?????????????????????????????????????????????
    determineAttack() {
        const up   = keys['ArrowUp'];
        const down = keys['ArrowDown'];
        const fwd  = (this.facing === 1 && keys['ArrowRight']) || (this.facing === -1 && keys['ArrowLeft']);
        const bwd  = (this.facing === 1 && keys['ArrowLeft'])  || (this.facing === -1 && keys['ArrowRight']);

        if (!this.isOnFloor) {
            // ?
                if (up)   return 'uair';
            if (down) return 'dair';
            if (fwd)  return 'fair';
            if (bwd)  return 'bair';
            return 'nair';
        } else {
            // ?
            if (this.isRunning)           return 'dash';
            if (up)                       return 'utilt';
            if (down)                     return 'dtilt';
            if (Math.abs(this.vx) > 80)  return 'ftilt';
            return 'jab';
        }
    }

    determineSmash() {
        const up   = keys['ArrowUp'];
        const down = keys['ArrowDown'];
        if (up)   return 'usmash';
        if (down) return 'dsmash';
        return 'fsmash';
    }

    determineSpecial() {
        if (keys['ArrowUp']) return 'upB';
        if (keys['ArrowDown']) return 'downB';
        if (keys['ArrowLeft']) { this.facing = -1; return 'sideB'; }
        if (keys['ArrowRight']) { this.facing = 1; return 'sideB'; }
        return 'neutralB';
    }

    startSmashCharge(key) {
        this.isChargingSmash = true;
        this.smashChargeTimer = 0;
        this.smashKey = key;
        this.chargeMult = 1.0;
        this.vx = 0; // 발 고정
        this.isRunning = false;
    }

    // 캐릭터별 AI 스페셜 우선순위 테이블로 스페셜 선택
    // aiSpecialPriority = ['downB','neutralB','sideB'] ? (?B ?, ??? )
    // ?? ???40% / 30% / 20% / 10% 
    pickSpecialByPriority() {
        const list = this.aiSpecialPriority;
        if (!list || list.length === 0) return null;
        const weights = [0.40, 0.30, 0.20, 0.10];
        const r = Math.random();
        let cumul = 0;
        for (let i = 0; i < list.length; i++) {
            cumul += (weights[i] !== undefined ? weights[i] : 0.10);
            if (r < cumul) return list[i];
        }
        return list[list.length - 1];
    }

    startSpecial(key) {
        if (key === 'downB') {
            this.isChargingFludd    = true;
            this.fluddFireTimer     = 0;
            this.fluddAngle         = 0; //  
            this.fluddSpawnTimer    = 0;
            // fluddCharge는 초기화하지 않음 → 기존 차징량 이어서 모으기 가능
                this.startAttack('downB_charge');
            return;
        }
        
        if (key === 'upB') {
            this.vy = -850; // ? ? (??
            this.vx = this.facing * 350; // 궤적 전진
        } else if (key === 'sideB') {
            // 망토 방향 전환 기능: 입력한 방향으로 즉시 몸을 돌림
            if (keys['ArrowLeft']) this.facing = -1;
            else if (keys['ArrowRight']) this.facing = 1;
            
            if (!this.isOnFloor) this.vy = -100; // 공중 체공 효과
        }
        this.startAttack(key);

        if (!this.isP1 && key === 'upB') setAiDialogue('recover');
    }

    startAttack(key, chargeMult = 1.0) {
        const data = (this._attackTable && this._attackTable[key]) ? this._attackTable[key] : ATTACKS[key];
        if (!data) return;
        this._currentAttackKey = key;
        this.isAttacking     = true;
        this.attackData      = data;
        this.attackPhase     = 'startup';
        this.attackPhaseTime = 0;
        this.activeHitbox    = null;
        this.hitLanded       = false;
        this.hitTargets      = new Set();
        this.upBLastHitLanded = false; // 막타 방지용 플래그
                this.multiHitTimer   = 0; // 다단 히트 쿨타임 타이머
        this.attackNameStr   = data.name;
        this.attackNameTimer = 0.8;
        this.chargeMult      = chargeMult; // ??  ???        // ??? ?? ? (???)
        if (key === 'dash') {
            this.vx = this.facing * 850; // 기존 260에서 대폭 증가하여 쭉 미끄러짐
            this.isRunning = false;
        }

        // ? ???
                if (this === p1 && window.matchStats) {
            const isThrow = ['grab','pummel','fthrow','bthrow','uthrow','dthrow'].includes(key);
            const isSpecial = key.includes('B');
            
            if (!isSpecial && !isThrow) {
                window.matchStats.normalAttacks++;
            }
            if (isSpecial) {
                window.matchStats.specialsUsed++;
                if (false) {
                    window.matchStats.marioInvalidSpecialUsed = true;
                }
            }
        }
    }

    updateAttack(delta) {
        if (!this.isAttacking) return;
        const d = this.attackData;
        const prevPhase = this.attackPhase;
        this.attackPhaseTime += delta;

        if (this.attackPhaseTime < d.startup) {
            this.attackPhase  = 'startup';
            this.activeHitbox = null;
        } else if (this.attackPhaseTime < d.startup + d.active) {
            this.attackPhase  = 'active';
            if (d.hitbox) this.activeHitbox = d.hitbox(this);
        } else if (this.attackPhaseTime < d.startup + d.active + d.endlag) {
            this.attackPhase  = 'endlag';
            this.activeHitbox = null;
        } else {
            //  
            this.isAttacking  = false;
            this.attackData   = null;
            this.attackPhase  = null;
            this.activeHitbox = null;
            if (this._currentAttackKey === 'upB') this.enterSpecialFall();
            if (d.fluddReset) this.fluddCharge = 0;
            if (d.isGrabAttack) this.releaseGrab();
            return;
        }

        // ?? ? (????? ? 
        if (this._currentAttackKey && this._currentAttackKey === 'grab' && this.attackPhase === 'startup') {
            this.activeHitbox = d.hitbox(this);
            if (this.grabTarget) {
                const progress = this.attackPhaseTime / d.startup;
                const angle = progress * Math.PI * 2 * 3; // 3바퀴 회전
                const radius = 35;
                this.grabTarget.x = this.x + this.w / 2 - this.grabTarget.w / 2 + Math.cos(angle) * radius;
                this.grabTarget.y = this.y + this.h / 2 - this.grabTarget.h / 2 + Math.sin(angle) * radius;
            }
        }

        //    
        if (this.attackPhase === 'active') {
            // active 진입 첫 프레임
                if (prevPhase === 'startup') {
                if (this._currentAttackKey === 'neutralB' && this.constructor.name === 'Player') {
                    projectiles.push(new Projectile('fireball', this.x + (this.facing===1 ? this.w : -16), this.y, this.facing, this));
                }
                // ???active  ?? ? ???? ??+? ?
            if (this._currentAttackKey && this._currentAttackKey.includes('throw') && this.grabTarget) {
                    const angle = effectiveAngle(d.angleDeg, this.facing);
                    this.grabTarget.lastAttacker = this;
                    this.grabTarget.takeDamage(d.damage, d.baseKb, d.kbScaling, angle);
                }
            }
            
            // 예비 동작: 스매시나 강공격은 타격 반대 방향으로 살짝 몸을 젖힘
            if (this._currentAttackKey === 'downB_fire') {
                // ??    (-30 ~ +30??
                if (keys['ArrowUp'])   this.fluddAngle = Math.max(-30, this.fluddAngle - 90 * delta);
                if (keys['ArrowDown']) this.fluddAngle = Math.min(30, this.fluddAngle + 90 * delta);

                //  ????) ???
                this.fluddCapturedCharge = Math.max(0, this.fluddCapturedCharge - delta * 0.2); // 10초 쏘면 다 닳음

                // ? ??? (??????  ?
                const chargeLevel = Math.min(this.fluddCapturedCharge / 2.0, 1.0);
                
                // ?: ???300), ?=?1150)
                const speed = 300 + chargeLevel * 850;

                //   ?: ? ?? ? ?(????
                const pw = Math.min(100, Math.max(30, speed * delta * 3.5));
                const ph = 40 - chargeLevel * 25; // 두께: 40 ~ 15

                //  ?
                const rad = this.fluddAngle * Math.PI / 180;
                const pvx = this.facing * Math.cos(rad) * speed;
                const pvy = Math.sin(rad) * speed;

                const px = this.x + (this.facing === 1 ? this.w : -pw);
                const py = this.y + this.h / 2 - ph / 2;
                
                // ?(??: ?=(0.6?
                const plife = 0.15 + chargeLevel * 0.45;

                // y??  (?? ?????)
                const spreadY = (Math.random() - 0.5) * ph * 0.8;

                const p  = new Projectile('water', px, py + spreadY, this.facing, this);
                // ?????? ??????? y????
                p.w = pw; p.h = ph; p.vx = pvx; p.vy = pvy; p.maxLife = plife;
                projectiles.push(p);
            }
            // ? ? ?? 0.1????? ? ??  
            if (this._currentAttackKey === 'upB') {
                const isLastHit = this.attackPhaseTime >= d.startup + d.active - 0.05;
                if (isLastHit && !this.upBLastHitLanded) {
                    this.hitLanded = false; // 막타 씹힘 방지: 공격 무조건 활성화
                } else {
                    this.multiHitTimer -= delta;
                    if (this.multiHitTimer <= 0) {
                        this.hitLanded = false;
                        this.hitTargets.clear();
                        this.multiHitTimer = 0.1;
                    }
                }
            }
        }
    }

    // ?? ? ?????????????????????????????????????????????????
    // deferred: true???? ??? ? ?? ??(??????)
    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred = false) {
        if (!this.canBeHit) return { hit: false };

        this.isChargingFludd = false;
        if (this.isChargingSmash) this.isChargingSmash = false;

        let damageMultiplier = 1.0;
        if (this.lastAttacker && this.lastAttacker.damageMult) {
            damageMultiplier = this.lastAttacker.damageMult;
        }
        
        // 피드백 반영: 신체관극에 포박된 상태라면 피해량 0.8배 감소
        if (this.isImpaled) {
            damageMultiplier *= 0.8;
        }
        
        let defenseMultiplier = this.defenseMult !== undefined ? this.defenseMult : 1.0;
        const actualDamage = damage * damageMultiplier * defenseMultiplier;
        this.damagePct = Math.floor(this.damagePct + actualDamage);

        // ????? ?
        if (this.lastAttacker && typeof this.lastAttacker.onTargetHit === 'function') {
            this.lastAttacker.onTargetHit(this, actualDamage);
        }

        // ? 
        if (window.matchStats) {
            if (this === p1) {
                window.matchStats.totalDamageTaken += actualDamage;
            } else if (this.lastAttacker === p1) {
                window.matchStats.totalDamageDealt += actualDamage;
                if (window.matchStats.characterPlayed === 'bella') window.matchStats.bellaDamageDealt += actualDamage;
            }
        }
        
        let kbResistance = this.kbResist || 1.0;
        let totalKb = ((this.damagePct / 10.0) * kbScaling + baseKb) * (100.0 / this.weight);
        totalKb *= 0.9 * kbResistance;

        // 피드백 반영: 신체관극 포박 상태면 절대 날아가지 않음 (넉백 완전 면역)
        if (totalKb <= 0 || this.isSuperArmor || this.isImpaled) {
            // ? ??Pummel) ?????? ????? ?????
                return { hit: true, vx: 0, vy: 0 };
        }

        // ? ?  ??? ? ?
        this.releaseGrab();

        const rad = angleDeg * Math.PI / 180;
        const vx  = Math.cos(rad) * totalKb;
        const vy  = Math.sin(rad) * totalKb;

        // 치명타 판정 (isLethal) - 장외 구역이 넓어졌으므로 판정 기준도 널널하게 변경
                let isLethal = false;
        const maxDx = (vx * vx) / (2 * this.kbDecay) * Math.sign(vx);
        const finalX = this.x + maxDx;
        if (finalX < -550 || finalX > 1830) isLethal = true; 

        if (vy < 0) {
            const maxDy = (vy * vy) / (2 * 1800);
            const finalY = this.y - maxDy;
            if (finalY < -1150) isLethal = true; 
        } else if (vy > 1200 && (this.x < 150 || this.x > 1050)) {
            // ?? ??? ????? ?????? ????            isLethal = true; 
        }

        if (!this.isP1) {
            if (isLethal || totalKb > 250) setAiDialogue('hit_heavy');
            else if (Math.random() < 0.4) setAiDialogue('hit_light');
        }

        if (deferred) {
            // ??? ?? ??? ? ???? ?
            this.state      = 'hitstun';
            this.stateTimer = totalKb / 1486.0;
            this.spinSpeed  = (vx >= 0 ? 1 : -1) * 10;
            this.isOnFloor  = false;
            this.isRunning  = false;
            this.isAttacking = false;
            this.activeHitbox = null;
            this.vx = 0; this.vy = 0; // 역경직 중 완전 정지
            return { hit: true, vx, vy, isLethal };
        } else {
            this.vx        = vx;
            this.vy        = vy;
            this.state      = 'hitstun';
            this.stateTimer = totalKb / 1486.0;
            this.spinSpeed  = (this.vx >= 0 ? 1 : -1) * 10;
            this.isOnFloor  = false;
            this.isRunning  = false;
            this.isAttacking = false;
            this.activeHitbox = null;
            return { hit: true, vx, vy, isLethal };
        }
    }

    // ?? ? ? ?????????????????????????????????????????????
        enterDeadWaiting() {
        this.state = 'dead_waiting';
        this.activeHitbox = null;
        this.isOnFloor = false;
        this.vx = 0; this.vy = 0;
        this.deadTimer = 999;
    }
    enterNormal()  {
        this.state = 'normal'; this.stateTimer = 0;
        this.spinAngle = 0; this.spinSpeed = 0; this.isRunning = false;
        this.dashTimer = 0;
    }
    enterAerialRecovery() {
        this.state = 'aerial_recovery'; this.stateTimer = 0.15; // 0.15초 조작 불가 지연
                this.spinAngle = 0; this.spinSpeed = 0;
    }
    enterDown() {
        this.state = 'down'; this.stateTimer = 0.8;
        //   ????y ?  ? ????floorY?????        // ? ??????? ??? y?? ?? ?.
        // update()? isOnFloor????enterDown()??????????? .
        this.vx = 0; this.vy = 0; this.spinAngle = 0; this.spinSpeed = 0;
        this.isOnFloor = true;
    }
    releaseGrab() {
        if (this.grabTarget) {
            this.grabTarget.grabbedBy = null;
            if (this.grabTarget.state === 'grabbed') this.grabTarget.enterNormal();
            this.grabTarget = null;
        }
        if (this.grabbedBy) {
            this.grabbedBy.grabTarget = null;
            if (this.grabbedBy.state === 'grabbing') this.grabbedBy.enterNormal();
            this.grabbedBy = null;
        }
        if (this.state === 'grabbing' || this.state === 'grabbed') this.enterNormal();
    }
    enterRolling(dir) {
        this.state = 'rolling'; 
        const baseTime = 0.25;
        const totalTime = baseTime + (this.dodgeStale * 0.4); // 페널티로 전체 딜레이 증가
        this.stateTimer = totalTime;
        this.rollDir = dir; 
        this.facing = dir; 
        
        // ???? ??  (??0.25?
        this.setInvincible(0.25); 
        
        // ? (??120)?? ? ??? ?? ??
                this.rollSpeed = 120 / totalTime;
        
        this.dodgeStale = Math.min(1.0, this.dodgeStale + 0.4); // 페널티 누적
    }
    enterSpotDodge() {
        this.state = 'spot_dodge';
        const baseTime = 0.3;
        this.stateTimer = baseTime + (this.dodgeStale * 0.4); // 후딜만 증가
        this.vx = 0; this.vy = 0;
        this.setInvincible(0.2); // 무적 시간 고정
        this.dodgeStale = Math.min(1.0, this.dodgeStale + 0.3);
    }
    enterAirDodge() {
        const hasDir = keys['ArrowLeft'] || keys['ArrowRight'] || keys['ArrowUp'] || keys['ArrowDown'];
        this.airDodgeUsed = true;
        this.airDodgeTimer = 0;
        this.isDirectionalAirDodge = !!hasDir;

        const baseInvincible = 0.18;
        const invTime = Math.max(0.05, baseInvincible - this.dodgeStale * 0.10);
        const totalTime = invTime + 0.04 + this.dodgeStale * 0.20; // 후딜 더 감소
        this.stateTimer = totalTime;

        if (hasDir) {
            // 방향 공중 회피: 8방향 속도 부여
                const dx = (keys['ArrowRight'] ? 1 : 0) - (keys['ArrowLeft'] ? 1 : 0);
            const dy = (keys['ArrowDown']  ? 1 : 0) - (keys['ArrowUp']   ? 1 : 0);
            const len = Math.hypot(dx, dy) || 1;
            const speed = 450;
            this.vx = (dx / len) * speed;
            this.vy = (dy / len) * speed;
            if (dx !== 0) this.facing = dx;
        } else {
            // 중립 공중 회피: 낙하 속도만 리셋
            this.vy = 0;
        }

        this.setInvincible(invTime);
        this.dodgeStale = Math.min(1.0, this.dodgeStale + (hasDir ? 0.35 : 0.25));
        this.state = 'air_dodge';
    }
    updateAirDodge(delta) {
        // airDodgeTimer??update() ? ? (?? ?)
        this.airDodgeTimer += delta;
        //   ???  ???
    }
    enterSpecialFall() {
        this.state = 'special_fall'; this.stateTimer = 0;
        this.isAttacking = false;
    }

    enterTechAttack() {
        this.state = 'tech_attack'; this.stateTimer = 0.3;
        this.setInvincible(0.20);
        this.startAttack(this.facing === 1 ? 'ftilt' : 'ftilt');
    }
    enterShield() {
        this.state = 'shield';
        this.vx = 0; this.isRunning = false; this.isAttacking = false;
    }
    enterShieldBreak() {
        this.state = 'shield_break';
        this.stateTimer = 5.0; // 5초 기절
        this.vy = -300; // 살짝 위로 튕김
        this.vx = 0;
        this.isAttacking = false;
        this.setInvincible(0); // 무적 해제
    }
    onStateTimerEnd() {
        if (['rolling','tech_attack','down','shield_break','spot_dodge'].includes(this.state)) this.enterNormal();
        if (this.state === 'air_dodge') this.enterSpecialFall(); // 공중 회피 종료 → 행동 불가 낙하
    }

    respawn() {
        if (this.state === 'dead_waiting' || (typeof GAME_STATE !== 'undefined' && GAME_STATE === 'GAMEOVER')) return;
        if (!this.isP1) setAiDialogue('die');
        if (currentMode !== 'training') {
            this.stocks--;
            if (window.matchStats) {
                if (this === p1) {
                    window.matchStats.stocksLost++;
                    window.matchStats.diedInMatch = true;
                }
                else if (this.lastAttacker === p1) window.matchStats.stocksTaken++;
            }
        }
        if (this.stocks <= 0) {
            // ?Mob)? ???LittleBrother)  ??GAMEOVER ?  dead 
            if (this.isLittleBrother || (currentMode === '100man' && !this.isP1)) {
                this.state = 'dead_waiting'; this.deadTimer = 999;
                this.vx = 0; this.vy = 0;
                this.x = -9999; this.y = -9999; // 화면 밖으로 이동
                this.active = false;
                return;
            }
            if (finalDeath.active) {
                finalDeath.flash = 1.5; // 섬광 시간
            }
            GAME_STATE = 'GAMEOVER';
            WINNER = this.isP1 ? 'P2' : 'P1';
            
            if (typeof SaveManager !== 'undefined') {
                const winnerCharId = (WINNER === 'P1') ? selectedCharId : selectedCpuId;
                SaveManager.recordWin(winnerCharId, WINNER === 'P1');
                
                // 게임 오버 시 이번 판에서 누적한 리카르도 스택 기록
                if (window.matchStats && window.matchStats.ricardoStacks > 0) {
                    SaveManager.recordRicardoStacks(window.matchStats.ricardoStacks);
                }
                
                // 게임 오버 시 이번 판에서 쏜 미야코 총알 기록
                if (window.matchStats && window.matchStats.miyakoBullets > 0) {
                    SaveManager.recordMiyakoBullets(window.matchStats.miyakoBullets);
                }
                
                // 게임 오버 시 이번 판에서 사용한 벨라 옆 스페셜 기록
                if (window.matchStats && window.matchStats.bellaSideB > 0) {
                    SaveManager.recordBellaSideB(window.matchStats.bellaSideB);
                }
                
                // 게임 오버 시 이번 판에서 뇌횡으로 강기-신 상태에서 준 피해량 기록
                if (window.matchStats && window.matchStats.noehoengGanggiDamage > 0) {
                    SaveManager.recordNoehoengGanggiDamage(Math.floor(window.matchStats.noehoengGanggiDamage));
                }

                // 게임 오버 시 이번 판에서 발사한 쿠로코 드론 미사일 기록
                if (window.matchStats && window.matchStats.kurokoDroneMissiles > 0) {
                    SaveManager.recordKurokoDroneMissiles(window.matchStats.kurokoDroneMissiles);
                }

                // 게임 오버 시 네르 플레이 중 획득한 적 스톡 기록
                if (window.matchStats && window.matchStats.stocksTaken > 0 && selectedCharId === 'ner') {
                    SaveManager.recordNerStocksTaken(window.matchStats.stocksTaken);
                }

                if (window.matchStats) {
                    SaveManager.recordMatchStats(window.matchStats, WINNER === 'P1', currentMode === '1vs1');
                }
            }

            if (window.matchStats) {
                window.matchStats.matchWon = (WINNER === 'P1');
            }
            return;
        }

        // ? ?? ??
        deathLasers.push({ x: this.x, y: this.y, timer: 1.0, color: this.color });
        stockDisplayTimer = 1.0; // 화면 중앙 스톡 표시 타이머

        this.state = 'dead_waiting';
        this.deadTimer = 2.5;
        this.vx = 0; this.vy = 0; 
        this.isAttacking = false;
        this.setInvincible(2.5);
    }

    applyFriction(delta) {
        // 자이언트 스윙 (뒤 던지기) 특수 로직
        const currentFriction = this.isOnFloor ? this.friction : 100; //  ???100
        if (this.vx > 0) this.vx = Math.max(0, this.vx - currentFriction * delta);
        else if (this.vx < 0) this.vx = Math.min(0, this.vx + currentFriction * delta);
    }

    // 캐릭터별 AI 스페셜 우선순위 테이블로 스페셜 선택
    updateAI(delta, opponent) {
        if (this.isP1 || GAME_STATE !== 'PLAYING') return;

        const dx = opponent.x - this.x;
        const dy = opponent.y - this.y;
        const dist = Math.abs(dx);
        
        //  
        const dirX = dx > 0 ? 1 : -1;
        
        // 1. 복귀 (Recovery)
        const bz = currentStage.blastZones;
        const stage = currentStage.mainFloor;
        const isOffStage = this.x < stage.x || this.x > stage.x + stage.w;
        
        if (isOffStage || this.y > stage.y + 100) {
            // ? 
            if (!this.isOnFloor && ['normal', 'aerial_recovery'].includes(this.state)) {
                // ??? ??
                const recoverDir = this.x < stage.x + stage.w/2 ? 1 : -1;
                this.facing = recoverDir;
                this.vx += recoverDir * this.walkAccel * delta;
                this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));

                // ? ??
                if (this.vy > 0 && this.jumpsLeft > 0) {
                    this.vy = this.jumpVel; this.jumpsLeft--;
                } 
                // ? ??? ???????
                else if (this.vy > 0 && this.jumpsLeft === 0 && this.y > stage.y && !this.isAttacking) {
                    this.startSpecial('upB');
                    setAiDialogue('recover');
                }
            }
            return; // 복귀 중엔 다른 행동 안 함
                }
        
        // 2. 누운 상태(down)일 때 빠른 기상
        if (this.state === 'down') {
            //  ????
                if (Math.random() < 0.1) { // 프레임당 확률
                if (Math.random() < 0.5) this.enterNormal();
                else this.enterRolling(Math.random() < 0.5 ? 1 : -1);
            }
            return;
        }
        
        // 3. 피격 중이거나 행동 불가면 대기
                if (this.state !== 'normal') {
            this.applyFriction(delta);
            return;
        }
        
        // 4. 스매시 차징 중 로직
        if (this.isChargingSmash) {
            this.smashChargeTimer += delta;
            // 0.5???? ? (????)
            if (this.smashChargeTimer >= 0.5) {
                this.isChargingSmash = false;
                this.chargeMult = 1.0 + Math.min(this.smashChargeTimer, 1.0) * 0.4;
                this.startAttack(this.smashKey, this.chargeMult);
            }
            this.applyFriction(delta);
            return;
        }

        // 5. 공격 중이면 대기
                if (this.isChargingFludd) {
            this.fluddCharge = Math.min(2.0, this.fluddCharge + delta);
            if (this.fluddCharge >= 0.5 + Math.random() || Math.random() < 0.02) {
                this.fluddCapturedCharge = this.fluddCharge;
                this.fluddAngle = 0;
                this.fluddSpawnTimer = 0;
                this.isChargingFludd = false;
                this.isAttacking = false;
                this.startAttack('downB_fire');
            }
            this.applyFriction(delta);
            return;
        }

        if (this.isAttacking) {
            this.applyFriction(delta);
            return;
        }

        // ------------------
        // 실드 재생/감소
        // ------------------
        let isEscaping = false;
        // AI ??? ?? ? ? ??(dy > 40)
        if (!this.isOnFloor && dy > 40) {
            // ? CPU??2%,  ??20% ??? ?
            const escapeProb = this.isBoss ? 0.20 : 0.02;
            if (Math.random() < escapeProb) {
                isEscaping = true;
                // ?? ?????? (30% ?)
                if (this.isBoss && this.dodgeStale <= 0 && Math.random() < 0.3) {
                    this.enterAirDodge();
                    return;
                }
                // ?/ ? ????? ?? 
                else if (this.jumpsLeft > 0 && Math.random() < (this.isBoss ? 0.5 : 0.2)) {
                    this.vy = this.jumpVel;
                    this.jumpsLeft--;
                }
            }
        }

        if (isEscaping) {
            // ?? ?  ?? ?? ?? ?
            const escapeDir = dirX === 0 ? (Math.random() < 0.5 ? 1 : -1) : -dirX;
            this.facing = escapeDir;
            // ??????
            const escapeSpeed = this.isBoss ? 1200 : 600;
            this.vx += escapeDir * escapeSpeed * delta;
            this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
        } else if (dist > 120) {
            this.facing = dirX;
            this.isRunning = true;
            if (this.isOnFloor) {
                this.vx += dirX * this.runAccel * delta;
                this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
            } else {
                this.vx += dirX * 600 * delta; // 공중 이동
                this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));
            }
            
            //  ??? 
            if (dist > 300 && Math.random() < 0.005) setAiDialogue('idle');
            
            // ?? ? ??? ????
            if (this.isOnFloor && (dy < -100 || Math.random() < 0.015)) {
                this.vy = this.jumpVel; this.jumpsLeft--; this.isOnFloor = false;
            }
        } else {
            //  ? ? 
            this.isRunning = false;
            this.applyFriction(delta);
            
            // ?? ? ??? 
            if (dy < -60 && this.isOnFloor && Math.random() < 0.1) {
                this.vy = this.jumpVel; this.jumpsLeft--; this.isOnFloor = false;
            }

            // 너무 잦은 공격 방지 (단순 확률 기반)
            if (Math.random() < 0.08) { // 공격 확률 약간 증가
                this.facing = dirX;
                const r = Math.random();
                
                if (!this.isOnFloor) {
                    //  
                    if (dy < -50) {
                        this.startAttack('uair');
                    } else if (dy > 50) {
                        // ???? ???????????dair??? ? ??
                const escapeChoice = Math.random();
                        if (escapeChoice < 0.3) {
                            this.startAttack('nair'); //   ? ?
                } else if (escapeChoice < 0.6) {
                            // ?? ? ? ? ? ??
                this.facing = dirX === 0 ? (Math.random() < 0.5 ? 1 : -1) : -dirX;
                            this.vx += this.facing * 300; 
                            this.startAttack('fair');
                        } else if (escapeChoice < 0.8 && this.dodgeStale <= 0) {
                            //  ??? ?
                            this.enterAirDodge();
                        } else {
                            this.startAttack('dair'); //  ?
                        }
                    } else if (r < 0.5) {
                        this.startAttack('fair');
                    } else {
                        this.startAttack('nair');
                    }
                } else {
                    // ?? ???
                if (r < 0.05) {
                        this.enterShield();
                    } else if (r < 0.15) {
                        this.startAttack('grab');
                    } else if (dy < -80 && r < 0.25) {
                        this.startSmashCharge('usmash');
                        this.smashChargeTimer = 1.0;
                    } else if (r < 0.55) {
                        // ???? - ?? ? ?? ?, ???
                        const special = this.pickSpecialByPriority();
                        if (special) {
                            this.startSpecial(special);
                        } else {
                            // ?????? ? ??  ?
                            const sp = ['sideB','neutralB','downB'];
                            this.startSpecial(sp[Math.floor(Math.random() * sp.length)]);
                        }
                    } else if (r < 0.7) {
                        this.smashChargeTimer = 0; // 풀차지 버그 방지
                        this.startAttack('fsmash');
                    } else if (r < 0.85) {
                        this.startAttack('ftilt');
                    } else {
                        this.startAttack('jab');
                    }
                }
            } else if (Math.random() < 0.005) {
                //  ? ??????? ???                setAiDialogue('idle');
            }
        }
    }

    // ?? ?? ??????????????????????????????????????????????
    update(delta) {
        if (this.state === 'dead_waiting') {
            this.deadTimer -= delta;
            if (this.deadTimer <= 0) {
                this.state = 'respawn_platform';
                this.platformTimer = 4.0;
                this.x = this.isP1 ? 600 - 100 : 600 + 100;
                this.y = 200;
                this.vx = 0; this.vy = 0;
                this.damagePct = 0;
                this.setInvincible(4.0);
            }
            return; // 죽어있는 동안 행동/물리 정지
        }

        if (this.state === 'respawn_platform') {
            this.vx = 0; this.vy = 0; //  
            this.platformTimer -= delta;

            const isMoving = this.isP1 && (justPressed['ArrowLeft'] || justPressed['ArrowRight'] || justPressed['ArrowDown']);
            const aiMoving = !this.isP1 && (Math.random() < 0.015); // AI 무작위 낙하

            if (this.platformTimer <= 0 || isMoving || aiMoving) {
                this.enterNormal();
                this.setInvincible(2.0); // ? ? ??? 2?
            }
            return;
        }
        // 신체관극(downB) 포박 상태 강제 제어 (우선순위 매우 높음)
        if (this.isImpaled) {
            this.impaleTimer -= delta;
            this.vx = 0;
            this.vy = 0;
            this.x = this.impaleX;
            this.y = this.impaleY;
            this.state = 'grabbed'; // 강제 속박 상태 유지
            this.activeHitbox = null;
            
            if (this.impaleTimer <= 0) {
                this.isImpaled = false;
                this.state = 'idle'; // 풀려남
            } else {
                // 무적 타이머만 감소시키고 업데이트 건너뜀
                if (this.invincibleTimer > 0) this.invincibleTimer -= delta;
                return;
            }
        }

        // ?? ? ????? ? 
        if (this.damagePct >= 100 && Math.random() < (this.damagePct - 50) / 500) {
            darkSmokes.push({
                x: this.x + Math.random() * this.w,
                y: this.y + Math.random() * this.h,
                vx: (Math.random() - 0.5) * 50,
                vy: -50 - Math.random() * 50,
                life: 0.5 + Math.random() * 0.5,
                maxLife: 1.0,
                size: 10 + Math.random() * 15,
                isUI: false
            });
        }

        // 혼란(조작 반전) 처리
        const confused = this.confusionTimer > 0;
        if (confused) {
            this.confusionTimer -= delta;
            const temp = keys['ArrowLeft']; keys['ArrowLeft'] = keys['ArrowRight']; keys['ArrowRight'] = temp;
            const tempJ = justPressed['ArrowLeft']; justPressed['ArrowLeft'] = justPressed['ArrowRight']; justPressed['ArrowRight'] = tempJ;
        }

        dtLeft.check(); dtRight.check();

        // ?? FLUDD   (?? ) ??
        if (this.isP1) {
            if (this.isChargingFludd) {
                const cancelByMove = justPressed['ArrowLeft'] || justPressed['ArrowRight'] || justPressed['ArrowUp'] || justPressed['Space'];
                if (cancelByMove) {
                    // 이동/점프/구르기 → 차징량 보존하고 중단
                    this.isChargingFludd = false;
                    this.isAttacking = false;
                    // fluddCharge는 초기화하지 않음 → 기존 차징량 이어서 모으기 가능
                } else if (!keys['KeyC']) {
                    // C키를 떼는 순간 → 차징량 기억한 뒤 발사
                    this.fluddCapturedCharge = this.fluddCharge; // 발사 순간의 차징량 처장
                    this.fluddAngle      = 0;
                    this.fluddSpawnTimer = 0;
                    this.isChargingFludd = false;
                    this.isAttacking     = false;
                    this.startAttack('downB_fire');
                } else {
                    // C키를 떼는 순간 → 차징량 기억한 뒤 발사
                    this.fluddCharge = Math.min(2.0, this.fluddCharge + delta);
                    if (this.isOnFloor) this.vx = 0; // 땅에서는 발 고정
                }
            }

            // ??????
            if (this.fluddFireTimer > 0) this.fluddFireTimer -= delta;
        }

        // ? ???? ?
        if (this.dodgeStale > 0) {
            this.dodgeStale = Math.max(0, this.dodgeStale - 0.1 * delta);
        }

        //  ??
        if (this.isInvincible) {
            this.invincibleTimer -= delta; this.invincibleBlink += delta;
            if (this.invincibleTimer <= 0) { this.isInvincible = false; this.invincibleTimer = 0; }
        }
        if (this.cooldownReadyFlash > 0) this.cooldownReadyFlash -= delta;

        //  ? ? ??
        if (this.attackNameTimer > 0) this.attackNameTimer -= delta;

        if (this.ledgeDropTimer > 0) this.ledgeDropTimer -= delta;

        // ? ??
        if (this.stateTimer > 0) { this.stateTimer -= delta; if (this.stateTimer <= 0) this.onStateTimerEnd(); }
        if (this.parryTimer > 0) this.parryTimer -= delta;

        //  (????down ?)
        if (!['rolling','spot_dodge','down'].includes(this.state)) {
            if (!this.isOnFloor) {
                this.vy += GRAVITY * delta;

                // ????(  ?? ????? ??,   )
                const canFastFall = this.isP1 && !['hitstun','grabbed','air_dodge','ledge_hang'].includes(this.state) && !this.isFreeFlight;
                if (canFastFall && justPressed['ArrowDown'] && this.vy >= -400) {
                    this.isFastFalling = true;
                    this.vy = this.fastFall;
                }

                // 자이언트 스윙 (뒤 던지기) 특수 로직
                if (this.isFastFalling) {
                    if (this.vy < this.fastFall) this.vy = this.fastFall;
                } else {
                    // hitstun? ??? (??)
                    if (this.vy > this.maxFall && this.state !== 'hitstun') this.vy = this.maxFall;
                }
            } else {
                this.jumpsLeft = this.maxJumps;
                if (this.droneUsed !== undefined) this.droneUsed = false; // 드론 사용 리셋
                this.isFastFalling = false; // 낙하 시 초기화
                }
        }

        // ? ? ?
        if (!this.isOnFloor && this.state !== 'ledge_hang' && this.ledgeDropTimer <= 0
            && this.vy > -100 // 하강 중이거나 정점 근처일 때
                && !['hitstun', 'grabbed', 'shield_break', 'grabbing'].includes(this.state)) {
            
            const mf = currentStage.mainFloor;
            const cx = this.x + this.w/2;
            
            // ?????? ? ?? y (??) ? ? ??? ?
            const validY = this.y > mf.y - 10 && this.y < mf.y + 40;
            const grabDistX = 25; // 판정 박스 축소

            if (validY) {
                //  ? (x: mf.x) - ? ?????vx < -50)??? ?
                if (Math.abs(cx - mf.x) < grabDistX && this.vx >= -50) {
                    this.enterLedgeHang(1, mf.x, mf.y);
                }
                // ? ? (x: mf.x + mf.w) - ? ?????vx > 50)??? ?
                else if (Math.abs(cx - (mf.x + mf.w)) < grabDistX && this.vx <= 50) {
                    this.enterLedgeHang(-1, mf.x + mf.w, mf.y);
                }
            }
        }

        // 자이언트 스윙 (뒤 던지기) 특수 로직
        this.updateAttack(delta);
        
        if (this.sideBCooldownTimer > 0) {
            this.sideBCooldownTimer -= delta;
            if (this.sideBCooldownTimer <= 0) {
                this.sideBCooldownTimer = 0;
                this.hitFlashTimer = 0.1;
            }
        }

        // 실드 재생/감소
        if (this.state !== 'shield') {
            this.shieldHp = Math.min(this.shieldMax, this.shieldHp + 10 * delta);
        } else {
            this.shieldHp -= 20 * delta;
            if (this.shieldHp <= 0) {
                this.shieldHp = 0;
                this.enterShieldBreak();
            }
        }

        //  ? ? ? ( + A?? 1???)
        if (this.isP1 && !this.isOnFloor && justPressed['KeyA']
            && !this.airDodgeUsed
            && !['hitstun','grabbed','grabbing','air_dodge'].includes(this.state)) {
            this.enterAirDodge();
        }

        // special_fall ?airDodgeTimer ?
        if (this.state === 'special_fall') {
            this.airDodgeTimer += delta;
        }

        // ??
        switch (this.state) {
            case 'normal':          this.updateNormal(delta);         break;
            case 'hitstun':         this.updateHitstun(delta);        break;
            case 'aerial_recovery': this.updateAerialRecovery(delta); break;
            case 'down':            this.updateDown(delta);           break;
            case 'rolling':         this.updateRolling(delta);        break;
            case 'tech_attack':     this.updateTechAttack(delta);     break;
            case 'special_fall':    this.updateSpecialFall(delta);    break;
            case 'shield':          this.updateShield(delta);         break;
            case 'shield_break':    this.updateShieldBreak(delta);    break;
            case 'spot_dodge':      this.updateSpotDodge(delta);      break;
            case 'grabbing':        this.updateGrabbing(delta);       break;
            case 'grabbed':         this.updateGrabbed(delta);        break;
            case 'air_dodge':       this.updateAirDodge(delta);       break;
            case 'ledge_hang':      this.updateLedgeHang(delta);      break;
        }

        // ?
        this.x += this.vx * delta;
        this.y += this.vy * delta;

        // /?  (???  AABB)
        this.isOnFloor = false;
        const mf = currentStage.mainFloor;
        const prevX = this.x - this.vx * delta;
        const prevY = this.y - this.vy * delta;

        // 발사 중 차징량(수위) 시각적 감소
        // ????? 220 ? ????  ?? ? 60???? ?? ??? ??
                const blockH = currentStage.isHardPlatform ? mf.h : 60;

        // Soft Platform (???????  ?
        this.ridingPlatform = null;
        if (currentStage.platforms && this.vy >= 0 && !justPressed['ArrowDown'] && !keys['ArrowDown']) {
            for (const pf of currentStage.platforms) {
                // 예비 동작: 스매시나 강공격은 타격 반대 방향으로 살짝 몸을 젖힘
                const crossedSoft = (prevY + this.h <= pf.y + 10) && (this.y + this.h >= pf.y);
                if (crossedSoft && 
                    this.x + this.w > pf.x && this.x < pf.x + pf.w) {
                    
                    this.y = pf.y - this.h;
                    this.vy = 0;
                    this.isOnFloor = true;
                    this.ridingPlatform = pf;
                    
                    if (this.state === 'air_dodge') {
                        if (this.isDirectionalAirDodge) {
                            const rollDir = this.vx !== 0 ? Math.sign(this.vx) : this.facing;
                            this.enterRolling(rollDir);
                        } else this.enterDown();
                    } else if (['hitstun','aerial_recovery'].includes(this.state)) {
                        this.enterDown();
                    } else if (this.state === 'special_fall') {
                        this.enterDown();
                    }
                    this.airDodgeUsed = false;
                    this.airDodgeTimer = 0;
                    this.isDirectionalAirDodge = false;
                    break;
                }
            }
        }
        
        // ??????? ?) ?
        if (this.ridingPlatform && this.state !== 'hitstun') {
            this.x += (this.ridingPlatform.vx || 0) * delta;
        }

        // this.y + this.h >= mf.y ??(? ??  ???)
        const crossedMain = (prevY + this.h <= mf.y) && (this.y + this.h >= mf.y);
        if (this.x + this.w > mf.x && this.x < mf.x + mf.w &&
            (crossedMain || (this.y + this.h >= mf.y && this.y < mf.y + blockH))) {
            
            // 자이언트 스윙 (뒤 던지기) 특수 로직
            const fromTop = prevY + this.h <= mf.y;
            const fromBottom = prevY >= mf.y + blockH;
            const fromLeft = prevX + this.w <= mf.x;
            const fromRight = prevX >= mf.x + mf.w;

            if (fromTop) {
                // 혼란 (좌우 조작 반전)
                if (this.state === 'hitstun' && this.vy > 800) {
                    this.y = mf.y - this.h;
                    this.vy = -this.vy * 0.8; 
                    this.isOnFloor = false;
                } else {
                    this.y = mf.y - this.h; 
                    this.vy = 0; 
                    this.isOnFloor = true;
                    if (this.state === 'air_dodge') {
                        if (this.isDirectionalAirDodge) {
                            const rollDir = this.vx !== 0 ? Math.sign(this.vx) : this.facing;
                            this.enterRolling(rollDir);
                        } else this.enterDown();
                    } else if (['hitstun','aerial_recovery'].includes(this.state)) {
                        this.enterDown();
                    } else if (this.state === 'special_fall') {
                        this.enterDown();
                    }
                    this.airDodgeUsed = false;
                    this.airDodgeTimer = 0;
                    this.isDirectionalAirDodge = false;
                }
            } else if (fromBottom) {
                // 아래에서 위로 올라오다 머리 박음 (뚫고 올라오기 방지)
                this.y = mf.y + blockH;
                if (this.vy < 0) this.vy = Math.max(0, this.vy);
            } else if (fromLeft) {
                // ?  ?
                this.x = mf.x - this.w;
                this.vx = 0;
            } else if (fromRight) {
                // ?? ?
                this.x = mf.x + mf.w;
                this.vx = 0;
            } else {
                // ── 지상 약공격 (주먹 연타) ──
                this.y = mf.y - this.h;
                this.isOnFloor = true;
                this.vy = 0;
            }
        }

        // ? ? (? ?
        const bz = currentStage.blastZones;
        if (this.y > bz.bottom || this.y < bz.top || this.x < bz.left || this.x > bz.right) {
            this.respawn();
        }

        // 혼란(조작 반전) 처리
        if (confused) {
            const temp = keys['ArrowLeft']; keys['ArrowLeft'] = keys['ArrowRight']; keys['ArrowRight'] = temp;
            const tempJ = justPressed['ArrowLeft']; justPressed['ArrowLeft'] = justPressed['ArrowRight']; justPressed['ArrowRight'] = tempJ;
        }
    }

    // ?? ? ? ??????????????????????????????????????????????
    enterLedgeHang(dir, ledgeX, ledgeY) {
        this.state = 'ledge_hang';
        this.ledgeGrabDir = dir;
        this.facing = dir; // 절벽 바라보기 (자동 방향전환)
        this.vx = 0; this.vy = 0;
        this.x = dir === 1 ? ledgeX - this.w : ledgeX;
        this.y = ledgeY - 10;
        this.setInvincible(1.0); // 1초 무적
        this.jumpsLeft = this.maxJumps;
        this.isFastFalling = false;
        this.isAttacking = false;
        if (this.isP1) {
            this.attackNameStr = '';
            this.attackNameTimer = 0.5;
        }
    }

    updateLedgeHang(delta) {
        this.vx = 0; this.vy = 0; //  
        if (this.isP1) {
            if (justPressed['ArrowUp']) {
                this.enterLedgeGetup();
            } else if (justPressed['Space']) {
                this.enterLedgeJump();
            } else if (justPressed['KeyZ']) {
                this.enterLedgeAttack();
            } else if (justPressed['ShiftLeft'] || justPressed['ShiftRight']) {
                this.enterLedgeRoll();
            } else if (justPressed['ArrowDown'] || (this.ledgeGrabDir === 1 && justPressed['ArrowLeft']) || (this.ledgeGrabDir === -1 && justPressed['ArrowRight'])) {
                this.enterLedgeDrop();
            }
        } else {
            // AI 절벽 로직
            if (Math.random() < 0.05) { // 프레임당 확률로 약간 대기 후 행동
                const r = Math.random();
                if (r < 0.3) this.enterLedgeGetup();
                else if (r < 0.6) this.enterLedgeJump();
                else if (r < 0.8) this.enterLedgeAttack();
                else this.enterLedgeRoll();
            }
        }
    }

    enterLedgeGetup() {
        this.state = 'rolling'; 
        this.stateTimer = 0.5;
        this.rollDir = this.ledgeGrabDir;
        this.rollSpeed = 200; 
        this.y = currentStage.mainFloor.y - this.h;
        this.setInvincible(0.20);
    }

    enterLedgeJump() {
        this.state = 'normal';
        this.y = currentStage.mainFloor.y - this.h;
        this.vy = this.jumpVel;
        this.setInvincible(0);
        this.jumpsLeft--;
    }

    enterLedgeAttack() {
        this.state = 'normal';
        this.y = currentStage.mainFloor.y - this.h;
        this.x += this.ledgeGrabDir * 20;
        this.setInvincible(0.2);
        this.startAttack('ftilt'); // 기상 공격 대용
                }

    enterLedgeRoll() {
        this.state = 'rolling';
        this.stateTimer = 0.8;
        this.rollDir = this.ledgeGrabDir;
        this.rollSpeed = 400; // 길게 뒤잡기
                this.y = currentStage.mainFloor.y - this.h;
        this.setInvincible(0.8);
    }

    enterLedgeDrop() {
        this.state = 'normal';
        this.ledgeDropTimer = 0.5;
        this.setInvincible(0);
        this.x -= this.ledgeGrabDir * 5; // 살짝 떼어냄
                }

    // ?? ?? ???????????????????????????????????????????

    updateNormal(delta) {
        if (!this.isP1) { 
            // AI??updateAI? ????? ???????
            return; 
        }

        // FLUDD  ?? ?  (update()  ? ??
        if (this.isChargingFludd) {
            this.applyFriction(delta);
            return;
        }

        // 스매시 차지 유지 (X키 누른 동안)
        if (this.isChargingSmash) {
            this.smashChargeTimer += delta;
            
            let maxTime = this.smashMaxChargeTime || 2.0;
            let maxMult = this.smashMaxChargeMult || 1.4;
            // 시간에 비례해 최대치까지 데미지/크기 뻥튀기
            let chargeRatio = Math.min(this.smashChargeTimer / maxTime, 1.0);
            this.chargeMult = 1.0 + chargeRatio * (maxMult - 1.0);
            
            // 방향 전환 가능
            if (justPressed['ArrowLeft']) this.facing = -1;
            if (justPressed['ArrowRight']) this.facing = 1;

            let holdKey = 'KeyX'; // 기본은 스매시 키
            if (this.smashKey && this.smashKey.includes('B')) {
                holdKey = 'KeyC'; // B(특수기) 계열 차징 기술은 특수기 키 유지 확인
            }

            if (!keys[holdKey] || this.smashChargeTimer >= maxTime) {
                this.isChargingSmash = false;
                this.smashMaxChargeTime = 2.0; // 복구
                this.smashMaxChargeMult = 1.4; // 복구
                this.startAttack(this.smashKey, this.chargeMult);
            }
            this.applyFriction(delta);
            return; // 복귀 중엔 다른 행동 안 함
        }

        // ??? 
        if (this.isOnFloor) {
            if (dtLeft.fired || dtRight.fired) {
                this.isRunning = true;
                this.dashTimer = 0.3; // 0.3초 초기 대시 윈도우
                }
        }

        // 공격 입력 (endlag 중엔 불가)
        if (this.isOnFloor && keys['KeyA'] && !this.isAttacking && !this.isChargingSmash && !this.isChargingFludd) {
            this.enterShield();
            return;
        } else if (this.isOnFloor && justPressed['KeyF'] && !this.isAttacking) {
            this.startAttack('grab');
        } else if (this.isOnFloor && justPressed['KeyX'] && !this.isAttacking) {
            this.startSmashCharge(this.determineSmash());
        } else if (justPressed['KeyC'] && !this.isAttacking) {
            this.startSpecial(this.determineSpecial());
        } else if (justPressed['KeyZ'] && !this.isAttacking) {
            const key = this.determineAttack();
            this.startAttack(key);
        }

        //  ?? ? (endlag ??? startup/active ??)
        const lockMovement = this.isAttacking && (this.attackPhase === 'startup' || this.attackPhase === 'active');

        // ? (  ?,   ??)
        const jumpPressed = justPressed['Space'] || justPressed['ShiftLeft'] || justPressed['ShiftRight'];
        if (!this.isAttacking && !this.controlledRobot && jumpPressed && this.jumpsLeft > 0) {
            if (this.isOnFloor) this.rarTimer = 0.15; // ?? ??RAR ????
            this.vy = this.jumpVel; this.jumpsLeft--; this.isOnFloor = false;
            this.isFastFalling = false;
        }

        //      
        if (this.dashTimer > 0) this.dashTimer -= delta;
        if (this.rarTimer  > 0) this.rarTimer  -= delta;

        // ?
        if (!lockMovement && !this.controlledRobot) {
            let dir = 0;
            if (keys['ArrowLeft'])  dir -= 1;
            if (keys['ArrowRight']) dir += 1;
            
            if (dir !== 0) {
                // ????: ????+ 0.3?? + ?  ? ??
                if (this.isRunning && this.isOnFloor && dir !== this.facing && this.dashTimer > 0) {
                    this.facing = dir;
                    this.vx = dir * this.runSpeed; // 미끄러짐 없이 즉시 최고속도 반전
                    this.dashTimer = 0.3;          // ?? ??(? ???? ??
                // RAR: ?  0.15????  ? ??facing + ?  
                } else if (!this.isOnFloor && this.rarTimer > 0 && dir !== this.facing) {
                    this.facing = dir;
                    this.vx = -this.vx; // ? ?? (? ???)
                    this.rarTimer = 0;  // 한 번만 사용
                } else {
                    if (this.isOnFloor) this.facing = dir; // ?????? ??? (??? ?)
                    const spd = this.isRunning ? this.runSpeed : this.walkSpeed;
                    const acc = this.isRunning ? this.runAccel : this.walkAccel;
                    this.vx += dir * acc * delta;
                    this.vx = Math.max(-spd, Math.min(spd, this.vx));
                }
            } else {
                this.applyFriction(delta);
                if (Math.abs(this.vx) < 5) this.isRunning = false;
            }
        } else {
            // ? ? ?? ??? ? ?
            const isDroneFlight = this.isAttacking && this.attackData && this._currentAttackKey === 'upB' && this.constructor.name === 'Miyako' && this.attackPhase === 'active';
            if (isDroneFlight) {
                if (keys['ArrowLeft'])  this.vx -= 900 * delta;
                if (keys['ArrowRight']) this.vx += 900 * delta;
                this.vx = Math.max(-250, Math.min(250, this.vx));
            } else {
                this.applyFriction(delta);
            }
        }
    }

    updateShield(delta) {
        this.applyFriction(delta); // 미끄러짐 방지
        
        if (!this.isP1) {
            // AI 절벽 로직
            if (Math.random() < 0.05) {
                const r = Math.random();
                if (r < 0.5) this.enterNormal();
                else if (r < 0.8) this.enterRolling(Math.random() < 0.5 ? 1 : -1);
                else this.enterSpotDodge();
            }
            return;
        }

        // OoS (Out of Shield) 행동 연계
        if (justPressed['Space'] && this.jumpsLeft > 0) {
            this.vy = this.jumpVel; this.jumpsLeft--; this.isOnFloor = false;
            this.isFastFalling = false;
            this.enterNormal();
            return;
        }
        if (justPressed['KeyX'] && keys['ArrowUp']) {
            this.enterNormal();
            this.startSmashCharge('usmash');
            return;
        }
        if (justPressed['KeyC'] && keys['ArrowUp']) {
            this.enterNormal();
            this.startSpecial('upB');
            return;
        }
        if (justPressed['ArrowDown']) { this.enterSpotDodge(); return; }
        if (justPressed['ArrowLeft']) { this.enterRolling(-1); return; }
        if (justPressed['ArrowRight']) { this.enterRolling(1); return; }

        // ? ? (A????
        if (!keys['KeyA']) {
            this.enterNormal();
            this.parryTimer = 0.083; // 5?????0.083? ? ???
                }
    }

    updateShieldBreak(delta) {
        this.applyFriction(delta); // 미끄러짐 방지
    }

    updateSpotDodge(delta) {
        this.applyFriction(delta); // 미끄러짐 방지
    }

    updateGrabbing(delta) {
        this.applyFriction(delta);
        if (this.isAttacking) {
            //   ??? ?? ?  (???? updateAttack? ???)
            if (this.grabTarget && this.attackData && this._currentAttackKey !== 'grab') {
                this.grabTarget.x = this.x + (this.facing === 1 ? this.w + 5 : -this.grabTarget.w - 5);
                this.grabTarget.y = this.y + this.h - this.grabTarget.h;
                this.grabTarget.vx = 0; this.grabTarget.vy = 0;
            }
            return;
        }

        this.grabTimer -= delta;
        if (this.grabTimer <= 0 || !this.grabTarget) {
            this.releaseGrab();
            return;
        }

        if (!this.isP1) {
            // AI 절벽 로직
            if (Math.random() < 0.1) this.startAttack('pummel');
            else if (Math.random() < 0.02) {
                const throws = ['fthrow', 'bthrow', 'uthrow', 'dthrow'];
                this.startAttack(throws[Math.floor(Math.random() * throws.length)]);
            }
            return;
        }

        // ??(Pummel) - ?? ??? ???justPressed ??
        if (justPressed['KeyF'] || justPressed['KeyZ']) {
            this.startAttack('pummel');
        }
        //  ???(Throw) - ?????? ??? keys??
                else if (keys['ArrowRight']) {
            this.startAttack(this.facing === 1 ? 'fthrow' : 'bthrow');
        } else if (keys['ArrowLeft']) {
            this.startAttack(this.facing === -1 ? 'fthrow' : 'bthrow');
        } else if (keys['ArrowUp']) {
            this.startAttack('uthrow');
        } else if (keys['ArrowDown']) {
            this.startAttack('dthrow');
        }
    }

    updateGrabbed(delta) {
        this.applyFriction(delta);
        
        if (!this.isP1) return; // AI는 나중에 별도 처리
        
        // ?? ?: Z, X, C, A, F, ??? ????? ??
        const mashKeys = ['KeyZ','KeyX','KeyC','KeyA','KeyF',
                          'ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'];
        for (const k of mashKeys) {
            if (justPressed[k]) {
                // %가 높을수록 탈출 난이도 상승
                // 0%: ~5? 100%: ~40? 150%: ~57?
                const charge = 0.2 / (1 + this.damagePct * 0.07);
                this.grabEscapeCharge += charge;
                break;
            }
        }
        
        // 충전량이 1.0 동단이면 탈출!
        if (this.grabEscapeCharge >= 1.0) {
            this.grabEscapeCharge = 0;
            if (this.grabbedBy) this.grabbedBy.releaseGrab();
        }
    }


    updateHitstun(delta) {
        const spd = Math.hypot(this.vx, this.vy);
        if (spd > 50) this.spinSpeed = (this.vx >= 0 ? 1 : -1) * Math.min(spd / 100, 15);
        this.spinAngle += this.spinSpeed * delta;
        if (this.vx > 0) this.vx = Math.max(0, this.vx - this.kbDecay * delta);
        else if (this.vx < 0) this.vx = Math.min(0, this.vx + this.kbDecay * delta);
        
        // DI: ?? ?? ????  (P1?
        if (this.isP1) {
            const diForce = 180;
            if (keys['ArrowLeft'])  this.vx = Math.max(this.vx - diForce * delta, -this.walkSpeed);
            if (keys['ArrowRight']) this.vx = Math.min(this.vx + diForce * delta,  this.walkSpeed);
        }
        
        if (this.stateTimer <= 0 && !this.isOnFloor) this.enterAerialRecovery();
    }

    updateAerialRecovery(delta) {
        if (this.stateTimer > 0) return; // 지연 중엔 조작 차단
        // AI??????? ? ???? AI ??????
                if (!this.isP1) {
            this.enterNormal();
            return;
        }
        
        let dir = 0;
        if (keys['ArrowLeft'])  dir -= 1;
        if (keys['ArrowRight']) dir += 1;
        if (dir !== 0) {
            this.facing = dir;
            this.vx += dir * 600 * delta;
            this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));
        }
        if (justPressed['Space'] && this.jumpsLeft > 0) {
            this.enterNormal(); this.vy = this.jumpVel; this.jumpsLeft--; this.isFastFalling = false;
        }
        if (justPressed['KeyZ']) {
            this.enterNormal();
            this.startAttack(this.determineAttack());
        }
    }

    updateSpecialFall(delta) {
        if (!this.isP1) return;
        let dir = 0;
        if (keys['ArrowLeft'])  dir -= 1;
        if (keys['ArrowRight']) dir += 1;
        if (dir !== 0) {
            this.vx += dir * 400 * delta;
            this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));
        }
        if (!this.isFastFalling) {
            this.vy -= 1800 * 0.6 * delta; 
            if (this.vy > 300) this.vy = 300; 
        }
    }



    updateDown(delta) {
        if (!this.isP1) return;
        this.vx = 0;
        let dir = 0;
        if (justPressed['ArrowLeft'])  dir = -1;
        if (justPressed['ArrowRight']) dir = 1;
        if (dir !== 0) { this.enterRolling(dir); return; }
        if (justPressed['Space']) {
            this.enterNormal(); this.vy = this.jumpVel; this.jumpsLeft = this.maxJumps - 1; this.isOnFloor = false;
        }
        if (justPressed['KeyZ']) this.enterTechAttack();
    }

    updateRolling(delta) {
        if (this.stateTimer > 0.05) {
            this.vx = this.rollDir * this.rollSpeed; this.vy = 0;
        } else {
            this.vx = 0; this.vy = 0;
        }
    }

    updateTechAttack(delta) {
        this.vx = 0; this.vy = 0;
    }

    // ?? ????????????????????????????????????????????????
    draw(ctx) {
        // ??????????
        if (this.state === 'dead_waiting') return;
        
                if (this.state === 'respawn_platform') {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fillRect(this.x - 10, this.y + this.h, this.w + 20, 10);
        }

        const blink = this.isInvincible && Math.floor(this.invincibleTimer * 15) % 2 === 0;
        if (blink) ctx.globalAlpha = 0.3;

        ctx.save();
        const isDown = ['down','rolling','tech_attack','spot_dodge'].includes(this.state);

        if (isDown) {
            const dw = this.h + 12, dh = Math.round(this.w * 0.55);
            const dx = this.x + this.w/2 - dw/2, dy = this.y + this.h - dh;
            ctx.fillStyle = this.color;
            ctx.fillRect(dx, dy, dw, dh);
        } else if (this.state === 'hitstun' || this.state === 'aerial_recovery') {
            ctx.translate(this.x + this.w/2, this.y + this.h/2);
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
            //  ? ?
            let drawX = this.x;
            let drawY = this.y;
            if (this.isChargingSmash) {
                const shake = Math.sin(this.smashChargeTimer * 50) * 2;
                drawX += shake;
                
                // ????
                ctx.globalAlpha = 0.4 + Math.sin(this.smashChargeTimer * 20) * 0.3;
                ctx.fillStyle = this.smashChargeTimer >= 1.0 ? 'white' : '#f1c40f'; // ????? ??                ctx.fillRect(drawX - 4, drawY - 4, this.w + 8, this.h + 8);
                ctx.globalAlpha = 1.0;
            }

            // FLUDD 차징 및 등 뒤 물통 시각 효과
            const isFluddActive = this.isAttacking && this.attackData && this._currentAttackKey === 'downB_fire';
            if (this.isChargingFludd || isFluddActive) {
                const charge = this.isChargingFludd ? this.fluddCharge : this.fluddCapturedCharge;
                const t = Math.min(charge / 2.0, 1.0); // 0 ~ 1
                
                //  ???? &  ( ?
                if (this.isChargingFludd) {
                    const shake = Math.sin(this.fluddCharge * 40) * (1 + t * 2);
                    drawX += shake; // 점점 강해지는 진동
                    drawX += shake; // 점점 강해지는 진동
                    drawX += shake; // 점점 강해지는 진동
                    
                    const pulse = 0.3 + Math.sin(Date.now() / 120) * 0.25;
                    ctx.globalAlpha = pulse;
                    ctx.fillStyle = t >= 0.99 ? '#00ffff' : '#3498db'; // ?? ???????                    ctx.fillRect(drawX - 6, drawY - 6, this.w + 12, this.h + 12);
                    ctx.globalAlpha = 1.0;
                }

                // ????(?) ?
                const tankW = 20;
                const tankH = 35;
                const tankX = drawX + (this.facing === 1 ? -tankW + 2 : this.w - 2); // 등쪽에 밀착
                const tankY = drawY + this.h / 2 - tankH / 2;
                
                // 음표 (깜빡)
                ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
                ctx.fillRect(tankX, tankY, tankW, tankH);
                ctx.strokeStyle = '#222';
                ctx.lineWidth = 2;
                ctx.strokeRect(tankX, tankY, tankW, tankH);
                
                //  ?
                const waterH = tankH * t;
                ctx.fillStyle = t >= 0.99 ? '#00ffff' : '#3498db';
                ctx.fillRect(tankX, tankY + tankH - waterH, tankW, waterH);
            }

            // ???
            if (this.isRunning && this.isOnFloor) {
                ctx.globalAlpha = 0.2; ctx.fillStyle = this.color;
                ctx.fillRect(this.x - this.facing*14, this.y+5, this.w, this.h-10);
                ctx.globalAlpha = blink ? 0.3 : 1.0;
            }

            //  ? ? (  ? ???  ??2?
            if (this.state === 'air_dodge' && this.isDirectionalAirDodge) {
                const trailVx = -this.vx / 260;
                const trailVy = -this.vy / 260;
                [0.25, 0.12].forEach((alpha, i) => {
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = '#fff';
                    ctx.fillRect(
                        this.x + trailVx * (i + 1) * 18,
                        this.y + trailVy * (i + 1) * 18,
                        this.w, this.h
                    );
                });
                ctx.globalAlpha = blink ? 0.3 : 1.0;
            }
            
            ctx.save(); //  (? ????? ? ???
            let bodyColor = this.color;
            let scaleX = 1.0, scaleY = 1.0;
            let rot = 0;
            let shiftX = 0, shiftY = 0;

            if (this.isAttacking && this.attackData) {
                const d = this.attackData;
                const name = this._currentAttackKey || '';
                
                let progress = 0;
                if (this.attackPhase === 'startup') {
                    ctx.globalAlpha = 0.7;
                    progress = this.attackPhaseTime / d.startup;
                    // ?? ? (?????: ?  ?
                    if (name === 'nair') {
                        ctx.globalAlpha = 1.0;
                        rot = progress * Math.PI * 2 * 3; // 3바퀴 회전
                    }
                    // 메테오: 스테이지 밖에서 맞거나 너무 강하게 맞아서 바운스 없이 떨어질 때
                    else if (name && (name.includes('smash') || name.includes('strong') || name.includes('tilt'))) {
                        rot = -this.facing * 0.15 * progress;
                        scaleY = 0.95 + 0.05 * (1 - progress);
                        scaleX = 1.05 - 0.05 * (1 - progress);
                    }
                } else if (this.attackPhase === 'active') {
                    progress = (this.attackPhaseTime - d.startup) / d.active;
                    // 예비 동작: 스매시나 강공격은 타격 반대 방향으로 살짝 몸을 젖힘
                    if (name && (name.includes('smash') || name.includes('strong') || name.includes('tilt'))) {
                        rot = this.facing * 0.25;
                        scaleX = 1.15; scaleY = 0.85; 
                        shiftX = this.facing * 8; 
                    } 
                    else if (name === 'nair') {
                        rot = progress * Math.PI * 2; // 한 바퀴 회전
                    } else if (name && (name.includes('nair') || name.includes('neutral'))) {
                        rot = this.facing * 0.1;
                        shiftX = this.facing * 4;
                    }
                } else if (this.attackPhase === 'endlag') {
                    ctx.globalAlpha = 0.6;
                    progress = (this.attackPhaseTime - d.startup - d.active) / d.endlag;
                    rot = this.facing * 0.1 * (1 - progress); // 서서히 원상복구
                    shiftX = this.facing * 4 * (1 - progress);
                }
            } else if (this.isChargingSmash) {
                ctx.globalAlpha = 0.8;
                bodyColor = this.smashChargeTimer >= 1.0 ? '#f39c12' : '#e67e22';
                rot = -this.facing * 0.2; // 크게 움츠림
                scaleY = 0.85; scaleX = 1.15;
            }
            
            const cx = drawX + this.w / 2, cy = drawY + this.h / 2;
            ctx.translate(cx, cy);
            ctx.rotate(rot);
            ctx.scale(scaleX, scaleY);
            ctx.translate(-cx + shiftX, -cy + shiftY);

            ctx.fillStyle = bodyColor;
            ctx.fillRect(drawX, drawY, this.w, this.h);
            // ??            ctx.globalAlpha = 1.0;
            ctx.fillStyle = 'white';
            const eyeX = this.facing === 1 ? drawX + this.w*0.62 : drawX + this.w*0.08;
            ctx.fillRect(eyeX, drawY + this.h*0.2, 7, 7);

            ctx.restore(); // 회전/변형 복원

            // RUN 라벨
            if (this.isRunning) { ctx.fillStyle = '#2ecc71'; ctx.font = 'bold 10px Arial'; ctx.fillText('RUN', this.x, this.y-4); }
        }

        ctx.restore();
        ctx.globalAlpha = 1.0;

        // ? ?( ??? ???(?? ?? )
        if (this.isAttacking && this.attackPhase === 'active' && this.activeHitbox) {
            const hitboxes = Array.isArray(this.activeHitbox) ? this.activeHitbox : [this.activeHitbox];
            let col = this.attackData && this.attackData.color ? this.attackData.color : '#ffffff';
            const d = this.attackData;
            const name = this._currentAttackKey || '';
            
            // ?????? 
            if (name === 'sideB' || name === 'cape') col = '#f1c40f';
            if (name.includes('smash') || name.includes('strong')) col = '#e67e22';
            ctx.save();
            const progress = Math.min((this.attackPhaseTime - d.startup) / d.active, 1.0);
            
            for (let hb of hitboxes) {
                if (!hb) continue;
                let renderX = hb.x, renderY = hb.y, renderW = hb.w, renderH = hb.h;
                
                ctx.save();
                // 1. ????: , ??? ??????/????? ?
                if (name === 'sideB' || name === 'cape') {
                    // ??  ? ? ?????)
                    const pCx = this.x + this.w/2, pCy = this.y + this.h/2;
                    ctx.translate(pCx, pCy);
                    // -90???)? ???+90????? ?? ? ??                    ctx.rotate(this.facing * (Math.PI * 1.2 * progress - Math.PI * 0.6)); 
                    ctx.translate(-pCx, -pCy);
                } else if (name === 'bair') {
                    // ── 세계 오브젝트 렌더링 시작 (카메라 적용) ────────────
                    const push = 15 * Math.sin(progress * Math.PI);
                    renderX -= this.facing * push; // 뒤쪽으로 강하게 뻗음
                    
                    // ? ?
                    const smearDist = 20 * (1 - progress);
                    renderW += smearDist;
                    if (this.facing === -1) renderX -= smearDist;

                } else if (name === 'fair') {
                    //  :    
                    const pCx = this.x + this.w/2, pCy = this.y + this.h/2;
                    ctx.translate(pCx, pCy);
                    const swingAngle = -Math.PI/6 + Math.pow(progress, 1.5) * (Math.PI / 1.5);
                    ctx.rotate(this.facing * swingAngle);
                    ctx.translate(-pCx, -pCy);
                    const smearDist = 25 * (1 - progress);
                    renderH += smearDist;
                    renderY -= smearDist;
                    const push = 15 * Math.sin(progress * Math.PI);
                    renderX += this.facing * push;
                } else if (name === 'dair') {
                    //  :  ,   
                    const squish = 20 * Math.sin(progress * Math.PI);
                    renderH += squish;
                    renderY -= squish * 0.2;
                } else if (name && (name.includes('smash') || name.includes('strong'))) {
                    const smearDist = 30 * (1 - progress);
                    if (name.includes('down')) { 
                        renderW += smearDist * 2; renderX -= smearDist; 
                    } else { 
                        renderW += smearDist; renderX -= (this.facing===1 ? 0 : smearDist);
                    }
                } else {
                    const push = 12 * Math.sin(progress * Math.PI);
                    renderX += this.facing * push;
                }

                // 2. ?? ?(????
                ctx.globalAlpha = 0.6 * (1 - progress); 
                ctx.fillStyle = col;
                ctx.fillRect(renderX, renderY, renderW, renderH);
                
                // 3.  ??(? ? ?)
                ctx.globalAlpha = 1.0 * (1 - Math.pow(progress, 2));
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 2 + 3 * (1 - progress);
                ctx.strokeRect(renderX, renderY, renderW, renderH);
                ctx.restore();
            }
            ctx.restore();
        }

        //  ??
                if (this.isInvincible) {
            ctx.globalAlpha = 0.18; ctx.fillStyle = '#3498db';
            ctx.fillRect(this.x-5, this.y-5, this.w+10, this.h+10);
            ctx.globalAlpha = 1.0; ctx.strokeStyle = '#3498db'; ctx.lineWidth = 1.5;
            ctx.strokeRect(this.x-5, this.y-5, this.w+10, this.h+10);
        }

        // ? ?
                if (this.state === 'shield') {
            const r = 15 + (this.shieldHp / this.shieldMax) * 40;
            ctx.save();
            ctx.globalAlpha = 0.4 + (this.shieldHp / this.shieldMax) * 0.4;
            ctx.fillStyle = this.isP1 ? '#3498db' : '#e74c3c';
            ctx.beginPath();
            ctx.arc(this.cx, this.cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'white';
            ctx.stroke();
            ctx.restore();
        }

        // 상태 & 공격 라벨
        if (this.isP1) {
            ctx.font = '11px Arial';
            const stateLabel =
                this.state === 'hitstun'         ? '히트스턴!' :
                this.state === 'aerial_recovery' ? '【공중회복】점프 or Z' :
                this.state === 'down'            ? '【다운】방향/Z/스페이스' :
                this.state === 'rolling'         ? '구르기!' :
                this.state === 'tech_attack'     ? '공격!' :
                this.state === 'shield_break'    ? '기절!!' : '';
            if (stateLabel) { ctx.fillStyle = '#ccc'; ctx.fillText(stateLabel, this.x - 20, this.y - 16); }

            // 공격 이름 (좌측 상단 UI에서 표시)
        }
    } // <-- 누락되었던 draw(ctx) 닫는 중괄호

    // HUD 초상화: 원 안에 캐릭터 미리보기를 그린다
    drawPortrait(ctx, cx, cy, radius) {
        // 오프스크린 캔버스에 캐릭터 그리기
        const size = radius * 2;
        const oc = document.createElement('canvas');
        oc.width = size; oc.height = size;
        const octx = oc.getContext('2d');

        // 임시로 위치/상태 조작해서 그리기
        const savedX = this.x, savedY = this.y;
        const savedState = this.state;
        const savedFacing = this.facing;

        // 중앙에 서 있는 모습으로 세팅
        const charW = this.w, charH = this.h;
        const scale = (size * 0.55) / Math.max(charW, charH);
        const drawW = charW * scale;
        const drawH = charH * scale;
        this.x = (size - drawW) / 2;
        this.y = (size - drawH) / 2 + 4;
        this.state = 'normal';
        this.facing = 1;

        // 캔버스를 임시로 스케일
        octx.save();
        octx.scale(scale, scale);
        octx.translate(-savedX + this.x / scale, -savedY + this.y / scale);

        // 캐릭터 그리기 (this.draw가 ctx를 받으므로 octx 전달)
        try { this.draw(octx); } catch(e) {}

        octx.restore();

        // 원래 상태 복구
        this.x = savedX; this.y = savedY;
        this.state = savedState; this.facing = savedFacing;

        // HUD 원 안에 클립해서 붙이기
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(oc, cx - radius, cy - radius, size, size);
        ctx.restore();
    }
}


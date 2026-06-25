class Ricardo extends Player {
    constructor(x, y, isP1) {
        super(x, y, '#7d3c98', isP1);

        // ── 리카르도 고유 스탯 override ──
        this.w = 42; this.h = 46;
        this.weight = 135;
        this.walkSpeed = 280;
        this.runSpeed  = 680;
        this.walkAccel = 1600;
        this.runAccel  = 3500;
        this.friction  = 3500;
        this.jumpVel   = -560;
        this.maxFall   = 1000;
        this.kbDecay   = 700;
        this.damageReduction = 0.20;

        // ── 붐박스 ──
        this.boomboxActive = false;
        this.boomboxTimer  = 0;
        this.boomboxUsedThisStock = false;

        // ── 중지 스택 ──
        this.midStack = 0;
        this.midStackAuraActive = false;
        this.midAuraTimer = 0;
        this.midJumpPhase = null;

        // ── 카운터 ──
        this.isCountering = false;
        this.counterHit   = false;

        // ── 쿨타임 ──
        this.sideBCooldownTimer = 0;

        // ── AI 스페셜 우선순위: 아래B → 중립B → 옆B (위B는 복귀 전용, 별도 처리)
        this.aiSpecialPriority = ['downB', 'neutralB', 'sideB'];

        this._attackTable = ATTACKS_RICARDO;
    }

    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred=false) {
        if (!this.canBeHit) return { hit: false };
        if (this.isCountering && !this.counterHit) {
            this.counterHit = true;
            this.counterTarget = (p1 === this) ? p2 : p1;
            return { hit: false };
        }
        // 피해량만 20% 감소 (날아가는 넉백은 원래대로)
        const reducedDamage = damage * (1 - this.damageReduction);
        
        const effectiveKb = baseKb + (this.damagePct + reducedDamage) * kbScaling * 0.12 * this.weightMult;
        if (this.buffActive && !this.fatalHitIgnored && effectiveKb > 600) {
            this.fatalHitIgnored = true;
            this.setInvincible(0.20);
            sparks.push({x: this.cx, y: this.cy, life: 1, maxLife: 1, color: 'white', size: 50});
            return { hit: false };
        }
        
        const prevMilestone = Math.floor(this.damagePct / 60);
        // reducedDamage로 피해% 누적, 넉백은 원래 damage 기준으로 계산
        const result = super.takeDamage(reducedDamage, baseKb, kbScaling, angleDeg, deferred);
        if (result && result.hit) {
            const newMilestone = Math.floor(this.damagePct / 60);
            if (newMilestone > prevMilestone) {
                const addAmount = newMilestone - prevMilestone;
                this.midStack = Math.min(5, this.midStack + addAmount);
                if (this === p1 && window.matchStats) window.matchStats.ricardoStacks += addAmount;
            }
        }
        return result;
    }

    startSpecial(key) {
        if (key === 'neutralB') {
            if (!this.neutralBUsedThisStock) {
                this.neutralBUsedThisStock = true;
                if (this.midStack % 2 === 0) { // 0, 2, 4
                    this.buffActive = true;
                    this.buffTimer  = 25.0; // 25초로 감소
                    this.fatalHitIgnored = false;
                } else { // 1, 3, 5
                    const lbCount = (typeof summons !== 'undefined') ? summons.filter(s => s.isLittleBrother && s.owner === this).length : 0;
                    if (lbCount < 2) {
                        const lb = new LittleBrother(this.x + this.facing * 50, this.y, this.facing, this);
                        lb.active = true;
                        if (typeof summons !== 'undefined') summons.push(lb);
                    }
                }
            }
            this.startAttack('neutralB');
            return;
        }
        if (key === 'downB') {
            if (this.midStack >= 5) {
                this.midStackAuraActive = true;
                this.midAuraTimer = 0.5;
                this.midJumpPhase = 'aura';
                this.midStack = 0;
                this.setInvincible(99);
                return;
            }
            this.isCountering = true;
            this.counterHit   = false;
            this.startAttack('downB_counter');
            return;
        }
        if (key === 'upB') {
            this.vy = -780;
            this.vx = this.facing * 280;
            this.startAttack('upB');
        } else if (key === 'sideB') {
            if (this.sideBCooldownTimer > 0) return; // 쿨타임 중 사용 불가
            
            this.vx = this.facing * 900;
            if (this.midStack >= 3) {
                // 스택 소모 없음
                this.startAttack('sideB_enhanced');
                // 시작(0.04) + 돌진(0.30) + 후딜(0.50) = 0.84초. 끝난 후 1초 대기이므로 1.84초 쿨타임
                this.sideBCooldownTimer = 1.84; 
            } else {
                this.startAttack('sideB');
                // 일반 돌진은 시작(0.04) + 돌진(0.30) + 후딜(0.30) = 0.64초. 끝난 후 1초 대기이므로 1.64초
                this.sideBCooldownTimer = 1.64;
            }
        } else {
            this.startAttack(key);
        }
        if (!this.isP1 && key==='upB') setAiDialogue('recover');
    }

    determineSpecial() {
        if (keys['ArrowUp'])   return 'upB';
        if (keys['ArrowDown']) return 'downB';
        if (keys['ArrowLeft']||keys['ArrowRight']) return 'sideB';
        return 'neutralB';
    }

    updateAttack(delta) {
        if (!this.isAttacking) return;
        const d = this.attackData;
        const prevPhase = this.attackPhase;
        this.attackPhaseTime += delta;

        if (this.attackPhaseTime < d.startup) {
            this.attackPhase='startup'; this.activeHitbox=null;
            if (this._currentAttackKey === 'downB_counter') this.isCountering=false;
        } else if (this.attackPhaseTime < d.startup+d.active) {
            this.attackPhase='active';
            if (d.hitbox) this.activeHitbox=d.hitbox(this);
            if (this._currentAttackKey === 'downB_counter') {
                this.isCountering=true;
                if (this.counterHit) {
                    this.isCountering=false;
                    this.setInvincible(0.20);
                    this.startAttack('downB_retaliate');
                    this.midStack = Math.min(5, this.midStack + 1);
                    if (this === p1 && window.matchStats) window.matchStats.ricardoStacks++;
                    return;
                }
            }
        } else if (this.attackPhaseTime < d.startup+d.active+d.endlag) {
            this.attackPhase='endlag'; this.activeHitbox=null;
            if (this._currentAttackKey === 'downB_counter') {
                this.isCountering=false;
                if (this.counterHit) {
                    this.setInvincible(0.20);
                    this.startAttack('downB_retaliate');
                    this.midStack = Math.min(5, this.midStack + 1);
                    if (this === p1 && window.matchStats) window.matchStats.ricardoStacks++;
                    return;
                }
            }
        } else {
            this.isAttacking=false; this.attackData=null;
            this.attackPhase=null; this.activeHitbox=null;
            if (this._currentAttackKey === 'upB') this.enterSpecialFall();
            // sideB (drone) also triggers special fall for Ricardo
            if (this._currentAttackKey && this._currentAttackKey.includes('throw')) this.releaseGrab();
            if (this._currentAttackKey === 'downB_counter') {
                this.isCountering=false;
                if (this.counterHit) {
                    this.setInvincible(0.20);
                    this.startAttack('downB_retaliate');
                    this.midStack = Math.min(5, this.midStack + 1);
                    if (this === p1 && window.matchStats) window.matchStats.ricardoStacks++;
                }
            }
            return;
        }

        if (this.attackPhase==='active' && prevPhase==='startup') {
            if (this._currentAttackKey && this._currentAttackKey.includes('throw') && this.grabTarget) {
                const angle = this._currentAttackKey === 'dthrow' ? 90 : effectiveAngle(d.angleDeg, this.facing);
                this.grabTarget.takeDamage(d.damage, d.baseKb, d.kbScaling, angle);
                if (this._currentAttackKey === 'dthrow') {
                    setTimeout(()=>{ if(this.grabTarget) this.grabTarget.damagePct += 4; }, 100);
                }
            }
            if (this._currentAttackKey === 'fsmash') {
                const slideDist = 50 + this.smashChargeTimer * 200;
                this.vx = this.facing * slideDist * 5; 
            }
            if (this._currentAttackKey === 'downB_retaliate' && this.counterTarget) {
                const distToTarget = this.counterTarget.x - this.x;
                this.facing = distToTarget > 0 ? 1 : -1;
                this.x = this.counterTarget.x - this.facing * (this.w + 10);
                this.y = this.counterTarget.y;
                this.setInvincible(0.1); 
            }
        }

        if (this._currentAttackKey === 'jab' && this.attackPhase === 'active' && this.hitLanded) {
            this.startAttack('jab2');
        }
    }

    update(delta) {
        const opponent = this.isP1 ? p2 : p1;
        if (opponent) {
            if (this.lastOpponentStocks === undefined) this.lastOpponentStocks = opponent.stocks;
            if (opponent.stocks < this.lastOpponentStocks) {
                this.neutralBUsedThisStock = false; // 상대 스톡 깎으면 즉시 사용 가능
                this.lastOpponentStocks = opponent.stocks;
            }
        }
        
        this.updateBuff(delta);
        this.updateMidUltimate(delta);
        if (this.midStackAuraActive && this.midJumpPhase==='fall' && this.isOnFloor) {
            this.onMidUltLand();
        }
        super.update(delta);
    }

    respawn() {
        this.buffActive = false;
        this.buffTimer  = 0;
        this.neutralBUsedThisStock = false;
        this.fatalHitIgnored = false;
        this.midStackAuraActive = false;
        this.midJumpPhase = null;
        this.isCountering = false;
        this.counterHit   = false;
        super.respawn();
    }

    updateMidUltimate(delta) {
        if (!this.midStackAuraActive) return;
        this.midAuraTimer -= delta;
        if (this.midJumpPhase === 'aura') {
            this.vx = 0; this.vy = 0;
            if (this.midAuraTimer <= 0) {
                this.midJumpPhase = 'jump';
                this.vy = -2200;
                this.midAuraTimer = 0.8;
            }
        } else if (this.midJumpPhase === 'jump') {
            if (keys['ArrowLeft'])  this.vx = -1200;
            else if (keys['ArrowRight']) this.vx = 1200;
            else this.vx = 0;
            
            this.vy += GRAVITY * delta * 0.05;
            if (this.vy >= 0) { // 정점 도달
                this.midJumpPhase = 'hover';
                this.midAuraTimer = 0.35; // 0.35초 체공
                this.vy = 0;
            }
        } else if (this.midJumpPhase === 'hover') {
            if (keys['ArrowLeft'])  this.vx = -1500;
            else if (keys['ArrowRight']) this.vx = 1500;
            else this.vx = 0;
            
            this.vy = 0;
            this.midAuraTimer -= delta;
            if (this.midAuraTimer <= 0) {
                this.midJumpPhase = 'fall';
                this.maxFall = 5000; // 물리엔진 개선으로 바닥 관통을 해결했으므로 압도적인 속도로 상향
                this.vy = 5000; 
            }
        } else if (this.midJumpPhase === 'fall') {
            if (keys['ArrowLeft'])  this.vx = -1500;
            else if (keys['ArrowRight']) this.vx = 1500;
            else this.vx = 0;
            
            this.vy = 5000; // 떨어지는 내내 최고속도 유지
        }
    }

    onMidUltLand() {
        if (!this.midStackAuraActive || this.midJumpPhase !== 'fall') return;
        this.midStackAuraActive = false;
        this.midJumpPhase = null;
        this.maxFall = 1000; // maxFall 원상 복구
        this.setInvincible(0);
        this.vy = 0; // 착지 시 즉각 멈춤 (바닥 떨림/관통 방지)
        this.vx = 0;
        
        // 거대한 폭발 이펙트 추가 (타격 여부와 상관없이 먼저 무조건 발생)
        for (let i=0; i<40; i++) {
            sparks.push({
                x: this.x + this.w/2 + (Math.random()-0.5)*600, // 이펙트가 자연스럽게 퍼지도록
                y: currentStage.mainFloor.y,
                vx: (Math.random()-0.5)*1500,
                vy: -Math.random()*1200,
                life: 0.5+Math.random()*1.0, maxLife: 1.5,
                color: '#ff00ff', size: 40+Math.random()*60
            });
        }
        
        // 수동 피해 대신 정식 공격(히트박스) 시스템을 호출하여 뇌횡 쾌도난마 같은 타격감(화면 흔들림, 역경직, 타격음) 적용
        this.startAttack('ultimate_land');
    }

    updateBuff(delta) {
        if (!this.buffActive) {
            this.walkSpeed = 280;
            this.runSpeed  = 680;
            return;
        }
        this.walkSpeed = 280 * 1.2;
        this.runSpeed  = 680 * 1.2;
        
        this.buffTimer -= delta;
        if (this.buffTimer <= 0) {
            this.buffActive = false;
            this.buffTimer  = 0;
        }
    }

    draw(ctx) {
        if(this.state==='dead_waiting') return;
        if(this.state==='respawn_platform'){
            ctx.save(); ctx.globalAlpha=0.5;
            ctx.fillStyle='rgba(255,255,255,0.4)'; ctx.fillRect(this.x-10,this.y+this.h,this.w+20,10);
            ctx.restore();
        }
        const blink=this.isInvincible&&Math.floor(this.invincibleTimer*15)%2===0;
        if(blink) ctx.globalAlpha=0.3;

        ctx.save();
        const isDown=['down','rolling','tech_attack','spot_dodge'].includes(this.state);
        if(isDown){
            const dw=this.h+12, dh=Math.round(this.w*0.55);
            const dx=this.x+this.w/2-dw/2, dy=this.y+this.h-dh;
            ctx.fillStyle=this.color; ctx.fillRect(dx,dy,dw,dh);
        } else if(this.state==='hitstun'||this.state==='aerial_recovery'){
            const cx=this.x+this.w/2, cy=this.y+this.h/2;
            ctx.translate(cx,cy); ctx.rotate(this.spinAngle);
            ctx.fillStyle=this.color; ctx.fillRect(-this.w/2,-this.h/2,this.w,this.h);
            if(this.state==='hitstun'){ctx.globalAlpha=0.45;ctx.fillStyle='white';ctx.fillRect(-this.w/2,-this.h/2,this.w,this.h);}
            else{ctx.strokeStyle='#f1c40f';ctx.lineWidth=2;ctx.strokeRect(-this.w/2,-this.h/2,this.w,this.h);}
        } else {
            let drawX = this.x; let drawY = this.y;
            let rot = 0; let scaleX = 1; let scaleY = 1; let shiftX = 0; let shiftY = 0;
            let bodyColor = '#8c5a6b'; // 보라색이 약간 섞인 구릿빛 피부색
            if(this.isChargingSmash){ ctx.globalAlpha=0.8; bodyColor=this.smashChargeTimer>=1.0?'#d7bde2':'#9b59b6'; rot=-this.facing*0.2; scaleY=0.85; scaleX=1.15; }
            if(this.isCountering) bodyColor = 'white';
            const cx2=drawX+this.w/2, cy2=drawY+this.h/2;
            ctx.save();
            ctx.translate(cx2,cy2); ctx.rotate(rot); ctx.scale(scaleX,scaleY); ctx.translate(-cx2+shiftX,-cy2+shiftY);

            const isRight = this.facing === 1;

            // 1. 기본 몸체 베이스
            ctx.fillStyle = bodyColor;
            ctx.fillRect(drawX, drawY, this.w, this.h);

            // 분홍색 올백머리 (Slicked-back pink hair)
            ctx.fillStyle = '#ff66b2'; // 밝은 분홍색
            if (isRight) {
                // 오른쪽(앞)에서 왼쪽(뒤)으로 시원하게 넘김
                ctx.beginPath();
                ctx.moveTo(drawX + this.w, drawY + 6); // 이마 시작선
                ctx.quadraticCurveTo(drawX + this.w - 10, drawY - 14, drawX - 4, drawY); // 위로 볼륨감 있게 곡선
                ctx.lineTo(drawX - 8, drawY + 8); // 뒷머리 끝 (뾰족하게 떨어짐)
                ctx.lineTo(drawX, drawY + 4); // 목 뒤선
                ctx.lineTo(drawX + this.w, drawY); // 머리 위 덮기
                ctx.fill();
                
                // 올백 머릿결 디테일 (진한 분홍색 선)
                ctx.strokeStyle = '#d81b60';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(drawX + this.w - 4, drawY + 2); ctx.lineTo(drawX + 4, drawY - 4); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(drawX + this.w - 8, drawY); ctx.lineTo(drawX, drawY - 2); ctx.stroke();
            } else {
                // 왼쪽(앞)에서 오른쪽(뒤)으로 시원하게 넘김
                ctx.beginPath();
                ctx.moveTo(drawX, drawY + 6); // 이마 시작선
                ctx.quadraticCurveTo(drawX + 10, drawY - 14, drawX + this.w + 4, drawY); // 위로 볼륨감 있게 곡선
                ctx.lineTo(drawX + this.w + 8, drawY + 8); // 뒷머리 끝
                ctx.lineTo(drawX + this.w, drawY + 4); // 목 뒤선
                ctx.lineTo(drawX, drawY); // 머리 위 덮기
                ctx.fill();
                
                // 올백 머릿결 디테일 (진한 분홍색 선)
                ctx.strokeStyle = '#d81b60';
                ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(drawX + 4, drawY + 2); ctx.lineTo(drawX + this.w - 4, drawY - 4); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(drawX + 8, drawY); ctx.lineTo(drawX + this.w, drawY - 2); ctx.stroke();
            }

            // 2. 검은 문신 (직사각형 패턴)
            ctx.fillStyle = '#111111';
            ctx.fillRect(drawX + 6, drawY + 12, this.w - 12, 3);
            ctx.fillRect(drawX + 10, drawY + 18, 12, 4);
            ctx.fillRect(drawX + 22, drawY + 22, 10, 4);

            // 3. 노란색 사슬 (몸 밖으로 튀어나가지 않게 딱 맞춤)
            ctx.fillStyle = '#f1c40f';
            ctx.fillRect(drawX, drawY + 6, 10, 4);
            ctx.fillRect(drawX + 10, drawY + 10, 12, 4);
            ctx.fillRect(drawX + 22, drawY + 14, 12, 4);
            ctx.fillRect(drawX + 34, drawY + 18, this.w - 34, 4);
            ctx.fillRect(drawX, drawY + 30, this.w, 6);
            ctx.fillStyle = '#f39c12';
            for (let i = 2; i <= this.w - 4; i += 10) ctx.fillRect(drawX + i, drawY + 31, 4, 4);

            // 4. 보라색 레오파드 코트 (등 뒤쪽 절반만 덮으며, 몸 밖으로 나가지 않게 딱 맞춤)
            ctx.fillStyle = '#7d3c98';
            const coatW = this.w * 0.55; // 코트 너비
            const coatX = isRight ? drawX : drawX + this.w - coatW; // 등에 딱 맞춤
            ctx.fillRect(coatX, drawY + 8, coatW, this.h - 8);
            
            // 코트 소매 (등 뒤에서 사선으로 쭉 뻗어나온 형태, 코트와 겹쳐서 시작)
            ctx.save();
            ctx.fillStyle = '#7d3c98';
            if (isRight) {
                // 오른쪽 볼 때: 코트 안쪽(어깨)에서 시작해 좌하단으로 뻗음
                ctx.translate(drawX + 10, drawY + 12);
                ctx.rotate(Math.PI * 0.65);
                ctx.fillRect(0, -6, 28, 12); // 소매 본체 (크기 줄임)
                ctx.fillStyle = '#5b2c6f';
                ctx.fillRect(0, -6, 3, 12); // 어깨선
                ctx.fillStyle = '#1a1a2e';
                ctx.fillRect(23, -4, 5, 8); // 소매 끝 구멍
            } else {
                // 왼쪽 볼 때: 코트 안쪽(어깨)에서 시작해 우하단으로 뻗음
                ctx.translate(drawX + this.w - 10, drawY + 12);
                ctx.rotate(Math.PI * 0.35);
                ctx.fillRect(0, -6, 28, 12); // 소매 본체 (크기 줄임)
                ctx.fillStyle = '#5b2c6f';
                ctx.fillRect(0, -6, 3, 12); // 어깨선
                ctx.fillStyle = '#1a1a2e';
                ctx.fillRect(23, -4, 5, 8); // 소매 끝 구멍
            }
            ctx.restore();

            // 위로 쭉 세워진 진짜 깃털 카라 (Popped fur collar)
            ctx.fillStyle = '#1a1a2e';
            if (isRight) {
                ctx.fillRect(drawX - 2, drawY + 2, 4, 8);
                ctx.fillRect(drawX, drawY - 4, 5, 12);
                ctx.fillRect(drawX + 4, drawY + 4, 4, 5);
            } else {
                ctx.fillRect(drawX + this.w - 2, drawY + 2, 4, 8);
                ctx.fillRect(drawX + this.w - 5, drawY - 4, 5, 12);
                ctx.fillRect(drawX + this.w - 8, drawY + 4, 4, 5);
            }

            // 코트의 표범 무늬 (코트 영역 안)
            ctx.fillStyle = '#111111';
            ctx.fillRect(coatX + 3, drawY + 16, 3, 3);
            ctx.fillRect(coatX + 10, drawY + 24, 4, 4);
            ctx.fillRect(coatX + 6, drawY + 32, 4, 3);
            ctx.fillRect(coatX + 16, drawY + 14, 3, 3);

            // 옷에 작게 매달린 책 장식
            ctx.save();
            // 코트의 바깥쪽(등쪽) 허리춤에 매달린 위치
            const bookX = isRight ? coatX - 2 : coatX + coatW - 5;
            const bookY = drawY + 24;
            ctx.translate(bookX, bookY);
            ctx.rotate(isRight ? Math.PI * 0.1 : -Math.PI * 0.1); // 살짝 기울어짐
            
            ctx.fillStyle = '#4e342e'; // 책 커버 (어두운 가죽색)
            ctx.fillRect(0, 0, 7, 10);
            
            ctx.fillStyle = '#fff8dc'; // 책 종이 (노란빛 도는 종이)
            ctx.fillRect(isRight ? 5 : 0, 1, 2, 8); // 책이 열리는 부분
            
            ctx.fillStyle = '#8e44ad'; // 책 표지의 보랏빛 장식
            ctx.fillRect(isRight ? 1 : 4, 3, 2, 4);
            ctx.restore();

            // 간단한 눈 표시 (방향 구분을 위해, 가장 위에 렌더링)
            ctx.fillStyle = 'white';
            const eyeX = isRight ? drawX + this.w * 0.6 : drawX + this.w * 0.2;
            ctx.fillRect(eyeX, drawY + 4, 8, 8);

            ctx.restore();

            if(this.buffActive){
                // 붐박스: 등 뒤쪽에 그리기 (원래 스킬 유지)
                const bx = isRight ? drawX - 28 : drawX + this.w + 2;
                const by = drawY + 4;
                const pulse = Math.sin(Date.now()/120)*0.15;

                // 본체
                ctx.fillStyle = '#1a1a2e';
                ctx.fillRect(bx, by, 30, 20);
                ctx.strokeStyle = '#f39c12';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(bx, by, 30, 20);

                // 스피커 왼쪽
                ctx.fillStyle = '#444';
                ctx.beginPath(); ctx.arc(bx+7, by+10, 5, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#222';
                ctx.beginPath(); ctx.arc(bx+7, by+10, 2.5, 0, Math.PI*2); ctx.fill();

                // 스피커 오른쪽
                ctx.fillStyle = '#444';
                ctx.beginPath(); ctx.arc(bx+23, by+10, 5, 0, Math.PI*2); ctx.fill();
                ctx.fillStyle = '#222';
                ctx.beginPath(); ctx.arc(bx+23, by+10, 2.5, 0, Math.PI*2); ctx.fill();

                // 안테나
                ctx.strokeStyle = '#f39c12'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(bx+22, by); ctx.lineTo(bx+26, by-10); ctx.stroke();

                // 음표 (깜빡)
                ctx.globalAlpha = 0.6 + pulse;
                ctx.fillStyle = '#f39c12';
                ctx.font = 'bold 9px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('♪', bx + 15, by - 3);
                ctx.globalAlpha = 1.0;

                // 버프 남은 시간 표시 (가는 진행바)
                const ratio = Math.max(0, this.buffTimer / 25.0);
                ctx.fillStyle = '#333';
                ctx.fillRect(bx, by+22, 30, 3);
                ctx.fillStyle = '#f39c12';
                ctx.fillRect(bx, by+22, 30*ratio, 3);
            }
        }
        ctx.restore();
        ctx.globalAlpha=1.0;

        if(this.isAttacking&&this.attackPhase==='active'&&this.activeHitbox){
            const hitboxes=Array.isArray(this.activeHitbox)?this.activeHitbox:[this.activeHitbox];
            const col=this.attackData&&this.attackData.color?this.attackData.color:'#ffffff';
            ctx.save();
            const d=this.attackData;
            const progress=Math.min((this.attackPhaseTime-d.startup)/d.active,1.0);
            
            for(let hb of hitboxes){
                // 1. 중지 스택 5일 때: 묵직한 보라색 거대 오라 이펙트
                if (this.midStack >= 5) {
                    ctx.globalAlpha = 0.5 * (1 - progress);
                    ctx.fillStyle = '#8e44ad';
                    ctx.fillRect(hb.x - 20, hb.y - 20, hb.w + 40, hb.h + 40);
                    ctx.fillStyle = '#9b59b6';
                    ctx.fillRect(hb.x - 10, hb.y - 10, hb.w + 20, hb.h + 20);
                }

                // 2. 기본 타격 이펙트 (배경색 및 기본 테두리)
                ctx.globalAlpha = 0.6 * (1 - progress); 
                ctx.fillStyle = col; 
                ctx.fillRect(hb.x, hb.y, hb.w, hb.h);
                
                ctx.globalAlpha = 0.9; 
                ctx.strokeStyle = col;
                ctx.lineWidth = 2; 
                ctx.strokeRect(hb.x, hb.y, hb.w, hb.h);
            }
            ctx.restore();
        }
        ctx.globalAlpha=1.0;

        if (this.state === 'shield') {
            const r = 15 + (this.shieldHp / this.shieldMax) * 40;
            ctx.save();
            ctx.globalAlpha = 0.4 + (this.shieldHp / this.shieldMax) * 0.4;
            ctx.fillStyle = '#9b59b6';
            ctx.beginPath();
            ctx.arc(this.x + this.w/2, this.y + this.h/2, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3; ctx.strokeStyle = 'white'; ctx.stroke();
            ctx.restore();
        }

        if(this.midStack>0){
            const sx = this.x + this.w/2 - 20;
            const baseY = this.y - 10;
            const visible = [false, false, false, false, false];
            if(this.midStack >= 1) visible[4] = true;
            if(this.midStack >= 2) visible[3] = true;
            if(this.midStack >= 3) visible[1] = true;
            if(this.midStack >= 4) visible[0] = true;
            if(this.midStack >= 5) visible[2] = true;

            for(let i=0; i<5; i++){
                if(!visible[i]) continue;
                ctx.fillStyle = (i===2 && this.midStack===5) ? '#ff00ff' : '#a855f7';
                const fw = 6;
                const fh = (i===2 && this.midStack===5) ? 24 : 8;
                ctx.fillRect(sx + i*8, baseY - fh, fw, fh);
                ctx.strokeStyle = 'white'; ctx.lineWidth=1;
                ctx.strokeRect(sx + i*8, baseY - fh, fw, fh);
            }
        }

        if(this.midStack >= 5 || this.midStackAuraActive){
            const t = Date.now();
            ctx.save();
            
            // 1. 기존 은은한 배경 오오라 (수축 팽창 효과)
            ctx.globalAlpha = 0.3 + Math.sin(t / 200) * 0.1;
            const grad = ctx.createRadialGradient(this.cx, this.cy, 10, this.cx, this.cy, 90);
            grad.addColorStop(0, 'rgba(215, 189, 226, 0.8)'); // 중심은 밝게
            grad.addColorStop(0.5, 'rgba(138, 43, 226, 0.4)');
            grad.addColorStop(1, 'rgba(138, 43, 226, 0)');
            ctx.fillStyle = grad;
            ctx.beginPath(); ctx.arc(this.cx, this.cy, 90, 0, Math.PI * 2); ctx.fill();
            
            // 2. 블랙홀처럼 에너지가 중심으로 빨려들어가는 선 효과
            ctx.lineWidth = 2.5;
            const numLines = 16;
            for (let i = 0; i < numLines; i++) {
                const phase = i / numLines;
                const cycle = (t / 600 + phase) % 1;
                const inwardProgress = 1 - cycle; // 1.0(밖) -> 0.0(중심)
                
                const angle = (Math.PI * 2 * phase) + (t / 1000); // 서서히 회전
                const radius = inwardProgress * 100;
                
                const alpha = Math.sin(inwardProgress * Math.PI); // 중간에서 뚜렷해짐
                
                const startX = this.cx + Math.cos(angle) * radius;
                const startY = this.cy + Math.sin(angle) * radius;
                
                const tailRadius = radius + 15 * inwardProgress;
                const endX = this.cx + Math.cos(angle - 0.2) * tailRadius;
                const endY = this.cy + Math.sin(angle - 0.2) * tailRadius;
                
                ctx.globalAlpha = alpha * 0.8;
                ctx.strokeStyle = i % 2 === 0 ? '#e0b0ff' : '#ffffff';
                ctx.beginPath();
                ctx.moveTo(startX, startY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
            }
            
            // 3. 중앙으로 흡수되는 에너지 파티클
            const numParticles = 10;
            for (let i = 0; i < numParticles; i++) {
                const phase = i / numParticles;
                const cycle = (t / 800 + phase * 1.3) % 1;
                const inwardProgress = 1 - cycle;
                
                const angle = -(Math.PI * 2 * phase) - (t / 800); // 반대로 회전
                const radius = inwardProgress * 120;
                
                const alpha = Math.sin(inwardProgress * Math.PI);
                const px = this.cx + Math.cos(angle) * radius;
                const py = this.cy + Math.sin(angle) * radius;
                
                ctx.globalAlpha = alpha;
                ctx.fillStyle = '#d7bde2';
                ctx.beginPath();
                ctx.arc(px, py, 2 + inwardProgress * 3, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
            
            // 전원 처형이다! 시그니처 옥타곤 선글라스 추가
            ctx.save();
            const drawX = this.x;
            const drawY = this.y;
            const isRight = this.facing === 1;
            const eyeX = isRight ? drawX + this.w * 0.6 : drawX + this.w * 0.2;
            const eyeY = drawY + 4;
            
            // 팔각형 렌즈 그리기 함수
            function drawOctagonLens(cx, cy, radius) {
                ctx.beginPath();
                for (let i = 0; i < 8; i++) {
                    const angle = (Math.PI / 4) * i - (Math.PI / 8);
                    const lx = cx + radius * Math.cos(angle);
                    const ly = cy + radius * Math.sin(angle);
                    if (i === 0) ctx.moveTo(lx, ly);
                    else ctx.lineTo(lx, ly);
                }
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
            }

            const r1 = 6;
            const cx1 = eyeX + 4;
            const cy1 = eyeY + 4;

            // 측면 뷰에 맞춰 한쪽 렌즈만 그림 (짙은 보라색)
            ctx.fillStyle = '#4b0082'; // 짙은 보라색 (Dark Violet)
            ctx.strokeStyle = '#cccccc'; // 밝은 회색 테두리
            ctx.lineWidth = 1.5;
            
            drawOctagonLens(cx1, cy1, r1);

            // 반대쪽으로 넘어가는 브릿지 (코 쪽으로 살짝만 보이게)
            ctx.beginPath();
            if (isRight) {
                // 오른쪽 볼 때 코는 렌즈의 오른쪽
                ctx.moveTo(cx1 + r1, cy1);
                ctx.lineTo(cx1 + r1 + 3, cy1);
            } else {
                // 왼쪽 볼 때 코는 렌즈의 왼쪽
                ctx.moveTo(cx1 - r1, cy1);
                ctx.lineTo(cx1 - r1 - 3, cy1);
            }
            ctx.stroke();

            // 안경 다리 (귀 쪽으로 길게 뻗은 선)
            ctx.beginPath();
            if (isRight) {
                // 오른쪽 볼 때 귀는 렌즈의 왼쪽 (뒤통수 방향)
                ctx.moveTo(cx1 - r1, cy1);
                ctx.lineTo(cx1 - r1 - 10, cy1 - 2);
            } else {
                // 왼쪽 볼 때 귀는 렌즈의 오른쪽 (뒤통수 방향)
                ctx.moveTo(cx1 + r1, cy1);
                ctx.lineTo(cx1 + r1 + 10, cy1 - 2);
            }
            ctx.stroke();

            ctx.restore();
        }
    }
}



// ══════════════════════════════════════════════════════════════


class LittleBrother extends Player {
    constructor(x, y, facing, owner) {
        super(x, y, '#a569bd', false);
        this.w = 36; this.h = 40; 
        this.weight = 100;
        this.walkSpeed = 250;
        this.runSpeed = 600;
        this.owner = owner;
        this.facing = facing;
        this.isLittleBrother = true;
        this._attackTable = ATTACKS_RICARDO;
        this.stocks = 1;
        this.damageMult = 0.7; // 주는 피해량 30% 감소
        this.isCountering = false;
        this.counterHit = false;
    }
    
    // 머리 위 % 표시
    draw(ctx) {
        super.draw(ctx);
        if (this.state === 'dead_waiting') return;
        ctx.save();
        ctx.fillStyle = 'white';
        ctx.font = 'bold 14px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(Math.floor(this.damagePct) + '%', this.cx, this.y - 15);
        ctx.restore();
    }
    
    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred) {
        // 반격 판정 추가 (스택은 안쌓음)
        if (this.isCountering && !this.counterHit) {
            this.counterHit = true;
            return { hit: false };
        }
        
        const res = super.takeDamage(damage, baseKb, kbScaling, angleDeg, deferred);
        if (this.damagePct >= 55) {
            this.active = false; 
            sparks.push({x: this.cx, y: this.cy, life: 1, maxLife: 1.5, color: '#a569bd', size: 80});
        }
        return res;
    }
    
    updateAttack(delta) {
        if (!this.isAttacking) return;
        const d = this.attackData;
        const isCounter = this._currentAttackKey === 'downB_counter';
        
        if (isCounter && this.attackPhase !== 'startup' && this.counterHit) {
            this.isCountering = false;
            this.counterHit = false;
            this.setInvincible(0.20);
            this.startAttack('downB_retaliate');
            return;
        }
        
        super.updateAttack(delta);
        
        if (isCounter) {
            if (this.attackPhase === 'startup') this.isCountering = false;
            else if (this.attackPhase === 'active') this.isCountering = true;
            else this.isCountering = false;
        }
    }
    
    updateAI(delta, target) {
        if (!target || target.state === 'dead_waiting' || this.state === 'dead_waiting') {
            this.isRunning = false;
            this.applyFriction(delta);
            return;
        }
        
        if (this.isAttacking) {
            this.applyFriction(delta);
            return;
        }
        
        // 복귀(Recovery) 로직 추가
        const stage = typeof currentStage !== 'undefined' ? currentStage.mainFloor : {x:0, y:0, w:1000};
        const isOffStage = this.x + this.w < stage.x - 50 || this.x > stage.x + stage.w + 50;
        const isFalling = this.y > stage.y + 80;

        if (isOffStage || isFalling) {
            const recoverDir = this.x < stage.x + stage.w / 2 ? 1 : -1;
            this.facing = recoverDir;
            
            // 공중에 있을 때 스테이지 쪽으로 이동
            if (!this.isOnFloor) {
                this.vx += recoverDir * 600 * delta;
                this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
            }
            
            // 더블 점프 (위 필살기는 사용 금지)
            if (this.jumpsLeft > 0 && this.vy > 100) {
                this.vy = this.jumpVel;
                this.jumpsLeft--;
                this.state = 'jump';
            }
            return;
        }
        
        const dx = target.cx - this.cx;
        const dist = Math.abs(dx);
        const dirX = Math.sign(dx) || 1;
        
        // 낭떠러지 방지 로직: 적이 장외에 있거나 너무 가장자리로 갈 때
        const targetOffStage = target.x + target.w < stage.x || target.x > stage.x + stage.w || target.y > stage.y + 50;
        const nearEdge = (this.x < stage.x + 100 && dirX < 0) || (this.x + this.w > stage.x + stage.w - 100 && dirX > 0);
        
        let shouldChase = true;
        if (targetOffStage && nearEdge) {
            shouldChase = false;
        }
        
        const targetDesperate = target.stocks === 1 && target.damagePct >= 200;
        
        if (dist > 80 && shouldChase) {
            this.facing = dirX;
            this.isRunning = true;
            if (this.isOnFloor) {
                // 다급한 적을 쫓을 땐 좀 더 빠르게 달림
                const accelMult = targetDesperate ? 1.3 : 1.0;
                this.vx += dirX * this.runAccel * accelMult * delta;
                this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
            } else {
                this.vx += dirX * 600 * delta;
            }
            
            // 다급할 땐 공중으로 점프 빈도 증가 (스탬프를 위해)
            const jumpChance = targetDesperate ? 0.05 : 0.02;
            if (this.isOnFloor && Math.random() < jumpChance) {
                this.vy = this.jumpVel; this.isOnFloor = false;
            }
        } else {
            this.isRunning = false;
            this.applyFriction(delta);
            this.facing = dirX; // 적을 바라보긴 함
            
            // "조금 공격을 잘 못함" (버벅거림) 빈도 증가 (공격 35% 감소 효과)
            if (Math.random() < 0.6) return; // 기존 0.5에서 0.6으로 변경
            
            // 기존 0.1보다 공격 확률 약간 감소 (0.065로 약 35% 감소)
            // 단, 적이 딸피(200% 이상, 1스톡)면 매우 공격적으로 변함!
            let attackChance = 0.065;
            if (targetDesperate) attackChance = 0.15;
            
            if (Math.random() < attackChance) {
                // 반격 기회: 적이 근접에서 공격 중일 때
                if (target.isAttacking && dist < 120 && Math.random() < 0.25) {
                    this.isCountering = true;
                    this.counterHit = false;
                    this.startAttack('downB_counter');
                } else if (targetDesperate && Math.random() < 0.5) {
                    // 스탬프 (dair) 시도! 
                    if (this.isOnFloor) {
                        this.vy = this.jumpVel; this.isOnFloor = false;
                    }
                    this.startAttack('dair');
                } else if (!this.isOnFloor) {
                    if (target.y < this.y) this.startAttack('uair');
                    else if (target.y > this.y) this.startAttack('dair');
                    else this.startAttack('fair');
                } else {
                    const r = Math.random();
                    if (r < 0.4) this.startAttack('jab1');
                    else if (r < 0.7) this.startAttack('ftilt');
                    else if (r < 0.9) this.startAttack('utilt');
                    else this.startAttack('dtilt');
                }
            }
        }
    }
}

// ══════════════════════════════════════════════════════════════
//  미야코 공격 정의
// ══════════════════════════════════════════════════════════════
const ATTACKS_RICARDO = {
    // ── 지상 약공격 (주먹 연타) ──
    jab: {
        name: 'R_잽',
        damage: 5, baseKb: 80, kbScaling: 15, angleDeg: -30,
        startup: 0.03, active: 0.06, endlag: 0.08,
        color: '#9b59b6',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-2 : -42), y: p.y + 10, w: 42, h: p.h * 0.5 })
    },
    jab2: { // 연타 2타
        name: 'R_약공격2',
        damage: 5, baseKb: 90, kbScaling: 18, angleDeg: -40,
        startup: 0.04, active: 0.06, endlag: 0.10,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-2 : -42), y: p.y + 8, w: 42, h: p.h * 0.55 })
    },

    // ── 지상 강공격 ──
    ftilt: { // 앞 강공격: 대각선 위 발차기
        name: 'R_앞강공격',
        damage: 11, baseKb: 360, kbScaling: 55, angleDeg: -55, // 대각선 위
        startup: 0.09, active: 0.12, endlag: 0.22,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-4 : -68), y: p.y - 10, w: 68, h: p.h * 0.65 })
    },
    utilt: { // 위 강공격: 짧고 데미지 준수, 날리지 않음
        name: 'R_위강공격',
        damage: 12, baseKb: 80, kbScaling: 12, angleDeg: -90, // 낮은 넉백
        startup: 0.07, active: 0.10, endlag: 0.15,
        color: '#7d3c98',
        hitbox: p => ({ x: p.x + 2, y: p.y - 40, w: p.w - 4, h: 40 }) // 짧은 판정
    },
    dtilt: { // 아래 강공격: 보는 방향 대각선 아래 → 스파이크(메테오)
        name: 'R_아래강공격',
        damage: 9, baseKb: 300, kbScaling: 40, angleDeg: 70, // 대각선 아래
        startup: 0.06, active: 0.10, endlag: 0.18,
        color: '#6c3483',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-6 : -58), y: p.y + p.h - 10, w: 58, h: 35 })
    },
    dash: { // 대쉬 공격: 짧지만 역방향 넉백
        name: 'R_대쉬공격',
        damage: 10, baseKb: 280, kbScaling: 42, angleDeg: -150, // 뒤쪽(-facing)으로 날아감
        startup: 0.06, active: 0.14, endlag: 0.24,
        color: '#a569bd',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-8 : -60), y: p.y, w: 60, h: p.h })
    },

    // ── 스매시 ──
    fsmash: { // 앞 스매시: 전방 정권 찌르기 (차징 시 전진)
        name: 'R_앞스매시',
        damage: 18, baseKb: 500, kbScaling: 0, angleDeg: -30, // 앞으로 날아감
        startup: 0.14, active: 0.16, endlag: 0.32,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-2 : -70), y: p.y + 10, w: 70, h: p.h * 0.5 })
    },
    usmash: { // 위 스매시: 살짝 뜨면서 박치기
        name: 'R_위스매시',
        damage: 16, baseKb: 420, kbScaling: 68, angleDeg: -90,
        startup: 0.13, active: 0.18, endlag: 0.30,
        color: '#9b59b6',
        hitbox: p => ({ x: p.x - 10, y: p.y - 50, w: p.w + 20, h: 55 })
    },
    dsmash: { // 아래 스매시: 뒤→앞 순서로 판정
        name: 'R_아래스매시',
        damage: 13, baseKb: 360, kbScaling: 58, angleDeg: -30,
        startup: 0.10, active: 0.28, endlag: 0.36,
        color: '#7d3c98',
        hitbox: p => ({ x: p.x - 50, y: p.y + p.h - 28, w: p.w + 100, h: 28 })
    },

    // ── 공중기 ──
    nair: { // 중립 공중: 양쪽 위 짧게
        name: 'R_중립공중기',
        damage: 7, baseKb: 230, kbScaling: 34, angleDeg: -90,
        startup: 0.06, active: 0.12, endlag: 0.14,
        color: '#a569bd',
        hitbox: p => ({ x: p.x - 8, y: p.y - 30, w: p.w + 16, h: 35 })
    },
    fair: { // 앞 공중: 짧은 주먹
        name: 'R_앞공중기',
        damage: 8, baseKb: 250, kbScaling: 36, angleDeg: -30,
        startup: 0.07, active: 0.10, endlag: 0.16,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-2 : -44), y: p.y + 8, w: 44, h: p.h * 0.55 })
    },
    bair: { // 뒤 공중: 기본
        name: 'R_뒤공중기',
        damage: 10, baseKb: 320, kbScaling: 48, angleDeg: -135,
        startup: 0.06, active: 0.11, endlag: 0.18,
        color: '#7d3c98',
        hitbox: p => ({ x: p.x + (p.facing===1 ? -60 : p.w-4), y: p.y + 6, w: 60, h: p.h * 0.7 })
    },
    uair: { // 위 공중: 위로 짧은 어퍼
        name: 'R_위공중기',
        damage: 8, baseKb: 270, kbScaling: 40, angleDeg: -90,
        startup: 0.07, active: 0.11, endlag: 0.16,
        color: '#9b59b6',
        hitbox: p => ({ x: p.x + 4, y: p.y - 45, w: p.w - 8, h: 45 })
    },
    dair: { // 아래 공중: 대각선 아래 발차기
        name: 'R_아래공중기',
        damage: 11, baseKb: 300, kbScaling: 42, angleDeg: 50, // 대각선 아래
        startup: 0.08, active: 0.12, endlag: 0.20,
        color: '#6c3483',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-6 : -52), y: p.y + p.h - 6, w: 52, h: 40 })
    },

    // ── 특수기 ──
    upB: { // 위 특수기: 대각선 상승 복귀기
        name: 'R_복귀기',
        damage: 4, baseKb: 120, kbScaling: 10, angleDeg: -80,
        startup: 0.05, active: 0.35, endlag: 0.20,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x - 8, y: p.y - 8, w: p.w + 16, h: p.h + 16 })
    },
    sideB: { // 옆 특수기: 한 바퀴 돌진 (즉시 발동)
        name: 'R_돌진공격',
        damage: 13, baseKb: 320, kbScaling: 50, angleDeg: -30,
        startup: 0.04, active: 0.30, endlag: 0.30,
        color: '#9b59b6',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-4 : -70), y: p.y, w: 70, h: p.h })
    },
    sideB_enhanced: { // 옆 특수기 강화 (마리오 앞공중 느낌)
        name: 'R_강화돌진공격',
        damage: 18, baseKb: 360, kbScaling: 60, angleDeg: 80, // 강력한 스파이크(메테오)
        startup: 0.04, active: 0.30, endlag: 0.50, // 즉시 발동, 0.5초 후딜
        color: '#9b59b6',
        hitbox: p => {
            // 마리오의 앞 공중공격(FAIR)처럼 머리 뒤/위에서 시작해 앞으로 크게 포물선을 그리며 내려찍음
            const progress = (p.attackPhaseTime - p.attackData.startup) / p.attackData.active;
            const angle = Math.PI * 1.2 * progress - Math.PI * 0.2; // -0.2pi(위/뒤) 에서 1.0pi(아래)까지 회전
            const cx = p.x + p.w / 2;
            const cy = p.y + p.h / 2;
            const radius = 45;
            
            // 호를 그리며 hitbox 위치 계산
            const hx = cx + Math.cos(angle) * radius * p.facing;
            const hy = cy + Math.sin(angle) * radius;
            
            // 판정 박스 자체는 50x50의 묵직한 크기
            return { x: hx - 25, y: hy - 25, w: 50, h: 50 };
        }
    },
    downB_counter: { // 아래 특수기: 카운터 자세
        name: 'R_카운터',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.05, active: 0.80, endlag: 0.20,
        color: '#d7bde2'
    },
    downB_retaliate: { // 카운터 성공 시 초고속 돌진 반격
        name: 'R_카운터반격',
        damage: 18, baseKb: 400, kbScaling: 65, angleDeg: -40,
        startup: 0.05, active: 0.15, endlag: 0.25,
        color: '#ff0000',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -80), y: p.y, w: 80, h: p.h }) // 좁고 강한 돌진 판정
    },
    neutralB: { // 중립 특수기: 각성 버프
        name: 'R_중립특수기',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.1, active: 0.5, endlag: 0.2,
        color: '#f39c12'
    },
    // ── 잡기 ──
    grab: {
        name: '잡기',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.10, active: 0.10, endlag: 0.30,
        color: '#95a5a6',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -55), y: p.y + 5, w: 55, h: 30 })
    },
    pummel: {
        name: '잡기 타격',
        damage: 3, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.05, active: 0.05, endlag: 0.15,
        color: '#7f8c8d',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -30), y: p.y + 10, w: 30, h: 20 })
    },
    fthrow: {
        name: '앞 던지기',
        damage: 7, baseKb: 280, kbScaling: 38, angleDeg: -45,
        startup: 0.1, active: 0.1, endlag: 0.3, color: '#a569bd',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -40), y: p.y + 10, w: 40, h: 30 })
    },
    bthrow: { // 뒤 던지기: 그냥 뒤로
        name: '뒤 던지기',
        damage: 9, baseKb: 300, kbScaling: 42, angleDeg: -165,
        startup: 0.2, active: 0.1, endlag: 0.3, color: '#a569bd',
        hitbox: p => ({ x: p.x + (p.facing===1 ? -30 : p.w), y: p.y, w: 30, h: p.h })
    },
    uthrow: {
        name: '위 던지기',
        damage: 7, baseKb: 300, kbScaling: 42, angleDeg: -90,
        startup: 0.1, active: 0.1, endlag: 0.3, color: '#a569bd',
        hitbox: p => ({ x: p.x - 10, y: p.y - 30, w: p.w + 20, h: 40 })
    },
    dthrow: { // 아래 던지기: 처박기 + 추가 피해
        name: '아래 던지기',
        damage: 8, baseKb: 200, kbScaling: 30, angleDeg: 90,  // 아래로 박음 (바운스X)
        startup: 0.1, active: 0.1, endlag: 0.3, color: '#a569bd',
        hitbox: p => ({ x: p.x, y: p.y + p.h - 10, w: p.w, h: 20 })
    },
    ultimate_land: { // 전원 처형이다! 착지 폭발 (뇌횡 쾌도난마급 거대 판정 및 역경직)
        name: 'R_전원처형',
        damage: 40, baseKb: 600, kbScaling: 120, angleDeg: -90, // 위로 솟구치게
        startup: 0.01, active: 0.15, endlag: 0.8, // 묵직한 후딜레이
        color: '#ff00ff', // 거대한 폭발 색상
        hitbox: p => ({ x: p.x + p.w/2 - 85, y: p.y - 100, w: 170, h: p.h + 120 }) // 좌우 85 반경, 거대 판정
    }
};

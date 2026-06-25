class Mob extends Player {
    constructor(x, y, color) {
        super(x, y, color, false);
        this.weight = 80;
        this.runSpeed = 320; // 좀 느리게
        this.stocks = 1;
        this.aiBehavior = 'idle'; // 처음엔 멍하게 시작
        this.aiActionTimer = 0.8 + Math.random() * 1.0; // 1~2초 후 행동 시작
        // canBeHit은 Player의 getter (!this.isInvincible) 그대로 사용
    }

    takeDamage(damage, baseKb, kbScaling, angleDeg, deferred = false) {
        return super.takeDamage(damage * 4.5, baseKb * 4.5, kbScaling, angleDeg, deferred);
    }
    
    startAttack(key, chargeMult = 1.0) {
        super.startAttack(key, chargeMult);
        if (this.attackData) {
            this.attackData = Object.assign({}, this.attackData); // 복사해서 원본 보호
            if (this.attackData.damage) this.attackData.damage *= 0.4;
            if (this.attackData.baseKb) this.attackData.baseKb *= 0.4;
        }
    }

    updateAi(delta, opponent) {
        if (!opponent || this.state === 'dead_waiting' || this.state === 'respawn_platform') {
            return;
        }
        if (this.isAttacking || this.state !== 'normal') {
            this.applyFriction(delta);
            return;
        }

        const dx = opponent.x - this.x;
        const dy = opponent.y - this.y;
        const dist = Math.hypot(dx, dy);
        const dirX = dx > 0 ? 1 : -1;

        // ── 복귀 로직: 스테이지 밖이거나 아래로 떨어지면 무조건 복귀 우선 ──
        const stage = currentStage.mainFloor;
        const isOffStage = this.x + this.w < stage.x - 50 || this.x > stage.x + stage.w + 50;
        const isFalling = this.y > stage.y + 80;

        if (isOffStage || isFalling) {
            const recoverDir = this.x < stage.x + stage.w / 2 ? 1 : -1;
            this.facing = recoverDir;
            this.isRunning = true;
            this.vx += recoverDir * this.runAccel * delta;
            this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
            // 공중이면 점프로 복귀 시도
            if (!this.isOnFloor && this.vy > 0 && this.jumpsLeft > 0) {
                this.vy = this.jumpVel;
                this.jumpsLeft--;
            }
            return; // 복귀 중엔 다른 행동 안 함
        }

        // ── 절벽 끝 감지: 바닥에 있을 때 앞에 바닥이 없으면 방향 전환 ──
        if (this.isOnFloor) {
            const edgeCheckX = this.x + (this.facing > 0 ? this.w + 10 : -10);
            const nearLeftEdge = edgeCheckX < stage.x + 60;
            const nearRightEdge = edgeCheckX > stage.x + stage.w - 60;
            if (nearLeftEdge || nearRightEdge) {
                // 엣지에 너무 가까우면 방향 반전, 도망 모드로 강제 전환
                this.aiBehavior = 'attack'; // 반대로 가게
                this.facing = nearLeftEdge ? 1 : -1;
            }
        }

        this.aiActionTimer -= delta;
        if (this.aiActionTimer <= 0) {
            const r = Math.random();
            if (r < 0.3) {
                // 30% 확률로 그냥 멍하니 서있기
                this.aiBehavior = 'idle';
                this.aiActionTimer = 0.5 + Math.random() * 1.5; // 최대 2초 멍 때리기
            } else if (r < 0.55) {
                this.aiBehavior = 'flee';
                this.aiActionTimer = 0.8 + Math.random() * 1.2;
            } else {
                this.aiBehavior = 'attack';
                this.aiActionTimer = 0.8 + Math.random() * 1.2;
            }
        }

        // 멍 때리기 모드
        if (this.aiBehavior === 'idle') {
            this.isRunning = false;
            this.applyFriction(delta);
            return;
        }

        if (this.aiBehavior === 'attack') {
            if (dist > 80) {
                this.facing = dirX;
                this.isRunning = true;
                if (this.isOnFloor) {
                    this.vx += dirX * this.runAccel * delta;
                    this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
                    if (dy < -60 && Math.random() < 0.05) { this.vy = this.jumpVel; this.jumpsLeft--; this.isOnFloor = false; }
                } else {
                    this.vx += dirX * 600 * delta;
                    this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));
                }
            } else {
                this.isRunning = false;
                this.applyFriction(delta);
                // 공격 확률 낮게 (멍청한 느낌)
                if (Math.random() < 0.025) {
                    this.facing = dirX;
                    if (!this.isOnFloor) {
                        this.startAttack('nair');
                    } else {
                        this.startAttack('jab'); // 스매시는 안 씀 (약하게)
                    }
                }
            }
        } else {
            // 도망 - 단, 절벽 끝으로 가면 멈추고 방향 전환
            const fleeDir = -dirX;
            const nextX = this.x + fleeDir * 80;
            const wouldFallOff = nextX < stage.x + 30 || nextX > stage.x + stage.w - 30;

            if (wouldFallOff) {
                // 절벽 끝 - 멈추고 공격 모드로 전환
                this.isRunning = false;
                this.applyFriction(delta);
                this.aiBehavior = 'attack';
            } else {
                this.facing = fleeDir;
                this.isRunning = true;
                if (this.isOnFloor) {
                    this.vx += fleeDir * this.runAccel * delta;
                    this.vx = Math.max(-this.runSpeed, Math.min(this.runSpeed, this.vx));
                    // 발판 위로 점프해서 도망 (공중에서 도망)
                    if (dist < 200 && Math.random() < 0.05) { this.vy = this.jumpVel; this.jumpsLeft--; this.isOnFloor = false; }
                } else {
                    this.vx += fleeDir * 600 * delta;
                    this.vx = Math.max(-this.walkSpeed, Math.min(this.walkSpeed, this.vx));
                }
                // 너무 가까이 오면 반격
                if (dist < 70 && Math.random() < 0.1) {
                    this.facing = dirX;
                    this.startAttack('jab');
                }
            }
        }
    }
}

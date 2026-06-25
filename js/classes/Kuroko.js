class Kuroko extends Player {
    constructor(x, y, isP1) {
        super(x, y, '#2c3e50', isP1);
this.w = 30; this.h = 40;
this.weight = 105;
        this.walkSpeed = 250;
        this.runSpeed  = 580;
        this.walkAccel = 1500;
        this.runAccel  = 2800;
        this.friction  = 1600;
        this.jumpVel   = -600;
        this.maxFall   = 750;
        this.kbDecay   = 850;
        this.droneTimer = 0;
        this.droneUsedThisStock = false;
        this.droneFiredThisAttack = false;
        this.projectileFiredThisAttack = false;
        this.dodgeSparks = false;

        this.bulletCount = 0;
        this.maxBullets = 50;
        this.damageSinceLastBullet = 0;
        this.laserCooldown = 0;

        this.grenadeCooldown = 0;
        this.GRENADE_CD = 9;

        this.droneGrenadeTimer = 0;
        this.DRONE_GRENADE_INTERVAL = 13;
        this.droneFlashTimer = 0;
        this.droneBarrageQueued = false;
        this.downBBuffTimer = 0;
        this.downBUsedThisStock = false;
        this.DOWN_B_DURATION = 16;

        this._attackTable = Object.assign({}, ATTACKS);
        this._attackTable.neutralB_laser = {
            name: 'K_laser',
            damage: 6, baseKb: 100, kbScaling: 20, angleDeg: 0,
            startup: 0.03, active: 0.05, endlag: 0.08,
            color: '#00FFFF', hitbox: null,
            projectile: 'kuroko_laser'
        };

        this._attackTable.sideB = {
            name: 'K_grenade',
            damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
            startup: 0.2, active: 0.1, endlag: 0.3,
            color: '#FF4500', hitbox: null,
            projectile: 'kuroko_grenade'
        };

        this._attackTable.downB = {
            name: 'K_dodge',
            damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
            startup: 0.05, active: 0.3, endlag: 0.2,
            color: '#FFFFFF', hitbox: null,
            isDodge: true
        };

        this._attackTable.upB = {
            name: 'K_teleport',
            damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
            startup: 0.2, active: 0.15, endlag: 0.3,
            color: 'transparent',
            hitbox: null
        };

        this._attackTable.neutralB = {
            name: 'K_downB',
            damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
            startup: 0.1, active: 0.1, endlag: 0.2,
            color: '#FFD700',
            hitbox: null
        };
        
        this._attackTable.jab = {
            name: 'K_jab',
            damage: 5,
            baseKb: 150, 
            kbScaling: 30,
            angleDeg: -20,
            startup: 0.05, // 留ㅼ슦 鍮좊쫫 (0.1 -> 0.05)
            active: 0.1,   // (0.15 -> 0.1)
            endlag: 0.12,  // (0.2 -> 0.12)
            color: '#5bc0de',
            hitbox: p => ({ 
                x: p.x + (p.facing === 1 ? p.w : -50), 
                y: p.y + 5, 
                w: 55, 
                h: 30 
            })
        };

        this._attackTable.ftilt = {
            name: 'K_ftilt',
            damage: 9,
            baseKb: 240, 
            kbScaling: 35,
            angleDeg: -35,
            startup: 0.08,
            active: 0.12,
            endlag: 0.20,
            color: '#2c3e50',
            hitbox: p => ({ 
                x: p.x + (p.facing === 1 ? p.w : -50), 
                y: p.y + 5, 
                w: 50, 
                h: 30 
            })
        };

        this._attackTable.utilt = {
            name: 'K_utilt',
            damage: 8,
            baseKb: 220, 
            kbScaling: 38,
            angleDeg: -80,
            startup: 0.07, // 鍮좊Ⅸ 諛쒕룞
            active: 0.12,
            endlag: 0.18,
            color: '#2c3e50',
            hitbox: p => ({ 
                x: p.facing === 1 ? p.x - 5 : p.x - 10,
                y: p.y - 40,
                w: p.w + 15, 
                h: 50
            })
        };

        this._attackTable.dtilt = {
            name: 'K_dtilt',
            damage: 7,
            baseKb: 180, 
            kbScaling: 30,
            angleDeg: -15,
            startup: 0.06,
            active: 0.1,
            endlag: 0.15,
            color: '#2c3e50',
            hitbox: p => ({ 
                x: p.x + (p.facing === 1 ? p.w - 5 : -50), 
                y: p.y + p.h - 35,
                w: 60,
                h: 45
            })
        };

        this._attackTable.dash = {
            name: 'K_dash',
            damage: 8,
            baseKb: 200, 
            kbScaling: 35,
            angleDeg: -45,
            startup: 0.1, 
            active: 0.25,
            endlag: 0.2,
            color: '#5bc0de',
            hitbox: p => ({ 
                x: p.x + (p.facing === 1 ? 0 : -30), 
                y: p.y + p.h/2 - 10,
                w: p.w + 30,
                h: 30 
            })
        };

        this._attackTable.nair = {
            name: 'K_nair',
            damage: 6,
            baseKb: 150, 
            kbScaling: 30,
            angleDeg: 45,
            startup: 0.05, // 留ㅼ슦 鍮좊쫫
            active: 0.25,
endlag: 0.15,
            color: '#5bc0de',
            hitbox: p => ({ 
                x: p.x - 15, 
                y: p.y - 10, 
                w: p.w + 30,
                h: p.h + 20 
            })
        };

        this._attackTable.fair = {
            name: 'K_fair',
            damage: 9,
            baseKb: 210, 
            kbScaling: 35,
            angleDeg: 30,
            startup: 0.1,
            active: 0.15, 
            endlag: 0.2,
            color: '#2c3e50',
            hitbox: p => {
                let pr = 0;
                if (p.attackPhase === 'active') {
                    pr = Math.max(0, Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1.0));
                } else if (p.attackPhase === 'endlag') {
                    pr = 1.0;
                }
                const angle = -Math.PI / 2 + Math.PI * pr;
                const r = 40;
                const xOffset = Math.cos(angle) * r;
                const yOffset = Math.sin(angle) * r;
                const shiftX = p.facing === 1 ? 20 : -20;
                
                return {
                    x: p.x + p.w/2 + (p.facing === 1 ? xOffset : -xOffset) + shiftX - 40,
                    y: p.y + p.h/2 + yOffset - 40,
                    w: 80,
                    h: 80
                };
            }
        };

        this._attackTable.dair = {
            name: 'K_dair',
            damage: 8,
            baseKb: 180, 
            kbScaling: 35,
            angleDeg: 90,
            startup: 0.08,
            active: 0.15, 
            endlag: 0.15,
            color: '#2c3e50',
            hitbox: p => ({ 
                x: p.x + p.w/2 - 25, 
                y: p.y + p.h/2,
                w: 50,
                h: p.h/2 + 55
            })
        };

        this._attackTable.bair = {
            name: 'K_bair',
            damage: 10,
            baseKb: 240, 
            kbScaling: 40,
            angleDeg: -10,
            startup: 0.1, 
            active: 0.15, 
            endlag: 0.2,
            color: '#c0392b',
hitbox: p => ({ 
                x: p.x + (p.facing === 1 ? -60 : p.w),
                y: p.y + p.h/2 - 15, // 紐명넻 以묎컙
                w: 60,
                h: 30 
            })
        };

        this._attackTable.uair = {
            name: 'K_uair',
            damage: 7,
            baseKb: 160, 
            kbScaling: 35,
            angleDeg: -90,
            startup: 0.08, 
            active: 0.15, 
            endlag: 0.15,
            color: '#2c3e50',
            hitbox: p => ({ 
                x: p.x - 10, 
                y: p.y - 35,
                w: p.w + 20,
                h: 35 
            })
        };

        this._attackTable.fsmash = {
            name: 'K_fsmash',
            damage: 15,
            baseKb: 300, 
            kbScaling: 50,
            angleDeg: -25,
            startup: 0.15,
            active: 0.2, 
            endlag: 0.3,
            color: '#e74c3c',
            hitbox: p => {
                let pr = 0;
                if (p.attackPhase === 'active') {
                    pr = Math.max(0, Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1.0));
                }
                const push = 50 * Math.sin(pr * Math.PI);
                const stretch = 40 * Math.sin(pr * Math.PI);
                const baseW = 55 + stretch;
                return { 
                    x: p.x + (p.facing === 1 ? p.w / 2 + push : -baseW + p.w / 2 - push),
                    y: p.y + 10,
                    w: baseW,
                    h: 40 
                };
            }
        };

        this._attackTable.dsmash = {
            name: 'K_dsmash',
            damage: 13,
            baseKb: 260, 
            kbScaling: 45,
            angleDeg: -15,
            startup: 0.12, 
            active: 0.15, 
            endlag: 0.25,
            color: '#e74c3c',
            hitbox: p => {
                let pr = 0;
                if (p.attackPhase === 'active') {
                    pr = Math.max(0, Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1.0));
                }
                const stretch = 20 * (1 - pr);
                const baseW = p.w + 50 + stretch;
                return { 
                    x: p.x + p.w/2 - baseW/2,
                    y: p.y + p.h - 25,
                    w: baseW,
                    h: 25 
                };
            }
        };

        this._attackTable.usmash = {
            name: 'K_usmash',
            damage: 14,
            baseKb: 280, 
            kbScaling: 48,
            angleDeg: -85,
            startup: 0.14, 
            active: 0.18, 
            endlag: 0.25,
            color: '#e74c3c',
            hitbox: p => {
                let pr = 0;
                if (p.attackPhase === 'active') {
                    pr = Math.max(0, Math.min((p.attackPhaseTime - p.attackData.startup) / p.attackData.active, 1.0));
                }
                const yShift = 50 * Math.sin(pr * Math.PI);
                const hStretch = 30 * Math.sin(pr * Math.PI);
                return { 
                    x: p.x - 5, 
                    y: p.y - 60 - yShift,
                    w: p.w + 10,
                    h: 70 + hStretch
                };
            }
        };

        this.auraTimer = 0;
    }

    respawn() {
        super.respawn();
        this.droneTimer = 0;
        this.droneUsedThisStock = false;
        this.bulletCount = 0;
        this.damageSinceLastBullet = 0;
        this.grenadeCooldown = 0;
        this.laserCooldown = 0;
        this.droneGrenadeTimer = 0;
        this.droneFlashTimer = 0;
        this.droneBarrageQueued = false;
        this.downBBuffTimer = 0;
        this.downBUsedThisStock = false;
        this.defenseMult = 1.0;
        this.isSuperArmor = false;
    }

    startAttack(atkName) {
        this.droneFiredThisAttack = false;
        this.projectileFiredThisAttack = false;
        this.dodgeSparks = false;
        super.startAttack(atkName);
    }
    startSpecial(key) {
        if (key === 'neutralB') {
            if (!this.droneUsedThisStock) {
                this.droneUsedThisStock = true;
                this.droneTimer = 30;
                this.droneGrenadeTimer = 0;
                sparks.push({x: this.cx, y: this.cy - 60, life: 0.5, maxLife: 0.5, color: '#00FFFF', size: 100});
                return;
            }
            if (this.bulletCount > 0) {
                // update()의 난사 로직에서 처리하므로 여기선 startAttack을 호출하지 않아 이동 방해 방지
                return;
            }
            return;
        } else if (key === 'sideB') {
            if (this.grenadeCooldown > 0) return;
            this.grenadeCooldown = this.GRENADE_CD;
            this.startAttack('sideB');
            if (this.droneTimer > 0) {
                this.droneFlashTimer = 1.0;
                this.droneBarrageQueued = true;
                sparks.push({x: this.cx, y: this.cy - 60, life: 0.3, maxLife: 0.3, color: '#FF4500', size: 25});
            }
            return;
        } else if (key === 'downB') {
            if (this.downBBuffTimer > 0 || this.downBUsedThisStock) return;
            this.downBUsedThisStock = true;
            this.downBBuffTimer = this.DOWN_B_DURATION;
            this.defenseMult = 0.8;
            this.isSuperArmor = true;
            sparks.push({x: this.cx, y: this.cy, life: 0.4, maxLife: 0.4, color: '#555555', size: 50});
            sparks.push({x: this.cx, y: this.cy, life: 0.3, maxLife: 0.3, color: '#333333', size: 30});
            return;
        } else if (key === 'upB') {
            this.hasTeleported = false;
            this.teleportTargetDX = 0;
            this.teleportTargetDY = -360;
            this.teleportStartX = this.cx;
            this.teleportStartY = this.cy;
            this.startAttack('upB');
            return;
        }
        super.startSpecial(key);
    }

    onTargetHit(target, actualDamage) {
        this.damageSinceLastBullet += actualDamage;
        this._checkBulletCharge();
    }

    _checkBulletCharge() {
        let prevCount = this.bulletCount || 0;
        if (this.droneTimer > 0) {
            while (this.damageSinceLastBullet >= 5) {
                this.damageSinceLastBullet -= 5;
                this.bulletCount = Math.min((this.bulletCount || 0) + 2, this.maxBullets);
                if (typeof sparks !== 'undefined')
                    sparks.push({x: this.cx, y: this.cy - 20, life: 0.25, maxLife: 0.25, color: '#00FFFF', size: 18});
            }
        } else {
            while (this.damageSinceLastBullet >= 30) {
                this.damageSinceLastBullet -= 30;
                this.bulletCount = Math.min((this.bulletCount || 0) + 5, this.maxBullets);
                if (typeof sparks !== 'undefined')
                    sparks.push({x: this.cx, y: this.cy - 20, life: 0.25, maxLife: 0.25, color: '#FFD700', size: 22});
            }
        }
        if (this.bulletCount !== prevCount) {
            this.ammoShowTimer = 1.0;
        }
    }

    fireDroneBarrage(count) {
        if (this.droneTimer <= 0) return;

        // 남은 탄환의 50%를 추가 발사 (올림), 그만큼 탄환 소모
        const bonusShots = Math.ceil(this.bulletCount * 0.5);
        this.bulletCount = Math.max(0, this.bulletCount - bonusShots);
        if (bonusShots > 0) this.ammoShowTimer = 1.0;
        const totalCount = count + bonusShots;

        for (let i = 0; i < totalCount; i++) {
            setTimeout(() => {
                if (typeof projectiles === 'undefined') return;
                if (this.droneTimer <= 0) return;
                const dx = this.droneVisualX;
                const dy = this.droneVisualY;
                const speed = 600 + Math.random() * 200;
                let vx, vy;
                
                // 크로스파이어 타겟이 있으면 그 방향으로 정밀 조준
                if (this.droneTarget && this.damagePct >= 120) {
                    const tx = this.droneTarget.x + this.droneTarget.w / 2;
                    const ty = this.droneTarget.y + this.droneTarget.h / 2;
                    const angle = Math.atan2(ty - dy, tx - dx);
                    const spread = (Math.random() - 0.5) * 0.15; // 소량의 퍼짐
                    vx = Math.cos(angle + spread) * speed;
                    vy = Math.sin(angle + spread) * speed;
                } else {
                    let vOffset = 0;
                    if (typeof keys !== 'undefined') {
                        if (keys['ArrowUp']) vOffset = -25;
                        else if (keys['ArrowDown']) vOffset = 25;
                    }
                    const hAngleOffset = (Math.random() - 0.5) * 30;
                    const vDeg = (Math.random() - 0.5) * 10 + vOffset;
                    const baseAngle = this.facing === 1 ? 0 : 180;
                    const finalHAngle = (baseAngle + hAngleOffset) * Math.PI / 180;
                    vx = Math.cos(finalHAngle) * speed;
                    vy = Math.sin(vDeg * Math.PI / 180) * speed;
                }
                projectiles.push(new Projectile('drone_missile', dx, dy, this.facing, this, vx, vy));
                if (this === p1 && window.matchStats) window.matchStats.kurokoDroneMissiles = (window.matchStats.kurokoDroneMissiles || 0) + 1;
                sparks.push({x: dx, y: dy, life: 0.1, maxLife: 0.1, color: '#FFFFFF', size: 12});
            }, i * 80);
        }
    }
    fireDroneGrenade() {
        if (this.droneTimer <= 0) return;
        const droneX = this.droneVisualX;
        const droneY = this.droneVisualY;
        let proj = new Projectile('drone_grenade', droneX, droneY, this.facing, this);
        proj.vx = this.facing * 400;
        proj.vy = -250;
        projectiles.push(proj);
        sparks.push({x: droneX, y: droneY, life: 0.2, maxLife: 0.2, color: '#FF4500', size: 20});
    }

    fireDroneMissiles() {
        // 1~2회 발사, 회당 1~2발
        const rounds = Math.random() > 0.5 ? 2 : 1;
        for (let r = 0; r < rounds; r++) {
            setTimeout(() => {
                if (this.droneTimer <= 0) return;
                const droneX = this.droneVisualX;
                const droneY = this.droneVisualY;
                const shotsThisRound = Math.random() > 0.5 ? 2 : 1;
                for (let i = 0; i < shotsThisRound; i++) {
                    const speed = 700 + Math.random() * 200;
                    let vx, vy;
                    // 크로스파이어 타겟 있으면 정밀 조준
                    if (this.droneTarget && this.damagePct >= 120) {
                        const tx = this.droneTarget.x + this.droneTarget.w / 2;
                        const ty = this.droneTarget.y + this.droneTarget.h / 2;
                        const angle = Math.atan2(ty - droneY, tx - droneX);
                        const spread = (Math.random() - 0.5) * 0.12;
                        vx = Math.cos(angle + spread) * speed;
                        vy = Math.sin(angle + spread) * speed;
                    } else {
                        const hAngleOffset = (Math.random() * 30 - 15);
                        const vDeg = (Math.random() - 0.5) * 10;
                        const baseAngle = this.facing === 1 ? 0 : 180;
                        const finalHAngle = (baseAngle + hAngleOffset) * Math.PI / 180;
                        vx = Math.cos(finalHAngle) * speed;
                        vy = Math.sin(vDeg * Math.PI / 180) * speed;
                    }
                    projectiles.push(new Projectile('drone_missile', droneX, droneY, this.facing, this, vx, vy));
                    if (this === p1 && window.matchStats) window.matchStats.kurokoDroneMissiles = (window.matchStats.kurokoDroneMissiles || 0) + 1;
                    sparks.push({x: droneX, y: droneY, life: 0.1, maxLife: 0.1, color: '#FFFFFF', size: 15});
                }
            }, r * 120);
        }
    }

    update(delta) {
        if (this.droneVisualX === undefined) {
            this.droneVisualX = this.cx - this.facing * 35;
            this.droneVisualY = this.cy - 60;
        }
        // --- 드론 포지셔닝 AI ---
        let targetX = this.cx - this.facing * 35;
        let targetY = this.cy - 60;
        this.droneTarget = null; // 매 프레임 초기화
        
        // 120% 이상이고 드론이 소환돼 있을 때: 가장 가까운 적의 뒤로 이동
        if (this.damagePct >= 120 && this.droneTimer > 0) {
            let closestEnemy = null;
            let closestDist = 350; // 감지 범위 350px
            
            // 전역 변수 p1, p2, mobs 직접 사용
            const enemyPool = [];
            if (this.isP1) {
                if (typeof p2 !== 'undefined' && p2) enemyPool.push(p2);
            } else {
                if (typeof p1 !== 'undefined' && p1) enemyPool.push(p1);
            }
            if (typeof mobs !== 'undefined' && Array.isArray(mobs)) enemyPool.push(...mobs);
            for (const p of enemyPool) {
                if (!p || p === this) continue;
                if (p.state === 'dead_waiting' || p.state === 'respawn_platform') continue;
                const dist = Math.hypot((p.x + p.w/2) - this.cx, (p.y + p.h/2) - this.cy);
                if (dist < closestDist) {
                    closestDist = dist;
                    closestEnemy = p;
                }
            }
            
            if (closestEnemy) {
                const ex = closestEnemy.x + closestEnemy.w / 2;
                const ey = closestEnemy.y + closestEnemy.h / 2;
                // 쿠로코 기준 적의 방향 파악 후 반대(등 뒤)에 위치
                const dirToEnemy = ex >= this.cx ? 1 : -1;
                targetX = ex + dirToEnemy * 60;  // 적의 등 뒤 60px
                targetY = ey - 30;               // 적보다 약간 위
                this.droneTarget = closestEnemy; // 발사 각도용 타겟 저장
            }
        }
        
        this.droneVisualX += (targetX - this.droneVisualX) * 10 * delta;
        this.droneVisualY += (targetY - this.droneVisualY) * 10 * delta;

        if (true) { this._checkBulletCharge(); }

        if (this.droneTimer > 0) {
            this.droneTimer -= delta;
            if (this.droneTimer <= 0) {
                this.droneTimer = 0;
                sparks.push({x: this.cx, y: this.cy - 60, life: 0.2, maxLife: 0.2, color: '#FF0000', size: 50});
            }
        }

        if (this.droneTimer > 0 && this.isAttacking && this.attackPhase === 'active' && !this.droneFiredThisAttack
            && this._currentAttackKey !== 'neutralB' && this._currentAttackKey !== 'upB') {
            this.droneFiredThisAttack = true;
            this.fireDroneMissiles();
        }

        if (this.isAttacking && this.attackData && this.attackPhase === 'active' && !this.projectileFiredThisAttack) {
            if (this.attackData.projectile === 'kuroko_laser') {
                this.projectileFiredThisAttack = true;
                // 총열 끝: 로컬(gunX+48=53, gunY=2) → 월드(cx+facing*53, cy+2)
                const gunTipX = this.cx + this.facing * 53;
                const gunTipY = this.cy + 2;
                projectiles.push(new Projectile('kuroko_laser', gunTipX, gunTipY, this.facing, this));
                this.vx = -this.facing * 100;
            } else if (this.attackData.projectile === 'kuroko_grenade') {
                this.projectileFiredThisAttack = true;
                const grX = this.cx + this.facing * 53;
                const grY = this.cy + 2;
                let proj = new Projectile('kuroko_grenade', grX, grY, this.facing, this);
                proj.vx = this.facing * 400;
                proj.vy = -300;
                projectiles.push(proj);
            }
        }
        if (!this.isAttacking) {
            this.projectileFiredThisAttack = false;
            this.dodgeSparks = false;
        }

        if (this.isAttacking && this.attackData && this._currentAttackKey === 'upB') {
            this.vx = 0;
            this.vy = 0; // 체공 상태 유지

            if (this.attackPhase === 'active') {
                this.isInvincible = true;
                this.invincibleTimer = 0.1;
                
                // 방향키 감지
                let dx = 0;
                let dy = 0;
                if (keys['ArrowUp']) dy -= 1;
                if (keys['ArrowDown']) dy += 1;
                if (keys['ArrowLeft']) dx -= 1;
                if (keys['ArrowRight']) dx += 1;
                
                // 벡터 정규화 및 거리 설정
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist > 0) {
                    this.teleportTargetDX = (dx / dist) * 360;
                    this.teleportTargetDY = (dy / dist) * 360;
                } else {
                    // 방향키 미입력 시 제자리
                    this.teleportTargetDX = 0;
                    this.teleportTargetDY = 0;
                }
                
                // 좌우 이동 시 바라보는 방향 전환
                if (dx !== 0) this.facing = dx > 0 ? 1 : -1;
            } else if (this.attackPhase === 'endlag' && !this.hasTeleported) {
                this.hasTeleported = true;
                
                // 사라질 때(현재 위치) 이펙트
                if (typeof sparks !== 'undefined') {
                    for (let i = 0; i < 15; i++) {
                        sparks.push({
                            x: this.cx, 
                            y: this.cy, 
                            life: 0.3 + Math.random() * 0.2, 
                            maxLife: 0.5, 
                            color: '#00FFFF', 
                            size: 10 + Math.random() * 10
                        });
                    }
                }
                
                // 텔레포트 적용
                this.x += this.teleportTargetDX;
                this.y += this.teleportTargetDY;
                
                // 스테이지 바닥 밑으로 떨어지지 않게 보정 (위험 구역 보호)
                if (typeof currentStage !== 'undefined' && currentStage.mainFloor) {
                    const floorY = currentStage.mainFloor.y;
                    // 너무 깊숙히 땅에 박히지 않게
                    if (this.y > floorY + 100) this.y = floorY + 100;
                }
                
                // 나타날 때(새 위치) 이펙트
                if (typeof sparks !== 'undefined') {
                    for (let i = 0; i < 15; i++) {
                        sparks.push({
                            x: this.cx, 
                            y: this.cy, 
                            life: 0.3 + Math.random() * 0.2, 
                            maxLife: 0.5, 
                            color: '#00FFFF', 
                            size: 10 + Math.random() * 10
                        });
                    }
                }
            }
        }
        
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'dash') {
            if (this.attackPhase === 'active') {
                const progress = (this.attackPhaseTime - this.attackData.startup) / this.attackData.active;
                this.vx = this.facing * 450 * (1 - progress);
                if (Math.random() < 0.4 && typeof sparks !== 'undefined') {
                    sparks.push({x: this.x + this.w/2, y: this.y + this.h, life: 0.2, maxLife: 0.2, color: '#DDDDDD', size: 12});
                }
            }
        }

        if (true) {
            if (this.laserCooldown > 0) this.laserCooldown -= delta;

            if (this.grenadeCooldown > 0) {
                this.grenadeCooldown -= delta;
                if (this.grenadeCooldown <= 0) {
                    this.grenadeCooldown = 0;
                    this.hitFlashTimer = 0.1;
                }
            }

            if (this.downBBuffTimer > 0) {
                if (Math.random() < 0.25 && typeof sparks !== 'undefined') {
                    const color = Math.random() < 0.5 ? '#111111' : '#666666';
                    sparks.push({
                        x: this.x + Math.random() * this.w, 
                        y: this.y + Math.random() * this.h, 
                        life: 0.3, maxLife: 0.3, color: color, size: 4 + Math.random() * 6
                    });
                }
                this.downBBuffTimer -= delta;
                if (this.downBBuffTimer <= 0) {
                    this.downBBuffTimer = 0;
                    this.defenseMult = 1.0;
                    this.isSuperArmor = false;
                    sparks.push({x: this.cx, y: this.cy, life: 0.3, maxLife: 0.3, color: '#AAAAAA', size: 30});
                }
            }

            if (this.droneFlashTimer > 0) {
                this.droneFlashTimer -= delta;
                if (this.droneFlashTimer <= 0) {
                    this.droneFlashTimer = 0;
                    if (this.droneBarrageQueued) {
                        this.droneBarrageQueued = false;
                        this.fireDroneBarrage(17);
                    }
                }
            }

            if (this.droneTimer > 0) {
                this.droneGrenadeTimer += delta;
                if (this.droneGrenadeTimer >= this.DRONE_GRENADE_INTERVAL) {
                    this.droneGrenadeTimer = 0;
                    this.fireDroneGrenade();
                }
            } else {
                this.droneGrenadeTimer = 0;
            }
        }

        if (this.shootCooldown > 0) this.shootCooldown -= delta;
        if (this.gunRecoilTimer > 0) this.gunRecoilTimer -= delta;
        if (this.ammoShowTimer > 0) this.ammoShowTimer -= delta;
        
        const isDroneFlight = this.isAttacking && this._currentAttackKey === 'upB' && this.attackPhase === 'active';
        
        if (this.isP1 && typeof keys !== 'undefined' && keys['KeyC'] && !keys['ArrowDown'] && !keys['ArrowUp'] && !isDroneFlight && !this.isAttacking) {
            if (this.droneUsedThisStock && this.bulletCount > 0 && (this.shootCooldown || 0) <= 0 && this.state !== 'dead_waiting' && this.state !== 'respawn_platform' && this.state !== 'hitstun') {
                const isShotgun = this.damagePct >= 150;
                const bulletsToUse = isShotgun ? Math.min(this.bulletCount, 5) : 1;
                this.bulletCount -= bulletsToUse;
                this.shootCooldown = isShotgun ? 0.35 : 0.16; // Shotgun shoots slower
                this.ammoShowTimer = 1.0;
                this.gunRecoilTimer = 0.16;
                
                // 런앤건: 총열 끝에서 발사 (cx + facing*53, cy+2)
                const px = this.cx + this.facing * 53;
                const py = this.cy + 2;
                if (typeof Projectile !== 'undefined' && typeof projectiles !== 'undefined') {
                    if (isShotgun) {
                        for (let i = 0; i < bulletsToUse; i++) {
                            // 각도를 위아래로 약간씩 퍼지게 (-10, -5, 0, 5, 10도)
                            const spread = [-10, -5, 0, 5, 10];
                            const angle = spread[i] * Math.PI / 180;
                            const vx = this.facing * 1200 * Math.cos(angle);
                            const vy = 1200 * Math.sin(angle);
                            projectiles.push(new Projectile('kuroko_shotgun', px, py, this.facing, this, vx, vy));
                        }
                    } else {
                        projectiles.push(new Projectile('kuroko_laser', px, py, this.facing, this));
                    }
                }
            }
        }

        super.update(delta);

        if (this.state !== 'dead_waiting') {
            this.auraTimer += delta;
            if (this.auraTimer > 0.1) {
                this.auraTimer = 0;
                if (typeof darkSmokes !== 'undefined') {
                    darkSmokes.push({
                        x: this.x + Math.random() * this.w,
                        y: this.y + Math.random() * this.h,
                        vx: (Math.random() - 0.5) * 20,
                        vy: -20 - Math.random() * 20,
                        life: 0.5 + Math.random() * 0.5,
                        maxLife: 1.0,
                        size: 8 + Math.random() * 5
                    });
                }
            }
        }
    }

    draw(ctx) {
        if (this.state === 'dead_waiting') return;

        if (this.state === 'respawn_platform') {
            ctx.fillStyle = 'rgba(255,255,255,0.4)';
            ctx.fillRect(this.x - 10, this.y + this.h, this.w + 20, 10);
        }

        if (this.droneTimer > 0) {
            const scale = 1;
            const sc = { x: this.droneVisualX, y: this.droneVisualY + Math.sin(performance.now()/150) * 5 };
            
            // Draw drone body (H-shape / two squares with a connector)
            const dw = 8 * scale;  // wing width
            const dh = 16 * scale; // wing height
            const cw = 12 * scale; // connector width
            const ch = 6 * scale;  // connector height
            
            ctx.fillStyle = '#2980b9'; // Main drone color
            ctx.fillRect(sc.x - cw/2 - dw, sc.y - dh/2, dw, dh);
            // Right wing
            ctx.fillRect(sc.x + cw/2, sc.y - dh/2, dw, dh);
            // Connector
            ctx.fillStyle = '#34495e';
            ctx.fillRect(sc.x - cw/2, sc.y - ch/2, cw, ch);
            
            // Core
            ctx.fillStyle = '#00FFFF';
            ctx.beginPath();
            ctx.arc(sc.x, sc.y, 4, 0, Math.PI * 2);
            ctx.fill();
        }

        let bodyAlpha = 1.0;
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'upB') {
            if (this.attackPhase === 'startup') bodyAlpha = 1.0 - (this.attackPhaseTime / this.attackData.startup);
            else if (this.attackPhase === 'active') bodyAlpha = 0;
            else if (this.attackPhase === 'endlag') bodyAlpha = this.attackPhaseTime / this.attackData.endlag;
        }

        ctx.save();
        ctx.globalAlpha = bodyAlpha;

        const isDown = ['down', 'rolling', 'tech_attack', 'spot_dodge'].includes(this.state);
        const isFallen = isDown || this.state === 'hitstun' || this.state === 'aerial_recovery';
        const cx = this.x + this.w / 2;
        const cy = this.y + this.h / 2;
        
        if (isDown) {
            const dw = this.h + 12, dh = Math.round(this.w * 0.55);
            const dx = cx - dw/2, dy = this.y + this.h - dh;
            ctx.fillStyle = this.color;
            ctx.fillRect(dx, dy, dw, dh);
        } else if (this.state === 'hitstun' || this.state === 'aerial_recovery') {
            ctx.save(); ctx.translate(cx, cy); ctx.rotate(this.spinAngle || 0);
            ctx.fillStyle = this.color; ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            if (this.state === 'hitstun') {
                ctx.globalAlpha = 0.45; ctx.fillStyle = 'white';
                ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            } else {
                ctx.strokeStyle = '#f1c40f'; ctx.lineWidth = 2;
                ctx.strokeRect(-this.w/2, -this.h/2, this.w, this.h);
            }
            ctx.restore();
        }

        if (!isFallen) {
            if (this.isAttacking && this.attackData && this._currentAttackKey === 'dash') {
                ctx.save();
                ctx.translate(0, this.y + this.h);
                ctx.scale(1, 0.5);
                ctx.translate(0, -(this.y + this.h));
            }

            // 오라 (Aura)
            ctx.fillStyle = 'rgba(20, 30, 40, 0.7)';
            ctx.fillRect(this.x - 2, this.y - 2, this.w + 4, this.h + 4);

        // --- (2) 기본 몸체 ---
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.w, this.h);

        ctx.fillStyle = '#111';
        ctx.beginPath();
        if (this.facing === 1) {
            ctx.moveTo(this.x + 8, this.y);
            ctx.lineTo(this.x + 14, this.y - 12);
            ctx.lineTo(this.x + 20, this.y);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(this.x + 22, this.y);
            ctx.lineTo(this.x + 28, this.y - 14);
            ctx.lineTo(this.x + 34, this.y);
            ctx.fill();
        } else {
            ctx.moveTo(this.x + this.w - 8, this.y);
            ctx.lineTo(this.x + this.w - 14, this.y - 12);
            ctx.lineTo(this.x + this.w - 20, this.y);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(this.x + this.w - 22, this.y);
            ctx.lineTo(this.x + this.w - 28, this.y - 14);
            ctx.lineTo(this.x + this.w - 34, this.y);
            ctx.fill();
        }


        const dressTopY = this.y + this.h * 0.55;
        const frontX    = this.facing === 1 ? this.x + this.w : this.x;
        const backX     = this.facing === 1 ? this.x           : this.x + this.w;
        const f = this.facing;

const backBottomX = backX - f * 6;
        const backBottomY = this.y + this.h + 8;

        ctx.fillStyle = '#080d11';
        ctx.beginPath();
        ctx.moveTo(backBottomX,          backBottomY);
        ctx.lineTo(backBottomX - f * 14, this.y + this.h + 24);
        ctx.lineTo(backBottomX - f * 6,  backBottomY + 4);
        ctx.fill();

        ctx.fillStyle = '#111a22';
        ctx.beginPath();
        ctx.moveTo(backX - f * 2,        dressTopY + 4);
        ctx.lineTo(backBottomX,          backBottomY);
        ctx.lineTo(backBottomX - f * 9,  this.y + this.h + 16);
        ctx.fill();

        ctx.fillStyle = '#1c2833';
        ctx.beginPath();
        ctx.moveTo(backX  - f * 2, dressTopY);
        ctx.lineTo(frontX + f * 2, dressTopY);
        ctx.lineTo(frontX + f * 2, this.y + this.h);
        ctx.lineTo(backBottomX,    backBottomY);
        ctx.fill();

        ctx.fillStyle = '#FFFFFF';
        if (this.facing === 1) {
            ctx.fillRect(this.x + this.w - 11, this.y + 7, 6, 5);
        } else {
            ctx.fillRect(this.x + 5, this.y + 7, 6, 5);
        }

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(this.facing, 1);
        
        let gunX = 5; 
        let gunY = 2;

        let gunAngle = 0;
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'jab') {
const d = this.attackData;
            const t = this.attackPhaseTime;
            let thrust = 0;
            
            if (this.attackPhase === 'startup') {
                thrust = 25 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                thrust = 25;
            } else if (this.attackPhase === 'endlag') {
                const endlagStart = d.startup + d.active;
                thrust = 25 * (1 - (t - endlagStart) / d.endlag);
            }
            gunX += Math.max(0, thrust);
            gunAngle = 0;
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'ftilt') {
const d = this.attackData;
            const t = this.attackPhaseTime;
            
            if (this.attackPhase === 'startup') {
                gunAngle = Math.PI * (t / d.startup);
                gunX += 15 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                gunAngle = Math.PI;
                gunX += 30;
            } else if (this.attackPhase === 'endlag') {
const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunAngle = Math.PI * (1 - progress);
                gunX += 30 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'utilt') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            const startAngle = -Math.PI * 0.8;
            const activeAngle = Math.PI * 0.6;
            
            if (this.attackPhase === 'startup') {
                gunY -= 15 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                gunAngle = activeAngle;
                gunY -= 20; 
            } else if (this.attackPhase === 'endlag') {
const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunAngle = activeAngle * (1 - progress);
                gunY -= 20 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dtilt') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            const startAngle = Math.PI * 0.5;
            const activeAngle = Math.PI * 1.3;
            
            if (this.attackPhase === 'startup') {
                gunAngle = startAngle + (activeAngle - startAngle) * (t / d.startup);
                gunY += 5 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                gunAngle = activeAngle;
                gunY += 5; 
            } else if (this.attackPhase === 'endlag') {
                const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunAngle = activeAngle + (Math.PI * 2 - activeAngle) * progress;
                gunY += 5 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dash') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            if (this.attackPhase === 'startup') {
                gunAngle = 0;
                gunX += 30 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                gunAngle = 0;
                gunX += 30;
            } else if (this.attackPhase === 'endlag') {
                const endlagStart = d.startup + d.active;
                gunAngle = 0;
                gunX += 30 * (1 - (t - endlagStart) / d.endlag);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'nair') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            const totalSpinTime = d.startup + d.active;
            if (t <= totalSpinTime) {
                gunAngle = (Math.PI * 4) * (t / totalSpinTime);
                gunX += 5;
            } else {
                const progress = (t - totalSpinTime) / d.endlag;
                gunAngle = gunAngle * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'fair') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            const totalActiveTime = d.startup + d.active;
            if (t <= totalActiveTime) {
let pr = 0;
                if (t > d.startup) {
                    pr = (t - d.startup) / d.active;
                }
                const angle = -Math.PI / 2 + Math.PI * pr;
                const r = 35;
                gunAngle = Math.PI * 2 * (t / totalActiveTime); 
                
                gunX = 5 + Math.cos(angle) * r;
                gunY = 2 + Math.sin(angle) * r;
            } else {
                const progress = (t - totalActiveTime) / d.endlag;
                gunAngle = (Math.PI * 2) * (1 - progress);
                gunX = 5 + Math.cos(Math.PI / 2) * 35 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dair') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            gunAngle = -Math.PI / 2;
            
            if (this.attackPhase === 'startup') {
                gunY -= 15 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                gunY += 35;
            } else if (this.attackPhase === 'endlag') {
const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunAngle = (-Math.PI / 2) * (1 - progress);
                gunY = 35 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'bair') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            gunAngle = Math.PI;
            
            if (this.attackPhase === 'startup') {
                gunX += 15 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                gunX -= 35;
            } else if (this.attackPhase === 'endlag') {
const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunAngle = Math.PI * (1 - progress);
                gunX = -35 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'uair') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            gunAngle = 0;
            
            if (this.attackPhase === 'startup') {
                gunY += 5 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
            } else if (this.attackPhase === 'endlag') {
const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunY = -35 * (1 - progress);
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'fsmash') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            gunAngle = 0;
            
            if (this.attackPhase === 'startup') {
                gunX -= 25 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                const progress = t / d.active;
                gunX += 50 * Math.sin(progress * Math.PI); 
            } else if (this.attackPhase === 'endlag') {
                const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunX = 0; 
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'dsmash') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            gunAngle = 0;
            
            if (this.attackPhase === 'startup') {
                gunY -= 20 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                const progress = t / d.active;
                gunY += 30 * Math.sin(progress * Math.PI);
            } else if (this.attackPhase === 'endlag') {
                const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunY = 0;
            }
        } else if (this.isAttacking && this.attackData && this._currentAttackKey === 'usmash') {
            const d = this.attackData;
            const t = this.attackPhaseTime;
            
            gunAngle = Math.PI * 0.5; 
            
            if (this.attackPhase === 'startup') {
                gunY += 15 * (t / d.startup);
            } else if (this.attackPhase === 'active') {
                const progress = t / d.active;
                gunY -= 50 * Math.sin(progress * Math.PI);
            } else if (this.attackPhase === 'endlag') {
                const endlagStart = d.startup + d.active;
                const progress = (t - endlagStart) / d.endlag;
                gunY = 0;
            }
        } else if (this.isChargingSmash) {
if (this.smashKey === 'fsmash') {
                gunAngle = 0;
                gunX -= 25;
            } else if (this.smashKey === 'dsmash') {
                gunAngle = 0;
                gunY -= 20;
            } else if (this.smashKey === 'usmash') {
                gunAngle = Math.PI * 0.5;
                gunY += 15;
            }
        } else if (this.state === 'idle') {
            gunAngle = Math.PI / 4; 
        } else if (this.state === 'walk' || this.state === 'run') {
            gunAngle = -Math.PI / 24;
        }

        if (this.gunRecoilTimer > 0) {
            gunAngle = 0; // forward
            const recoilProgress = this.gunRecoilTimer / 0.16;
            gunX -= 5 * recoilProgress;
            gunAngle -= 0.3 * recoilProgress;
        }

        ctx.translate(gunX, gunY);
        ctx.rotate(gunAngle);
        ctx.translate(-gunX, -gunY);
        
        ctx.strokeStyle = '#111';
        ctx.lineWidth = 3;
        ctx.strokeRect(gunX - 22, gunY - 2, 10, 8);
        ctx.fillStyle = '#111';
        ctx.fillRect(gunX - 24, gunY - 2, 2, 10);

        ctx.fillRect(gunX - 12, gunY - 3, 22, 8);
        
        ctx.fillStyle = '#5bc0de';
        ctx.fillRect(gunX - 8, gunY - 1, 4, 1);
        ctx.fillRect(gunX + 2, gunY - 1, 6, 1);
        
        ctx.fillStyle = '#1a252f';
        ctx.fillRect(gunX + 10, gunY - 2, 14, 6);
        
        // 珥앹뿴 (Barrel)
        ctx.fillStyle = '#111';
        ctx.fillRect(gunX + 24, gunY, 8, 2); 

        ctx.fillRect(gunX + 32, gunY - 3, 16, 8);
        ctx.fillStyle = '#5bc0de';

        ctx.fillStyle = '#111';
        ctx.fillRect(gunX - 6, gunY - 8, 12, 5);
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.moveTo(gunX - 2, gunY + 5);
        ctx.lineTo(gunX + 4, gunY + 5);
        ctx.lineTo(gunX + 6, gunY + 18);
        ctx.lineTo(gunX - 1, gunY + 17);
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(gunX - 10, gunY + 5);
        ctx.lineTo(gunX - 5, gunY + 5);
        ctx.lineTo(gunX - 7, gunY + 14);
        ctx.lineTo(gunX - 12, gunY + 14);
        ctx.fill();
        
        ctx.fillRect(gunX + 14, gunY + 4, 4, 8);
        ctx.fillStyle = '#5bc0de';

        ctx.restore();
        
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'dash') {
            ctx.restore();
        }
        
        } // End of !isFallen block

        ctx.restore(); // Restore globalAlpha for body fade

        // --- Draw Portal for Teleport (upB) ---
        if (this.isAttacking && this.attackData && this._currentAttackKey === 'upB') {
            const d = this.attackData;
            let portalScale = 0;
            let portalX = this.cx;
            let portalY = this.cy;
            
            if (this.attackPhase === 'startup') {
                portalScale = this.attackPhaseTime / d.startup;
                portalX = this.teleportStartX;
                portalY = this.teleportStartY;
            } else if (this.attackPhase === 'active') {
                portalScale = 1;
                portalX = this.teleportStartX;
                portalY = this.teleportStartY;
            } else if (this.attackPhase === 'endlag') {
                portalScale = 1 - (this.attackPhaseTime / d.endlag);
                portalX = this.cx;
                portalY = this.cy;
            }
            
            if (portalScale > 0) {
                ctx.save();
                ctx.translate(portalX, portalY);
                // 회전하는 포탈
                ctx.rotate(Date.now() / 200);
                
                // 포탈 배경 (어두운 심연)
                ctx.fillStyle = '#0a192f';
                ctx.beginPath();
                ctx.arc(0, 0, 45 * portalScale, 0, Math.PI * 2);
                ctx.fill();
                
                // 포탈 테두리 (시안색 빛)
                ctx.strokeStyle = '#00ffff';
                ctx.lineWidth = 4 * portalScale;
                ctx.stroke();
                
                // 내부 소용돌이 이펙트
                ctx.strokeStyle = 'rgba(0, 255, 255, 0.5)';
                ctx.lineWidth = 2 * portalScale;
                ctx.beginPath();
                ctx.arc(0, 0, 30 * portalScale, 0, Math.PI * 1.5);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(0, 0, 15 * portalScale, Math.PI, Math.PI * 2.5);
                ctx.stroke();
                
                ctx.restore();
            }
        }

        if (this.downBBuffTimer > 0) {
            ctx.save();
            ctx.translate(cx, cy);
            const time = performance.now() / 1000;
            const rings = 3;
            for (let i = 0; i < rings; i++) {
                ctx.rotate(time * 3 + i * Math.PI * 2 / rings);
                ctx.beginPath();
                ctx.ellipse(0, 0, 45 + Math.sin(time * 5 + i) * 10, 20 + Math.cos(time * 4 + i) * 5, 0, 0, Math.PI * 2);
                ctx.strokeStyle = i % 2 === 0 ? 'rgba(80, 80, 80, 0.8)' : 'rgba(20, 20, 20, 0.8)';
                ctx.lineWidth = 3 + Math.sin(time * 8 + i) * 2;
                ctx.stroke();
            }
            ctx.restore();
        }

        if (this.state === 'shield') {
            const r = 15 + (this.shieldHp / this.shieldMax) * 40;
            ctx.save();
            ctx.globalAlpha = 0.4 + (this.shieldHp / this.shieldMax) * 0.4;
            ctx.fillStyle = '#2c3e50';
            ctx.beginPath();
            ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.lineWidth = 3;
            ctx.strokeStyle = 'white';
            ctx.stroke();
            ctx.restore();
        }

if (this.isAttacking && this.attackPhase === 'active' && this.activeHitbox) {
            const hitboxes = Array.isArray(this.activeHitbox) ? this.activeHitbox : [this.activeHitbox];
            const col = this.attackData && this.attackData.color ? this.attackData.color : '#ffffff';
            const progress = Math.min((this.attackPhaseTime - this.attackData.startup) / this.attackData.active, 1.0);
            
            ctx.save();
            for (let hb of hitboxes) {
                if (!hb) continue;
                let renderX = hb.x, renderY = hb.y, renderW = hb.w, renderH = hb.h;
                
                ctx.save();
                if (this._currentAttackKey === 'utilt') {
                    const pCx = this.x + this.w/2, pCy = this.y + this.h/2;
                    ctx.translate(pCx, pCy);
                    ctx.rotate(this.facing * (-Math.PI * 1.0 * progress + Math.PI * 0.5)); 
                    ctx.translate(-pCx, -pCy);
                    renderH += 20 * (1 - progress);
                } else if (this._currentAttackKey === 'dair') {
                    renderH += 10 * (1 - progress); 
                } else if (this._currentAttackKey === 'fair') {
                    renderY += 20 * Math.sin(progress * Math.PI);
                    renderH += 15 * (1 - progress);
                } else if (this._currentAttackKey === 'bair') {
                    const push = 25 * Math.sin(progress * Math.PI);
                    renderX -= this.facing * push;
                    renderW += 15 * Math.sin(progress * Math.PI);
                } else if (this._currentAttackKey === 'uair') {
                    renderY -= 30 * Math.sin(progress * Math.PI);
                    renderH += 10 * (1 - progress);

                } else if (this._currentAttackKey === 'dsmash') {
                    renderY += 30 * Math.sin(progress * Math.PI);
                    const stretch = 20 * (1 - progress);
                    renderW += stretch;
                    renderX -= stretch / 2;
                } else if (this._currentAttackKey === 'usmash') {
const pCx = this.x + this.w/2, pCy = this.y + this.h/2;
                    ctx.translate(pCx, pCy);
                    renderY -= 50 * Math.sin(progress * Math.PI); 
                    renderH += 30 * Math.sin(progress * Math.PI); 
                    renderW += 5 * (1 - progress); 
                    ctx.translate(-pCx, -pCy);
                } else if (this._currentAttackKey === 'dtilt') {
const pCx = this.x + this.w/2, pCy = this.y + this.h/2;
                    ctx.translate(pCx, pCy);
                    ctx.rotate(this.facing * (-Math.PI * 0.8 * progress + Math.PI * 0.4));
                    ctx.translate(-pCx, -pCy);
                    renderH += 20 * (1 - progress);
                    renderY += 15 * Math.sin(progress * Math.PI);
                } else if (this._currentAttackKey === 'nair') {
                    const pCx = this.x + this.w/2, pCy = this.y + this.h/2;
                    ctx.translate(pCx, pCy);
                    ctx.rotate(this.facing * (Math.PI * 2 * progress));
                    ctx.translate(-pCx, -pCy);
                    renderW += 10; renderH += 10;
                    ctx.globalAlpha = 0.4 * (1 - progress);
                } else {
const push = 15 * Math.sin(progress * Math.PI);
                    renderX += this.facing * push;
                }

                ctx.globalAlpha = 0.6 * (1 - progress); 
                ctx.fillStyle = col;
                ctx.fillRect(renderX, renderY, renderW, renderH);
                
                ctx.globalAlpha = 1.0 * (1 - Math.pow(progress, 2));
                ctx.strokeStyle = 'white';
                ctx.lineWidth = 2 + 3 * (1 - progress);
                ctx.strokeRect(renderX, renderY, renderW, renderH);
                ctx.restore();
            }
            ctx.restore();
        }

        if (this.ammoShowTimer > 0) {
            ctx.save();
            const fadeRatio = Math.min(this.ammoShowTimer, 1.0);
            ctx.globalAlpha = fadeRatio;
            ctx.fillStyle = '#00FFFF';
            ctx.font = 'bold 14px Arial';
            ctx.textAlign = 'center';
            ctx.strokeStyle = 'rgba(0,0,0,0.8)';
            ctx.lineWidth = 3;
            const textY = this.y - 28 - (1 - fadeRatio) * 8;
            const text = this.bulletCount + ' / ' + this.maxBullets;
            ctx.strokeText(text, this.cx, textY);
            ctx.fillText(text, this.cx, textY);
            ctx.restore();
        }
    }
}

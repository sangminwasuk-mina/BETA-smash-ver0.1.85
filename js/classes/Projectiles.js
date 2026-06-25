class Projectile {
    constructor(type, x, y, facing, owner, customVx = null, customVy = null) {
        this.type = type;
        this.x = x; this.y = y;
        this.facing = facing;
        this.owner = owner;
        this.active = true;
        this.lifeTimer = 0;

        if (type === 'fireball') {
            this.w = 16; this.h = 16;
            this.vx = facing * 400;
            this.vy = 0;
            this.gravity = 1200;
            this.bounce = 0.8;
            this.maxLife = 2.0;
        } else if (type === 'water') {
            this.w = 20; this.h = 20;
            this.vx = facing * 600;
            this.vy = 0;
            this.gravity = 200;
            this.bounce = 0;
            this.maxLife = 0.4;
        } else if (type === 'bullet') {
            this.w = 12; this.h = 4;
            this.vx = facing * 1200; // 매우 빠른 속도
            this.vy = 0;
            this.gravity = 0; // 일직선
                this.bounce = 0;
            this.maxLife = 0.8;
            this.damage = 2;
            this.baseKb = 80;
            this.kbScaling = 0; // 띄우기만 하고 멀리 안 날아감
                this.angleDeg = -80; // 살짝 위로 띄우는 각도
            this.color = '#f1c40f';
        } else if (type === 'drone_missile') {
            this.w = 14; this.h = 6;
            this.vx = typeof customVx === 'number' ? customVx : facing * 800;
            this.vy = typeof customVy === 'number' ? customVy : 0;
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 2.0;
            this.damage = 3;
            this.baseKb = 100;
            this.kbScaling = 5;
            this.angleDeg = -30;
            this.color = '#e74c3c'; // Red missile
        } else if (type === 'drone_grenade' || type === 'kuroko_grenade') {
            this.w = type === 'kuroko_grenade' ? 16 : 12; 
            this.h = type === 'kuroko_grenade' ? 16 : 12;
            
            let defaultVx = 0, defaultVy = 0;
            if (type === 'drone_grenade') {
                    const angleOffset = (Math.random() * 40 - 20); // ±20도 확산
                defaultVx = facing * (345 + Math.random() * 115);
                defaultVy = -300 - Math.random() * 100;
                this.gravity = 800;
            } else {
                defaultVx = facing * (300 + Math.random() * 100);
                defaultVy = -300 - Math.random() * 100;
                this.gravity = 800;
            }
            
            this.bounce = 0;
            this.maxLife = 4.0;
            this.damage = 0;
            this.baseKb = 0;
            this.kbScaling = 0;
            this.angleDeg = 0;
            this.color = '#111111';
            
            this.vx = typeof customVx === 'number' ? customVx : defaultVx;
            this.vy = typeof customVy === 'number' ? customVy : defaultVy;
        } else if (type === 'bella_flame') {
            this.w = 30; this.h = 30;
            this.vx = facing * 500;
            this.vy = 0;
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 0.25; // 짧은 사거리
                this.damage = 2;
            this.baseKb = 50;
            this.kbScaling = 0; // ????��?�??�백 ??��??�링 0
            this.angleDeg = -10;
            this.color = '#9b59b6';
        } else if (type === 'bella_explosion') {
            this.w = 120; this.h = 120;
            this.vx = 0;
            this.vy = 0;
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 0.2; // 0.2초간 머무르는 ??�� ?�펙???�정
            this.damage = 15;
            this.baseKb = 350;
            this.kbScaling = 50;
            this.angleDeg = -45;
            this.color = '#e74c3c';
        } else if (type === 'explosion') {
            this.w = 140; this.h = 140;
            this.vx = 0; this.vy = 0;
            this.gravity = 0; this.bounce = 0;
            this.maxLife = 0.25;
            this.damage = 11; this.baseKb = 110; this.kbScaling = 10; this.angleDeg = -45;
            this.color = '#ff6600';
        } else if (type === 'kuroko_laser') {
            this.w = 14; this.h = 4;
            this.vx = facing * 1300;
            this.vy = 0;
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 0.7;
            this.damage = 2;
            this.baseKb = 70;
            this.kbScaling = 8;
            this.angleDeg = 0;
            this.color = '#BBBBBB';
        } else if (type === 'kuroko_shotgun') {
            this.w = 16; this.h = 6;
            this.vx = typeof customVx === 'number' ? customVx : facing * 1200;
            this.vy = typeof customVy === 'number' ? customVy : 0;
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 0.25; 
            this.damage = 5; 
            this.baseKb = 200; 
            this.kbScaling = 25;
            this.angleDeg = 0;
            this.color = '#FFA500';
        } else if (type === 'ner_slash') {
            this.w = 60; this.h = 80;
            this.vx = facing * 800;
            this.vy = 0;
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 0.3; // 짧은 사거리
            this.damage = 8;
            this.baseKb = 80;
            this.kbScaling = 2.0;
            this.angleDeg = 30; // 약간 위로 띄움
            this.color = '#ffffff'; // 은빛/흰색 참격
        } else if (type === 'ner_halberd_strike') {
            this.w = 80; this.h = 160; // 거대한 빛의 할버드 (크기 조절됨)
            this.vx = facing * 600; // 대각선 앞으로
            this.vy = 1200; // 빠르게 아래로
            this.gravity = 0;
            this.bounce = 0;
            this.maxLife = 0.4;
            this.damage = 18;
            this.baseKb = 120;
            this.kbScaling = 4.0;
            this.angleDeg = 90; // 스탬프 (메테오) 효과: 아래로 내리꽂음
            this.color = '#ffffff'; // 흰색/은빛
        } else if (type === 'callisto_impalement') {
            this.w = 20; this.h = 240; // 폭은 좁고(20) 높이는 긴(240) 가시
            this.vx = 0; this.vy = 0;
            this.gravity = 0; // 이미 꽂힌 상태로 바닥에 고정
            this.bounce = 0;
            this.maxLife = 6.0; // 속박 시간과 동일하게 6.0초간 잔류
            this.damage = 0; // 찌르기 판정 데미지는 downB에서 처리됨
            this.baseKb = 0;
            this.kbScaling = 0;
            this.angleDeg = 0;
            this.color = '#8b0000'; // 핏빛
        } else if (type === 'callisto_trap') {
            this.w = 50; this.h = 20; // 바닥에 깔리는 작은 히트박스
            this.vx = 0; this.vy = 0;
            this.gravity = 1500; // 바닥에 떨어져야 함
            this.bounce = 0;
            this.maxLife = 5.0; // 5초간 잔류
            this.damage = 15;
            this.baseKb = 0;
            this.kbScaling = 0;
            this.angleDeg = 0;
            this.color = '#8b0000'; // 핏빛
            this.isTriggered = false; // 발동 여부
        } else {
            this.w = 10; this.h = 10;
            this.vx = 0; this.vy = 0;
            this.gravity = 0; this.bounce = 0; this.maxLife = 0.1;
            this.damage = 0; this.baseKb = 0; this.kbScaling = 0; this.angleDeg = 0;
        }
    }

    update(delta) {
        this.lifeTimer += delta;
        if (this.lifeTimer >= this.maxLife) { this.active = false; return; }

        this.vy += this.gravity * delta;
        this.x += this.vx * delta;
        this.y += this.vy * delta;

        // 바닥 충돌 (메인 바닥 기준)
        const mf = currentStage.mainFloor;
        // 폭발 이펙트류 및 관통형 참격 발사체는 바닥에 닿아도 사라지지 않음
        if (this.type !== 'explosion' && this.type !== 'bella_explosion' && this.type !== 'ner_slash' && this.type !== 'ner_halberd_strike' && this.type !== 'callisto_trap' && this.type !== 'callisto_impalement') {
            if (this.vy >= 0 && this.y + this.h >= mf.y && this.y + this.h <= mf.y + 60 && this.x + this.w > mf.x && this.x < mf.x + mf.w) {
                this.y = mf.y - this.h;
                if (this.bounce > 0) {
                    this.vy = -this.vy * this.bounce;
                } else if (this.type === 'drone_grenade' || this.type === 'kuroko_grenade') {
                    this.explode();
                } else {
                    this.active = false;
                }
            }
        } else if (this.type === 'callisto_trap') {
            // 트랩은 바닥에 닿으면 착지하여 멈춤
            if (this.vy >= 0 && this.y + this.h >= mf.y && this.y + this.h <= mf.y + 60 && this.x + this.w > mf.x && this.x < mf.x + mf.w) {
                this.y = mf.y - this.h;
                this.vy = 0;
            }
        }
    }

    explode() {
        if (!this.active) return;
        this.active = false;
        
        if (this.type === 'drone_grenade' || this.type === 'kuroko_grenade') {
            const p = new Projectile('explosion', this.x + this.w/2 - 70, this.y + this.h/2 - 70, this.facing, this.owner);
            p.w = 140; p.h = 140;
            p.damage = 11; p.baseKb = 110; p.kbScaling = 10; p.angleDeg = -45;
            p.maxLife = 0.25;
            projectiles.push(p);
        }
    }

    draw(ctx) {
        ctx.beginPath(); // 이전 캔버스 패스 초기화 (연결선 버그 방지)
        if (this.type === 'fireball') {
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.arc(this.x + this.w/2, this.y + this.h/2, this.w/2, 0, Math.PI*2);
            ctx.fill();
        } else if (this.type === 'water') {
            ctx.fillStyle = 'rgba(52, 152, 219, 0.6)';
            ctx.fillRect(this.x, this.y, this.w, this.h);
        } else if (this.type === 'callisto_impalement') {
            // 거대한 피와 뼈의 창을 그림 (가늘고 흰 뼈 베이스 + 붉은 살점)
            const cx = this.x + this.w / 2;
            const baseY = this.y + this.h;
            const tipY = this.y - 60; // 화면 위로 더 길게 솟구침
            
            ctx.save();
            ctx.translate(cx, baseY);
            ctx.rotate(this.facing === 1 ? Math.PI/12 : -Math.PI/12); // 대각선으로 살짝 기울어짐
            
            // 1. 하얗고 날카로운 뼈대 (Bone Base)
            ctx.fillStyle = '#f0f0e6'; // 밝은 흰 뼈 색
            ctx.beginPath();
            ctx.moveTo(0, tipY - baseY); // 매우 뾰족한 끝
            ctx.lineTo(8, 1000); // 바닥 깊숙히 끝없이 뻗음
            ctx.lineTo(-8, 1000);
            ctx.closePath();
            ctx.fill();
            
            // 2. 뼈에 엉겨붙은 붉은 살점 (Flesh attached to bone)
            ctx.fillStyle = '#8b0000'; // 검붉은 피 색상
            ctx.beginPath();
            ctx.moveTo(0, tipY - baseY + 60); // 뼈 끝부분 약간 아래부터 살점 시작
            
            // 뼈 주변을 감싸는 얇고 울퉁불퉁한 살점 표현
            ctx.quadraticCurveTo(12, -150, 4, -100);
            ctx.quadraticCurveTo(15, -60, 6, 0);
            ctx.lineTo(-6, 0);
            ctx.quadraticCurveTo(-15, -60, -4, -100);
            ctx.quadraticCurveTo(-12, -150, 0, tipY - baseY + 60);
            ctx.closePath();
            ctx.fill();
            
            // 3. 살점과 뼈를 가로지르는 균열 및 힘줄 (Veins/Cracks)
            ctx.strokeStyle = '#2c0000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(2, tipY - baseY + 80);
            ctx.lineTo(4, -130);
            ctx.lineTo(-3, -90);
            ctx.lineTo(2, -40);
            ctx.stroke();
            
            ctx.restore();
            
        } else if (this.type === 'callisto_trap') {
            // 구버전 트랩 (현재 미사용이나 유지)
            if (this.isTriggered) {
                // 적중 시 바닥에서 솟아오른 거대한 뼈 가시
                ctx.fillStyle = '#f5f0e6'; // 뼈 색깔
                ctx.beginPath();
                ctx.moveTo(this.x + this.w / 2, this.y - 120); // 뾰족한 끝 (아주 높게)
                ctx.lineTo(this.x + this.w, this.y + this.h);
                ctx.lineTo(this.x, this.y + this.h);
                ctx.fill();
                ctx.strokeStyle = '#8b0000';
                ctx.lineWidth = 2;
                ctx.stroke();
            } else {
                // 대기 중: 바닥에 작게 튀어나온 뼈/피 더미
                ctx.fillStyle = '#8b0000';
                ctx.fillRect(this.x, this.y, this.w, this.h);
                ctx.fillStyle = '#f5f0e6';
                ctx.beginPath();
                ctx.moveTo(this.x + 10, this.y - 10);
                ctx.lineTo(this.x + 20, this.y + this.h);
                ctx.lineTo(this.x, this.y + this.h);
                ctx.fill();
            }
        } else if (this.type === 'bullet') {
            ctx.fillStyle = this.color || '#f1c40f';
            ctx.fillRect(this.x, this.y, this.w, this.h);
            // 빠른 궤적???현?는 ?색 ??
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
            ctx.fillRect(this.x + (this.facing===1 ? 2 : 0), this.y + 1, this.w - 2, this.h - 2);
        } else if (this.type === 'kuroko_laser') {
            ctx.fillStyle = this.color || '#BBBBBB';
            ctx.fillRect(this.x, this.y, this.w, this.h);
            ctx.fillStyle = '#00ffff';
            ctx.fillRect(this.x + (this.facing===1 ? 2 : 0), this.y + 1, this.w - 2, this.h - 2);
        } else if (this.type === 'kuroko_shotgun') {
            ctx.save();
            ctx.translate(this.x + this.w/2, this.y + this.h/2);
            ctx.rotate(Math.atan2(this.vy, this.vx));
            ctx.fillStyle = this.color || '#FFA500';
            ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            ctx.fillStyle = '#FFFFAA';
            ctx.fillRect(-this.w/2 + 2, -this.h/2 + 1, this.w - 4, this.h - 2);
            ctx.restore();
        } else if (this.type === 'ner_slash') {
            ctx.save();
            ctx.translate(this.x + this.w/2, this.y + this.h/2);
            ctx.scale(this.facing, 1);
            
            ctx.fillStyle = this.color;
            ctx.shadowColor = '#ffffff';
            ctx.shadowBlur = 10;
            
            ctx.beginPath();
            ctx.moveTo(-this.w/2, -this.h/2);
            // 바깥쪽 곡선 (볼록)
            ctx.quadraticCurveTo(this.w, 0, -this.w/2, this.h/2);
            // 안쪽 곡선 (오목)
            ctx.quadraticCurveTo(this.w/4, 0, -this.w/2, -this.h/2);
            ctx.fill();
            
            ctx.shadowBlur = 0;
            ctx.restore();
        } else if (this.type === 'ner_halberd_strike') {
            ctx.save();
            ctx.translate(this.x + this.w/2, this.y + this.h/2);
            ctx.rotate(Math.atan2(this.vy, this.vx));
            
            // 빛의 할버드 (흰색/은빛)
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#e0f7fa'; // 은은한 푸른빛이 도는 흰색 오라
            ctx.shadowBlur = 15;
            
            // 창대 (자루)
            ctx.fillRect(-this.w/2, -5, this.w, 10);
            
            // 할버드 도끼날 (위쪽)
            ctx.beginPath();
            ctx.moveTo(this.w/4, -5);
            ctx.quadraticCurveTo(this.w/2, -40, 0, -40);
            ctx.lineTo(this.w/6, -5);
            ctx.closePath();
            ctx.fill();
            
            // 할버드 창끝 (앞쪽 찌르기용 날)
            ctx.beginPath();
            ctx.moveTo(this.w/2, -10);
            ctx.lineTo(this.w/2 + 40, 0);
            ctx.lineTo(this.w/2, 10);
            ctx.closePath();
            ctx.fill();
            
            // 할버드 뒷날 (망치/갈고리 부분)
            ctx.beginPath();
            ctx.moveTo(this.w/4, 5);
            ctx.lineTo(this.w/6, 20);
            ctx.lineTo(-this.w/6, 20);
            ctx.lineTo(0, 5);
            ctx.closePath();
            ctx.fill();
            
            ctx.shadowBlur = 0;
            ctx.restore();
        } else if (this.type === 'drone_missile') {
            ctx.save();
            ctx.translate(this.x + this.w/2, this.y + this.h/2);
            ctx.rotate(Math.atan2(this.vy, this.vx)); // Rotate towards velocity
            ctx.fillStyle = this.color || '#e74c3c';
            ctx.fillRect(-this.w/2, -this.h/2, this.w, this.h);
            ctx.fillStyle = '#f1c40f'; // engine glow
            ctx.fillRect(-this.w/2, -this.h/2 + 1, 3, this.h - 2);
            ctx.restore();
        } else if (this.type === 'drone_grenade' || this.type === 'kuroko_grenade') {
            ctx.save();
            ctx.translate(this.x + this.w/2, this.y + this.h/2);
            ctx.rotate(this.lifeTimer * 15); // 빙�?빙�? ?�전
            
            if (this.type === 'kuroko_grenade') {
                // 쿠로코�? ?�진 ?�류?��? ?�렷???�색 ?�우??                ctx.beginPath();
                ctx.arc(0, 0, this.w/2 + 2, 0, Math.PI*2);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.fill();
            }
            
            ctx.fillStyle = '#111111'; // 검?�??본체
            ctx.beginPath();
            ctx.arc(0, 0, this.w/2, 0, Math.PI*2);
            ctx.fill();
            
            if (this.type === 'kuroko_grenade') {
                ctx.beginPath();
                ctx.arc(0, 0, this.w/2, 0, Math.PI*2);
                ctx.lineWidth = 2;
                ctx.strokeStyle = '#00ffff'; // 청록색 테두리
                ctx.stroke();
            }

            ctx.fillStyle = '#ff0000'; // 빨간??깜빡???�과
            if (Math.floor(this.lifeTimer * 10) % 2 === 0) {
                ctx.beginPath();
                ctx.arc(0, 0, this.w/4, 0, Math.PI*2);
                ctx.fill();
            }
            ctx.restore();
        } else if (this.type === 'explosion') {
            const prog = this.lifeTimer / this.maxLife;
            // 소유자에 따라 색상 결정: 미야코(로봇)=빨간색, 쿠로코(수류탄)=검은색
            let expR = 51, expG = 51, expB = 51;
            if (this.owner && this.owner.constructor && this.owner.constructor.name === 'Miyako') {
                expR = 200; expG = 0; expB = 0; // 빨간색
            }
            ctx.fillStyle = `rgba(${expR}, ${expG}, ${expB}, ${1 - prog})`;
            ctx.beginPath(); ctx.arc(this.x+this.w/2, this.y+this.h/2, this.w/2 * (0.5 + prog*0.5), 0, Math.PI*2); ctx.fill();
            // 외곽 링 이펙트
            ctx.strokeStyle = `rgba(${Math.min(expR+80,255)}, ${Math.min(expG+80,255)}, ${Math.min(expB+80,255)}, ${(1 - prog) * 0.7})`;
            ctx.lineWidth = 3 * (1 - prog);
            ctx.stroke();
        } else if (this.type === 'bella_explosion') {
            // ??�� 중심부?????�으�??��????�펙??
                const prog = Math.min(this.lifeTimer / this.maxLife, 1);
            const r = (this.w / 2) * (0.3 + prog * 1.5); // 아주 크게 팽창
            
            ctx.save();
            // ?�점 ?�명?�짐
            ctx.globalAlpha = Math.max(0, 1 - Math.pow(prog, 3));
            
            // 발사 중 차징량(수위) 시각적 감소
            ctx.fillStyle = '#d099ff'; // 밝�? 보라??            ctx.beginPath();
            ctx.arc(this.x + this.w / 2, this.y + this.h / 2, r, 0, Math.PI * 2);
            ctx.fill();
            
            // ??�� ?�곽??(충격??
            ctx.strokeStyle = '#ffffff'; // 하얀색 링
            ctx.lineWidth = Math.max(1, 15 * (1 - prog));
            ctx.stroke();
            ctx.restore();
        } else if (this.type === 'bella_flame') {
            // 중립 ?�페??불길
            ctx.fillStyle = this.color || '#9b59b6';
            ctx.beginPath();
            ctx.arc(this.x + this.w/2, this.y + this.h/2, this.w/2, 0, Math.PI*2);
            ctx.fill();
        }
    }
}



class RobotProjectile {
    constructor(x, y, facing, owner) {
        this.type = 'robot';
        this.x = x; this.y = y; this.w = 34; this.h = 34;
        this.vx = facing * 400; this.vy = 0;
        this.facing = facing;
        this.owner = owner;
        this.active = true;
        this.lifeTimer = 6.0; // 6초
                this.damage = 16; this.baseKb = 380; this.kbScaling = 55; this.angleDeg = -45;
        this.isOnGround = false; // 바닥 접지 여부
        this.gravity = 1500;
        owner.controlledRobot = this;
    }
    update(delta) {
        if (!this.active) return;
        this.lifeTimer -= delta;
        if (this.lifeTimer <= 0) { this.explode(); return; }

        this.vy += this.gravity * delta; // 중력
        
        // ?�동 조작
        if (this.owner.controlledRobot === this) {
            if (this.owner.state === 'hitstun' || this.owner.state === 'dead_waiting') {
                this.owner.controlledRobot = null; // 피격 시 조작권 상실
            } else if (this.owner.isP1) {
                if (keys['ArrowLeft']) { this.vx -= 4500 * delta; this.facing = -1; }
                if (keys['ArrowRight']) { this.vx += 4500 * delta; this.facing = 1; }
                if (justPressed['ArrowUp'] && this.isOnGround) { // 바닥에서만 점프 가능
                    this.vy = -500;
                    this.isOnGround = false;
                }
                if (justPressed['KeyC'] && this.lifeTimer < 5.8) { this.explode(); return; } // 즉시 ?폭 (0.2??레??
            } else {
                // AI 로봇 조작
                this.vx += this.facing * 4500 * delta;
                if (Math.random() < 0.02 && this.vy === 0) this.vy = -850;
            }
        }
        
        this.vx *= 0.85; // 마찰??
                this.x += this.vx * delta;
        this.y += this.vy * delta;

        // 諛붾떏 異⑸룎
        const mf = currentStage.mainFloor;
        if (this.vy >= 0 && this.y + this.h >= mf.y && this.y + this.h <= mf.y + 40 && this.x + this.w > mf.x && this.x < mf.x + mf.w) {
            this.y = mf.y - this.h;
            this.vy = 0;
            this.isOnGround = true;
        } else {
            this.isOnGround = false;
        }
        // ?뚮옯??異⑸룎
        if (currentStage.platforms) {
            for (const plat of currentStage.platforms) {
                if (this.vy >= 0 && this.y + this.h >= plat.y && this.y + this.h <= plat.y + 20 && this.x + this.w > plat.x && this.x < plat.x + plat.w) {
                    this.y = plat.y - this.h;
                    this.vy = 0;
                    this.isOnGround = true;
                }
            }
        }
        // 留?諛뽰쑝濡??섍?硫??쒓굅
        if (this.x < -200 || this.x > 1500 || this.y > 1200) {
            this.active = false;
            if (this.owner.controlledRobot === this) this.owner.controlledRobot = null;
            return;
        }
    }
    explode() {
        if (!this.active) return;
        this.active = false;
        if (this.owner.controlledRobot === this) this.owner.controlledRobot = null;
        
        const p = new Projectile('explosion', this.x, this.y, this.facing, this.owner);
        p.w = 100; p.h = 100;
        p.damage = 10; p.baseKb = 150; p.kbScaling = 10; p.angleDeg = -45;
        p.maxLife = 0.25;
        projectiles.push(p);
    }
    draw(ctx) {
        ctx.save();
        ctx.translate(this.x + this.w / 2, this.y + this.h / 2);
        
        // 회전 효과: 굴러가는 원통형 (바퀴 형태)
        const radius = this.w / 2;
        const rotation = this.x / radius; // x좌표 이동에 따라 자연스럽게 회전
        ctx.rotate(rotation);

        ctx.scale(this.facing, 1);
        
        // 원통형(바퀴) 본체
        ctx.fillStyle = '#7f8c8d';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();

        // 내부 무늬 (톱니바퀴나 십자 무늬 - 굴러가는 것을 보여줌)
        ctx.fillStyle = '#34495e';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-radius, 0); ctx.lineTo(radius, 0);
        ctx.moveTo(0, -radius); ctx.lineTo(0, radius);
        ctx.stroke();

        // 붉은 코어 (중앙)
        ctx.fillStyle = '#c0392b';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

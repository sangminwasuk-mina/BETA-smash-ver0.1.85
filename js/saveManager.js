const ACHIEVEMENTS = [
    {
        id: 'gameStart',
        name: '게임 시작',
        desc: '아무 모드나 1회 플레이 해봤다',
        reward: '???',
        condition: (save) => save.achievements.gameStart === true
    },
    {
        id: 'killerAi',
        name: '살인 AI',
        desc: '한번도 죽지않고 승리 (1vs1 모드)',
        reward: '???',
        condition: (save) => save.achievements.killerAi === true
    },
    {
        id: 'basicMaster',
        name: '기본기의 대가',
        desc: '스페셜을 사용하지 않고 승리 (1vs1 모드)',
        reward: '???',
        condition: (save) => save.achievements.basicMaster === true
    },
    {
        id: 'normalAttack10000',
        name: '그저 평타가 좋은 청년',
        desc: '평타 10000번 하기',
        reward: '???',
        condition: (save) => save.stats.totalNormalAttacks >= 10000
    },
    {
        id: 'stamp100',
        name: '대가리 찍기',
        desc: '스탬프 100번 성공하기',
        reward: '???',
        condition: (save) => save.stats.totalStampAttacks >= 100
    },
    {
        id: 'stocks100',
        name: '킬링 머신',
        desc: '적 스톡 100개 이상 죽이기',
        reward: '???',
        condition: (save) => save.stats.totalStocksTaken >= 100
    },
    {
        id: 'mario_25_wins',
        name: '기본기 다지기',
        desc: '마리오로 전투 승리 25회',
        reward: '챌린지 모드 해금',
        condition: (save) => save.stats.wins.mario >= 25
    },
    {
        id: 'ricardo_1000_stacks',
        name: '장난이 길었군',
        desc: '리카르도 중지 스택 누적 1000회 습득',
        reward: '숨겨진 칭호',
        condition: (save) => save.stats.totalRicardoStacks >= 1000
    },
    {
        id: 'miyako_10000_bullets',
        name: '사격연습',
        desc: '미야코로 중립 스페셜 총알 10000발 발사',
        reward: '???',
        condition: (save) => save.stats.totalMiyakoBullets >= 10000
    },
    {
        id: 'bella_1500_sideB',
        name: '구르는 존재감',
        desc: '벨라로 옆 스페셜 사용 1500회',
        reward: '???',
        condition: (save) => save.stats.totalBellaSideB >= 1500
    },
    {
        id: 'noehoeng_3500_damage',
        name: '삽시호',
        desc: '뇌횡으로 강기-신 상태에서 가한 피해량 3500% 누적',
        reward: '???',
        condition: (save) => save.stats.totalNoehoengGanggiDamage >= 3500
    },
    {
        id: 'kuroko_10000_missiles',
        name: '지원사격',
        desc: '쿠로코로 드론 미사일 발사 10000회',
        reward: '???',
        condition: (save) => save.stats.totalKurokoDroneMissiles >= 10000
    },
    {
        id: 'ner_100_stocks',
        name: '이단 척결',
        desc: '네르로 적 스톡 처치 100회',
        reward: '???',
        condition: (save) => save.stats.totalNerStocksTaken >= 100
    }
];

const defaultSave = {
    stats: {
        totalNormalAttacks: 0,
        totalStampAttacks: 0,
        totalStocksTaken: 0,
        totalRicardoStacks: 0,
        totalMiyakoBullets: 0,
        totalBellaSideB: 0,
        totalNoehoengGanggiDamage: 0,
        totalKurokoDroneMissiles: 0,
        totalNerStocksTaken: 0,
        wins: {
            mario: 0,
            ricardo: 0,
            miyako: 0,
            bella: 0,
            noehoeng: 0,
            kuroko: 0,
            ner: 0
        }
    },
    achievements: {} // 예: { "mario_25_wins": true }
};

const SaveManager = {
    data: JSON.parse(JSON.stringify(defaultSave)),

    loadSave: function() {
        const savedStr = localStorage.getItem('smash_save');
        if (savedStr) {
            try {
                const parsed = JSON.parse(savedStr);
                // 기본 구조 병합 (새로운 캐릭터나 업적이 추가됐을 때 에러 방지)
                this.data = {
                    stats: {
                        totalNormalAttacks: parsed.stats?.totalNormalAttacks || 0,
                        totalStampAttacks: parsed.stats?.totalStampAttacks || 0,
                        totalStocksTaken: parsed.stats?.totalStocksTaken || 0,
                        totalRicardoStacks: parsed.stats?.totalRicardoStacks || 0,
                        totalMiyakoBullets: parsed.stats?.totalMiyakoBullets || 0,
                        totalBellaSideB: parsed.stats?.totalBellaSideB || 0,
                        totalNoehoengGanggiDamage: parsed.stats?.totalNoehoengGanggiDamage || 0,
                        totalKurokoDroneMissiles: parsed.stats?.totalKurokoDroneMissiles || 0,
                        totalNerStocksTaken: parsed.stats?.totalNerStocksTaken || 0,
                        wins: { ...defaultSave.stats.wins, ...(parsed.stats?.wins || {}) }
                    },
                    achievements: parsed.achievements || {}
                };
            } catch (e) {
                console.error("Save load failed, using defaults", e);
                this.data = JSON.parse(JSON.stringify(defaultSave));
            }
        }
    },

    saveGame: function() {
        localStorage.setItem('smash_save', JSON.stringify(this.data));
    },

    recordRicardoStacks: function(amount) {
        if (!amount || amount <= 0) return;
        this.data.stats.totalRicardoStacks += amount;
        this.saveGame();
        this.checkAchievements();
    },

    recordMiyakoBullets: function(amount) {
        if (!amount || amount <= 0) return;
        this.data.stats.totalMiyakoBullets += amount;
        this.saveGame();
        this.checkAchievements();
    },

    recordBellaSideB: function(amount) {
        if (!amount || amount <= 0) return;
        this.data.stats.totalBellaSideB += amount;
        this.saveGame();
        this.checkAchievements();
    },

    recordNoehoengGanggiDamage: function(amount) {
        if (!amount || amount <= 0) return;
        this.data.stats.totalNoehoengGanggiDamage += amount;
        this.saveGame();
        this.checkAchievements();
    },

    recordKurokoDroneMissiles: function(amount) {
        if (!amount || amount <= 0) return;
        this.data.stats.totalKurokoDroneMissiles += amount;
        this.saveGame();
        this.checkAchievements();
    },

    recordNerStocksTaken: function(amount) {
        if (!amount || amount <= 0) return;
        this.data.stats.totalNerStocksTaken += amount;
        this.saveGame();
        this.checkAchievements();
    },

    recordMatchStats: function(stats, isWin, is1v1) {
        this.data.achievements.gameStart = true;
        
        if (stats.normalAttacks > 0) this.data.stats.totalNormalAttacks += stats.normalAttacks;
        if (stats.stampAttacks > 0) this.data.stats.totalStampAttacks += stats.stampAttacks;
        if (stats.stocksTaken > 0) this.data.stats.totalStocksTaken += stats.stocksTaken;

        if (isWin && is1v1) {
            if (!stats.diedInMatch) this.data.achievements.killerAi = true;
            if (stats.specialsUsed === 0) this.data.achievements.basicMaster = true;
        }

        this.saveGame();
        this.checkAchievements();
    },

    recordWin: function(winnerCharId, isP1) {
        if (!isP1) {
            // CPU 또는 P2가 이겼을 때 (패배)
            if (window.currentUserData) {
                window.supabaseClient.rpc('increment_loss', { user_id: window.currentUserData.id }).catch(e=>{});
            }
            return;
        }

        if (this.data.stats.wins[winnerCharId] !== undefined) {
            this.data.stats.wins[winnerCharId]++;
        } else {
            this.data.stats.wins[winnerCharId] = 1;
        }

        if (window.currentUserData) {
            window.supabaseClient.rpc('increment_win', { user_id: window.currentUserData.id }).catch(e=>{});
        }

        this.saveGame();
        this.checkAchievements();
    },

    checkAchievements: function() {
        let newlyUnlocked = false;

        ACHIEVEMENTS.forEach(ach => {
            // 이미 달성한 업적이면 패스
            if (this.data.achievements[ach.id]) return;

            // 조건 달성 여부 체크
            if (ach.condition(this.data)) {
                this.data.achievements[ach.id] = true;
                newlyUnlocked = true;
                this.showAchievementToast(ach);
            }
        });

        if (newlyUnlocked) {
            this.saveGame();
        }
    },

    hasAnyCharacterAchievementUnlocked: function() {
        const charAchIds = ['mario_25_wins', 'ricardo_1000_stacks', 'miyako_10000_bullets', 'bella_1500_sideB', 'noehoeng_3500_damage', 'kuroko_10000_missiles', 'ner_100_stocks'];
        return charAchIds.some(id => this.data.achievements[id] === true);
    },


    showAchievementToast: function(ach) {
        const toast = document.createElement('div');
        toast.style.position = 'fixed';
        toast.style.top = '20px';
        toast.style.right = '20px';
        toast.style.background = 'rgba(0,0,0,0.85)';
        toast.style.border = '2px solid #f1c40f';
        toast.style.borderRadius = '10px';
        toast.style.padding = '15px 20px';
        toast.style.color = '#fff';
        toast.style.zIndex = '9999';
        toast.style.boxShadow = '0 5px 15px rgba(0,0,0,0.5)';
        toast.style.transform = 'translateX(120%)';
        toast.style.transition = 'transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
        toast.style.display = 'flex';
        toast.style.alignItems = 'center';
        toast.style.gap = '15px';
        
        toast.innerHTML = `
            <div style="font-size:30px;">🏆</div>
            <div>
                <div style="color:#f1c40f; font-weight:bold; font-size:14px; margin-bottom:5px;">업적 달성!</div>
                <div style="font-size:18px; font-weight:bold; margin-bottom:5px;">${ach.name}</div>
                <div style="font-size:12px; color:#bdc3c7;">보상: ${ach.reward}</div>
            </div>
        `;
        
        document.body.appendChild(toast);
        
        // 애니메이션 재생
        requestAnimationFrame(() => {
            toast.style.transform = 'translateX(0)';
        });
        
        // 5초 후 사라짐
        setTimeout(() => {
            toast.style.transform = 'translateX(120%)';
            setTimeout(() => toast.remove(), 500);
        }, 5000);
    }
};

// 초기화 시 로드
SaveManager.loadSave();

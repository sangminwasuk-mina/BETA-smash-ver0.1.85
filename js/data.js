const CHAR_COMPENDIUM = {
    mario: {
        name: '마리오', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M 20 80 Q 50 100 80 80 L 80 60 Q 50 70 20 60 Z" fill="#FADCB3"/><ellipse cx="40" cy="70" rx="4" ry="8" fill="#222"/><ellipse cx="60" cy="70" rx="4" ry="8" fill="#222"/><ellipse cx="40" cy="65" rx="1.5" ry="3" fill="#FFF"/><ellipse cx="60" cy="65" rx="1.5" ry="3" fill="#FFF"/><path d="M 10 60 Q 10 10 50 10 Q 90 10 90 60 Q 50 75 10 60 Z" fill="#E70012"/><circle cx="50" cy="35" r="16" fill="#FFF"/><circle cx="18" cy="45" r="10" fill="#FFF"/><circle cx="82" cy="45" r="10" fill="#FFF"/></svg>',
        color: '#3498db', gradient: 'linear-gradient(135deg,#1a6bb5,#3498db)',
        desc: '평균적인 능력치에 올라운더 입니다, 기본 조작을 연습하기에 유용합니다.',
        passive: null,
        specials: [
            { dir: '중립 B', name: '파이어볼', desc: '파이어 볼을 발사합니다, 적을 견제하기에 적절합니다.' },
            { dir: '옆 B', name: '슈퍼망토', desc: '망토를 둘러서 상대를 공격합니다. 사용시 낙하속도가 초기화 되고 피격 판정이 있으며 상대의 방향을 돌리고 잠시동안 상대방의 조작키를 반대로 입력되게 합니다.' },
            { dir: '아래 B', name: '워터 펌프', desc: '펌프로 물을 모아서 상대를 밀어버릴수 있습니다. 피해는 없으며 차징 정도에 따라 사거리가 달라집니다.' },
            { dir: '위 B', name: '슈퍼점프 펀치', desc: '위로 높이 점프합니다. 점프중 상대방이 접근시 그대로 잡아서 올라갑니다.' },
        ],
        tmi: [
            '마리오의 아래 공중공격과 앞 공중공격은 스탬프 판정이 있다. 앞 공중공격은 아래 공중공격과는 달리 상대를 조금 앞으로 보내기도 한다.',
            '마리오의 잡기-뒤 던지기는 잡은 상대를 돌려서 던지며, 돌리는 동안 잡힌 상대는 공격판정이 된다.',
            '이 캐릭터를 AI에게 학습시키다가 실수로 살인 AI를 만들어 버려서 망할뻔 한적이 있다.',
        ]
    },
    ricardo: {
        name: '리카르도', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" transform="rotate(-15)"><rect x="20" y="10" width="60" height="80" rx="5" fill="#4a235a" stroke="#d4af37" stroke-width="3"/><path d="M 20 15 L 30 10 M 80 85 L 70 90 M 20 85 L 30 90 M 80 15 L 70 10" stroke="#FFF" stroke-width="2"/><circle cx="50" cy="50" r="25" fill="#d4af37" stroke="#222" stroke-width="4"/><circle cx="50" cy="50" r="18" fill="#222"/><rect x="35" y="40" width="15" height="20" fill="#d4af37"/><rect x="52" y="38" width="10" height="6" fill="#d4af37" rx="1"/><rect x="52" y="46" width="12" height="6" fill="#d4af37" rx="1"/><rect x="52" y="54" width="10" height="6" fill="#d4af37" rx="1"/><rect x="85" y="30" width="8" height="4" fill="#d4af37" transform="rotate(20 85 30)"/><rect x="90" y="50" width="6" height="12" fill="#d4af37" transform="rotate(-15 90 50)"/><rect x="80" y="70" width="10" height="5" fill="#d4af37" transform="rotate(45 80 70)"/></svg>',
        color: '#9b59b6', gradient: 'linear-gradient(135deg,#4a235a,#9b59b6)',
        desc: '날리기 보단 공격에 더욱 특화된 캐릭터 입니다. 반격을 하고 작은아우들을 불러서 함께 싸웁니다.',
        passive: '받는 피해가 20% 감소합니다.',
        specials: [
            { dir: '중립 B', name: '붐박스 / 작은아우 소환', desc: '중지 스택에 따라 다른 스킬을 사용합니다. (0/2/4)스택일때는 붐박스를 소환하고 (1/3/5)스택일때는 작은아우 1명을 소환합니다. 붐박스는 소환시 25초동안 이동속도/공격력을 상승시키고 확정죽음에 이르는 공격을 1회 무시합니다(무시시 즉시 사라집니다). 작은아우는 최대 2명까지 소환 가능하며 스매시와 스페셜은 사용하지 않지만 반격은 사용합니다.' },
            { dir: '옆 B', name: '돌진', desc: '방향을 향해 돌진하며 공격합니다. 중지 스택이 3 이상일때는 공격이 강화되어 돌진하여 상대를 내려 찍습니다.' },
            { dir: '아래 B', name: '반격', desc: '잠시동안 반격자세를 취합니다. 피격시 공격을 무시하고 적을 확정적으로 반격하며 중지 스택을 1 추가합니다. 중지스택이 5일경우에는 "전원 처형이다!!"를 사용합니다.' },
            { dir: '위 B', name: '점프', desc: '위로 점프합니다. 생각보다 점프거리가 작습니다.' },
        ],
        tmi: [
            '작은 아우 소환 리미트를 풀었다가 게임이 터진적이 있다.',
            '이 캐릭터는 3번의 리워크를 하고도 리워크를 진행중이다.',
            '다른 캐릭터에 비해 날리는 공격이 적은 편이다.',
            '리카르도의 중립 스페셜은 상대를 죽이면 재사용이 가능해진다.',
            '아래 공중공격은 상대를 대각선으로 스탬프를 찍어버린다.',
            '작은 아우들은 55%의 피해를 입으면 사라진다.',
        ]
    },
    miyako: {
        name: '미야코', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><filter id="glow"><feGaussianBlur stdDeviation="2" result="coloredBlur"/><feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#glow)" fill="none" stroke="#00FFFF" stroke-width="4"><circle cx="50" cy="50" r="22" stroke-width="2"/><circle cx="50" cy="50" r="28" stroke-width="4"/></g><g filter="url(#glow)" fill="#00FFFF"><path d="M 46 10 L 54 10 L 54 16 L 50 22 L 46 16 Z"/><path d="M 46 90 L 54 90 L 54 84 L 50 78 L 46 84 Z"/><path d="M 10 46 L 10 54 L 16 54 L 22 50 L 16 46 Z"/><path d="M 90 46 L 90 54 L 84 54 L 78 50 L 84 46 Z"/><polygon points="25,25 32,22 28,28"/><polygon points="75,25 68,22 72,28"/><polygon points="25,75 32,78 28,72"/><polygon points="75,75 68,78 72,72"/></g></svg>',
        color: '#4a90d9', gradient: 'linear-gradient(135deg,#1a3a6b,#4a90d9)',
        desc: '원거리 공격과 로봇을 이용해 적절한 거리를 벌리면서 싸우는 캐릭터 입니다.',
        passive: null,
        specials: [
            { dir: '중립 B', name: '사격술', desc: '총을 발사합니다. 최대 20발을 발사 가능하며 상대방을 경직시킵니다.' },
            { dir: '옆 B', name: '로봇 전개', desc: '로봇을 조종해서 공격합니다. 잠시동안 이동키(방향키)는 로봇의 이동으로 전환됩니다.' },
            { dir: '아래 B', name: '탄약 보급', desc: '총의 총알을 재장전 합니다. 30초에 한번씩 가능합니다.' },
            { dir: '위 B', name: '드론 지원', desc: '드론을 타고 높이 이동합니다.' },
        ],
        tmi: [
            '어떤 게임을 넣을까 룰렛을 돌리다가 걸린 캐릭터 이다.',
            '더 적을게 있나?',
        ]
    },
    ner: {
        name: '네르', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><defs><filter id="goldGlow"><feGaussianBlur stdDeviation="2" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><line x1="10" y1="90" x2="80" y2="20" stroke="#d4af37" stroke-width="4" filter="url(#goldGlow)"/><path d="M 75 25 L 90 10 L 95 30 Q 80 30 75 25 Z" fill="#f1c40f" filter="url(#goldGlow)"/><path d="M 85 15 L 75 5 L 65 15 Z" fill="#f1c40f"/><line x1="10" y1="10" x2="90" y2="90" stroke="#95a5a6" stroke-width="4"/><path d="M 25 25 L 10 10 L 5 30 Q 15 35 25 25 Z" fill="#bdc3c7"/><path d="M 15 15 L 25 5 L 35 15 Z" fill="#bdc3c7"/></svg>',
        color: '#2c3e50', gradient: 'linear-gradient(135deg,#1a252f,#2c3e50)',
        desc: '빡친 사제장 입니다, 할버드를 통해 준수한 사거리를 지니고 있습니다.',
        passive: null,
        specials: [
            { dir: '중립 B', name: '사제장의 무적권', desc: '기도를 통해 남은 스톡에 따라 (15/35)초 동안 공격력이 1.2배로 상승하고 옆 스페셜이 강화됩니다. 스톡당 1회 사용 가능합니다.' },
            { dir: '옆 B', name: '교단의 심판', desc: '참격을 날립니다. 기도 강화 시 거대한 빛의 도끼창을 떨어뜨립니다.' },
            { dir: '아래 B', name: '성전 선포', desc: '깃발을 꽂아 15%를 회복하고 받는 피해량의 50%를 깃발로 전이합니다. 깃발이 있는 동안 공격력이 1.1배 증가합니다. 깃발은 150%의 체력을 지니고 있으며 전이된 피해를 절감해서 받습니다. 스톡당 1회 사용 가능합니다.' },
            { dir: '위 B', name: '상승 기류', desc: '할버드를 휘둘러 다단히트를 하며 점프합니다.' },
        ],
        tmi: [
            '아직 외형만 구현된 상태입니다.',
        ]
    },
    bella: {
        name: '벨라', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" transform="rotate(-15)"><defs><filter id="pGlow"><feGaussianBlur stdDeviation="3" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="bGlow"><feGaussianBlur stdDeviation="4" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><polygon points="30,25 70,25 80,80 20,80" fill="#1a1a3a"/><path d="M 50 60 Q 70 60 80 40 T 90 20 Q 95 30 85 50 T 60 70 Z" fill="#b3e5fc" filter="url(#bGlow)" opacity="0.8"/><polygon points="30,25 70,25 75,40 25,40" fill="#0d0d1a" stroke="#4a5568" stroke-width="2"/><polygon points="20,80 80,80 75,95 25,95" fill="#0d0d1a" stroke="#4a5568" stroke-width="2"/><line x1="25" y1="40" x2="20" y2="80" stroke="#000" stroke-width="4"/><line x1="75" y1="40" x2="80" y2="80" stroke="#000" stroke-width="4"/><line x1="50" y1="25" x2="50" y2="40" stroke="#000" stroke-width="3"/><path d="M 20 80 L 80 95 M 80 80 L 20 95" stroke="#4a5568" stroke-width="2"/><ellipse cx="50" cy="15" rx="8" ry="10" fill="none" stroke="#0d0d1a" stroke-width="3"/><polygon points="40,55 50,45 60,55 50,70" fill="#a855f7" filter="url(#pGlow)"/><polygon points="45,55 50,50 55,55 50,65" fill="#FFF"/></svg>',
        color: '#9b8fd8', gradient: 'linear-gradient(135deg,#1a1a5e,#6a5acd)',
        desc: '존재의 유령 입니다. 네, 유령입니다. 대부분의 상황에서 확정적인 복귀가 가능한 캐릭터 입니다.',
        passive: null,
        specials: [
            { dir: '중립 B', name: '기 폭발', desc: '기를 모아서 작은 또는 큰 폭발을 일으킵니다.' },
            { dir: '옆 B', name: '굴러 뛰어들기', desc: '옆으로 굴러서 뛰어듭니다. 상대방과 접촉시 충격을 줍니다.' },
            { dir: '아래 B', name: '랜턴 변신', desc: '3초동안 랜턴으로 변해서 무적이 되고, (입은 피해의 5% + 20%)만큼 %를 회복합니다.' },
            { dir: '위 B', name: '비행', desc: '사용시 공중을 자유롭게 날아다닐수 있게 됩니다. 다시 사용하거나 땅에 착지하면 해제됩니다.' },
        ],
        tmi: [
            '벨라의 옆 스페셜이 과거에 딜레이가 없어서 무한난사를 통해 게임을 박살낸적이 있다.',
            '위 스페셜 사용중에는 받는 피해가 증가한다.',
            '룰렛 돌리다가 미야코가 나온김에 만들어진 캐릭터 이다.',
        ]
    },
    noehoeng: {
        name: '뇌횡', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" transform="rotate(-10)"><path d="M 20 50 Q 25 15 50 15 Q 75 15 80 50 Z" fill="#8b0000" stroke="#000" stroke-width="4"/><path d="M 30 20 Q 50 30 70 20" fill="none" stroke="#000" stroke-width="3"/><path d="M 15 55 Q 50 65 85 55 L 88 60 Q 50 72 12 60 Z" fill="#e2e8f0" stroke="#000" stroke-width="3"/><path d="M 5 60 Q 50 85 95 60 Q 90 70 80 75 Q 50 90 20 75 Q 10 70 5 60 Z" fill="#5c0000" stroke="#000" stroke-width="4"/><path d="M 25 45 Q 30 20 45 18" fill="none" stroke="#e06666" stroke-width="2"/></svg>',
        color: '#8b0000', gradient: 'linear-gradient(135deg,#4a0000,#8b0000)',
        desc: '탄환을 통해 강한 공격을 가합니다, 전부 소모한다면 굉장히 위험해지는 하이리스크 하이리턴 입니다.',
        passive: null,
        specials: [
            { dir: '중립 B', name: '탄환장전/쾌도난마', desc: '30초마다 12발의 탄환을 장전합니다. 180%가 넘는다면 강화탄환을 장전합니다. 재장전 쿨타임 중에 사용 시 탄환을 전부 소모하고 강하게 도약해서 내려찍는 공격을 가합니다.' },
            { dir: '옆 B', name: '삼연폭', desc: '짧게 뒤로 짼 뒤에 전방으로 돌진합니다.' },
            { dir: '아래 B', name: '망(望)', desc: '검에 망을 두릅니다. 25회 타격마다 재사용 가능하며 10초 동안 공격력이 상승합니다.' },
            { dir: '위 B', name: '맹호 도약', desc: '도약을 통해 점프하고 검을 휘두릅니다. 탄환이 있다면 거리가 늘어납니다.' },
        ],
        tmi: [
            '아직 세부 정보가 작성되지 않았습니다.',
        ]
    },
    kuroko: {
        name: '쿠로코', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><polygon points="45,25 20,5 35,30" fill="#111"/><polygon points="65,30 90,20 70,40" fill="#111"/><polygon points="70,70 95,95 60,75" fill="#111"/><polygon points="30,70 10,80 40,75" fill="#111"/><circle cx="50" cy="50" r="25" fill="none" stroke="#111" stroke-width="5"/><circle cx="50" cy="50" r="18" fill="none" stroke="#111" stroke-width="2"/><path d="M 25 50 A 25 25 0 0 1 50 25 L 50 18 A 32 32 0 0 0 18 50 Z" fill="#111"/><line x1="15" y1="35" x2="40" y2="20" stroke="#FFF" stroke-width="3"/><line x1="30" y1="15" x2="45" y2="40" stroke="#FFF" stroke-width="2"/></svg>',
        color: '#e67e22', gradient: 'linear-gradient(135deg,#a04000,#e67e22)',
        desc: '드론을 활용해서 함께 공격을 가합니다, %가 높을때 활용성이 상승합니다.',
        passive: null,
        specials: [
            { dir: '중립 B', name: '화력 강화', desc: '30초 동안 공격을 지원하는 드론을 소환합니다. 추가로 13초마다 수류탄을 투척합니다. 120%가 넘으면 가까운 적의 후방으로 이동하며, 이후 클릭 시마다 총을 발사합니다. 150%가 넘으면 산탄총으로 변경됩니다. 탄환은 드론이 있을 때 5%마다 2발, 없을 때는 30%마다 5발을 장전합니다. 드론은 스톡당 1회 소환됩니다.' },
            { dir: '옆 B', name: '수류탄 투척·개(改)/드론:교차사격', desc: '9초마다 수류탄을 투척합니다. 드론이 있을 때 드론이 추가로 17+(보유 중인 탄환의 50%)발을 발사합니다.' },
            { dir: '아래 B', name: '침착한 호흡', desc: '16초 동안 받는 피해량이 0.8배가 되고 넉백(날아감)에 면역이 됩니다. 스톡당 1회 사용 가능합니다.' },
            { dir: '위 B', name: '인도자', desc: '사용 시 사라졌다가 입력된 방향으로 이동해서 나타납니다. 방향 입력이 없을 시 제자리에 나타납니다.' },
        ],
        tmi: [
            '아직 세부 정보가 작성되지 않았습니다.',
        ]
    },
    callisto: {
        name: '칼리스토', svgIcon: '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><path d="M 75 5 Q 95 15 90 35 Q 70 45 95 55 Q 50 75 10 95 Q 5 85 20 70 Q 5 50 35 45 Q 50 20 75 5 Z" fill="#8b0000" opacity="0.8"/><path d="M 80 10 Q 95 20 85 40 Q 60 55 85 60 Q 40 80 15 90 Q 10 80 30 65 Q 15 50 40 40 Q 60 20 80 10 Z" fill="#c0392b"/><path d="M 75 10 L 82 17 L 72 27 L 85 32 L 72 42 L 78 47 L 55 65 L 62 70 L 35 85 L 40 90 L 10 95 L 20 70 L 25 75 L 45 50 L 52 55 L 65 35 L 55 25 L 68 15 Z" fill="#f5e0c3" stroke="#4e342e" stroke-width="2" stroke-linejoin="round"/><path d="M 68 25 L 75 28 M 62 37 L 68 40 M 50 55 L 55 58 M 35 70 L 40 73" stroke="#4e342e" stroke-width="2.5" stroke-linecap="round"/><path d="M 65 45 L 45 65" stroke="#4e342e" stroke-width="2"/><circle cx="25" cy="80" r="1.5" fill="#4e342e"/><circle cx="30" cy="75" r="1.5" fill="#4e342e"/></svg>',
        color: '#2c3e50', gradient: 'linear-gradient(135deg,#1a252f,#2c3e50)',
        desc: '생체재료를 수집하고 가시와 대검으로 적을 꿰뚫는 캐릭터입니다. 상대를 속박하고 필드를 장악하는 독특한 플레이스타일을 가집니다. 스킬 사용을 통해 생체재료를 모으고 강력한 특수기로 전장을 지배하세요.',
        passive: '공격을 적중시키면 소량의 생체재료를 획득합니다. 생체재료는 최대 200까지 모을 수 있으며, 스택량에 따라 중립 스페셜의 사용 기술이 달라집니다.',
        specials: [
            { dir: '중립 B', name: '재료획득 / 티비아 / 티비아의 멜로디', desc: '보유한 생체재료 스택에 따라 3가지 다른 기술을 사용합니다.\n• 스택 100 미만 — [재료획득]: 전방으로 짧게 대쉬하며 검을 찌릅니다. 적중 시 생체재료를 추가로 획득합니다.\n• 스택 100 이상 — [티비아]: 생체재료를 소모하여 거대화된 대검으로 적을 내려찍습니다. 버튼을 길게 누르면 차징할 수 있으며, 최대 차징 시 위력이 대폭 상승합니다.\n• 스택 200 최대 — [티비아의 멜로디]: 모든 생체재료를 소모하여 시네마틱 연출과 함께 강력한 궁극기를 발동합니다. 총합 72의 막대한 피해를 입힙니다.' },
            { dir: '앞 B', name: '해체', desc: '전방으로 빠르게 돌진하며 적을 낚아챕니다. 적중 시 적을 잡아채어 들어올린 뒤 강하게 던져버립니다. 생체재료 보유량이 충분할 경우 던질 때의 위력이 증가합니다.' },
            { dir: '위 B', name: '반달리즘', desc: '대검을 휘두르며 수직으로 높이 도약하는 복귀기입니다. 도약하는 동안 주변 전방위에 넓은 공격 판정이 발생하여 적을 걷어냅니다.' },
            { dir: '아래 B', name: '신체관극 / 폐장 — 설치미술 제1호', desc: '생체재료 보유량에 따라 기술이 달라집니다.\n• 일반 — [신체관극]: 생체재료 20을 소모하여 전방 바닥에서 거대한 뼈 가시를 솟구치게 합니다. 적중한 적은 가시에 꿰뚫려 일정 시간 동안 속박됩니다.\n• 생체재료 180 이상 & 스톡당 1회 — [폐장 — 설치미술 제1호]: 검을 찌르며 적을 공중으로 들어올리고 거대화된 대검으로 찌릅니다. 동시에 전장의 모든 적들이 바닥에서 솟구치는 신체관극에 꿰뚫려 6초간 강제 속박됩니다. 스톡당 한 번만 사용 가능합니다.' },
        ],
        tmi: [
            '생체재료는 공격 적중 시 소량씩 쌓이며, 오직 신체관극과 티비아의 멜로디 발동 시에만 소모됩니다.',
            '폐장(설치미술 제1호)은 스톡당 단 한 번만 사용할 수 있는 강력한 필살기입니다.',
            '옆 스페셜(해체)로 잡기에 성공해야만 폐장의 연출이 시작됩니다.',
        ]
    }
};

const SHOW_AI_DIALOGUE = false; // 중계를 끄기

const AI_DIALOGUES = {
    start: [
        "자, 드디어 경기가 시작됩니다! 양 선수 중앙으로 나섭니다.", 
        "과연 오늘 승리의 여신은 누구에게 미소 지을까요?",
        "오래 기다리셨습니다! 세기의 대결, 지금 바로 시작합니다!"
    ],
    attack: [
        "강력한 한 방이 들어갑니다!", "저런 공격은 뼈아프죠!", 
        "아, 매섭게 몰아붙이는데요!", "좋은 콤보가 예상되는 타격입니다!", 
        "정확히 급소를 찔렀습니다!"
    ],
    smash: [
        "스매시 직격!!! 엄청난 위력입니다!!", "들어갔습니다! 치명타에요!!",
        "자, 이대로 화면 밖으로 날아가나요!!", "경이로운 파워!! 아득하게 날아갑니다!!",
        "홈런입니다 홈런!! 관중석이 열광합니다!!"
    ],
    hit_light: [
        "가벼운 견제가 오갑니다.", "아직은 데미지가 크지 않은데요.",
        "서로 탐색전을 벌이고 있습니다.", "잔매를 주고받는 양 선수!",
        "방어가 뚫렸지만 치명적이진 않습니다."
    ],
    hit_heavy: [
        "아아앗!! 데미지가 꽤 많이 누적되었습니다!!", "위험합니다! 조금만 더 맞으면 장외입니다!",
        "큰일 났어요! 버틸 수 있을까요!?", "충격이 어마어마해 보입니다!!",
        "흔들립니다! 자세가 크게 무너졌어요!"
    ],
    danger: [
        "데미지 100% 돌파!! 이제 스치기만 해도 장외 위험이 있습니다!", 
        "붉은 연기가 피어오릅니다!! 위기일발의 상황!!",
        "긴장감이 극에 달합니다!! 한 방 싸움이에요!!"
    ],
    recover: [
        "절벽에 아슬아슬하게 매달립니다!!", "가까스로 복귀에 성공하는군요!",
        "놀라운 생명력입니다!! 포기하지 않아요!!", "추락 직전, 극적으로 살아 돌아왔습니다!",
        "와아! 저걸 복귀해 내다니 믿어지지 않네요!"
    ],
    die: [
        "장외!!! 결국 스톡 하나를 내어주고 맙니다!!", "아~ 버티지 못하고 날아가 버렸습니다!!",
        "화끈한 폭발과 함께 사라집니다!! 대단한 마무리!", "승부에 큰 변곡점이 생겼네요!!",
        "안타깝게 폭사하고 맙니다! 다음 스톡을 기약해야겠네요!"
    ],
    idle: [
        "두 선수, 중앙에서 팽팽한 신경전을 벌이고 있습니다.", "섣불리 들어가지 못하네요, 거리를 재고 있습니다.",
        "폭풍 전야의 고요함일까요? 팽팽한 긴장감이 돕니다.", "어느 쪽이 먼저 선제 공격을 날릴까요!"
    ]
};

const stages = {
    battlefield: {
        name: '전장',
        mainFloor: { x: 140, y: 600, w: 1000, h: 40 }, 
        platforms: [], 
        blastZones: { left: -600, right: 1880, top: -1200, bottom: 1200 } 
    }
};

const ATTACKS = {
    jab: {
        name: '약공격',
        damage: 5,  baseKb: 180, kbScaling: 28, angleDeg: -40,
        startup: 0.04, active: 0.08, endlag: 0.10,
        color: '#f1c40f',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-4 : -52), y: p.y + 8, w: 52, h: p.h * 0.55 })
    },
    ftilt: {
        name: '앞 강공격',
        damage: 10, baseKb: 340, kbScaling: 50, angleDeg: -38,
        startup: 0.08, active: 0.12, endlag: 0.20,
        color: '#e67e22',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-4 : -72), y: p.y + 2, w: 72, h: p.h * 0.75 })
    },
    utilt: {
        name: '위 강공격',
        damage: 9,  baseKb: 300, kbScaling: 46, angleDeg: -90,
        startup: 0.07, active: 0.12, endlag: 0.18,
        color: '#9b59b6',
        hitbox: p => ({ x: p.x - 8, y: p.y - 62, w: p.w + 16, h: 62 })
    },
    dtilt: {
        name: '아래 강공격',
        damage: 8,  baseKb: 270, kbScaling: 40, angleDeg: -90, 
        startup: 0.06, active: 0.11, endlag: 0.16,
        color: '#1abc9c',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-8 : -68), y: p.y + p.h - 22, w: 68, h: 30 })
    },
    dash: {
        name: '대쉬 공격',
        damage: 12, baseKb: 360, kbScaling: 54, angleDeg: -20,
        startup: 0.05, active: 0.18, endlag: 0.26,
        color: '#e74c3c',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w-12 : -88), y: p.y - 2, w: 88, h: p.h + 4 })
    },
    fsmash: {
        name: '앞 스매시',
        damage: 15, baseKb: 400, kbScaling: 65, angleDeg: -40,
        startup: 0.15, active: 0.20, endlag: 0.30,
        color: '#d35400',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -85), y: p.y + 4, w: 85, h: p.h })
    },
    usmash: {
        name: '위 스매시',
        damage: 14, baseKb: 380, kbScaling: 62, angleDeg: -90,
        startup: 0.12, active: 0.18, endlag: 0.28,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x - 12, y: p.y - 80, w: p.w + 24, h: 80 })
    },
    dsmash: {
        name: '아래 스매시',
        damage: 12, baseKb: 350, kbScaling: 58, angleDeg: -30,
        startup: 0.10, active: 0.25, endlag: 0.35,
        color: '#16a085',
        hitbox: p => ({ x: p.x - 40, y: p.y + p.h - 30, w: p.w + 80, h: 30 })
    },
    nair: {
        name: '중립 공중기',
        damage: 7,  baseKb: 270, kbScaling: 38, angleDeg: -45,
        startup: 0.05, active: 0.14, endlag: 0.14,
        color: '#3498db',
        hitbox: p => ({ x: p.x - 14, y: p.y - 14, w: p.w + 28, h: p.h + 28 })
    },
    fair: {
        name: '앞 공중기 (메테오)',
        damage: 12, baseKb: 360, kbScaling: 48, angleDeg: -45, 
        startup: 0.09, active: 0.13, endlag: 0.20,
        color: '#e67e22',
        hitbox: p => {
            const totalW = 75;
            const h = 45; 
            const tipW = totalW / 3;
            const baseW = totalW * 2 / 3;
            
            if (p.facing === 1) {
                return [
                    { x: p.x + p.w - 8 + baseW, y: p.y + p.h * 0.3, w: tipW, h: h, angleDeg: 80, damage: 14, baseKb: 380 },
                    { x: p.x + p.w - 8, y: p.y + p.h * 0.3, w: baseW, h: h, angleDeg: -45, damage: 9, baseKb: 280 }
                ];
            } else {
                return [
                    { x: p.x - baseW - tipW + 8, y: p.y + p.h * 0.3, w: tipW, h: h, angleDeg: 80, damage: 14, baseKb: 380 },
                    { x: p.x - baseW + 8, y: p.y + p.h * 0.3, w: baseW, h: h, angleDeg: -135, damage: 9, baseKb: 280 }
                ];
            }
        }
    },
    bair: {
        name: '뒤 공중기',
        damage: 11, baseKb: 370, kbScaling: 52, angleDeg: -135, 
        startup: 0.05, active: 0.11, endlag: 0.20,
        color: '#16a085',
        hitbox: p => ({ x: p.x + (p.facing===1 ? -72 : p.w-4), y: p.y + 4, w: 72, h: p.h * 0.8 })
    },
    uair: {
        name: '위 공중기',
        damage: 9,  baseKb: 310, kbScaling: 46, angleDeg: -90,
        startup: 0.07, active: 0.13, endlag: 0.18,
        color: '#8e44ad',
        hitbox: p => ({ x: p.x - 10, y: p.y - 68, w: p.w + 20, h: 68 })
    },
    dair: {
        name: '아래 공중기 (메테오)',
        damage: 13, baseKb: 380, kbScaling: 44, angleDeg: 85, 
        startup: 0.09, active: 0.12, endlag: 0.22,
        color: '#c0392b',
        hitbox: p => ({ x: p.x - 4, y: p.y + p.h - 4, w: p.w + 8, h: 58 })
    },
    neutralB: {
        name: '파이어볼',
        damage: 6, baseKb: 100, kbScaling: 10, angleDeg: -30,
        startup: 0.15, active: 0.1, endlag: 0.3,
        color: '#e74c3c'
    },
    sideB: {
        name: '망토',
        damage: 5, baseKb: 80, kbScaling: 10, angleDeg: 180, 
        startup: 0.1, active: 0.15, endlag: 0.3,
        color: '#f1c40f',
        hitbox: p => ({ x: p.x + (p.facing===1 ? p.w : -40), y: p.y + 10, w: 40, h: p.h-10 })
    },
    upB: {
        name: '슈퍼 점프 펀치',
        damage: 2, baseKb: 50, kbScaling: 10, angleDeg: -80, 
        startup: 0.05, active: 0.4, endlag: 0.2,
        color: '#3498db',
        hitbox: p => ({ x: p.x - 10, y: p.y - 10, w: p.w + 20, h: p.h + 20 })
    },
    downB_charge: {
        name: '펌프 충전',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.0, active: 0.0, endlag: 0.0, color: '#3498db'
    },
    downB_fire: {
        name: '펌프 발사',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.1, active: 0.5, endlag: 0.3, color: '#3498db'
    },
    grab: {
        name: '잡기',
        damage: 0, baseKb: 0, kbScaling: 0, angleDeg: 0,
        startup: 0.1, active: 0.1, endlag: 0.3,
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

// js/ui_notes.js

function showChallengesTab() {
    const area = document.getElementById('notes-content-area');
    
    // SaveManager가 로드되지 않았다면 대기
    if (typeof SaveManager === 'undefined' || typeof ACHIEVEMENTS === 'undefined') {
        area.innerHTML = '<div style="color:red; font-size:24px;">세이브 매니저를 불러올 수 없습니다.</div>';
        return;
    }

    const save = SaveManager.data;
    const wins = save.stats.wins;

    let html = '<div style="width:100%; height:100%; overflow-y:auto; padding-right:10px;">';
    html += '<div style="font-size:32px; color:#f1c40f; margin-bottom:20px; font-weight:bold; text-align:center;">도전 과제 (업적)</div>';
    
    ACHIEVEMENTS.forEach(ach => {
        const isCleared = save.achievements[ach.id] === true;
        
        // 현재 진행도 동적 매핑
        let currentProg = 0;
        let maxProg = 1;
        if (ach.id === 'mario_25_wins') {
            currentProg = wins.mario || 0;
            maxProg = 25;
        } else if (ach.id === 'ricardo_1000_stacks') {
            currentProg = save.stats.totalRicardoStacks || 0;
            maxProg = 1000;
        } else if (ach.id === 'miyako_10000_bullets') {
            currentProg = save.stats.totalMiyakoBullets || 0;
            maxProg = 10000;
        } else if (ach.id === 'bella_1500_sideB') {
            currentProg = save.stats.totalBellaSideB || 0;
            maxProg = 1500;
        } else if (ach.id === 'noehoeng_3500_damage') {
            currentProg = save.stats.totalNoehoengGanggiDamage || 0;
            maxProg = 3500;
        } else if (ach.id === 'kuroko_10000_missiles') {
            currentProg = save.stats.totalKurokoDroneMissiles || 0;
            maxProg = 10000;
        } else if (ach.id === 'ner_100_stocks') {
            currentProg = save.stats.totalNerStocksTaken || 0;
            maxProg = 100;
        } else if (ach.id === 'gameStart' || ach.id === 'killerAi' || ach.id === 'basicMaster') {
            currentProg = isCleared ? 1 : 0;
            maxProg = 1;
        } else if (ach.id === 'normalAttack10000') {
            currentProg = save.stats.totalNormalAttacks || 0;
            maxProg = 10000;
        } else if (ach.id === 'stamp100') {
            currentProg = save.stats.totalStampAttacks || 0;
            maxProg = 100;
        } else if (ach.id === 'stocks100') {
            currentProg = save.stats.totalStocksTaken || 0;
            maxProg = 100;
        }

        const border = isCleared ? 'border: 2px solid #f1c40f; box-shadow: 0 0 10px rgba(241,196,15,0.5);' : 'border: 1px solid #7f8c8d;';
        const bg = isCleared ? 'background: rgba(241,196,15, 0.15);' : 'background: rgba(255,255,255,0.05);';
        const icon = isCleared ? '🌟' : '🔒';
        
        const statusText = isCleared ? '달성 완료' : `${currentProg} / ${maxProg}`;

        html += `
            <div style="margin-bottom:15px; padding:15px; border-radius:10px; ${bg} ${border} display:flex; flex-direction:column; gap:10px;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div style="font-size:22px; font-weight:bold; color:${isCleared ? '#f1c40f' : 'white'};">
                        ${icon} ${ach.name}
                    </div>
                    <div style="font-size:16px; color:#bdc3c7; font-weight:bold;">
                        ${statusText}
                    </div>
                </div>
                <div style="font-size:16px; color:white;">${ach.desc}</div>
                ${isCleared ? `<div style="font-size:14px; color:#3498db; margin-top:5px;">보상: ${ach.reward}</div>` : ''}
            </div>
        `;
    });

    html += '</div>';
    area.innerHTML = html;
}


window.showChallengesTab = showChallengesTab;

// ----------------------------------------------------
// Technical Manual (Moves)
// ----------------------------------------------------

function showMovesTab() {
    const area = document.getElementById('notes-content-area');
    
    // Create the split pane layout
    let html = '<div style="display:flex; width:100%; height:100%;">';
    
    // Left pane: Character List
    html += '<div style="width:30%; border-right:2px solid #7f8c8d; padding-right:10px; overflow-y:auto; display:flex; flex-direction:column; gap:10px;">';
    
    // We use CHAR_COMPENDIUM from data.js
    if (typeof CHAR_COMPENDIUM !== 'undefined') {
        Object.keys(CHAR_COMPENDIUM).forEach((charId, index) => {
            const char = CHAR_COMPENDIUM[charId];
            const isSelected = index === 0 ? 'border-color:#f1c40f; background:rgba(241,196,15,0.2);' : 'border-color:#7f8c8d; background:rgba(255,255,255,0.05);';
            html += `
                <button id="moves-btn-${charId}" onclick="selectCharacterMove('${charId}')" style="padding:15px 10px; border:2px solid transparent; border-radius:10px; color:white; font-size:18px; text-align:left; cursor:pointer; transition:all 0.2s; ${isSelected}">
                    <span style="display:inline-block; width:30px; height:30px; margin-right:10px; vertical-align:middle;">${char.svgIcon}</span>
                    <span style="font-weight:bold;">${char.name}</span>
                </button>
            `;
        });
    } else {
        html += '<div style="color:red;">데이터를 불러올 수 없습니다.</div>';
    }
    
    html += '</div>';
    
    // Right pane: Details View
    html += '<div id="moves-details-pane" style="width:70%; padding-left:20px; overflow-y:auto; padding-right:10px;">';
    html += '</div>';
    
    html += '</div>';
    area.innerHTML = html;
    
    // Automatically select the first character if available
    if (typeof CHAR_COMPENDIUM !== 'undefined') {
        const firstChar = Object.keys(CHAR_COMPENDIUM)[0];
        if (firstChar) {
            selectCharacterMove(firstChar);
        }
    }
}

function selectCharacterMove(charId) {
    if (typeof CHAR_COMPENDIUM === 'undefined') return;
    const char = CHAR_COMPENDIUM[charId];
    if (!char) return;
    
    // Update button styles
    Object.keys(CHAR_COMPENDIUM).forEach(id => {
        const btn = document.getElementById(`moves-btn-${id}`);
        if (btn) {
            if (id === charId) {
                btn.style.borderColor = '#f1c40f';
                btn.style.background = 'rgba(241,196,15,0.2)';
            } else {
                btn.style.borderColor = '#7f8c8d';
                btn.style.background = 'rgba(255,255,255,0.05)';
            }
        }
    });
    
    const detailsPane = document.getElementById('moves-details-pane');
    if (!detailsPane) return;
    
    let html = '';
    
    // Header
    html += `
        <div style="display:flex; align-items:center; gap:20px; margin-bottom:20px; padding:20px; border-radius:15px; background:${char.gradient}; box-shadow:0 4px 15px rgba(0,0,0,0.5);">
            <div style="width:80px; height:80px; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.5));">${char.svgIcon}</div>
            <div>
                <div style="font-size:36px; font-weight:bold; color:white; text-shadow:0 2px 4px rgba(0,0,0,0.5);">${char.name}</div>
            </div>
        </div>
    `;
    
    // Characteristics
    if (char.desc) {
        html += `
            <div style="margin-bottom:25px;">
                <div style="font-size:24px; color:#f1c40f; font-weight:bold; margin-bottom:10px; border-bottom:1px solid rgba(241,196,15,0.3); padding-bottom:5px;">특징</div>
                <div style="font-size:16px; color:#ecf0f1; line-height:1.5; background:rgba(0,0,0,0.3); padding:15px; border-radius:10px;">${char.desc}</div>
            </div>
        `;
    }
    
    // Passive
    if (char.passive) {
        html += `
            <div style="margin-bottom:25px;">
                <div style="font-size:24px; color:#9b59b6; font-weight:bold; margin-bottom:10px; border-bottom:1px solid rgba(155,89,182,0.3); padding-bottom:5px;">패시브</div>
                <div style="font-size:16px; color:#ecf0f1; line-height:1.5; background:rgba(0,0,0,0.3); padding:15px; border-radius:10px;">${char.passive}</div>
            </div>
        `;
    }
    
    // Specials
    if (char.specials && char.specials.length > 0) {
        html += `
            <div style="margin-bottom:25px;">
                <div style="font-size:24px; color:#3498db; font-weight:bold; margin-bottom:10px; border-bottom:1px solid rgba(52,152,219,0.3); padding-bottom:5px;">특수기 (Special Moves)</div>
                <div style="display:flex; flex-direction:column; gap:10px;">
        `;
        char.specials.forEach(sp => {
            html += `
                <div style="background:rgba(255,255,255,0.05); border:1px solid rgba(52,152,219,0.3); border-left:4px solid #3498db; padding:15px; border-radius:5px;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                        <span style="font-weight:bold; color:#ecf0f1; font-size:18px;">${sp.dir}</span>
                        <span style="color:#f1c40f; font-weight:bold; font-size:18px;">${sp.name}</span>
                    </div>
                    <div style="color:#bdc3c7; font-size:14px; line-height:1.4;">${sp.desc}</div>
                </div>
            `;
        });
        html += `</div></div>`;
    }
    
    // TMI
    if (char.tmi && char.tmi.length > 0) {
        html += `
            <div style="margin-bottom:25px;">
                <div style="font-size:24px; color:#e74c3c; font-weight:bold; margin-bottom:10px; border-bottom:1px solid rgba(231,76,60,0.3); padding-bottom:5px;">TMI (알아두면 쓸데있는 정보)</div>
                <ul style="color:#ecf0f1; font-size:15px; line-height:1.6; background:rgba(0,0,0,0.3); padding:15px 15px 15px 35px; border-radius:10px; margin:0;">
        `;
        char.tmi.forEach(info => {
            html += `<li style="margin-bottom:5px;">${info}</li>`;
        });
        html += `</ul></div>`;
    }
    
    html += '<div style="height:30px;"></div>'; // Bottom padding
    detailsPane.innerHTML = html;
}

window.showMovesTab = showMovesTab;
window.selectCharacterMove = selectCharacterMove;

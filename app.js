// app.js - เป็นเหมือนสมองของเว็บ คอยจัดการการกดปุ่มและสลับหน้า

document.addEventListener('DOMContentLoaded', () => {
    // 1. ดึง Element ของปุ่ม Navbar มาเก็บไว้
    const navHome = document.getElementById('nav-home');
    const navPlayers = document.getElementById('nav-players');

    // 2. ฟังก์ชันสำหรับสลับหน้า (ซ่อนหน้าเก่า แสดงหน้าใหม่)
    function switchPage(targetPageId) {
        // ลบคลาส active ออกจากทุกหน้าและปุ่ม
        document.querySelectorAll('.page-section').forEach(page => page.classList.remove('active'));
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));

        // เพิ่มคลาส active ให้หน้าและปุ่มที่ถูกคลิก
        document.getElementById(targetPageId).classList.add('active');
        localStorage.setItem('badminton_current_page', targetPageId);

        // อัปเดตสถานะปุ่มใน Navbar
        if (targetPageId === 'page-home') {
            navHome.classList.add('active');
        } else if (targetPageId === 'page-players') {
            navPlayers.classList.add('active');
        }
    }

    // 3. ผูกเหตุการณ์: เมื่อกดปุ่มใน Navbar ให้เรียกฟังก์ชัน switchPage
    navHome.addEventListener('click', () => switchPage('page-home'));
    navPlayers.addEventListener('click', () => switchPage('page-players'));

    // ==========================================
    // ส่วนที่ 2: ระบบจัดการผู้เล่น (Player Management)
    // ==========================================

    // ดึง Elements จากหน้า HTML
    const addPlayerForm = document.getElementById('add-player-form');
    const playerNameInput = document.getElementById('player-name-input');
    const playerList = document.getElementById('player-list');
    const playerCount = document.getElementById('player-count');

    // โหลดรายชื่อผู้เล่นจาก LocalStorage (ถ้าไม่มีให้เป็น Array ว่างๆ)
    let players = JSON.parse(localStorage.getItem('badminton_players')) || [];
    let globalMatchHistory = JSON.parse(localStorage.getItem('badminton_match_history')) || [];

    // ฟังก์ชันเซฟลง LocalStorage เพื่อไม่ให้ข้อมูลหายตอนปิดเว็บ
    function savePlayers() {
        localStorage.setItem('badminton_players', JSON.stringify(players));
    }

    const sortSelect = document.getElementById('sort-players');
    sortSelect.addEventListener('change', renderPlayers);
    
    const timeFilter = document.getElementById('time-filter');
    if (timeFilter) timeFilter.addEventListener('change', renderPlayers);

    // ฟังก์ชันแสดงผลรายชื่อผู้เล่นบนหน้าเว็บ
    function renderPlayers() {
        playerList.innerHTML = ''; // ล้างข้อมูลเก่าบนจอก่อน
        playerCount.textContent = players.length; // อัปเดตตัวเลขจำนวนคน

        // คำนวณสถิติใหม่ตามช่วงเวลา
        const filterVal = timeFilter ? timeFilter.value : 'all';
        const now = new Date();
        
        let filteredPlayers = players.map(p => {
            if (filterVal === 'all') {
                return { ...p }; // ใช้สถิติเดิม (รวม legacy stats)
            }
            
            // กรองประวัติตามเวลา
            let tempWins = 0;
            let tempMatches = 0;
            
            globalMatchHistory.forEach(match => {
                const matchDate = new Date(match.date);
                let isValidDate = false;
                
                if (filterVal === 'today') {
                    isValidDate = matchDate.toDateString() === now.toDateString();
                } else if (filterVal === 'week') {
                    const diff = now - matchDate;
                    isValidDate = diff <= (7 * 24 * 60 * 60 * 1000);
                } else if (filterVal === 'month') {
                    isValidDate = matchDate.getMonth() === now.getMonth() && matchDate.getFullYear() === now.getFullYear();
                }
                
                if (isValidDate) {
                    if (match.winners.includes(p.id) || match.losers.includes(p.id)) {
                        tempMatches++;
                    }
                    if (match.winners.includes(p.id)) {
                        tempWins++;
                    }
                }
            });
            
            return { ...p, wins: tempWins, matches: tempMatches };
        });

        // จำลองข้อมูลและจัดเรียงตามที่เลือก
        let sortedPlayers = [...filteredPlayers];
        const sortMode = sortSelect.value;
        if (sortMode === 'most_wins') {
            sortedPlayers.sort((a, b) => b.wins - a.wins);
        } else if (sortMode === 'most_matches') {
            sortedPlayers.sort((a, b) => b.matches - a.matches);
        }

        sortedPlayers.forEach(player => {
            const li = document.createElement('li');
            li.className = 'player-item';

            li.innerHTML = `
                <div class="player-info">
                    <span class="player-name">${player.name}</span>
                    <span class="player-stats">สถิติ: ชนะ ${player.wins} | แมตช์รวม ${player.matches}</span>
                </div>
                <div class="player-actions">
                    <button class="btn-action edit" onclick="editPlayer('${player.id}')">แก้ไข</button>
                    <button class="btn-action delete" onclick="deletePlayer('${player.id}')">ลบ</button>
                </div>
            `;
            playerList.appendChild(li);
        });
    }

    // เมื่อกดปุ่ม "เพิ่มผู้เล่น"
    addPlayerForm.addEventListener('submit', (e) => {
        e.preventDefault(); // ป้องกันเว็บกระตุก/โหลดใหม่
        const name = playerNameInput.value.trim();

        if (name) {
            // เช็คชื่อซ้ำ (ป้องกันตัวพิมพ์เล็กใหญ่ต่างกัน)
            const isDuplicate = players.some(p => p.name.toLowerCase() === name.toLowerCase());
            if (isDuplicate) {
                alert('มีชื่อนี้อยู่ในระบบแล้ว กรุณาใช้ชื่ออื่นครับ');
                return;
            }

            const newPlayer = {
                id: Date.now().toString(), // สร้าง ID ไม่ซ้ำกันด้วยเวลาปัจจุบัน
                name: name,
                wins: 0,
                matches: 0
            };
            players.push(newPlayer); // เพิ่มเข้าในระบบ
            savePlayers(); // บันทึก
            renderPlayers(); // รีเฟรชหน้าจอใหม่
            playerNameInput.value = ''; // ล้างช่องกรอกข้อความ
            playerNameInput.focus(); // ให้เมาส์ยังเคอร์เซอร์กะพริบที่เดิม เผื่อพิมพ์ต่อ
        }
    });

    // ฟังก์ชันลบผู้เล่น (ต้องทำให้เรียกจากปุ่มใน HTML ได้)
    window.deletePlayer = function (id) {
        if (confirm('คุณแน่ใจหรือไม่ว่าต้องการลบรายชื่อนี้?')) {
            players = players.filter(player => player.id !== id);
            savePlayers();
            renderPlayers();
        }
    };

    // ฟังก์ชันแก้ไขชื่อผู้เล่น
    window.editPlayer = function (id) {
        const player = players.find(p => p.id === id);
        if (player) {
            const newName = prompt('แก้ไขชื่อผู้เล่น:', player.name);
            // ตรวจสอบว่าไม่ได้กด Cancel และใส่ข้อความจริงๆ
            if (newName !== null && newName.trim() !== '') {
                const trimmedName = newName.trim();
                // เช็คชื่อซ้ำ แต่ไม่รวมตัวเอง
                const isDuplicate = players.some(p => p.id !== id && p.name.toLowerCase() === trimmedName.toLowerCase());
                if (isDuplicate) {
                    alert('มีชื่อนี้อยู่ในระบบแล้วครับ');
                    return;
                }
                player.name = trimmedName;
                savePlayers();
                renderPlayers();
            }
        }
    };

    // เรียกใช้ฟังก์ชัน render ทันทีเมื่อเปิดหน้าเว็บ เพื่อดึงข้อมูลเดิมมาแสดง
    renderPlayers();

    // ==========================================
    // ส่วนที่ 3: ระบบจัดการแข่งขัน และ นับคะแนน
    // ==========================================
    const btnStartTournament = document.getElementById('btn-start-tournament');
    const participantList = document.getElementById('participant-list');
    const selectedCountSpan = document.getElementById('selected-count');
    const btnGenerateMatch = document.getElementById('btn-generate-match');

    // รายชื่อทีมขำขัน
    const funnyTeamNames = [
        "ตบไม่ยั้ง", "ลูกขนไก่บิน", "ตีมั่ว", "แบดสายฮา", "ทีมตบเฟี้ยว",
        "หยอดจนงง", "รับไม่ทัน", "ตบก่อนค่อยคิด", "ตีเอามัน", "แชมป์เกือบได้",
        "ลูกออกตลอด", "ตบแรงแต่ติด", "ทีมไม้สั่น", "ขนไก่ล่องหน", "ตบหน้าเน็ต",
        "หยอดรักนักตบ", "รับไม่ไหวแล้ว", "วิ่งทั่วคอร์ต", "กินลม", "ตบเล่นแต่เอาจริง",
        "หมูเด้งแก๊ง", "ไก่กรอบยูไนเต็ด", "นอนก่อน", "สายฮา", "วิ่งมั่ว FC",
        "ชาบูไม่พัก", "แพ้แต่เท่", "ซีหนุง", "แมวส้มบุก", "ต้าวเพนกวิน",
        "ตื่นบ่าย", "ก๊วนหัวร้อน", "บะหมี่พลัง", "หิวตลอดเวลา", "ทีมปั่นจัด",
        "เต่านินจาแตก", "กดมั่วชนะ", "ข้าวเหนียวบิน", "แก๊งลืมเติม", "ตีไก่ไม่พัก"
    ];

    // สถานะของการแข่ง (State)
    let tournamentQueue = JSON.parse(localStorage.getItem('badminton_tournament')) || [];
    let currentMatchNum = parseInt(localStorage.getItem('badminton_match_num')) || 1;
    let scoreA = parseInt(localStorage.getItem('badminton_score_a')) || 0;
    let scoreB = parseInt(localStorage.getItem('badminton_score_b')) || 0;

    let tournamentSystem = localStorage.getItem('badminton_system') || 'king';
    let tournamentPlayerStats = JSON.parse(localStorage.getItem('badminton_player_stats')) || {};
    let tournamentMatchMode = parseInt(localStorage.getItem('badminton_match_mode')) || 2;
    let tournamentTargetScore = parseInt(localStorage.getItem('badminton_target_score')) || 21;

    function saveTournamentState() {
        localStorage.setItem('badminton_tournament', JSON.stringify(tournamentQueue));
        localStorage.setItem('badminton_match_num', currentMatchNum.toString());
        localStorage.setItem('badminton_score_a', scoreA.toString());
        localStorage.setItem('badminton_score_b', scoreB.toString());
        localStorage.setItem('badminton_system', tournamentSystem);
        localStorage.setItem('badminton_player_stats', JSON.stringify(tournamentPlayerStats));
        localStorage.setItem('badminton_match_mode', tournamentMatchMode.toString());
        localStorage.setItem('badminton_target_score', tournamentTargetScore.toString());
    }

    // 3.1 เริ่มทัวร์นาเมนต์ (ไปหน้าตั้งค่า)
    btnStartTournament.addEventListener('click', () => {
        switchPage('page-tournament-setup');
        renderParticipantCheckboxes();
    });

    // แสดง Checkbox ให้เลือกคน
    function renderParticipantCheckboxes() {
        participantList.innerHTML = '';
        players.forEach(p => {
            const label = document.createElement('label');
            label.style.display = 'block';
            label.style.padding = '0.8rem';
            label.style.background = 'var(--bg-color)';
            label.style.border = '1px solid var(--glass-border)';
            label.style.borderRadius = '6px';
            label.style.cursor = 'pointer';

            label.innerHTML = `
                <input type="checkbox" class="player-checkbox" value="${p.id}" checked>
                <strong>${p.name}</strong> <small style="color:var(--primary-color)">[ชนะ ${p.wins} | เล่น ${p.matches}]</small>
            `;
            participantList.appendChild(label);
        });
        updateSelectedCount();

        document.querySelectorAll('.player-checkbox').forEach(cb => {
            cb.addEventListener('change', updateSelectedCount);
        });
    }

    function updateSelectedCount() {
        selectedCountSpan.textContent = document.querySelectorAll('.player-checkbox:checked').length;
    }

    // ฟังก์ชันสุ่มสลับตำแหน่งใน Array
    function shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    // 3.2 ปุ่ม "สุ่มจับทีมและเริ่มแมตช์!"
    btnGenerateMatch.addEventListener('click', () => {
        const selectedIds = Array.from(document.querySelectorAll('.player-checkbox:checked')).map(cb => cb.value);
        if (selectedIds.length < 2) {
            alert('ต้องมีผู้เล่นอย่างน้อย 2 คนครับถึงจะตีได้!');
            return;
        }

        const mode = parseInt(document.querySelector('input[name="match_mode"]:checked').value);
        tournamentMatchMode = mode;

        tournamentSystem = document.querySelector('input[name="tourney_system"]:checked').value;

        const targetScoreInput = document.querySelector('input[name="target_score"]:checked');
        tournamentTargetScore = targetScoreInput ? parseInt(targetScoreInput.value) : 21;

        tournamentPlayerStats = {};
        selectedIds.forEach(id => {
            tournamentPlayerStats[id] = { wins: 0, matches: 0 };
        });

        if (selectedIds.length < mode * 2) {
            alert(`ต้องมีผู้เล่นอย่างน้อย ${mode * 2} คน สำหรับโหมด ${mode}v${mode} ครับ!`);
            return;
        }

        let shuffled = [...selectedIds];
        shuffleArray(shuffled);

        // สุ่มชื่อทีม
        let availableNames = [...funnyTeamNames];
        shuffleArray(availableNames);

        // จัดกลุ่มเป็นทีม ตามจำนวนโหมด (เช่น โหมด 2 ก็แบ่งทีละ 2 คน)
        // (ไม่ต้องเติมคนตอนนี้ ให้ไปเติมตอนจะแข่งในคอร์ด)
        tournamentQueue = [];
        for (let i = 0; i < shuffled.length; i += mode) {
            let teamIds = shuffled.slice(i, i + mode);
            
            // แปลงจาก ID เป็นข้อมูลจริง
            const teamMembers = teamIds.map(id => {
                const p = players.find(player => player.id === id);
                return { id: p.id, name: p.name };
            });

            // ดึงชื่อทีมสุดฮา
            const randomName = availableNames.length > 0 ? availableNames.pop() : `ทีมที่ ${tournamentQueue.length + 1}`;

            tournamentQueue.push({
                teamName: randomName,
                members: teamMembers,
                subs: [], // สำหรับเก็บคนที่มาช่วยตีชั่วคราว
                wins: 0,
                matches: 0,
                playedInRound: false
            });
        }

        if (tournamentQueue.length < 2) {
            alert('จำนวนคนไม่พอให้แบ่งเป็น 2 ทีมครับ รบกวนเลือกคนเพิ่มหรือเปลี่ยนโหมด');
            return;
        }

        currentMatchNum = 1;
        scoreA = 0;
        scoreB = 0;
        saveTournamentState();
        switchPage('page-match-queue');
        renderQueue();
    });

    function updateSubs() {
        if (tournamentQueue.length < 2) return;
        
        const mode = parseInt(document.querySelector('input[name="match_mode"]:checked').value);
        const teamA = tournamentQueue[0];
        const teamB = tournamentQueue[1];
        
        // ล้าง subs ของทีมที่รอคิวอยู่ทั้งหมด (พวกเขาไม่ได้กำลังแข่ง)
        for(let i = 2; i < tournamentQueue.length; i++) {
            tournamentQueue[i].subs = [];
        }
        
        if(!teamA.subs) teamA.subs = [];
        if(!teamB.subs) teamB.subs = [];
        
        // ใครบ้างที่เป็นตัวจริงในแมตช์นี้
        let activeMains = new Set();
        teamA.members.forEach(m => activeMains.add(m.id));
        teamB.members.forEach(m => activeMains.add(m.id));
        
        // ถ้า sub คนไหนต้องมาลงตีเป็นตัวจริง ให้ลบออกจากการเป็น sub
        teamA.subs = teamA.subs.filter(sub => !activeMains.has(sub.id));
        teamB.subs = teamB.subs.filter(sub => !activeMains.has(sub.id));
        
        // ผู้เล่นที่ไม่ว่าง (ตัวจริง และตัว sub ที่ยังเล่นอยู่)
        let unavailableIds = new Set(activeMains);
        teamA.subs.forEach(sub => unavailableIds.add(sub.id));
        teamB.subs.forEach(sub => unavailableIds.add(sub.id));
        
        function fillMissing(team) {
            let needed = mode - (team.members.length + team.subs.length);
            if (needed <= 0) return;
            
            // หาคนที่ว่างจากทีมในคิว
            let pool = [];
            for(let i = 2; i < tournamentQueue.length; i++) {
                tournamentQueue[i].members.forEach(m => {
                    if(!unavailableIds.has(m.id)) {
                        pool.push(m);
                    }
                });
            }
            
            shuffleArray(pool);
            
            for(let i = 0; i < needed; i++) {
                if(pool[i]) {
                    team.subs.push(pool[i]);
                    unavailableIds.add(pool[i].id);
                }
            }
        }
        
        fillMissing(teamA);
        fillMissing(teamB);
    }

    // 3.3 การแสดงผลคิวรอแข่ง
    function renderQueue() {
        updateSubs(); // เติมคนให้ทีมที่ขาดก่อนแสดงผล
        
        document.getElementById('match-number-display').textContent = currentMatchNum;

        const teamA = tournamentQueue[0];
        const teamB = tournamentQueue[1];

        // จัดเตรียมชื่อผู้เล่นที่จะแสดง (รวมตัวสำรอง)
        const formatMember = p => {
            const wins = tournamentPlayerStats[p.id]?.wins || 0;
            const matches = tournamentPlayerStats[p.id]?.matches || 0;
            const losses = matches - wins;
            return `${p.name} <small style="color:var(--text-muted); font-size:0.8em;">(${wins}/${losses})</small>`;
        };
        const displayMembersA = teamA.members.map(formatMember).concat(teamA.subs.map(p => `<span style="color:#ffb703;">${formatMember(p)} (สุ่มมา)</span>`)).join(', ');
        const displayMembersB = teamB.members.map(formatMember).concat(teamB.subs.map(p => `<span style="color:#ffb703;">${formatMember(p)} (สุ่มมา)</span>`)).join(', ');

        // แสดงชื่อทีมที่กำลังตี
        document.getElementById('display-team-a').innerHTML = `<strong>${teamA.teamName}</strong><br><span style="font-size:1.4rem; font-weight:normal; color:var(--text-main);">${displayMembersA}</span>`;
        document.getElementById('display-team-b').innerHTML = `<strong>${teamB.teamName}</strong><br><span style="font-size:1.4rem; font-weight:normal; color:var(--text-main);">${displayMembersB}</span>`;

        // แสดงคิวที่รอ
        const queueList = document.getElementById('waiting-queue-list');
        queueList.innerHTML = '';
        for (let i = 2; i < tournamentQueue.length; i++) {
            const li = document.createElement('li');
            li.style.padding = '1rem';
            li.style.background = 'var(--bg-color)';
            li.style.border = '1px solid var(--glass-border)';
            li.style.marginBottom = '0.5rem';
            li.style.borderRadius = '8px';
            li.style.display = 'flex';
            li.style.justifyContent = 'space-between';
            li.style.alignItems = 'center';
            li.style.gap = '0.5rem';

            li.innerHTML = `
                <div style="flex:1;">
                    <span style="color:var(--text-muted); font-size:0.85rem;">คิวที่ ${i - 1}: <strong style="color:var(--primary-color);">${tournamentQueue[i].teamName}</strong></span><br>
                    <span style="font-size:0.9rem;">${tournamentQueue[i].members.map(p => {
                        const wins = tournamentPlayerStats[p.id]?.wins || 0;
                        const losses = (tournamentPlayerStats[p.id]?.matches || 0) - wins;
                        return `${p.name} <small style="color:var(--text-muted);">(${wins}/${losses})</small>`;
                    }).join(' & ')}</span>
                </div>
                <div class="swap-actions">
                    <button class="btn-swap swap-a" onclick="swapTeam(${i}, 'A')">แทนน้ำเงิน</button>
                    <button class="btn-swap swap-b" onclick="swapTeam(${i}, 'B')">แทนแดง</button>
                </div>
            `;
            queueList.appendChild(li);
        }

        if (tournamentQueue.length <= 2) {
            queueList.innerHTML = '<li style="color:var(--text-muted); text-align:center; padding:1rem;">ไม่มีทีมรอคิว (ตีวนไปยาวๆ)</li>';
        }

        renderLiveStats(); // อัปเดตตารางสถิติเสมอเมื่อหน้าจอเปลี่ยน
    }

    // อัปเดตตารางสถิติเฉพาะในทัวร์นาเมนต์ปัจจุบัน
    function renderLiveStats() {
        const statsTbody = document.getElementById('live-stats-list');
        statsTbody.innerHTML = '';

        // แปลง tournamentPlayerStats เป็น Array เพื่อนำมา sort
        const playerStatsArray = Object.keys(tournamentPlayerStats).map(id => {
            const player = players.find(p => p.id === id);
            return {
                name: player ? player.name : 'Unknown',
                wins: tournamentPlayerStats[id].wins,
                losses: tournamentPlayerStats[id].matches - tournamentPlayerStats[id].wins
            };
        });

        // เรียงลำดับตาม ชนะเยอะสุด -> แพ้น้อยสุด
        playerStatsArray.sort((a, b) => {
            if (b.wins !== a.wins) return b.wins - a.wins;
            return a.losses - b.losses;
        });

        playerStatsArray.forEach(p => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td style="padding: 0.5rem 0; border-bottom: 1px solid var(--glass-border);">
                    <strong style="color:var(--primary-color);">${p.name}</strong>
                </td>
                <td style="text-align:center; padding: 0.5rem 0; color:var(--primary-color); font-weight:bold; border-bottom: 1px solid var(--glass-border);">${p.wins}</td>
                <td style="text-align:center; padding: 0.5rem 0; color:#ff4d4f; border-bottom: 1px solid var(--glass-border);">${p.losses}</td>
            `;
            statsTbody.appendChild(tr);
        });
    }

    // ฟังก์ชันสลับทีมจากคิว ขึ้นไปอยู่กระดาน (เอาทีมโดนเปลี่ยนไปต่อท้ายคิวสุด)
    window.swapTeam = function (queueIndex, side) {
        if (!confirm('ยืนยันการให้ทีมนี้ขึ้นไปเสียบแทน? (ทีมบนกระดานจะถูกส่งไปต่อท้ายสุดของคิว)')) return;

        const targetIndex = side === 'A' ? 0 : 1;

        // 1. ดึงทีมใหม่จากคิว และทีมบนกระดาน
        const newTeam = tournamentQueue[queueIndex];
        const teamOnBoard = tournamentQueue[targetIndex];

        // 2. เอาทีมใหม่ไปทับตำแหน่งบนกระดาน
        tournamentQueue[targetIndex] = newTeam;

        // 3. ลบทีมใหม่ออกจากคิวเดิม
        tournamentQueue.splice(queueIndex, 1);

        // 4. นำทีมเก่าบนกระดาน ไปต่อท้ายคิวสุด
        tournamentQueue.push(teamOnBoard);

        saveTournamentState();
        renderQueue(); // อัปเดตหน้าจอทันที
    };

    // ปุ่มจบทัวร์นาเมนต์
    document.getElementById('btn-end-tournament').addEventListener('click', () => {
        if (confirm('ต้องการจบการแข่งขันและล้างคิวทัวร์นาเมนต์นี้ใช่หรือไม่? (สถิติรวมของทุกคนจะยังคงอยู่)')) {
            tournamentQueue = [];
            scoreA = 0;
            scoreB = 0;
            saveTournamentState();
            switchPage('page-home');
        }
    });

    // 3.4 เข้าหน้านับคะแนน
    document.getElementById('btn-go-scoreboard').addEventListener('click', () => {
        // เอาการรีเซ็ต score ออก เพื่อไม่ให้คะแนนหายตอนกดไปมา
        updateScoreboardDisplay();

        const teamA = tournamentQueue[0];
        const teamB = tournamentQueue[1];
        
        const displayMembersA = teamA.members.map(p => p.name).concat(teamA.subs.map(p => `${p.name}(สุ่ม)`)).join(', ');
        const displayMembersB = teamB.members.map(p => p.name).concat(teamB.subs.map(p => `${p.name}(สุ่ม)`)).join(', ');

        document.getElementById('sb-team-a-name').innerHTML = `${teamA.teamName}<br><span style="font-size:1.8rem; font-weight:normal; color:rgba(255,255,255,0.9);">${displayMembersA}</span>`;
        document.getElementById('sb-team-b-name').innerHTML = `${teamB.teamName}<br><span style="font-size:1.8rem; font-weight:normal; color:rgba(255,255,255,0.9);">${displayMembersB}</span>`;

        switchPage('page-scoreboard');
    });

    // ออกจากหน้านับคะแนนกลับมาหน้าตาราง
    document.getElementById('btn-back-to-queue').addEventListener('click', () => {
        switchPage('page-match-queue');
    });

    // ควบคุมการนับคะแนน (ใช้ global function เผื่อ onclick)
    window.adjustScore = function (team, amount) {
        if (amount > 0) {
            const target = tournamentTargetScore;
            let newA = team === 'A' ? scoreA + amount : scoreA;
            let newB = team === 'B' ? scoreB + amount : scoreB;
            
            let wouldWin = false;
            if (newA >= target && newA - newB >= 2 && scoreA < newA) wouldWin = true;
            if (newB >= target && newB - newA >= 2 && scoreB < newB) wouldWin = true;
            
            if (wouldWin) {
                if (!confirm('แต้มนี้คือแต้มตัดสินแมตช์ คุณยืนยันที่จะเพิ่มคะแนนหรือไม่?')) {
                    return; // ยกเลิกการบวกแต้ม
                }
            }
        }

        let targetId = '';
        if (team === 'A') {
            scoreA = Math.max(0, scoreA + amount); // คะแนนไม่ติดลบ
            targetId = 'score-a';
        } else {
            scoreB = Math.max(0, scoreB + amount);
            targetId = 'score-b';
        }
        updateScoreboardDisplay();
        saveTournamentState();

        // เล่น Animation เล็กน้อย
        const scoreEl = document.getElementById(targetId);
        scoreEl.classList.remove('score-animate');
        void scoreEl.offsetWidth; // trigger reflow เพื่อให้แอนิเมชันเริ่มใหม่
        scoreEl.classList.add('score-animate');
        
        checkWinCondition();
    };

    function checkWinCondition() {
        const target = tournamentTargetScore;
        const statusInd = document.getElementById('match-status-indicator');
        if (!statusInd) return;
        
        let hasWinner = false;
        let winnerSide = null;
        
        if (scoreA >= target && scoreA - scoreB >= 2) {
            hasWinner = true;
            winnerSide = 'A';
        } else if (scoreB >= target && scoreB - scoreA >= 2) {
            hasWinner = true;
            winnerSide = 'B';
        }
        
        if (hasWinner) {
            statusInd.textContent = winnerSide === 'A' ? '🎉 ทีมซ้ายชนะ! 🎉' : '🎉 ทีมขวาชนะ! 🎉';
            statusInd.style.opacity = '1';
            
            // disable buttons while waiting
            document.querySelectorAll('.btn-score-control, .btn-reset-score').forEach(b => b.disabled = true);
            
            setTimeout(() => {
                document.querySelectorAll('.btn-score-control, .btn-reset-score').forEach(b => b.disabled = false);
                statusInd.style.opacity = '0';
                declareWinner(winnerSide, true); // true = auto win (skip confirm)
            }, 2000);
            return;
        }
        
        // Deuce / Match Point logic
        if (scoreA >= target - 1 && scoreB >= target - 1 && scoreA === scoreB) {
            statusInd.textContent = '🔥 DEUCE 🔥';
            statusInd.style.opacity = '1';
        } else if ((scoreA >= target - 1 && scoreA - scoreB === 1) || (scoreB >= target - 1 && scoreB - scoreA === 1)) {
            statusInd.textContent = '⚡ MATCH POINT ⚡';
            statusInd.style.opacity = '1';
        } else {
            statusInd.style.opacity = '0';
        }
    }

    window.resetScores = function () {
        if (confirm('ยืนยันการรีเซ็ตคะแนน?')) {
            scoreA = 0;
            scoreB = 0;
            updateScoreboardDisplay();
            saveTournamentState();
            const statusInd = document.getElementById('match-status-indicator');
            if (statusInd) statusInd.style.opacity = '0';
        }
    };

    function updateScoreboardDisplay() {
        document.getElementById('score-a').textContent = scoreA;
        document.getElementById('score-b').textContent = scoreB;
    }

    // 3.5 ระบบประกาศผู้ชนะ & จัดคิวแบบ "ชนะอยู่ต่อ แพ้ออก"
    window.declareWinner = function (winnerSide, auto = false) {
        if (!auto && !confirm('ยืนยันผลการแข่งขัน?')) return;

        const teamA = tournamentQueue[0];
        const teamB = tournamentQueue[1];

        // 1. อัปเดตสถิติจำนวนแมตช์ (ของทีม และรายบุคคลในระบบหลัก)
        teamA.matches++;
        teamB.matches++;
        teamA.playedInRound = true;
        teamB.playedInRound = true;

        const allA = [...teamA.members, ...(teamA.subs || [])];
        const allB = [...teamB.members, ...(teamB.subs || [])];

        [...allA, ...allB].forEach(member => {
            const p = players.find(x => x.id === member.id);
            if (p) p.matches++;
            if (tournamentPlayerStats[member.id]) tournamentPlayerStats[member.id].matches++;
        });

        // 2. จัดการผู้ชนะ/ผู้แพ้
        if (winnerSide === 'A') {
            // ทีมซ้ายชนะ! (ได้สถิติ + อยู่ต่อ)
            teamA.wins++;
            allA.forEach(member => {
                const p = players.find(x => x.id === member.id);
                if (p) p.wins++;
                if (tournamentPlayerStats[member.id]) tournamentPlayerStats[member.id].wins++;
            });
            // เอาทีมแพ้ (ทีม B Index ที่ 1) ออกไปต่อท้ายคิว
            const loserTeam = tournamentQueue.splice(1, 1)[0];
            tournamentQueue.push(loserTeam);

        } else {
            // ทีมขวาชนะ! (ได้สถิติ + อยู่ต่อ)
            teamB.wins++;
            allB.forEach(member => {
                const p = players.find(x => x.id === member.id);
                if (p) p.wins++;
                if (tournamentPlayerStats[member.id]) tournamentPlayerStats[member.id].wins++;
            });
            // เอาทีมแพ้ (ทีม A Index ที่ 0) ออกไปต่อท้ายคิว
            const loserTeam = tournamentQueue.splice(0, 1)[0];
            tournamentQueue.push(loserTeam);
            
            // สลับตำแหน่ง 0 และ 1 เพื่อให้ทีม B ยังคงอยู่ที่ฝั่งขวา (Index 1) เสมอ
            const temp = tournamentQueue[0];
            tournamentQueue[0] = tournamentQueue[1];
            tournamentQueue[1] = temp;
        }

        // บันทึกประวัติแมตช์ลง globalMatchHistory
        globalMatchHistory.push({
            date: new Date().toISOString(),
            winners: (winnerSide === 'A' ? allA : allB).map(m => m.id),
            losers: (winnerSide === 'A' ? allB : allA).map(m => m.id)
        });
        localStorage.setItem('badminton_match_history', JSON.stringify(globalMatchHistory));

        // เซฟและอัปเดตระบบ
        scoreA = 0;
        scoreB = 0;
        saveTournamentState();
        savePlayers();
        renderPlayers();

        currentMatchNum++;
        
        if (tournamentSystem === 'fair' && tournamentQueue.every(t => t.playedInRound)) {
            reshuffleFairTeams();
        } else {
            switchPage('page-match-queue');
            renderQueue(); // โหลดคิวใหม่ โดนทีมใหม่จะเลื่อนขึ้นมาเป็นทีม B อัตโนมัติ
        }
    };

    function reshuffleFairTeams() {
        alert('🎉 ทุกคนได้แข่งครบแล้วในรอบนี้! ระบบกำลังสับเปลี่ยนทีมตามสถิติของรอบ (คนเก่งคู่คนอ่อน)');
        
        // Find all participating players from stats
        let participatingIds = Object.keys(tournamentPlayerStats);
        
        // Sort by wins (desc)
        participatingIds.sort((a, b) => {
            return tournamentPlayerStats[b].wins - tournamentPlayerStats[a].wins;
        });
        
        const mode = tournamentMatchMode;
        let availableNames = [...funnyTeamNames];
        shuffleArray(availableNames);
        
        let newTeams = [];
        let left = 0;
        let right = participatingIds.length - 1;
        
        while (left <= right) {
            let teamMembers = [];
            // Pick head
            if (left <= right) {
                const id1 = participatingIds[left++];
                teamMembers.push({ id: id1, name: players.find(p => p.id === id1).name });
            }
            // Pick tail
            if (teamMembers.length < mode && left <= right) {
                const id2 = participatingIds[right--];
                teamMembers.push({ id: id2, name: players.find(p => p.id === id2).name });
            }
            // Fill rest if mode > 2
            while (teamMembers.length < mode && left <= right) {
                const idN = participatingIds[left++];
                teamMembers.push({ id: idN, name: players.find(p => p.id === idN).name });
            }
            
            const randomName = availableNames.length > 0 ? availableNames.pop() : `ทีมที่ ${newTeams.length + 1}`;
            
            newTeams.push({
                teamName: randomName,
                members: teamMembers,
                subs: [],
                wins: 0,
                matches: 0,
                playedInRound: false
            });
        }
        
        tournamentQueue = newTeams;
        saveTournamentState();
        switchPage('page-match-queue');
        renderQueue();
    }

    // Auto-Resume: โหลดหน้าล่าสุดตอนเปิดเว็บใหม่
    const savedPage = localStorage.getItem('badminton_current_page');
    if (savedPage && savedPage !== 'page-home') {
        if (tournamentQueue.length >= 2) {
            if (savedPage === 'page-match-queue') {
                switchPage('page-match-queue');
                renderQueue();
            } else if (savedPage === 'page-scoreboard') {
                switchPage('page-scoreboard');
                updateScoreboardDisplay();
                const teamA = tournamentQueue[0];
                const teamB = tournamentQueue[1];
                const displayMembersA = teamA.members.map(p => p.name).concat(teamA.subs.map(p => `${p.name}(สุ่ม)`)).join(', ');
                const displayMembersB = teamB.members.map(p => p.name).concat(teamB.subs.map(p => `${p.name}(สุ่ม)`)).join(', ');
                document.getElementById('sb-team-a-name').innerHTML = `${teamA.teamName}<br><span style="font-size:1.8rem; font-weight:normal; color:rgba(255,255,255,0.9);">${displayMembersA}</span>`;
                document.getElementById('sb-team-b-name').innerHTML = `${teamB.teamName}<br><span style="font-size:1.8rem; font-weight:normal; color:rgba(255,255,255,0.9);">${displayMembersB}</span>`;
            } else {
                switchPage(savedPage);
            }
        } else {
            switchPage(savedPage); // เช่น หน้าจัดการผู้เล่น
        }
    } else {
        switchPage('page-home');
    }
});

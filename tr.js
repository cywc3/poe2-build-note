// 창백한 군주의 요구 친화력 이름: 카카오 거래소 /api/trade2/data/stats 한국어판 (영어 'Lesser Agility' → '날렵함')
const AFF_KO = {"Lesser Agility":"날렵함","Lesser Defiance":"반항","Lesser Assault":"습격","Lesser Menace":"위협","Lesser Arcana":"비전","Lesser Aegis":"비호","Lesser Impact":"충격","Lesser Influence":"영향력","Lesser Resilience":"탄력성","Lesser Wasting":"피폐","Lesser Leadership":"통솔력","Lesser Fulmination":"뇌전","Lesser Molten":"용암","Greater Assault":"습격","Lesser Glacial":"빙하","Lesser Bewitchment":"마술","Lesser Entropy":"엔트로피","Lesser Anima":"아니무스","Moderate Berserk":"광폭","Lesser Vitae":"활력","Greater Vitae":"활력","Greater Molten":"용암","Moderate Enhancement":"향상","Greater Defiance":"반항","Greater Arcana":"비전","Greater Impact":"충격","Greater Menace":"위협","Greater Anima":"아니무스","Greater Leadership":"통솔력","Moderate Aegis":"비호","Moderate Entropy":"엔트로피","Moderate Anima":"아니무스","Moderate Scorching":"작열","Moderate Vitae":"활력","Moderate Alacrity":"기민성","Greater Glacial":"빙하","Moderate Elusion":"도피","Moderate Lancing":"자창","Moderate Slinger":"팔매질","Moderate Satiety":"포만감","Moderate Resilience":"탄력성","Moderate Glacial":"빙하","Moderate Sanguimancy":"혈액술","Moderate Skulking":"은밀함","Moderate Bewitchment":"마술","Moderate Arctic":"한기","Moderate Agility":"날렵함","Moderate Crushing":"타쇄","Moderate Siege":"포위","Moderate Charged":"충전","Moderate Reaper":"수확자","Greater Entropy":"엔트로피","Moderate Gelid":"극한","Greater Bewitchment":"마술","Moderate Root":"뿌리","Moderate Boast":"호령","Moderate Marksman":"지정사수","Greater Fulmination":"뇌전","Moderate Viscera":"살덩이","Moderate Fulmination":"뇌전","Greater Wasting":"피폐","Moderate Flow":"흐름","Moderate Static":"정전기","Moderate Osteomancy":"뼈점술","Moderate Molten":"용암","Moderate Principle":"원칙","Moderate Hunger":"허기","Moderate Bond":"결속","Moderate Idolatry":"우상 숭배","Moderate Liturgy":"기도문","Moderate Virulence":"병독성","Moderate Welling":"용출","Greater Influence":"영향력","Moderate Ruination":"파멸","Moderate Leadership":"통솔력","Moderate Tumble":"구르기","Moderate Subdual":"진압","Greater Agility":"날렵함","Moderate Conduction":"전도","Moderate Morale":"사기","Moderate Bastion":"보루","Moderate Anemia":"빈혈","Moderate Monument":"기념물","Moderate Vigour":"원기","Moderate Initiative":"선제공격","Moderate Influence":"영향력","Moderate Thirst":"갈증","Moderate Adjuration":"포기","Moderate Horde":"떼","Moderate Dispersion":"분산","Greater Elusion":"도피","Moderate Order":"질서","Greater Aegis":"비호","Moderate Insulation":"단열","Greater Resilience":"탄력성","Lesser Elusion":"도피","Moderate Infernal":"지옥불"};
// 원본 데이터(영어, mobalytics·poe.ninja 그대로)를 한글판 명칭으로 바꿈. 사전은 dict.json (tools/build_dict.py 로 생성).
// 웹 화면과 폰 앱의 수집 결과가 모두 이 한 곳을 거침.
(function (root) {
  const ROMAN = new Set(['i', 'ii', 'iii', 'iv', 'v']);
  const gname = s => String(s).split('-').map(w => ROMAN.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const TITLES = { 'lvl 1-5': '레벨 1-5', 'lvl 6-14': '레벨 6-14', 'lvl 15-30': '레벨 15-30', 'lvl 31-51': '레벨 31-51', 'lvl 52+ concussive': '레벨 52+ (진탕 덫)', 'lvl 90 Cluster traps': '레벨 90 (집속 덫)' };
  // 빌드 이름·메모: 원문이 아래와 같을 때만 바꿈 (작성자가 고치면 원문 그대로)
  const NAMES = { '[1.0] Shadow leveling Guide by Fubgun': 'Fubgun 쉐도우 레벨링 가이드', '[1.0] Fubgun Shadow Endgame Guide': 'Fubgun 쉐도우 엔드게임 가이드' };
  const NOTES = {
    'Follow the level variants above as you progress throughout the campaign, notes outside of gear stats will change below (gems/passive skill tree/playstyle).': '위의 레벨 구간을 따라 캠페인을 진행하세요. 장비 옵션 외에 젬·패시브 트리·플레이 방식 메모는 구간마다 바뀝니다.',
    'You need 6 ascendancy points to play this build, stick with /, until you get': '이 빌드는 전직 포인트 6개가 있어야 제대로 돌아갑니다. 그 전까지는 레벨링 구성을 유지하세요.',
  };
  const RICH = { 'This is my endgame guide for shadow. \nLeveling Guide: https://mobalytics.gg/poe-2/builds/shadow-league-starter-leveling-guide': 'Fubgun의 쉐도우 엔드게임 가이드입니다. 레벨링은 레벨링 가이드를 따르세요.' };
  const WM = { Trap: '덫', 'Dual Dagger': '쌍단검', 'Bow / Quiver': '활 / 화살통', Dagger: '단검', Crossbow: '쇠뇌', Bow: '활', 'Two Handed Sword': '양손 검', Staff: '지팡이', Quarterstaff: '육척봉', Spear: '창', 'Two Handed Mace': '양손 철퇴', Sceptre: '셉터', Wand: '마법봉', Flail: '도리깨' };

  function make(DICT) {
    const pats = DICT.pats.map(([en, ko]) => {
      const order = []; let rx = '';
      for (const p of en.split(/(\{\d+(?::[^}]*)?\})/)) {
        const m = p.match(/^\{(\d+)(?::[^}]*)?\}$/);
        if (m) { rx += '([+-]?\\d+(?:\\.\\d+)?)'; order.push(+m[1]); } else rx += reEsc(p);
      }
      return { re: new RegExp('^' + rx + '$', 'i'), order, ko };
    });
    const manual = DICT.manual.map(([r, k]) => [new RegExp(r), k]);
    // 공식 거래소 스탯 목록(영어·한국어 같은 id 짝, 앱이 받아 둠 → DICT.trade). poe.ninja 사전(pats)·수동 표에 없을 때만 씀
    const NUM = '([+-]?\\d+(?:\\.\\d+)?)';
    const trade = [...(DICT.ee || []), ...(DICT.trade || [])].map(([en, ko]) => {
      const e = en.replace(/\s*\((Local|Global)\)$/, ''), k = ko.replace(/\s*\((특정|일반)\)$/, '');
      const rx = reEsc(e).replace(/\\\+#|#/g, NUM);
      return { re: new RegExp('^' + rx + '$', 'i'), ko: k, n: (e.match(/#/g) || []).length };
    }).sort((a, b) => b.re.source.length - a.re.source.length);
    const fillKo = (k, vals) => { let i = 0; return k.replace(/[+-]?#/g, m => { let v = vals[i++] ?? '?'; if (m[0] === '+') return /^-/.test(v) ? v : '+' + v.replace(/^\+/, ''); return v; }); };
    const tradeOne = line => { for (const p of trade) { const m = line.match(p.re); if (m) return fillKo(p.ko, m.slice(1)); } return null; };
    const tradeMod = line => {
      let r = tradeOne(line); if (r) return r;
      const b = line.match(/^Bonded: (.+)$/); if (b) { const x = tmod(b[1]); return '결속됨: ' + x; }
      if (/\breduced\b/.test(line)) { r = tradeOne(line.replace(/\breduced\b/, 'increased')); if (r) return r.replace(/증가/, '감소'); }
      if (/\d/.test(line)) for (const m of line.matchAll(/\b([A-Za-z]{3,})s\b/g)) { const sg = line.slice(0, m.index) + m[1] + line.slice(m.index + m[0].length); if ((r = tradeOne(sg))) return r; }
      return null;
    };
    const gemLow = new Map(Object.entries(DICT.gems).map(([k, v]) => [k.toLowerCase(), v]));
    const miss = new Set();
    const tmod = line0 => {
      { const af = String(line0).match(/^Grants (Lesser|Moderate|Greater) (\w+) Affinity$/); if (af) { const k = AFF_KO[af[1] + ' ' + af[2]]; return k ? { Lesser: '하위', Moderate: '중위', Greater: '상위' }[af[1]] + ' ' + k + ' 친화력 부여' : af[1] + ' ' + af[2] + ' Affinity 부여'; } } // 창백한 군주의 요구 친화력 (카카오 거래소 /data/stats 한국어 표기)
      const line = String(line0).replace(/[\u2018\u2019]/g, "'").trim();
      if (line.includes('\n')) { const w = tradeOne(line.replace(/\n\s+/g, '\n')); return w || line.split('\n').map(tmod).join('\n'); }
      for (const p of pats) {
        const m = line.match(p.re);
        if (!m) continue;
        const vals = {}; p.order.forEach((o, i) => vals[o] = m[i + 1]);
        return p.ko.replace(/\{(\d+)(?::([^}]*))?\}/g, (_, n, f) => { let v = vals[n] ?? '?'; if ((f || '').includes('+d') && !/^[+-]/.test(v)) v = '+' + v; return v; });
      }
      for (const [r, k] of manual) if (r.test(line)) return line.replace(r, k);
      const t = tradeMod(line); if (t) return t;
      miss.add(line); return line;
    };
    const tg = n => { const r = DICT.gems[n] || DICT.gs[n]; if (!r) miss.add('젬:' + n); return r || n; };
    const gemAlpha = new Map(Object.entries(DICT.gems).map(([k, v]) => [k.toLowerCase().replace(/[^a-z0-9]/g, ''), v]));
    const tsup = slug => { const n = gname(slug); const r = DICT.gems[n] || gemLow.get(n.toLowerCase()) || gemAlpha.get(String(slug).toLowerCase().replace(/[^a-z0-9]/g, '')); if (!r) miss.add('보조:' + slug); return r || n; };
    const tnode = n => { const r = DICT.nodes[n]; if (!r) miss.add('노드:' + n); return r || n; };
    // 마법 아이템 이름(접두어 + 베이스 + 접미어) → 한글판 베이스 이름
    let baseKeys = null;
    const magicBase = n => { if (!n) return null; baseKeys = baseKeys || Object.keys(DICT.bases).sort((a, b) => b.length - a.length); const k = baseKeys.find(b => b.length > 3 && (' ' + n + ' ').includes(' ' + b + ' ')); return k ? DICT.bases[k] : null; };
    const titem = it => {
      if (!it) return it;
      const n = String(it.n || '').replace(/[\u2018\u2019]/g, "'"); it.en = it.n;
      it.n = (it.u ? DICT.uniques[n] : null) || DICT.bases[n] || DICT.uniques[n] || magicBase(n) || (miss.add('아이템:' + n), n);
      it.m = it.m.map(m => (m.startsWith('!') ? '!' : '') + tmod(m.replace(/^!/, '')));
      return it;
    };
    const tcls = n => { const r = DICT.asc[n] || DICT.asc[n.replace('Witch Hunter', 'Witchhunter')]; if (!r) miss.add('전직:' + n); return r || n; };
    const twm = n => WM[n] || n.split('/').map(p => WM[p.trim()] || p.trim()).join(' / ');
    const titm = n => /^(Rare|Magic|Normal|Unique) /.test(n) ? n : (DICT.uniques[n] || DICT.bases[n] || (miss.add('메타 아이템:' + n), n));
    const dim = (rows, f) => (rows || []).map(r => [f(r[0]), r[1]]);

    function translate(raw) {
      const B = structuredClone(raw);
      for (const b of B.builds) {
        b.nameKo = NAMES[b.name] || b.name.replace(/^\[[\d.]+\]\s*/, '');
        for (const v of b.variants) {
          v.title = TITLES[v.title] || v.title.replace(/^lvl\s*/i, '레벨 ');
          if (v.desc && NOTES[v.desc]) v.desc = NOTES[v.desc];
          for (const x of Object.values(v.eq)) {
            if ('set1' in x || 'set2' in x || 'set3' in x) { titem(x.set1); titem(x.set2); titem(x.set3); } else titem(x);
          }
          for (const g of v.gems) { g.en = g.n; g.n = tg(g.n); g.sup = g.sup.map(s => [s[0], s[1], s[2] ? tg(s[2]) : tsup(s[0])]); } // 링크 빌드는 s[2]에 영어 이름
          for (const t of Object.values(v.tree)) if (t && !Array.isArray(t) && t.pri) t.pri = t.pri.map(p => [p[0], tnode(p[1]), p[2], p[3]]);
        }
        b.rich = (b.rich || []).filter(r => r.t !== 'Build Overview' || RICH[r.x]).map(r => RICH[r.x] ? { t: '개요', x: RICH[r.x] } : r);
      }
      const M = B.meta;
      if (M && M.all && M.trap) { // 링크 빌드는 메타가 없을 수 있음
        M.all.dims.class = dim(M.all.dims.class, tcls); M.all.dims.weaponmode = dim(M.all.dims.weaponmode, twm); M.all.dims.skills = dim(M.all.dims.skills, tg);
        M.infil.dims.weaponmode = dim(M.infil.dims.weaponmode, twm); M.infil.dims.skills = dim(M.infil.dims.skills, tg);
        const T = M.trap.dims;
        T.class = dim(T.class, tcls); T.weaponmode = dim(T.weaponmode, twm);
        for (const k of ['skills', 'allskills', 'spiritgems']) T[k] = dim(T[k], tg);
        T.items = dim(T.items, titm); T.keypassives = dim(T.keypassives, tnode); T.anointed = dim(T.anointed, tnode);
        for (const c of M.trap.chars) { c.sk = c.sk.filter(Boolean).map(tg); c.c = tcls(c.c); }
      }
      // 이 빌드의 전직·주 스킬 (예전 데이터는 인필트레이터·파편 덫)
      if (M) M.myClass = tcls(raw.ascNinja || raw.ascName || 'Infiltrator');
      B.myClass = tcls(raw.ascNinja || raw.ascName || 'Infiltrator');
      B.skillKo = tg((raw.skill && raw.skill[1]) || 'Shrapnel Trap');
      B.miss = [...miss].sort();
      return B;
    }
    // 내 캐릭터(poe.ninja 원본)용 개별 변환
    const tx = {
      gem: n => DICT.gems[n] || DICT.gs[n] || gemLow.get(String(n).toLowerCase()) || n,
      mod: tmod,
      item: n0 => { const n = String(n0).replace(/[\u2018\u2019]/g, "'"); return DICT.uniques[n] || DICT.bases[n] || magicBase(n) || n0; },
      base: n => DICT.bases[n] || n,
      unique: n => DICT.uniques[n] || null,
      node: n => DICT.nodes[n] || n,
      cls: tcls,
    };
    return { translate, gname, tx };
  }
  root.POE2TR = { make };
})(typeof window !== 'undefined' ? window : globalThis);

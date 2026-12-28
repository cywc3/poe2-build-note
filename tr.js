// 창백한 군주의 요구 친화력 이름: 카카오 거래소 /api/trade2/data/stats 한국어판 (영어 'Lesser Agility' → '날렵함')
const AFF_KO = {"Lesser Agility":"날렵함","Lesser Defiance":"반항","Lesser Assault":"습격","Lesser Menace":"위협","Lesser Arcana":"비전","Lesser Aegis":"비호","Lesser Impact":"충격","Lesser Influence":"영향력","Lesser Resilience":"탄력성","Lesser Wasting":"피폐","Lesser Leadership":"통솔력","Lesser Fulmination":"뇌전","Lesser Molten":"용암","Greater Assault":"습격","Lesser Glacial":"빙하","Lesser Bewitchment":"마술","Lesser Entropy":"엔트로피","Lesser Anima":"아니무스","Moderate Berserk":"광폭","Lesser Vitae":"활력","Greater Vitae":"활력","Greater Molten":"용암","Moderate Enhancement":"향상","Greater Defiance":"반항","Greater Arcana":"비전","Greater Impact":"충격","Greater Menace":"위협","Greater Anima":"아니무스","Greater Leadership":"통솔력","Moderate Aegis":"비호","Moderate Entropy":"엔트로피","Moderate Anima":"아니무스","Moderate Scorching":"작열","Moderate Vitae":"활력","Moderate Alacrity":"기민성","Greater Glacial":"빙하","Moderate Elusion":"도피","Moderate Lancing":"자창","Moderate Slinger":"팔매질","Moderate Satiety":"포만감","Moderate Resilience":"탄력성","Moderate Glacial":"빙하","Moderate Sanguimancy":"혈액술","Moderate Skulking":"은밀함","Moderate Bewitchment":"마술","Moderate Arctic":"한기","Moderate Agility":"날렵함","Moderate Crushing":"타쇄","Moderate Siege":"포위","Moderate Charged":"충전","Moderate Reaper":"수확자","Greater Entropy":"엔트로피","Moderate Gelid":"극한","Greater Bewitchment":"마술","Moderate Root":"뿌리","Moderate Boast":"호령","Moderate Marksman":"지정사수","Greater Fulmination":"뇌전","Moderate Viscera":"살덩이","Moderate Fulmination":"뇌전","Greater Wasting":"피폐","Moderate Flow":"흐름","Moderate Static":"정전기","Moderate Osteomancy":"뼈점술","Moderate Molten":"용암","Moderate Principle":"원칙","Moderate Hunger":"허기","Moderate Bond":"결속","Moderate Idolatry":"우상 숭배","Moderate Liturgy":"기도문","Moderate Virulence":"병독성","Moderate Welling":"용출","Greater Influence":"영향력","Moderate Ruination":"파멸","Moderate Leadership":"통솔력","Moderate Tumble":"구르기","Moderate Subdual":"진압","Greater Agility":"날렵함","Moderate Conduction":"전도","Moderate Morale":"사기","Moderate Bastion":"보루","Moderate Anemia":"빈혈","Moderate Monument":"기념물","Moderate Vigour":"원기","Moderate Initiative":"선제공격","Moderate Influence":"영향력","Moderate Thirst":"갈증","Moderate Adjuration":"포기","Moderate Horde":"떼","Moderate Dispersion":"분산","Greater Elusion":"도피","Moderate Order":"질서","Greater Aegis":"비호","Moderate Insulation":"단열","Greater Resilience":"탄력성","Lesser Elusion":"도피","Moderate Infernal":"지옥불"};
/* 친화력 효과: poe2db 한국어판 /kr/Affinity_Modifier (Affinities Mods). 키 = 영어 이름, 값 = [태그, [효과 줄…]] — 친화력 1개마다 순서대로 붙음 */
const AFF_FX = {"Lesser Molten":["화염",["화염 피해 10% 증가","화염 저항 +12%","화염 저항 최대치 +1%"]],"Lesser Glacial":["냉기",["냉기 피해 10% 증가","냉기 저항 +12%","냉기 저항 최대치 +1%"]],"Lesser Fulmination":["번개",["번개 피해 10% 증가","번개 저항 +12%","번개 저항 최대치 +1%"]],"Lesser Entropy":["카오스",["카오스 저항 +11%","카오스 저항 최대치 +1%","피격 시 물리 피해의 5%를 카오스 피해로 받음"]],"Lesser Impact":["물리",["물리 피해 12% 증가","기절 축적 20% 증가","최초 일격이 대상 타쇄"]],"Lesser Leadership":["소환수",["소환수 모든 원소 저항 +12%","소환수가 주는 피해 12% 증가","소환수의 부활 속도 8% 가속"]],"Lesser Vitae":["생명력",["생명력 최대치 +30","받은 피해의 8%를 생명력으로 회생","1초마다 생명력의 0.2% 재생"]],"Lesser Anima":["마나",["마나 최대치 +30","받은 피해의 8%를 마나로 회생","마나 재생 속도 20% 증가"]],"Lesser Resilience":["방어도",["방어도 12% 증가","방어도 +100","방지한 물리 피해의 2%를 생명력으로 회생"]],"Lesser Elusion":["회피",["회피 12% 증가","회피 +100","회피의 12%와 동일한 튕겨내기 평점 획득"]],"Lesser Aegis":["에너지 보호막",["에너지 보호막 최대치 12% 증가","에너지 보호막 최대치 +50","에너지 보호막 재충전 시작 속도 8% 가속"]],"Lesser Menace":["치명타",["치명타 피해 보너스 10% 증가","플레이어에 대한 명중의 치명타 피해 보너스 15% 감소","치명타 명중 확률 8% 증가"]],"Lesser Agility":["속도",["스킬 속도 4% 증가","이동 속도 2% 증가","재사용 대기시간 회복 속도 8% 증가"]],"Lesser Influence":["오라",["접근 효과 범위 12% 증가","오라 스킬의 점유 효율 4% 증가","오라 스킬의 강도 8% 증가"]],"Lesser Assault":["공격",["공격 피해 8% 증가","공격 속도 2% 증가","공격의 소모 효율 8% 증가"]],"Lesser Arcana":["시전",["시전 속도 2% 증가","주문 피해 8% 증가","주문의 소모 효율 8% 증가"]],"Lesser Defiance":["저항",["모든 원소 저항 +8%","원소 상태 이상 한계치 14% 증가","카오스 저항 +11%"]],"Lesser Wasting":["상태 이상",["적에게 적용되는 피해를 주는 상태 이상의 지속시간 12% 증가","상태 이상 유발 확률 8% 증가","피해를 주는 상태 이상의 피해 6%만큼 가속"]],"Lesser Bewitchment":["저주",["플레이어에게 적용되는 저주 효과 25% 감소","저주 활성화 속도 8% 가속","저주의 효과 범위 10% 증가"]],"Moderate Molten":["화염",["화염 저항 최대치 +1%","플레이어에게 적용되는 점화의 효과 20% 감소","화염 스킬의 공격 및 시전 속도 5% 증가","화염 피해 12% 증가","방지하는 화염 피해의 1%를 생명력으로 회생"]],"Moderate Scorching":["화염",["화염 저항 최대치 +1%","플레이어에게 적용되는 점화의 효과 20% 감소","플레이어가 유발한 점화가 피해 12% 가속","적에게 적용되는 점화 지속시간 12% 증가","플레이어에 의해 점화된 적의 화염 저항 -5%"]],"Moderate Infernal":["화염",["화염 저항 최대치 +1%","플레이어에게 적용되는 점화의 효과 20% 감소","원소 주입 지속시간 20% 증가","화염 피해 12% 증가","최대 화염 주입 +1"]],"Moderate Glacial":["냉기",["냉기 저항 최대치 +1%","플레이어에게 적용되는 동결 지속시간 20% 감소","동결 축적 20% 증가","적에게 적용되는 동결 지속시간 12% 증가","지난 8초 이내에 대상을 동결시킨 경우 1초마다 마나 최대치의 1% 회복"]],"Moderate Arctic":["냉기",["냉기 저항 최대치 +1%","플레이어에게 적용되는 냉각 효과 20% 감소","적에게 적용되는 냉각 지속시간 20% 증가","플레이어가 유발하는 냉각의 강도 30% 증가","적이 플레이어에 의해 냉각된 시간 1초당 받는 피해가 영구적으로 2% 증가, 최대 10%"]],"Moderate Gelid":["냉기",["냉기 저항 최대치 +1%","플레이어에게 적용되는 동결 지속시간 20% 감소","원소 주입 지속시간 20% 증가","냉기 피해 12% 증가","최대 냉기 주입 +1"]],"Moderate Fulmination":["번개",["번개 저항 최대치 +1%","플레이어에게 적용되는 감전 효과 20% 감소","번개 스킬의 공격 및 시전 속도 5% 증가","번개 피해 12% 증가","최근 4초 이내 명중으로 받은 번개 피해 50당 회피 +5"]],"Moderate Static":["번개",["번개 저항 최대치 +1%","플레이어에게 적용되는 감전 효과 20% 감소","감전 확률 20% 증가","플레이어가 유발하는 감전의 강도 20% 증가","플레이어가 감전시키는 적이 4초 동안 실명"]],"Moderate Charged":["번개",["번개 저항 최대치 +1%","플레이어에게 적용되는 감전 효과 20% 감소","원소 주입 지속시간 20% 증가","번개 피해 12% 증가","최대 번개 주입 +1"]],"Moderate Entropy":["카오스",["카오스 저항 최대치 +1%","카오스 저항 +13%","유발하는 부패 23% 증가","위축 강도 11% 증가","플레이어가 유발한 위축이 무한한 지속시간 보유"]],"Moderate Viscera":["물리",["출혈 중인 적에게 공격 명중 시 25%의 확률로 힘줄 절단 유발","물리 피해 12% 증가","플레이어가 유발하는 출혈의 강도 12% 증가","플레이어가 유발한 출혈이 피해 12% 가속","플레이어가 낮은 생명력 상태인 대상에게 유발하는 출혈이 가중됨"]],"Moderate Lancing":["물리",["플레이어가 꿰뚫기를 추출하는 대상을 4초 동안 힘줄 절단","물리 피해 12% 증가","꿰뚫기 강도 12% 증가","대상에게 적용할 수 있는 꿰뚫기 최대 횟수 +3","50%의 초과 확률로 추가 꿰뚫기 1개 추출"]],"Moderate Subdual":["물리",["적의 고정이 해제되고 4초 후에 적이 힘줄 절단 상태가 됨","물리 피해 12% 증가","고정 축적 33% 증가","고정 지속시간 12% 증가","고정된 대상에 대한 치명타 명중 피해에 행운 적용"]],"Moderate Crushing":["물리",["파괴되는 방어구 30% 증가","물리 피해 12% 증가","기절 축적 30% 증가","완전히 파괴된 방어구의 효과 20% 증가","적 강력 기절 시 방어구의 33% 파괴"]],"Moderate Osteomancy":["물리",["모독자 강도 10% 증가","물리 피해 12% 증가","뼈 스킬의 피해 12% 증가","모독자 최대치 +2","뼈 스킬로 희귀 또는 고유 적을 명중하면 10% 확률로 모독자 1 획득"]],"Moderate Root":["물리",["식물 스킬의 스킬 효과 지속시간 12% 증가","물리 피해 12% 증가","식물 스킬의 피해 12% 증가","식물이 12% 확률로 즉시 과성장","식물 스킬로 주는 물리 피해가 고정 유발"]],"Moderate Leadership":["소환수",["소환수 최대 생명력 12% 증가","소환수가 받는 물리 피해 15% 추가 감소","소환수가 1초마다 생명력의 1% 재생","소환수의 카오스 저항 +11%","소환수 스킬의 점유 효율 12% 증가"]],"Moderate Horde":["소환수",["소환수 지속시간 20% 증가","소환수 이동 속도 12% 증가","소환한 소환수의 일시적 소환수 스킬 제한 +1","소환수가 주는 피해 20% 증가","소환한 소환수의 일시적 소환수 스킬 제한 +2"]],"Moderate Bond":["소환수",["반려수의 이동 속도 5% 증가","반려수의 모든 원소 저항 +22%","반려수의 최대 생명력 30% 증가","반려수 스킬의 점유 효율 18% 증가","반려수 부활 시 4초에 걸쳐 플레이어의 생명력 최대치의 15% 회복"]],"Moderate Adjuration":["소환수",["소환수가 명령 스킬로 주는 피해 20% 증가","각 인형사 중첩의 지속시간 20% 증가","명령 스킬을 사용할 때마다 35%의 초과 확률로 인형사 중첩 획득","소환수가 명령 스킬로 주는 피해 12% 증가","인형사 최대 중첩 +1"]],"Moderate Vitae":["생명력",["1초마다 생명력의 0.5% 재생","최대 생명력 4% 증가","받은 피해의 10%를 생명력으로 회생","생명력 재생 속도 25% 증가","플레이어가 낮은 생명력 상태일 때 최대 생명력 상태로 간주됨"]],"Moderate Thirst":["생명력",["플라스크로 회복하는 생명력 20% 증가","최대 생명력 4% 증가","생명력 플라스크 충전량 33% 증가","생명력 재생 속도 25% 증가","생명력 플라스크가 1초마다 충전 1 획득"]],"Moderate Hunger":["생명력",["생명력 흡수량 33% 증가","최대 생명력 4% 증가","처치 시 생명력의 2% 회복","생명력을 흡수하는 동안 피해 30% 증가","생명력 흡수 속도 12% 가속"]],"Moderate Sanguimancy":["생명력",["주문의 마나 소모의 25%가 생명력 소모로 전환","최대 생명력 4% 증가","받은 피해의 10%를 생명력으로 회생","생명력 재생 속도 25% 증가","생명력 소모 효율 20% 증가"]],"Moderate Anima":["마나",["마나 소모 효율 12% 증가","최대 마나 4% 증가","받는 피해의 8%를 생명력 대신 마나로 소모","마나 회복 속도 8% 증가","플레이어가 낮은 마나 상태일 때 최대 마나 상태로 간주됨"]],"Moderate Welling":["마나",["플라스크로 얻는 마나 회복 20% 증가","최대 마나 4% 증가","마나 플라스크 충전량 33% 증가","마나 재생 속도 30% 증가","마나 플라스크가 1초마다 충전 1 획득"]],"Moderate Satiety":["마나",["마나 흡수량 33% 증가","최대 마나 4% 증가","처치 시 마나의 2% 회복","마나를 흡수하는 동안 피해 30% 증가","마나 흡수 속도 12% 가속"]],"Moderate Resilience":["방어도",["방어도의 +12%가 원소 피해에도 적용","방어도 16% 증가","기절 한계치 30% 증가","장착한 갑옷으로 얻는 방어도 30% 증가","낮은 생명력 상태일 때 방어도의 150%로 방어"]],"Moderate Elusion":["회피",["회피의 16%와 동일한 튕겨내기 평점 획득","회피 16% 증가","튕겨낸 명중의 피해 중 방지하는 피해 +1%","갑옷이 제공하는 회피 30% 증가","명중을 튕겨낼 시 장착한 아이템의 총 회피의 2%를 4초에 걸쳐 생명력으로 회복"]],"Moderate Aegis":["에너지 보호막",["에너지 보호막 재충전 시작 속도 12% 가속","에너지 보호막 최대치 16% 증가","에너지 보호막 최대치의 20%를 상태 이상 한계치에 추가","에너지 보호막 최대치의 20%를 기절 한계치에 추가","받은 물리 피해의 10%를 에너지 보호막으로 회생"]],"Moderate Initiative":["치명타",["최초 타격의 치명타 피해 보너스 15% 증가","플레이어에 대한 명중의 치명타 피해 보너스 20% 감소","최초 일격의 치명타 명중 확률 12% 증가","치명타 피해 보너스 15% 증가","최초 일격의 치명타 명중 확률 +2%"]],"Moderate Marksman":["치명타",["플레이어의 징표 스킬의 효과 15% 증가","플레이어에 대한 명중의 치명타 피해 보너스 20% 감소","치명타 피해 보너스 15% 증가","징표가 찍힌 적에 대한 치명타 명중 확률 +1%","징표가 찍힌 대상이 치명타 명중으로 받는 피해 7% 증가"]],"Moderate Reaper":["치명타",["최근 4초 이내 적을 마무리 타격한 경우 치명타 피해 보너스 15% 증가","플레이어에 대한 명중의 치명타 피해 보너스 20% 감소","최근 4초 이내 마무리 타격한 경우 치명타 명중 확률 15% 증가","마무리 타격 한계치 12% 증가","증가한 마무리 타격 한계치 5%당 치명타 피해 보너스 1% 증가"]],"Moderate Skulking":["치명타",["매복 스킬의 치명타 피해 보너스 15% 증가","플레이어에 대한 명중의 치명타 피해 보너스 20% 감소","매복 스킬의 치명타 명중 확률 15% 증가","치명타 피해 보너스 12% 증가","매복 스킬의 치명타 명중 확률 +2%"]],"Moderate Agility":["속도",["이동 속도 3% 증가","플레이어에게 적용되는 버프가 5% 더 느리게 만료됨","달리기 시작할 때 무작위 상태 이상 제거","달리는 동안 이동 속도 8% 증가","최근 4초 이내 명중당한 경우 달리는 동안 강력 기절하지 않음"]],"Moderate Tumble":["속도",["이동 속도 3% 증가","최근 4초 이내 회피 구르기를 사용하지 않은 경우 회피 구르기 속도 12% 가속","최근 4초 이내 회피 구르기를 사용하지 않은 경우 회피 구르기 시 무작위 상태 이상 제거","최근 4초 이내 회피 구르기를 사용하지 않은 경우 회피 구르기 거리 +1미터","회피 구르기 후 플레이어의 속도가 감속의 영향을 받지 않음"]],"Moderate Alacrity":["속도",["이동 속도 3% 증가","디버프의 감속 효력 10% 감소","재사용 대기시간 회복 속도 10% 증가","최근 4초 이내 사용한 재사용 대기시간이 있는 스킬 가짓수당 재사용 대기시간 회복 속도 5% 증가","재사용 대기 중인 스킬 가짓수당 명중으로 주는 피해 10% 증가"]],"Moderate Influence":["오라",["오라 스킬의 점유 효율 6% 증가","오라 스킬의 강도 12% 증가","접근해 있는 동료들의 카오스 저항 +11%","접근 효과 범위 16% 증가","접근해 있는 동료들의 모든 원소 저항 +12%"]],"Moderate Vigour":["오라",["오라 스킬의 점유 효율 6% 증가","오라 스킬의 강도 12% 증가","동료가 접근해 있는 동안 1초마다 생명력 최대치의 1% 재생","접근 효과 범위 16% 증가","접근해 있는 동료들이 1초마다 플레이어의 최대 생명력의 1% 재생"]],"Moderate Morale":["오라",["오라 스킬의 점유 효율 6% 증가","오라 스킬의 강도 12% 증가","동료가 접근해 있는 동안 마나 재생 속도 50% 증가","접근 효과 범위 16% 증가","접근해 있는 동료들의 마나 재생 속도 50% 증가"]],"Moderate Enhancement":["공격",["공격 피해 14% 증가","근접 타격 범위 +0.1미터","공격 속도 4% 증가","근접 타격 범위 +0.2미터","타격이 방사 피해를 줌"]],"Moderate Bastion":["공격",["막기 확률 15% 증가","강력 기절 축적이 떨어지는 속도 25% 가속","공격 속도 4% 증가","최대 막기 확률 +1%","최근 4초 이내 막기 스킬로 명중을 막아낸 경우 공격 피해 30% 증가"]],"Moderate Berserk":["공격",["적에게 명중당하면 격노 5 획득","명중 시 격노 2 획득","명중으로 격노 획득 시 6%의 확률로 격노 최대치 획득","격노 최대치 +3","격노가 최대치일 때 스킬 속도 6% 증가"]],"Moderate Flow":["공격",["스킬의 연계 상실 속도 20% 감속","명중 시 20% 확률로 추가 연계 1 축적","공격 속도 4% 증가","스킬이 소모한 연계 하나당 주는 피해 4% 증가","스킬 사용으로 소모한 연계 하나당 생명력 최대치의 1%를 4초에 걸쳐 회복"]],"Moderate Boast":["공격",["강화된 공격이 주는 피해 20% 증가","함성이 적용된 총 위세 12% 증가","함성이 공격 1회 추가로 강화","함성 스킬의 효과 범위 20% 증가","강화된 공격이 피해의 8%를 추가 물리 피해로 획득"]],"Moderate Monument":["공격",["공격의 소모 효율 12% 증가","토템의 공격 속도 6% 증가","토템이 있는 동안 공격 속도 6% 증가","토템이 있는 동안 공격 피해 12% 증가","공격을 사용하는 소환 가능한 토템 최대치 +1"]],"Moderate Siege":["시전",["주문 스킬의 효과 범위 12% 증가","시전 속도 4% 증가","범위 스킬 명중 시 20%의 확률로 적을 밀어냄","주문 범위 피해 12% 증가","최근 4초 이내 주문을 시전하지 않은 경우 주문의 효과 범위 30% 증가"]],"Moderate Slinger":["시전",["주문 스킬의 투사체 속도 15% 증가","시전 속도 4% 증가","주문 스킬이 15%의 확률로 투사체 2개 추가 발사","주문 피해 12% 증가","주문의 투사체 연쇄 +1회"]],"Moderate Idolatry":["시전",["주문의 소모 효율 12% 증가","토템의 주문 시전 속도 6% 증가","자신에게 토템이 있는 동안 시전 속도 6% 증가","토템이 있는 동안 주문 피해 12% 증가","주문을 시전하는 소환 가능한 토템 최대치 +1"]],"Moderate Principle":["시전",["메타 스킬의 에너지 획득 12% 증가","기원형 주문의 치명타 피해 보너스 12% 증가","기원 주문이 20% 확률로 절반의 에너지 소모","기원 주문으로 주는 피해 12% 증가","기원 스킬의 에너지 최대치 20% 증가"]],"Moderate Dispersion":["저항",["화염 저항 +15%","화염 저항 최대치 +1%","플레이어에게 적용되는 점화의 효과 30% 감소","원소 상태 이상 한계치 16% 증가","냉기 및 번개 피해의 5%를 화염 피해로 받음"]],"Moderate Insulation":["저항",["냉기 저항 +15%","냉기 저항 최대치 +1%","플레이어에게 적용되는 냉각 효과 30% 감소","원소 상태 이상 한계치 16% 증가","화염 및 번개 피해의 5%를 냉기 피해로 받음"]],"Moderate Conduction":["저항",["번개 저항 +15%","번개 저항 최대치 +1%","플레이어에게 적용되는 감전 효과 30% 감소","원소 상태 이상 한계치 16% 증가","화염 및 냉기 피해의 5%를 번개 피해로 받음"]],"Moderate Order":["저항",["카오스 저항 +13%","카오스 저항 최대치 +1%","플레이어에게 적용되는 위축 효과 30% 감소","원소 상태 이상 한계치 16% 증가","명중당했을 때 받는 카오스 피해의 5%를 무작위 원소 피해로 받음"]],"Moderate Virulence":["상태 이상",["명중 시 20%의 확률로 중독 유발","중독 지속시간 12% 증가","플레이어가 유발하는 중독의 강도 8% 증가","플레이어에게 적용되는 상태 이상 지속시간 12% 감소","대상이 동시에 영향을 받을 수 있는 플레이어의 중독 효과 개수 +1"]],"Moderate Anemia":["상태 이상",["플레이어가 유발한 출혈이 피해 8% 가속","출혈 지속시간 12% 증가","플레이어가 유발하는 출혈의 강도 8% 증가","플레이어에게 적용되는 상태 이상 지속시간 12% 감소","플레이어가 공격으로 명중하는 대상의 출혈이 20%의 확률로 가중됨"]],"Moderate Bewitchment":["저주",["저주의 마나 소모 효율 12% 증가","저주 스킬의 시전 속도 12% 증가","플레이어가 저주하는 적의 모든 저항 -5%","저주 강도 12% 증가","추가 저주 1개 적용 가능"]],"Moderate Ruination":["저주",["저주 활성화 속도 15% 가속","저주 스킬의 시전 속도 12% 증가","저주 지속시간 20% 감폭","저주 강도 12% 증가","최근 4초 이내 저주를 유발한 경우 1초마다 마나 최대치의 1% 회복"]],"Moderate Liturgy":["저주",["저주의 마나 소모 효율 12% 증가","저주의 효과 범위 12% 증가","저주 스킬의 제한 +1","저주 강도 12% 증가","저주받은 지대 위에 있는 동안 비전 쇄도 상태"]],"Greater Molten":["화염",["화염 저항 +20%","플레이어에게 적용되는 점화의 효과 33% 감소","화염 저항 최대치 +1%","피해의 10%를 추가 화염 피해로 획득","명중 시 적 화염 저항을 무시","화염 스킬 명중 시 4초 동안 적을 재로 덮음","모든 화염 스킬 레벨 +1"]],"Greater Glacial":["냉기",["냉기 저항 +20%","플레이어에게 적용되는 동결 지속시간 33% 감소","냉기 저항 최대치 +1%","피해의 10%를 추가 냉기 피해로 획득","명중 시 적 냉기 저항을 무시","플레이어가 동결시킨 적이 받는 피해 12% 증가","모든 냉기 스킬 레벨 +1"]],"Greater Fulmination":["번개",["번개 저항 +20%","플레이어에게 적용되는 감전 효과 33% 감소","번개 저항 최대치 +1%","피해의 10%를 추가 번개 피해로 획득","명중 시 적 번개 저항을 무시","전기 처형된 대상에 대한 번개 피해에 행운 적용","모든 번개 스킬 레벨 +1"]],"Greater Entropy":["카오스",["위축 강도 11% 증가","카오스 저항 +17%","카오스 저항 최대치 +1%","피해의 11%를 추가 카오스 피해로 획득","유발하는 부패 37% 증가","접근해 있는 적들의 카오스 저항 0","모든 카오스 스킬 레벨 +1"]],"Greater Impact":["물리",["플레이어에게 적용되는 출혈 지속시간 50% 감소","기절 축적 40% 증가","물리 피해 20% 증가","피해의 10%를 추가 물리 피해로 획득","명중 시 20%의 확률로 적 몬스터 물리 피해 감소를 무시","기절 한계치 30% 증가","모든 물리 스킬 레벨 +1"]],"Greater Leadership":["소환수",["소환수 모든 원소 저항 +20%","소환수 최대 생명력 16% 증가","소환수가 주는 피해 18% 증가","소환수의 부활 속도 12% 가속","소환수가 생명력이 0이 되고 4초 후까지 죽지 않음","소환수 스킬의 점유 효율 6% 증가","소환수가 방대함"]],"Greater Vitae":["생명력",["생명력 최대치 +60","받은 피해의 12%를 생명력으로 회생","1초마다 생명력의 1% 재생","상실한 점유되지 않은 생명력의 5%당 생명력 회복 속도 3% 증가","최대 생명력 6% 증가","적 처치 시 2%의 확률로 모든 생명력 회복","낮은 생명력 상태가 되면 생명력 최대치의 100% 회복, 30초마다 최대 1번 발동"]],"Greater Anima":["마나",["마나 최대치 +60","받은 피해의 20%를 마나로 회생","받는 피해의 12%를 생명력 대신 마나로 소모","상실한 마나 10%당 마나 재생 속도 3% 증가","최대 마나 6% 증가","마나 회복 속도 20% 증가","마나 최대치의 총 100%에 해당하는 마나 소모 후 8초 동안 비전 쇄도 획득"]],"Greater Resilience":["방어도",["방어도의 +20%가 카오스 피해에도 적용","방어도 +200","방어구의 모든 이동 페널티 무시","기절 한계치 +300","50% 미만의 원소 저항 하나당 방어도의 20%가 원소 피해에도 적용","장착한 갑옷으로 얻는 방어도 50% 증가","8초마다 플레이어가 장착한 아이템의 총 방어도의 6%를 8초 동안 가호로 획득"]],"Greater Elusion":["회피",["실명 효과 30% 증가","회피 +200","튕겨내기 평점 10% 증가","튕겨낸 명중의 피해 중 방지하는 피해 +2%","모든 장착한 방어구 아이템이 회피를 부여할 경우 이동 속도 5% 증가","갑옷이 제공하는 회피 50% 증가","최근 4초 이내 명중을 튕겨낸 경우 회피 +400"]],"Greater Aegis":["에너지 보호막",["받은 원소 피해의 15%를 에너지 보호막으로 회생","에너지 보호막 최대치 +100","에너지 보호막 재충전 속도 20% 증가","에너지 보호막 재충전 시작 속도 16% 가속","장착한 방어구 아이템이 모두 에너지 보호막을 부여하는 경우 에너지 보호막 재충전 지연 -0.3초","장착한 갑옷으로 얻는 에너지 보호막 70% 증가","잃은 에너지 보호막 5%당 에너지 보호막 재충전 속도 3% 증가"]],"Greater Menace":["치명타",["플레이어에 대한 명중의 치명타 피해 보너스 25% 감소","치명타 명중 확률 12% 증가","일반 정확도 20% 증가","치명타 피해 보너스 12% 증가","정확도 333당 치명타 피해 보너스 1% 증가","치명타 확률 +2%","치명타 시 마무리 타격 가능"]],"Greater Agility":["속도",["디버프의 감속 효력 15% 감소","플레이어에게 적용되는 디버프가 20% 더 빠르게 만료됨","이동 속도 4% 증가","플레이어에게 적용되는 버프가 10% 더 느리게 만료됨","방어구의 모든 이동 페널티 무시","스킬 속도 6% 증가","4초 이상 달리던 도중 달리기를 중단하면 4초 동안 맹공 획득"]],"Greater Influence":["오라",["접근해 있는 동료들에게 걸린 상태 이상의 지속시간 50% 감소","접근 효과 범위 20% 증가","접근해 있는 동료들의 기절 및 상태 이상 한계치 50% 증가","오라 스킬의 점유 효율 8% 증가","접근해 있는 동료들의 원소 저항 최대치 +2%","오라 스킬의 강도 16% 증가","모든 오라 스킬 레벨 +1"]],"Greater Assault":["공격",["공격 피해 16% 증가","공격의 소모 효율 16% 증가","일반 정확도 20% 증가","공격 효과 범위 12% 증가","최근 4초 이내 사용한 공격 1회당 공격 1%씩, 최대 12% 증가","공격 중에 약한 기절에 당하지 않음","모든 공격 스킬 레벨 +1"]],"Greater Arcana":["시전",["주문 피해 16% 증가","주문의 소모 효율 16% 증가","시전 속도 8% 증가","스킬 효과 지속시간 16% 증가","최근 8초 내에 시전한 각기 다른 주문 하나당 시전 속도 4% 증가","7초마다 다음에 시전하는 주문이 초기 비용 무시","모든 주문 스킬 레벨 +1"]],"Greater Defiance":["저항",["모든 원소 저항 +12%","원소 상태 이상 한계치 20% 증가","모든 저항 최대치 +1%","플레이어에게 적용되는 상태 이상 지속시간 30% 감소","플레이어의 원소 저항이 저주로 낮아지지 않음","원소 저항 33% 증가","피격 시 물리 피해의 5%를 무작위 원소 피해로 받음"]],"Greater Wasting":["상태 이상",["플레이어에게 적용되는 상태 이상 지속시간 18% 감소","피해를 주는 상태 이상의 피해 10%만큼 가속","적에게 적용되는 피해를 주는 상태 이상의 지속시간 12% 증가","희귀 또는 고유 적에게 상태 이상을 유발할 확률 20% 증가","플레이어가 최초 일격으로 유발하는 피해를 주는 상태 이상의 강도 33% 증가","낮은 생명력 상태가 되면 피해를 주는 상태 이상 모두 제거","플레이어가 낮은 생명력 상태인 대상에게 유발하는 피해를 주는 상태 이상의 강도 33% 증가"]],"Greater Bewitchment":["저주",["저주의 마나 소모 효율 15% 증가","플레이어에게 적용되는 저주 효과 35% 감소","저주 강도 12% 증가","플레이어가 저주한 적 처치 시 시신이 폭발","저주의 효과 범위 18% 증가","낮은 마나 상태일 때 저주의 활성화 지연시간 없음","모든 저주 스킬 레벨 +1"]]};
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
    let baseKeys = null, baseInv = null;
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
      // 아무 이름(영어·한글, 마법 아이템 접두·접미 붙은 것 포함)에서 영어 베이스 찾기
      baseFind: n0 => { if (!n0) return null; const n = String(n0).trim(); if (DICT.bases[n]) return n; baseInv = baseInv || Object.fromEntries(Object.entries(DICT.bases).map(([e, v]) => [v, e])); if (baseInv[n]) return baseInv[n];
        baseKeys = baseKeys || Object.keys(DICT.bases).sort((a, b) => b.length - a.length); const e = baseKeys.find(b => b.length > 3 && (' ' + n + ' ').includes(' ' + b + ' ')); if (e) return e;
        const ko = Object.keys(baseInv).sort((a, b) => b.length - a.length).find(k => k.length > 1 && n.includes(k)); return ko ? baseInv[ko] : null; },
      baseEn: k => { if (!k) return null; baseInv = baseInv || Object.fromEntries(Object.entries(DICT.bases).map(([e, v]) => [v, e])); return DICT.bases[k] ? k : (baseInv[k] || null); }, // 한글 베이스 → 영어 (크래프트 오브 엑자일 보내기)
      unique: n => DICT.uniques[n] || null,
      node: n => DICT.nodes[n] || n,
      cls: tcls,
    };
    return { translate, gname, tx };
  }
  root.POE2TR = { make };
})(typeof window !== 'undefined' ? window : globalThis);

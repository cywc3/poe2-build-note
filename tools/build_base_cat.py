#!/usr/bin/env python3
"""베이스 이름 → 거래소 종류(category) 표 (base_cat.json). 거래소 '베이스 고정'을 끄면 이 종류로 찾음.
원본: Exiled Exchange 2 (MIT) renderer/public/data/en/items.ndjson 의 craftable.category
쓰는 법: python3 tools/build_base_cat.py <EE2>/renderer/public/data/en/items.ndjson
종류 이름은 카카오 거래소 /api/trade2/data/filters 의 category 선택지와 맞춤."""
import json, sys
M = {'Claw':'weapon.claw','Dagger':'weapon.dagger','One Hand Sword':'weapon.onesword','One Hand Axe':'weapon.oneaxe','One Hand Mace':'weapon.onemace',
 'Spear':'weapon.spear','Flail':'weapon.flail','Two Hand Sword':'weapon.twosword','Two Hand Axe':'weapon.twoaxe','Two Hand Mace':'weapon.twomace',
 'Warstaff':'weapon.warstaff','Talisman':'weapon.talisman','Bow':'weapon.bow','Crossbow':'weapon.crossbow','Wand':'weapon.wand','Sceptre':'weapon.sceptre',
 'Staff':'weapon.staff','TrapTool':'weapon.trap','Helmet':'armour.helmet','Body Armour':'armour.chest','Gloves':'armour.gloves','Boots':'armour.boots',
 'Quiver':'armour.quiver','Shield':'armour.shield','Targe':'armour.targe','CrestShield':'armour.crestshield','Focus':'armour.focus','Buckler':'armour.buckler',
 'Amulet':'accessory.amulet','Ring':'accessory.ring','Belt':'accessory.belt','Jewel':'jewel'}
out = {}
for line in open(sys.argv[1], encoding='utf-8'):
    d = json.loads(line)
    if d.get('namespace') != 'ITEM': continue
    c = (d.get('craftable') or {}).get('category')
    if c in M: out[d['refName']] = M[c]
json.dump(out, open('base_cat.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out))

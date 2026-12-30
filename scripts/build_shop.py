# -*- coding: utf-8 -*-
"""把 QQPet 商城在售清单（shop.json + goods.json）导出为 pet-app/js/shop-data.js。
   物品名称/价格/效果/解锁等级照搬 QQPet；图标形状与配色由本项目分配（贴纸 SVG 由 room-icons.js 渲染）。"""
import json, hashlib, io, os

ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
QQ = os.path.join(ROOT, 'reference', 'qqpet-main', 'src', 'renderer', 'pet')
goods = json.load(open(os.path.join(QQ, 'data', 'goods.json'), encoding='utf-8'))
shop = json.load(open(os.path.join(QQ, 'data', 'shop.json'), encoding='utf-8'))

def pick_ico(kind, name, gid):
    n = name
    if kind == 'food':
        if any(k in n for k in ['冰激凌', '冰棒', '雪糕', '冰一夏']): return 'icecream'
        if any(k in n for k in ['奶茶', '茶', '咖啡', '可乐', '菓珍', '汁', '酸酸乳', '龙井']): return 'drink'
        if any(k in n for k in ['奶粉', '牛奶', '酸奶']): return 'bottle'
        if any(k in n for k in ['米米花', '爆米花']): return 'popcorn'
        if any(k in n for k in ['蛋糕', '布丁', '饼', '月饼']): return 'cake'
        if any(k in n for k in ['能量包']): return 'snack'
        if any(k in n for k in ['面', '粉']): return 'noodle'
        if any(k in n for k in ['盖饭', '炒饭', '饭']): return 'dish'
        if any(k in n for k in ['粥', '汤', '豆花', '羹', '蛋花']): return 'soup'
        if any(k in n for k in ['饺', '包', '汤圆', '年糕', '粽']): return 'bun'
        if any(k in n for k in ['肠', '火腿']): return 'sausage'
        if any(k in n for k in ['对虾', '大闸蟹', '龙虾', '蟹', '虾']): return 'shrimp'
        if '沙拉' in n: return 'salad'
        if '巧克力' in n: return 'choc'
        if any(k in n for k in ['糖', '豆', '卷']): return 'candy'
        if any(k in n for k in ['脆', '薯', '片', '酥', '笋']): return 'snack'
        if '蛋' in n: return 'egg'
        if '果' in n: return 'fruit'
        if '鱼' in n: return 'fish'
        return 'dish'
    if kind == 'clean':
        if '吹风' in n: return 'dryer'
        if '毛巾' in n: return 'towel'
        if '镜' in n: return 'mirror'
        if any(k in n for k in ['按摩', '减肥']): return 'massager'
        if '梳' in n: return 'brush'
        if '牙膏' in n: return 'toothpaste'
        if any(k in n for k in ['洗发', '香波', '洗面', '沐浴', '护发', '定型']): return 'shampoo'
        if any(k in n for k in ['喷湿', '防蚊', '香薰', '金水', '香水']): return 'spray'
        if '粉' in n: return 'powder'
        return 'soap'
    if kind == 'medicine':
        if any(k in n for k in ['根', '草', '乌', '散', '汤']): return 'herb'
        if '膏' in n: return 'tube'
        if any(k in n for k in ['糖浆', '水', '油', '露', '剂']): return 'medbottle'
        return 'blister'
    if kind == 'toy':
        if 'MP3' in n.upper(): return 'mp3'
        if '棒球棒' in n: return 'bat'
        if '棒球' in n: return 'ball'
        if '笔记本' in n: return 'notebook'
        if '滑板' in n: return 'skateboard'
        return 'ball'
    if kind == 'nums':
        return {'yb': 'coin', 'ybCut': 'tax', 'growth': 'growth', 'growthCut': 'pill', 'health': 'flask'}.get(gid, 'coin')
    if kind == 'background': return 'frame'
    return 'dish'

BG_THEME = {'无背景': 0, '背景1': 1, '背景2': 2, '背景3': 3, '背景4': 4, '背景5': 5, '背景6': 6, '背景10': 7, '背景11': 8, '背景13': 9}
FIXED_PAL = {'coin': 2, 'tax': 0, 'growth': 3, 'pill': 6, 'flask': 8, 'frame': 5}

def pal_of(gid, ico):
    if ico in FIXED_PAL: return FIXED_PAL[ico]
    h = int(hashlib.md5(gid.encode()).hexdigest(), 16)
    return h % 12

def build_item(kind, gid, g):
    ico = pick_ico(kind, g['name'], gid)
    item = {
        'id': gid, 'kind': kind, 'name': g['name'], 'price': int(g.get('price') or 0),
        'ico': ico, 'pal': pal_of(gid, ico),
    }
    for k in ('hunger', 'clean', 'mood', 'intel', 'charm', 'strong'):
        if g.get(k): item[k] = int(g[k])
    if g.get('needLevel'): item['needLevel'] = int(g['needLevel'])
    if g.get('PD'): item['pd'] = True
    if g.get('useTimeing'): item['useTime'] = int(g['useTimeing'])
    if g.get('group'): item['group'] = int(g['group'])
    if g.get('useId'): item['useId'] = g['useId']
    if g.get('desc') and kind != 'background': item['rawDesc'] = g['desc']
    # 药品：恢复健康点数（还魂丹/百草丹直接回满，其余 +1）
    if kind == 'medicine':
        item['heal'] = 5 if g['name'] in ('还魂丹', '百草丹') else 1
    if kind == 'nums':
        item['target'] = g.get('useId') or gid
        item['value'] = int(g.get('value') or 0)
    if kind == 'background':
        item['theme'] = BG_THEME.get(g['name'], 0)
    # 展示文案
    parts = []
    if item.get('hunger'): parts.append('饱食 +%d' % item['hunger'])
    if item.get('clean'): parts.append('清洁 +%d' % item['clean'])
    if item.get('mood'): parts.append('心情 +%d' % item['mood'])
    if item.get('intel'): parts.append('智力 +%d' % item['intel'])
    if item.get('charm'): parts.append('魅力 +%d' % item['charm'])
    if item.get('strong'): parts.append('体力 +%d' % item['strong'])
    if kind in ('food', 'clean'): parts.append('额外心情 +20')
    if kind == 'medicine': parts.append('生病时使用 · ' + ('恢复健康' if item['heal'] >= 5 else '健康 +1'))
    if kind == 'nums':
        t, v = item['target'], item['value']
        sign = '+' if v > 0 else ''
        label = {'yb': '元宝', 'growth': '成长', 'health': '健康'}.get(t, t)
        parts.append('%s %s%d' % (label, sign, v))
    if kind == 'background':
        if item.get('theme', 0) == 0:
            parts.append('卸下当前房间装扮')
        else:
            parts.append('房间氛围 %d · 持续 %d 分钟 · 成长 +%d/小时' % (item['theme'], item.get('useTime') or 0, item.get('group') or 0))
    elif item.get('useTime') and item.get('group'):
        parts.append('持续 %d 分钟 · 成长 +%d/小时' % (item['useTime'], item['group']))
    item['desc'] = ' · '.join(parts)
    if item.get('rawDesc'):
        item['note'] = item['rawDesc']
    return item

order = [('shopWy', 'food'), ('shopWy', 'clean'), ('shopWy', 'medicine'), ('shopGN', 'toy'), ('shopGN', 'nums'), ('shopZB', 'background')]
items, seen = [], set()
for tab, cat in order:
    ids = [i for pg in shop[tab][cat] for i in pg]
    for gid in ids:
        if gid in seen: continue
        seen.add(gid)
        items.append(build_item(cat, gid, goods[cat]['_' + gid]))

out = os.path.join(os.path.dirname(__file__), '..', 'js', 'shop-data.js')
with io.open(out, 'w', encoding='utf-8') as f:
    f.write('/* QQPet 商城在售商品全量目录（119 件）：名称 / 价格 / 效果 / 解锁等级取自 yibinliao/qqpet（GPL-3.0）的\n'
            '   shop.json + goods.json；图标形状(ico)与配色(pal)为本项目按统一贴纸画风分配的元数据，图形在 room-icons.js。 */\n')
    f.write('window.QQ_SHOP = ' + json.dumps(items, ensure_ascii=False, separators=(',', ':')) + ';\n')

from collections import Counter
print('items', len(items), Counter(x['kind'] for x in items))
print('icons', Counter(x['ico'] for x in items).most_common())
print('price range', min(x['price'] for x in items), max(x['price'] for x in items))
print('no price?', [x['name'] for x in items if not x['price']])
for x in items[:4]: print(x)
missing = [x['name'] for x in items if x['ico'] in ('dish',) and x['kind'] == 'food' and x['name'] not in ('炸虾盖饭','金钢竹筒饭','德克士袋饭','德克士盖饭','金玉良缘','灵芝仙人掌')]
print('food fallback dish:', missing)

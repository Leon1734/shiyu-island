"""Read the source database in read-only mode; export the 30 children's classics & guwen works."""
import argparse
import json
import re
import sqlite3
import sys
from pathlib import Path
from pypinyin import Style, lazy_pinyin, load_phrases_dict

TOOLS_DIR = Path(__file__).resolve().parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

from extract_resources import READINGS as BASE_READINGS  # noqa: E402

CLASSICS_READINGS = {
    **BASE_READINGS,
    '子不学': 'zǐ bù xué',
    '教五子': 'jiào wǔ zǐ',
    '为人子': 'wéi rén zǐ',
    '犹子': 'yóu zǐ',
    '子道亏': 'zǐ dào kuī',
    '人遗子': 'rén yí zǐ',
    '我教子': 'wǒ jiào zǐ',
    '玉不琢': 'yù bù zhuó',
    '老何为': 'lǎo hé wéi',
    '弟于长': 'tì yú zhǎng',
    '首孝弟': 'shǒu xiào tì',
    '靡恃己长': 'mǐ shì jǐ cháng',
    '忠则尽命': 'zhōng zé jìn mìng',
    '似兰斯馨': 'sì lán sī xīn',
    '投分': 'tóu fèn',
    '亲所恶': 'qīn suǒ wù',
    '上循分': 'shàng xún fèn',
    '下称家': 'xià chèn jiā',
    '行勿懒': 'xíng wù lǎn',
    '长者': 'zhǎng zhě',
    '伯叔': 'bó shū',
    '柏水窦章': 'bǎi shuǐ dòu zhāng',
    '俞任袁柳': 'yú rén yuán liǔ',
    '严华': 'yán huà',
    '论语': 'lún yǔ',
    '子曰': 'zǐ yuē',
    '不亦说乎': 'bù yì yuè hū',
    '可以为师': 'kě yǐ wéi shī',
    '调素琴': 'tiáo sù qín',
    '子云亭': 'zǐ yún tíng',
    '孔子云': 'kǒng zǐ yún',
    '甚蕃': 'shèn fán',
    '鲜有闻': 'xiǎn yǒu wén',
    '为乐者': 'wéi lè zhě',
    '竹柏': 'zhú bǎi',
    '天雨墙坏': 'tiān yù qiáng huài',
    '其子': 'qí zǐ',
    '邻人之父': 'lín rén zhī fǔ',
    '近塞': 'jìn sài',
    '入塞': 'rù sài',
    '好骑': 'hào qí',
    '数月': 'shù yuè',
    '刮目相待': 'guā mù xiāng dài',
    '即更': 'jí gēng',
    '见事': 'jiàn shì',
    '与其奇': 'yù qí qí',
    '一东上': 'yī dōng shàng',
    '二冬上': 'èr dōng shàng',
    '三江上': 'sān jiāng shàng',
    '声律启蒙': 'shēng lǜ qǐ méng',
    '增广贤文': 'zēng guǎng xián wén',
    '曾子': 'zēng zǐ',
    '长幼': 'zhǎng yòu',
    '少壮': 'shào zhuàng',
    '少年': 'shào nián',
    '重聘': 'zhòng pìn',
    '读书': 'dú shū',
    '好学': 'hào xué',
    '惜时': 'xī shí',
    '女慕': 'nǚ mù',
    '贞絜': 'zhēn jié',
    '景行': 'jǐng xíng',
    '更': 'gèng',
    '朱柏庐': 'zhū bó lú',
    '孔子': 'kǒng zǐ',
    '韩非子': 'hán fēi zǐ',
    '智子疑邻': 'zhì zǐ yí lín',
    '苟擅为': 'gǒu shàn wéi',
    '勿擅为': 'wù shàn wéi',
    '处': 'chù',
    '择邻处': 'zé lín chù',
    '有定处': 'yǒu dìng chù',
    '还原处': 'huán yuán chù',
    '来处': 'lái chù',
    '世说新语': 'shì shuō xīn yǔ',
    '何所似': 'hé suǒ sì',
    '兄子': 'xiōng zǐ',
    '差可拟': 'chā kě nǐ',
    '期行': 'qī xíng',
    '舍去': 'shě qù',
    '尊君在不': 'zūn jūn zài fǒu',
    '仿佛': 'fǎng fú',
    '屋舍': 'wū shè',
    '衣着': 'yī zhuó',
    '心乐之': 'xīn lè zhī',
    '卷石底以出': 'quán shí dǐ yǐ chū',
    '参差': 'cēn cī',
    '佁然': 'yǐ rán',
    '俶尔': 'chù ěr',
    '似与': 'sì yǔ',
    '相乐': 'xiāng lè',
    '更定': 'gēng dìng',
    '毳衣': 'cuì yī',
    '沆砀': 'hàng dàng',
    '长堤': 'cháng dī',
    '铺毡': 'pū zhān',
    '强饮': 'qiǎng yǐn',
    '痴似': 'chī sì',
    '舟子': 'zhōu zǐ',
    '太行': 'tài háng',
    '山北之塞': 'shān běi zhī sè',
    '魁父': 'kuí fǔ',
    '遂率': 'suì shuài',
    '荷担': 'hè dàn',
    '叩石垦壤': 'kòu shí kěn rǎng',
    '箕畚': 'jī běn',
    '列子': 'liè zǐ',
    '幼学琼林': 'yòu xué qióng lín',
    '乾坤': 'qián kūn',
    '参商': 'shēn shāng',
    '两宿': 'liǎng xiù',
    '后羿': 'hòu yì',
    '嫦娥': 'cháng é',
    '爆竹': 'bào zhú',
    '桃符': 'táo fú',
    '元旦': 'yuán dàn',
    '端阳': 'duān yáng',
    '重九': 'chóng jiǔ',
    '正月为征': 'zhēng yuè wéi zhēng',
    '碣石': 'jié shí',
    '澹澹': 'dàn dàn',
    '竦峙': 'sǒng zhì',
    '螣蛇': 'téng shé',
    '老骥伏枥': 'lǎo jì fú lì',
    '项为之强': 'xiàng wéi zhī jiāng',
    '鹤唳': 'hè lì',
    '凹凸': 'āo tū',
    '土砾': 'tǔ lì',
    '虾蟆': 'há ma',
    '癞虾蟆': 'lài há ma',
    '颛顼': 'zhuān xū',
    '水潦': 'shuǐ lǎo',
    '缀行': 'zhuì xíng',
    '苫蔽': 'shàn bì',
    '眈眈': 'dān dān',
    '目似瞑': 'mù sì míng',
    '假寐': 'jiǎ mèi',
    '狡黠': 'jiǎo xiá',
    '狼亦黠': 'láng yì xiá',
    '尻尾': 'kāo wěi',
    '日扳': 'rì pān',
    '环谒': 'huán yè',
    '不能称': 'bù néng chèn',
    '泯然': 'mǐn rán',
    '阙处': 'quē chù',
    '重岩': 'chóng yán',
    '沿溯': 'yán sù',
    '素湍': 'sù tuān',
    '绝巘': 'jué yǎn',
    '属引': 'zhǔ yǐn',
    '祇辱': 'zhǐ rǔ',
    '骈死': 'pián sǐ',
    '槽枥': 'cáo lì',
    '粟一石': 'sù yī dàn',
    '食马者': 'sì mǎ zhě',
    '不外见': 'bù wài xiàn',
    '不能尽其材': 'bù néng jìn qí cái',
    '食之': 'sì zhī',
    '一食': 'yī shí',
    '千里而食': 'qiān lǐ ér sì',
    '见藐小': 'jiàn miǎo xiǎo',
    '为之怡然': 'wéi zhī yí rán',
    '尽为所吞': 'jìn wéi suǒ tūn',
    '恶得': 'wū dé',
    '长啸': 'cháng xiào',
    '数刀': 'shù dāo',
    '传响': 'chuán xiǎng',
    '为最': 'wéi zuì',
    '参差': 'cēn cī',
    '重九登高': 'chóng jiǔ dēng gāo',
    '朝发': 'zhāo fā',
    '裳': 'shang',
    '泪沾裳': 'lèi zhān cháng',
}
load_phrases_dict(
    {phrase: [[s] for s in sounds.split()] for phrase, sounds in CLASSICS_READINGS.items()}
)

CLAUSE_RE = re.compile(r'[^，。！？；]+[，。！？；]?[”’]?')
EXPECTED_DB_SIZE = 279547904


def split_clauses(text):
    """Split text into short readable clauses, keeping closing quotes attached."""
    out = []
    for raw in text.split('\n'):
        s = raw.strip()
        if not s:
            continue
        out.extend(CLAUSE_RE.findall(s))
    return out


def pair_clauses(clauses, sep1='，', sep2='。'):
    """Group consecutive short phrases into balanced two-clause reading lines."""
    out = []
    for i in range(0, len(clauses), 2):
        if i + 1 < len(clauses):
            out.append(f'{clauses[i]}{sep1}{clauses[i + 1]}{sep2}')
        else:
            out.append(f'{clauses[i]}{sep2}')
    return out


def dzg_pairs(db_lines):
    """Convert space-delimited Dizigui rows into punctuated couplet lines."""
    out = []
    for line in db_lines:
        parts = line.strip().split()
        out.extend(pair_clauses(parts))
    return out


def to_pinyin(text):
    return lazy_pinyin(
        text,
        style=Style.TONE,
        errors=lambda s: list(s),
        neutral_tone_with_five=False,
    )


def bucket_for(line_count):
    if line_count <= 4:
        return 'short'
    if line_count <= 8:
        return 'mid'
    return 'long'


def normalize_author(raw_author, edits):
    author = (raw_author or '').strip()
    if author == '<《资治通鉴》':
        normalized = '司马光《资治通鉴》'
        edits.append({
            'field': 'author',
            'original': raw_author,
            'normalized': normalized,
            'reason': '清洗原库作者字段残留尖括号并补全编著者署名',
        })
        return normalized
    return author


def apply_text_edits(text, replacements, edits):
    for original, normalized, reason in replacements:
        if original in text:
            text = text.replace(original, normalized)
            edits.append({
                'field': 'content',
                'original': original,
                'normalized': normalized,
                'reason': reason,
            })
    return text


def clean_lunyu_item(raw_line):
    s = re.sub(r'^\d+\.\s*', '', raw_line.strip())
    return re.sub(r'（《[^》]+》）$', '', s)


def build_specs(mx, gw):
    """Define the 30 ordered children's classics & guwen specs from read-only rows."""
    szj = mx['三字经']
    szj_lines = szj['content'].split('\n')

    qzw = mx['千字文']
    qzw_lines = qzw['content'].split('\n')

    dzg = mx['弟子规']
    dzg_lines = dzg['content'].split('\n')

    slqm = mx['声律启蒙']
    slqm_lines = slqm['content'].split('\n')

    zzjx = mx['朱子家训']
    zzjx_lines = zzjx['content'].split('\n')

    zgxw = mx['增广贤文']
    zgxw_lines = zgxw['content'].split('\n')

    bjx = mx['百家姓']
    bjx_lines = bjx['content'].split('\n')

    lunyu = gw[225]
    lunyu_items = lunyu['content'].split('\n')

    ssxy_paras = gw[260]['content'].split('\n')
    thyj_paras = gw[220]['content'].split('\n')
    xstj_paras = gw[245]['content'].split('\n')
    ygys_paras = gw[256]['content'].split('\n')
    yx_lines = mx['幼学琼林']['content'].split('\n')

    return [
        # c001-c004: 三字经
        {
            'id': 'c001',
            'title': '三字经 · 开篇立志',
            'row': szj,
            'form': '蒙学',
            'theme': '启蒙立志',
            'lines': pair_clauses(
                [
                    c.rstrip('，。！？；')
                    for c in split_clauses(
                        '\n'.join(szj_lines[0:7])
                    )
                ],
                sep1='，',
                sep2='，',
            ),
            'pair_punct': ('，', '。'),
            'raw_text': '\n'.join(szj_lines[0:7]),
            'mode': 'szj',
            'replacements': [('茍不教', '苟不教', '统一异体字“茍”为规范字“苟”')],
            'excerpt': '节选《三字经》开篇第 1–7 句（人之初至不知义）。',
        },
        {
            'id': 'c002',
            'title': '三字经 · 孝悌勤学',
            'row': szj,
            'form': '蒙学',
            'theme': '孝悌勤学',
            'raw_text': '\n'.join(szj_lines[7:11]),
            'mode': 'szj',
            'replacements': [],
            'excerpt': '节选《三字经》第 8–11 句（为人子至识某文）。',
        },
        {
            'id': 'c003',
            'title': '三字经 · 三才四季',
            'row': szj,
            'form': '蒙学',
            'theme': '天地自然',
            'raw_text': '\n'.join([szj_lines[11], szj_lines[12], szj_lines[14], szj_lines[15], szj_lines[16]]),
            'mode': 'szj',
            'replacements': [],
            'excerpt': '节选《三字经》数名、三才、三光、四季、四方与五行句。',
        },
        {
            'id': 'c004',
            'title': '三字经 · 勤学励志',
            'row': szj,
            'form': '蒙学',
            'theme': '勤学励志',
            'raw_text': '\n'.join([szj_lines[i] for i in [109, 110, 112, 113, 114, 125, 126, 130]]),
            'mode': 'szj',
            'replacements': [('茍不学', '苟不学', '统一异体字“茍”为规范字“苟”')],
            'excerpt': '节选《三字经》古人勤学典故与劝学警句 8 组。',
        },
        # c005-c007: 千字文
        {
            'id': 'c005',
            'title': '千字文 · 天地宇宙',
            'row': qzw,
            'form': '蒙学',
            'theme': '天地自然',
            'clauses': qzw_lines[0:18],
            'mode': 'pair_punct',
            'replacements': [],
            'excerpt': '节选《千字文》开篇 18 句（天地玄黄至鳞潜羽翔），以顿号/逗号与句号断句。',
        },
        {
            'id': 'c006',
            'title': '千字文 · 德行修身',
            'row': qzw,
            'form': '蒙学',
            'theme': '品德修养',
            'clauses': qzw_lines[36:60],
            'mode': 'pair_punct',
            'replacements': [],
            'excerpt': '节选《千字文》修身惜时 24 句（盖此身发至寸阴是竞），加现代标点断句。',
        },
        {
            'id': 'c007',
            'title': '千字文 · 居家孝友',
            'row': qzw,
            'form': '蒙学',
            'theme': '居家伦理',
            'clauses': qzw_lines[60:68] + qzw_lines[82:92],
            'mode': 'pair_punct',
            'replacements': [],
            'excerpt': '节选《千字文》居家孝友与交友箴规 18 句，加现代标点断句。',
        },
        # c008-c010: 弟子规
        {
            'id': 'c008',
            'title': '弟子规 · 总叙与入则孝',
            'row': dzg,
            'form': '蒙学',
            'theme': '孝悌礼仪',
            'db_lines': dzg_lines[0:10],
            'mode': 'dzg',
            'replacements': [],
            'excerpt': '节选《弟子规》总叙及入则孝前 10 行，将原库空格断句规范为逗号、句号。',
        },
        {
            'id': 'c009',
            'title': '弟子规 · 出则悌与谨信',
            'row': dzg,
            'form': '蒙学',
            'theme': '日常礼仪',
            'db_lines': dzg_lines[16:19] + dzg_lines[27:32] + [dzg_lines[44], dzg_lines[48], dzg_lines[49]],
            'mode': 'dzg',
            'replacements': [],
            'excerpt': '节选《弟子规》出则悌、谨行与信言 11 行，将原库空格断句规范为逗号、句号。',
        },
        {
            'id': 'c010',
            'title': '弟子规 · 泛爱众与余力学文',
            'row': dzg,
            'form': '蒙学',
            'theme': '仁爱向学',
            'db_lines': [dzg_lines[i] for i in [59, 64, 65, 66, 70, 71, 78, 80, 81, 82, 84, 86]],
            'mode': 'dzg',
            'replacements': [],
            'excerpt': '节选《弟子规》泛爱众与余力学文 12 行，将原库空格断句规范为逗号、句号。',
        },
        # c011-c013: 声律启蒙
        {
            'id': 'c011',
            'title': '声律启蒙 · 一东上',
            'row': slqm,
            'form': '蒙学',
            'theme': '声律对仗',
            'raw_text': slqm_lines[0],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《声律启蒙》一东第一段（云对雨至溪边晚钓之翁）。',
        },
        {
            'id': 'c012',
            'title': '声律启蒙 · 二冬上',
            'row': slqm,
            'form': '蒙学',
            'theme': '声律对仗',
            'raw_text': slqm_lines[3],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《声律启蒙》二冬第一段（春对夏至嵯峨十二危峰）。',
        },
        {
            'id': 'c013',
            'title': '声律启蒙 · 三江上',
            'row': slqm,
            'form': '蒙学',
            'theme': '声律对仗',
            'raw_text': slqm_lines[6],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《声律启蒙》三江第一段（楼对阁至扶疏绿竹正盈窗）。',
        },
        # c014-c016: 朱子家训 / 增广贤文 / 百家姓
        {
            'id': 'c014',
            'title': '朱子家训 · 勤俭持家（节选）',
            'row': zzjx,
            'form': '蒙学',
            'theme': '勤俭持家',
            'raw_text': '\n'.join(zzjx_lines[0:8]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《朱子家训》开篇 8 句（黎明即起至园蔬愈珍馐）。',
        },
        {
            'id': 'c015',
            'title': '增广贤文 · 惜时好学（节选）',
            'row': zgxw,
            'form': '蒙学',
            'theme': '惜时好学',
            'raw_text': '\n'.join([zgxw_lines[i] for i in [10, 130, 151, 192, 206, 213, 231, 240, 510]]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《增广贤文》惜时勤学警句 9 则。',
        },
        {
            'id': 'c016',
            'title': '百家姓 · 常见姓氏歌（开篇）',
            'row': bjx,
            'form': '蒙学',
            'theme': '姓氏文化',
            'raw_text': '\n'.join(bjx_lines[0:8]),
            'mode': 'raw_lines',
            'replacements': [],
            'excerpt': '节选《百家姓》开篇 8 句 64 个常见姓氏（赵钱孙李至酆鲍史唐）。',
        },
        # c017-c024: 古文 8 篇
        {
            'id': 'c017',
            'title': '论语 · 学而敏行（节选）',
            'row': lunyu,
            'form': '古文',
            'theme': '修身治学',
            'raw_text': '\n'.join([clean_lunyu_item(lunyu_items[i]) for i in [0, 2, 3, 6]]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '自《《论语》十则》精选 4 则经典章句（学而时习之、温故知新、学思并重、三人行必有我师），去除条号与篇名尾注。',
        },
        {
            'id': 'c018',
            'title': '陋室铭',
            'row': gw[239],
            'form': '古文',
            'theme': '志趣品格',
            'raw_text': gw[239]['content'],
            'mode': 'clauses',
            'replacements': [('台痕', '苔痕', '校订原库错别字“台痕”为通行本“苔痕”')],
            'excerpt': None,
        },
        {
            'id': 'c019',
            'title': '爱莲说',
            'row': gw[234],
            'form': '古文',
            'theme': '咏物言志',
            'raw_text': gw[234]['content'],
            'mode': 'clauses',
            'replacements': [('不然', '不染', '校订原库错别字“不然”为通行本“不染”')],
            'excerpt': None,
        },
        {
            'id': 'c020',
            'title': '记承天寺夜游',
            'row': gw[235],
            'form': '古文',
            'theme': '山水游记',
            'raw_text': gw[235]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c021',
            'title': '智子疑邻',
            'row': gw[228],
            'form': '古文',
            'theme': '寓言哲理',
            'raw_text': gw[228]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c022',
            'title': '塞翁失马',
            'row': gw[226],
            'form': '古文',
            'theme': '寓言哲理',
            'raw_text': gw[226]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c023',
            'title': '孙权劝学',
            'row': gw[233],
            'form': '古文',
            'theme': '勤学励志',
            'raw_text': gw[233]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c024',
            'title': '答谢中书书',
            'row': gw[242],
            'form': '古文',
            'theme': '山水游记',
            'raw_text': gw[242]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        # c025-c030: 经典入门古文故事 6 篇
        {
            'id': 'c025',
            'title': '世说新语 · 咏雪',
            'row': gw[260],
            'form': '古文',
            'theme': '童趣智慧',
            'raw_text': ssxy_paras[0],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '取自《《世说新语》两则》第 1 则《咏雪》全则。',
        },
        {
            'id': 'c026',
            'title': '世说新语 · 陈太丘与友期行',
            'row': gw[260],
            'form': '古文',
            'theme': '处世立志',
            'raw_text': ssxy_paras[1],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '取自《《世说新语》两则》第 2 则《陈太丘与友期行》全则。',
        },
        {
            'id': 'c027',
            'title': '桃花源记（节选）',
            'row': gw[220],
            'form': '古文',
            'theme': '山水之乐',
            'raw_text': '\n'.join([
                thyj_paras[0],
                thyj_paras[1],
                thyj_paras[2].split('并怡然自乐。')[0] + '并怡然自乐。',
            ]),
            'mode': 'clauses',
            'replacements': [
                ('彷佛', '仿佛', '统一异体字“彷佛”为现代规范字“仿佛”'),
                ('衣著', '衣着', '统一通假/异体字“衣著”为现代规范字“衣着”'),
            ],
            'excerpt': '节选《桃花源记》开篇至“黄发垂髫，并怡然自乐”（对应通行本前两段渔人初入桃花源部分）。',
        },
        {
            'id': 'c028',
            'title': '小石潭记（节选）',
            'row': gw[245],
            'form': '古文',
            'theme': '山水之乐',
            'raw_text': '\n'.join(xstj_paras[0:2]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《小石潭记》前两段（“从小丘西行百二十步”至“似与游者相乐”）。',
        },
        {
            'id': 'c029',
            'title': '湖心亭看雪',
            'row': gw[261],
            'form': '古文',
            'theme': '山水之乐',
            'raw_text': gw[261]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c030',
            'title': '愚公移山（节选）',
            'row': gw[256],
            'form': '古文',
            'theme': '处世立志',
            'raw_text': '\n'.join([
                ygys_paras[0],
                ygys_paras[1],
                ygys_paras[2].split('何苦而不平？”')[0] + '何苦而不平？”',
            ]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《愚公移山》自开篇至智叟与愚公对话名句“何苦而不平？”。',
        },
        # c031-c032: 幼学琼林（蒙学）
        {
            'id': 'c031',
            'title': '幼学琼林 · 天文星象（节选）',
            'row': mx['幼学琼林'],
            'form': '蒙学',
            'theme': '天地自然',
            'raw_text': '\n'.join([
                yx_lines[0].split('月乃太阴之象。')[0] + '月乃太阴之象。',
                '雪花飞六出，' + yx_lines[2].split('雪花飞六出，')[1],
                '参商二星，' + yx_lines[3].split('参商二星，')[1].split('沐雨栉风，谓风尘之劳苦。')[0] + '沐雨栉风，谓风尘之劳苦。',
            ]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《幼学琼林》天文卷常用名句（跳过含生僻扩展字“䗖𬟽”的句子，便于儿童顺畅识读）。',
        },
        {
            'id': 'c032',
            'title': '幼学琼林 · 岁时节令（节选）',
            'row': mx['幼学琼林'],
            'form': '蒙学',
            'theme': '岁时节令',
            'raw_text': '\n'.join([
                yx_lines[14],
                '端阳竞渡，' + yx_lines[16].split('端阳竞渡，')[1].split('九日风高，孟嘉帽落于龙山。')[0] + '九日风高，孟嘉帽落于龙山。',
                '冬至到而葭灰飞，' + yx_lines[18].split('冬至到而葭灰飞，')[1].split('月与日对谓之望，十五日之称。')[0] + '月与日对谓之望，十五日之称。',
            ]),
            'mode': 'clauses',
            'replacements': [],
            'excerpt': '节选《幼学琼林》岁时卷元旦、端阳、七夕、中秋、重阳与月相晦朔望名句。',
        },
        # c033-c040: 经典古文与汉魏名篇 8 篇
        {
            'id': 'c033',
            'title': '观沧海',
            'row': gw[223],
            'form': '古文',
            'theme': '山水游记',
            'raw_text': gw[223]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c034',
            'title': '龟虽寿',
            'row': gw[224],
            'form': '古文',
            'theme': '处世立志',
            'raw_text': gw[224]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c035',
            'title': '童趣',
            'row': gw[227],
            'form': '古文',
            'theme': '童趣智慧',
            'raw_text': gw[227]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c036',
            'title': '共工触怒不周山',
            'row': gw[229],
            'form': '古文',
            'theme': '天地自然',
            'raw_text': gw[229]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c037',
            'title': '狼',
            'row': gw[231],
            'form': '古文',
            'theme': '寓言哲理',
            'raw_text': gw[231]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c038',
            'title': '伤仲永',
            'row': gw[232],
            'form': '古文',
            'theme': '勤学励志',
            'raw_text': gw[232]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c039',
            'title': '三峡',
            'row': gw[240],
            'form': '古文',
            'theme': '山水游记',
            'raw_text': gw[240]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
        {
            'id': 'c040',
            'title': '马说',
            'row': gw[262],
            'form': '古文',
            'theme': '寓言哲理',
            'raw_text': gw[262]['content'],
            'mode': 'clauses',
            'replacements': [],
            'excerpt': None,
        },
    ]


def resolve_lines(spec, edits):
    mode = spec['mode']
    if mode == 'szj':
        text = apply_text_edits(spec['raw_text'], spec['replacements'], edits)
        lines = []
        for raw_row in text.split('\n'):
            clauses = split_clauses(raw_row.strip())
            # Pair every two 3-char clauses while preserving original ending punctuation.
            for i in range(0, len(clauses), 2):
                if i + 1 < len(clauses):
                    lines.append(f'{clauses[i]}{clauses[i + 1]}')
                else:
                    lines.append(clauses[i])
        return lines
    if mode == 'pair_punct':
        joined = apply_text_edits('\n'.join(spec['clauses']), spec['replacements'], edits)
        edits.append({
            'field': 'punctuation',
            'original': '无标点分句',
            'normalized': '两句一联补齐逗号与句号',
            'reason': '便于儿童按对偶停顿朗读',
        })
        return pair_clauses(joined.split('\n'))
    if mode == 'dzg':
        joined = apply_text_edits('\n'.join(spec['db_lines']), spec['replacements'], edits)
        edits.append({
            'field': 'punctuation',
            'original': '空格分隔三字短语',
            'normalized': '替换为逗号、句号断句',
            'reason': '确保逐字拼音对齐且朗读停顿自然',
        })
        return dzg_pairs(joined.split('\n'))
    if mode == 'raw_lines':
        text = apply_text_edits(spec['raw_text'], spec['replacements'], edits)
        return [line.strip() for line in text.split('\n') if line.strip()]
    text = apply_text_edits(spec['raw_text'], spec['replacements'], edits)
    return split_clauses(text)


def main():
    parser = argparse.ArgumentParser(
        description="Build read-only children's classics & guwen data from poetry.db."
    )
    parser.add_argument(
        '--source',
        default='E:/Workspace_AI/Hermes/chinese-poetry/data/poetry.db',
    )
    args = parser.parse_args()

    project = TOOLS_DIR.parent
    source = Path(args.source).resolve()
    before = (source.stat().st_size, source.stat().st_mtime_ns)
    assert before[0] == EXPECTED_DB_SIZE, f'Unexpected DB size before read: {before[0]}'

    db = sqlite3.connect(f'file:{source.as_posix()}?mode=ro', uri=True)
    db.row_factory = sqlite3.Row
    try:
        mx_rows = db.execute(
            "SELECT id,title,author,dynasty,content,poem_form,theme FROM poems WHERE collection='蒙学' ORDER BY id ASC"
        ).fetchall()
        gw_rows = db.execute(
            'SELECT id,title,author,dynasty,content FROM guwen WHERE id IN (220,223,224,225,226,227,228,229,231,232,233,234,235,239,240,242,245,256,260,261,262) ORDER BY id ASC'
        ).fetchall()
    finally:
        db.close()

    assert before == (source.stat().st_size, source.stat().st_mtime_ns), (
        'Source database unexpectedly changed'
    )

    mx = {r['title']: dict(r) for r in mx_rows}
    gw = {r['id']: dict(r) for r in gw_rows}
    specs = build_specs(mx, gw)

    entries = []
    provenance_records = []

    for spec in specs:
        row = spec['row']
        edits = []
        author = normalize_author(row['author'], edits)
        dynasty = (row['dynasty'] or '').strip()
        lines = resolve_lines(spec, edits)
        assert lines, f'Empty lines for {spec["id"]}'

        pinyin_lines = []
        for line in lines:
            assert ' ' not in line, f'Unexpected space in line for {spec["id"]}: {line!r}'
            py_tokens = to_pinyin(line)
            py_line = ' '.join(py_tokens)
            assert len(list(line)) == len(py_line.split(' ')), (
                f'Pinyin length mismatch for {spec["id"]} ({spec["title"]}): {line!r} -> {py_line!r}'
            )
            pinyin_lines.append(py_line)

        title = spec['title']
        title_pinyin = ' '.join(tok for tok in to_pinyin(title) if tok.strip())
        author_pinyin = ' '.join(tok for tok in to_pinyin(author) if tok.strip())

        entries.append({
            'id': spec['id'],
            'title': title,
            'titlePinyin': title_pinyin,
            'author': author,
            'authorPinyin': author_pinyin,
            'dynasty': dynasty,
            'collection': '启蒙古文',
            'form': spec['form'],
            'theme': spec['theme'],
            'bucket': bucket_for(len(lines)),
            'lines': lines,
            'pinyin': pinyin_lines,
            'sourceId': row['id'],
            'curatedId': None,
        })

        provenance_records.append({
            'id': spec['id'],
            'title': title,
            'sourceTable': 'poems' if spec['form'] == '蒙学' else 'guwen',
            'sourceId': row['id'],
            'sourceTitle': row['title'],
            'sourceAuthor': row['author'],
            'normalizedAuthor': author,
            'form': spec['form'],
            'lineCount': len(lines),
            'excerpt': spec['excerpt'],
            'edits': edits,
        })

    assert before == (source.stat().st_size, source.stat().st_mtime_ns), (
        'Source database unexpectedly changed'
    )
    assert source.stat().st_size == EXPECTED_DB_SIZE

    data_json = json.dumps(entries, ensure_ascii=False, separators=(',', ':'))
    umd = (
        "(function(root){'use strict';var data="
        + data_json
        + ";if(typeof module==='object')module.exports=data;"
        + "else root.POETRY_CLASSICS=data;})(typeof window==='object'?window:globalThis);\n"
    )
    (project / 'public/classics-data.js').write_text(umd, encoding='utf-8')

    provenance = {
        'sourceDatabase': str(source),
        'sourceSize': before[0],
        'sourceUnmodified': True,
        'collection': '启蒙古文',
        'exportedCount': len(entries),
        'mengxueCount': sum(1 for e in entries if e['form'] == '蒙学'),
        'guwenCount': sum(1 for e in entries if e['form'] == '古文'),
        'records': provenance_records,
    }
    (project / 'content/classics-provenance.json').write_text(
        json.dumps(provenance, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )

    print(
        f'Exported {len(entries)} classics works '
        f'(蒙学 {provenance["mengxueCount"]}, 古文 {provenance["guwenCount"]}); '
        f'source database unchanged ({before[0]} bytes).'
    )


if __name__ == '__main__':
    main()

"""Read the source database in read-only mode; export only the curated public poems.

No application configuration, credentials, favorites or learning records are copied.
"""
import argparse
import json
import re
import sqlite3
from pathlib import Path
from pypinyin import lazy_pinyin, Style, load_phrases_dict

READINGS = {
    '处处':'chù chù', '不觉':'bù jué', '一行':'yī háng', '山行':'shān xíng',
    '鹿柴':'lù zhài', '白帝':'bái dì', '朝辞':'zhāo cí', '一日还':'yī rì huán',
    '万重山':'wàn chóng shān', '门泊':'mén bó', '为有':'wèi yǒu',
    '草长莺飞':'cǎo zhǎng yīng fēi', '临行':'lín xíng', '密密缝':'mì mì féng',
    '少一人':'shǎo yī rén', '空山不见人':'kōng shān bù jiàn rén', '谁言':'shuí yán',
    '山尽':'shān jìn', '上头':'shàng tóu', '童子':'tóng zǐ', '游子':'yóu zǐ',
    '不是':'bù shì',
}
load_phrases_dict({phrase:[[syllable] for syllable in sounds.split()] for phrase,sounds in READINGS.items()})

# Preserve every editorial change alongside its exact source record.
DISPLAY_EDITS = {
    '望天门山': [('碧水东流至北回', '碧水东流至此回')],
    '题西林壁': [('远近高低总不同', '远近高低各不同')],
    '回乡偶书': [('乡音难改鬓毛衰', '乡音无改鬓毛衰')],
}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', default='E:/Workspace_AI/Hermes/chinese-poetry/data/poetry.db')
    args = parser.parse_args()
    project = Path(__file__).resolve().parents[1]
    source = Path(args.source).resolve()
    before = (source.stat().st_size, source.stat().st_mtime_ns)
    specs = json.loads((project / 'content/curated.json').read_text(encoding='utf-8'))
    specs += json.loads((project / 'content/expanded.json').read_text(encoding='utf-8'))
    db = sqlite3.connect(source.as_uri() + '?mode=ro', uri=True)
    db.row_factory = sqlite3.Row
    poems = []
    for index, spec in enumerate(specs):
        rows = db.execute('SELECT id,title,author,dynasty,content,collection FROM poems WHERE content LIKE ? ORDER BY classic_score DESC', (spec['first'] + '%',)).fetchall()
        row = next((r for r in rows if r['author'] == spec['author']), None)
        if row is None:
            raise ValueError(f"Missing public source: {spec['title']} / {spec['author']}")
        text = row['content'].split('（注：')[0].strip()
        edits = []
        for original, display in DISPLAY_EDITS.get(spec['title'], []):
            if original in text:
                text = text.replace(original, display)
                edits.append({'original':original,'display':display,'reason':'采用儿童常见通行本措辞，保留原库异文供追溯'})
        lines = re.findall(r'[^，。！？\n]+[，。！？]?', text)
        if 'excerptLines' in spec:
            assert isinstance(spec['excerptLines'], int) and 0 < spec['excerptLines'] < len(lines)
            lines = lines[:spec['excerptLines']]
        if spec['title'] == '咏鹅':
            lines = ['鹅，鹅，鹅，', '曲项向天歌。', '白毛浮绿水，', '红掌拨清波。']
        assert len(lines) == len(spec['meaning']), (spec['title'], lines)
        py = [lazy_pinyin(line, style=Style.TONE, errors=lambda s:list(s), neutral_tone_with_five=False) for line in lines]
        assert all(len(line) == len(sounds) for line,sounds in zip(lines,py))
        entry = {**spec, 'id': f'p{index+1:02}', 'dynasty':row['dynasty'], 'lines':lines, 'pinyin':py, 'titlePinyin':' '.join(lazy_pinyin(spec['title'],style=Style.TONE)), 'source':{'id':row['id'],'title':row['title'],'collection':row['collection'],'edits':edits}}
        if 'excerptLines' in spec:
            entry['source']['excerpt'] = f"本页节选原诗前 {spec['excerptLines']} 句，未展示后文。"
        del entry['first']
        poems.append(entry)
    total = db.execute('SELECT count(*) FROM poems').fetchone()[0]
    db.close()
    assert before == (source.stat().st_size, source.stat().st_mtime_ns), 'Source unexpectedly changed'
    output = '/* Public poem text extracted read-only; learning content authored for 诗屿. */\nwindow.POEMS = ' + json.dumps(poems, ensure_ascii=False, indent=2) + ';\n'
    (project / 'public/poems.js').write_text(output, encoding='utf-8')
    manifest = {'sourceDatabase':str(source),'sourceCount':total,'exportedCount':len(poems),'sourceUnmodified':True,'sourceSize':before[0],'records':[{'poemId':p['id'],'displayTitle':p['title'],**p['source']} for p in poems]}
    (project / 'content/provenance.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'Exported {len(poems)} curated poems from {total} records; original database unchanged.')

if __name__ == '__main__':
    main()

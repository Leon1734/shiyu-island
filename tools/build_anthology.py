"""Read the source database in read-only mode; export the Tang 300 and Song Ci 300 anthologies."""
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

ANTHOLOGY_READINGS = {
    **BASE_READINGS,
    '将进酒': 'qiāng jìn jiǔ',
    '出塞': 'chū sài',
    '塞下': 'sài xià',
    '单于': 'chán yú',
    '琵琶行': 'pí pa xíng',
    '行路难': 'xíng lù nán',
    '长干': 'cháng gān',
    '乐府': 'yuè fǔ',
    '不教': 'bù jiào',
    '还复来': 'huán fù lái',
    '相思': 'xiāng sī',
    '少小': 'shào xiǎo',
    '鬓毛衰': 'bìn máo shuāi',
    '为异客': 'wéi yì kè',
    '高飞尽': 'gāo fēi jìn',
    '重阳': 'chóng yáng',
    '水调歌头': 'shuǐ diào gē tóu',
    '更著': 'gèng zhuó',
    '不胜寒': 'bù shèng hán',
    '转朱阁': 'zhuǎn zhū gé',
    '还乡': 'huán xiāng',
    '千行': 'qiān háng',
    '长相思': 'cháng xiāng sī',
    '折柳': 'zhé liǔ',
    '数点': 'shù diǎn',
    '一任': 'yī rèn',
    '几重': 'jǐ chóng',
}
load_phrases_dict(
    {phrase: [[s] for s in sounds.split()] for phrase, sounds in ANTHOLOGY_READINGS.items()}
)

PUNCT_RE = re.compile(r'[\s，。！？、；：“”‘’]')
CLAUSE_RE = re.compile(r'[^，。！？；]+[，。！？；]?')
SQL = (
    "SELECT id,title,author,dynasty,content,theme,poem_form,classic_score "
    "FROM poems WHERE collection=? "
    "ORDER BY classic_score DESC, id ASC"
)


def strip_punct(text):
    return PUNCT_RE.sub('', text or '')


def load_curated_index(poems_js_path):
    raw = poems_js_path.read_text(encoding='utf-8')
    curated_list = json.loads(raw.split('window.POEMS = ', 1)[1].rsplit(';', 1)[0])
    by_source_id = {}
    by_author_prefix = {}
    for item in curated_list:
        source_id = item.get('source', {}).get('id')
        if source_id is not None:
            by_source_id[source_id] = item['id']
        author = item['author'].strip()
        prefix = strip_punct(''.join(item['lines']))[:10]
        by_author_prefix.setdefault((author, prefix), item['id'])
    return by_source_id, by_author_prefix


def split_lines(content):
    lines = []
    for raw_line in content.split('\n'):
        stripped = raw_line.strip()
        if not stripped:
            continue
        lines.extend(CLAUSE_RE.findall(stripped))
    return lines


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


def build_collection(
    rows,
    *,
    collection,
    id_prefix,
    default_dynasty,
    default_form,
    by_source_id=None,
    by_author_prefix=None,
    match_curated=False,
):
    """Deduplicate, align pinyin, and format rows for a single anthology collection."""
    seen = set()
    entries = []
    provenance_records = []

    for row in rows:
        author = (row['author'] or '').strip()
        content = row['content'] or ''
        dedup_key = (author, strip_punct(content)[:14])
        if dedup_key in seen:
            continue
        seen.add(dedup_key)

        poem_id = f'{id_prefix}{len(entries) + 1:03d}'
        title = (row['title'] or '').strip()
        dynasty = (row['dynasty'] or default_dynasty).strip() or default_dynasty
        form = (
            default_form
            if collection == '宋词三百首'
            else ((row['poem_form'] or '').strip() or default_form)
        )
        theme = (row['theme'] or '').strip()

        lines = split_lines(content)
        assert lines, f'Empty lines for sourceId={row["id"]}'

        pinyin_lines = []
        for line in lines:
            py_line = ' '.join(to_pinyin(line))
            assert len(list(line)) == len(py_line.split(' ')), (
                f'Pinyin length mismatch for {poem_id} ({title}): {line!r} -> {py_line!r}'
            )
            pinyin_lines.append(py_line)

        title_pinyin = ' '.join(tok for tok in to_pinyin(title) if tok.strip())
        author_pinyin = ' '.join(tok for tok in to_pinyin(author) if tok.strip())

        curated_id = None
        if match_curated:
            curated_id = (by_source_id or {}).get(row['id'])
            if curated_id is None:
                curated_id = (by_author_prefix or {}).get((author, strip_punct(content)[:10]))

        entries.append(
            {
                'id': poem_id,
                'collection': collection,
                'title': title,
                'author': author,
                'authorPinyin': author_pinyin,
                'dynasty': dynasty,
                'form': form,
                'theme': theme,
                'bucket': bucket_for(len(lines)),
                'lines': lines,
                'pinyin': pinyin_lines,
                'titlePinyin': title_pinyin,
                'sourceId': row['id'],
                'curatedId': curated_id,
            }
        )
        provenance_records.append(
            {
                'id': poem_id,
                'collection': collection,
                'title': title,
                'author': author,
                'sourceId': row['id'],
                'form': form,
                'curatedId': curated_id,
            }
        )

    return entries, provenance_records


def main():
    parser = argparse.ArgumentParser(
        description='Build read-only Tang 300 & Song Ci 300 anthology data from poetry.db.'
    )
    parser.add_argument(
        '--source',
        default='E:/Workspace_AI/Hermes/chinese-poetry/data/poetry.db',
    )
    args = parser.parse_args()

    project = TOOLS_DIR.parent
    source = Path(args.source).resolve()
    before = (source.stat().st_size, source.stat().st_mtime_ns)

    by_source_id, by_author_prefix = load_curated_index(project / 'public/poems.js')

    db = sqlite3.connect(source.as_uri() + '?mode=ro', uri=True)
    db.row_factory = sqlite3.Row
    try:
        tang_rows = db.execute(SQL, ('唐诗三百首',)).fetchall()
        song_rows = db.execute(SQL, ('宋词三百首',)).fetchall()
    finally:
        db.close()

    assert before == (source.stat().st_size, source.stat().st_mtime_ns), (
        'Source database unexpectedly changed'
    )

    tang_entries, tang_records = build_collection(
        tang_rows,
        collection='唐诗三百首',
        id_prefix='t',
        default_dynasty='唐',
        default_form='古诗',
        by_source_id=by_source_id,
        by_author_prefix=by_author_prefix,
        match_curated=True,
    )
    song_entries, song_records = build_collection(
        song_rows,
        collection='宋词三百首',
        id_prefix='s',
        default_dynasty='宋',
        default_form='宋词',
        match_curated=False,
    )

    entries = tang_entries + song_entries
    provenance_records = tang_records + song_records
    raw_count = len(tang_rows) + len(song_rows)

    assert before == (source.stat().st_size, source.stat().st_mtime_ns), (
        'Source database unexpectedly changed'
    )

    data_json = json.dumps(entries, ensure_ascii=False, separators=(',', ':'))
    umd = (
        "(function(root){'use strict';var data="
        + data_json
        + ";if(typeof module==='object')module.exports=data;"
        + "else root.POETRY_ANTHOLOGY=data;})(typeof window==='object'?window:globalThis);\n"
    )
    (project / 'public/anthology-data.js').write_text(umd, encoding='utf-8')

    provenance = {
        'sourceDatabase': str(source),
        'sourceSize': before[0],
        'sourceUnmodified': True,
        'collections': ['唐诗三百首', '宋词三百首'],
        'rawCount': raw_count,
        'tangCount': len(tang_entries),
        'songCount': len(song_entries),
        'exportedCount': len(entries),
        'deduplicatedCount': raw_count - len(entries),
        'records': provenance_records,
    }
    (project / 'content/anthology-provenance.json').write_text(
        json.dumps(provenance, ensure_ascii=False, indent=2) + '\n',
        encoding='utf-8',
    )

    curated_matches = sum(1 for e in entries if e['curatedId'] is not None)
    print(
        f'Exported {len(entries)} anthology works '
        f'(Tang {len(tang_entries)}/{len(tang_rows)}, Song {len(song_entries)}/{len(song_rows)}, '
        f'deduplicated {raw_count - len(entries)}, curated matches {curated_matches}); '
        'source database unchanged.'
    )


if __name__ == '__main__':
    main()

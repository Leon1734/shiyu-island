"""Build child-facing poet and imagery data from the already curated public poems."""
import json
import re
import argparse
from pathlib import Path
from opencc import OpenCC

ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path('E:/Workspace_AI/Hermes/chinese-poetry/data/全唐诗')

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--source', default=str(SOURCE), help='Directory containing authors.tang.json and authors.song.json')
    source = Path(parser.parse_args().source).resolve()
    converter = OpenCC('t2s')
    raw = (ROOT / 'public/poems.js').read_text(encoding='utf-8')
    poems = json.loads(raw.split('window.POEMS = ', 1)[1].rsplit(';', 1)[0])
    settings = json.loads((ROOT / 'content/world.json').read_text(encoding='utf-8'))
    records = {}
    for filename in ['authors.tang.json', 'authors.song.json']:
        for row in json.loads((source / filename).read_text(encoding='utf-8')):
            name = converter.convert(row.get('name', ''))
            if name not in records:
                records[name] = (filename, row)
    authors = []
    for name in dict.fromkeys(poem['author'] for poem in poems):
        works = [poem for poem in poems if poem['author'] == name]
        note = settings['poetNotes'][name]
        author = {'name':name, 'dynasty':works[0]['dynasty'], 'poemIds':[poem['id'] for poem in works], **note}
        if name in records:
            filename, row = records[name]
            description = converter.convert(row.get('desc', ''))
            match = re.search(r'字([^，。、；\s]{1,4})[，。、；\s]', description[:100])
            # The supplied biography gives the same name and courtesy name here;
            # avoid teaching this disputed detail as a settled fact.
            if match and name != '孟浩然':
                author['courtesyName'] = match.group(1)
                author['source'] = {'file':filename, 'id':row['id'], 'excerpt':description[:140]}
        authors.append(author)
    images = []
    for spec in settings['images']:
        patterns = [re.compile(pattern) for pattern in spec['patterns']]
        members = []
        for poem in poems:
            lines = [line for line in poem['lines'] if any(pattern.search(line) for pattern in patterns)]
            if lines:
                members.append({'poemId':poem['id'], 'line':lines[0]})
        ids = {entry['poemId'] for entry in members}
        assert set(spec['pair']).issubset(ids), spec['id']
        images.append({**spec, 'members':members})
    output = {'authors':authors, 'images':images}
    (ROOT / 'public/world-data.js').write_text('/* Public author metadata and source-backed imagery; see THIRD_PARTY_NOTICES.md. */\nwindow.POETRY_WORLD = ' + json.dumps(output,ensure_ascii=False,indent=2) + ';\n',encoding='utf-8')
    provenance = [{'name':author['name'], **author['source']} for author in authors if 'source' in author]
    (ROOT / 'content/author-provenance.json').write_text(json.dumps(provenance,ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'Built {len(authors)} poets, {len(images)} imagery trails; {len(provenance)} sourced courtesy names. Source files read only.')

if __name__ == '__main__':
    main()

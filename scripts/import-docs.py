"""Import the three-project syntax index and licensed upstream documentation.

Usage: python scripts/import-docs.py --source-root PATH --hub-file PATH
Source root contains pinned skript-source, skbee-source and reflect-source clones.
Only factual syntax metadata is read from SkriptHub. Prose/examples are extracted
from the projects' GPL/MIT source files, with provenance and license notices.
"""
import argparse, datetime, json, pathlib, re, shutil, subprocess

args=argparse.ArgumentParser();args.add_argument('--source-root',required=True);args.add_argument('--hub-file',required=True);a=args.parse_args()
root=pathlib.Path(__file__).resolve().parents[1];sources=pathlib.Path(a.source_root).resolve();out=root/'public'/'docs';out.mkdir(parents=True,exist_ok=True)
projects={'Skript':('skript-source','SkriptLang/Skript','2.17.2','GPL-3.0'), 'SkBee':('skbee-source','ShaneBeee/SkBee','3.26.0','GPL-3.0'), 'skript-reflect':('reflect-source','SkriptLang/skript-reflect','2.6.3','MIT')}
string=re.compile(r'"""[\s\S]*?"""|"(?:\\.|[^"\\])*"')
def literal(s):
    if s.startswith('"""'):
        import textwrap
        return textwrap.dedent(s[3:-3].strip('\r\n'))
    try:return json.loads(s.replace('\\s',' ').replace("\\'","'"))
    except Exception:return None
def arguments(text,start):
    # start is the opening parenthesis. Ignore strings and comments when balancing.
    level=1;i=start+1;begin=i;parts=[];curly=0
    while i<len(text):
        if text[i]=='"':
            m=string.match(text,i)
            if not m:return None,i
            i=m.end();continue
        if text.startswith('//',i):
            j=text.find('\n',i);i=j if j>=0 else len(text);continue
        if text.startswith('/*',i):
            j=text.find('*/',i+2);i=j+2 if j>=0 else len(text);continue
        c=text[i]
        if c=='(':level+=1
        elif c==')':
            level-=1
            if level==0:parts.append(text[begin:i]);return parts,i+1
        elif c=='{':curly+=1
        elif c=='}':curly-=1
        elif c==',' and level==1 and curly==0:parts.append(text[begin:i]);begin=i+1
        i+=1
    return None,i
def strings(part):
    # Evaluate only literal-string concatenations/arrays. Never evaluate Java code.
    part=re.sub(r'^\s*new\s+String\s*\[\s*\]\s*','',part)
    matches=list(string.finditer(part));remaining=string.sub('',part)
    remaining=re.sub(r'/\*[\s\S]*?\*/|//[^\n]*','',remaining)
    if re.sub(r'[\s+{},]','',remaining):return None
    chunks=[];current='';previous=0
    for m in matches:
        value=literal(m.group())
        if value is None:return None
        between=part[previous:m.start()]
        if ',' in between and current:chunks.append(current);current=''
        current+=value;previous=m.end()
    if matches:chunks.append(current)
    return chunks
def call_values(text,pattern):
    values=[]
    for m in re.finditer(pattern,text):
        parts,end=arguments(text,m.end()-1)
        if parts:
            for p in parts:
                result=strings(p)
                if result is None:return []
                values.extend(result)
    return values
def example_block(text):
    lines=call_values(text,r'\.examples\s*\(')
    return ['\n'.join(lines)] if lines else []
def norm(s):return re.sub(r'[^a-z0-9]','',re.sub(r'^on\s+','',s.lower()))
records={};snapshots={}
for addon,(folder,repo,version,license_name) in projects.items():
    source=sources/folder;commit=subprocess.check_output(['git','-C',str(source),'rev-parse','HEAD'],text=True).strip()
    snapshots[addon]={'version':version,'commit':commit,'repository':'https://github.com/'+repo,'license':license_name,'source':'https://github.com/'+repo+'/tree/'+commit}
    shutil.copyfile(source/'LICENSE',out/(folder+'-LICENSE.txt'))
    found=[]
    for file in sorted((source/'src').rglob('*.java')):
        text=file.read_text(encoding='utf-8');relative=file.relative_to(source).as_posix();url='https://github.com/'+repo+'/blob/'+commit+'/'+relative
        names=list(re.finditer(r'@Name\s*\(',text))
        for m in names:
            p,end=arguments(text,m.end()-1);name=strings(p[0]) if p else None
            if not name:continue
            region=text[m.start():];end_class=re.search(r'\b(?:public|class|interface)\b',region)
            if end_class:region=region[:end_class.start()]
            found.append({'title':name[0],'description':'\n'.join(call_values(region,r'@Description\s*\(')),'examples':call_values(region,r'@Examples?\s*\('),'sourceSince':', '.join(call_values(region,r'@Since\s*\(')),'sourceUrl':url,'sourcePath':relative,'class':file.stem})
        method_names=list(re.finditer(r'\.name\s*\(|(?:Skript\.)?registerEvent\s*\(|new\s+JavaFunction\s*<[^>]*>\s*\(',text))
        for m in method_names:
            p,end=arguments(text,m.end()-1);name=strings(p[0]) if p else None
            if not name:continue
            # Registration chains end at a semicolon, which can occur inside a string.
            stop=end
            while stop<len(text):
                if text[stop]=='"':
                    sm=string.match(text,stop)
                    if sm:stop=sm.end();continue
                if text[stop]==';':break
                stop+=1
            region=text[end:stop]
            found.append({'title':name[0],'description':'\n'.join(call_values(region,r'\.description\s*\(')),'examples':example_block(region),'sourceSince':', '.join(call_values(region,r'\.since\s*\(')),'sourceUrl':url,'sourcePath':relative,'class':file.stem})
    records[addon]=found

hub=json.loads(pathlib.Path(a.hub_file).read_text(encoding='utf-8-sig'));entries=[]
for item in hub:
    addon=item['addon']['name']
    if addon not in projects:continue
    candidates=[r for r in records[addon] if norm(r['title'])==norm(item['title'])]
    if not candidates and item.get('json_id'):candidates=[r for r in records[addon] if r['class']==item['json_id']]
    # Identically titled effects/expressions must not borrow each other's prose.
    prefix={'event':'Evt','effect':'Eff','expression':'Expr','condition':'Cond','section':'Sec','structure':'Struct','type':'Types'}.get(item['syntax_type'],'')
    candidates.sort(key=lambda r:(r['class']==item.get('json_id'),bool(prefix) and r['class'].startswith(prefix)),reverse=True)
    matched=next((x for x in candidates if x['description']),candidates[0] if candidates else {})
    entry={'id':str(item['id']),'addon':addon,'title':item['title'],'kind':item['syntax_type'],'patterns':item['syntax_pattern'] or '', 'since':item['compatible_addon_version'] or '', 'minecraft':item['compatible_minecraft_version'] or '', 'requiredPlugins':item['required_plugins'] or [], 'returnType':item['return_type'] or '', 'eventValues':item['event_values'] or '', 'entries':item.get('entries') or '', 'removed':bool(item.get('mark_as_removed')), 'removedSince':item.get('removed_since') or '', 'sourceUrl':'https://skripthub.net/docs/?id='+str(item['id']), 'updatedAt':item['updated_at'], 'description':matched.get('description',''), 'examples':matched.get('examples',[]), 'upstreamSource':matched.get('sourceUrl',''), 'sourceSince':matched.get('sourceSince',''), 'license':snapshots[addon]['license'], 'snapshotVersion':snapshots[addon]['version']}
    entry['sourceUrl']=matched.get('sourceUrl') or {'Skript':'https://docs.skriptlang.org/','SkBee':'https://github.com/ShaneBeee/SkBee/wiki','skript-reflect':'https://tpgamesnl.gitbook.io/skript-reflect'}[addon]
    entries.append(entry)

# Keep skript-reflect's authored guides intact, rather than flattening them into syntax records.
guides=[];source=sources/'reflect-source';summary=(source/'docs'/'SUMMARY.md').read_text(encoding='utf-8')
for title,rel in re.findall(r'\[([^\]]+)\]\(([^)]+\.md)\)',summary):
    file=(source/'docs'/rel).resolve()
    if not file.is_file():continue
    content=file.read_text(encoding='utf-8');web=rel.replace('../README.md','').replace('README.md','').removesuffix('.md').strip('/')
    guides.append({'id':'reflect-guide-'+str(len(guides)+1),'addon':'skript-reflect','title':title,'kind':'guide','patterns':'','since':'','minecraft':'','requiredPlugins':[],'removed':False,'removedSince':'','sourceUrl':'https://tpgamesnl.gitbook.io/skript-reflect'+('/'+web if web else ''),'description':'','examples':[],'content':content,'relativePath':rel,'upstreamSource':snapshots['skript-reflect']['source']+'/'+file.relative_to(source).as_posix(),'license':'MIT','snapshotVersion':'2.6.3','updatedAt':''})
counts={addon:sum(x['addon']==addon for x in entries) for addon in projects}
data={'schemaVersion':1,'importedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'catalogSource':'SkriptHub documentation index','counts':counts,'snapshots':snapshots,'entries':sorted(entries,key=lambda x:(x['addon'],x['title'].casefold())),'guides':guides}
(out/'catalog.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
notice='Documentation catalog for Skript Studio by Nthng Works\n\nSyntax names, patterns, version metadata and identifiers: SkriptHub public documentation index.\nDescriptions and examples: extracted from the pinned upstream source files, not copied from community submissions.\nMissing upstream text links to official project documentation.\nGPL-licensed reference content remains GPL-licensed; MIT guide content retains its copyright and license.\nThe documentation is a separate collection from the studio application.\n\n'
for name,s in snapshots.items():notice+=name+' '+s['version']+'\n'+s['source']+'\nLicense: '+s['license']+'\n\n'
(out/'NOTICE.txt').write_text(notice,encoding='utf-8')
print(json.dumps({'entries':len(entries),'counts':counts,'guides':len(guides),'upstreamDescriptions':sum(bool(x['description']) for x in entries),'upstreamExamples':sum(bool(x['examples']) for x in entries),'bytes':(out/'catalog.json').stat().st_size}))

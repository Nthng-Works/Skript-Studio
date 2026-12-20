import sys,json,pathlib,shutil,os
payload=json.loads(sys.stdin.readline())
root=pathlib.Path('/srv')
shutil.copytree('/opt/runtime',root,dirs_exist_ok=True)
plugins=root/'plugins';plugins.mkdir(exist_ok=True)
for name in ['Skript','StudioHarness']+payload.get('addons',[]):shutil.copyfile('/opt/plugins/'+name+'.jar',plugins/(name+'.jar'))
submitted=root/'submitted';submitted.mkdir()
for file in payload['files']:(submitted/file['name']).write_text(file['source'],encoding='utf-8')
os.execvp('java',['java','-Xms256M','-Xmx1024M','-Dcom.mojang.eula.agree=true','-jar','paper.jar','--nogui'])

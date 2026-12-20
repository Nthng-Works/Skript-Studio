import pathlib,subprocess,time,threading,queue,sys,shutil
root=pathlib.Path('/opt/runtime')
(root/'eula.txt').write_text('eula=true\n')
(root/'server.properties').write_text('online-mode=false\nenforce-secure-profile=false\nlevel-type=minecraft:flat\ngenerator-settings={"layers":[{"block":"minecraft:air","height":1}],"biome":"minecraft:the_void"}\nview-distance=2\nsimulation-distance=2\nspawn-protection=0\nmax-players=1\nmax-tick-time=30000\nenable-rcon=false\nenable-query=false\n')
p=subprocess.Popen(['java','-Xms256M','-Xmx1024M','-jar','paper.jar','--nogui'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,bufsize=1)
q=queue.Queue()
def read():
 for line in p.stdout:q.put(line)
threading.Thread(target=read,daemon=True).start();deadline=time.time()+180;ready=False
while time.time()<deadline and p.poll() is None:
 try:line=q.get(timeout=1)
 except queue.Empty:continue
 print(line,end='',flush=True)
 if 'Done (' in line:
  ready=True;p.stdin.write('stop\n');p.stdin.flush();break
if not ready:p.kill();sys.exit('Paper bootstrap did not become ready')
p.wait(timeout=45)
for name in ['logs','crash-reports']:
 shutil.rmtree(root/name,ignore_errors=True)

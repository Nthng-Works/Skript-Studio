"""Private Unix-socket queue. The web container never receives Docker access."""
import concurrent.futures, http.server, json, os, re, socketserver, subprocess, threading, time, uuid

jobs = {}
lock = threading.Lock()
pool = concurrent.futures.ThreadPoolExecutor(max_workers=1)
IMAGE = 'nthng-skript-validator:26.3-2.17.2'
VERSIONS = {'Minecraft':'26.3', 'Skript':'2.17.2', 'SkBee':'3.26.0', 'skript-reflect':'2.6.3'}

def validate(data):
    files = data.get('files')
    addons = data.get('addons', [])
    if not isinstance(files, list) or not 1 <= len(files) <= 20: raise ValueError('Submit 1–20 files.')
    if not isinstance(addons, list) or len(addons) > 2 or any(a not in ['SkBee','skript-reflect'] for a in addons): raise ValueError('Unsupported add-on.')
    names = set()
    for f in files:
        if not isinstance(f, dict) or not isinstance(f.get('name'), str) or not re.fullmatch(r'[A-Za-z0-9_-]{1,60}\.sk', f['name']): raise ValueError('Use simple .sk filenames.')
        if f['name'].lower() in names: raise ValueError('Duplicate filename.')
        names.add(f['name'].lower())
        if not isinstance(f.get('source'), str) or len(f['source'].encode()) > 100000: raise ValueError('Each file must be at most 100 KB.')
    if sum(len(f['source'].encode()) for f in files) > 200000: raise ValueError('Project must be at most 200 KB.')
    return {'files':files, 'addons':list(set(addons))}

def execute(key, payload):
    name = 'skript-check-' + key
    with lock: jobs[key]['status'] = 'running'
    cmd = ['sudo','-n','docker','run','--rm','-i','--name',name,'--network','none','--read-only',
           '--cap-drop','ALL','--security-opt','no-new-privileges:true','--memory','2g','--memory-swap','2g',
           '--cpus','1.5','--pids-limit','128','--tmpfs','/srv:rw,nosuid,nodev,size=768m,uid=10001,gid=10001',
           '--tmpfs','/tmp:rw,nosuid,nodev,size=64m,mode=1777',IMAGE]
    # A bounded pipe drain prevents hostile script logging from exhausting host memory.
    output = bytearray()
    def drain(pipe):
        while chunk := pipe.read(8192):
            if len(output) < 2000000: output.extend(chunk[:2000000-len(output)])
    result = {'status':'failed','error':'Test server did not return a validation result.'}
    try:
        process = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
        reader = threading.Thread(target=drain, args=(process.stdout,), daemon=True); reader.start()
        process.stdin.write((json.dumps(payload)+'\n').encode()); process.stdin.close()
        process.wait(timeout=100); reader.join(timeout=3)
        for line in output.decode(errors='replace').splitlines():
            if 'STUDIO_RESULT_JSON:' in line:
                parsed = json.loads(line.split('STUDIO_RESULT_JSON:',1)[1])
                seen=set(); unique=[]
                for issue in parsed.get('issues',[]):
                    signature=json.dumps(issue,sort_keys=True)
                    if signature not in seen: unique.append(issue); seen.add(signature)
                parsed['issues']=unique
                result = {'status':'complete', 'result':parsed}
    except subprocess.TimeoutExpired:
        result = {'status':'failed','error':'Validation exceeded 100 seconds. No successful result is available.'}
    except Exception:
        result = {'status':'failed','error':'The isolated test server could not start.'}
    finally:
        subprocess.run(['sudo','-n','docker','rm','-f',name], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15)
        with lock: jobs[key].update(result)

class Handler(http.server.BaseHTTPRequestHandler):
    def log_message(self, *args): pass
    def reply(self, status, data):
        body=json.dumps(data).encode(); self.send_response(status); self.send_header('Content-Type','application/json'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body)
    def do_GET(self):
        key=self.path.removeprefix('/api/validation/')
        with lock:
            job=jobs.get(key)
            if job and time.time()-job['created'] > 1800: del jobs[key]; job=None
        self.reply(200,job) if job else self.reply(404,{'error':'Validation not found or expired.'})
    def do_POST(self):
        if self.path != '/api/validation': self.reply(405,{'error':'Method not allowed'}); return
        try:
            size=int(self.headers.get('Content-Length','0'))
            if not 0 < size <= 250000: raise ValueError('Invalid request size.')
            payload=validate(json.loads(self.rfile.read(size)))
        except (ValueError,TypeError,AttributeError) as e:
            self.reply(400,{'error':str(e)}); return
        with lock:
            for key in list(jobs):
                if time.time()-jobs[key]['created'] > 1800: del jobs[key]
            if sum(j['status'] in ['queued','running'] for j in jobs.values()) >= 4:
                self.reply(429,{'error':'Test servers are busy. Try again shortly.'}); return
            key=str(uuid.uuid4())
            jobs[key]={'id':key,'status':'queued','created':time.time(),'versions':{k:v for k,v in VERSIONS.items() if k in ['Minecraft','Skript'] or k in payload['addons']}}
        pool.submit(execute,key,payload); self.reply(202,jobs[key])

class Server(socketserver.ThreadingMixIn, getattr(socketserver,'UnixStreamServer',socketserver.TCPServer)):
    daemon_threads=True

if __name__ == '__main__':
    def cleanup():
        while True:
            time.sleep(60)
            with lock:
                for key in list(jobs):
                    if time.time()-jobs[key]['created'] > 1800: del jobs[key]
    threading.Thread(target=cleanup,daemon=True).start()
    location=os.environ.get('VALIDATOR_SOCKET','/opt/skript-studio/validator-run/validator.sock')
    if os.path.exists(location): os.unlink(location)
    server=Server(location,Handler); os.chmod(location,0o666); server.serve_forever()

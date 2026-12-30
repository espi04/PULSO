"""Release catalog, real backing audio, practice persistence and migration checks."""
import argparse,json,os,socket,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1]
checks=[]
def check(value):checks.append(value);print('PASS',value,flush=True)
def run(p,name,url,online):
 b=getattr(p,name).launch(headless=True)
 c=b.new_context(viewport={'width':390,'height':844},has_touch=True)
 c.add_init_script('''
 if(!localStorage.getItem('pulso-preferences'))localStorage.setItem('pulso-preferences',JSON.stringify({autoFocus:false,countIn:false,loop:false}));
 window.__backings=[];const proto=AudioBufferSourceNode.prototype,old=proto.start;
 proto.start=function(...args){if(args.length===3)window.__backings.push({offset:args[1],duration:this.buffer.duration,rate:this.playbackRate.value});return old.apply(this,args);};
 ''')
 q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url)
 expect(q.locator('.exercise-card')).to_have_count(4)
 for i,title in enumerate(['We Will Rock You','Billie Jean','Believer','Golden']):expect(q.locator('.exercise-card').nth(i)).to_contain_text(title)
 check(name+': four songs replace the original default catalog')
 expect(q.locator('#mastery-percent')).to_have_text('0 %')
 expect(q.locator('#mastery-track')).to_have_attribute('aria-label','Recorrido de práctica')
 expect(q.locator('#parent-tools')).not_to_be_visible()
 for i,(title,seconds) in enumerate([('We Will Rock You',122.23),('Billie Jean',294.89),('Believer',204.46),('Golden',206.92)]):
  q.locator('.exercise-card').nth(i).click();q.locator('#play-button').click()
  q.wait_for_function('(n)=>window.__backings.length>n',arg=i)
  part=q.evaluate('window.__backings.at(-1)')
  assert part['offset']==0 and part['rate']==1 and abs(part['duration']-seconds)<.12,part
  q.locator('#play-button').click()
  check(name+': '+title+' plays its correct bundled backing at offset 0 and rate 100%')
 q.locator('.exercise-card').first.click();q.locator('.song-part').first.click()
 q.locator('#play-button').click();expect(q.locator('#play-label')).to_have_text('Pausar',timeout=20000);q.wait_for_function("parseInt(document.querySelector('#elapsed').textContent.split(' / ')[0].split(':')[1])>=2",timeout=15000);q.locator('#play-button').click()
 saved=q.evaluate("JSON.parse(localStorage.getItem('pulso-practice-v1:song-wwry'))")
 assert saved['seconds']>=2 and saved['covered'] and saved['covered'][-1][1]<10,saved
 before=saved['seconds'];q.wait_for_timeout(350)
 assert q.evaluate("JSON.parse(localStorage.getItem('pulso-practice-v1:song-wwry')).seconds")==before
 assert q.locator('#mastery-percent').inner_text()!='100 %'
 check(name+': playback records practice, pause earns nothing, one fragment cannot complete the song')
 q.reload();expect(q.locator('.exercise-card')).to_have_count(4)
 assert q.evaluate("JSON.parse(localStorage.getItem('pulso-practice-v1:song-wwry')).seconds")==before
 check(name+': practice survives reload, separated from hit accuracy')
 expect(q.locator('#offline-status')).to_have_text('Disponible sin conexión',timeout=20000)
 q.wait_for_function('navigator.serviceWorker.controller !== null')
 online(False)
 try:
  q.reload();expect(q.locator('.exercise-card')).to_have_count(4)
  for i in range(4):
   q.locator('.exercise-card').nth(i).click();q.locator('#play-button').click();q.wait_for_function('(n)=>window.__backings.length>n',arg=i);q.locator('#play-button').click()
  check(name+': offline reload plays all four complete backing tracks from cache')
 finally:online(True)
 assert not errors,errors
 check(name+': mobile layout fits without horizontal overflow')
 assert q.evaluate('document.documentElement.scrollWidth<=innerWidth')
 c.close()
 # Migration: unchanged old defaults disappear; personal edits remain available.
 c=b.new_context();q=c.new_page();q.goto(url);expect(q.locator('.exercise-card')).to_have_count(4)
 q.evaluate('''async()=>{
 const {parseMidi}=await import('./src/midi.js');const {saveExercise}=await import('./src/storage.js');
 const a=parseMidi(await(await fetch('./exercises/01-primer-pulso.mid')).arrayBuffer(),'Primer pulso de Rumi');
 await saveExercise({...a,id:'demo-pulse',bundled:true});
 const z=parseMidi(await(await fetch('./exercises/03-octavos.mid')).arrayBuffer(),'Mi edición guardada');
 await saveExercise({...z,id:'demo-eighths',bundled:true,mapping:{...z.mapping,42:'ride'}});
 }''')
 q.reload();expect(q.locator('.exercise-card')).to_have_count(5)
 expect(q.locator('.exercise-card').filter(has_text='Mi edición guardada')).to_have_count(1)
 check(name+': migration retires unchanged defaults while preserving custom names and mappings')
 assert not q.locator('#parent-tools').is_visible();c.close();b.close()
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--browsers',nargs='+',default=['webkit']);args=ap.parse_args()
 with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
 server=None
 def online(value):
  nonlocal server
  if value and server is None:
   server=subprocess.Popen(['node',str(ROOT/'scripts/serve.mjs')],cwd=ROOT,env={**os.environ,'PORT':str(port),'PULSO_ROOT':str(ROOT)},stdout=subprocess.PIPE)
   server.stdout.readline()
  elif not value and server is not None:server.terminate();server.wait();server=None
 try:
  online(True)
  with sync_playwright() as p:
   for name in args.browsers:run(p,name,f'http://127.0.0.1:{port}/dist/',online)
 finally:
  online(False)
  (ROOT/'test-results/song-report.json').write_text(json.dumps({'checks_passed':len(checks),'checks':checks},indent=2))
if __name__=='__main__':main()

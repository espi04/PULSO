"""Visual block editor integration, preserving imported timing until explicit edits."""
import argparse,json,os,socket,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];checks=[]
def check(message):checks.append(message);print('PASS',message,flush=True)
def run(p,name,url):
 b=getattr(p,name).launch(headless=True);c=b.new_context(viewport={'width':390,'height':844},has_touch=True)
 c.add_init_script("localStorage.setItem('pulso-preferences',JSON.stringify({autoFocus:false,countIn:false,loop:false}));")
 q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url);expect(q.locator('.exercise-card')).to_have_count(4)
 q.locator('.more-settings summary').click();q.locator('#parent-mode').check()
 q.locator('#create-pattern').click();q.locator('#create-name').fill('Prueba visual');q.locator('#create-bars').fill('4');q.locator('#create-bpm').fill('120');q.locator('#create-submit').click()
 expect(q.locator('#pattern-dialog')).to_be_visible();expect(q.locator('.sequencer-row')).to_have_count(8);expect(q.locator('.grid-cell')).to_have_count(128)
 expect(q.locator('.pattern-group')).to_have_count(1);expect(q.locator('.pattern-group')).to_have_text('A × 4')
 check(name+': eight instrument lanes, sixteen steps and four identical A blocks')
 q.locator('.grid-cell[data-grid-pad=kick][data-grid-tick="0"]').click()
 q.locator('[data-tool=left]').click();q.locator('.grid-cell[data-grid-pad=snare][data-grid-tick="480"]').click()
 q.locator('[data-tool=right]').click();q.locator('.grid-cell[data-grid-pad=hihat][data-grid-tick="480"]').click()
 expect(q.locator('.grid-note[data-note-pad=kick]')).to_have_text('↓');expect(q.locator('.grid-note[data-note-pad=snare]')).to_have_text('I');expect(q.locator('.grid-note[data-note-pad=hihat]')).to_have_text('D')
 expect(q.locator('#hand-conflict')).not_to_be_visible()
 check(name+': painting hands creates simultaneous left/right strikes and keeps kick on the foot')
 q.locator('#pattern-scope').select_option('all');q.locator('#pattern-save-continue').click()
 expect(q.locator('#pattern-dialog')).to_be_visible();expect(q.locator('.pattern-block')).to_have_count(4);expect(q.locator('.pattern-group')).to_have_text('A × 4')
 stored=q.evaluate("async()=>{const {loadExercises}=await import('./src/storage.js');return(await loadExercises()).find(e=>e.title==='Prueba visual');}")
 assert len(stored['notes'])==12
 check(name+': applying to all A blocks saves twelve strikes and keeps the editor open')
 q.locator('#preview-pattern').click();expect(q.locator('#editor-playhead')).to_be_visible(timeout=15000)
 position=q.locator('#editor-playhead').get_attribute('style');q.wait_for_timeout(300);assert q.locator('#editor-playhead').get_attribute('style')!=position
 q.locator('#editor-settings').evaluate('(el)=>el.open=true');q.locator('#source-start').select_option('2');expect(q.locator('#editor-playhead')).not_to_be_visible();expect(q.locator('#preview-pattern')).to_have_text('Escuchar lento');q.locator('#source-start').select_option('1');q.locator('#editor-settings').evaluate('(el)=>el.open=false')
 assert q.evaluate('(id)=>localStorage.getItem("pulso-practice-v1:"+id)',stored['id']) is None
 check(name+': slow preview has a moving playhead, stops on block navigation and does not earn practice XP')
 q.locator('[data-tool=erase]').click();q.locator('.grid-note[data-note-pad=kick]').click()
 q.locator('#pattern-scope').select_option('this');q.locator('#pattern-save').click();expect(q.locator('#pattern-dialog')).not_to_be_visible()
 q.locator('#open-pattern').click();expect(q.locator('.grid-note[data-note-pad=kick]')).to_have_count(0)
 q.locator('.pattern-block[data-start="2"]').click();expect(q.locator('.grid-note[data-note-pad=kick]')).to_have_count(1)
 check(name+': edit one block leaves the other occurrences unchanged and timeline navigation works')
 q.locator('[data-tool=left]').click();q.locator('.grid-note[data-note-pad=hihat]').click();expect(q.locator('#hand-conflict')).to_be_visible()
 q.locator('#undo-pattern').click();expect(q.locator('.grid-note[data-note-pad=hihat]')).to_have_text('D')
 check(name+': grid edits retain conflict warnings and undo restores the hand')
 assert q.locator('#pattern-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth')
 q.screenshot(path=str(ROOT/'test-results'/f'{name}-visual-editor.png'))
 q.get_by_role('button',name='Cancelar edición').click()
 midi=subprocess.check_output(['node','--input-type=module','-e',"import{makeMidi}from'./scripts/midi-fixture.mjs';process.stdout.write(makeMidi({bars:2,notes:[{tick:137,note:38},{tick:2077,note:38}]}));"],cwd=ROOT)
 q.locator('#midi-file').set_input_files({'name':'tiempos.mid','mimeType':'audio/midi','buffer':midi});expect(q.locator('#import-dialog')).to_be_visible();q.locator('#import-name').fill('Tiempos originales');q.locator('#save-import').click();expect(q.locator('#import-dialog')).not_to_be_visible()
 q.locator('#open-pattern').click();expect(q.locator('.pattern-group')).to_have_count(2)
 hit=q.locator('.grid-note[data-note-pad=snare]');expect(hit).to_have_attribute('data-note-tick','137');expect(hit).to_have_attribute('data-off-grid','true')
 q.locator('#grid-division').select_option('3');expect(hit).to_have_attribute('data-note-tick','137')
 check(name+': imported off-grid time stays at tick 137 when changing grid resolution')
 q.locator('#editor-settings').evaluate('(el)=>el.open=true');q.locator('#pattern-tolerance').select_option('0.1');expect(q.locator('.pattern-group')).to_have_count(1);expect(q.locator('#tolerance-note')).to_contain_text('adoptarán')
 q.locator('[data-tool=right]').click();hit.click();expect(q.locator('#tolerance-note')).to_contain_text('adoptarán');q.locator('#pattern-scope').select_option('all');q.locator('#pattern-save').click();expect(q.locator('#pattern-dialog')).not_to_be_visible()
 result=q.evaluate("async()=>{const {loadExercises}=await import('./src/storage.js');return(await loadExercises()).find(e=>e.title==='Tiempos originales');}")
 assert [n['tick'] for n in result['notes']]==[137,2057] and all(n['hand']=='right' for n in result['notes'])
 check(name+': near-pattern grouping is opt-in and explicit application copies the chosen block to both occurrences')
 q.reload();expect(q.locator('.exercise-card')).to_have_count(6)
 q.locator('.exercise-card').filter(has_text='Tiempos originales').click();q.locator('.more-settings summary').click();q.locator('#parent-mode').check();q.locator('#open-pattern').click();expect(q.locator('.grid-note[data-note-pad=snare]')).to_have_text('D')
 q.locator('[data-tool=left]').click();q.locator('.grid-note[data-note-pad=snare]').click();q.get_by_role('button',name='Cancelar edición').click();q.locator('#open-pattern').click();expect(q.locator('.grid-note[data-note-pad=snare]')).to_have_text('D')
 q.set_viewport_size({'width':844,'height':390});assert q.locator('#pattern-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth')
 check(name+': saved edits survive reload, cancel discards the draft, portrait and landscape fit')
 assert not errors,errors;c.close();b.close()
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--browsers',nargs='+',default=['webkit']);args=ap.parse_args()
 with socket.socket() as s:s.bind(('127.0.0.1',0));port=s.getsockname()[1]
 server=subprocess.Popen(['node',str(ROOT/'scripts/serve.mjs')],cwd=ROOT,env={**os.environ,'PORT':str(port),'PULSO_ROOT':str(ROOT)},stdout=subprocess.PIPE);server.stdout.readline()
 try:
  with sync_playwright() as p:
   for name in args.browsers:run(p,name,f'http://127.0.0.1:{port}/dist/')
 finally:
  server.terminate();server.wait();(ROOT/'test-results/editor-report.json').write_text(json.dumps({'checks_passed':len(checks),'checks':checks},indent=2))
if __name__=='__main__':main()

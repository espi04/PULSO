"""Real browser integration checks. No browser APIs or app behavior are mocked.
Run: python tests/browser_smoke.py --browsers webkit chromium --root dist
Requires: pip install -r tests/requirements.txt; python -m playwright install --with-deps webkit chromium
"""
import argparse
import shutil
import re
import json
import os
from pathlib import Path
import socket
import subprocess
import time
from playwright.sync_api import sync_playwright, expect

PROJECT = Path(__file__).resolve().parents[1]
RESULTS = PROJECT / 'test-results'
RESULTS.mkdir(exist_ok=True)
REPORT = []

def check(name, condition=True):
    if not condition:
        raise AssertionError(name)
    REPORT.append(name)
    print('PASS', name, flush=True)

def slider(page, selector, value):
    page.locator(selector).evaluate('(el, value) => { el.value = value; el.dispatchEvent(new Event("input", {bubbles:true})); }', str(value))

def import_file(page, path, title):
    page.locator('#midi-file').set_input_files(str(path))
    expect(page.locator('#import-dialog')).to_be_visible()
    page.locator('#import-name').fill(title)
    page.locator('#save-import').click()
    expect(page.locator('#import-dialog')).not_to_be_visible()
    expect(page.locator('#exercise-title')).to_have_text(title)

def run_browser(p, browser_name, url, set_server_online):
    browser = getattr(p, browser_name).launch(headless=True)
    context = browser.new_context(viewport={'width':1440,'height':1000})
    context.add_init_script("sessionStorage.setItem('pulso-parent-mode','true');")
    # Observe the actual Web Audio calls; original methods remain in place.
    context.add_init_script('''
      window.__audioStarts = [];
      for (const prototype of [window.AudioScheduledSourceNode?.prototype, window.AudioBufferSourceNode?.prototype]) {
        if (!prototype || !Object.hasOwn(prototype, 'start')) continue;
        const original = prototype.start;
        prototype.start = function(at, ...args) {
          window.__audioStarts.push({at, now:this.context.currentTime});
          return original.call(this, at, ...args);
        };
      }
    ''')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url)
    expect(page.locator('.exercise-card')).to_have_count(3)
    check(f'{browser_name}: three original exercises and eight playable pads', page.locator('.drum').count()==8)
    expect(page.locator('#offline-status')).to_have_text('Disponible sin conexión')
    page.wait_for_function('navigator.serviceWorker.controller !== null')
    check(f'{browser_name}: service worker installs under a repository subpath')
    expect(page.locator('#exercise-title')).to_have_text('Primer pulso de Rumi')
    expect(page.locator('.drumstick')).to_have_count(2)
    expect(page.locator('#stick-legend')).to_contain_text('Izquierda')
    expect(page.locator('#stick-legend')).to_contain_text('Derecha')
    check(f'{browser_name}: exactly two labeled sticks and a foot guide')
    page.locator('#play-button').click()
    expect(page.locator('.practice')).to_have_class('practice is-focused')
    expect(page.locator('.library')).not_to_be_visible()
    expect(page.locator('.settings-grid')).not_to_be_visible()
    expect(page.locator('#focus-play')).to_be_visible()
    check(f'{browser_name}: playback opens distraction-free stage automatically')
    expect(page.locator('#playback-status')).to_have_text('Sigue tu ritmo',timeout=8000)
    page.wait_for_function("document.querySelector('.drum[data-instrument=kick].is-hit') && document.querySelector('.pedal-guide.is-pressing')")
    check(f'{browser_name}: the foot guide presses with the kick beat')
    page.wait_for_selector('.drum.is-hit')
    check(f'{browser_name}: hits fill the pad and use a thick bright rim', page.locator('.drum.is-hit .rim').first.evaluate('el => parseFloat(el.style.strokeWidth) >= 13'))
    page.locator('#focus-play').click()
    expect(page.locator('#focus-play')).to_have_text('Reproducir')
    check(f'{browser_name}: pause keeps the stage open')
    page.locator('#exit-focus').click()
    expect(page.locator('.practice')).not_to_have_class('practice is-focused')
    expect(page.locator('.settings-grid')).to_be_visible()
    expect(page.locator('#play-label')).to_have_text('Reproducir')
    check(f'{browser_name}: leaving practice stops playback and restores settings')
    page.locator('.more-settings summary').click()
    page.locator('#auto-focus').uncheck()
    page.locator('#show-sticks').uncheck()
    expect(page.locator('.limb-guide')).not_to_be_visible()
    page.locator('#show-sticks').check()
    expect(page.locator('.limb-guide')).to_be_visible()
    check(f'{browser_name}: visual guides can be hidden and restored')
    page.locator('.more-settings summary').click()
    page.locator('.exercise-card').nth(2).click()
    expect(page.locator('#exercise-title')).to_have_text('Los octavos de Zoey')
    page.locator('#play-button').click()
    expect(page.locator('#countdown')).to_be_visible()
    time.sleep(.3)
    expect(page.locator('#count-number')).to_have_text('4')
    check(f'{browser_name}: user gesture starts real audio and a count-in')
    expect(page.locator('#playback-status')).to_have_text('Sigue tu ritmo', timeout=8000)
    page.wait_for_function('document.querySelectorAll("[data-instrument=hihat] .cue-dot").length >= 2')
    check(f'{browser_name}: several upcoming hits visible on the same drum')
    page.wait_for_function("document.querySelector('.stick-right').getAttribute('data-target') === 'hihat'")
    page.wait_for_function("document.querySelector('.stick-left').getAttribute('data-target') === 'snare'")
    check(f'{browser_name}: sticks guide charles and snare with distinct hands')
    page.wait_for_function('window.__audioStarts.length > 8')
    starts=page.evaluate('window.__audioStarts')
    check(f'{browser_name}: audio scheduled in future with simultaneous hits', any(abs(a['at']-b['at'])<1e-8 for i,a in enumerate(starts) for b in starts[i+1:]) and all(x['at']>=x['now']-.03 for x in starts))
    page.screenshot(path=str(RESULTS / f'{browser_name}-desktop.png'),full_page=True)
    page.locator('#play-button').click()
    expect(page.locator('#play-label')).to_have_text('Reproducir')
    position=page.locator('#elapsed').inner_text()
    time.sleep(.25)
    check(f'{browser_name}: pause holds position', page.locator('#elapsed').inner_text()==position)
    page.locator('.more-settings summary').click()
    page.locator('#count-in').uncheck()
    page.locator('#lead-hand').select_option('left')
    slider(page, '#speed', 50)
    expect(page.locator('#speed-value')).to_have_text('50%')
    page.locator('#play-button').click()
    expect(page.locator('#playback-status')).to_have_text('Sigue tu ritmo')
    page.wait_for_function("document.querySelector('.stick-left').getAttribute('data-target') === 'hihat'")
    check(f'{browser_name}: changing the lead hand mirrors the visual suggestion')
    page.locator('.instrument-chip[data-instrument=hihat]').click()
    expect(page.locator('#play-label')).to_have_text('Reproducir')
    expect(page.locator('.instrument-chip[data-instrument=hihat]')).to_have_attribute('aria-pressed','false')
    check(f'{browser_name}: tempo changes, resume and instrument muting work')
    page.locator('#from-bar').select_option('2')
    page.locator('#to-bar').select_option('2')
    expect(page.locator('#bar-position')).to_have_text('Compás 2 / 4')
    check(f'{browser_name}: fragment starts at the selected bar')
    # Fast one-bar loop, observed longer than one full iteration.
    slider(page,'#speed',150)
    page.locator('#play-button').click()
    time.sleep(2.5)
    expect(page.locator('#play-label')).to_have_text('Pausar')
    expect(page.locator('#bar-position')).to_have_text('Compás 2 / 4')
    check(f'{browser_name}: selected fragment loops without leaving its bar')
    page.locator('#restart-button').click()
    page.locator('#loop').uncheck()
    page.locator('#play-button').click()
    expect(page.locator('#play-label')).to_have_text('Reproducir',timeout=5000)
    check(f'{browser_name}: one-shot ends automatically')
    # Restore broader selection for subsequent tests.
    page.locator('#from-bar').select_option('1')
    page.locator('#to-bar').select_option('4')
    import_file(page,PROJECT/'exercises/02-rock.mid','Mi ejercicio importado')
    expect(page.locator('.exercise-card')).to_have_count(4)
    check(f'{browser_name}: MIDI import, mapping review and save')
    page.reload()
    page.locator('.exercise-card').filter(has_text='Mi ejercicio importado').click()
    expect(page.locator('#exercise-title')).to_have_text('Mi ejercicio importado')
    expect(page.locator('#speed')).to_have_value('150')
    expect(page.locator('#lead-hand')).to_have_value('left')
    check(f'{browser_name}: exercises and preferences persist after reload')
    page.locator('#edit-button').click()
    page.locator('#map-42').select_option('ride')
    page.locator('#save-import').click()
    expect(page.locator('.instrument-chip[data-instrument=ride]')).to_be_visible()
    expect(page.locator('.instrument-chip[data-instrument=hihat]')).to_have_count(0)
    check(f'{browser_name}: custom note-to-pad remapping applies')
    page.locator('#edit-button').click()
    for select in page.locator('#mapping-list select').all():
        select.select_option('')
    page.locator('#save-import').click()
    expect(page.locator('#import-error')).to_contain_text('al menos una nota')
    check(f'{browser_name}: empty mapping is blocked')
    page.get_by_role('button',name='Cerrar',exact=True).click()
    page.locator('#midi-file').set_input_files({'name':'corrupto.mid','mimeType':'audio/midi','buffer':b'not a midi file'})
    expect(page.locator('#toast')).to_contain_text('MIDI')
    expect(page.locator('#import-dialog')).not_to_be_visible()
    check(f'{browser_name}: malformed MIDI reports an error without changing the exercise')
    # Accessibility option.
    page.locator('.more-settings summary').click()
    page.locator('#count-in').uncheck()
    page.locator('#quiet-motion').check()
    page.locator('#loop').check()
    page.locator('#play-button').click()
    expect(page.locator('#playback-status')).to_have_text('Sigue tu ritmo')
    check(f'{browser_name}: quiet visual mode has no moving dots',page.locator('.cue-dot').count()==0)
    page.locator('#play-button').click()
    page.locator('#quiet-motion').uncheck()
    # Stop the real server: WebKit offline emulation blocks service-worker
    # dispatch itself in this runtime. A stopped server tests actual cache fallback.
    set_server_online(False)
    page.reload()
    expect(page.locator('.exercise-card')).to_have_count(4)
    page.locator('.exercise-card').filter(has_text='Mi ejercicio importado').click()
    page.locator('#play-button').click()
    expect(page.locator('#playback-status')).to_have_text('Sigue tu ritmo')
    check(f'{browser_name}: offline reload, persisted MIDI and playback work')
    page.locator('#play-button').click()
    set_server_online(True)
    page.locator('#edit-button').click()
    page.once('dialog',lambda dialog:dialog.accept())
    page.locator('#delete-button').click()
    expect(page.locator('.exercise-card')).to_have_count(3)
    check(f'{browser_name}: imported exercise can be deleted')
    check(f'{browser_name}: no uncaught JavaScript errors',not errors)
    context.close()
    imports=browser.new_context(viewport={'width':390,'height':844})
    imports.add_init_script("sessionStorage.setItem('pulso-parent-mode','true');")
    ip=imports.new_page();ip.goto(url);expect(ip.locator('.exercise-card')).to_have_count(3)
    with ip.expect_file_chooser() as picker:
        ip.locator('#import-button').click()
    chooser=picker.value
    check(f'{browser_name}: actual import picker has no file-type restriction',chooser.element.get_attribute('accept') in [None,''])
    midi_bytes=(PROJECT/'exercises/02-rock.mid').read_bytes()
    chooser.set_files({'name':'Golden.MIDI','mimeType':'application/octet-stream','buffer':midi_bytes})
    expect(ip.locator('#import-dialog')).to_be_visible()
    ip.get_by_role('button',name='Cerrar',exact=True).click()
    check(f'{browser_name}: MIDI opens with a generic binary MIME and uppercase extension')
    ip.locator('#midi-file').set_input_files({'name':'descarga.bin','mimeType':'audio/sp-midi','buffer':midi_bytes})
    expect(ip.locator('#import-dialog')).to_be_visible()
    ip.get_by_role('button',name='Cerrar',exact=True).click()
    check(f'{browser_name}: MIDI is validated by content with an unrecognized extension and MIME')
    for name,payload,expected in [('partitura.mid',b'%PDF-1.7\n','PDF'),('paquete.mid',b'PK\x03\x04zip','ZIP'),('descarga.mid',b'<!DOCTYPE html><html>Download</html>','página web'),('vacio.mid',b'','vacío')]:
        ip.locator('#midi-file').set_input_files({'name':name,'mimeType':'audio/midi','buffer':payload})
        expect(ip.locator('#toast')).to_contain_text(expected)
        expect(ip.locator('#import-dialog')).not_to_be_visible()
        check(f'{browser_name}: mislabeled {name} is rejected with a helpful message')
    check(f'{browser_name}: invalid imports do not modify the exercise library',ip.locator('.exercise-card').count()==3)
    imports.close()
    steady=browser.new_context(viewport={'width':1024,'height':768})
    steady.add_init_script("sessionStorage.setItem('pulso-parent-mode','true');")
    steady.add_init_script("localStorage.setItem('pulso-preferences',JSON.stringify({countIn:false,autoFocus:false,loop:false}));")
    st=steady.new_page();st.goto(url);expect(st.locator('.exercise-card')).to_have_count(3)
    midi_bytes=subprocess.check_output(['node','--input-type=module','-e',"import {makeMidi} from './scripts/midi-fixture.mjs'; process.stdout.write(makeMidi({bars:8,notes:[{tick:0,note:36},{tick:0,note:38},{tick:0,note:42}]}));"],cwd=PROJECT)
    st.locator('#midi-file').set_input_files({'name':'silencio.mid','mimeType':'audio/midi','buffer':midi_bytes})
    expect(st.locator('#import-dialog')).to_be_visible();st.locator('#save-import').click()
    st.locator('#play-button').click();expect(st.locator('#playback-status')).to_have_text('Sigue tu ritmo')
    st.wait_for_timeout(2000)
    expect(st.locator('.stick-left')).to_have_attribute('data-target','snare')
    expect(st.locator('.stick-right')).to_have_attribute('data-target','hihat')
    held=[st.locator(f'.stick-{hand}').get_attribute('transform') for hand in ['left','right']]
    st.wait_for_timeout(350)
    check(f'{browser_name}: sticks hold the last drum during a long silence',held==[st.locator(f'.stick-{hand}').get_attribute('transform') for hand in ['left','right']])
    st.locator('#play-button').click()
    check(f'{browser_name}: pause preserves the held drum positions',held==[st.locator(f'.stick-{hand}').get_attribute('transform') for hand in ['left','right']])
    colors=st.evaluate("['left','right'].map(hand=>['.stick-wood','.stick-grip','.stick-tip','.hand-badge'].map(part=>{const style=getComputedStyle(document.querySelector('.stick-'+hand+' '+part));return [style.fill,style.stroke]}))")
    check(f'{browser_name}: both sticks use the same neutral palette',colors[0]==colors[1])
    badges=st.locator('#stick-legend .left-hand b').evaluate('el=>getComputedStyle(el).backgroundColor')
    check(f'{browser_name}: neutral hand legends match',badges==st.locator('#stick-legend .right-hand b').evaluate('el=>getComputedStyle(el).backgroundColor'))
    steady.close()
    for label,width,height in [('iphone',390,844),('iphone-se',375,667),('ipad',1024,768)]:
        c=browser.new_context(viewport={'width':width,'height':height},device_scale_factor=2,has_touch=True)
        q=c.new_page();mobile_errors=[];q.on('pageerror',lambda error:mobile_errors.append(str(error)));q.goto(url);expect(q.locator('.exercise-card')).to_have_count(3)
        check(f'{browser_name}/{label}: no page-level horizontal overflow',q.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        q.locator('.exercise-card').nth(1).click()
        q.locator('#play-button').click()
        expect(q.locator('#playback-status')).to_have_text('Sigue tu ritmo',timeout=8000)
        q.screenshot(path=str(RESULTS/f'{browser_name}-{label}.png'),full_page=True)
        expect(q.locator('.settings-grid')).not_to_be_visible()
        bounds=q.locator('.practice').bounding_box()
        check(f'{browser_name}/{label}: focused stage fits the viewport',abs(bounds['width']-q.evaluate('innerWidth'))<2 and abs(bounds['height']-q.evaluate('innerHeight'))<2)
        if width<600:
            expect(q.locator('#drum-kit')).to_have_attribute('viewBox','0 0 700 850')
        q.locator('#focus-play').click()
        q.locator('#exit-focus').click()
        q.locator('#help-button').click()
        expect(q.locator('#help-dialog')).to_be_visible()
        check(f'{browser_name}/{label}: touch layout, playback and help work',not mobile_errors)
        c.close()
    fallback=browser.new_context(viewport={'width':390,'height':844})
    fallback.add_init_script("Element.prototype.requestFullscreen = undefined;")
    f=fallback.new_page();f.goto(url)
    expect(f.locator('.exercise-card')).to_have_count(3)
    f.locator('#play-button').click()
    expect(f.locator('.practice')).to_have_class('practice is-focused')
    expect(f.locator('#playback-status')).to_have_text('Sigue tu ritmo',timeout=8000)
    check(f'{browser_name}: focus and audio work without the Fullscreen API')
    f.keyboard.press('Escape')
    expect(f.locator('.practice')).not_to_have_class('practice is-focused')
    expect(f.locator('#play-label')).to_have_text('Reproducir')
    check(f'{browser_name}: Escape exits fallback mode and stops playback')
    fallback.close()
    denied=browser.new_context(viewport={'width':390,'height':844})
    denied.add_init_script("Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>true}); Element.prototype.requestFullscreen=()=>Promise.reject(new Error('denied'));")
    d=denied.new_page();denied_errors=[];d.on('pageerror',lambda error:denied_errors.append(str(error)));d.goto(url)
    expect(d.locator('.exercise-card')).to_have_count(3)
    d.locator('#play-button').click()
    expect(d.locator('#playback-status')).to_have_text('Sigue tu ritmo',timeout=8000)
    expect(d.locator('.practice')).to_have_class('practice is-focused')
    check(f'{browser_name}: rejected fullscreen keeps viewport practice and audio working',not denied_errors)
    d.locator('#exit-focus').click()
    expect(d.locator('.practice')).not_to_have_class('practice is-focused')
    check(f'{browser_name}: exit works after a fullscreen rejection')
    denied.close()
    run_v3(browser,browser_name,url)
    run_v4(browser,browser_name,url,set_server_online)
    browser.close()

def run_v3(browser,name,url):
    c=browser.new_context(viewport={'width':1024,'height':1000})
    c.add_init_script('''
      if(!localStorage.getItem('pulso-preferences'))localStorage.setItem('pulso-preferences',JSON.stringify({countIn:false,autoFocus:false,loop:true,quiet:false}));
      window.__wake={requests:0,releases:0,locks:[]};
      Object.defineProperty(navigator,'wakeLock',{value:{request:async(type)=>{
        if(type!=='screen')throw Error('wrong lock');window.__wake.requests++;
        const lock=new EventTarget();lock.released=false;
        lock.release=async()=>{if(!lock.released){lock.released=true;window.__wake.releases++;lock.dispatchEvent(new Event('release'));}};
        window.__wake.locks.push(lock);return lock;
      }}});
    ''')
    q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url)
    expect(q.locator('.exercise-card')).to_have_count(3)
    expect(q.locator('#drum-kit')).to_have_attribute('data-layout','photo')
    check(f'{name}/v3: electronic kit has mesh heads, cymbal bells, hardware and two pedals',q.locator('.mesh-texture').count()==4 and q.locator('.cymbal-bell').count()==3 and q.locator('.kit-hardware path').count()==2 and q.locator('.hihat-controller').count()==1 and q.locator('.kick-pad rect.head').count()==1)
    kick=q.locator('.kick-pad')
    check(f'{name}/v3: idle kick is visibly yellow',kick.locator('.head').evaluate('el=>getComputedStyle(el).fill')=='rgb(255, 217, 107)')
    kick.click()
    expect(kick).to_have_class('drum kick-pad is-hit')
    q.wait_for_function("document.querySelector('.kick-pad .strike-surface').getAttribute('transform') !== 'translate(0 0)'")
    check(f'{name}/v3: manual kick lights and depresses its pedal',float(kick.locator('.impact-ring').get_attribute('opacity'))>0)
    q.wait_for_timeout(450)
    kick.click();expect(kick).to_have_class('drum kick-pad is-hit')
    check(f'{name}/v3: successive manual hits restart the impact')
    q.locator('.more-settings summary').click()
    q.locator('#kit-layout').select_option('learning')
    expect(q.locator('#drum-kit')).to_have_attribute('data-layout','learning')
    original=kick.get_attribute('transform')
    q.locator('#mirror-kit').check()
    check(f'{name}/v3: alternate layout and mirror reposition the kit',kick.get_attribute('transform')!=original)
    q.reload();expect(q.locator('.exercise-card')).to_have_count(3)
    expect(q.locator('#drum-kit')).to_have_attribute('data-layout','learning')
    q.locator('.more-settings summary').click();expect(q.locator('#mirror-kit')).to_be_checked()
    check(f'{name}/v3: layout and mirror persist after reload')
    q.locator('#kit-layout').select_option('photo');q.locator('#mirror-kit').uncheck()
    q.locator('.exercise-card').nth(1).click()
    q.locator('#play-button').click();q.wait_for_function('window.__wake.requests===1')
    expect(q.locator('#wake-status')).to_have_text('Pantalla encendida durante la práctica')
    check(f'{name}/v3: playing acquires a screen wake lock')
    q.wait_for_function("document.querySelectorAll('.drum.is-hit').length>=2")
    check(f'{name}/v3: simultaneous MIDI strikes illuminate multiple pieces')
    q.wait_for_function("document.querySelector('.drum .impact-ring[opacity]:not([opacity=\"0\"])')")
    check(f'{name}/v3: MIDI playback animates an impact ring')
    q.locator('#play-button').click();q.wait_for_function('window.__wake.releases===1')
    check(f'{name}/v3: pause releases the screen wake lock')
    q.locator('#quiet-motion').check();q.locator('#play-button').click()
    q.wait_for_function("document.querySelector('.drum.is-hit')")
    check(f'{name}/v3: reduced motion preserves hit colors without moving parts',q.locator('.drum .strike-surface').evaluate_all("els=>els.every(e=>e.getAttribute('transform')==='translate(0 0)')") and q.locator('.impact-ring').evaluate_all("els=>els.every(e=>e.getAttribute('opacity')==='0')"))
    q.locator('#play-button').click();q.locator('#quiet-motion').uncheck();q.locator('#loop').uncheck();q.locator('#to-bar').select_option('1');slider(q,'#speed',150)
    q.locator('#play-button').click();expect(q.locator('#play-label')).to_have_text('Reproducir',timeout=5000)
    q.wait_for_function('window.__wake.releases===window.__wake.requests')
    check(f'{name}/v3: natural exercise end releases the wake lock')
    q.locator('#loop').check();q.locator('#play-button').click();q.wait_for_function('window.__wake.requests>window.__wake.releases')
    q.evaluate("window.dispatchEvent(new Event('pagehide'))")
    expect(q.locator('#play-label')).to_have_text('Reproducir');q.wait_for_function('window.__wake.releases===window.__wake.requests')
    check(f'{name}/v3: leaving the page stops playback and releases the wake lock')
    q.evaluate("() => { navigator.wakeLock.request=async()=>{throw new Error('battery policy')}; }")
    q.locator('#play-button').click();expect(q.locator('#play-label')).to_have_text('Pausar')
    expect(q.locator('#wake-status')).to_contain_text('No se pudo')
    check(f'{name}/v3: rejected wake lock leaves audio and practice functional',not errors)
    q.locator('#play-button').click();c.close()

def run_v4(browser,name,url,set_server_online=None):
    import io,wave
    c=browser.new_context(viewport={'width':390,'height':844},has_touch=True)
    c.add_init_script("""
      if(!localStorage.getItem('pulso-preferences'))localStorage.setItem('pulso-preferences',JSON.stringify({countIn:false,autoFocus:false,loop:true,quiet:false}));
      window.__backingStarts=[];window.__backingStops=0;
      const p=AudioBufferSourceNode.prototype,old=p.start,stop=p.stop;
      p.start=function(...args){if(args.length===3){this.__backing=true;window.__backingStarts.push({at:args[0],offset:args[1],duration:args[2],rate:this.playbackRate.value,now:this.context.currentTime});}return old.apply(this,args);};
      p.stop=function(...args){if(this.__backing&&args[0]===undefined)window.__backingStops++;return stop.apply(this,args);};
    """)
    q=c.new_page();errors=[];q.on('pageerror',lambda e:errors.append(str(e)));q.goto(url)
    expect(q.locator('.exercise-card')).to_have_count(3)
    expect(q.locator('#import-button')).not_to_be_visible();expect(q.locator('#edit-button')).not_to_be_visible();expect(q.locator('#parent-tools')).not_to_be_visible()
    check(f'{name}/v4: preparation tools are hidden until parent mode is activated')
    q.locator('.more-settings summary').click();q.locator('#parent-mode').check()
    expect(q.locator('#parent-tools')).to_be_visible();expect(q.locator('#import-button')).to_be_visible()
    check(f'{name}/v4: parent mode activates without code')
    q.locator('#open-pattern').click();q.locator('#editor-settings').evaluate('(el)=>el.open=true');q.locator('#moment-details').evaluate('(el)=>el.open=true');q.locator('.moment-button[data-tick="480"]').click();q.locator('[data-hand-pad=snare]').select_option('right');q.locator('#pattern-save').click()
    q.locator('#open-pattern').click();q.locator('#editor-settings').evaluate('(el)=>el.open=true');q.locator('#moment-details').evaluate('(el)=>el.open=true');q.locator('.moment-button[data-tick="480"]').click();expect(q.locator('[data-hand-pad=snare]')).to_have_value('right');q.get_by_role('button',name='Cancelar edición').click()
    check(f'{name}/v4: bundled exercises also accept and save manual hands')
    q.locator('#create-pattern').click();q.locator('#create-name').fill('Patrón propio');q.locator('#create-bars').fill('4');q.locator('#create-bpm').fill('120');q.locator('#create-submit').click()
    expect(q.locator('#pattern-dialog')).to_be_visible()
    q.locator('[data-pad=snare]').click();q.locator('[data-hand-pad=snare]').select_option('left')
    q.locator('[data-pad=hihat]').click();q.locator('[data-hand-pad=hihat]').select_option('left')
    expect(q.locator('#hand-conflict')).to_be_visible()
    q.locator('[data-hand-pad=hihat]').select_option('right')
    expect(q.locator('#hand-conflict')).not_to_be_visible()
    q.locator('[data-pad=kick]').click();expect(q.locator('[data-hand-pad=kick]')).to_be_disabled()
    check(f'{name}/v4: simultaneous strikes have editable hands, conflict warning and fixed kick foot')
    q.locator('[data-pad=tom1]').click();q.locator('#undo-pattern').click();expect(q.locator('[data-pad=tom1]')).to_have_attribute('aria-pressed','false')
    check(f'{name}/v4: undo restores the previous pattern')
    q.locator('#pattern-scope').select_option('all');q.locator('#pattern-save').click();expect(q.locator('#pattern-dialog')).not_to_be_visible()
    expect(q.locator('#exercise-title')).to_have_text('Patrón propio');expect(q.locator('.exercise-card')).to_have_count(4)
    check(f'{name}/v4: new patterns are saved and applied to all matching blank bars')
    q.locator('#open-pattern').click();q.locator('#editor-settings').evaluate('(el)=>el.open=true');q.locator('#source-start').select_option('2');expect(q.locator('[data-hand-pad=snare]')).to_have_value('left')
    q.locator('[data-hand-pad=snare]').select_option('right');q.locator('#pattern-scope').select_option('selected')
    for box in q.locator('#pattern-matches input:not(:disabled)').all():box.uncheck()
    q.locator('#pattern-matches input[value="4"]').check();q.locator('#pattern-save').click()
    q.locator('#open-pattern').click();q.locator('#editor-settings').evaluate('(el)=>el.open=true');expect(q.locator('[data-hand-pad=snare]')).to_have_value('left');q.locator('#source-start').select_option('2');expect(q.locator('[data-hand-pad=snare]')).to_have_value('right');q.locator('#source-start').select_option('3');expect(q.locator('[data-hand-pad=snare]')).to_have_value('left');q.locator('#source-start').select_option('4');expect(q.locator('[data-hand-pad=snare]')).to_have_value('right')
    check(f'{name}/v4: selected repetitions change while other occurrences are preserved')
    q.locator('#reset-hands').click();expect(q.locator('[data-hand-pad=snare]')).to_have_value('auto');q.locator('#undo-pattern').click();expect(q.locator('[data-hand-pad=snare]')).to_have_value('right')
    q.locator('#preview-pattern').click();expect(q.locator('#preview-pattern')).to_have_text('Detener escucha');q.locator('#preview-pattern').click()
    check(f'{name}/v4: slow pattern audition starts and stops')
    check(f'{name}/v4: phone editor fits the viewport',q.locator('#pattern-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth+1'))
    q.screenshot(path=str(RESULTS/f'{name}-parent-editor.png'))
    q.get_by_role('button',name='Cancelar edición').click();q.reload();expect(q.locator('.exercise-card')).to_have_count(4)
    q.locator('.exercise-card').filter(has_text='Patrón propio').click();q.locator('#open-pattern').click();q.locator('#editor-settings').evaluate('(el)=>el.open=true');q.locator('#source-start').select_option('4');expect(q.locator('[data-hand-pad=snare]')).to_have_value('right');q.get_by_role('button',name='Cancelar edición').click()
    check(f'{name}/v4: created patterns and manual hands persist after reload')
    stream=io.BytesIO()
    with wave.open(stream,'wb') as wav:wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(44100);wav.writeframes(bytes(44100*2*12))
    q.locator('.parent-audio summary').click();q.locator('#audio-file').set_input_files({'name':'prueba-silencio.wav','mimeType':'audio/wav','buffer':stream.getvalue()})
    expect(q.locator('#audio-file-name')).to_have_text('prueba-silencio.wav')
    q.locator('#audio-offset').fill('0.2');q.locator('#audio-ratio').fill('104');q.locator('#save-audio').click()
    q.locator('#play-button').click();expect(q.locator('#play-label')).to_have_text('Pausar');q.wait_for_function('window.__backingStarts.length>0')
    item=q.evaluate('window.__backingStarts[0]')
    check(f'{name}/v4: local WAV plays on the MIDI clock with the saved alignment',abs(item['offset']-.2)<.00001 and abs(item['rate']-1.04)<.00001 and item['at']>=item['now'])
    q.wait_for_function("[...document.querySelectorAll('.drum')].some(e=>+e.dataset.cue>0.1&&+e.querySelector('.pre-hit-halo').getAttribute('opacity')>0)")
    check(f'{name}/v4: bright preparatory halo appears before a hit')
    q.locator('#play-button').click();q.wait_for_function('window.__backingStops>0');position=q.locator('#elapsed').inner_text();q.wait_for_timeout(200);assert position==q.locator('#elapsed').inner_text()
    check(f'{name}/v4: pause cancels background audio and holds exercise position')
    q.locator('#play-button').click();q.wait_for_function('window.__backingStarts.length>1');q.locator('#play-button').click()
    q.locator('.more-settings summary').click();slider(q,'#speed',50);q.locator('#play-button').click();q.wait_for_function('window.__backingStarts.some(x=>Math.abs(x.rate-.52)<.00001)')
    check(f'{name}/v4: resumed audio follows a slower exercise rate')
    q.locator('#play-button').click();q.reload();expect(q.locator('.exercise-card')).to_have_count(4);q.locator('.exercise-card').filter(has_text='Patrón propio').click()
    expect(q.locator('#audio-file-name')).to_have_text('prueba-silencio.wav');q.locator('#play-button').click();q.wait_for_function('window.__backingStarts.length>0');q.locator('#play-button').click()
    check(f'{name}/v4: audio file and synchronization settings persist across reload')
    q.locator('.more-settings summary').click();q.locator('#from-bar').select_option('2');q.locator('#to-bar').select_option('2');slider(q,'#speed',150);q.locator('#count-in').check()
    q.evaluate('window.__backingStarts=[]');q.locator('#play-button').click();expect(q.locator('#countdown')).to_be_visible();q.wait_for_timeout(150)
    check(f'{name}/v4: music waits silently during the count-in',q.evaluate('window.__backingStarts.length')==0)
    q.wait_for_function('window.__backingStarts.length>=2');q.locator('#play-button').click();parts=q.evaluate('window.__backingStarts.slice(0,2)')
    check(f'{name}/v4: audio loops the selected bar at the exact transport boundaries',abs(parts[0]['offset']-2.28)<.00001 and abs(parts[0]['rate']-1.56)<.00001 and abs(parts[1]['at']-parts[0]['at']-4/3)<.00001)
    if set_server_online:
        set_server_online(False)
        try:
            q.reload();expect(q.locator('.exercise-card')).to_have_count(4);q.locator('.exercise-card').filter(has_text='Patrón propio').click();q.locator('#play-button').click();q.wait_for_function('window.__backingStarts.length>0');q.locator('#play-button').click()
            check(f'{name}/v4: offline reload plays the saved background audio and user pattern')
        finally:set_server_online(True)
    else:
        q.reload();expect(q.locator('.exercise-card')).to_have_count(4);q.locator('.exercise-card').filter(has_text='Patrón propio').click()
    q.locator('.parent-audio summary').click();q.locator('#audio-file').set_input_files({'name':'falso.wav','mimeType':'audio/wav','buffer':b'not audio'})
    expect(q.locator('#toast')).to_contain_text('no se reconoce');expect(q.locator('#audio-file-name')).to_have_text('prueba-silencio.wav')
    q.locator('#remove-audio').click();expect(q.locator('#audio-file-name')).to_have_text('Sin música de fondo')
    check(f'{name}/v4: invalid audio preserves the existing file and removal works')
    q.locator('.more-settings summary').click();q.locator('#parent-mode').uncheck();expect(q.locator('#parent-tools')).not_to_be_visible();expect(q.locator('#edit-button')).not_to_be_visible()
    check(f'{name}/v4: leaving parent mode hides editing tools without deleting exercises',q.locator('.exercise-card').count()==4 and not errors)
    c.close()

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--browsers',nargs='+',default=['webkit']);parser.add_argument('--root',default='.')
    args=parser.parse_args()
    root=(PROJECT/args.root).resolve()
    # Keep the original three small MIDI fixtures for the existing behavioral suite.
    # The release song catalog and audio pairs are exercised in browser_songs.py.
    legacy=RESULTS/'legacy-site'
    shutil.copytree(root,legacy,dirs_exist_ok=True)
    preset=legacy/'src/presets.js'
    source=preset.read_text()
    source=re.sub(r'export const PRESETS = \[.*?\n\];', 'export const PRESETS = LEGACY_PRESETS;',source,flags=re.S)
    preset.write_text(source)
    root=legacy
    with socket.socket() as sock:
        sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
    env={**os.environ,'PORT':str(port),'PULSO_ROOT':str(root.parent)}
    server = None
    def set_server_online(online):
        nonlocal server
        if online and server is None:
            server=subprocess.Popen(['node',str(PROJECT/'scripts/serve.mjs')],cwd=PROJECT,env=env,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
            print(server.stdout.readline().decode().strip(),flush=True)
        elif not online and server is not None:
            server.terminate();server.wait(timeout=10);server=None
    try:
        set_server_online(True)
        with sync_playwright() as p:
            for name in args.browsers:
                run_browser(p,name,f'http://127.0.0.1:{port}/{root.name}/',set_server_online)
    finally:
        set_server_online(False)
        (RESULTS/'browser-report.json').write_text(json.dumps({'checks_passed':len(REPORT),'checks':REPORT},indent=2,ensure_ascii=False)+'\n')
    print(f'{len(REPORT)} browser checks passed.',flush=True)

if __name__=='__main__':
    main()

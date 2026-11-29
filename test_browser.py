from playwright.sync_api import sync_playwright
from pathlib import Path
import subprocess,sys,time,os
root=Path(__file__).parent
p=subprocess.Popen([sys.executable,str(root/'server.py')],env={**os.environ,'PORT':'8765'},stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 time.sleep(.5)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox']);page=browser.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto((root/'index.html').as_uri());page.get_by_text('3,000',exact=True).first.wait_for();page.screenshot(path=str(root/'dashboard.png'),full_page=True)
  page.get_by_role('button',name='Campaigns',exact=True).click();row=page.locator('tr').filter(has_text='Organic search');assert 'Stop' in row.inner_text();row.get_by_role('button',name='Edit').click();page.locator('input[name=regs]').fill('55');page.get_by_role('button',name='Save',exact=True).click();assert 'Scale' in page.locator('tr').filter(has_text='Organic search').inner_text()
  page.reload();page.get_by_role('button',name='Campaigns',exact=True).click();assert '55/50' in page.locator('tr').filter(has_text='Organic search').inner_text()
  page.get_by_role('button',name='Growth analyst').click();page.locator('#question').fill('Create task for Organic Search');page.get_by_role('button',name='Ask analyst').click();page.get_by_role('button',name='Confirm and save task').click();page.get_by_role('button',name='Tasks',exact=True).click();assert 'Scale Organic search' in page.locator('#view').inner_text();page.reload();page.get_by_role('button',name='Tasks',exact=True).click();assert 'Scale Organic search' in page.locator('#view').inner_text();page.get_by_role('button',name='2025 baseline').click();assert '2,050' in page.locator('#view').inner_text();assert not errors, errors
  print('PASS: browser overview, campaign edit, live decision recalculation, persistence across reload, analyst-confirmed task, historical dashboard; no page errors.');browser.close()
finally:p.terminate();p.wait()

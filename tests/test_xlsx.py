import os,shutil,base64,io
from pathlib import Path
from openpyxl import Workbook,load_workbook
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'public'
w=Workbook();s=w.active;s.title='Liste';s.append(['Société','Référent','Montant']);s.append(['ENTREPRISE DEMO','Alex',2500]);s.append(['DUPLICAT DEMO','Sam',600]);bio=io.BytesIO();w.save(bio)
with sync_playwright() as p:
 b=p.chromium.launch(headless=True,executable_path=shutil.which('chromium'),args=['--no-sandbox']);page=b.new_page()
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content('<html><body></body></html>')
 page.add_script_tag(content=(root/'xlsx-lite.js').read_text())
 parsed=page.evaluate('''async (b64)=>{const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0));return await window.CRM_XLSX.read(bytes.buffer)}''',base64.b64encode(bio.getvalue()).decode())
 print('Parsed headers:',parsed[0]['header']);print('Parsed data:',parsed[0]['rows'])
 assert parsed[0]['rows'][0]==['ENTREPRISE DEMO','Alex','2500'], parsed
 encoded=page.evaluate('''async ()=>{const blob=CRM_XLSX.write([{name:'Reporting',rows:[['Prospect','Montant'],['DEMO PROSPECT',1200]]},{name:'Projets',rows:[['Projet'],['DEMO']]}]); const arr=new Uint8Array(await blob.arrayBuffer());let s='';arr.forEach(x=>s+=String.fromCharCode(x));return btoa(s)}''')
 imported=load_workbook(io.BytesIO(base64.b64decode(encoded)))
 assert imported.sheetnames==['Reporting','Projets'], imported.sheetnames
 assert imported['Reporting']['B2'].value==1200
 assert imported['Projets']['A2'].value=='DEMO'
 assert not errors,errors
 b.close()
print('PASS: XLSX imported from openpyxl file + XLSX generated and reopened in openpyxl')

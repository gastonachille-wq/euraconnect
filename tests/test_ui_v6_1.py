from pathlib import Path
import os, shutil
from playwright.sync_api import sync_playwright
import json, re
root=Path(__file__).resolve().parents[1]/'public'
html=(root/'index.html').read_text()
html=re.sub(r'<script\b[^>]*\bsrc\s*=.*?</script>','',html,flags=re.I|re.S)
html=re.sub(r'<link\s+[^>]*>','',html,flags=re.I)
html=html.replace('<head>','<head><base href="https://fake.crm.test/">',1)
uid='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';pid='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';aid='cccccccc-cccc-4ccc-cccc-cccccccccccc';prid='dddddddd-dddd-4ddd-dddd-dddddddddddd'
rows={
 'prospects':[{'id':uid,'nom_sponsor':'TEST Prospective Santé','statut':'2. À recontacter','date_maj':'2026-09-01','montant':15000,'referent':'Test','projet_cible':'Projet Démo','odj':'','commentaire':'Tester la recherche'}],
 'projets':[{'id':prid,'nom_projet':'Projet Démo','actif':True,'referent':'Test','priorite':'Haute'}],
 'sourcing':[], 'prospect_projets':[],
 'partenariats':[{'id':pid,'source_key':'test-sample','partenaire':'Partenaire Exemple','statut_convention':'active','date_fin':'2026-12-10','referent_interne':'Test'}],
 'engagements_partenariat':[],
 'actions_pilotage_partenariat':[{'id':aid,'source_key':'test-action','partenariat_id':pid,'titre':'Relancer la convention','echeance':'2026-10-20','statut':'a_faire','priorite':'haute','progression':0,'responsable':'Test'}],
 'realisations_engagement_partenariat':[],'referentiel_services_partenariats':[],
 'organisations':[], 'contacts_relation':[], 'rendez_vous':[], 'rdv_contacts':[]}
errors=[]
with sync_playwright() as p:
 browser=p.chromium.launch(headless=True,executable_path=os.environ.get('CRM_TEST_CHROMIUM') or shutil.which('chromium'),args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1366,'height':900})
 page.on('pageerror',lambda e:errors.append(str(e)))
 page.set_content(html,wait_until='domcontentloaded')
 page.add_style_tag(content=(root/'styles.css').read_text())
 page.add_style_tag(content=(root/'v6-1.css').read_text())
 page.evaluate('''({data,config})=>{
 window.__mock={rows:data,writes:[]};
 const store=new Map(); const storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k),clear:()=>store.clear(),key:i=>[...store.keys()][i]??null,get length(){return store.size}};
 Object.defineProperty(window,'localStorage',{configurable:true,value:storage});
 Object.defineProperty(window,'sessionStorage',{configurable:true,value:storage});
 const json=(x,status=200)=>Promise.resolve(new Response(JSON.stringify(x),{status,headers:{'Content-Type':'application/json'}}));
 window.fetch=async (resource,options={})=>{
  const u=new URL(String(resource),'https://fake.crm.test/'),p=u.pathname,method=String(options.method||'GET').toUpperCase();
  if(p==='/config.json')return json(config);
  if(p.startsWith('/auth/v1/token'))return json({access_token:'test-access',refresh_token:'test-refresh',expires_at:1999999999,user:{id:'eeeeeeee-eeee-4eee-eeee-eeeeeeeeeeee',email:'tester@exemple.fr'}});
  if(p==='/auth/v1/user')return json({id:'eeeeeeee-eeee-4eee-eeee-eeeeeeeeeeee',email:'tester@exemple.fr'});
  if(p.startsWith('/rest/v1/')){
    const table=p.slice('/rest/v1/'.length),arr=window.__mock.rows[table]||[];
    if(method==='GET')return json(arr);
    if(method==='PATCH'){
      const id=u.searchParams.get('id')?.slice(3);
      const row=arr.find(r=>String(r.id)===id);
      if(!row)return json([]);
      const values=JSON.parse(String(options.body||'{}'));Object.assign(row,values);
      window.__mock.writes.push({table,method,id,values});return json([row]);
    }
    if(method==='POST'){const values=JSON.parse(String(options.body||'{}'));const row={id:'new-id',...values};arr.push(row);window.__mock.writes.push({table,method,values});return json([row],201);}
    if(method==='DELETE')return json([{}]);
  }
  if(p.startsWith('/templates/'))return Promise.resolve(new Response('template',{status:200}));
  return json({},404)
 };
}''', {'data':rows,'config':json.loads((root/'config.json').read_text())})
 # Inject in same order as actual html. Script executed synchronously.
 for name in ['ui_config.js','cloudflare-bridge.js','app.js','xlsx-lite.js','v6.js','v6-excel.js','v6-touch.js','v6-1.js','v6-1-excel.js']:
  page.add_script_tag(content=(root/name).read_text())
 page.locator('#loginEmail').fill('tester@exemple.fr')
 page.locator('#loginPassword').fill('TestPassword')
 page.locator('#loginBtn').click()
 page.wait_for_timeout(600)
 page.locator('#v6SearchOpen').click()
 page.locator('#v6SearchQ').fill('Sante')
 assert page.locator('[data-v6-result]').count()==1
 page.keyboard.press('Enter')
 assert 'open' in page.locator('#drawer').get_attribute('class')
 assert page.locator('#drawerTitle').inner_text()=='TEST Prospective Santé'
 page.locator('#drawerClose').click()
 page.locator('#v6AccountBtn').click()
 page.locator('[data-account="admin"]').click()
 assert page.locator('#sec-admin').get_attribute('class').endswith('active')
 from openpyxl import Workbook
 from io import BytesIO
 workbook=Workbook();sheet=workbook.active;sheet.title='Prospects'
 sheet.append(['Entreprise','Référent','Montant']);sheet.append(['TEST Prospective Santé','Test',15000]);sheet.append(['Entreprise NEW','Sam',1200]);sheet.append(['Entreprise NEW','Sam',1200])
 bio=BytesIO();workbook.save(bio)
 page.locator('#excelFile').set_input_files({'name':'test.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':bio.getvalue()})
 page.wait_for_timeout(300)
 assert page.locator('#v6ImportMap [data-map="nom_sponsor"]').count()==1
 assert '1\nà créer' in page.locator('#v6ImportEstimate').inner_text(),page.locator('#v6ImportEstimate').inner_text()
 assert '2\ndoublons ignorés' in page.locator('#v6ImportEstimate').inner_text(),page.locator('#v6ImportEstimate').inner_text()
 page.locator('#v6ImportConfirm').click()
 page.locator('#modalOk').click()
 page.wait_for_timeout(250)
 assert page.evaluate("window.__mock.rows.prospects.some(x=>x.nom_sponsor==='Entreprise NEW')")
 page.locator('#exportXlsxBtn').click()
 page.wait_for_timeout(50)
 assert 'export' not in (' '.join(errors)).lower(),errors
 page.locator('#v6AccountBtn').click()
 page.locator('[data-account="admin"]').click()
 page.screenshot(path=str(Path(__file__).parent/'excel_preview.png'))
 # Régression V6.1 : ODJ non vide et sans colonnes vides, changement d'intervenant en base.
 page.evaluate("DATA.prospects[0].odj='AL'; DATA.projects[0].odj='COLLEGUE LIBRE'; renderAll(); showSection('odj')")
 assert page.locator('.v61-odj-group').count()==2,page.locator('#odjView').inner_text()
 assert 'COLLEGUE LIBRE' in page.locator('#odjView').inner_text()
 # Choisir une personne déjà disponible, et vérifier un PATCH Supabase.
 dropdown=page.locator('[data-v61-speaker="prospects"]').first
 dropdown.select_option('COLLEGUE LIBRE')
 page.wait_for_timeout(100)
 assert page.evaluate("window.__mock.rows.prospects[0].odj")=='COLLEGUE LIBRE'
 assert any(w['table']=='prospects' and w['values'].get('odj')=='COLLEGUE LIBRE' for w in page.evaluate('window.__mock.writes'))
 # Plus aucun sujet -> ni carte ni bloc ODJ ; pas de KPI ODJ vide.
 page.evaluate("DATA.prospects[0].odj=''; DATA.projects[0].odj=''; renderAll()")
 assert page.locator('.v61-odj-group').count()==0
 assert page.locator('#kODJ').evaluate('n=>n.parentElement.hidden')
 # Console de sélection des exports et remplacement conditionné à une feuille.
 page.evaluate("showSection('admin')")
 assert page.locator('#v61ExportScopes input').count()>=6
 # Réel XLSX produit par le contrôle : colonnes fixes + onglet ODJ vide absent.
 page.locator('#v61ExportScopes input').evaluate_all('els=>els.forEach(x=>x.checked=false)')
 page.locator('[data-v61-export="prospects"]').check()
 page.locator('[data-v61-export="odj"]').check()
 with page.expect_download() as download_event:
  page.locator('#v61ExportGo').click()
 download=download_event.value
 temp=Path(__file__).parent/'v61_export_qa.xlsx';download.save_as(temp)
 exported=__import__('openpyxl').load_workbook(temp,read_only=True)
 assert exported.sheetnames==['Prospects'],exported.sheetnames
 assert exported['Prospects']['A1'].value=='Nom du prospect'
 assert exported['Prospects']['G1'].value=='Intervenant ODJ'
 assert page.locator('#v61ResetTemplate').count()==1
 from openpyxl import Workbook
 from io import BytesIO
 backup_book=Workbook();ws=backup_book.active;ws.title='Prospects'
 ws.append(['Nom du prospect','Statut','Référent','Montant (€)','Commentaire','Date MAJ','Intervenant ODJ','Projet cible'])
 ws.append(['Entreprise V6.1','1. Prise de contact','Equipe',4500,'Nouvelle ligne','2026-10-22','Aurelie','Projet Démo'])
 bio=BytesIO();backup_book.save(bio)
 page.locator('#v61ResetFile').set_input_files({'name':'remplacement.xlsx','mimeType':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','buffer':bio.getvalue()})
 page.wait_for_timeout(200)
 assert page.locator('#v61ResetProceed').is_enabled(),page.locator('#v61ResetPreview').inner_text()
 # Le remplacement ne s'exécute pas au seul téléversement.
 assert not any(w['table']=='crm_excel_reset' for w in page.evaluate('window.__mock.writes'))
 # Emplacements larges et couleurs de cluster.
 assert page.locator('img.v61-logo').count()==1
 maxwidth=page.evaluate('getComputedStyle(document.querySelector(".wrap")).maxWidth')
 assert maxwidth=='none',maxwidth
 page.evaluate("showSection('dashboard'); renderAll()")
 page.screenshot(path=str(Path(__file__).parent/'cockpit_v6_1_desktop.png'),full_page=True)
 page.set_viewport_size({'width':390,'height':844})
 page.wait_for_timeout(70)
 page.screenshot(path=str(Path(__file__).parent/'cockpit_v6_1_mobile.png'),full_page=True)
 assert not errors,errors
 print('PASS V6.1: ODJ intervenants libres, modification Supabase simulée, cellules vides masquées, Excel preview, exports sélectionnables, responsive, aucune exception')
 #
 print('PASS V6: global search, account navigation, Excel preview, duplicate detection, Excel import to mocked Supabase, XLSX export')
 browser.close()

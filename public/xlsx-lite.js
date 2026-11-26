/* EURASANTÉ CRM V6 — lecteur/exporteur XLSX local, sans requête CDN.
   Supporte les classeurs XLSX standards (ZIP, sharedStrings, inlineStr, numeric),
   feuilles de données simples. Ne calcule pas les formules. */
(() => {
 'use strict';
 const utf8=new TextEncoder(), decoder=new TextDecoder();
 const dv=(buf)=>new DataView(buf.buffer,buf.byteOffset,buf.byteLength);
 const xmlEsc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
 const u16=(v,n)=>v.getUint16(n,true),u32=(v,n)=>v.getUint32(n,true);
 async function zipRead(buffer){
  const bytes=new Uint8Array(buffer),v=dv(bytes);let end=-1;
  for(let n=bytes.length-22;n>=Math.max(0,bytes.length-65557);n--)if(u32(v,n)===0x06054b50){end=n;break}
  if(end<0)throw Error('Ce fichier n’est pas une archive XLSX valide.');
  const count=u16(v,end+10),offset=u32(v,end+16),entries=new Map();let pos=offset;
  if(count>2000||bytes.length>50_000_000)throw Error('Classeur trop volumineux pour un import dans le navigateur.');
  for(let i=0;i<count;i++){
   if(u32(v,pos)!==0x02014b50)throw Error('Répertoire ZIP invalide.');
   const method=u16(v,pos+10),csize=u32(v,pos+20),nlen=u16(v,pos+28),elen=u16(v,pos+30),clen=u16(v,pos+32),local=u32(v,pos+42);
   const name=decoder.decode(bytes.slice(pos+46,pos+46+nlen));
   if(name.startsWith('xl/')||name==='[Content_Types].xml')entries.set(name,{local,method,csize});
   pos+=46+nlen+elen+clen;
  }
  async function read(name){const e=entries.get(name);if(!e)return null;const l=e.local;if(u32(v,l)!==0x04034b50)throw Error('En-tête ZIP invalide.');
   const start=l+30+u16(v,l+26)+u16(v,l+28),compressed=bytes.slice(start,start+e.csize);
   if(e.method===0)return decoder.decode(compressed);
   if(e.method!==8)throw Error('Méthode de compression ZIP non prise en charge.');
   if(typeof DecompressionStream==='undefined')throw Error('Ce navigateur ne permet pas la décompression XLSX locale. Utiliser Chrome ou Edge récent.');
   const stream=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
   const out=new Uint8Array(await new Response(stream).arrayBuffer());
   if(out.length>30_000_000)throw Error('Classeur XLSX décompressé trop volumineux.');return decoder.decode(out);
  }
  return {read,names:[...entries.keys()]};
 }
 const xml=x=>{const dom=new DOMParser().parseFromString(x||'','application/xml');if(dom.querySelector('parsererror'))throw Error('Structure XML XLSX illisible.');return dom};
 function colNo(s){let v=0;for(const c of s.toUpperCase())v=v*26+c.charCodeAt(0)-64;return v-1}
 function parseSheet(doc,strings){const out=[];for(const r of doc.querySelectorAll('sheetData > row')){
   const row=[];for(const c of r.querySelectorAll('c')){const name=c.getAttribute('r')||'',index=colNo(name.replace(/\d/g,''));if(index<0||index>500)continue;const t=c.getAttribute('t'),v=c.querySelector('v')?.textContent??'';row[index]=t==='s'?strings[Number(v)]||'':t==='inlineStr'?[...c.querySelectorAll('is t')].map(x=>x.textContent||'').join(''):t==='b'?(v==='1'?'Oui':'Non'):v;}
   out.push(Array.from({length:Math.min(150,row.length)},(_,i)=>row[i]||''));if(out.length>30000)throw Error('Plus de 30 000 lignes : fractionnez le classeur.');}
  return out;
 }
 async function parse(arrayBuffer){const z=await zipRead(arrayBuffer);const wbXml=await z.read('xl/workbook.xml');if(!wbXml)throw Error('xl/workbook.xml introuvable.');
   const stringsXml=await z.read('xl/sharedStrings.xml');const strings=stringsXml?[...xml(stringsXml).querySelectorAll('sst > si')].map(x=>[...x.querySelectorAll('t')].map(z=>z.textContent).join('')):[];
   const relXml=await z.read('xl/_rels/workbook.xml.rels');const rels=new Map(relXml?[...xml(relXml).querySelectorAll('Relationship')].map(x=>[x.getAttribute('Id'),x.getAttribute('Target')]):[]);
   const names=z.names.filter(x=>/^xl\/worksheets\/sheet\d+\.xml$/i.test(x)).sort();const result=[];
   for(const [i,sh] of [...xml(wbXml).querySelectorAll('sheets > sheet')].entries()){
    if(i>=15)break;
    const rid=sh.getAttribute('r:id')||sh.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'),target=rels.get(rid)||'';
    let filename=target.startsWith('/')?target.slice(1):target.startsWith('xl/')?target:'xl/'+target.replace(/^\.\//,'');
    if(filename.includes('..'))filename='xl/worksheets/'+target.split('/').pop();if(!z.names.includes(filename))filename=names[i];
    const sx=await z.read(filename);if(!sx)continue;
    const grid=parseSheet(xml(sx),strings),header=grid[0]||[];
    result.push({name:sh.getAttribute('name')||`Feuille ${i+1}`,header,rows:grid.slice(1),grid});
   }
   if(!result.length)throw Error('Aucune feuille de calcul accessible dans le XLSX.');return result;
 }
 const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 const crc32=bytes=>{let c=0xffffffff;for(const n of bytes)c=crcTable[(c^n)&255]^(c>>>8);return(c^0xffffffff)>>>0};
 function join(arr){const length=arr.reduce((a,b)=>a+b.length,0),bytes=new Uint8Array(length);let p=0;for(const b of arr){bytes.set(b,p);p+=b.length}return bytes}
 function zipWrite(files){let off=0;const bodies=[],central=[];for(const [name,value] of files){
    const n=utf8.encode(name),b=utf8.encode(value),crc=crc32(b),local=new Uint8Array(30+n.length),h=dv(local);
    h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x0800,true);h.setUint32(14,crc,true);h.setUint32(18,b.length,true);h.setUint32(22,b.length,true);h.setUint16(26,n.length,true);local.set(n,30);
    const cen=new Uint8Array(46+n.length),c=dv(cen);c.setUint32(0,0x02014b50,true);c.setUint16(4,20,true);c.setUint16(6,20,true);c.setUint16(8,0x0800,true);c.setUint32(16,crc,true);c.setUint32(20,b.length,true);c.setUint32(24,b.length,true);c.setUint16(28,n.length,true);c.setUint32(42,off,true);cen.set(n,46);
    bodies.push(local,b);central.push(cen);off+=local.length+b.length;
   }
   const cbytes=join(central),end=new Uint8Array(22),v=dv(end);v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);v.setUint32(12,cbytes.length,true);v.setUint32(16,off,true);
   return new Blob([...bodies,cbytes,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 }
 function excelCol(i){let s='';for(let n=i+1;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s}
 const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
 function sheetXml(grid){let sheet=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${NS}"><sheetData>`;
  grid.forEach((row,r)=>{sheet+=`<row r="${r+1}">`;row.forEach((val,c)=>{if(val==null||val==='')return;const cell=`${excelCol(c)}${r+1}`;if(typeof val==='number'&&Number.isFinite(val))sheet+=`<c r="${cell}"><v>${val}</v></c>`;else sheet+=`<c r="${cell}" t="inlineStr"><is><t xml:space="preserve">${xmlEsc(val)}</t></is></c>`});sheet+='</row>'});sheet+='</sheetData></worksheet>';return sheet}
 function write(sheets){const files=[];const contentTypes=['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">','<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>','<Default Extension="xml" ContentType="application/xml"/>','<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'];
  const entries=sheets.filter(s=>Array.isArray(s.rows)).slice(0,15);
  entries.forEach((s,i)=>{const fn=`xl/worksheets/sheet${i+1}.xml`;files.push([fn,sheetXml(s.rows)]);contentTypes.push(`<Override PartName="/${fn}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)});
  contentTypes.push('</Types>');files.push(['[Content_Types].xml',contentTypes.join('')]);
  files.push(['_rels/.rels','<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>']);
  const relationships=entries.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('');
  files.push(['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${relationships}</Relationships>`]);
  const tabs=entries.map((s,i)=>`<sheet name="${xmlEsc((s.name||'Onglet').slice(0,31))}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('');
  files.push(['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${NS}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${tabs}</sheets></workbook>`]);
  return zipWrite(files);
 }
 window.CRM_XLSX={read:parse,write};
})();

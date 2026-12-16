// Scheduled publisher. Source location and credentials are never bundled.
// Only the approved catalogue is emitted. This is not loaded by the shop.
(async function refresh(api, source, mode='check'){
 const repo='kentleefc/trendmart', branch='main', path='inventory.json'
 const program={"andy-lau":["2026-12-18","2026-12-19","2026-12-20","2026-12-21","2026-12-23","2026-12-24","2026-12-25","2026-12-26","2026-12-28","2026-12-29","2026-12-30","2026-12-31","2027-01-02","2027-01-03","2027-01-04","2027-01-05","2027-01-07","2027-01-08","2027-01-09","2027-01-10"],"bts":["2027-03-04","2027-03-06","2027-03-07"],"joey-yung":["2027-01-18","2027-01-19","2027-01-20","2027-01-22","2027-01-23","2027-01-24"],"hins-cheung":["2026-12-24","2026-12-25","2026-12-26","2026-12-27","2026-12-31","2027-01-01","2027-01-02","2027-01-03","2027-01-09","2027-01-10"],"mirror":["2026-12-17","2026-12-18","2026-12-19","2026-12-20","2026-12-21","2026-12-23","2026-12-24","2026-12-25","2026-12-26"],"twins":["2026-12-18","2026-12-19","2026-12-20","2026-12-21","2026-12-22","2026-12-23"],"jason-zhang":["2026-12-20"],"aaron-kwok":["2026-12-31","2027-01-01"],"babymonster":["2027-01-08","2027-01-09","2027-01-10"],"young-k":["2027-01-15"],"boynextdoor":["2027-01-16","2027-01-17"],"gareth-t":["2027-01-20","2027-01-21","2027-01-22","2027-01-23"],"yoasobi":["2027-01-21","2027-01-22"],"katseye":["2027-02-01"],"nick-cheung":["2027-02-06","2027-02-07","2027-02-08","2027-02-09","2027-02-10"],"bruno-mars":["2027-05-07","2027-05-08","2027-05-11","2027-05-12"],"sammi-cheng":["2027-05-28","2027-05-29","2027-05-30"],"eason-chan":["2026-12-17","2026-12-19","2026-12-20","2026-12-23","2026-12-24","2026-12-26","2026-12-27","2027-01-06","2027-01-07","2027-01-09","2027-01-10","2027-01-23","2027-01-24","2027-01-27","2027-01-28","2027-01-30","2027-01-31","2027-02-12","2027-02-13","2027-02-16","2027-02-17","2027-02-19","2027-02-20"],"lang-lang":["2027-01-13"],"yo-yo-ma":["2027-01-25"],"lam-yeh":["2027-02-20","2027-02-21","2027-02-25","2027-02-26"],"linda-chung":["2027-03-06"],"nexz":["2027-02-14"],"jxj":["2027-02-20","2027-02-21"]}
 const project=(rows,program)=>{
 const lookup={'張杰':'jason-zhang',twins:'twins','郎朗':'lang-lang','馬友友':'yo-yo-ma','young-k':'young-k','張家輝':'nick-cheung','林子祥葉蒨文':'lam-yeh','鍾嘉欣':'linda-chung','bts防彈少年團':'bts','boynextdoor':'boynextdoor',babymonster:'babymonster',burnomars:'bruno-mars',brunomars:'bruno-mars',sammi:'sammi-cheng',mirror:'mirror','郭富城':'aaron-kwok','劉德華':'andy-lau','陳奕迅':'eason-chan','湯令山':'gareth-t',yoasobi:'yoasobi',katseye:'katseye','容祖兒':'joey-yung',nexz:'nexz',jxj:'jxj'}
 const clean=x=>String(x??'').normalize('NFKC').trim()
 const forbidden=/配單|已售|預留|留起|已留|hold|待核|售罄|售完|賣晒|賣哂|沽清|sold|訂走|未定|視阻|遮擋|待定|推算|RV|視線|受阻|暫停|不賣|已出|作廢|已賣|非賣|核實|取消|勿放|缺貨|估算|待查|已訂|鎖定/i
 function area(raw){
  let key=raw.split('(')[0].trim().toUpperCase()
  if(key==='BALCONY')return key; if(/^STAL ?[12]$/.test(key))return key.replace(' ','')
  if(/^(GALLERY高座|GALLERY|STALLS堂座|STALLS內場|CIRCLE樓座|CIRCLE)$/.test(key))return key.replace(/[一-龥]/g,'')
  if(/^(ZONE [125]|搖滾區|5樓看台)$/.test(key))return key
  key=key.replace(/區(?:-|V?VIP| 近外?過道)?$/,'')
  if(!/^(?:[A-D]|[A-DS]?[1-9]\d{0,2})(?:[/-](?:[A-D]|[A-DS]?[1-9]\d{0,2}))*$/.test(key))return
  if(key.split('/').some(p=>p.includes('-')&&!(Number(p.split('-')[0])<Number(p.split('-')[1]))))return
  return [...new Set(key.split('/'))].join('/')
 }
 const output={},unresolved=new Set(),missing=new Set(),qualified=new Set()
 let unknown=0,id,day,zone,sourceCount=0,continuations=0,units=0,excluded=0
 const audit=[]
 for(const [i,raw] of rows.entries()){
  const v=Array.from({length:20},(_,j)=>clean(raw[j]))
  if(v[1]==='日期'){
   id=day=zone=null
   const name=clean(rows[i-2]?.[1]).replace(/\s/g,'').toLowerCase()
   if(forbidden.test(name))continue
   if(v[3]!=='區'||v[5]!=='數量')throw Error('header '+(i+1))
   id=lookup[Object.keys(lookup).find(p=>name.startsWith(p))]
   if(!id||!program[id]){unknown++;id=null}
   continue
  }
  if(!id)continue
  if(v[1]&&!v.slice(2,7).some(Boolean)&&[1,2,3].some(j=>rows[i+j]?.[1]==='日期')){day=zone=null;continue}
  if(!v.slice(1,8).some(Boolean)){zone=null;continue}
  let m=v[1].match(/^(?:(\d{4})年)?(\d{1,2})月(\d{1,2})日/)
  if(m){
   zone=null
   const candidates=program[id].filter(d=>(!m[1]||d.startsWith(m[1]))&&+d.slice(5,7)===+m[2]&&+d.slice(8)===+m[3])
   day=candidates.length===1?candidates[0]:null
   if(!day)missing.add(id+' '+m[0])
  }else if(/^\d+月|^\d{1,2}[-/]/.test(v[1]))day=null
  // A blank D is a continuation only on the same date, with row detail
  // and no new tier or divider. Avoid inheriting a restricted-view area.
  if(v[3])zone=area(v[3])
  else if(!v[4]||v[2]&&!/^(?:\(VIP含sound|位置只供參考|▹)/i.test(v[2]))zone=null
  if(forbidden.test(v.slice(2,4).join(' ')))zone=null
  if(!day||forbidden.test(v.slice(0,9).join(' ')))continue
  if(!/^[1-9]\d?(?:\s*\+\s*[1-9]\d?)*(?:\([^()]*\))?$/.test(v[5]))continue
  if(!/^(?:[1-9]\d*|[1-9]\d{0,2}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(v[19]))continue
  qualified.add(id+' '+day)
  if(!zone){excluded++;continue}
  const parts=v[5].split('(')[0].split('+').map(Number)
  const qty=parts.reduce((n,q)=>n+q,0)
  const price=Math.round(Number(v[19].replace(/,/g,''))*100)
  if(!Number.isSafeInteger(price)||price<=0||!Number.isSafeInteger(qty)||qty<=0)throw Error('Invalid currency or quantity')
  // "不拆2" on a group of three: only offer intact groups. A separate
  // one-ticket group remains selectable. Never expose parenthetical notes.
  const groups=/不拆/.test(v[5])?parts:[]
  const z=zone
  const offers=((output[id]??={})[day]??=[])
  let item=offers.find(a=>a.z===z&&a.p===price)
  if(!item){item={z,p:price,n:0};offers.push(item)}
  item.n+=qty
  if(groups.length)(item.packs??=[]).push(...groups)
  units+=qty;sourceCount++
  if(!v[3])continuations++
  audit.push({i,id,day,z})
 }
 for(const dates of Object.values(output))for(const offers of Object.values(dates)){
  offers.sort((a,b)=>a.p-b.p||a.z.localeCompare(b.z,'en',{numeric:true}))
  for(const o of offers){
   if(!o.packs)continue
   const free=o.n-o.packs.reduce((s,n)=>s+n,0)
   const valid=new Set(Array.from({length:free+1},(_,i)=>i))
   for(const size of o.packs)for(const q of [...valid])valid.add(q+size)
   valid.delete(0)
   if(valid.size!==o.n)o.allowed=[...valid].sort((a,b)=>a-b)
   delete o.packs
  }
 }
 for(let s of qualified){let [k,d]=s.split(' ');if(!output[k]?.[d])unresolved.add(s)}
 return {unknown,output,missing:[...missing],unresolved:[...unresolved],sourceCount,continuations,units,excluded,audit}
}

 const check=(ok,why)=>{if(!ok)throw Error(why)}
 const call=async(fn,args,label)=>{
  const r=await fn(args)
  check(!r?.isError&&r?.structuredContent,label)
  return r.structuredContent
 }
 const file=()=>call(api.read,{repository_full_name:repo,path,ref:branch},'catalogue read failed')
 const old=mode==='bootstrap'?null:await file()
 const previous=old?JSON.parse(old.content):null
 if(old)check(/^[a-f0-9]{40}$/.test(old.sha)&&previous?.schema===1&&Number.isFinite(Date.parse(previous.updated))&&previous.inventory,'unexpected catalogue version')
 const meta=async()=>{
  const m=await call(api.meta,source.book,'source metadata failed')
  const tab=m.sheets?.find(s=>s.properties.sheetId===source.tab)?.properties
  const h=tab?.gridProperties?.rowCount
  check(m.spreadsheetId===source.book.spreadsheet_id&&tab&&tab.title===source.name&&!tab.hidden&&Number.isInteger(h)&&h>=10&&h<=50000&&tab.gridProperties.columnCount>=20&&Number.isFinite(Date.parse(m.modified_time)),'invalid source layout')
  return {h,version:m.modified_time}
 }
 const start=await meta()
 const read=async(range)=>{
  const r=await call(api.range,{...source.book,sheet_name:"'"+source.name.replaceAll("'","''")+"'",range,value_render_option:'FORMATTED_VALUE'},'source read failed')
  check(r.modified_time===start.version&&Array.isArray(r.values)&&r.range?.split('!').at(-1)===range,'unstable or incomplete range')
  return r.values
 }
 const scan=async()=>{
  const rows=[]
  for(let from=1;from<=start.h;from+=1500){
   const end=Math.min(from+1499,start.h)
   const block=await read('A'+from+':T'+end)
   check(block.length<=end-from+1&&block.every(r=>Array.isArray(r)&&r.length<=20),'invalid row block')
   for(let i=0;i<=end-from;i++)rows.push(block[i]||[])
  }
  const headers=rows.filter(r=>r[1]==='日期')
  check(headers.length>=2&&headers.every(r=>r[3]==='區'&&r[5]==='數量')&&rows.some(r=>r[1]!=='日期'&&(r[3]||r[4])),'empty table or shifted columns')
  check(!rows.some(r=>[1,2,3,4,5,19].some(j=>/^#(?:REF!|N\/A|VALUE!|DIV\/0!|NAME\?|NUM!|ERROR!|NULL!|CALC!)/i.test(String(r[j]??'').trim()))),'spreadsheet error')
  return rows
 }
 const rows=await scan()
 const {output,missing,unknown}=project(rows,program)
 const now=Date.now(),today=new Date(now+8*3600000).toISOString().slice(0,10)
 const inventory={}
 let units=0,offers=0,dates=0
 for(const id of Object.keys(program)){
  for(const day of program[id]){
   const group=output[id]?.[day]
   if(day<today||!group?.length)continue
   for(const o of group){
    check(Object.keys(o).every(k=>['z','p','n','allowed'].includes(k))&&/^(?:[A-DS0-9/-]+|GALLERY|CIRCLE|STALLS|STAL[12]|BALCONY|ZONE [125]|搖滾區|5樓看台)$/.test(o.z)&&o.z.length<90,'invalid section')
    check(Number.isSafeInteger(o.p)&&o.p>0&&o.p<100000000&&Number.isSafeInteger(o.n)&&o.n>0&&o.n<10000,'invalid offer')
    if(o.allowed)check(o.allowed.at(-1)===o.n&&o.allowed.every((q,i,a)=>Number.isInteger(q)&&q>(a[i-1]||0)),'invalid pack size')
    units+=o.n;offers++
   }
   ;(inventory[id]??={})[day]=group
   dates++
  }
 }
 const changed=JSON.stringify(inventory)!==JSON.stringify(previous?.inventory)
 if(changed){
  // Confirm a complete second snapshot before publishing a change, including sell-outs.
  const second=await scan()
  check(JSON.stringify(rows)===JSON.stringify(second),'snapshot mismatch')
  const qty=await read('F1:F'+start.h),price=await read('T1:T'+start.h)
  for(let i=0;i<rows.length;i++)check(String(qty[i]?.[0]??'')===String(rows[i][5]??'')&&String(price[i]?.[0]??'')===String(rows[i][19]??''),'column mismatch')
  check(rows.filter(r=>r[1]==='日期').length>=14&&rows.some(r=>/^\d+月\d+日/.test(r[1])),'incomplete catalogue')
  if(!offers)check(rows.some(r=>r[1]!=='日期'&&/^(0|售罄|已售|已售罄|sold out)$/i.test(String(r[5]).trim()))&&!rows.some(r=>parseInt(r[5])>0&&parseInt(r[19])>0),'unconfirmed empty inventory')
 }
 const end=await meta()
 check(start.h===end.h&&start.version===end.version,'source changed during check')
 const report={changed,dates,offers,units,unrecognized:unknown+missing.length}
 if(!changed)return {...report,status:'unchanged',updated:previous.updated}
 const updated=new Date(now).toISOString()
 if(previous)check(Date.parse(updated)>Date.parse(previous.updated),'catalogue version conflict')
 const content=JSON.stringify({schema:1,updated,inventory})+'\n'
 if(mode==='bootstrap')return {content,report}
 if(mode!=='publish')return {...report,status:'validated'}
 const write=await call(api.write,{repository_full_name:repo,path,branch,sha:old.sha,content,message:'Refresh ticket availability and prices'},'publish failed')
 const fresh=await file()
 check(fresh.sha===write.content_sha&&fresh.content===content,'publication readback mismatch')
 return {...report,status:'published',commit:write.commit_sha,updated}
})

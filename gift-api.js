/* Supabase HTTP API: no third-party client or service-role key required. */
(() => {
 const cfg=window.APP_CONFIG||{};
 const base=String(cfg.SUPABASE_URL||'').replace(/\/+$/,'');
 const key=String(cfg.SUPABASE_ANON_KEY||'');
 let publicKey=false;
 try { publicKey=key.startsWith('sb_publishable_') || JSON.parse(atob(key.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).role==='anon'; } catch {}
 const configured=/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(base)&&!base.includes('YOUR-PROJECT')&&publicKey;
 const sessionKey='gift-admin-session:'+base;
 let session=null;
 try{session=JSON.parse(sessionStorage.getItem(sessionKey)||'null')}catch{}
 function setSession(v){session=v;try{if(v)sessionStorage.setItem(sessionKey,JSON.stringify(v));else sessionStorage.removeItem(sessionKey)}catch{}}
 async function request(path,{method='GET',body,token,headers={}}={}){
  if(!configured)throw Error('Supabase is not configured.');
  const h={apikey:key,...headers}; if(token)h.Authorization='Bearer '+token; else if(key.includes('.'))h.Authorization='Bearer '+key;
  if(body!==undefined && !(body instanceof Blob)){body=JSON.stringify(body);h['Content-Type']='application/json';}
  const res=await fetch(base+path,{method,body,headers:h,cache:'no-store'});
  let result=null;try{result=await res.json()}catch{}
  if(!res.ok)throw Error(result?.msg||result?.message||result?.error_description||result?.error||('Request failed ('+res.status+')'));
  return result;
 }
 let refreshing=null;
 async function accessToken(){
  if(!session?.access_token)throw Error('Please sign in.');
  if(Date.now()<(session.expires_at||0)*1000-60000)return session.access_token;
  if(!refreshing)refreshing=request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token}}).then(v=>{setSession(v);return v.access_token}).catch(e=>{setSession(null);throw Error('Session expired. Sign in again.')}).finally(()=>refreshing=null);
  return refreshing;
 }
 async function adminCheck(){
  const isAdmin=await request('/rest/v1/rpc/is_gift_admin',{method:'POST',body:{},token:await accessToken()});
  if(isAdmin!==true){setSession(null);throw Error('This account is not an authorised gift administrator.')}
 }
 window.GiftAPI={
  configured,hasSession:()=>!!session?.access_token,
  async signIn(email,password){let v=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});setSession(v);await adminCheck()},
  async verifyAdmin(){await adminCheck()},
  async signOut(){try{if(session)await request('/auth/v1/logout',{method:'POST',token:await accessToken()});}finally{setSession(null)}},
  async read(){const items=await request('/rest/v1/gift_site?id=eq.anniversary&select=content,updated_at');return items?.[0]||null},
  async save(content){await request('/rest/v1/gift_site?on_conflict=id',{method:'POST',token:await accessToken(),headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{id:'anniversary',content,updated_at:new Date().toISOString()}})},
  async upload(field,file){
   const ext=(file.name.split('.').pop()||'bin').toLowerCase().replace(/[^a-z0-9]/g,'')||'bin';
   const path='anniversary/'+field+'-'+crypto.randomUUID()+'.'+ext;
   await request('/storage/v1/object/gift-media/'+path,{method:'POST',token:await accessToken(),body:file,headers:{'Content-Type':file.type,'Cache-Control':'max-age=3600','x-upsert':'false'}});
   return base+'/storage/v1/object/public/gift-media/'+path;
  }
 };
})();

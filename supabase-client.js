// Adaptador REST sin dependencias. Solo se usa la clave PUBLICABLE (nunca service_role).
const SESSION_KEY='lumi_admin_session_v1';
export class ApiError extends Error { constructor(message,status){super(message);this.name='ApiError';this.status=status;} }
export class LumiDatabase {
 constructor(url,key){this.url=(url||'').trim().replace(/\/$/,'');this.key=(key||'').trim();if(!/^https:\/\/[a-z\d.-]+\.supabase\.co$/i.test(this.url))throw new ApiError('Indica la URL HTTPS de tu proyecto Supabase (https://...supabase.co).');if(!this.key||this.key.length<20)throw new ApiError('Falta la clave publicable / anon de Supabase.');this.session=null;this.timer=null;}
 get headers(){return {apikey:this.key,'Content-Type':'application/json',Authorization:`Bearer ${this.session?.access_token||this.key}`};}
 async request(path, options={}, useAuth=true){const headers={...this.headers,...options.headers};if(!useAuth)delete headers.Authorization;let res;
 try{res=await fetch(this.url+path,{...options,headers,cache:'no-store'});}
 catch(err){throw new ApiError('No se pudo conectar con Supabase. Comprueba la conexión a Internet y actualiza la app instalada.',0);}
 let data=null;try{data=await res.json();}catch{}if(!res.ok)throw new ApiError(data?.msg||data?.message||data?.error_description||data?.error||`Error de conexión (${res.status})`,res.status);return data;}
 async login(email,password){const data=await this.request('/auth/v1/token?grant_type=password',{method:'POST',body:JSON.stringify({email,password})},false);this.setSession(data);try{const member=await this.request('/rest/v1/admin_members?select=user_id,display_name&user_id=eq.'+encodeURIComponent(data.user.id));if(!Array.isArray(member)||!member.length){this.clearSession();throw new ApiError('Esta cuenta no está autorizada como administradora.');}return member[0];}catch(err){if(err.status===401||err.status===403)this.clearSession();throw err;}}
 setSession(s){this.session={access_token:s.access_token,refresh_token:s.refresh_token,expires_at:Date.now()+(Number(s.expires_in)||3600)*1000,user:s.user};sessionStorage.setItem(SESSION_KEY,JSON.stringify(this.session));}
 async restore(){let raw;try{raw=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null')}catch{return null}if(!raw?.access_token||!raw?.refresh_token||!raw.user?.id)return null;this.session=raw;try{await this.ensure();const member=await this.request('/rest/v1/admin_members?select=user_id,display_name&user_id=eq.'+encodeURIComponent(raw.user.id));if(!member?.length){this.clearSession();return null;}return member[0];}catch{this.clearSession();return null;}}
 async ensure(){if(!this.session)throw new ApiError('Tu sesión expiró. Vuelve a ingresar.',401);if(Date.now()<this.session.expires_at-90000)return;const data=await this.request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:JSON.stringify({refresh_token:this.session.refresh_token})},false);this.setSession(data);}
 async fetchAll(){await this.ensure();const req=(path)=>this.request('/rest/v1/'+path);const [participants,progress,events]=await Promise.all([
 req('participants?select=id,nickname,created_at,consent_at,share_activity_data,share_reflections&order=created_at.desc&limit=500'),
 req('participant_progress?select=participant_id,current_session,completed_sessions,last_activity_at,updated_at&limit=500'),
 req('activity_events?select=id,participant_id,session_no,activity_key,created_at&order=created_at.desc&limit=1000')
 ]);return {participants,progress,events};}
 async fetchShared(participantId){await this.ensure();return await this.request('/rest/v1/shared_reflections?select=id,session_no,prompt_label,response_text,created_at&participant_id=eq.'+encodeURIComponent(participantId)+'&order=created_at.desc&limit=30');}
 async logout(){if(this.session){try{await this.request('/auth/v1/logout',{method:'POST'});}catch{}}this.clearSession();}
 clearSession(){sessionStorage.removeItem(SESSION_KEY);this.session=null;}
}

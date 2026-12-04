/**
 * Puente opcional para el FUTURO despliegue de la web de estudiantes.
 * Se incorpora a esa web mediante una actualización posterior (no altera la web hoy).
 * El estudiante se sigue registrando visualmente con un APODO.
 * La autenticación interna es anónima, con ID privado; requiere activar Anonymous Sign-ins.
 * Requiere HTTPS, consentimiento previo y políticas RLS del SQL entregado.
 * La cuenta anónima se conserva en el dispositivo mientras permanezca su sesión.
 * IMPORTANTE: el apodo no protege el acceso a otra cuenta en otro dispositivo.
 */
import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';

export function createLumiStudentBridge(url, publicKey){
  const db=createClient(url, publicKey, {
    auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}
  });
  let profile=null;
  async function ensureSession(){
    let {data:{session},error}=await db.auth.getSession();
    if(error)throw error;
    if(!session){
      const {data,error:signError}=await db.auth.signInAnonymously();
      if(signError)throw signError;
      session=data.session;
    }
    return session.user;
  }
  return {
    /** Ejecutar DESPUÉS de checkbox informado. No llamar automáticamente al cargar. */
    async register(nickname, {progressConsent, shareReflections=false, consentVersion='1.0'}={}){
      if(!progressConsent)throw new Error('No se autorizó sincronizar avances.');
      nickname=String(nickname||'').trim();
      if(nickname.length<2||nickname.length>32)throw new Error('Apodo de 2 a 32 caracteres.');
      const user=await ensureSession();
      const {data,error}=await db.from('participants').upsert({
        auth_user_id:user.id,nickname,consent_at:new Date().toISOString(),
        consent_version:consentVersion,share_activity_data:true,
        share_reflections:Boolean(shareReflections)
      },{onConflict:'auth_user_id'}).select().single();
      if(error)throw error;profile=data;return {nickname:data.nickname,participant_id:data.id};
    },
    /** Llamar cuando se complete la actividad de una isla; no equivale a asistencia sincrónica. */
    async markSession(sessionNo){
      if(!profile)throw new Error('Primero registra el consentimiento.');
      const num=Number(sessionNo);if(!Number.isInteger(num)||num<1||num>6)throw new Error('Sesión inválida.');
      const {data:old,error:readError}=await db.from('participant_progress').select('*').eq('participant_id',profile.id).maybeSingle();
      if(readError)throw readError;
      const completed=[...new Set([...(old?.completed_sessions||[]),num])].sort((a,b)=>a-b);
      const {error}=await db.from('participant_progress').upsert({
        participant_id:profile.id,current_session:Math.min(6,Math.max(...completed)+1),
        completed_sessions:completed,last_activity_at:new Date().toISOString(),
        updated_at:new Date().toISOString()
      },{onConflict:'participant_id'});
      if(error)throw error;
    },
    /** Nunca registrar pensamientos, cartas o texto libre aquí. */
    async markActivity(sessionNo,activityName){
      if(!profile)throw new Error('Primero registra el consentimiento.');
      const {error}=await db.from('activity_events').insert({
        participant_id:profile.id,session_no:Number(sessionNo),
        activity_key:String(activityName).slice(0,80)
      });if(error)throw error;
    },
    /** Solo enviar una respuesta textual que la persona elige compartir expresamente. */
    async shareSelectedReflection(sessionNo,promptLabel,responseText){
      if(!profile?.share_reflections)throw new Error('No existe autorización opcional para compartir respuestas.');
      const {error}=await db.from('shared_reflections').insert({
        participant_id:profile.id,session_no:Number(sessionNo),
        prompt_label:String(promptLabel).slice(0,120),
        response_text:String(responseText).slice(0,1200)
      });if(error)throw error;
    },
    /** Revocar visibilidad en Lumi Admin. Gestionar borrado desde backend según políticas. */
    async revokeProgressSharing(){
      if(!profile)return;
      const {error}=await db.from('participants').update({share_activity_data:false,share_reflections:false})
         .eq('id',profile.id);
      if(error)throw error;
      profile.share_activity_data=false;profile.share_reflections=false;
    }
  };
}

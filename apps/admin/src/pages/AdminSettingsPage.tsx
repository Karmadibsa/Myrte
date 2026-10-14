import { useEffect, useState } from 'react';
import { getAdminAssuranceLevel, getMyAdminRoles } from '@myrte/database';
import { supabase } from '../lib/supabase';
import { publicErrorMessage } from '@myrte/domain';
import { useAuth } from '../auth/AuthProvider';

export function AdminSettingsPage(){
  const { user }=useAuth();
  const [roles,setRoles]=useState<string[]>([]);
  const [aal,setAal]=useState<string>('—');
  const [error,setError]=useState<string|null>(null);
  useEffect(()=>{void(async()=>{
    try{
      const [assurance,admin]=await Promise.all([getAdminAssuranceLevel(supabase),getMyAdminRoles(supabase)]);
      if(assurance.error)setError(publicErrorMessage(assurance.error, 'administration'));else setAal(assurance.data?.currentLevel??'—');
      if(admin.error)setError(publicErrorMessage(admin.error, 'administration'));else setRoles(admin.roles);
    }catch(cause){
      setError(publicErrorMessage(cause, 'administration'));
    }
  })();},[]);
  return <section aria-labelledby="admin-settings-title">
    <h1 id="admin-settings-title">Paramètres administrateur</h1>
    {error?<p role="alert">{error}</p>:null}
    <dl><dt>Compte</dt><dd>{user?.email??'—'}</dd><dt>Niveau d’authentification</dt><dd>{aal}</dd><dt>Rôles serveur</dt><dd>{roles.length?roles.join(', '):'Aucun'}</dd></dl>
    <p>Les rôles ne sont pas modifiables depuis le navigateur. Toute élévation de privilège reste une opération serveur explicite et auditée.</p>
  </section>;
}

// The invite contains only a public animal type and role, never answers or nickname.
export function readInvite(href,types){
 try{const u=new URL(href),role=u.searchParams.get('role'),id=u.searchParams.get('match');return (role==='idol'||role==='fan')&&types.some(t=>t.id===id)?{role,id}:null}catch{return null}
}
export function inviteURL(href,role,id,types){
 if(!['idol','fan'].includes(role)||!types.some(t=>t.id===id))throw new Error('invalid invite');
 const u=new URL(href);u.search='';u.hash='';u.searchParams.set('match',id);u.searchParams.set('role',role);return u.href;
}

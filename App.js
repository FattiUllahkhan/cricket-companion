// ═══════════════════════════════════════════════
//  CRICKET COMPANION — App Engine v1.0
// ═══════════════════════════════════════════════
const App = (() => {
  function get(key) { try { return JSON.parse(localStorage.getItem('cc_' + key)); } catch { return null; } }
  function set(key, val) { try { localStorage.setItem('cc_' + key, JSON.stringify(val)); return true; } catch { return false; } }

  function initDB() {
    if (!get('users')) set('users', [
      { id:'admin_1',   username:'admin',     password:'admin123',  role:'admin',     name:'Super Admin',      approved:true },
      { id:'org_1',     username:'organizer', password:'org123',    role:'organizer', name:'Tournament Org',   approved:true },
      { id:'team_1',    username:'teama',     password:'teama123',  role:'team',      name:'Team A Captain',   approved:true, teamName:'Team A' },
      { id:'team_2',    username:'teamb',     password:'teamb123',  role:'team',      name:'Team B Captain',   approved:true, teamName:'Team B' },
    ]);
    if (!get('clips'))       set('clips', []);
    if (!get('tournaments')) set('tournaments', []);
    if (!get('teams'))       set('teams', []);
    if (!get('matches'))     set('matches', []);
    if (!get('players'))     set('players', []);
  }

  function getCurrentUser() { return get('currentUser'); }

  function login(username, password) {
    const users = get('users') || [];
    const user = users.find(u => u.username.toLowerCase() === username.toLowerCase() && u.password === password);
    if (!user) return { success:false, error:'غلط username یا password' };
    if (!user.approved) return { success:false, error:'آپ کا account ابھی pending approval ہے' };
    const safe = { id:user.id, username:user.username, role:user.role, name:user.name, teamName:user.teamName||'' };
    set('currentUser', safe);
    return { success:true, user:safe };
  }

  function register(data) {
    const users = get('users') || [];
    if (users.find(u => u.username.toLowerCase() === data.username.toLowerCase()))
      return { success:false, error:'یہ username پہلے سے موجود ہے' };
    const newUser = {
      id:'u_'+Date.now(), username:data.username, password:data.password,
      role:data.role, name:data.name, teamName:data.teamName||'',
      approved: data.role === 'viewer'
    };
    users.push(newUser);
    set('users', users);
    if (newUser.approved) {
      const safe = { id:newUser.id, username:newUser.username, role:newUser.role, name:newUser.name, teamName:newUser.teamName };
      set('currentUser', safe);
      return { success:true, user:safe };
    }
    return { success:true, pending:true };
  }

  function logout() { localStorage.removeItem('cc_currentUser'); window.location.href='index.html'; }

  function can(action) {
    const u = getCurrentUser();
    const role = u ? u.role : 'guest';
    const perms = {
      guest:     ['view_scores','view_fixtures','view_standings'],
      viewer:    ['view_scores','view_fixtures','view_standings','view_players'],
      team:      ['view_scores','view_fixtures','view_standings','view_players','update_score','submit_lineup'],
      organizer: ['view_scores','view_fixtures','view_standings','view_players','update_score','submit_lineup','manage_tournament','manage_fixtures','manage_teams','use_commentary'],
      admin:     ['*']
    };
    if (role === 'admin') return true;
    return (perms[role]||[]).includes(action);
  }

  function requireRole(roles, redirectTo='index.html') {
    const u = getCurrentUser();
    if (!u || !roles.includes(u.role)) { window.location.href = redirectTo; return false; }
    return true;
  }

  function getClips()      { return get('clips')||[]; }
  function addClip(c)      { const l=getClips(); l.unshift(c); return set('clips',l); }
  function deleteClip(id)  { return set('clips', getClips().filter(c=>c.id!==id)); }

  function getTournaments()  { return get('tournaments')||[]; }
  function saveTournament(t) { const l=getTournaments(); const i=l.findIndex(x=>x.id===t.id); i>=0?l[i]=t:l.unshift(t); return set('tournaments',l); }
  function deleteTournament(id) { return set('tournaments', getTournaments().filter(t=>t.id!==id)); }

  function getTeams()    { return get('teams')||[]; }
  function saveTeam(t)   { const l=getTeams(); const i=l.findIndex(x=>x.id===t.id); i>=0?l[i]=t:l.unshift(t); return set('teams',l); }
  function deleteTeam(id){ return set('teams', getTeams().filter(t=>t.id!==id)); }

  function getMatches()    { return get('matches')||[]; }
  function saveMatch(m)    { const l=getMatches(); const i=l.findIndex(x=>x.id===m.id); i>=0?l[i]=m:l.unshift(m); return set('matches',l); }
  function deleteMatch(id) { return set('matches', getMatches().filter(m=>m.id!==id)); }
  function getLiveMatch()  { return getMatches().find(m=>m.status==='live')||null; }

  function getPlayers()   { return get('players')||[]; }
  function savePlayer(p)  { const l=getPlayers(); const i=l.findIndex(x=>x.id===p.id); i>=0?l[i]=p:l.unshift(p); return set('players',l); }
  function deletePlayer(id){ return set('players', getPlayers().filter(p=>p.id!==id)); }

  function getUsers()      { return get('users')||[]; }
  function approveUser(id) { const u=getUsers(); const x=u.find(v=>v.id===id); if(x){x.approved=true;set('users',u);return true;} return false; }
  function deleteUser(id)  { return set('users', getUsers().filter(u=>u.id!==id)); }

  function toast(msg, type='success') {
    let t = document.getElementById('_appToast');
    if (!t) { t = document.createElement('div'); t.id='_appToast'; document.body.appendChild(t);
      t.style.cssText='position:fixed;bottom:80px;left:50%;transform:translateX(-50%);z-index:9999;padding:12px 20px;border-radius:12px;font-weight:700;font-size:13px;font-family:Barlow,sans-serif;transition:all .3s;opacity:0;pointer-events:none;white-space:nowrap;max-width:90vw;text-align:center;'; }
    t.textContent = msg;
    t.style.background = type==='error'?'#c62828':type==='warn'?'#f57f17':'#1b5e20';
    t.style.color = '#fff';
    t.style.border = `1px solid ${type==='error'?'#ef5350':type==='warn'?'#ffb300':'#00c853'}`;
    t.style.opacity = '1';
    clearTimeout(t._timer);
    t._timer = setTimeout(()=>{ t.style.opacity='0'; }, 3000);
  }

  initDB();
  return { get,set,getCurrentUser,login,register,logout,can,requireRole,
    getClips,addClip,deleteClip,
    getTournaments,saveTournament,deleteTournament,
    getTeams,saveTeam,deleteTeam,
    getMatches,saveMatch,deleteMatch,getLiveMatch,
    getPlayers,savePlayer,deletePlayer,
    getUsers,approveUser,deleteUser,
    toast };
})();
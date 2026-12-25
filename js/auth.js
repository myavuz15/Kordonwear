// Normal (localStorage) and Google (Firebase) authentication
import {firebaseConfig} from './firebase-config.js';
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';

// Passwords are stored as SHA-256 hashes, never as plain text (demo only)
const hash = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))]
  .map(b => b.toString(16).padStart(2, '0')).join('');
const start = s => { save('session', s); location.reload(); };

if (user) {
  $('#account').hidden = false; $('#guest').hidden = true;
  $('#who').textContent = `${user.name} (${user.email})`;
}

$('#register').onsubmit = async e => {
  e.preventDefault(); const f = e.target; if (!valid(f)) return;
  const users = load('users', []), email = f.elements.email.value.trim().toLowerCase(), name = f.elements.name.value.trim();
  if (users.some(u => u.email === email)) return void (f.querySelector('.msg').textContent = 'This email is already registered. Log in instead.');
  save('users', [...users, {name, email, password: await hash(f.elements.password.value)}]);
  start({name, email});
};

$('#login').onsubmit = async e => {
  e.preventDefault(); const f = e.target; if (!valid(f)) return;
  const email = f.elements.email.value.trim().toLowerCase(), password = await hash(f.elements.password.value);
  const found = load('users', []).find(u => u.email === email && u.password === password);
  found ? start({name: found.name, email}) : f.querySelector('.msg').textContent = 'Email or password is incorrect.';
};

// Firebase is loaded up front so the Google popup opens directly on click
let fb, auth;
try {
  const [{initializeApp}, mod] = await Promise.all([import(SDK + 'firebase-app.js'), import(SDK + 'firebase-auth.js')]);
  fb = mod; auth = fb.getAuth(initializeApp(firebaseConfig));
} catch (err) { console.error(err); }

$('#google').onclick = async () => {
  try {
    const {user: g} = await fb.signInWithPopup(auth, new fb.GoogleAuthProvider());
    start({name: g.displayName || g.email, email: g.email, google: true});
  } catch (err) { $('#gmsg').textContent = `Google sign-in failed (${err.code || 'Firebase not loaded'}).`; }
};

$('#logout').onclick = async () => {
  if (user?.google && auth) await fb.signOut(auth);
  localStorage.removeItem('session'); location.reload();
};

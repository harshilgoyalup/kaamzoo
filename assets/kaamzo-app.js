(function () {
  const TOKEN_KEY = 'kaamzo_token';
  const USER_KEY = 'kaamzo_user';

  function getCfg() {
    return window.KAAMZO_CONFIG || { PORTAL: 'customer', API_BASE_URL: 'http://localhost:4000', FIREBASE_CONFIG: {} };
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async function api(path, options) {
    const cfg = getCfg();
    const opts = Object.assign({ headers: {} }, options || {});
    opts.headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers);
    const token = getToken();
    if (token) opts.headers['Authorization'] = 'Bearer ' + token;
    if (opts.body && typeof opts.body !== 'string') opts.body = JSON.stringify(opts.body);

    const res = await fetch(cfg.API_BASE_URL + path, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.message || data.error || ('Request failed: ' + res.status));
      err.status = res.status;
      err.code = data.error;
      throw err;
    }
    return data;
  }

  let firebaseLoaded = false;
  async function ensureFirebase() {
    const cfg = getCfg().FIREBASE_CONFIG || {};
    if (!cfg.apiKey || !cfg.projectId) return false;
    if (firebaseLoaded && window.firebase && window.firebase.apps && window.firebase.apps.length) return true;

    const loadScript = (src) => new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });

    if (!window.firebase) {
      await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
      await loadScript('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth-compat.js');
    }
    if (!window.firebase.apps.length) {
      window.firebase.initializeApp(cfg);
    }
    firebaseLoaded = true;
    return true;
  }

  async function signInWithGoogle(portalOverride) {
    const cfg = getCfg();
    const portal = portalOverride || cfg.PORTAL || 'customer';
    const hasFirebase = await ensureFirebase();

    if (hasFirebase) {
      const provider = new window.firebase.auth.GoogleAuthProvider();
      const result = await window.firebase.auth().signInWithPopup(provider);
      const idToken = await result.user.getIdToken();
      const data = await api('/api/auth/firebase', {
        method: 'POST',
        body: { idToken, portal }
      });
      setSession(data.token, data.user);
      return data;
    }

    // Fallback when Firebase Web config is not yet pasted into assets/kaamzo-config.js
    const email = window.prompt('Firebase Web Config not set yet in assets/kaamzo-config.js.\nEnter your Gmail for local Google Sign-In test:', portal === 'worker' ? 'ravi.electrician@gmail.com' : 'anita.sharma@gmail.com');
    if (!email) throw new Error('Sign-in cancelled');
    const name = email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const data = await api('/api/auth/firebase', {
      method: 'POST',
      body: { portal, devUser: { email, name } }
    });
    setSession(data.token, data.user);
    return data;
  }

  function signOut(redirectUrl) {
    clearSession();
    if (window.firebase && window.firebase.auth) {
      try { window.firebase.auth().signOut(); } catch {}
    }
    window.location.href = redirectUrl || '../index.html';
  }

  function getRelativeRoot() {
    const p = window.location.pathname;
    if (p.includes('/customer/mobile/') || p.includes('/worker/mobile/')) return '../../';
    if (p.includes('/customer/') || p.includes('/worker/') || p.includes('/jobs/') || p.includes('/register/') || p.includes('/admin/')) return '../';
    return './';
  }

  function hydrateHeader(user) {
    if (!user) return;
    const root = getRelativeRoot();
    // Replace [Name] placeholders and wire Sign out button
    setTimeout(() => {
      document.querySelectorAll('*').forEach(el => {
        if (el.childNodes.length === 1 && el.childNodes[0].nodeType === 3) {
          if (el.textContent.includes('[Name]')) {
            el.textContent = el.textContent.replace('[Name]', user.name || user.username || 'Member');
          }
        }
      });
      const signOutBtn = document.querySelector('button[aria-label="Sign out"]');
      if (signOutBtn && !signOutBtn.dataset.kzBound) {
        signOutBtn.dataset.kzBound = '1';
        signOutBtn.onclick = () => signOut(root + 'index.html');
      }
      // Update avatar initial
      const avatars = document.querySelectorAll('span[aria-hidden="true"]');
      avatars.forEach(av => {
        if (av.textContent.trim() === 'N' && user.name) {
          av.textContent = user.name.trim()[0].toUpperCase();
        }
      });
    }, 80);
  }

  async function requireAuth(portal, opts) {
    const options = opts || {};
    const root = getRelativeRoot();
    const token = getToken();

    if (!token) {
      window.location.replace(root + 'register/index.html?next=' + encodeURIComponent(window.location.pathname));
      return null;
    }

    try {
      const res = await api('/api/auth/me');
      const user = res.user;
      setSession(token, user);

      if (options.adminOnly && user.role !== 'admin') {
        alert('Admin access required.');
        window.location.replace(root + 'index.html');
        return null;
      }

      if (!options.allowIncomplete && !user.profileCompleted && user.role !== 'admin') {
        window.location.replace(root + 'register/index.html?complete=1');
        return null;
      }

      if (!options.allowIncomplete && user.role === 'worker' && user.kycStatus !== 'verified') {
        window.location.replace(root + 'register/index.html?pending=1');
        return null;
      }

      hydrateHeader(user);
      return user;
    } catch (err) {
      clearSession();
      window.location.replace(root + 'register/index.html?next=' + encodeURIComponent(window.location.pathname));
      return null;
    }
  }

  function checkAdminHost() {
    if (window.location.hostname.startsWith('admin.') && !window.location.pathname.includes('/admin')) {
      window.location.replace('./admin/index.html');
    }
  }

  window.KaamzoApp = {
    getCfg,
    getToken,
    getUser,
    setSession,
    clearSession,
    api,
    signInWithGoogle,
    signOut,
    requireAuth,
    hydrateHeader,
    checkAdminHost,
    getRelativeRoot
  };
})();

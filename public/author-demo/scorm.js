/* Minimal SCORM 1.2 / 2004 runtime wrapper. */
(function () {
  function find(name) {
    let w = window, n = 0;
    while (w && n++ < 10) {
      try { if (w[name]) return w[name]; } catch (e) { break; } // cross-origin parent: stop looking
      try { if (w.parent && w.parent !== w) w = w.parent; else break; } catch (e) { break; }
    }
    if (window.opener) { try { if (window.opener[name]) return window.opener[name]; } catch (e) {} }
    return null;
  }
  // Hosted ("updatable") mode: the course runs from your own web host inside a small launcher SCORM package. The launcher owns the LMS connection and
  // hands us the saved state in the URL hash (#ia=...); changes go back to it with postMessage, so nothing here blocks on the LMS.
  function bridge() {
    let d; try { const m = /[#&]ia=([^&]+)/.exec(location.hash || ''); if (!m || window.parent === window) return null; d = JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(m[1]))))); } catch (e) { return null; }
    const cache = Object.assign({}, d.d), post = o => { try { window.parent.postMessage(Object.assign({ ia: 1 }, o), '*'); } catch (e) {} };
    const api = { Initialize: () => { post({ t: 'hello' }); return 'true'; }, GetValue: k => cache[k] == null ? '' : cache[k], SetValue: (k, v) => { cache[k] = String(v); post({ t: 'set', k, v: String(v) }); return 'true'; }, Commit: () => { post({ t: 'commit' }); return 'true'; }, Terminate: () => { post({ t: 'finish' }); return 'true'; } };
    api.LMSInitialize = api.Initialize; api.LMSGetValue = api.GetValue; api.LMSSetValue = api.SetValue; api.LMSCommit = api.Commit; api.LMSFinish = api.Terminate; api.v = d.v === '2004' ? '2004' : '1.2'; api.post = post; return api;
  }
  const S = { api: null, v: null, ok: false };
  S.init = function (preferred) {
    const br = bridge(); if (br) { S.api = br; S.v = br.v; S.bridged = true; S.ok = true; br.Initialize(''); return true; }
    const a2004 = find('API_1484_11'), a12 = find('API');
    if (a2004 && preferred !== '1.2') { S.api = a2004; S.v = '2004'; }
    else if (a12) { S.api = a12; S.v = '1.2'; }
    else if (a2004) { S.api = a2004; S.v = '2004'; }
    if (!S.api) return false;
    S.ok = String(S.v === '2004' ? S.api.Initialize('') : S.api.LMSInitialize('')) === 'true';
    return S.ok;
  };
  S.get = k => !S.ok ? '' : (S.v === '2004' ? S.api.GetValue(k) : S.api.LMSGetValue(k));
  S.set = (k, val) => S.ok && String(S.v === '2004' ? S.api.SetValue(k, String(val)) : S.api.LMSSetValue(k, String(val))) === 'true';
  // Commits are slow synchronous LMS round trips: batch them (2.5 s), flush on finish/unload.
  let ct = null; const doCommit = () => { if (ct) { clearTimeout(ct); ct = null; } return S.ok && (S.v === '2004' ? S.api.Commit('') : S.api.LMSCommit('')); };
  S.commit = now => { if (!S.ok) return false; if (S.bridged) { S.api.post({ t: 'commit', now: !!now }); return true; } if (now) return doCommit(); if (!ct) ct = setTimeout(doCommit, 6000); return true; };
  S.finish = () => { if (!S.ok) return; S.commit(true); S.v === '2004' ? S.api.Terminate('') : S.api.LMSFinish(''); S.ok = false; };
  S.setLocation = loc => S.set(S.v === '2004' ? 'cmi.location' : 'cmi.core.lesson_location', loc);
  S.getLocation = () => S.get(S.v === '2004' ? 'cmi.location' : 'cmi.core.lesson_location');
  S.setSuspend = d => { d = String(d == null ? '' : d); if (S.v !== '2004' && d.length > 4096) return false; /* SCORM 1.2 limit: LMS would reject it */ if (d.length > 64000) return false; return S.set('cmi.suspend_data', d); };
  S.getSuspend = () => S.get('cmi.suspend_data');
  S.setScore = (raw, min, max) => {
    if (S.v === '2004') {
      S.set('cmi.score.raw', raw); S.set('cmi.score.min', min); S.set('cmi.score.max', max);
      S.set('cmi.score.scaled', max > min ? ((raw - min) / (max - min)).toFixed(4) : 0);
    } else { S.set('cmi.core.score.raw', raw); S.set('cmi.core.score.min', min); S.set('cmi.core.score.max', max); }
  };
  // status: 'completed' | 'incomplete' | 'passed' | 'failed'
  S.setStatus = st => {
    if (S.v === '2004') {
      if (st === 'passed' || st === 'failed') { S.set('cmi.success_status', st); S.set('cmi.completion_status', 'completed'); }
      else S.set('cmi.completion_status', st);
    } else S.set('cmi.core.lesson_status', st);
  };
  S.getStatus = () => S.v === '2004' ? S.get('cmi.completion_status') : S.get('cmi.core.lesson_status');
  S.setExit = e => S.set(S.v === '2004' ? 'cmi.exit' : 'cmi.core.exit', e);
  S.sessionTime = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    if (S.v === '2004') return S.set('cmi.session_time', 'PT' + s + 'S');
    const p = n => String(n).padStart(2, '0');
    return S.set('cmi.core.session_time', p(Math.min(9999, Math.floor(s / 3600))) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60));
  };
  S.interaction = (i, o) => { // o: {id,type,learner,correct,result,description}
    const p = 'cmi.interactions.' + i + '.';
    const id = String(o.id == null ? 'q' + i : o.id).replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, S.v === '2004' ? 4000 : 255) || 'q' + i;
    S.set(p + 'id', id); S.set(p + 'type', o.type);
    S.set(p + (S.v === '2004' ? 'learner_response' : 'student_response'), o.learner);
    S.set(p + 'result', o.result === 'correct' ? 'correct' : (S.v === '2004' ? 'incorrect' : 'wrong'));
    if (S.v === '2004' && o.description) S.set(p + 'description', o.description);
  };
  window.SCORM = S;
})();

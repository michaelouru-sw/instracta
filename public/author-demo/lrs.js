/* xAPI and cmi5 reporting for the Instracta Author runtime. No-ops when not launched by an LRS/LMS. */
(function () {
  const L = { ok: false, target: null, ready: Promise.resolve(false) };
  const VERBS = { initialized: 'http://adlnet.gov/expapi/verbs/initialized', terminated: 'http://adlnet.gov/expapi/verbs/terminated', completed: 'http://adlnet.gov/expapi/verbs/completed',
    passed: 'http://adlnet.gov/expapi/verbs/passed', failed: 'http://adlnet.gov/expapi/verbs/failed', experienced: 'http://adlnet.gov/expapi/verbs/experienced', answered: 'http://adlnet.gov/expapi/verbs/answered' };
  let endpoint, auth, actor, reg, activityId, sessionId, title = 'Course', t0 = Date.now();
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }));
  const iso = ms => { const s = Math.round(ms / 1000); return 'PT' + s + 'S'; };
  const parse = v => { if (!v) return null; try { const j = JSON.parse(v); return Array.isArray(j) ? j[0] : j; } catch (e) { return null; } };

  L.init = function (target, course) {
    L.target = target; title = course.title; const q = new URLSearchParams(location.search);
    endpoint = q.get('endpoint'); actor = parse(q.get('actor')); sessionId = uuid();
    if (!endpoint || !actor) return false;
    endpoint = endpoint.replace(/\/+$/, '');
    if (target === 'cmi5') {
      reg = q.get('registration'); activityId = q.get('activityId'); const f = q.get('fetch');
      if (!reg || !activityId || !f) return false;
      L.ready = fetch(f, { method: 'POST' }).then(r => r.json()).then(j => { auth = 'Basic ' + j['auth-token']; L.ok = true; return true; }).catch(() => false);
    } else {
      auth = q.get('auth'); activityId = course.settings.xapiActivityId || ('urn:instracta:author:' + (course.id || 'course')); reg = q.get('registration') || null;
      L.ok = true; L.ready = Promise.resolve(true);
    }
    return true;
  };
  function headers() { const h = { 'Content-Type': 'application/json', 'X-Experience-API-Version': '1.0.3' }; if (auth) h.Authorization = auth; return h; }
  L.send = function (verb, opts) {
    if (!L.ok) return; opts = opts || {};
    const objId = opts.objectId || activityId;
    const st = { id: uuid(), actor, verb: { id: VERBS[verb], display: { 'en-US': verb } },
      object: { objectType: 'Activity', id: objId, definition: { name: { 'en-US': opts.name || title }, type: opts.type || 'http://adlnet.gov/expapi/activities/course' } },
      timestamp: new Date().toISOString(), context: { contextActivities: { parent: [{ id: activityId }] } } };
    if (opts.result) st.result = opts.result;
    if (verb === 'terminated') st.result = Object.assign({ duration: iso(Date.now() - t0) }, st.result || {});
    if (reg) st.context.registration = reg;
    if (L.target === 'cmi5') { st.object.id = opts.objectId || activityId; st.context.contextActivities.category = [{ id: 'https://w3id.org/xapi/cmi5/context/categories/cmi5' }];
      st.context.extensions = { 'https://w3id.org/xapi/cmi5/context/extensions/sessionid': sessionId }; if (['passed', 'failed', 'completed'].includes(verb)) st.result = Object.assign({ duration: iso(Date.now() - t0) }, st.result || {}); }
    const body = JSON.stringify(st);
    try { if (verb === 'terminated' && navigator.sendBeacon && false) return; fetch(endpoint + '/statements', { method: 'POST', headers: headers(), body, keepalive: true }).catch(() => {}); } catch (e) {}
  };
  const stateUrl = () => endpoint + '/activities/state?activityId=' + encodeURIComponent(activityId) + '&agent=' + encodeURIComponent(JSON.stringify(actor)) + '&stateId=resume' + (reg ? '&registration=' + reg : '');
  L.putState = function (data) { if (!L.ok) return; try { fetch(stateUrl(), { method: 'PUT', headers: headers(), body: data, keepalive: true }).catch(() => {}); } catch (e) {} };
  L.getState = function () { return L.ready.then(ok => ok ? fetch(stateUrl(), { headers: headers() }).then(r => r.ok ? r.text() : '').catch(() => '') : ''); };
  window.LRS = L;
})();

// Die Galaxie: Station in der Mitte, jede Firma ein Planet, Agenten fliegen dorthin, wo sie gerade arbeiten.
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
export type WPlanet = { id: string; name: string; farbe: string; bau: number; haeuser: number };
export type WAgent = { id: string; farbe: string; ziel: string };
export type Zustand = { planeten: WPlanet[]; agenten: WAgent[]; aktiv: string };

const zufall = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
export const platz = (i: number) => { const w = i * 2.4 + .5, r = 7 + i * 1.55; return new T.Vector3(Math.cos(w) * r, Math.sin(i * 1.9) * 1.5, Math.sin(w) * r); };
const scheibe = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d')!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.35, '#ffffff55'); g.addColorStop(1, '#fff0'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); };

function planetForm(p: WPlanet) {
  const z = zufall(p.id), g = new T.IcosahedronGeometry(1, 9), pos = g.getAttribute('position') as T.BufferAttribute, n = pos.count, col = new Float32Array(n * 3);
  const w = Array.from({ length: 7 }, () => ({ d: new T.Vector3(z() - .5, z() - .5, z() - .5).normalize(), f: 1.6 + z() * 4.2, p: z() * 6 })); const h = (v: T.Vector3) => w.reduce((s, o, i) => s + Math.sin(v.dot(o.d) * o.f + o.p) / (1 + i * .35), 0) / 3;
  const land = new T.Color(p.farbe), meer = land.clone().offsetHSL(.48, -.12, 0).lerp(new T.Color('#06262b'), .72), gipfel = land.clone().lerp(new T.Color('#fff6dc'), .62), v = new T.Vector3(), a = new T.Vector3(), c = new T.Color();
  for (let i = 0; i < n; i += 3) { a.set(0, 0, 0); for (let j = 0; j < 3; j++) a.add(v.fromBufferAttribute(pos, i + j)); a.normalize(); const e = h(a); c.copy(e < .02 ? meer : e > .5 ? gipfel : land).offsetHSL(0, 0, (z() - .5) * .05); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3); }
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); const e = h(v.clone().normalize()); v.multiplyScalar(e < .02 ? 1 : 1 + Math.min(.2, (e - .02) * .2)); pos.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new T.BufferAttribute(col, 3)); g.computeVertexNormals(); return g;
}
function roboter(f: string) {
  const g = new T.Group(), haut = new T.MeshStandardMaterial({ color: f, roughness: .35, metalness: .25 }), dunkel = new T.MeshStandardMaterial({ color: '#0b2326', roughness: .3 }), licht = new T.MeshBasicMaterial({ color: '#fff8d8' });
  const k = new T.Mesh(new T.CapsuleGeometry(.12, .1, 4, 10), haut), kopf = new T.Mesh(new T.BoxGeometry(.28, .2, .22), haut), visier = new T.Mesh(new T.BoxGeometry(.22, .1, .02), dunkel); kopf.position.y = .24; visier.position.set(0, .24, .115); g.add(k, kopf, visier);
  for (const x of [-.055, .055]) { const e = new T.Mesh(new T.SphereGeometry(.022, 8, 8), licht); e.position.set(x, .24, .13); g.add(e); } const an = new T.Mesh(new T.CylinderGeometry(.008, .008, .12), dunkel); an.position.y = .4; const b = new T.Mesh(new T.SphereGeometry(.03, 8, 8), licht); b.position.y = .47; g.add(an, b);
  const s = new T.Mesh(new T.ConeGeometry(.06, .22, 8), new T.MeshBasicMaterial({ color: '#ffb52e', transparent: true, opacity: .8 })); s.rotation.x = Math.PI; s.position.y = -.26; s.name = 'duese'; g.add(s); return g;
}
export function starteWelt(ort: HTMLElement, waehle: (id: string) => void) {
  const r = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.domElement.setAttribute('aria-hidden', 'true'); ort.append(r.domElement); const schilder = document.createElement('div'); schilder.className = 'schilder'; ort.append(schilder);
  const s = new T.Scene(); s.background = new T.Color('#071c1f'); s.fog = new T.FogExp2('#071c1f', .011); const kam = new T.PerspectiveCamera(48, 1, .1, 400); kam.position.set(0, 9, 19);
  const st = new OrbitControls(kam, r.domElement); st.enableDamping = true; st.enablePan = false; st.minDistance = 3.2; st.maxDistance = 60; st.autoRotateSpeed = .35; const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches; st.autoRotate = !ruhig;
  s.add(new T.HemisphereLight('#d8fff0', '#17353a', 1.15)); const sonne = new T.DirectionalLight('#fff0cf', 2.4); sonne.position.set(8, 12, 9); s.add(sonne); const kern = new T.PointLight('#c8ff2e', 60, 26); s.add(kern);
  const glanz = scheibe(); const sp = (f: string, g: number, x: number, y: number, z: number, o: number) => { const q = new T.Sprite(new T.SpriteMaterial({ map: glanz, color: f, transparent: true, opacity: o, depthWrite: false, blending: T.AdditiveBlending, fog: false })); q.scale.setScalar(g); q.position.set(x, y, z); return q; };
  s.add(sp('#0f7a6a', 150, -60, 10, -90, .5), sp('#a3402a', 110, 80, -20, -70, .38), sp('#7a6a1a', 90, 10, 40, 95, .3));
  { const n = 2200, p = new Float32Array(n * 3), z = zufall('sterne'); for (let i = 0; i < n; i++) new T.Vector3(z() - .5, z() - .5, z() - .5).normalize().multiplyScalar(70 + z() * 110).toArray(p, i * 3); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); s.add(new T.Points(g, new T.PointsMaterial({ color: '#fff3d6', size: .5, map: glanz, transparent: true, depthWrite: false, fog: false }))); }
  // Genesis-Station
  const stat = new T.Group(); const metall = new T.MeshStandardMaterial({ color: '#f3e9c6', roughness: .4, metalness: .3 }), glas = new T.MeshStandardMaterial({ color: '#dfffd0', transparent: true, opacity: .2, roughness: .08, depthWrite: false }), lime = new T.MeshStandardMaterial({ color: '#c8ff2e', emissive: '#a5dd12', emissiveIntensity: 1.3, flatShading: true });
  const keim = new T.Mesh(new T.IcosahedronGeometry(.72, 1), lime); stat.add(new T.Mesh(new T.CapsuleGeometry(1.15, 1.1, 8, 28), glas), keim, sp('#c8ff2e', 6.5, 0, 0, 0, .55)); for (const y of [-1.75, 1.75]) { const d = new T.Mesh(new T.CylinderGeometry(.85, 1.15, .5, 24), metall); d.position.y = y; if (y > 0) d.rotation.x = Math.PI; stat.add(d); }
  const ringe = [2.35, 3.15].map((q, i) => { const g = new T.Group(); g.add(new T.Mesh(new T.TorusGeometry(q, .07, 8, 90), metall)); for (let k = 0; k < 6; k++) { const w = k / 6 * Math.PI * 2, m = new T.Mesh(new T.BoxGeometry(.38, .24, .3), k % 2 ? metall : new T.MeshStandardMaterial({ color: '#ff5c38', roughness: .4 })); m.position.set(Math.cos(w) * q, Math.sin(w) * q, 0); m.rotation.z = w; g.add(m); } g.rotation.x = Math.PI / 2 + (i ? .5 : -.25); stat.add(g); return g; }); s.add(stat);
  type P = { d: WPlanet; g: T.Group; kugel: T.Mesh; gitter: T.LineSegments; haus: T.Group; schild: HTMLButtonElement; ort: T.Vector3; bau: number }; const P = new Map<string, P>(); const A = new Map<string, { d: WAgent; g: T.Group; w: number; w0: number; v: number }>(); let z: Zustand = { planeten: [], agenten: [], aktiv: '' };
  const strahl = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(60 * 3), 3)), new T.PointsMaterial({ color: '#c8ff2e', size: .34, map: glanz, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); strahl.visible = false; strahl.frustumCulled = false; s.add(strahl);
  const frei = (o: T.Object3D) => o.traverse((x: any) => { x.geometry?.dispose(); if (x.material && !Array.isArray(x.material) && x.material !== metall) x.material.dispose(); });
  const weg = (id: string) => { const p = P.get(id); if (p) { s.remove(p.g); frei(p.g); p.schild.remove(); P.delete(id); } };
  function setze(n: Zustand) {
    z = n; for (const id of [...P.keys()]) if (!n.planeten.some(p => p.id === id)) weg(id);
    n.planeten.forEach((d, i) => {
      let p = P.get(d.id); if (p && p.d.farbe !== d.farbe) { weg(d.id); p = undefined; }
      if (!p) {
        const g = new T.Group(), f = planetForm(d), kugel = new T.Mesh(f, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .75 })); const gitter = new T.LineSegments(new T.WireframeGeometry(new T.IcosahedronGeometry(1.12, 2)), new T.LineBasicMaterial({ color: '#c8ff2e', transparent: true, opacity: .55 }));
        const haus = new T.Group(), h = zufall(d.id + 'h'); for (let k = 0; k < 14; k++) { const v = new T.Vector3(h() - .5, h() - .5, h() - .5).normalize(), b = new T.Mesh(new T.BoxGeometry(.07 + h() * .05, .16 + h() * .24, .07 + h() * .05), new T.MeshStandardMaterial({ color: '#fff3d6', emissive: d.farbe, emissiveIntensity: .35 })); b.position.copy(v).multiplyScalar(1.12); b.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); haus.add(b); }
        const hof = sp(d.farbe, 4.6, 0, 0, 0, .32); g.add(kugel, gitter, haus, hof); g.position.copy(platz(i)); g.scale.setScalar(1.25); s.add(g); const schild = document.createElement('button'); schild.type = 'button'; schild.onclick = () => waehle(d.id); schilder.append(schild); p = { d, g, kugel, gitter, haus, schild, ort: platz(i), bau: d.bau }; P.set(d.id, p); kugel.userData.id = d.id;
      }
      p.d = d; p.ort = platz(i); if (p.schild.textContent !== d.name) p.schild.textContent = d.name;
    });
    for (const [id, a] of A) if (!n.agenten.some(x => x.id === id)) { s.remove(a.g); frei(a.g); A.delete(id); }
    n.agenten.forEach((d, i) => { let a = A.get(d.id); if (!a || a.d.farbe !== d.farbe) { if (a) { s.remove(a.g); frei(a.g); } const g = roboter(d.farbe); g.scale.setScalar(1.7); a = { d, g, w0: i, w: i * 2.4, v: .16 }; g.position.set(Math.cos(a.w) * 4.6, 0, Math.sin(a.w) * 4.6); s.add(g); A.set(d.id, a); } a.d = d; });
  }
  let ziel: T.Vector3 | null = null, abstand = 0, nachflug: (() => void) | undefined; const fokus = (id: string, danach?: () => void, nah = 5) => { const p = P.get(id); ziel = p ? p.ort.clone() : new T.Vector3(); abstand = p ? nah : Math.max(17, 9 + z.planeten.length * 1.7) * (kam.aspect < .8 ? 1.35 : 1); nachflug = danach; if (ruhig) { st.target.copy(ziel); danach?.(); ziel = null; } };
  const strahler = new T.Raycaster(); let ab = [0, 0, 0]; const runter = (e: PointerEvent) => { ab = [e.clientX, e.clientY, performance.now()]; ziel = null; st.autoRotate = false; }; const rauf = (e: PointerEvent) => { if (Math.hypot(e.clientX - ab[0], e.clientY - ab[1]) > 8 || performance.now() - ab[2] > 500) return; const b = r.domElement.getBoundingClientRect(); strahler.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), kam); const t = strahler.intersectObjects([...P.values()].map(p => p.kugel))[0]; if (t) waehle(t.object.userData.id); };
  r.domElement.addEventListener('pointerdown', runter); r.domElement.addEventListener('pointerup', rauf);
  const masse = () => { const b = ort.clientWidth || 1, h = ort.clientHeight || 1; r.setSize(b, h); kam.aspect = b / h; kam.setViewOffset(b, h, 0, h * (b < 800 ? .15 : .1), b, h); }; const ro = new ResizeObserver(masse); ro.observe(ort); masse();
  const uhr = new T.Timer(); const v = new T.Vector3(), q = new T.Vector3(); let lauf = 0;
  const bild = (ms: number) => {
    lauf = requestAnimationFrame(bild); if (document.hidden) return; uhr.update(ms); const dt = Math.min(.05, uhr.getDelta()), t = ruhig ? 0 : uhr.getElapsed();
    keim.rotation.set(t * .4, t * .6, 0); keim.scale.setScalar(1 + Math.sin(t * 2) * .06); ringe[0].rotation.z = t * .12; ringe[1].rotation.z = -t * .08; kern.intensity = 60 + Math.sin(t * 2) * 12;
    for (const p of P.values()) { p.bau += (p.d.bau - p.bau) * Math.min(1, dt * 2.5); p.g.position.lerp(p.ort, Math.min(1, dt * 3)); p.kugel.rotation.y = p.haus.rotation.y = t * .09; p.gitter.rotation.y = -t * .3; const f = p.bau; const n = p.kugel.geometry.getAttribute('position').count; p.kugel.geometry.setDrawRange(0, Math.floor(n * Math.min(1, f + .04) / 3) * 3); (p.gitter.material as T.LineBasicMaterial).opacity = f > .985 ? 0 : .55; p.gitter.visible = f <= .985; p.haus.children.forEach((h, i) => { h.visible = f > .98 && i < p.d.haeuser; }); }
    for (const a of A.values()) { const p = P.get(a.d.ziel); a.w += dt * (p ? .9 : a.v) * (ruhig ? 0 : 1); const rad = p ? 2.25 : 4.5 + (a.w0 % 3) * .35; q.copy(p ? p.ort : v.set(0, 0, 0)); v.set(q.x + Math.cos(a.w) * rad, q.y + Math.sin(a.w * 1.7) * .7 + (p ? .4 : 0), q.z + Math.sin(a.w) * rad); const alt = a.g.position.clone(); a.g.position.lerp(v, Math.min(1, dt * 2.2)); alt.sub(a.g.position); if (alt.lengthSq() > 1e-6) a.g.rotation.y = Math.atan2(-alt.x, -alt.z); const d = a.g.getObjectByName('duese'); if (d) d.scale.y = .7 + Math.random() * .6; }
    const ak = P.get(z.aktiv); strahl.visible = !!ak; if (ak) { const b = strahl.geometry.getAttribute('position') as T.BufferAttribute; for (let i = 0; i < 60; i++) { const k = (i / 60 + t * .35) % 1; v.copy(ak.ort).multiplyScalar(k); b.setXYZ(i, v.x + Math.sin(k * 14 + t * 3 + i) * .14, v.y + Math.sin(k * Math.PI) * 1.4, v.z + Math.cos(k * 14 + t * 3 + i) * .14); } b.needsUpdate = true; }
    if (ziel) { st.target.lerp(ziel, Math.min(1, dt * 3.4)); v.copy(kam.position).sub(st.target); const l = v.length(), neu = l + (abstand - l) * Math.min(1, dt * 3.4); kam.position.copy(st.target).add(v.multiplyScalar(neu / l)); if (st.target.distanceTo(ziel) < .12 && Math.abs(neu - abstand) < .25) { ziel = null; const f = nachflug; nachflug = undefined; f?.(); } }
    st.update(); r.render(s, kam); const b = ort.clientWidth, h = ort.clientHeight;
    for (const p of P.values()) { v.copy(p.g.position); v.y -= 2; v.project(kam); const da = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; p.schild.style.visibility = da ? '' : 'hidden'; if (da) p.schild.style.transform = `translate(-50%,0) translate(${((v.x + 1) / 2 * b).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px)`; }
  };
  lauf = requestAnimationFrame(bild); fokus('');
  return { setze, fokus, ende() { cancelAnimationFrame(lauf); ro.disconnect(); st.dispose(); frei(s); glanz.dispose(); r.dispose(); r.forceContextLoss(); ort.replaceChildren(); } };
}

'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const M = './media/', PROPIOS = JUEGOS.filter(j => j.propio), por = id => JUEGOS.find(j => j.id === id);
const ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`, lim = (v, a, b) => Math.min(b, Math.max(a, v));
const leer = (k, d) => { try { return JSON.parse(localStorage.getItem('mfr.' + k) ?? 'null') ?? d } catch { return d } };
const guardar = (k, v) => { try { localStorage.setItem('mfr.' + k, JSON.stringify(v)) } catch {} };
let quieto = leer('ligero', matchMedia('(prefers-reduced-motion:reduce)').matches);
document.documentElement.classList.toggle('quieto', quieto);
let tAviso; const avisar = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2600) };
// Ejecuta un dibujo por fotograma solo mientras su elemento está en pantalla
function bucle(el, dibuja) {
  let visto = false, id = 0, antes = 0;
  const paso = t => { id = 0; dibuja(Math.min(.05, Math.max(0, t - antes) / 1000), t / 1000); antes = t; pide() };
  const pide = () => { if (visto && !id && !document.hidden) id = requestAnimationFrame(paso) };
  new IntersectionObserver(e => { visto = e[0].isIntersecting; antes = performance.now(); pide() }, { rootMargin: '80px' }).observe(el);
  document.addEventListener('visibilitychange', () => { antes = performance.now(); pide() });
}
const capas = (j, s = '-s') => `<img class="capa" src="${M}${j.id}-fondo${s}.webp" alt="" loading="lazy" decoding="async"><img class="capa" src="${M}${j.id}-figura${s}.webp" alt="" loading="lazy" decoding="async">`;

const portada = { i: 0, cambio: null, tema: null };
/* ---------- Barra ---------- */
{
  const nav = $('#menu'), b = $('#abrir-menu'), q = $('#quieto');
  const abrir = v => { nav.classList.toggle('abierto', v); b.setAttribute('aria-expanded', v); $('use', b).setAttribute('href', v ? '#i-x' : '#i-menu') };
  b.onclick = () => abrir(!nav.classList.contains('abierto'));
  nav.addEventListener('click', e => e.target.closest('a') && abrir(false));
  document.addEventListener('keydown', e => e.key === 'Escape' && abrir(false));
  const boton = (b, e, t) => { b.textContent = e; b.title = t; b.setAttribute('aria-label', t) };
  boton(q, quieto ? '🐢' : '🏃', quieto ? 'Activar las animaciones' : 'Reducir movimiento');
  q.onclick = () => { guardar('ligero', !quieto); location.reload() };
  const raiz = document.documentElement, pintaTema = () => {
    const o = raiz.classList.contains('oscuro'); boton($('#tema'), o ? '☀️' : '🌙', o ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro');
    $('meta[name=theme-color]').content = o ? '#090a10' : '#f6f7fc'; portada.tema?.();
  };
  $('#tema').onclick = () => { guardar('claro', !raiz.classList.toggle('oscuro')); pintaTema() };
  pintaTema();
  const obs = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('a', nav).forEach(a => a.hash === '#' + e.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')) }), { rootMargin: '-45% 0px -50%' });
  ['inicio', 'explorar', 'beta-testers', 'academia', 'sobre-mi'].forEach(i => obs.observe(document.getElementById(i)));
}

/* ---------- Portada ---------- */
{
  const minis = $('#minis'), tit = $('#titular'), DUR = 8;
  minis.innerHTML = PROPIOS.map(j => `<button type="button" aria-label="${j.nombre}" aria-pressed="false" style="--f:${j.foco};--c:${j.color}">${capas(j)}<i></i></button>`).join('');
  const bs = $$('button', minis); let t = 0, auto = !quieto, encima = false;
  function pon(i, usuario) {
    i = (i + PROPIOS.length) % PROPIOS.length;
    const j = PROPIOS[i], ant = portada.i; portada.i = i; t = 0;
    bs.forEach((b, k) => { b.setAttribute('aria-pressed', k === i); b.lastElementChild.style.transform = '' });
    minis.scrollTo({ left: bs[i].offsetLeft - minis.clientWidth / 2 + bs[i].clientWidth / 2, behavior: quieto ? 'auto' : 'smooth' });
    const texto = () => {
      $('#h-nombre').textContent = j.nombre; $('#h-resumen').textContent = j.resumen;
      $('#h-jugar').href = j.url; $('#h-jugar').style.setProperty('--b', j.color); $('#h-jugar').setAttribute('aria-label', 'Jugar a ' + j.nombre);
      tit.classList.remove('cambia');
    };
    if (ant === i && !usuario) return texto();
    if (ant === i) return;
    if (quieto) texto(); else { tit.classList.add('cambia'); setTimeout(texto, 330) }
    const r = $('#respaldo'); r.style.setProperty('--f', j.foco);
    $('.fondo', r).src = `${M}${j.id}-fondo.webp`; $('.figura', r).src = `${M}${j.id}-figura.webp`;
    portada.cambio?.(j);
  }
  bs.forEach((b, i) => b.onclick = () => pon(i, true));
  minis.addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pon(portada.i + d, true); bs[portada.i].focus() } });
  const p = $('#pausa'), pinta = () => { $('use', p).setAttribute('href', auto ? '#i-pausa' : '#i-play'); p.setAttribute('aria-label', auto ? 'Pausar el pase automático' : 'Reanudar el pase automático') };
  p.onclick = () => { auto = !auto; pinta() }; pinta();
  $('.portada-ui').addEventListener('focusin', e => encima = e.target.matches(':focus-visible')); $('.portada-ui').addEventListener('focusout', () => encima = false);
  $('#h-ficha').onclick = () => abrirFicha(PROPIOS[portada.i].id);
  // Deslizar con el dedo
  let x0, y0; const esc = $('.escena');
  esc.addEventListener('touchstart', e => { x0 = e.target.closest('.tira') ? null : e.touches[0].clientX; y0 = e.touches[0].clientY }, { passive: true });
  esc.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) pon(portada.i + (dx < 0 ? 1 : -1), true) });
  pon(0);
  if (!quieto) bucle(esc, dt => {
    const s = lim(scrollY / (innerHeight * .55), 0, 1); $('.portada-ui').style.opacity = 1 - s * 1.6; $('.velo').style.opacity = 1 - s;
    $('.portada-ui').style.visibility = s > .62 ? 'hidden' : '';
    if (auto && !encima && s < .1 && !$('#ficha').open) { t += dt; bs[portada.i].lastElementChild.style.transform = `scaleX(${lim(t / DUR, 0, 1)})`; if (t > DUR) pon(portada.i + 1) }
  });
}

/* ---------- Mundo de cubos con three.js ---------- */
async function mundo3d() {
  const T = await import('./lib/three.js'), lienzo = $('#mundo'), esc = $('.escena');
  const r = new T.WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' });
  r.setClearColor(0, 0);
  const escena = new T.Scene(), ALTO = 10, FOV = 30, D = ALTO / 2 / Math.tan(FOV * Math.PI / 360), cam = new T.PerspectiveCamera(FOV, 1, .1, 80);
  const carga = new T.TextureLoader(), cache = {};
  const tex = n => cache[n] ??= new Promise((ok, no) => carga.load(M + n + '.webp', t => { t.colorSpace = T.NoColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; r.initTexture(t); ok(t) }, undefined, no));
  const par = j => Promise.all([tex(j.id + '-fondo'), tex(j.id + '-figura')]);
  const v4 = () => ({ value: new T.Vector4() }), col = h => new T.Vector3(...[1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
  const U = { tA: { value: null }, tB: { value: null }, cA: { value: null }, cB: { value: null }, fA: v4(), fB: v4(), gA: v4(), gB: v4(), bA: { value: col('#f6f7fc') },
    uP: { value: 0 }, uS: { value: 0 }, uT: { value: 0 }, uM: { value: new T.Vector3(0, 0, 0) }, uO: { value: new T.Vector2() }, uOnda: { value: new T.Vector3(0, 0, 9) }, uDiag: { value: 1 }, uCelda: { value: .3 }, uVert: { value: 0 }, uC: { value: col('#c1ff46') }, uPx: { value: 1 } };
  const comun = `uniform sampler2D tA,tB,cA,cB;uniform vec4 fA,fB,gA,gB;uniform vec3 bA,uM,uOnda,uC;uniform vec2 uO;uniform float uP,uS,uT,uDiag,uCelda,uVert,uPx;
  vec2 enc(vec2 p,vec4 f){return vec2((p.x-f.x)/f.z,1.-(f.y-p.y)/f.w);}
  float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}`;
  const matMuro = new T.ShaderMaterial({ uniforms: U, transparent: false,
    vertexShader: comun + `attribute vec2 iPos;attribute vec3 iRnd;varying vec2 vP;varying float vLado,vMez,vLuz;
    mat3 giro(vec3 a,float g){float s=sin(g),c=cos(g),o=1.-c;return mat3(o*a.x*a.x+c,o*a.x*a.y+a.z*s,o*a.z*a.x-a.y*s,o*a.x*a.y-a.z*s,o*a.y*a.y+c,o*a.y*a.z+a.x*s,o*a.z*a.x+a.y*s,o*a.y*a.z-a.x*s,o*a.z*a.z+c);}
    void main(){float d=distance(iPos,uO)/uDiag,l=smoothstep(0.,1.,(uP-(d*.52+iRnd.x*.14))/.34);
      vec3 p=position*uCelda*1.004;float z=sin(3.14159*l)*(.8+iRnd.y*2.6);
      float g=3.14159*l;mat3 R=giro(vec3(0.,1.,0.),g);
      float h=exp(-pow(distance(iPos,uM.xy)/1.5,2.))*uM.z;z+=h*(.35+iRnd.z*.75);
      float o=distance(iPos,uOnda.xy)-uOnda.z*9.;z+=exp(-o*o*1.6)*max(0.,1.-uOnda.z*.75)*1.1;
      float s=clamp((uS-iRnd.x*.35)/.65,0.,1.);s=s*s;
      if(s>0.)R=giro(normalize(iRnd-.5+.01),s*7.*iRnd.y)*R;
      vec3 n=R*normal;p=R*p*(1.-smoothstep(.55,1.,s));
      vec3 c=vec3(iPos,-uCelda*.5+z);c+=vec3(iPos*.55+(iRnd.xy-.5)*7.,3.+iRnd.z*13.)*s;
      vLado=abs(normal.z);vMez=normal.z>.5?0.:normal.z<-.5?1.:l;
      vP=iPos+(vLado>.5?vec2(normal.z>0.?position.x:-position.x,position.y)*uCelda:vec2(0.));
      vLuz=mix(.5+.25*n.y,.45+.55*abs(n.z),vLado)+h*.22+max(0.,exp(-o*o*1.6)*(1.-uOnda.z*.75))*.35;
      gl_Position=projectionMatrix*viewMatrix*vec4(c+p,1.);}`,
    fragmentShader: comun + `varying vec2 vP;varying float vLado,vMez,vLuz;
    vec3 tono(sampler2D t,vec4 f,vec3 b){vec2 u=enc(vP,f);vec3 c=texture2D(t,clamp(u,.001,.999)).rgb;return mix(c,b,uVert*(1.-smoothstep(0.,.4,u.y)));}
    void main(){vec3 c=mix(tono(tA,fA,bA),tono(tB,fB,bA),step(.5,vMez));gl_FragColor=vec4(c*vLuz,1.);}` });
  // Personaje recortado: flota por delante y se disuelve en píxeles al cambiar
  const ZF = 2.6, matFig = new T.ShaderMaterial({ uniforms: U, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: comun + `varying vec2 vP;uniform vec2 uV;void main(){vP=position.xy;float e=${((D - ZF) / D).toFixed(5)};float s=1.+uS*uS*1.6;gl_Position=projectionMatrix*viewMatrix*vec4(position.xy*e*s,${ZF}+uS*3.,1.);}`,
    fragmentShader: comun + `varying vec2 vP;void main(){vec2 p=vP;p.y-=sin(uT*1.1)*.07;float k=uP<.5?uP*2.4:max(0.,(1.-uP)*2.-.1);
      vec2 q=floor(p/uCelda*2.);float n=azar(q);if(n<k)discard;
      p.x+=(uP<.5?-1.:1.)*k*k*(n-.2)*1.4;
      vec4 f=uP<.5?gA:gB;vec2 u=enc(p,f);if(u.x<.002||u.x>.998||u.y<.002||u.y>.998)discard;
      vec4 c=uP<.5?texture2D(cA,u):texture2D(cB,u);c.a*=mix(1.,smoothstep(.0,.13,u.y),uVert)*(1.-smoothstep(.35,.8,uS));gl_FragColor=c;}` });
  const nP = 110, gP = new T.BufferGeometry(), pos = new Float32Array(nP * 3), rn = new Float32Array(nP);
  for (let i = 0; i < nP; i++) { pos.set([Math.random(), Math.random(), Math.random()], i * 3); rn[i] = Math.random() }
  gP.setAttribute('position', new T.BufferAttribute(pos, 3)); gP.setAttribute('aR', new T.BufferAttribute(rn, 1));
  const uW = { value: 10 }, matPol = new T.ShaderMaterial({ uniforms: { ...U, uW }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: comun + `attribute float aR;uniform float uW;varying float vA;void main(){vec3 p=vec3((fract(position.x+sin(uT*.1+aR*6.)*.03)-.5)*uW*1.1,(fract(position.y+uT*(.012+aR*.03))-.5)*11.,position.z*6.+.5);p.z+=uS*10.*aR;vA=(.35+.65*sin(uT*(1.+aR*2.)+aR*40.)*.5+.3)*(1.-uS);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=uPx*(1.5+aR*5.)*18./-v.z;}`,
    fragmentShader: comun + `varying float vA;void main(){gl_FragColor=vec4(uC,vA);}` });
  const polvo = new T.Points(gP, matPol); polvo.frustumCulled = false; polvo.renderOrder = 3; escena.add(polvo);
  let muro, fig, W, prog = false, cola = null, actual = PROPIOS[portada.i];
  const encaje = (j, v, v2) => { const vert = W < ALTO, h = vert ? ALTO * .6 : Math.max(ALTO, W / 2.4), w = h * 2.4, x = lim((vert ? .5 : .68) * W - j.foco * w, W - w, 0); const s = vert ? 1.02 : 1.05; v.value.set(x - W / 2 - w * (s - 1) / 2, ALTO / 2 + h * (s - 1) / 2, w * s, h * s); const e = vert ? .84 : .9, q = v.value; v2.value.set(q.x + j.foco * q.z * (1 - e), q.y - q.w * (1 - e) - .02, q.z * e, q.w * e) };
  function medir() {
    const w = esc.clientWidth, h = esc.clientHeight; if (!w || !h) return;
    r.setPixelRatio(Math.min(devicePixelRatio, w < 700 ? 1.8 : 2)); r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); W = ALTO * w / h; uW.value = W; U.uPx.value = r.getPixelRatio();
    U.uVert.value = W < ALTO ? 1 : 0; const filas = 30, c = ALTO / filas, cols = Math.ceil(W / c / 2) * 2, n = (filas + 6) * (cols + 6);
    U.uCelda.value = c; U.uDiag.value = Math.hypot(W, ALTO); encaje(actual, U.fA, U.gA); encaje(cola || actual, U.fB, U.gB);
    if (muro) { escena.remove(muro, fig); muro.geometry.dispose(); muro.dispose(); fig.geometry.dispose() }
    const g = new T.BoxGeometry(1, 1, 1), a = new Float32Array(n * 2), b = new Float32Array(n * 3).map(Math.random); let k = 0;
    for (let y = 0; y < filas + 6; y++) for (let x = 0; x < cols + 6; x++) { a[k++] = (x - (cols + 5) / 2) * c; a[k++] = (y - (filas + 5) / 2) * c }
    g.setAttribute('iPos', new T.InstancedBufferAttribute(a, 2)); g.setAttribute('iRnd', new T.InstancedBufferAttribute(b, 3));
    muro = new T.InstancedMesh(g, matMuro, n); muro.frustumCulled = false; fig = new T.Mesh(new T.PlaneGeometry(W * 1.2, ALTO * 1.1), matFig); fig.frustumCulled = false; fig.renderOrder = 2; escena.add(muro, fig);
  }
  const [f0, c0] = await par(actual); U.tA.value = U.tB.value = f0; U.cA.value = U.cB.value = c0;  U.uC.value = col(actual.color); medir();
  new ResizeObserver(medir).observe(esc);
  async function cambia(j) {
    const [f, c] = await par(j); if (PROPIOS[portada.i] !== j) return;
    if (prog) { U.tA.value = U.tB.value; U.cA.value = U.cB.value; U.fA.value.copy(U.fB.value); U.gA.value.copy(U.gB.value); actual = cola }
    cola = j; U.tB.value = f; U.cB.value = c; encaje(j, U.fB, U.gB); U.uC.value = col(j.color); U.uP.value = 0; prog = true;
    U.uO.value.set(W * .22 * (Math.random() < .5 ? -1 : 1), (Math.random() - .5) * 6);
    par(PROPIOS[(portada.i + 1) % PROPIOS.length]);
  }
  portada.cambio = cambia;
  portada.tema = () => U.bA.value = col(document.documentElement.classList.contains('oscuro') ? '#090a10' : '#f6f7fc'); portada.tema();
  let mx = 0, my = 0, cx = 0, cy = 0, hov = 0; const mundo = e => { const b = esc.getBoundingClientRect(); return [(e.clientX - b.left) / b.width - .5, .5 - (e.clientY - b.top) / b.height] };
  esc.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return;[mx, my] = mundo(e); hov = 1 });
  esc.addEventListener('pointerleave', () => { hov = 0; mx = my = 0 });
  esc.addEventListener('pointerdown', e => { if (e.target.closest('a,button')) return; const [x, y] = mundo(e); U.uOnda.value.set(x * W, y * ALTO, 0) });
  addEventListener('deviceorientation', e => { if (e.gamma == null || hov) return; mx = lim(e.gamma / 50, -.5, .5); my = lim((e.beta - 45) / -70, -.5, .5) });
  lienzo.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('con3d'));
  let listo = false;
  bucle(esc, (dt, t) => {
    U.uT.value = t % 1000; U.uS.value = lim(scrollY / (innerHeight * .55), 0, 1);
    if (prog) { U.uP.value += dt / 1.5; if (U.uP.value >= 1) { U.uP.value = 0; prog = false; actual = cola; U.tA.value = U.tB.value; U.cA.value = U.cB.value; U.fA.value.copy(U.fB.value); U.gA.value.copy(U.gB.value) } }
    U.uOnda.value.z += dt;
    const q = 1 - Math.exp(-dt * 4), qx = hov || mx ? mx : Math.sin(t * .4) * .18; cx += (qx - cx) * q; cy += (my - cy) * q;
    const m = U.uM.value; m.x += (mx * W - m.x) * q * 1.6; m.y += (my * ALTO - m.y) * q * 1.6; m.z += (hov - m.z) * q;
    cam.position.set(cx * 3.4, cy * 2, D); cam.lookAt(0, 0, 0); r.render(escena, cam);
    if (!listo) { listo = true; document.documentElement.classList.add('con3d') }
  });
  setTimeout(() => par(PROPIOS[(portada.i + 1) % PROPIOS.length]), 1200);
}
if (!quieto) mundo3d().catch(() => {});

/* ---------- Catálogo y favoritos ---------- */
const favs = new Set(leer('favoritos', []).filter?.(por) ?? []);
{
  const carta = j => `<article class="carta" data-id="${j.id}" style="--f:${j.foco ?? .5};--base:${j.base ?? '#14151f'}">
    <button type="button" class="arte" data-ficha="${j.id}" aria-label="Ver ficha de ${j.nombre}"><span class="lamina">${j.propio ? `<span class="marco"><img class="capa" src="${M}${j.id}-fondo-s.webp" alt="" loading="lazy" decoding="async"></span><span class="sale"><img class="capa" src="${M}${j.id}-figura-s.webp" alt="" loading="lazy" decoding="async"></span>` : `<span class="marco"><img src="${M}${j.capturas[0]}" alt="" loading="lazy" decoding="async"></span>`}${j.nuevo ? '<span class="nuevo">Nuevo</span>' : ''}</span></button>
    <button type="button" class="fav" data-fav="${j.id}" aria-label="Guardar en mi colección: ${j.nombre}" aria-pressed="${favs.has(j.id)}">${ico('fav')}</button>
    <div class="datos"><div><h4>${j.nombre}</h4><span>${j.genero}</span></div><a class="jugar" href="${j.url}" target="_blank" rel="noopener" aria-label="Jugar a ${j.nombre}">${ico('play')}</a></div></article>`;
  $('#propios').innerHTML = PROPIOS.map(carta).join('');
  $('#de-aula').innerHTML = JUEGOS.filter(j => !j.propio).map(carta).join('') + '<a class="invita" href="#academia">¿Quieres aprender a hacer juegos como estos?<span>Ver la academia</span></a>';
  const F = [['todos', 'Todos'], ['nuevos', 'Nuevos'], ['aula', 'De clase'], ['favs', 'Mi colección']]; let filtro = 'todos';
  $('#filtros').innerHTML = F.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false">${t}</button>`).join('');
  const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), busca = $('#buscar');
  window.filtrar = k => {
    if (k) filtro = k; const q = plano(busca.value.trim()); let n = 0;
    $$('.carta').forEach(c => { const j = por(c.dataset.id), v = (filtro === 'todos' || filtro === 'nuevos' && j.nuevo || filtro === 'aula' && !j.propio || filtro === 'favs' && favs.has(j.id)) && plano(j.nombre + ' ' + j.genero + ' ' + j.resumen).includes(q); c.hidden = !v; n += v });
    $$('#filtros button').forEach(b => { b.setAttribute('aria-pressed', b.dataset.k === filtro); if (b.dataset.k === 'favs') b.textContent = `Mi colección (${favs.size})` });
    $('.invita').hidden = !!q || filtro === 'favs'; $('#propios').hidden = !$$('#propios .carta:not([hidden])').length; $('#bloque-aula').hidden = !$$('#de-aula .carta:not([hidden])').length;
    const v = $('#vacio'); v.hidden = n > 0; v.textContent = filtro === 'favs' && !favs.size ? 'Tu colección está vacía. Pulsa el corazón de un juego para guardarlo aquí.' : 'Ningún juego coincide. Prueba con otro nombre o cambia el filtro.';
  };
  $('#filtros').onclick = e => e.target.dataset.k && filtrar(e.target.dataset.k); busca.oninput = () => filtrar(); filtrar();
  $('#azar').onclick = () => abrirFicha(JUEGOS[Math.random() * JUEGOS.length | 0].id);
  document.addEventListener('click', e => {
    const f = e.target.closest('[data-fav]'), d = e.target.closest('[data-ficha]');
    if (f) { const id = f.dataset.fav, si = !favs.has(id); si ? favs.add(id) : favs.delete(id); guardar('favoritos', [...favs]); $$(`[data-fav="${id}"]`).forEach(b => b.setAttribute('aria-pressed', si)); filtrar(); avisar(si ? 'Guardado en tu colección' : 'Quitado de tu colección') }
    else if (d) abrirFicha(d.dataset.ficha);
  });
  if (!quieto && matchMedia('(hover:hover) and (pointer:fine)').matches) $$('.arte').forEach(a => {
    const l = $('.lamina', a), j = por(a.dataset.ficha); let rel, k = 0;
    a.addEventListener('pointermove', e => { const b = a.getBoundingClientRect(); l.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 18 + 'deg'); l.style.setProperty('--rx', (.5 - (e.clientY - b.top) / b.height) * 14 + 'deg') });
    a.addEventListener('pointerleave', () => { l.style.setProperty('--rx', '0deg'); l.style.setProperty('--ry', '0deg'); clearInterval(rel); if (!j.propio) $('img', l).src = M + j.capturas[k = 0] });
    if (!j.propio && j.capturas.length > 1) a.addEventListener('pointerenter', () => { clearInterval(rel); rel = setInterval(() => $('img', l).src = M + j.capturas[k = (k + 1) % j.capturas.length], 1100) });
  });
}

/* ---------- Ficha ---------- */
function abrirFicha(id) {
  const j = por(id), d = $('#ficha'); if (!j) return;
  const fotos = (j.propio ? [`<div style="--f:${j.foco};background:${j.base}">${capas(j, '')}</div>`] : []).concat(j.capturas.map((c, i) => `<img src="${M}${c}" alt="Captura ${i + 1} de ${j.nombre}">`));
  
  d.innerHTML = `<div class="pasos">${fotos.length > 1 ? `<button type="button" class="redondo" data-p="-1" aria-label="Imagen anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="redondo" data-p="1" aria-label="Imagen siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button>` : ''}<button type="button" class="redondo" data-cerrar aria-label="Cerrar">${ico('x')}</button></div>
  <div class="galeria" tabindex="0" aria-label="Imágenes de ${j.nombre}">${fotos.join('')}</div>
  <div class="ficha-c"><h2 id="f-nombre">${j.nombre}</h2><p class="meta">${j.genero}, hecho con ${j.motor}</p><p class="grande">${j.resumen}</p>${j.detalles !== j.resumen ? `<p>${j.detalles}</p>` : ''}<h3>Cómo se juega</h3><p>${j.controles}</p>
  <div class="acciones"><a class="boton" href="${j.url}" target="_blank" rel="noopener">${ico('play')}Jugar</a>${j.tutorial ? `<a class="boton hueco" href="${j.tutorial}" target="_blank" rel="noopener">Ver tutoriales</a>` : ''}<button type="button" class="boton hueco" data-copia>Copiar enlace</button></div></div>`;
  d.showModal(); d.scrollTop = 0;
  const g = $('.galeria', d), mueve = n => g.scrollBy({ left: n * g.clientWidth, behavior: quieto ? 'auto' : 'smooth' });
  d.onclick = e => { const p = e.target.closest('[data-p]'); if (e.target === d || e.target.closest('[data-cerrar]')) d.close(); else if (p) mueve(+p.dataset.p); else if (e.target.closest('[data-copia]')) navigator.clipboard.writeText(j.url).then(() => avisar('Enlace copiado'), () => avisar(j.url)) };
}

/* ---------- Beta testers ---------- */
{
  const d = $('#dias'), alt = [30, 42, 34, 50, 44, 58, 48, 40, 54, 62, 52, 66, 60, 74];
  d.innerHTML = alt.map((h, i) => `<span style="height:${h * .82}%">${i + 1}</span>`).join('') + `<img src="${M}robot.webp" alt="" width="306" height="320">`;
  const ss = $$('span', d), r = $('img', d); let v = quieto ? 13 : 0;
  const coloca = p => { const i = Math.min(13, Math.floor(p)), f = p - i, a = ss[i], b = ss[Math.min(13, i + 1)], cx = s => s.offsetLeft + s.offsetWidth / 2, y = a.offsetHeight + (b.offsetHeight - a.offsetHeight) * f + Math.sin(f * Math.PI) * d.offsetHeight * .16; r.style.transform = `translate(${cx(a) + (cx(b) - cx(a)) * f - r.offsetWidth / 2}px,${-y}px) rotate(${Math.sin(f * Math.PI) * 10}deg)`; ss.forEach((s, k) => s.classList.toggle('si', k <= i)) };
  if (quieto) { const o = () => coloca(13); r.onload = o; addEventListener('resize', o); o() }
  else bucle(d, dt => { const b = d.getBoundingClientRect(), m = lim((innerHeight * .92 - b.top) / (innerHeight * .72), 0, 1) * 13; v += (m - v) * Math.min(1, dt * 6); if (Math.abs(m - v) < .01) v = m; coloca(v) });
  const f = $('#f-beta'), cs = $$('input,textarea', f), E = $('#b-estado');
  try { const p = JSON.parse(sessionStorage.getItem('mfr.beta') || '{}'); cs.forEach(c => c.value = p[c.id] ?? '') } catch {}
  f.oninput = () => { try { sessionStorage.setItem('mfr.beta', JSON.stringify(Object.fromEntries(cs.map(c => [c.id, c.value])))) } catch {} };
  f.onsubmit = e => {
    e.preventDefault(); const [a, m, t] = cs.map(c => c.value.trim()), as = 'Solicitud beta tester: ' + a, cu = `Nombre o apodo: ${a}\nCorreo de Google: ${m}\n\n${t}`;
    if (e.submitter?.value === 'copiar') navigator.clipboard.writeText(`Para: frmoisesfr.dev@gmail.com\nAsunto: ${as}\n\n${cu}`).then(() => E.textContent = 'Solicitud copiada. Pégala en un correo para frmoisesfr.dev@gmail.com.', () => E.textContent = 'El navegador no ha permitido copiar. Escribe a frmoisesfr.dev@gmail.com.');
    else { location.href = `mailto:frmoisesfr.dev@gmail.com?subject=${encodeURIComponent(as)}&body=${encodeURIComponent(cu)}`; E.textContent = 'Revisa el borrador en tu aplicación de correo y envíalo. Si no se abre, pulsa «Copiar solicitud».' }
  };
}

/* ---------- Academia ---------- */
{
  const L = { metroid: 'Plataformas y coleccionables', isla: 'Cámaras y puesta en escena', escena3d: 'Primer escenario y prefabs', atardecer: 'Iluminación y partículas' };
  $('#lecciones').innerHTML = Object.entries(L).map(([id, t]) => { const j = por(id); return `<article><img src="${M}${j.capturas[0]}" alt="Captura de ${j.nombre}" loading="lazy" width="1480" height="925"><h4>${t}</h4><p>Con el proyecto ${j.nombre}</p><a href="${j.tutorial}" target="_blank" rel="noopener" aria-label="Ver tutoriales de ${j.nombre}">Ver tutoriales</a><a href="${j.url}" target="_blank" rel="noopener" aria-label="Probar ${j.nombre}">Probar</a></article>` }).join('');
  const c = $('#cine'), v = $('#viaje');
  if (quieto) { c.style.setProperty('--c', '0%'); c.style.height = '100svh' }
  else { bucle(c, () => { const p = lim(-(c.getBoundingClientRect().top - innerHeight * .35) / (innerHeight * .8), 0, 1); c.style.setProperty('--c', (1 - p) * 16 + '%'); c.style.setProperty('--t', lim((p - .45) / .35, 0, 1)) }); new IntersectionObserver(e => e[0].isIntersecting ? v.play().catch(() => {}) : v.pause()).observe(c) }
}

/* ---------- Enlaces antiguos que siguen funcionando ---------- */
{
  const ruta = () => { const k = { '#aula': 'aula', '#coleccion': 'favs' }[location.hash]; if (k) { filtrar(k); $('#explorar').scrollIntoView() } };
  addEventListener('hashchange', ruta); ruta();
  if ('serviceWorker' in navigator && location.hostname.endsWith('github.io')) addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

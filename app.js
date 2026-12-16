// ProsthoPlan — corre inteiramente no navegador: as fotos e os casos ficam guardados apenas neste dispositivo.

import { GUIDE_PHOTOS, GUIDE_CRIT, guideArt } from './guide.js?v=81';

// ================= utilitários =================
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (v, d = 1) => Number(v).toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const parseNum = v => { if (v == null || v === '') return null; const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const today = () => new Date().toISOString().slice(0, 10);
const fmtDate = d => new Date(d).toLocaleDateString('pt-PT', { day: '2-digit', month: 'short', year: 'numeric' });
const coarse = matchMedia('(pointer: coarse)').matches;
const Q = left => left ? '2Q' : '1Q';
const byName = (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true });

// ================= protocolo fotográfico =================
const SLOTS = [
  { id: 'rep', t: 'Face — boca fechada', d: 'DVO pelos terços da face', face: true, exp: 'fechada' },
  { id: 'entre', t: 'Face — repouso / boca semiaberta', d: 'posição do bordo incisal do IC', face: true, exp: 'semi', groups: ['rest'] },
  { id: 'sorA', t: 'Face — sorriso máximo', d: 'margem cervical do IC e corredores bucais', face: true, exp: 'sorriso', lines: true, groups: ['lm', 'pl', 'cb', 'smile'] },
  { id: 'afast', t: 'Face — com afastadores, dentes em oclusão', d: 'linha média, plano oclusal e proporções dentárias', face: true, exp: 'afast', lines: true, groups: ['lm', 'pl', 'teeth'] },
  { id: 'cuRep', t: 'Close-up — repouso', alignTo: ['entre', 'rep'] },
  { id: 'cuSor', t: 'Close-up — sorriso', alignTo: ['sorA', 'afast'] },
  { id: 'ioF', t: 'Intraoral — frontal', alignTo: ['afast', 'sorA'] },
  { id: 'ioE', t: 'Intraoral — lateral esquerda' },
  { id: 'ioD', t: 'Intraoral — lateral direita' },
  { id: 'pRep', t: 'Perfil direito — boca fechada', d: 'suporte labial: ângulo nasolabial e linha E', profile: true, exp: 'perfilD', lines: true, groups: ['prof'] },
  { id: 'pSorD', t: 'Perfil direito — sorriso', profile: true, exp: 'perfilD' },
  { id: 'pSorE', t: 'Perfil esquerdo — sorriso', profile: true, exp: 'perfilE' },
];
// Fotos adicionais (fora do protocolo): guardadas com id «x_…», mostradas e exportadas depois das 12 do protocolo.
const isExtra = id => /^x_/.test(id);
const extraIds = (s = sess()) => Object.keys(s.photos).filter(isExtra).sort((a, b) => (s.photos[a].added || 0) - (s.photos[b].added || 0) || a.localeCompare(b));
const slotOf = id => SLOTS.find(s => s.id === id) || (isExtra(id) ? { id, t: 'Foto adicional', extra: true } : undefined);
const slotNum = id => isExtra(id) ? SLOTS.length + extraIds().indexOf(id) + 1 : SLOTS.findIndex(s => s.id === id) + 1;
const CAT_LBL = { fechada: 'face de boca fechada', semi: 'face em repouso / boca semiaberta', sorriso: 'face a sorrir', afast: 'face com afastadores', perfilD: 'perfil direito', perfilE: 'perfil esquerdo' };

// grupos de pontos: need = pontos que o utilizador marca (guiado); auto = colocados pela deteção facial
const GROUPS = {
  lm: { t: 'Linha média dentária', letter: 'L', col: '#35d0ff', auto: [], need: [
    ['M1', 'LM topo', 'Linha média — topo', 'Toque na papila / contacto mais cervical entre 11 e 21.'],
    ['M2', 'LM base', 'Linha média — base', 'Toque na ameia incisal entre 11 e 21.']] },
  pl: { t: 'Plano oclusal', letter: 'P', col: '#ff5fa2', auto: [], need: [
    ['P1', '13', 'Cúspide do 13', 'Toque na ponta da cúspide do 13 (à esquerda na imagem).'],
    ['P2', '23', 'Cúspide do 23', 'Toque na ponta da cúspide do 23 (à direita na imagem).']] },
  cb: { t: 'Corredor bucal', letter: 'C', col: '#7be36b', auto: ['C1', 'C2'], need: [
    ['D1', 'último 1Q', 'Último dente visível — 1Q', 'Toque na face vestibular mais lateral do último dente visível à esquerda na imagem (lado direito do paciente).'],
    ['D2', 'último 2Q', 'Último dente visível — 2Q', 'Toque na face vestibular mais lateral do último dente visível à direita na imagem.']] },
  rest: { t: 'Exposição em repouso', letter: 'R', col: '#c58bff', auto: ['RL'], need: [
    ['RI', 'bordo IC', 'Bordo incisal do IC', 'Toque no bordo incisal do 11 ou do 21 visível em repouso e indique abaixo qual dos dois marcou.']] },
  smile: { t: 'Exposição no sorriso', letter: 'S', col: '#c58bff', auto: ['SL'], need: [
    ['SI', 'bordo 11', 'Bordo incisal do 11', 'Toque no ponto médio do bordo incisal do 11.'],
    ['SZ', 'zénite 11', 'Zénite gengival do 11', 'Toque no ponto mais apical da margem gengival do 11. Se o lábio o cobrir, use «Zénite não visível».']] },
  teeth: { t: 'Dentes anteriores', letter: 'D', col: '#ffb347', auto: [], need: [
    ['T0', '13 dist.', 'Face distal do 13', 'Toque no limite distal visível do 13 (à esquerda na imagem).'],
    ['T1', '13|12', 'Contacto 13 | 12', 'Toque no ponto de contacto entre 13 e 12.'],
    ['T2', '12|11', 'Contacto 12 | 11', 'Toque no ponto de contacto entre 12 e 11.'],
    ['T3', '11|21', 'Contacto 11 | 21', 'Toque no ponto de contacto entre 11 e 21.'],
    ['T4', '21|22', 'Contacto 21 | 22', 'Toque no ponto de contacto entre 21 e 22.'],
    ['T5', '22|23', 'Contacto 22 | 23', 'Toque no ponto de contacto entre 22 e 23.'],
    ['T6', '23 dist.', 'Face distal do 23', 'Toque no limite distal visível do 23 (à direita na imagem).'],
    ['Z1', 'zén. 11', 'Zénite do 11', 'Toque no ponto mais apical da margem gengival do 11.'],
    ['I1', 'bordo 11', 'Bordo incisal do 11', 'Toque no ponto médio do bordo incisal do 11.'],
    ['Z2', 'zén. 21', 'Zénite do 21', 'Toque no ponto mais apical da margem gengival do 21.'],
    ['I2', 'bordo 21', 'Bordo incisal do 21', 'Toque no ponto médio do bordo incisal do 21.']] },
  can: { t: 'Margens dos caninos', letter: 'K', col: '#ffd84a', auto: [], need: [
    ['K1', 'zén. 13', 'Zénite do 13', 'Toque no ponto mais apical da margem gengival do 13 (à esquerda na imagem).'],
    ['K2', 'zén. 23', 'Zénite do 23', 'Toque no ponto mais apical da margem gengival do 23 (à direita na imagem).']] },
  prof: { t: 'Perfil', letter: 'F', col: '#ff8a5c', auto: [], need: [
    ['PN', 'Prn', 'Ponta do nariz', 'Toque no ponto mais anterior do nariz (pronasal).'],
    ['CM', 'Cm', 'Columela', 'Toque no ponto mais anterior da columela, logo acima do subnasal.'],
    ['SN', 'Sn', 'Subnasal', 'Toque no ponto onde a columela encontra o lábio superior.'],
    ['LS', 'Ls', 'Lábio superior', 'Toque no ponto mais anterior do lábio superior.'],
    ['PG', "Pog'", 'Pogónio mole', 'Toque no ponto mais anterior do mento.'],
    ['ME', "Me'", 'Mento mole', 'Toque no ponto mais inferior do contorno do mento.']] },
};
const NEED = {};
for (const [g, G] of Object.entries(GROUPS)) for (const [k, lbl, name, ins] of G.need) NEED[k] = { g, lbl, name, ins };
const KEY_G = { ...Object.fromEntries(Object.entries(NEED).map(([k, v]) => [k, v.g])), C1: 'cb', C2: 'cb', RL: 'rest', SL: 'smile' };
const AUTO_LBL = { E: 'bipupilar', F: 'linha média facial', C1: 'comissura', C2: 'comissura', RL: 'lábio sup.', SL: 'lábio sup.', S1: 'escala', S2: 'escala' };
const colOf = k => k === 'E' || k === 'F' ? '#ffffff' : k === 'S1' || k === 'S2' ? '#ffd84a' : GROUPS[KEY_G[k]].col;
const letterOf = k => k === 'E' || k === 'F' ? '' : k === 'S1' || k === 'S2' ? '↔' : GROUPS[KEY_G[k]].letter;
const TARGET = '#b6f36a';
const PHOTO_BG = '#777777'; // cinzento neutro 18%: à volta das fotos na app (o PowerPoint mantém o fundo preto do template)

const INFO_FIELDS = [['paciente', 'Paciente'], ['codigo', 'Código do paciente', 'usado ao anonimizar'], ['pedido', 'Pedido'], ['tratamento', 'Tratamento'], ['arcada', 'Arcada'], ['material', 'Material'], ['ndentes', 'Número de Dentes']];
const CONS = [['cor', 'Cor', ''], ['forma', 'Forma dos dentes', 'Manter'], ['largura', 'Largura dos dentes', 'Manter'], ['bordo', 'Bordo incisal (IC)', 'Manter'], ['margem', 'Margem cervical (IC)', 'Manter'], ['dvo', 'DVO', 'Manter'], ['linhaMedia', 'Linha média', ''], ['corredor', 'Corredor bucal', ''], ['plano', 'Plano oclusal', ''], ['suporte', 'Suporte labial', ''], ['desenho', 'Ajustes ao desenho', ''], ['notas', 'Notas', '']];
const VITA = ['BL1', 'BL2', 'BL3', 'BL4', 'A1', 'A2', 'A3', 'A3.5', 'A4', 'B1', 'B2', 'B3', 'B4', 'C1', 'C2', 'C3', 'C4', 'D2', 'D3', 'D4'];
const ESQUEMAS = ['Proteção mútua (guia canina)', 'Função de grupo', 'Oclusão balanceada bilateral', 'Manter atual'];
const BRUX_DEF = { incl: '25', bennett: '20' }; // articulador para bruxómanos (editáveis)
const DEFAULT_PHRASES = ['Peço vídeo validação sff', 'Utilizar valores de inclinação condilar e ângulo de Bennett no articulador para bruxómanos'];

const RULES = {
  lmMm: [1.5, 'Linha média: desvio (mm)'], lmDeg: [0, 'Linha média: inclinação (°)'], plDeg: [1, 'Plano oclusal: inclinação (°)'],
  cbMax: [25, 'Corredor bucal total máximo (%)'], cbMin: [0, 'Corredor bucal total mínimo (%) — preferência clínica'],
  restTol: [1, 'Exposição em repouso: tolerância ao alvo (mm)'], ging: [.5, 'Exposição gengival no sorriso (mm)'],
  whMin: [75, 'IC largura/altura mínima (%)'], whMax: [85, 'IC largura/altura máxima (%)'],
  lcMin: [60, 'Lateral/central mínimo (%)'], lcMax: [75, 'Lateral/central máximo (%)'],
  symW: [0, 'Assimetria de largura 11/21 (mm)'], symZ: [0, 'Desnível de margens 11/21 (mm) — critério clínico'], symI: [0, 'Desnível de bordos 11/21 (mm) — critério clínico'],
  nlMin: [90, 'Ângulo nasolabial mínimo (°)'], nlMax: [110, 'Ângulo nasolabial máximo (°)'], eTol: [2, 'Linha E: tolerância (mm) — critério clínico'],
  terTol: [10, 'Terços faciais: diferença tolerada (%) — critério clínico'],
};
const IRIS_MM = 11.7;     // diâmetro horizontal médio da íris
const MAX_SIDE = 2400;
// limiares de classificação automática e de qualidade (calibrados com fotos de protocolo)
const CLS = { prof: 0.55, closedGap: 0.06, retrGap: 0.30, retrSmile: 0.45, semiJaw: 0.12, maxSmileW: 2.0, blur: 60, yawWarn: 0.12, backdrop: 0.8, minSide: 800 };

// ================= estado =================
const S = { c: null, step: 'caso', imgs: new Map(), settings: { rules: {}, phrases: [...DEFAULT_PHRASES], exp: { marks: false, sim: false, anon: false } }, cmp: null };
const sess = () => S.c.sessions[S.c.si];
const bk = (sid, slot, cid = S.c.id) => `${cid}|${sid}|${slot}`;
const imgOf = (s, slot) => S.imgs.get(bk(s.id, slot));
const rule = k => { const v = parseNum(S.settings.rules[k]); return v ?? RULES[k][0]; };
// Limiar 0 = tolerância zero: qualquer diferença visível (acima da precisão mostrada, 0,05) gera proposta, sem dividir por zero.
const over = (v, t) => t > 0 ? v >= t : v > 0.05;
const ratio = (v, t) => t > 0 ? v / t : (v > 0.05 ? 2 : 0);

// ================= armazenamento local (IndexedDB) =================
const DB = {
  db: null, mem: null,
  async open() {
    try {
      this.db = await new Promise((res, rej) => {
        const r = indexedDB.open('comunicacao-lab', 1);
        r.onupgradeneeded = () => { for (const s of ['cases', 'blobs', 'settings']) if (!r.result.objectStoreNames.contains(s)) r.result.createObjectStore(s); };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      });
    } catch (e) { console.error(e); this.mem = { cases: new Map(), blobs: new Map(), settings: new Map() }; toast('Este navegador não permite guardar dados: o trabalho perde-se ao fechar a página', 'bad'); }
  },
  req(store, mode, fn) {
    if (this.mem) return Promise.resolve(fn(this.mem[store]));
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode), r = fn(t.objectStore(store));
      t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    });
  },
  get(s, k) { return this.req(s, 'readonly', st => this.mem ? st.get(k) : st.get(k)); },
  put(s, k, v) { return this.req(s, 'readwrite', st => this.mem ? void st.set(k, v) : st.put(v, k)); },
  del(s, k) { return this.req(s, 'readwrite', st => this.mem ? void st.delete(k) : st.delete(k)); },
  all(s) { return this.req(s, 'readonly', st => this.mem ? [...st.values()] : st.getAll()); },
  keys(s) { return this.req(s, 'readonly', st => this.mem ? [...st.keys()] : st.getAllKeys()); },
};
const strip = o => JSON.parse(JSON.stringify(o));
let saveT = null;
function save() {
  if (!S.c) return;
  $('#saveState').textContent = 'A guardar…';
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    S.c.updated = Date.now();
    try { await DB.put('cases', S.c.id, strip(S.c)); $('#saveState').textContent = 'Guardado ✓'; }
    catch (e) { console.error(e); $('#saveState').textContent = 'Erro ao guardar'; toast('Não foi possível guardar o caso neste dispositivo (espaço cheio?)', 'bad'); }
  }, 400);
}
const saveSettings = () => DB.put('settings', 'main', strip(S.settings)).catch(console.error);

// ================= aprendizagem local (nível 1) =================
// A app aprende com o uso de quem a utiliza, só neste dispositivo (fica nas definições, na IndexedDB; nada sai do navegador):
//  • pontos: compara os pontos automáticos (comissuras, lábio superior, perfil) com a posição final que o utilizador lhes deu
//    e, a partir de 3 correções, passa a sugeri-los já corrigidos (correção média, relativa à largura da boca / altura do perfil);
//  • limiares: regista as decisões (aceitar / editar / ignorar) e, quando um critério é ignorado repetidamente acima do limite,
//    sugere ajustar esse limite;
//  • textos: guarda as prescrições editadas e os textos escritos nas considerações, para os oferecer como frases noutros casos.
const LEARN_MIN = 3, LEARN_KEEP = 40;
const learnStore = () => { const L = (S.settings.learn ||= {}); L.on ??= true; L.pts ||= {}; L.dec ||= {}; L.txt ||= {}; L.dis ||= {}; return L; };
let learnSaveT = null;
const learnSave = () => { clearTimeout(learnSaveT); learnSaveT = setTimeout(saveSettings, 600); };
const LEARN_FACE = ['C1', 'C2', 'RL', 'SL'], LEARN_LBL = { C1: 'Comissura (1Q)', C2: 'Comissura (2Q)', RL: 'Lábio superior em repouso', SL: 'Lábio superior no sorriso' };
const learnLbl = k => LEARN_LBL[k] || NEED[k]?.name || k;
// escala e sentido usados para guardar as correções de forma comparável entre fotos
function learnFrame(p, slot) {
  const a = p.auto || {};
  if (slot.profile) { if (!a.SN || !a.ME) return null; return { sc: dist(a.SN, a.ME) || 1, dir: Math.sign((a.PN?.x ?? 0) - a.ME.x) || 1, D: q => q, O: q => q }; }
  if (!a.C1 || !a.C2) return null;
  const D = q => toDisp(q, p), O = q => toOrig(q, p);
  return { sc: dist(D(a.C1), D(a.C2)) || 1, dir: 1, D, O };
}
function learnMean(k) {
  const L = learnStore(); if (!L.on) return null;
  const v = Object.values(L.pts[k] || {}); if (v.length < LEARN_MIN) return null;
  const m = { x: v.reduce((a, s) => a + s[0], 0) / v.length, y: v.reduce((a, s) => a + s[1], 0) / v.length, n: v.length };
  return Math.hypot(m.x, m.y) < .008 ? null : { x: clamp(m.x, -.2, .2), y: clamp(m.y, -.2, .2), n: m.n };
}
// aplica as correções aprendidas aos pontos automáticos ainda não confirmados pelo utilizador
function learnApply(p, slot, keys) {
  const f = learnFrame(p, slot); if (!f) return 0;
  let n = 0;
  for (const k of keys) {
    const m = learnMean(k), a = p.auto?.[k]; if (!m || !a || p.moved?.[k]) continue;
    const q = f.D(a); p.pts[k] = f.O({ x: q.x + m.x * f.sc * f.dir, y: q.y + m.y * f.sc }); n++;
  }
  if (n) p.learned = n;
  return n;
}
// regista a diferença entre o ponto automático e a posição final, quando o grupo desse ponto está completo
function learnPts(s, id) {
  const L = learnStore(), p = s.photos[id], slot = slotOf(id); if (!L.on || !p?.auto || !p.pts) return;
  const f = learnFrame(p, slot); if (!f) return;
  const sid = `${S.c.id}|${s.id}|${id}`; let ch = false;
  for (const k of Object.keys(p.auto)) {
    const g = KEY_G[k]; if (!g || !GROUPS[g] || !groupOk(p, g) || !p.pts[k] || p.hid?.[k]) continue;
    const a = f.D(p.auto[k]), b = f.D(p.pts[k]), v = [+((b.x - a.x) / f.sc * f.dir).toFixed(4), +((b.y - a.y) / f.sc).toFixed(4), Date.now()];
    const o = (L.pts[k] ||= {}), old = o[sid];
    if (old && old[0] === v[0] && old[1] === v[1]) continue;
    o[sid] = v; ch = true;
    const ids = Object.keys(o); if (ids.length > LEARN_KEEP) ids.sort((x, y) => o[x][2] - o[y][2]).slice(0, ids.length - LEARN_KEEP).forEach(i => delete o[i]);
  }
  if (ch) learnSave();
}

// critérios com um só limite superior: valor medido que é comparado com esse limite
const LEARN_DEC = {
  lm: { rule: 'lmMm', step: .5, u: ' mm', v: m => m.lmMm == null ? null : Math.abs(m.lmMm) },
  pl: { rule: 'plDeg', step: .5, u: '°', v: m => Math.abs(m.plDeg) },
  cb: { rule: 'cbMax', step: 1, u: '%', v: m => m.cbT },
  smile: { rule: 'ging', step: .5, u: ' mm', v: m => m.zHidden ? null : m.gingMm },
  symW: { rule: 'symW', step: .5, u: ' mm', v: m => m.dW == null ? null : Math.abs(m.dW) },
  symZ: { rule: 'symZ', step: .5, u: ' mm', v: m => m.dZ == null ? null : Math.abs(m.dZ) },
  symI: { rule: 'symI', step: .5, u: ' mm', v: m => m.dI == null ? null : Math.abs(m.dI) },
};
function learnDec(s, r, d) {
  const L = learnStore(), sp = LEARN_DEC[r?.key]; if (!L.on || !sp || !r.m) return;
  const v = sp.v(r.m); if (v == null || !isFinite(v)) return;
  (L.dec[r.key] ||= {})[`${S.c.id}|${s.id}`] = { v: +v.toFixed(2), d, t: Date.now() };
  learnSave();
}
function learnTips() {
  const L = learnStore(), out = []; if (!L.on) return out;
  for (const [key, sp] of Object.entries(LEARN_DEC)) {
    const e = Object.values(L.dec[key] || {}), thr = rule(sp.rule);
    const ign = e.filter(x => x.d === 'ignore' && x.v >= thr && x.v > .05), keep = e.filter(x => x.d !== 'ignore' && x.v >= thr && x.v > .05);
    if (ign.length < LEARN_MIN || ign.length < 2 * keep.length || ign.length < (L.dis[key] || 0) + LEARN_MIN) continue;
    const mx = Math.max(...ign.map(x => x.v)), cand = +(Math.floor(mx / sp.step) * sp.step + sp.step).toFixed(2);
    if (keep.some(x => x.v < cand)) continue; // subir o limite deixaria de assinalar casos em que quis corrigir
    const crit = { lm: 'Linha média dentária (desvio)', pl: 'Plano oclusal', cb: 'Corredor bucal', smile: 'Exposição gengival no sorriso', symW: 'Simetria de largura 11/21', symZ: 'Margens cervicais 11/21', symI: 'Bordos incisais 11/21' }[key];
    const mn = Math.min(...ign.map(x => x.v)), F = v => fmt(v, sp.u === '%' ? 0 : 1) + sp.u;
    out.push({ key, rule: sp.rule, cand, n: ign.length, lbl: F(cand), txt: `Ignorou «${crit}» em ${ign.length} casos com valores entre ${F(mn)} e ${F(mx)}, acima do limite de ${F(thr)}. Quer subir o limite para ${F(cand)}?` });
  }
  return out;
}

// frases: prescrições editadas («p:<critério>») e textos das considerações («c:<campo>»)
function learnTxt(slotKey, text) {
  const L = learnStore(), t = (text || '').trim(); if (!L.on || t.length < 3) return;
  const o = (L.txt[slotKey] ||= {}), e = (o[t] ||= { n: 0, t: 0 }); e.n++; e.t = Date.now();
  const ks = Object.keys(o); if (ks.length > 30) ks.sort((a, b) => o[a].n - o[b].n || o[a].t - o[b].t).slice(0, ks.length - 30).forEach(k => delete o[k]);
  learnSave();
}
function learnPhrases(slotKey, exclude = [], min = 1, max = 4) {
  const L = learnStore(); if (!L.on) return [];
  const o = L.txt[slotKey] || {}, ex = new Set(exclude.map(x => (x || '').trim()));
  return Object.entries(o).filter(([t, e]) => e.n >= min && !ex.has(t)).sort((a, b) => b[1].n - a[1].n || b[1].t - a[1].t).slice(0, max).map(([t]) => t);
}
const chipTxt = t => esc(t.length > 70 ? t.slice(0, 68) + '…' : t);

function renderLearnPanel() {
  const el = $('#learnF'); if (!el) return;
  const L = learnStore();
  const pts = Object.entries(L.pts).map(([k, o]) => { const n = Object.keys(o).length, m = learnMean(k); return n ? `<li><b>${esc(learnLbl(k))}</b> — ${n} caso${n > 1 ? 's' : ''}${m ? ` · <span class="ok-t">ativo</span>: ${m.x ? `${fmt(Math.abs(m.x) * 100, 0)}% para ${(KEY_G[k] === 'prof' ? (m.x > 0 ? 'a frente' : 'trás') : (m.x > 0 ? 'a direita' : 'a esquerda'))} na imagem` : ''}${m.x && m.y ? ', ' : ''}${m.y ? `${fmt(Math.abs(m.y) * 100, 0)}% para ${m.y > 0 ? 'baixo' : 'cima'}` : ''}` : n < LEARN_MIN ? ` · aprende a partir de ${LEARN_MIN}` : ' · sem correção sistemática'}</li>` : ''; }).join('');
  const dec = Object.entries(L.dec).map(([k, o]) => { const e = Object.values(o); if (!e.length) return ''; const ig = e.filter(x => x.d === 'ignore').length; return `<li><b>${esc(findLbl(k))}</b> — ${e.length} decis${e.length > 1 ? 'ões' : 'ão'} (${ig} ignorad${ig === 1 ? 'a' : 'as'})</li>`; }).join('');
  const nt = Object.values(L.txt).reduce((a, o) => a + Object.keys(o).length, 0);
  el.innerHTML = `<label class="chk"><input type="checkbox" id="learnOn" ${L.on ? 'checked' : ''}> <span>Aprender com o meu uso <small class="muted">(só neste dispositivo; nada sai do navegador)</small></span></label>
    <div class="lrn"><div><h3>Pontos automáticos</h3>${pts ? `<ul>${pts}</ul>` : '<p class="small muted">Ainda sem correções. Quando ajustar comissuras, lábio superior ou pontos do perfil sugeridos, a app passa a sugeri-los já corrigidos (a partir de 3 casos).</p>'}</div>
    <div><h3>Limiares</h3>${dec ? `<ul>${dec}</ul>` : '<p class="small muted">Ainda sem decisões registadas. Se ignorar várias vezes o mesmo critério, a app sugere ajustar o limite.</p>'}</div>
    <div><h3>Frases</h3><p class="small muted">${nt ? `${nt} frase${nt > 1 ? 's' : ''} guardada${nt > 1 ? 's' : ''} a partir das suas edições — aparecem como sugestões nos campos de texto.` : 'Ainda sem frases. Os textos que editar nas propostas e nas considerações passam a aparecer como sugestões.'}</p></div></div>
    <div class="acts"><button class="danger" data-act="learnReset">Esquecer o que foi aprendido</button></div>`;
  $('#learnOn', el).onchange = e => { L.on = e.target.checked; saveSettings(); refreshProposta(); };
}
const findLbl = k => ({ lm: 'Linha média dentária', pl: 'Plano oclusal', cb: 'Corredor bucal', smile: 'Exposição no sorriso', symW: 'Simetria de largura 11/21', symZ: 'Margens cervicais 11/21', symI: 'Bordos incisais 11/21' }[k] || k);

function newSession(n, prev) {
  return { id: uid(), name: `Prova ${n}`, date: today(), photos: {}, decisions: {}, cons: {}, manual: {},
    cor: prev?.cor || '', dvo: { mode: '', mm: '' }, func: { ...(prev?.func || {}) }, opt: { ...(prev?.opt || {}) }, ref: { ...(prev?.ref || {}) } };
}
// Fotos iniciais: um conjunto por caso (situação antes do tratamento), guardado como uma «sessão» especial (ini: true),
// com os mesmos lugares do protocolo. Aparece lado a lado com as fotos do planeamento na Proposta e na exportação.
const iniSess = (c = S.c) => c?.sessions.find(x => x.ini) || null;
const iniFor = (s = sess()) => s && !s.ini ? iniSess() : null; // as fotos iniciais a comparar com esta sessão (nenhuma se esta já é a inicial)
const iniPhoto = (s, id) => { const I = iniFor(s); return I && I.photos[id] && imgOf(I, id) ? I : null; };
function newCase() { return { id: uid(), created: Date.now(), updated: Date.now(), info: { sexo: '', idade: '', alvo: '' }, sessions: [newSession(1)], si: 0 }; }
async function loadSessionImgs(s, c = S.c) {
  await Promise.all(Object.keys(s.photos).map(async slot => {
    const k = bk(s.id, slot, c.id); if (S.imgs.has(k)) return;
    const b = await DB.get('blobs', k).catch(() => null);
    if (b) S.imgs.set(k, await createImageBitmap(b));
  }));
}

// ================= avisos e diálogos =================
function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; $('#toasts').append(t);
  setTimeout(() => t.classList.add('out'), 3800); setTimeout(() => t.remove(), 4300);
}
const dlg = $('#dlg');
dlg.addEventListener('click', e => { if (e.target.closest('[data-x]')) dlg.close(); }); // botão ✕ de qualquer janela
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function openDlg(html, narrow = false) { dlg.className = narrow === 'full' ? 'full' : narrow ? 'narrow' : ''; dlg.innerHTML = html; dlg.returnValue = ''; if (!dlg.open) dlg.showModal(); return dlg; }
function ask(msg, ok = 'Confirmar', danger = false, input = null) {
  // espera um ciclo: se outra janela acabou de fechar, o evento «close» dela ainda está pendente e responderia «Cancelar» a esta pergunta
  return new Promise(r => setTimeout(r)).then(() => new Promise(res => {
    openDlg(`<form method="dialog" class="dlg"><p style="margin-top:0">${esc(msg)}</p>${input != null ? `<input id="askIn" value="${esc(input)}">` : ''}
      <div class="acts" style="justify-content:flex-end"><button value="no">Cancelar</button><button value="yes" class="primary ${danger ? 'danger' : ''}">${esc(ok)}</button></div></form>`, true);
    dlg.onclose = () => { dlg.onclose = null; const v = $('#askIn')?.value; res(dlg.returnValue === 'yes' ? (input != null ? v : true) : (input != null ? null : false)); };
    setTimeout(() => $('#askIn')?.focus(), 50);
  }));
}

// ================= deteção facial (local) =================
let landmarker = null;
const detReady = (async () => {
  try {
    // LAB_CFG (versão publicada): bibliotecas pela CDN permitida e ficheiros binários publicados junto à página
    const CFG = window.LAB_CFG || {}, here = p => new URL(p, location.href).href;
    const V = await import(CFG.vision || './vendor/vision_bundle.js');
    const fs = CFG.wasmLoader ? { wasmLoaderPath: CFG.wasmLoader, wasmBinaryPath: here(CFG.wasmBinary) }
      : await V.FilesetResolver.forVisionTasks(here('./vendor/wasm'));
    landmarker = await V.FaceLandmarker.createFromOptions(fs, {
      baseOptions: { modelAssetPath: here(CFG.model || './vendor/face_landmarker.task'), delegate: 'CPU' },
      runningMode: 'IMAGE', numFaces: 1, outputFaceBlendshapes: true });
    return true;
  } catch (e) { console.error(e); return false; }
})();

function analyze(img, W, H) {
  if (!landmarker) return null;
  let r; try { r = landmarker.detect(img); } catch (e) { console.error(e); return null; }
  const lm = r.faceLandmarks?.[0]; if (!lm || lm.length < 478) return null;
  const L = i => ({ x: lm[i].x * W, y: lm[i].y * H });
  const bs = {}; for (const c of r.faceBlendshapes?.[0]?.categories || []) bs[c.categoryName] = c.score;
  const irisPx = (dist(L(469), L(471)) + dist(L(474), L(476))) / 2;
  const open = Math.min(dist(L(159), L(145)), dist(L(386), L(374))) / irisPx;
  const icPx = dist(L(133), L(362));
  let a = L(468), b = L(473);
  if (open < .35) { a = mix(L(33), L(133), .5); b = mix(L(362), L(263), .5); } // olhos fechados: centro pelos cantos
  if (a.x > b.x) [a, b] = [b, a];
  let c1 = L(61), c2 = L(291); if (c1.x > c2.x) [c1, c2] = [c2, c1];
  let k1 = L(234), k2 = L(454); if (k1.x > k2.x) [k1, k2] = [k2, k1];
  const feat = { yaw: (L(1).x - (k1.x + k2.x) / 2) / Math.max(1, k2.x - k1.x) * 2, lipGap: dist(L(13), L(14)) / Math.max(1, dist(c1, c2)),
    mouthW: dist(c1, c2) / Math.max(1, icPx), smile: ((bs.mouthSmileLeft || 0) + (bs.mouthSmileRight || 0)) / 2, jaw: bs.jawOpen || 0, open };
  return { L, rot: Math.atan2(b.y - a.y, b.x - a.x), irisPx, icPx, open, a, b, c1, c2, feat, glab: glabVisible(img, W, H, L, icPx) };
}
// A glabela entra na linha média facial só se estiver à vista: a pele entre as sobrancelhas tem de ser parecida com a das
// bochechas (cor e textura). Franja, armação dos óculos ou sombra dão cor ou textura diferentes e a glabela fica de fora.
function glabVisible(img, W, H, L, icPx) {
  try {
    const r = Math.max(3, icPx * .07), c = document.createElement('canvas'), n = 24; c.width = c.height = n;
    const x = c.getContext('2d', { willReadFrequently: true });
    const stats = q => { x.clearRect(0, 0, n, n); x.drawImage(img, q.x - r, q.y - r, 2 * r, 2 * r, 0, 0, n, n);
      const d = x.getImageData(0, 0, n, n).data; let R = 0, G = 0, B = 0, Y = 0, Y2 = 0, k = 0;
      for (let i = 0; i < d.length; i += 4) { const y = d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114; R += d[i]; G += d[i + 1]; B += d[i + 2]; Y += y; Y2 += y * y; k++; }
      const sum = Math.max(1, R + G + B); Y /= k; return { r: R / sum, g: G / sum, Y, sd: Math.sqrt(Math.max(0, Y2 / k - Y * Y)) }; };
    const gl = stats(L(9)), c1 = stats(L(50)), c2 = stats(L(280)), ck = { r: (c1.r + c2.r) / 2, g: (c1.g + c2.g) / 2, Y: (c1.Y + c2.Y) / 2, sd: (c1.sd + c2.sd) / 2 };
    const chroma = Math.hypot(gl.r - ck.r, gl.g - ck.g), lum = Math.abs(gl.Y / Math.max(1, ck.Y) - 1);
    return { vis: chroma < .035 && lum < .3 && gl.sd < Math.max(ck.sd * 2, ck.sd + 10), chroma: +chroma.toFixed(3), lum: +lum.toFixed(2), sd: [Math.round(gl.sd), Math.round(ck.sd)] };
  } catch (e) { console.error(e); return { vis: false }; }
}
function classify(f) {
  if (!f) return null;
  if (Math.abs(f.yaw) > CLS.prof) return f.yaw > 0 ? 'perfilD' : 'perfilE';
  if (f.lipGap < CLS.closedGap) return 'fechada';
  if (f.lipGap > CLS.retrGap) return f.smile < CLS.retrSmile ? 'semi' : 'afast'; // afastadores: boca muito aberta e comissuras puxadas
  if (f.smile < CLS.retrSmile && f.jaw > CLS.semiJaw) return 'semi';
  return 'sorriso';
}
// Perfis não são detetados pelo modelo facial: reconhecem-se pelo fundo escuro do protocolo nos cantos superiores
// e o lado para onde a face está virada pela posição da pele em relação ao cabelo.
function profileGuess(img, W, H) {
  const w = 160, h = Math.round(H * w / W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data, px = (x, y) => { const i = (y * w + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  const lum = ([r, g, b]) => r * .299 + g * .587 + b * .114;
  let dark = 0, n = 0; const cw = Math.round(w * .15), chh = Math.round(h * .15);
  for (const x0 of [0, w - cw]) for (let y = 0; y < chh; y++) for (let x = x0; x < x0 + cw; x++) { n++; if (lum(px(x, y)) < 45) dark++; }
  if (dark / n < CLS.backdrop) return null;
  let sx = 0, sn = 0, fx = 0, fn = 0;
  for (let y = Math.round(h * .25); y < h * .6; y++) for (let x = 0; x < w; x++) {
    const p = px(x, y), [r, g, b] = p; if (lum(p) < 45) continue; fx += x; fn++;
    if (r > 95 && g > 40 && b > 20 && r > g && r > b && r - g > 15 && r - b > 20) { sx += x; sn++; }
  }
  if (sn < fn * .08 || fn < 50) return null;
  const off = (sx / sn - fx / fn) / w;
  return Math.abs(off) < .02 ? null : off > 0 ? 'perfilD' : 'perfilE';
}
function sharpness(img, W, H) {
  const w = 480, h = Math.round(H * w / W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114;
  let sum = 0, sum2 = 0, n = 0;
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - w] - g[i + w]; sum += l; sum2 += l * l; n++;
  }
  return sum2 / n - (sum / n) ** 2;
}

// ================= geometria =================
function rotPt(q, p, ang) {
  const cx = p.W / 2, cy = p.H / 2, c = Math.cos(ang), s = Math.sin(ang), x = q.x - cx, y = q.y - cy;
  return { x: cx + x * c - y * s, y: cy + x * s + y * c };
}
const toDisp = (q, p) => rotPt(q, p, -(p.rot || 0)), toOrig = (q, p) => rotPt(q, p, p.rot || 0);
const movedPts = p => Object.fromEntries(Object.entries(p.pts || {}).filter(([k]) => p.moved?.[k]));
const groupOk = (p, g) => !!p && GROUPS[g].need.every(([k]) => p.moved?.[k]);
const needKeys = slot => (slot.groups || []).flatMap(g => GROUPS[g].need.map(n => n[0]));
function dispPts(p, slot) { const D = {}; for (const k in p.pts || {}) D[k] = slot.face ? toDisp(p.pts[k], p) : { ...p.pts[k] }; return D; }

function mouthPts(c1, c2, up, lo) {
  const w = dist(c1, c2), mid = mix(up, lo, .5), base = mix(c1, c2, .5);
  const along = (t, dy = 0) => { const q = mix(c1, c2, t); return { x: q.x, y: q.y + (mid.y - base.y) + dy * w }; };
  const P = { C1: { ...c1 }, C2: { ...c2 }, RL: { ...up }, SL: { ...up }, M1: mix(up, lo, .1), M2: mid, P1: along(.3), P2: along(.7), D1: along(.12), D2: along(.88),
    RI: { x: up.x, y: up.y + w * .04 }, SZ: { x: up.x - w * .07, y: up.y + w * .02 }, SI: { x: up.x - w * .07, y: mid.y },
    Z1: along(.44, -.09), I1: along(.44, .03), Z2: along(.56, -.09), I2: along(.56, .03), S1: along(.42, .12), S2: along(.5, .12) };
  [.2, .3, .4, .5, .6, .7, .8].forEach((t, i) => P['T' + i] = along(t));
  return P;
}
const calPts = p => p.calOn && p.pts?.S1 ? { S1: p.pts.S1, S2: p.pts.S2 } : {};
function setupFace(p, A) {
  p.rot = A.rot; p.irisPx = A.irisPx; p.icPx = A.icPx; p.open = A.open; p.det = 'ok'; p.feat = A.feat;
  // linha média facial: média lateral de násio, subnasal e filtro (+ glabela, se estiver à vista), traçada perpendicular à bipupilar
  const L = A.L, ids = [168, 2, 0].concat(A.glab?.vis ? [9] : []), mids = ids.map(i => toDisp(L(i), p));
  const F = toOrig({ x: mids.reduce((t, q) => t + q.x, 0) / mids.length, y: mids[0].y }, p);
  p.midRefs = A.glab?.vis ? 'glab' : 'noglab';
  const g = toDisp(L(9), p), sn = toDisp(L(2), p), me = toDisp(L(152), p);
  p.thirds = { mid: sn.y - g.y, low: me.y - sn.y };
  p.pts = { ...mouthPts(A.c1, A.c2, L(13), L(14)), ...movedPts(p), ...calPts(p), E: mix(A.a, A.b, .5), F };
  p.auto = Object.fromEntries(LEARN_FACE.map(k => [k, { ...p.pts[k] }])); // posição dada pela deteção, antes das correções aprendidas
  learnApply(p, { face: true }, LEARN_FACE);
}
function facePlaceholder(p) {
  const P = (x, y) => ({ x: x * p.W, y: y * p.H });
  Object.assign(p, { rot: 0, irisPx: null, icPx: null, open: 0, thirds: null });
  p.pts = { ...mouthPts(P(.4, .62), P(.6, .62), P(.5, .6), P(.5, .64)), ...movedPts(p), ...calPts(p), E: P(.5, .38), F: P(.5, .3) };
}
function profilePlaceholder(p) {
  const P = (x, y) => ({ x: x * p.W, y: y * p.H });
  p.rot = 0;
  p.pts = { PN: P(.6, .45), CM: P(.57, .5), SN: P(.55, .52), LS: P(.57, .58), LI: P(.56, .64), PG: P(.55, .72), ME: P(.5, .78), S1: P(.45, .5), S2: P(.55, .5), ...movedPts(p), ...calPts(p) };
}

// Perfil sobre fundo escuro: lê o contorno anterior linha a linha e sugere os pontos de tecidos moles.
function profileAuto(img, W, H) {
  const w = 360, h = Math.round(H * w / W), c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data, I = (x, y) => (y * w + x) * 4;
  const lum = i => d[i] * .299 + d[i + 1] * .587 + d[i + 2] * .114;
  const skin = i => { const r = d[i], g = d[i + 1], b = d[i + 2]; return r > 95 && g > 40 && b > 20 && r > g && r > b && r - g > 15 && r - b > 20; };
  let sx = 0, sn = 0, fx = 0, fn = 0;
  for (let y = Math.round(h * .25); y < h * .6; y++) for (let x = 0; x < w; x++) { const i = I(x, y); if (lum(i) < 45) continue; fx += x; fn++; if (skin(i)) { sx += x; sn++; } }
  if (sn < 50 || fn < 50) return null;
  const dir = sx / sn > fx / fn ? 1 : -1, X = t => dir > 0 ? w - 1 - t : t;   // t = distância ao bordo do lado da face
  // limiar adaptado ao fundo desta foto (bigode/barba escuros ficam acima do preto do fundo)
  const bgs = []; for (let y = Math.round(h * .2); y < h * .8; y += 2) for (let t = 0; t < 8; t++) bgs.push(lum(I(X(t), y)));
  bgs.sort((p, q) => p - q); const thr = clamp(bgs[bgs.length >> 1] + 10, 28, 60);
  const f = new Array(h).fill(null), sk = new Array(h).fill(false);
  for (let y = 0; y < h; y++) for (let t = 0; t < w - 4; t++) {
    let ok = true; for (let q = 0; q < 3; q++) if (lum(I(X(t + q), y)) < thr) { ok = false; break; }
    if (!ok) continue;
    let s = 0; for (let q = 1; q <= 6; q++) if (skin(I(X(t + q), y))) s++;
    f[y] = w - t; sk[y] = s >= 3; break;
  }
  const g = f.map((v, y) => { if (v == null) return null; const a = []; for (let k = -2; k <= 2; k++) if (f[y + k] != null) a.push(f[y + k]); a.sort((p, q) => p - q); return a[a.length >> 1]; });
  const arg = (y0, y1, best) => { let b = null; for (let y = Math.max(0, Math.round(y0)); y <= Math.min(h - 1, Math.round(y1)); y++) if (g[y] != null && (b == null || best(g[y], g[b]))) b = y; return b; };
  const yPN = (() => { let b = null; for (let y = Math.round(h * .15); y < h * .75; y++) if (g[y] != null && sk[y] && (b == null || g[y] > g[b])) b = y; return b; })();
  if (yPN == null) return null;
  const yA = arg(yPN + 1, yPN + h * .12, (a, b) => a < b);             // ponto mais recuado do lábio superior (A mole)
  if (yA == null || g[yPN] - g[yA] < w * .015) return null;
  // subnasal = canto entre columela (quase horizontal) e lábio: ponto do contorno mais afastado da corda Prn→A
  const ax = w - g[yPN], ay = yPN, bx = w - g[yA], by = yA, cl = Math.hypot(bx - ax, by - ay) || 1;
  let ySN = yA, best = -1;
  for (let y = yPN + 1; y < yA; y++) { if (g[y] == null) continue; const dd = ((bx - ax) * (y - ay) - (by - ay) * ((w - g[y]) - ax)) / cl; const v = -dd; if (v > best) { best = v; ySN = y; } }
  let yDrop = null;
  for (let y = ySN + Math.round(h * .1); y < Math.min(h - 5, ySN + h * .45); y++) {
    let all = true; for (let k = 0; k < 5; k++) if (g[y + k] == null || g[y + k] > g[ySN] - w * .08) { all = false; break; }
    if (all) { yDrop = y; break; }
  }
  if (yDrop == null) return null;
  const L = yDrop - ySN, yLS = arg(ySN + L * .08, ySN + L * .38, (a, b) => a > b), yLI = arg(ySN + L * .38, ySN + L * .62, (a, b) => a > b), yPG = arg(ySN + L * .62, yDrop - 1, (a, b) => a > b);
  if ([yLS, yLI, yPG].some(v => v == null)) return null;
  let yCM = ySN; const cmV = g[ySN] + .5 * (g[yPN] - g[ySN]);
  for (let y = ySN; y > yPN; y--) if (g[y] != null && g[y] >= cmV) { yCM = y; break; }
  const ME = { x: X(w - g[yDrop - 3]), y: yDrop - 1 };
  const P = (y, x = X(w - g[y])) => ({ x: x * W / w, y: y * H / h });
  return { PN: P(yPN), CM: P(yCM), SN: P(ySN), LS: P(yLS), LI: P(yLI), PG: P(yPG), ME: P(ME.y, ME.x) };
}
function suggestProfile(p, img, force = false) {
  if (!img || (p.sugTried && !force)) return false;
  p.sugTried = true;
  const r = profileAuto(img, p.W, p.H); if (!r) return false;
  p.moved ||= {};
  for (const [k, v] of Object.entries(r)) if (force || !p.moved[k]) { p.pts[k] = v; if (force) delete p.moved[k]; }
  p.auto = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, { ...v }]));
  learnApply(p, { profile: true }, Object.keys(r));
  p.sug = true; return true;
}


// ================= sugestão automática dos pontos dentários =================
// Dentro do contorno interior dos lábios (MediaPipe), separa os dentes (claros e pouco saturados) da gengiva, lábios e
// escuro da boca; depois procura as linhas escuras verticais entre dentes (contactos), o limite superior (margens) e o
// inferior (bordos). São sugestões: ficam por confirmar e a app aprende com as correções (como nos outros pontos automáticos).
const SUG_V = 2;
const LIP_IN = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95];
function dentalAuto(p, slot, img, A = analyze(img, p.W, p.H)) {
  if (!A || !p.icPx) return null;
  if (!p.lipIn) p.lipIn = LIP_IN.map(i => { const q = A.L(i); return { x: q.x, y: q.y }; });
  const poly = LIP_IN.map(i => toDisp(A.L(i), p));
  const x0 = Math.min(...poly.map(q => q.x)), x1 = Math.max(...poly.map(q => q.x)), y0 = Math.min(...poly.map(q => q.y)), y1 = Math.max(...poly.map(q => q.y));
  const mw = x1 - x0; if (mw < 20) return null;
  const bx = { x: x0 - mw * .04, y: y0 - mw * .06, w: mw * 1.08, h: (y1 - y0) + mw * .12 };
  const CW = 360, k = CW / bx.w, CH = Math.max(20, Math.round(bx.h * k));
  const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const x = cv.getContext('2d', { willReadFrequently: true });
  x.save(); x.scale(k, k); x.translate(-bx.x, -bx.y); drawLeveled(x, img, p, slot); x.restore();
  const px = x.getImageData(0, 0, CW, CH).data;
  const mc = document.createElement('canvas'); mc.width = CW; mc.height = CH; const mx = mc.getContext('2d', { willReadFrequently: true });
  mx.fillStyle = '#fff'; mx.beginPath(); poly.forEach((q, i) => { const X = (q.x - bx.x) * k, Y = (q.y - bx.y) * k; i ? mx.lineTo(X, Y) : mx.moveTo(X, Y); }); mx.closePath(); mx.fill();
  const inP = mx.getImageData(0, 0, CW, CH).data;
  const N = CW * CH, Lm = new Float32Array(N), T = new Float32Array(N), inside = new Uint8Array(N);
  for (let i = 0; i < N; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2], M = Math.max(r, g, b), m = Math.min(r, g, b);
    Lm[i] = .299 * r + .587 * g + .114 * b; T[i] = (Lm[i] / 255) * Math.pow(1 - (M - m) / (M + 1), 1.5); inside[i] = inP[i * 4] > 127; }
  // limiar de Otsu sobre o índice «branco» dentro da boca
  const hist = new Array(64).fill(0); let n = 0; for (let i = 0; i < N; i++) if (inside[i]) { hist[Math.min(63, T[i] * 64 | 0)]++; n++; }
  if (n < 200) return null;
  let sum = 0; hist.forEach((c, i) => sum += i * c); let sB = 0, wB = 0, best = 0, th = 32;
  hist.forEach((c, i) => { wB += c; if (!wB || wB === n) return; sB += i * c; const mB = sB / wB, mF = (sum - sB) / (n - wB), v = wB * (n - wB) * (mB - mF) ** 2; if (v > best) { best = v; th = i; } });
  const thr = (th + .5) / 64, tooth = new Uint8Array(N); for (let i = 0; i < N; i++) tooth[i] = inside[i] && T[i] > thr ? 1 : 0;
  // componentes ligadas (com uma pequena dilatação horizontal, para os dentes separados por linhas escuras ficarem juntos);
  // ficam as componentes grandes — pequenos reflexos e restos de saliva saem
  const dil = new Uint8Array(N); for (let i = 0; i < N; i++) if (tooth[i]) { const X = i % CW; for (let d = -3; d <= 3; d++) if (X + d >= 0 && X + d < CW) dil[i + d] = 1; }
  const lab = new Int32Array(N), sizes = [0]; let c = 0;
  for (let i = 0; i < N; i++) if (dil[i] && !lab[i]) { c++; let cnt = 0; const st = [i]; lab[i] = c;
    while (st.length) { const j = st.pop(); if (tooth[j]) cnt++; const xx = j % CW, yy = j / CW | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = xx + dx, Y = yy + dy; if (X < 0 || Y < 0 || X >= CW || Y >= CH) continue; const q = Y * CW + X; if (dil[q] && !lab[q]) { lab[q] = c; st.push(q); } } }
    sizes.push(cnt); }
  const bestN = Math.max(0, ...sizes), keep = sizes.map(v => v >= bestN * .15);
  const vis = bestN > n * .04; // há dentes visíveis?
  const M = i => tooth[i] && keep[lab[i]];
  const ic = p.icPx * k, wC = ic * .27, hC = ic * .33; // largura e altura típicas do IC (≈ 8,6 e 10,5 mm para 32 mm intercantais)
  const toRaw = (X, Y) => toOrig({ x: bx.x + X / k, y: bx.y + Y / k }, p);
  const F = p.pts?.F ? (toDisp(p.pts.F, p).x - bx.x) * k : CW / 2;
  if (!vis) return { vis: false, lipY: null, toRaw, F };
  const top = new Array(CW).fill(-1), bot = new Array(CW).fill(-1);
  for (let X = 0; X < CW; X++) for (let Y = 0; Y < CH; Y++) if (M(Y * CW + X)) { if (top[X] < 0) top[X] = Y; bot[X] = Y; }
  const cols = top.map((t, X) => t >= 0 ? X : -1).filter(X => X >= 0); if (cols.length < 10) return null;
  const xl = cols[0], xr = cols[cols.length - 1];
  const topMed = [...cols.filter(X => Math.abs(X - F) < wC * 1.2).map(X => top[X])].sort((a, b) => a - b); const tY = topMed[topMed.length >> 1] ?? top[cols[cols.length >> 1]];
  // perfil de luminosidade numa faixa dos dentes superiores: os mínimos são os espaços entre dentes
  const b0 = Math.round(tY + hC * .2), b1 = Math.round(tY + hC * .55), prof = new Float32Array(CW);
  for (let X = 0; X < CW; X++) { let s2 = 0, m2 = 0; for (let Y = Math.max(0, b0); Y < Math.min(CH, b1); Y++) { s2 += Lm[Y * CW + X]; m2++; } prof[X] = m2 ? s2 / m2 : 0; }
  const sm = prof.map((_, X) => { let a = 0, m2 = 0; for (let d = -2; d <= 2; d++) { const v = prof[X + d]; if (v) { a += v; m2++; } } return m2 ? a / m2 : 0; });
  const valleys = []; for (let X = xl + 3; X <= xr - 3; X++) { const v = sm[X]; if (v < sm[X - 1] && v <= sm[X + 1]) { const L2 = Math.max(...sm.slice(Math.max(xl, X - wC * .5 | 0), X)), R2 = Math.max(...sm.slice(X + 1, Math.min(xr, X + wC * .5 | 0) + 1)); const prom = Math.min(L2, R2) - v; if (prom > 6) valleys.push({ X, prom }); } }
  const near = (x0b, lo, hi) => valleys.filter(v => v.X > lo && v.X < hi).sort((a, b) => b.prom - a.prom)[0]?.X ?? null;
  const mid = near(0, F - wC * .6, F + wC * .6) ?? F;
  const T3 = mid, T2 = near(0, T3 - wC * 1.35, T3 - wC * .6) ?? T3 - wC, T4 = near(0, T3 + wC * .6, T3 + wC * 1.35) ?? T3 + wC;
  const wF = Math.abs(T4 - T2) / 2 > wC * .6 && Math.abs(T4 - T2) / 2 < wC * 1.4 ? Math.abs(T4 - T2) / 2 : wC; // largura real dos centrais, se encontrada
  const w12 = wF * .72, w13 = wF * .55;
  const T1 = near(0, T2 - w12 * 1.4, T2 - w12 * .55) ?? T2 - w12, T5 = near(0, T4 + w12 * .55, T4 + w12 * 1.4) ?? T4 + w12;
  const T0 = near(0, T1 - w13 * 1.5, T1 - w13 * .5) ?? T1 - w13, T6 = near(0, T5 + w13 * .5, T5 + w13 * 1.5) ?? T5 + w13;
  // bordo incisal de uma coluna: fim da máscara ou primeira faixa escura (espaço entre arcadas) abaixo do meio da coroa
  const ref = prof[Math.round(clamp(mid - wC * .5, 0, CW - 1))] || 200;
  // referência de luminosidade da própria coluna (os caninos ficam mais escuros do que os centrais, pela curvatura da arcada)
  const colRef = X => { const t0 = top[X] >= 0 ? top[X] : tY, v = []; for (let Y = t0; Y < Math.min(CH, t0 + hC * .45); Y++) if (M(Y * CW + X)) v.push(Lm[Y * CW + X]); v.sort((a, b) => a - b); return v.length ? v[v.length >> 1] : ref; };
  const edge = (X, from = .55) => { X = Math.round(clamp(X, 0, CW - 1)); const t0 = top[X] >= 0 ? top[X] : tY, rf = Math.min(ref, colRef(X)); for (let Y = Math.round(t0 + hC * from); Y < Math.min(CH, t0 + hC * 1.6); Y++) { if (!M(Y * CW + X) || Lm[Y * CW + X] < rf * .62) return Y; } return bot[X] >= 0 ? bot[X] : Math.round(t0 + hC); };
  // cúspide canina plausível: entre ≈ 1 mm abaixo e ≈ 4 mm acima do bordo dos centrais; fora disso usa ≈ 1 mm acima
  const cusp = X => { const yi = (edge(c11) + edge(c21)) / 2, y = edge(X, .4); return y > yi + hC * .1 || y < yi - hC * .4 ? yi - hC * .09 : y; };
  const upper = X => { X = Math.round(clamp(X, 0, CW - 1)); return top[X] >= 0 ? top[X] : tY; };
  const c11 = (T2 + T3) / 2, c21 = (T3 + T4) / 2, c13 = (T0 + T1) / 2, c23 = (T5 + T6) / 2;
  // a margem está à vista? se o lábio superior (contorno interior) está mesmo por cima dos dentes, não
  const lipAt = X => { const xr2 = bx.x + X / k; let yy = null; for (let i = 0; i < 10; i++) { const a = poly[i], b = poly[i + 1]; if ((a.x - xr2) * (b.x - xr2) <= 0 && a.x !== b.x) yy = (a.y + (b.y - a.y) * (xr2 - a.x) / (b.x - a.x) - bx.y) * k; } return yy; };
  const gumVis = X => { const l = lipAt(X); return l == null || upper(X) - l > hC * .08; };
  const yRow = Math.round((b0 + b1) / 2); let dl = xl, dr = xr;
  for (let X = 0; X < CW; X++) if (M(yRow * CW + X)) { dl = X; break; }
  for (let X = CW - 1; X >= 0; X--) if (M(yRow * CW + X)) { dr = X; break; }
  return { vis: true, toRaw, T: [T0, T1, T2, T3, T4, T5, T6], tY, edge, cusp, upper, gumVis, c11, c21, c13, c23, mid, dl, dr, yRow };
}
// coloca as sugestões nos pontos ainda não confirmados da foto
function suggestDental(p, slot, img, force = false) {
  if (!img || !landmarker || !slot.face || !slot.groups) return false;
  if (p.sugDTried === SUG_V && !force) return false; // nova versão (ex.: pontos novos) volta a sugerir os que faltam
  p.sugDTried = SUG_V;
  let r; try { r = dentalAuto(p, slot, img); } catch (e) { console.error(e); return false; }
  if (!r) return false;
  const G = slot.groups, out = {}, hid = {};
  if (!r.vis) { if (G.includes('rest')) hid.RI = true; }
  else {
    const R = r.toRaw;
    if (G.includes('rest')) out.RI = R(r.c11, r.edge(r.c11, .03)); // em repouso o que se vê do dente começa no lábio
    if (G.includes('lm')) { out.M1 = R(r.mid, r.upper(r.mid)); out.M2 = R(r.mid, r.edge(r.mid)); }
    if (G.includes('pl')) { out.P1 = R(r.c13, r.cusp(r.c13)); out.P2 = R(r.c23, r.cusp(r.c23)); }
    if (G.includes('cb')) { out.D1 = R(r.dl, r.yRow); out.D2 = R(r.dr, r.yRow); }
    if (G.includes('smile')) { out.SI = R(r.c11, r.edge(r.c11)); if (r.gumVis(r.c11)) out.SZ = R(r.c11, r.upper(r.c11)); else hid.SZ = true; }
    if (G.includes('teeth')) {
      r.T.forEach((X, i) => out['T' + i] = R(X, r.yRow));
      out.Z1 = R(r.c11, r.upper(r.c11)); out.I1 = R(r.c11, r.edge(r.c11)); out.Z2 = R(r.c21, r.upper(r.c21)); out.I2 = R(r.c21, r.edge(r.c21));
    }
    if (G.includes('can')) { out.K1 = R(r.c13, r.upper(r.c13)); out.K2 = R(r.c23, r.upper(r.c23)); }
  }
  p.moved ||= {}; p.auto ||= {}; p.sugD = {};
  for (const [kk, v] of Object.entries(out)) { if (!force && p.moved[kk]) continue; p.pts[kk] = v; p.auto[kk] = { ...v }; p.sugD[kk] = true; if (force) delete p.moved[kk]; if (p.hid) delete p.hid[kk]; }
  for (const kk of Object.keys(hid)) { if (!force && p.moved[kk]) continue; p.sugD[kk] = true; p.sugHid = { ...p.sugHid, [kk]: true }; }
  learnApply(p, slot, Object.keys(out));
  return Object.keys(p.sugD).length > 0;
}
const sugPending = (p, slot) => !!p?.sugD && needKeys(slot).some(kk => p.sugD[kk] && !p.moved?.[kk]);


// ================= desenho do sorriso (pré-visualização 2D, opcional) =================
// A partir da proposta validada desenha a arcada superior (16 a 26) sobre a foto do sorriso máximo, cortada pelo contorno
// interior dos lábios: centrais pelo bordo (repouso) e margem (sorriso), laterais e caninos pelas relações padrão, larguras
// aparentes por proporção constante (RED), últimos dentes até ao corredor bucal pretendido. É uma simulação para comunicar.
const DSD_DEF = { on: false, len: 0, wid: 0, ratio: null, arch: 0, fill: false, real: true, fam: '', arc: '', lum: 0, warm: 0, t: {} };
const dsdOf = s => { s.dsd ||= { ...DSD_DEF }; return s.dsd; };
const DSD_T = [['11', '21', 'c'], ['12', '22', 'l'], ['13', '23', 'k'], ['14', '24', 'p'], ['15', '25', 'p'], ['16', '26', 'm']];
function dsdLips(s) { // contorno interior dos lábios (guardado na foto; calculado quando é preciso)
  const p = s.photos.sorA, img = imgOf(s, 'sorA'); if (!p) return null;
  if (!p.lipIn && img && landmarker) { const A = analyze(img, p.W, p.H); if (A) { p.lipIn = LIP_IN.map(i => { const q = A.L(i); return { x: q.x, y: q.y }; }); save(); } }
  return p.lipIn ? p.lipIn.map(q => toDisp(q, p)) : null;
}
function dsdModel(s) {
  const p = s.photos.sorA, slot = slotOf('sorA'); if (!p?.pts || !groupOk(p, 'smile') || !p.pts.C1 || !p.pts.C2) return null;
  const D = dispPts(p, slot), sc = mmpxOf(p, slot, s); if (!sc?.mm) return null;
  const px = v => v / sc.mm, d = dsdOf(s), rows = findings(s), acc = k => { const r = rows.find(x => x.key === k); return r && r.prop && decision(s, r) !== 'ignore' ? r : null; };
  const [C1, C2] = D.C1.x < D.C2.x ? [D.C1, D.C2] : [D.C2, D.C1];
  const midX = acc('lm') && D.F ? D.F.x : groupOk(p, 'lm') ? D.M2.x : (D.F?.x ?? (C1.x + C2.x) / 2);
  const TX = dsdTextAdj(s, rows); // o que foi escrito na proposta e difere do que a app propôs
  const dE = acc('rest')?.dEdge || 0, edgeY = D.SI.y + px(dE + d.len + (TX?.len || 0));
  const tp = toothPx(s), sa = tp && mmpxOf(tp.p, slotOf('afast'), s), W1 = (tp && sa ? (tp.w11 + tp.w21) / 2 * sa.mm : 8.5) + d.wid;
  const sm = acc('smile'), g = rows.find(x => x.key === 'smile')?.m?.gingMm;
  const marginY = !p.hid?.SZ && D.SZ ? D.SZ.y - (sm && g != null ? px(g - rule('ging')) : 0) : edgeY - px(W1 / .79);
  const L1 = (edgeY - marginY) * sc.mm, r = d.ratio ?? clamp((rule('lcMin') + rule('lcMax')) / 200, .6, .75);
  // larguras aparentes (vista frontal): laterais e caninos em proporção constante (RED); pré-molares e molar com a
  // redução habitual de vista frontal (≈ 0,9 · 0,8 · 0,8 do anterior), depois ajustados ao corredor bucal pretendido
  const w = [1, r, r * r, r * r * .9, r * r * .72, r * r * .58].map(f => W1 * f);
  // corredor bucal pretendido: o último dente chega até à comissura menos o corredor alvo de cada lado (+ ajuste do arco)
  const SW = C2.x - C1.x, cbOk = groupOk(p, 'cb'), cb = acc('cb');
  const tgtSide = (cur) => cb ? Math.min(cur, rule('cbMax') / 200 * SW) : cur;
  const reach = side => { // distância (px) da linha média ao último dente desse lado
    if (!cbOk) return null; const cur = side < 0 ? Math.max(0, (D.D1.x < D.D2.x ? D.D1 : D.D2).x - C1.x) : Math.max(0, C2.x - (D.D1.x < D.D2.x ? D.D2 : D.D1).x);
    return (side < 0 ? midX - (C1.x + tgtSide(cur)) : (C2.x - tgtSide(cur)) - midX) + px(d.arch);
  };
  // curva do sorriso: os bordos acompanham o lábio inferior (paralelos), com os limites da proposta nos anteriores
  // (laterais 0,5–1,5 mm acima dos centrais; cúspide do canino 0–1 mm); posteriores sobem 0,45–0,9 mm por dente a partir do canino (curva do sorriso e perspetiva)
  const lips = dsdLips(s), LC = lips?.length > 12 ? lipCurves(lips) : null, loMid = LC && interpY(LC.lo, midX);
  const arcMm = x => LC ? Math.max(0, (loMid - interpY(LC.lo, x)) * sc.mm) * .9 : null;
  const up = [0, .75, .5, 1, 1.3, 1.6], lenF = [1, null, 1, .8, .76, .68], teeth = [];
  for (const side of [-1, 1]) {
    const ww = w.map(px), R = reach(side), front = ww[0] + ww[1] + ww[2], back = ww[3] + ww[4] + ww[5];
    const f = R != null ? clamp((R - front) / back, .6, 1.4) : 1; for (let i = 3; i < 6; i++) ww[i] *= f;
    let x = midX, kR = 0;
    DSD_T.forEach(([a, b, type], i) => {
      const t = side < 0 ? a : b, a0 = d.t?.[t] || {}, a1 = TX?.t?.[t], aj = a1 ? { dx: (a0.dx || 0) + (a1.dx || 0), dy: (a0.dy || 0) + (a1.dy || 0), dw: (a0.dw || 0) + (a1.dw || 0), dh: (a0.dh || 0) + (a1.dh || 0) } : a0, wi = Math.max(px(1), ww[i] + px(aj.dw || 0)), am = arcMm(x + side * wi / 2);
      const rise = am == null ? up[i] : i === 0 ? 0 : i === 1 ? clamp(Math.max(.75, am), .5, 1.5) : i === 2 ? (kR = clamp(am, 0, 1)) : kR + clamp(am - kR, (i - 2) * .45, (i - 2) * .9);
      let yE = edgeY - px(rise), yM = i === 1 ? marginY + px(.75) : i <= 2 ? marginY : yE - px(L1 * lenF[i]);
      yE += px((aj.dy || 0) + (aj.dh || 0)); yM += px(aj.dy || 0);
      const ox = px(aj.dx || 0) * side; // dx positivo = para distal
      teeth.push({ t, type, side, x0: x + ox, x1: x + ox + side * wi, yM, yE }); x += side * wi;
    });
  }
  // bordo atual (para apagar o que sobra dos dentes atuais): caninos e centrais marcados nesta foto
  const oldEdge = [D.P1, D.P2].every(Boolean) ? [D.P1, { x: midX, y: D.SI.y }, D.P2].sort((a, b) => a.x - b.x).map(q => ({ x: q.x, y: q.y })) : null;
  return { teeth, midX, edgeY, siY: D.SI.y, oldEdge, marginY, W1, L1, r, sc, lips };
}
// contorno de um dente em coordenadas locais (u: mesial→distal, v: cervical→incisal)
const DSD_SHAPE = {
  c: [[.04, .2], [.28, .03], [.6, 0], [.88, .05], [.98, .2], [1, .8], [.97, .94], [.85, 1], [.12, 1], [.02, .97], [0, .85]],
  l: [[0, .22], [.3, .05], [.6, 0], [.88, .08], [1, .28], [1, .72], [.92, .92], [.75, 1], [.18, 1], [.04, .95], [0, .82]],
  k: [[.1, .24], [.26, .06], [.5, 0], [.74, .05], [.9, .2], [.99, .42], [1, .62], [.93, .77], [.77, .88], [.6, .97], [.46, 1], [.33, .96], [.17, .84], [.03, .68], [0, .44]],
  // pré-molar e molar como se veem de frente (rodados no arco): cúspide vestibular ligeiramente para mesial; no molar,
  // cúspide mésio-vestibular maior e disto-vestibular mais curta, com o sulco entre as duas
  p: [[.1, .22], [.28, .05], [.52, 0], [.76, .05], [.92, .22], [1, .46], [.99, .68], [.9, .86], [.72, .96], [.48, 1], [.26, .96], [.09, .86], [.01, .66], [0, .44]],
  m: [[.1, .22], [.3, .05], [.55, 0], [.78, .06], [.93, .24], [1, .5], [.98, .72], [.9, .88], [.76, .95], [.62, .92], [.53, .88], [.42, .95], [.28, 1], [.13, .95], [.03, .76], [0, .48]],
};
// incisivos: forma da biblioteca (A–E); canino, pré-molares e molar: recortes reais de fotografias intraorais frontais
// (contorno visível de frente, já com a rotação no arco); sem recorte, forma anatómica calculada
// (i = posição no arco: 4 = segundo pré-molar, que tem recorte próprio «p2»)
const libEnt = (fam, type, i) => { const F = fam && tlib()?.[fam]; if (!F) return null; const e = type === 'p' && i === 4 ? (F.p2 || F.p) : F[type]; return e && (type === 'c' || type === 'l' || e.real) ? e : null; };
function dsdShape(T, fam) { const e = libEnt(fam, T.type, T.t?.[1] === '5' ? 4 : 3); return e?.uv?.length > 5 ? e.uv : DSD_SHAPE[T.type]; }
function dsdPath(ctx, T, fam, add) { // add: acrescenta ao caminho em curso (para recortes)
  const pts = dsdShape(T, fam).map(([u, v]) => ({ x: T.x0 + (T.x1 - T.x0) * u, y: T.yM + (T.yE - T.yM) * v })), n = pts.length;
  if (!add) ctx.beginPath(); const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); let m0 = mid(pts[n - 1], pts[0]); ctx.moveTo(m0.x, m0.y);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n], m1 = mid(a, b); ctx.quadraticCurveTo(a.x, a.y, m1.x, m1.y); }
  ctx.closePath();
}
// ---- dentes realistas: relevo da face vestibular + luz, calculados no dispositivo ----
// Cada dente tem um relevo próprio (convexidade mésio-distal, três planos cérvico-incisais, crista vestibular do canino e
// dos pré-molares, cúspides e sulco do molar, lóbulos dos incisivos). A normal de cada ponto é rodada pelo ângulo do dente
// no arco e iluminada por duas luzes frontais (flash duplo): daí os brilhos nas arestas e o escurecer para distal.
const DSD_YAW = [3, 12, 26, 38, 46, 52], DSD_DARK = [0, .02, .06, .13, .21, .3], TEXC = new Map();
function dsdRelief(type, u, v) { // profundidade em frações da largura do dente; u mesial→distal, v cervical→incisal
  const g = (x, c, s) => Math.exp(-(((x - c) / s) ** 2)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, md = (2 * u - 1) ** 2;
  const vert = (v0, a, b) => v < v0 ? -a * (v0 - v) ** 2 : -b * (v - v0) ** 2;
  switch (type) {
    case 'c': return -.12 * md - .05 * md * md + vert(.3, 1.1, .16) - .006 * (g(u, .33, .09) + g(u, .67, .09)) * ss(.45, .95, v);
    case 'l': return -.18 * md - .05 * md * md + vert(.32, 1.1, .2) - .004 * (g(u, .35, .1) + g(u, .65, .1)) * ss(.5, .95, v);
    case 'k': return -.2 * md + .08 * g(u, .47, .2) * ss(.05, .75, v) + vert(.36, 1.2, .3);
    case 'p': return -.26 * md + .065 * g(u, .48, .22) * ss(.1, .8, v) + vert(.4, 1.2, .45);
    default: return -.16 * md + .06 * g(u, .27, .17) * ss(.15, .85, v) + .045 * g(u, .76, .15) * ss(.15, .85, v) - .055 * g(u, .53, .06) * ss(.3, 1, v) + vert(.42, 1.2, .45);
  }
}
const dsdCol = (s, d) => { // cor do corpo do dente: cor da prova + brilho e tom
  const n = parseInt(shadeHex(s).slice(1), 16); let c = [n >> 16, n >> 8 & 255, n & 255];
  const mix = (to, k) => { c = c.map((v, i) => v + (to[i] - v) * k); };
  if (d.lum) mix(d.lum > 0 ? [255, 255, 255] : [58, 42, 34], Math.abs(d.lum) * (d.lum > 0 ? .5 : .3));
  if (d.warm) mix(d.warm > 0 ? [230, 189, 133] : [217, 230, 247], Math.abs(d.warm) * .25);
  return c.map(Math.round);
};
// tom do esmalte dos incisivos fotografados da forma escolhida (para o canino e os posteriores calculados condizerem)
const TONEC = new Map();
function famTone(fam, col) {
  const F = fam && tlib()?.[fam], ph = F?.c?.tex ? tlibImg(F.c.tex) : null, key = fam + '|' + col.join() + (ph ? 1 : 0); let t = TONEC.get(key); if (t) return t;
  t = col.map(v => v + (255 - v) * .42); let raw = null;
  if (ph) { const c = document.createElement('canvas'); c.width = c.height = 24; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(ph, 0, 0, 24, 24); const d = x.getImageData(4, 6, 16, 12).data, s = [0, 0, 0]; let n = 0;
    for (let k = 0; k < d.length; k += 4) if (d[k + 3] > 200) { s[0] += d[k]; s[1] += d[k + 1]; s[2] += d[k + 2]; n++; }
    if (n > 20) { raw = s.map(v => v / n); t = raw.map((v, j) => v + (col[j] - v) * .22); } }
  t = t.map(Math.round); t.raw = raw; TONEC.set(key, t); return t;
}
function dsdTex(type, i, fam, col, ar) {
  const Wt = 128, Ht = clamp(Math.round(Wt * Math.round(ar * 20) / 20), 50, 460), p = 4;
  // fotografia real do dente: incisivos (formas A–E) e, de canino a molar, os recortes tal como se veem de frente no arco
  const e = libEnt(fam, type, i), ph = e?.tex ? tlibImg(e.tex) : null, post = !!(ph && e.real), extPx = post ? Wt * (e.ext || 0) / (1 - (e.ext || 0)) : 0, tone = famTone(fam, col);
  const pl = p + Math.ceil(extPx), W = Wt + pl + p, H = Ht + 2 * p;
  const key = [type, i, fam, col.join(), Ht, tlib() ? 1 : 0, ph ? 1 : 0, tone.join()].join('|'); let R = TEXC.get(key); if (R) return R;
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true });
  dsdPath(x, { type, t: i === 4 ? '15' : '14', x0: pl, x1: pl + Wt, yM: p, yE: p + Ht }, fam); x.fillStyle = '#fff'; x.fill();
  let P = null; if (ph) { const c2 = document.createElement('canvas'); c2.width = W; c2.height = H; const x2 = c2.getContext('2d', { willReadFrequently: true }); x2.imageSmoothingQuality = 'high'; x2.drawImage(ph, pl - extPx, p, Wt + extPx, Ht); P = x2.getImageData(0, 0, W, H).data; }
  const im = x.getImageData(0, 0, W, H), A = im.data, N = W * H, D = new Float32Array(N), Z = new Float32Array(N), Z2 = new Float32Array(N);
  const yaw = DSD_YAW[i] * Math.PI / 180, cy = Math.cos(yaw), sy = Math.sin(yaw), dk = 1 - DSD_DARK[i], SH = [74, 56, 52];
  if (post) { // recorte real: a perspetiva e o relevo já vêm na fotografia; só se acerta o tom pelo dos incisivos e se escurece para trás
    // tom: acerta a metade mais clara do dente (a face virada para a câmara) pelo tom dos incisivos
    const hist = new Uint32Array(256); let cnt = 0; for (let o = 0; o < N * 4; o += 4) if (P[o + 3] > 200) { hist[(P[o] * 77 + P[o + 1] * 150 + P[o + 2] * 29) >> 8]++; cnt++; }
    let med = 0, acc = 0; while (med < 255 && acc + hist[med] < cnt / 2) acc += hist[med++];
    const m = [0, 0, 0]; let n = 0; for (let o = 0; o < N * 4; o += 4) if (P[o + 3] > 200 && ((P[o] * 77 + P[o + 1] * 150 + P[o + 2] * 29) >> 8) >= med) { m[0] += P[o]; m[1] += P[o + 1]; m[2] += P[o + 2]; n++; }
    const f = m.map((v, j) => clamp((tone.raw?.[j] || v / n) * .98 / (v / n), .6, 1.12)), mean = m.map((v, j) => v / n * f[j]);
    for (let o = 0; o < N * 4; o += 4) { if (!P[o + 3]) { A[o + 3] = 0; continue; }
      for (let ch = 0; ch < 3; ch++) { let b = mean[ch] + (P[o + ch] * f[ch] - mean[ch]) * 1.15; b += (col[ch] - b) * .22; A[o + ch] = clamp(SH[ch] + (b - SH[ch]) * dk, 0, 255); } A[o + 3] = P[o + 3]; }
    x.putImageData(im, 0, 0); R = { c, Wt, Ht, p, pl, post }; if (TEXC.size > 80) TEXC.clear(); TEXC.set(key, R); return R;
  }
  // distância ao contorno (por dentro), por varrimento em dois sentidos
  for (let k = 0; k < N; k++) D[k] = A[k * 4 + 3] > 127 ? 1e6 : 0;
  for (let y = 1; y < H; y++) for (let q = 1; q < W - 1; q++) { const k = y * W + q; if (D[k]) D[k] = Math.min(D[k], D[k - 1] + 1, D[k - W] + 1, D[k - W - 1] + 1.414, D[k - W + 1] + 1.414); }
  for (let y = H - 2; y >= 0; y--) for (let q = W - 2; q > 0; q--) { const k = y * W + q; if (D[k]) D[k] = Math.min(D[k], D[k + 1] + 1, D[k + W] + 1, D[k + W + 1] + 1.414, D[k + W - 1] + 1.414); }
  const ant = type === 'c' || type === 'l', Rr = Wt * (ant ? .16 : .2), eK = ant ? .5 : .62;
  for (let y = 0; y < H; y++) for (let q = 0; q < W; q++) { const k = y * W + q, t = 1 - Math.min(D[k], Rr) / Rr; Z[k] = Rr * eK * Math.sqrt(1 - t * t) + Wt * dsdRelief(type, (q - pl) / Wt, (y - p) / Ht); }
  for (let n = 0; n < 5; n++) { // suaviza o relevo
    for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) { const k = y * W + q; Z2[k] = (Z[k] * 2 + Z[k - 1] + Z[k + 1] + Z[k - W] + Z[k + W]) / 6; }
    for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) { const k = y * W + q; Z[k] = Z2[k]; }
  }
  const Ls = [[-.42, -.22, 1], [.42, -.22, 1]].map(v => { const l = Math.hypot(...v); return v.map(e => e / l); }), Hs = Ls.map(([a, b, c]) => { const l = Math.hypot(a, b, c + 1); return [a / l, b / l, (c + 1) / l]; });
  const wrap = .35, nrm = (Ls[0][2] + wrap) / (1 + wrap), ss = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let pm = null; if (P) { pm = [0, 0, 0]; let n = 0; for (let o = 0; o < N * 4; o += 4) if (P[o + 3] > 200) { pm[0] += P[o]; pm[1] += P[o + 1]; pm[2] += P[o + 2]; n++; } pm = pm.map(v => v / (n || 1)); }
  for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) {
    const k = y * W + q, o = k * 4; if (!(P ? P[o + 3] : A[o + 3])) { A[o + 3] = 0; continue; }
    let nx = -(Z[k + 1] - Z[k - 1]) / 2, ny = -(Z[k + W] - Z[k - W]) / 2, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const rx0 = nx, rz0 = nz, rx = nx * cy + nz * sy, rz = -nx * sy + nz * cy; nx = rx; nz = rz; // roda para distal (o arco afasta-se da câmara)
    let dif = 0, spec = 0, dif0 = 0;
    if (P) for (let j = 0; j < 2; j++) { const L = Ls[j]; dif0 += Math.max(0, (rx0 * L[0] + ny * L[1] + rz0 * L[2] + wrap) / (1 + wrap)) / nrm / 2; }
    for (let j = 0; j < 2; j++) { const L = Ls[j], Hh = Hs[j]; dif += Math.max(0, (nx * L[0] + ny * L[1] + nz * L[2] + wrap) / (1 + wrap)) / nrm / 2; if (nz > 0) spec += Math.exp(-(((nx - Hh[0]) / .09) ** 2 + ((ny - Hh[1]) / .1) ** 2)) + 1.6 * Math.exp(-(((nx - Hh[0]) / .03) ** 2 + ((ny - Hh[1]) / .06) ** 2)); }
    const u = (q - pl) / Wt, v = (y - p) / Ht, ao = .8 + .2 * ss(0, Wt * .16, D[k]);
    if (P) { // incisivo fotografado: mantém o esmalte real, com um pouco mais de volume (contraste e sombra junto ao contorno) e o efeito da rotação no arco
      const rr = clamp((.5 + .5 * dif) / (.5 + .5 * dif0), .55, 1.12) * dk * (.86 + .14 * ss(0, Wt * .12, D[k]));
      for (let ch = 0; ch < 3; ch++) { let b = pm[ch] + (P[o + ch] - pm[ch]) * 1.15; b += (col[ch] - b) * .22; A[o + ch] = clamp(SH[ch] + (b - SH[ch]) * rr, 0, 255); } A[o + 3] = P[o + 3]; continue; }
    const lit = Math.min(1.06, (.5 + .5 * dif) * ao) * dk, cerv = ss(.55, 0, v) * .5, inc = ant ? ss(.8, 1, v) * .2 : type === 'k' ? ss(.85, 1, v) * .08 : 0, sp = spec * (ant ? .16 : .12) * dk;
    const nzv = (((q * 73856093) ^ (y * 19349663)) >>> 0) % 5 - 2; // grão fino, para não parecer plástico
    for (let ch = 0; ch < 3; ch++) { let b = tone[ch] * (1 - cerv * [0, .05, .14][ch]); b += ([176, 190, 206][ch] - b) * inc; A[o + ch] = clamp(SH[ch] + (b - SH[ch]) * lit + 255 * sp + nzv, 0, 255); }
  }
  x.putImageData(im, 0, 0);
  R = { c, Wt, Ht, p, pl, post }; if (TEXC.size > 80) TEXC.clear(); TEXC.set(key, R); return R;
}
// cores aproximadas da escala VITA clássica (corpo do dente)
const VITA_HEX = { BL1: '#f9f7f1', BL2: '#f7f3ea', BL3: '#f5efe3', BL4: '#f2ead9', A1: '#f2e7d2', A2: '#eedcbf', A3: '#e8d1ad', 'A3.5': '#e2c79f', A4: '#d9b98c', B1: '#f4ecdb', B2: '#efe0c3', B3: '#e8d2a8', B4: '#e2c898', C1: '#e7ddc9', C2: '#e0d2b8', C3: '#d8c6a7', C4: '#cbb592', D2: '#e9dcc6', D3: '#e3d2b8', D4: '#ddc9a8' };
const shadeHex = s => { const m = String(s.cor || '').toUpperCase().replace(',', '.').match(/BL\s?[1-4]|[A-D]\s?[1-4](\.5)?/); return VITA_HEX[m ? m[0].replace(/\s/g, '') : 'A2'] || VITA_HEX.A2; };
const mixHex = (h, k, to = [0, 0, 0]) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v + (to[i] - v) * k)); return `rgb(${c.join(',')})`; };
// curva y(x) por interpolação linear de pontos (ordenados por x)
const interpY = (P, x) => { if (!P?.length) return null; if (x <= P[0].x) return P[0].y; for (let i = 1; i < P.length; i++) if (x <= P[i].x) { const a = P[i - 1], b = P[i], t = (x - a.x) / ((b.x - a.x) || 1); return a.y + (b.y - a.y) * t; } return P.at(-1).y; };
// contorno interior dos lábios (ordem LIP_IN): 0–10 lábio superior (canto a canto), 10–19 e 0 lábio inferior
const lipCurves = L => { const s = a => [...a].sort((p, q) => p.x - q.x); return { up: s(L.slice(0, 11)), lo: s([L[10], ...L.slice(11), L[0]]) }; };
// Realista, passo 1: apaga os dentes atuais que o desenho não tapa (píxeis claros e pouco saturados dentro dos lábios,
// acima do bordo atual ou do novo, o que for mais baixo; os inferiores ficam). Acima da margem desenhada passa a gengiva
// (no tom da gengiva do paciente, se estiver visível na foto); entre os dentes e no corredor, fundo escuro da boca.
// Nada mais da foto é alterado: lábios, gengiva e corredor do paciente ficam como estão (como num DSD real).
function dsdErase(ctx, M) {
  const tr = ctx.getTransform(), k = tr.a, cv = ctx.canvas; if (!(k > 0) || Math.abs(tr.b) > 1e-6) return;
  const toC = q => ({ x: k * q.x + tr.e, y: tr.d * q.y + tr.f }), Lc = M.lips.map(toC);
  const x0 = Math.max(0, Math.floor(Math.min(...Lc.map(q => q.x))) - 2), x1 = Math.min(cv.width, Math.ceil(Math.max(...Lc.map(q => q.x))) + 2);
  const y0 = Math.max(0, Math.floor(Math.min(...Lc.map(q => q.y))) - 2), y1 = Math.min(cv.height, Math.ceil(Math.max(...Lc.map(q => q.y))) + 2), W = x1 - x0, H = y1 - y0;
  if (W < 6 || H < 6) return;
  const mc = document.createElement('canvas'); mc.width = W; mc.height = H; const mx = mc.getContext('2d');
  mx.beginPath(); Lc.forEach((q, i) => i ? mx.lineTo(q.x - x0, q.y - y0) : mx.moveTo(q.x - x0, q.y - y0)); mx.closePath(); mx.fill();
  const inM = mx.getImageData(0, 0, W, H).data, im = ctx.getImageData(x0, y0, W, H), px = im.data;
  const byX = [...M.teeth].sort((a, b) => (a.x0 + a.x1) - (b.x0 + b.x1)), edgeP = byX.map(T => ({ x: (T.x0 + T.x1) / 2, y: T.yE }));
  const drop = (M.oldEdge ? 0 : Math.max(0, (M.siY ?? M.edgeY) - M.edgeY)) + .6 / M.sc.mm; // o bordo atual pode estar abaixo do novo
  const gL = Math.min(...byX.flatMap(T => [T.x0, T.x1])), gR = Math.max(...byX.flatMap(T => [T.x0, T.x1]));
  const gumY = x => { const T = byX.find(T => x >= Math.min(T.x0, T.x1) && x <= Math.max(T.x0, T.x1)); if (!T) return null; const u = Math.abs(x - T.x0) / (Math.abs(T.x1 - T.x0) || 1); return T.yM + (T.yE - T.yM) * .38 * (1 - Math.sin(Math.PI * u)); };
  // Até onde apagar: a separação real entre os dentes de cima e os de baixo. Parte-se da linha do bordo atual (marcas do
  // central e dos caninos, prolongada para trás pela curva do sorriso) e procura-se, coluna a coluna, o vale escuro entre as arcadas logo abaixo;
  // na dúvida apaga-se um pouco mais abaixo (o que se apaga a mais dos inferiores é reposto pela continuação deles).
  const mmc = Math.abs(tr.d) / M.sc.mm, oe = M.oldEdge;
  const prior = x => !oe ? interpY(edgeP, x) + Math.max(0, (M.siY ?? M.edgeY) - M.edgeY) : x < oe[0].x ? oe[0].y + Math.min(0, interpY(edgeP, x) - interpY(edgeP, oe[0].x)) : x > oe[2].x ? oe[2].y + Math.min(0, interpY(edgeP, x) - interpY(edgeP, oe[2].x)) : interpY(oe, x); // para trás dos caninos acompanha a curva do sorriso (sobe), para não entrar pelos dentes inferiores
  const lum = (c, y) => { const o = (y * W + c) * 4; return .3 * px[o] + .59 * px[o + 1] + .11 * px[o + 2]; }, sep = new Float32Array(W);
  for (let c = 0; c < W; c++) {
    const e = prior((c + x0 - tr.e) / k) * tr.d + tr.f - y0, ya = Math.max(3, Math.round(e - .5 * mmc)), yb = Math.min(H - 4, Math.round(e + 2 * mmc)), up = Math.max(3, Math.round(3 * mmc)); let best = -1;
    const v = y => (lum(c, y - 2) + lum(c, y - 1) + lum(c, y) + lum(c, y + 1) + lum(c, y + 2)) / 5;
    for (let y = ya; y <= yb && best < 0; y++) { // primeiro vale nítido a descer: dente claro por cima, mais escuro aqui, e volta a clarear (ou fica escuro) por baixo
      if (inM[(y * W + c) * 4 + 3] < 128) continue; const vy = v(y); if (vy > v(y - 2) || vy > v(y + 2)) continue;
      let mxA = 0; for (let q = Math.max(2, y - up); q < y; q++) mxA = Math.max(mxA, lum(c, q)); if (mxA - vy > 24) best = y;
    }
    sep[c] = best > 0 ? best : e + .3 * mmc;
  }
  { const r = Math.max(2, Math.round(W / 70)), s2 = Float32Array.from(sep); for (let c = 0; c < W; c++) { const w = []; for (let d = -r; d <= r; d++) if (c + d >= 0 && c + d < W) w.push(s2[c + d]); w.sort((p, q) => p - q); sep[c] = w[w.length >> 1]; } } // mediana: linha coerente, sem saltos
  const colY = [], colG = [], colE = []; for (let c = 0; c < W; c++) { const x = (c + x0 - tr.e) / k; colE[c] = interpY(edgeP, x) * tr.d + tr.f - y0; colY[c] = Math.max(colE[c] + .6 * mmc, sep[c] + .4 * mmc); const g = x >= gL && x <= gR ? gumY(x) : null; colG[c] = g == null ? -1e9 : g * tr.d + tr.f - y0; }
  const A = new Float32Array(W * H), gum = [], dark = [];
  for (let y = 0; y < H; y++) for (let c = 0; c < W; c++) {
    const i = y * W + c, o = i * 4; if (inM[o + 3] < 128) continue;
    const r = px[o], g = px[o + 1], b = px[o + 2], mxv = Math.max(r, g, b), sat = mxv ? (mxv - Math.min(r, g, b)) / mxv : 0, Y = .3 * r + .59 * g + .11 * b;
    if (Y > 62 && sat < .5 && y < colY[c]) A[i] = 1;
    else if (sat > .38 && r > g + 35 && Y > 60 && Y < 210) gum.push(r, g, b); else if (Y < 55) dark.push(r, g, b);
  }
  const med = (a, def) => { if (a.length < 120) return def; const out = []; for (let ch = 0; ch < 3; ch++) { const v = []; for (let j = ch; j < a.length; j += 3) v.push(a[j]); v.sort((p, q) => p - q); out.push(v[v.length >> 1]); } return out; };
  const G = med(gum, [196, 108, 112]), Dk = med(dark, [34, 14, 16]).map((v, i) => Math.round(v * .5 + [26, 10, 12][i] * .5));
  // alarga um pouco e esbate a máscara (rebordos suaves)
  const R = Math.max(1, Math.round(W / 260)), tmp = new Float32Array(W * H);
  const pass = (src, dst, horiz, mxOp) => { for (let y = 0; y < H; y++) for (let c = 0; c < W; c++) { let s = 0, n = 0, m = 0; for (let d = -R; d <= R; d++) { const yy = horiz ? y : y + d, cc = horiz ? c + d : c; if (yy < 0 || yy >= H || cc < 0 || cc >= W) continue; const v = src[yy * W + cc]; s += v; n++; if (v > m) m = v; } dst[y * W + c] = mxOp ? m : s / n; } };
  pass(A, tmp, true, true); pass(tmp, A, false, true); pass(A, tmp, true, false); pass(tmp, A, false, false);
  // Entre as arcadas: em vez de uma faixa preta de recorte duro, os dentes inferiores continuam para cima (a parte que os
  // superiores antigos tapavam) e perdem-se na sombra dos superiores novos.
  const bot = new Int32Array(W).fill(-1), base = new Float32Array(W * 3), bs = new Float32Array(W * 3), fl = Math.max(6, 3.5 / M.sc.mm * Math.abs(tr.d)), shl = Math.max(3, 2.2 / M.sc.mm * Math.abs(tr.d));
  for (let c = 0; c < W; c++) { let y = H - 2; while (y > 0 && !(A[y * W + c] > .5)) y--; if (y <= 0) continue;
    let n = 0, s0 = 0, s1 = 0, s2 = 0; for (let yy = y + 3; yy < Math.min(H, y + 10); yy++) { const o = (yy * W + c) * 4; if (inM[o + 3] < 128 || A[yy * W + c] > .15) continue; const r = px[o], g = px[o + 1], b = px[o + 2], mxv = Math.max(r, g, b), Y = .3 * r + .59 * g + .11 * b; if (Y > 60 && !(r - g > 65 && b < g + 25)) { s0 += r; s1 += g; s2 += b; n++; } } // dente (também escurecido ou manchado); lábio não
    if (n >= 2) { bot[c] = y; base[c * 3] = s0 / n; base[c * 3 + 1] = s1 / n; base[c * 3 + 2] = s2 / n; } }
  { // colunas sem dente por baixo (linhas entre dentes, falhas): preenche pelas vizinhas próximas; depois alisa na horizontal
    const gapMax = Math.max(4, Math.round(W / 60)), rad = Math.max(2, Math.round(W / 220)); let last = -1;
    for (let c = 0; c < W; c++) { if (bot[c] < 0) continue; if (last >= 0 && c - last > 1 && c - last <= gapMax) for (let q = last + 1; q < c; q++) { const t = (q - last) / (c - last); bot[q] = Math.round(bot[last] + (bot[c] - bot[last]) * t); for (let ch = 0; ch < 3; ch++) base[q * 3 + ch] = base[last * 3 + ch] + (base[c * 3 + ch] - base[last * 3 + ch]) * t; } last = c; }
    const b2 = new Int32Array(W).fill(-1);
    for (let c = 0; c < W; c++) { if (bot[c] < 0) continue; let n = 0, sb = 0; for (let d = -rad; d <= rad; d++) { const cc = c + d; if (cc < 0 || cc >= W || bot[cc] < 0) continue; for (let ch = 0; ch < 3; ch++) bs[c * 3 + ch] += base[cc * 3 + ch]; sb += bot[cc]; n++; } for (let ch = 0; ch < 3; ch++) bs[c * 3 + ch] /= n; b2[c] = Math.round(sb / n); }
    bot.set(b2);
  }
  const hh = Math.max(4, (M.edgeY - M.marginY) * k * .7);
  for (let y = 0; y < H; y++) for (let c = 0; c < W; c++) {
    const i = y * W + c, o = i * 4; let a = A[i]; if (a <= 0.01 || inM[o + 3] < 128) continue;
    const gy = colG[c], tg = clamp((gy - y) / 2 + .5, 0, 1); // 1 = gengiva, 0 = escuro (transição de ~2 px na margem)
    const fG = .8 + .25 * clamp(1 - (gy - y) / hh, 0, 1), fD = 1.25 - .55 * clamp((y - gy) / hh, 0, 1), nz = ((i * 2654435761) >>> 0) % 9 - 4;
    const lw = bot[c] >= 0 && y <= bot[c] + 3 ? Math.pow(clamp(1 - (bot[c] - y) / fl, 0, 1), 1.4) * clamp(.25 + .65 * (y - colE[c]) / shl, .25, .9) : 0; // dentes inferiores a sair da sombra
    for (let ch = 0; ch < 3; ch++) { const dkc = Dk[ch] * fD, t = (G[ch] * fG + nz) * tg + (dkc + (bs[c * 3 + ch] - dkc) * lw + nz * .4) * (1 - tg); px[o + ch] = px[o + ch] + (clamp(t, 0, 255) - px[o + ch]) * a; }
  }
  ctx.putImageData(im, x0, y0);
}
// Realista com arcada real: uma fotografia de uma arcada superior completa (dentes, gengiva e papilas) é deformada como
// um todo para as posições planeadas — em largura, dente a dente (entre pontos de contacto); em altura, coluna a coluna
// (margem e bordo interpolados entre os dentes). Os dentes não são desenhados nem sombreados: são a fotografia.
let ARC_C = null;
function arcGeo(M, a) { // correspondência arcada fotografada → posições planeadas
  const L = [5, 4, 3, 2, 1, 0, 6, 7, 8, 9, 10, 11].map(i => M.teeth[i]); if (L.some(T => !T)) return null; // 16 … 26, da esquerda para a direita
  const lo = T => Math.min(T.x0, T.x1), hi = T => Math.max(T.x0, T.x1), bt = [lo(L[0])];
  for (let j = 1; j < 12; j++) bt.push((hi(L[j - 1]) + lo(L[j])) / 2); bt.push(hi(L[11]));
  for (let j = 1; j < 13; j++) if (bt[j] < bt[j - 1] + 1) bt[j] = bt[j - 1] + 1;
  const sb = a.teeth.map(t => t[0]).concat(a.teeth[11][1]), mids = b => b.slice(0, 12).map((v, j) => (v + b[j + 1]) / 2), tc = mids(bt), scn = mids(sb);
  const lin = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let j = 1; j < xs.length; j++) if (x <= xs[j]) { const t = (x - xs[j - 1]) / (xs[j] - xs[j - 1]); return ys[j - 1] + (ys[j] - ys[j - 1]) * t; } return ys.at(-1); };
  const tM = L.map(T => T.yM), tE = L.map(T => T.yE), sM = a.teeth.map(t => t[2]), sE = a.teeth.map(t => t[3]);
  const k0 = (bt[1] - bt[0]) / (sb[1] - sb[0]), k1 = (bt[12] - bt[11]) / (sb[12] - sb[11]);
  const fwd = (xs, ys) => { // ponto da fotografia da arcada → ponto na foto do paciente
    let X; if (xs < sb[0]) X = bt[0] + (xs - sb[0]) * k0; else if (xs >= sb[12]) X = bt[12] + (xs - sb[12]) * k1; else { let j = 0; while (j < 11 && xs >= sb[j + 1]) j++; X = bt[j] + (xs - sb[j]) * (bt[j + 1] - bt[j]) / (sb[j + 1] - sb[j]); }
    const yMt = lin(tc, tM, X), yMs = lin(scn, sM, xs), kv = (lin(tc, tE, X) - yMt) / (lin(scn, sE, xs) - yMs); return { x: X, y: yMt + (ys - yMs) * kv };
  };
  return { bt, sb, tc, scn, lin, tM, tE, sM, sE, k0, k1, fwd };
}
function dsdArc(M, a, img, s, d) {
  const G = arcGeo(M, a); if (!G) return null; const { bt, sb, tc, scn, lin, tM, tE, sM, sE, k0, k1 } = G, col = dsdCol(s, d);
  const key = JSON.stringify([a.id, bt.map(Math.round), tM.map(Math.round), tE.map(Math.round), col, s.cor || '']); if (ARC_C?.key === key) return ARC_C;
  const X0 = Math.floor(bt[0] - sb[0] * k0), X1 = Math.ceil(bt[12] + (a.w - sb[12]) * k1), cols = []; let Y0 = Infinity, Y1 = -Infinity;
  const SS = (X1 - X0) > 1800 ? 1 : 2; // desenha ao dobro da resolução e reduz no fim: contornos e pormenor sem serrilha
  for (let q = 0; q < (X1 - X0) * SS; q++) {
    const xc = X0 + (q + .5) / SS; let xs, sw;
    if (xc < bt[0]) { xs = sb[0] + (xc - bt[0]) / k0; sw = 1 / k0; } else if (xc >= bt[12]) { xs = sb[12] + (xc - bt[12]) / k1; sw = 1 / k1; }
    else { let j = 0; while (j < 11 && xc >= bt[j + 1]) j++; sw = (sb[j + 1] - sb[j]) / (bt[j + 1] - bt[j]); xs = sb[j] + (xc - bt[j]) * sw; }
    sw = Math.max(1, sw / SS);
    const yMt = lin(tc, tM, xc), yMs = lin(scn, sM, xs), kv = (lin(tc, tE, xc) - yMt) / (lin(scn, sE, xs) - yMs), top = yMt - yMs * kv;
    cols.push([xs, sw, top, a.h * kv, yMt]); Y0 = Math.min(Y0, top); Y1 = Math.max(Y1, top + a.h * kv);
  }
  Y0 = Math.floor(Y0); const W0 = X1 - X0, H0 = Math.ceil(Y1 - Y0); if (!(W0 > 4 && H0 > 4 && W0 < 6000 && H0 < 6000)) return null;
  const W = W0 * SS, H = H0 * SS, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  cols.forEach(([xs, sw, top, h], i) => x.drawImage(img, clamp(xs - sw / 2, 0, a.w - sw), 0, sw, a.h, i, (top - Y0) * SS, 1, h * SS));
  x.globalCompositeOperation = 'source-atop';
  // cor, brilho e tom só nos dentes (abaixo da linha das margens); a gengiva fica como na fotografia
  x.save(); x.beginPath(); x.moveTo(0, H); cols.forEach((q, i) => x.lineTo(i, (q[4] - Y0) * SS)); x.lineTo(W, H); x.closePath(); x.clip();
  if (s.cor) { x.globalAlpha = .12; x.fillStyle = shadeHex(s); x.fillRect(0, 0, W, H); }
  if (d.lum) { x.globalAlpha = Math.abs(d.lum) * (d.lum > 0 ? .45 : .35); x.fillStyle = d.lum > 0 ? '#ffffff' : '#3a2a22'; x.fillRect(0, 0, W, H); }
  if (d.warm) { x.globalAlpha = Math.abs(d.warm) * .25; x.fillStyle = d.warm > 0 ? '#e6bd85' : '#d9e6f7'; x.fillRect(0, 0, W, H); }
  x.restore(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1;
  // corredor bucal: escurece progressivamente para os cantos da boca (a luz não chega lá atrás)
  for (const [xa, xb] of [[(M.midX - X0) * SS, 0], [(M.midX - X0) * SS, W]]) { const g = x.createLinearGradient(xa, 0, xb, 0); g.addColorStop(0, 'rgba(30,10,12,0)'); g.addColorStop(.5, 'rgba(30,10,12,0)'); g.addColorStop(.8, 'rgba(30,10,12,.22)'); g.addColorStop(1, 'rgba(30,10,12,.6)'); x.fillStyle = g; x.fillRect(Math.min(xa, xb), 0, Math.abs(xb - xa), H); }
  return ARC_C = { key, c, x: X0, y: Y0, w: W0, h: H0 };
}
function drawDsd(ctx, s, lw, sel = null) {
  const M = dsdModel(s); if (!M) return false; const d = dsdOf(s), FAM = d.fam && tlib()?.[d.fam] ? d.fam : Object.keys(tlib() || {})[0];
  const lipPath = () => { const P = M.lips, n = P.length, mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }), m0 = mid(P[n - 1], P[0]); ctx.beginPath(); ctx.moveTo(m0.x, m0.y); // curva suave pelos pontos (sem cantos)
    for (let i = 0; i < n; i++) { const m1 = mid(P[i], P[(i + 1) % n]); ctx.quadraticCurveTo(P[i].x, P[i].y, m1.x, m1.y); } ctx.closePath(); };
  const hasLips = M.lips?.length > 12, Hc = M.edgeY - M.marginY;
  if (d.real && hasLips) dsdErase(ctx, M);
  ctx.save(); if (hasLips) { lipPath(); ctx.clip(); }
  if (d.real && hasLips) {
    const base = shadeHex(s), fam = FAM;
    // fundo entre dentes: sombra interproximal (cor do dente escurecida), para não aparecerem buracos pretos entre coroas
    if (!(arcOf(d) && tlibImg(arcOf(d).url))) for (const T of M.teeth) { if (libEnt(fam, T.type, T.t[1] === '5' ? 4 : 3)?.real) continue; /* coroas completas sobrepostas: não precisam de fundo */ const a = Math.min(T.x0, T.x1), b = Math.max(T.x0, T.x1), w = b - a; const g = ctx.createLinearGradient(0, T.yM, 0, T.yE); g.addColorStop(0, mixHex(base, .6, [120, 60, 55])); g.addColorStop(1, mixHex(base, .72, [40, 25, 25])); ctx.fillStyle = g; ctx.fillRect(a - w * .06, T.yM + (T.yE - T.yM) * .2, w * 1.12, (T.yE - T.yM) * .5); }
    const arc = arcOf(d), aimg = arc && tlibImg(arc.url), AR = aimg && dsdArc(M, arc, aimg, s, d);
    if (AR) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(AR.c, AR.x, AR.y, AR.w, AR.h); } else {
    // de trás para a frente (molar → central): o dente da frente tapa a parte mesial do de trás e faz-lhe sombra
    const col = dsdCol(s, d);
    const nextReal = (T, i) => i < 5 && !!libEnt(fam, DSD_T[i + 1][2], i + 1)?.real;
    for (const T of [...M.teeth].sort((p, q) => Math.abs(q.x0 - M.midX) - Math.abs(p.x0 - M.midX))) {
      const i = DSD_T.findIndex(r => r[0] === T.t || r[1] === T.t), w = Math.abs(T.x1 - T.x0), h = T.yE - T.yM, sg = T.x1 < T.x0 ? -1 : 1;
      const tx = dsdTex(T.type, i, fam, col, h / w), ovM = tx.post ? 0 : w * [.015, .05, .1, .14, .16, .18][i], ovD = tx.post ? 0 : w * .03, kx = (w + ovM + ovD) / tx.Wt, ky = h / tx.Ht;
      ctx.save(); ctx.translate(T.x0, 0); ctx.scale(sg, 1);
      if (!nextReal(T, i)) { const sh = ctx.createLinearGradient(w * .9, 0, w * 1.3, 0); sh.addColorStop(0, 'rgba(20,8,8,.38)'); sh.addColorStop(1, 'rgba(20,8,8,0)'); ctx.fillStyle = sh; ctx.fillRect(w * .9, T.yM + h * .12, w * .4, h * .8); } // (as coroas reais já trazem a sombra do dente da frente)
      ctx.drawImage(tx.c, -ovM - tx.pl * kx, T.yM - tx.p * ky, tx.c.width * kx, tx.c.height * ky); ctx.restore();
    }
    }
    // sombra do lábio sobre os dentes e nos cantos da boca (a luz vem de frente; o lábio projeta sombra para dentro)
    ctx.save(); /* o traço fica fora da boca (cortado); só a sombra cai para dentro */ ctx.translate(0, -Hc); ctx.beginPath(); M.lips.slice(0, 11).forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.shadowOffsetY = Hc * ctx.getTransform().d; ctx.shadowColor = 'rgba(25,8,8,.55)'; ctx.shadowBlur = Math.max(4, Hc * .25 * ctx.getTransform().d); ctx.lineWidth = Math.max(2, Hc * .08); ctx.strokeStyle = '#000'; ctx.stroke(); ctx.restore();
  } else if (arcOf(d)?.out?.length === 12 && arcGeo(M, arcOf(d))) { // contornos reais dos dentes da arcada escolhida, deformados como a fotografia: traço fino
    const G = arcGeo(M, arcOf(d)); ctx.save(); ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = lw * .5; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = lw * .3;
    for (const o of arcOf(d).out) { if (o.length < 6) continue; const P = o.map(([x, y]) => G.fwd(x, y)), n = P.length, mid = (p, q) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }), m0 = mid(P[n - 1], P[0]);
      ctx.beginPath(); ctx.moveTo(m0.x, m0.y); for (let i = 0; i < n; i++) { const m1 = mid(P[i], P[(i + 1) % n]); ctx.quadraticCurveTo(P[i].x, P[i].y, m1.x, m1.y); } ctx.closePath();
      if (d.fill) { ctx.save(); ctx.shadowColor = 'transparent'; ctx.fillStyle = 'rgba(255,250,240,.28)'; ctx.fill(); ctx.restore(); } ctx.stroke(); }
    ctx.restore();
  } else M.teeth.forEach((T, j) => { // contornos: só o traço fino sobre a foto (com halo escuro para se ler sobre dentes claros)
    const N = j % 6 >= 2 ? M.teeth[j - 1] : null; ctx.save(); // de canino para trás, a parte tapada pelo dente da frente não se desenha
    if (N) { ctx.beginPath(); ctx.rect(-1e5, -1e5, 2e5, 2e5); dsdPath(ctx, N, FAM, true); ctx.clip('evenodd'); }
    dsdPath(ctx, T, FAM);
    if (d.fill) { const g = ctx.createLinearGradient(0, T.yM, 0, T.yE); g.addColorStop(0, 'rgba(255,244,226,.42)'); g.addColorStop(.7, 'rgba(255,255,255,.30)'); g.addColorStop(1, 'rgba(225,235,245,.22)'); ctx.fillStyle = g; ctx.fill(); }
    ctx.save(); ctx.lineJoin = 'round'; ctx.shadowColor = 'rgba(0,0,0,.4)'; ctx.shadowBlur = lw * .5; ctx.strokeStyle = 'rgba(255,255,255,.92)'; ctx.lineWidth = lw * .3; ctx.stroke(); ctx.restore(); ctx.restore();
  });
  ctx.restore();
  if (sel) { const T = M.teeth.find(x => x.t === sel); if (T) { dsdPath(ctx, T, FAM); ctx.strokeStyle = '#ff4f12'; ctx.lineWidth = lw * 1.3; ctx.stroke(); } }
  if (d.real && !sel) return true;
  // linha média (fora do corte, fina)
  ctx.save(); ctx.strokeStyle = 'rgba(255,79,18,.85)'; ctx.lineWidth = lw * .35; ctx.setLineDash([lw * 3, lw * 2]);
  ctx.beginPath(); ctx.moveTo(M.midX, M.marginY - Hc * .4); ctx.lineTo(M.midX, M.edgeY + Hc * .4); ctx.stroke(); ctx.restore();
  return true;
}
// Biblioteca de dentes (texturas reais recortadas de fotografias; importada pelo utilizador e guardada só neste dispositivo):
// { famílias: { A: { c|l|k|p: { tex: dataURL (mesial à esquerda), ar, uv } } } }
const TLIB_IMG = new Map(), GUM_TEX = 'lib/gengiva.webp?v=81';
function tlibImg(url) { let im = TLIB_IMG.get(url); if (!im) { im = new Image(); im.onload = () => { if (S.step === 'proposta') { renderPView(); } }; im.src = url; TLIB_IMG.set(url, im); } return im.complete && im.naturalWidth ? im : null; }
// biblioteca incluída na app (lib/dentes.json) + formas importadas pelo utilizador (S.settings.tlib)
let TLIB_BUILTIN = null, ARCS = []; // ARCS: arcadas superiores reais completas (foto + posição de cada dente)
const arcOf = d => d.arc === 'x' ? null : (ARCS.find(a => a.id === d.arc) || ARCS[0] || null);
fetch('lib/dentes.json?v=81').then(r => r.json()).then(j => { TLIB_BUILTIN = j.familias || null; ARCS = (j.arcos || []).map(a => ({ ...a, url: a.img + '?v=81' })); if (S.step === 'proposta') { renderDsdCard(); renderPView(); } }).catch(() => {});
const tlib = () => (TLIB_BUILTIN || S.settings.tlib) ? { ...(TLIB_BUILTIN || {}), ...(S.settings.tlib || {}) } : null;
const tlibLoaded = () => [GUM_TEX].concat(ARCS.map(a => a.url), Object.values(tlib() || {}).flatMap(F => Object.values(F)).map(e => e.tex)).every(u => TLIB_IMG.get(u)?.complete);
// carrega todas as texturas (antes de exportar e ao entrar na Proposta)
const tlibReady = () => Promise.all([GUM_TEX].concat(ARCS.map(a => a.url), Object.values(tlib() || {}).flatMap(F => Object.values(F)).map(e => e.tex)).map(u => { tlibImg(u); const im = TLIB_IMG.get(u); return im.decode ? im.decode().catch(() => {}) : null; }));
function tlibTex(fam, type) { const F = tlib()?.[fam]; if (!F) return null; const e = F[type] || (type === 'p' ? F.k : type === 'm' ? (F.p || F.k) : null) || F.c; return e ? tlibImg(e.tex) : null; }
const canDsd = s => !!(s.dsd?.on && s.photos.sorA && dsdModel(s));
// atual | desenho, lado a lado (exportação)
function dsdPair(s, o = {}) {
  const a = renderPhoto(s, 'sorA', 'plain', o), b = renderPhoto(s, 'sorA', 'dsd', o); if (!a || !b) return null;
  const p = s.photos.sorA, M = dsdModel(s), k = a.width / p.W;
  // recorta à zona do sorriso para os dentes ficarem grandes
  const xs = M.teeth.flatMap(T => [T.x0, T.x1]), x0 = Math.min(...xs), x1 = Math.max(...xs), cx = (x0 + x1) / 2, ww = (x1 - x0) * 1.9, hh = ww * .62, cy = (M.marginY + M.edgeY) / 2;
  const r = { x: clamp((cx - ww / 2) * k, 0, a.width - 10), y: clamp((cy - hh / 2) * k, 0, a.height - 10) }; r.w = Math.min(ww * k, a.width - r.x); r.h = Math.min(hh * k, a.height - r.y);
  if (o.full) Object.assign(r, { x: 0, y: 0, w: a.width, h: a.height }); // face completa, sem recorte
  const H = Math.round(r.h), W = Math.round(r.w), gap = Math.round(H * .02), band = Math.round(H * (o.full ? .06 : .09));
  const c = document.createElement('canvas'); c.width = W * 2 + gap; c.height = H + band; const x = c.getContext('2d');
  x.fillStyle = o.bg || '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(a, r.x, r.y, r.w, r.h, 0, band, W, H); x.drawImage(b, r.x, r.y, r.w, r.h, W + gap, band, W, H);
  x.font = `700 ${Math.round(band * .5)}px ${JK ? "'Plus Jakarta Sans'," : ''} system-ui, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.fillStyle = '#a3a3ab'; x.fillText('ATUAL', W / 2, band / 2); x.fillStyle = '#ff4f12'; x.fillText('DESENHO PROPOSTO', W + gap + W / 2, band / 2);
  return c;
}

// ================= escala =================
const ownCal = p => p?.calOn && p.calMm > 0 && p.pts?.S1 ? p.calMm / Math.max(1, dist(p.pts.S1, p.pts.S2)) : null;
// Calibração por um dente medido na boca (s.calTooth = { t: '11' | '21', dim: 'h' | 'w', mm }), com os pontos já marcados
// na foto 4 (afastadores): comprimento = margem cervical → bordo incisal; largura = entre os pontos de contacto.
const CAL_DIM = { h: 'comprimento', w: 'largura' };
function toothPx(s) {
  const p = s.photos.afast, slot = slotOf('afast'); if (!p?.pts || !groupOk(p, 'teeth')) return null;
  const D = dispPts(p, slot), t = [0, 1, 2, 3, 4, 5, 6].map(i => D['T' + i].x).sort((a, b) => a - b);
  let [z1, z2] = [D.Z1, D.Z2]; if (z1.x > z2.x) [z1, z2] = [z2, z1];
  let [i1, i2] = [D.I1, D.I2]; if (i1.x > i2.x) [i1, i2] = [i2, i1];
  return { p, w11: t[3] - t[2], w21: t[4] - t[3], h11: i1.y - z1.y, h21: i2.y - z2.y, i11: i1.y, i21: i2.y };
}
function toothCal(s) {
  const c = s.calTooth; if (!c?.mm || !c.t || !c.dim) return null;
  const T = toothPx(s); if (!T || !T.p.icPx) return null;
  const px = T[c.dim + c.t]; if (!(px > 5)) return null;
  return { icMm: T.p.icPx * c.mm / px, cal: true, src: slotOf('afast'), how: `calibrada pelo ${CAL_DIM[c.dim]} do ${c.t} (${String(c.mm).replace('.', ',')} mm)` };
}
function scaleRef(s, noTooth = false) {
  const tc = !noTooth && toothCal(s); if (tc) return tc;
  const ps = SLOTS.filter(o => o.face).map(o => ({ o, p: s.photos[o.id] })).filter(x => x.p && x.p.icPx);
  const c = ps.find(x => ownCal(x.p)); if (c) return { icMm: c.p.icPx * ownCal(c.p), cal: true, src: c.o };
  const best = ps.sort((a, b) => b.p.open - a.p.open)[0];
  return best ? { icMm: best.p.icPx * IRIS_MM / best.p.irisPx, cal: false, src: best.o } : null;
}
function mmpxOf(p, slot, s) {
  const own = ownCal(p);
  if (slot.profile) {
    if (own) return { mm: own, cal: true, how: 'calibrada nesta foto' };
    const rep = s.photos.rep, r = rep?.thirds && mmpxOf(rep, slotOf('rep'), s);
    if (r && p.moved?.SN && p.moved?.ME) { const px = Math.abs(p.pts.ME.y - p.pts.SN.y); if (px > 5) return { mm: rep.thirds.low * r.mm / px, cal: false, how: 'transferida da foto 1 pelo terço inferior' }; }
    return null;
  }
  const r = scaleRef(s);
  if (p.icPx && r) return { mm: r.icMm / p.icPx, cal: r.cal, how: r.how || (r.cal ? `calibrada na foto ${slotNum(r.src.id)}` : `estimada pela íris (foto ${slotNum(r.src.id)})`) };
  if (own) return { mm: own, cal: true, how: 'calibrada nesta foto' };
  return null;
}

// ================= orientação dos close-ups e intraoral frontal pela foto extraoral =================
// A foto extraoral é nivelada pela bipupilar. O close-up é procurado dentro da zona da boca dessa foto
// (correlação cruzada normalizada sobre rotação, escala e posição); o ângulo encontrado transfere o nivelamento.
const AL_V = 1, AL_MIN = 0.5; // versão do método; correlação mínima para aceitar
const alignRef = (s, slot) => slot.alignTo.find(id => { const r = s.photos[id]; return r && imgOf(s, id) && r.det === 'ok' && r.pts?.C1 && r.pts?.C2; }) || '';
function alignRot(s, p, slot) { // rotação efetiva = ângulo relativo à foto de referência + nivelamento atual dessa foto + ajuste manual
  const ref = p.al?.ok && p.al.slot === slot.id ? s.photos[p.al.ref] : null;
  p.rot = (ref ? p.al.rel + (ref.rot || 0) : 0) + (p.al?.slot === slot.id ? p.al.adj || 0 : 0);
  return p.rot;
}
function grayOf(draw, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.imageSmoothingQuality = 'high'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); draw(ctx);
  const d = ctx.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) g[i] = d[i * 4] * .299 + d[i * 4 + 1] * .587 + d[i * 4 + 2] * .114;
  return g;
}
function shrink(img, W, H, w) { const c = document.createElement('canvas'); c.width = w; c.height = Math.max(1, Math.round(H * w / W)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; }
function integ(R, w, h, sq) { const I = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) { let row = 0; for (let x = 0; x < w; x++) { const v = R[y * w + x]; row += sq ? v * v : v; I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row; } } return I; }
// melhor correlação do modelo T (tw×th) dentro de R (rw×rh), nas posições do intervalo dado
function nccBest(R, I1, I2, rw, rh, T, tw, th, x0 = 0, x1 = rw - tw, y0 = 0, y1 = rh - th) {
  const n = tw * th; let mt = 0; for (let i = 0; i < n; i++) mt += T[i]; mt /= n;
  const Tz = new Float32Array(n); let st = 0; for (let i = 0; i < n; i++) { Tz[i] = T[i] - mt; st += Tz[i] * Tz[i]; }
  if (st < n * 4) return { sc: -1 }; // modelo sem contraste
  const W1 = rw + 1, box = (I, x, y) => I[(y + th) * W1 + x + tw] - I[y * W1 + x + tw] - I[(y + th) * W1 + x] + I[y * W1 + x];
  let best = { sc: -1, x: 0, y: 0 };
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(rw - tw, x1); y1 = Math.min(rh - th, y1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    let sx = 0; for (let j = 0; j < th; j++) { const ro = (y + j) * rw + x, to = j * tw; for (let i = 0; i < tw; i++) sx += R[ro + i] * Tz[to + i]; }
    const s1 = box(I1, x, y), vr = box(I2, x, y) - s1 * s1 / n; if (vr <= 1e-6) continue;
    const sc = sx / Math.sqrt(st * vr); if (sc > best.sc) best = { sc, x, y };
  }
  return best;
}
async function alignMatch(refImg, refP, cImg, cP) {
  const c1 = refP.pts.C1, c2 = refP.pts.C2, mw = dist(c1, c2), mc = mix(c1, c2, .5);
  const box = { x: mc.x - 2 * mw, y: mc.y - 1.6 * mw, w: 4 * mw, h: 3.2 * mw }; // zona da boca na foto extraoral (sem rodar)
  const small = shrink(cImg, cP.W, cP.H, 400), ar = cP.H / cP.W;
  const level = (RW, angs, fs, win) => {
    const RH = Math.round(RW * box.h / box.w), k = RW / box.w;
    const R = grayOf(x => x.drawImage(refImg, box.x, box.y, box.w, box.h, 0, 0, RW, RH), RW, RH), I1 = integ(R, RW, RH, false), I2 = integ(R, RW, RH, true);
    let best = { sc: -1 };
    for (const a of angs) for (const f of fs) {
      const Wt = f * RW, tw = Math.round(.6 * Wt), th = Math.round(.6 * Wt * ar); if (tw < 8 || th < 8 || tw >= RW || th >= RH) continue;
      const T = grayOf(x => { x.translate(tw / 2, th / 2); x.rotate(a); x.drawImage(small, -Wt / 2, -Wt * ar / 2, Wt, Wt * ar); }, tw, th);
      const w0 = win ? { x0: Math.floor(win.cx * k - tw / 2 - win.r), x1: Math.ceil(win.cx * k - tw / 2 + win.r), y0: Math.floor(win.cy * k - th / 2 - win.r), y1: Math.ceil(win.cy * k - th / 2 + win.r) } : {};
      const b = nccBest(R, I1, I2, RW, RH, T, tw, th, w0.x0, w0.x1, w0.y0, w0.y1);
      if (b.sc > best.sc) best = { sc: b.sc, a, f, cx: (b.x + tw / 2) / k, cy: (b.y + th / 2) / k }; // centro em px da zona, à escala original
    }
    return best;
  };
  const D = Math.PI / 180, rng = (a, b, st) => { const o = []; for (let v = a; v <= b + 1e-9; v += st) o.push(v); return o; };
  const fs0 = rng(0, 9, 1).map(i => .25 * Math.pow(4, i / 9)); // o close-up ocupa 25% a 100% da largura da zona
  let b = null;
  for (const a of rng(-16, 16, 2)) { const r = level(96, [a * D], fs0); if (!b || r.sc > b.sc) b = r; await new Promise(requestAnimationFrame); }
  const fine = level(240, rng(b.a / D - 1.5, b.a / D + 1.5, .25).map(v => v * D), rng(-2, 2, 1).map(i => b.f * Math.pow(1.04, i)), { cx: b.cx, cy: b.cy, r: 8 });
  if (fine.sc > b.sc - .05) b = fine;
  return { sc: b.sc, ang: b.a, map: { x: box.x + b.cx, y: box.y + b.cy, s: b.f * box.w / cP.W } }; // map: centro do close-up na foto de referência e escala
}
// Procura a orientação das fotos que dependem de uma foto extraoral; devolve quantas mudaram
async function autoAlign(s, force = null) {
  let n = 0;
  for (const slot of SLOTS.filter(o => o.alignTo)) {
    const p = s.photos[slot.id], img = imgOf(s, slot.id); if (!p || !img) continue;
    const rid = alignRef(s, slot), ref = s.photos[rid];
    const fresh = p.al && p.al.v === AL_V && p.al.slot === slot.id && p.al.ref === rid && p.al.refAdded === ref?.added && p.al.added === p.added;
    if (fresh && force !== slot.id) continue;
    const adj = p.al?.slot === slot.id ? p.al.adj || 0 : 0;
    if (!rid) { p.al = { v: AL_V, slot: slot.id, ref: '', added: p.added, ok: false, adj }; n++; continue; }
    try {
      const r = await alignMatch(imgOf(s, rid), ref, img, p);
      // a correspondência encontra o ângulo a que o close-up tem de rodar para coincidir com a foto de referência tal como foi tirada
      p.al = { v: AL_V, slot: slot.id, ref: rid, refAdded: ref.added, added: p.added, ok: r.sc >= AL_MIN, sc: +r.sc.toFixed(3), rel: -r.ang, map: r.map, adj: force === slot.id ? 0 : adj };
    } catch (e) { console.error(e); p.al = { v: AL_V, slot: slot.id, ref: rid, refAdded: ref.added, added: p.added, ok: false, adj }; }
    alignRot(s, p, slot); n++;
  }
  if (n) save();
  return n;
}
function alignTxt(s, p, slot) {
  if (!p.al || p.al.slot !== slot.id) return ['info', 'A procurar a orientação pela foto extraoral…'];
  const deg = fmt((p.rot || 0) * 180 / Math.PI), man = Math.abs(p.al.adj || 0) > 1e-4;
  if (p.al.ok) return ['ok', `Orientada pela foto ${slotNum(p.al.ref)} (${slotOf(p.al.ref).t.replace('Face — ', '')}): rodada ${deg}°${man ? ', com ajuste manual' : ''}`];
  if (!p.al.ref) return ['warn', `Sem foto extraoral de referência com a face detetada (${slot.alignTo.map(slotNum).join(' ou ')})${man ? ` — orientação manual ${deg}°` : ''}`];
  return ['warn', `Não foi possível encontrar este enquadramento na foto ${slotNum(p.al.ref)}${man ? ` — orientação manual ${deg}°` : ' — ajuste a orientação à mão'}`];
}

// ================= medições =================
function measure(p, slot, s) {
  const sc = mmpxOf(p, slot, s), mm = sc?.mm ?? null, k = v => mm ? v * mm : null;
  const m = { mm, cal: !!sc?.cal, D: dispPts(p, slot) }, D = m.D;
  if (slot.profile) {
    const ang = (o, a, b) => { const v1 = { x: a.x - o.x, y: a.y - o.y }, v2 = { x: b.x - o.x, y: b.y - o.y };
      return Math.acos(clamp((v1.x * v2.x + v1.y * v2.y) / (Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y) || 1), -1, 1)) * 180 / Math.PI; };
    m.nl = ang(D.SN, D.CM, D.LS);
    const fwd = Math.sign(D.PN.x - D.SN.x) || 1, dx = D.PG.x - D.PN.x, dy = D.PG.y - D.PN.y, len = Math.hypot(dx, dy) || 1, sg = Math.sign(fwd * dy) || 1;
    const e = X => ((X.x - D.PN.x) * dy - (X.y - D.PN.y) * dx) / len * sg; // >0 à frente da linha E
    m.ls = k(e(D.LS)); m.li = p.moved?.LI && D.LI ? k(e(D.LI)) : null; m.fwd = fwd;
    return m;
  }
  m.lmPx = (D.M1.x + D.M2.x) / 2 - D.F.x;                 // >0: desviada para o lado esquerdo do paciente (2Q)
  m.lmMm = k(m.lmPx);
  let top = D.M1, bot = D.M2; if (top.y > bot.y) [top, bot] = [bot, top];
  m.lmDeg = Math.atan2(bot.x - top.x, bot.y - top.y) * 180 / Math.PI;
  let l = D.P1, r = D.P2; if (l.x > r.x) [l, r] = [r, l];
  m.plDeg = Math.atan2(r.y - l.y, r.x - l.x) * 180 / Math.PI; // >0: descai para o 2Q
  m.plMm = k(Math.abs(r.y - l.y)); m.plMid = mix(l, r, .5);
  // altura de cada canino em relação ao nível incisal dos IC (paralelo à bipupilar): permite ver qual dos lados está fora
  const iRef = p.moved?.I1 && p.moved?.I2 && D.I1 && D.I2 ? { y: (D.I1.y + D.I2.y) / 2, how: 'bordos incisais dos IC' } : p.moved?.M2 && D.M2 ? { y: D.M2.y, how: 'ameia incisal 11/21' } : null;
  if (iRef) { m.h13 = k(iRef.y - l.y); m.h23 = k(iRef.y - r.y); m.hRef = iRef.how; } // >0: cúspide acima (mais gengival) do nível incisal
  if (iRef && groupOk(p, 'can') && D.K1 && D.K2) { let a = D.K1, b = D.K2; if (a.x > b.x) [a, b] = [b, a]; m.g13 = k(iRef.y - a.y); m.g23 = k(iRef.y - b.y); } // altura das margens dos caninos
  const xs = [D.C1.x, D.D1.x, D.D2.x, D.C2.x].sort((a, b) => a - b), w = xs[3] - xs[0] || 1;
  m.cbR = (xs[1] - xs[0]) / w * 100; m.cbL = (xs[3] - xs[2]) / w * 100; m.cbT = m.cbR + m.cbL;
  m.cbWmm = k(w); // largura do sorriso (comissura a comissura), para converter % do corredor em mm
  m.riHidden = !!p.hid?.RI;                                 // bordo tapado pelo lábio em repouso: exposição ≤ 0
  m.restMm = m.riHidden ? (mm ? 0 : null) : k(D.RI.y - D.RL.y); // >0: bordo abaixo do lábio superior
  m.zHidden = !!p.hid?.SZ; m.visMm = k(Math.max(0, D.SI.y - D.SL.y));
  if (m.zHidden) {
    const a = s.photos.afast, ma = a && slot.id !== 'afast' && groupOk(a, 'teeth') ? measure(a, slotOf('afast'), s) : null;
    m.crownMm = ma?.crown11Mm ?? null; m.gingMm = 0;
    m.expoPct = m.crownMm && m.visMm != null ? clamp(m.visMm / m.crownMm, 0, 1) * 100 : null;
  } else {
    const crown = D.SI.y - D.SZ.y;
    m.gingMm = k(Math.max(0, D.SZ.y - D.SL.y));
    m.expoPct = crown > 0 ? clamp((D.SI.y - D.SL.y) / crown, 0, 1) * 100 : null;
  }
  const t = [0, 1, 2, 3, 4, 5, 6].map(i => D['T' + i].x).sort((a, b) => a - b), wd = t.slice(1).map((x, i) => x - t[i]); // 13,12,11,21,22,23
  let [z1, z2] = [D.Z1, D.Z2]; if (z1.x > z2.x) [z1, z2] = [z2, z1];
  let [i1, i2] = [D.I1, D.I2]; if (i1.x > i2.x) [i1, i2] = [i2, i1];
  m.tx = t; m.wd = wd;
  m.wh11 = wd[2] / Math.max(1, i1.y - z1.y) * 100; m.wh21 = wd[3] / Math.max(1, i2.y - z2.y) * 100;
  m.lcR = wd[1] / (wd[2] || 1) * 100; m.lcL = wd[4] / (wd[3] || 1) * 100; m.clR = wd[0] / (wd[1] || 1) * 100; m.clL = wd[5] / (wd[4] || 1) * 100;
  m.w11 = k(wd[2]); m.w21 = k(wd[3]); m.h11 = k(i1.y - z1.y); m.h21 = k(i2.y - z2.y);
  m.crown11Mm = k(i1.y - z1.y);
  m.dW = k(wd[2] - wd[3]); m.dZ = k(z1.y - z2.y); m.dI = k(i1.y - i2.y); // dZ>0: margem do 21 mais apical; dI>0: 11 mais longo
  return m;
}

// ================= referências da literatura e proposta =================
function restTarget(info) {
  const manual = parseNum(info.alvo); if (manual != null) return { v: manual, how: 'alvo definido manualmente' };
  const age = parseNum(info.idade), parts = [], how = [];
  if (info.sexo) { parts.push(info.sexo === 'M' ? 1.91 : 3.40); how.push(info.sexo === 'M' ? 'homens 1,91 mm' : 'mulheres 3,40 mm'); }
  if (age != null) {
    const [v, l] = age < 30 ? [3.37, '<30 anos 3,37 mm'] : age < 40 ? [1.58, '30–39 anos 1,58 mm'] : age < 50 ? [0.95, '40–49 anos 0,95 mm'] : age < 60 ? [0.46, '50–59 anos 0,46 mm'] : [0, '≥60 anos ≈0 mm'];
    parts.push(v); how.push(l);
  }
  if (!parts.length) return null;
  return { v: parts.reduce((a, b) => a + b, 0) / parts.length, how: how.join('; ') + (parts.length > 1 ? ' → alvo = média dos dois' : '') };
}
const rangeSev = (v, lo, hi) => v > hi ? 1 + (v - hi) / hi : v < lo ? 1 + (lo - v) / lo : Math.min(v - lo, hi - v) < 2 ? 0.8 : 0;
const statusOf = r => r.todo ? 'na' : r.sev >= 1 ? 'bad' : r.sev >= 0.75 ? 'warn' : 'ok';
const ICON = { ok: '✓', warn: '!', bad: '✕', na: '·' };
const ST_LBL = { ok: 'dentro da referência', warn: 'no limite', bad: 'a corrigir', na: 'por medir' };

function findings(s, info = S.c.info) {
  const rows = [];
  const mmS = (v, ap) => v == null ? 'sem escala' : ap + fmt(Math.abs(v)) + ' mm';
  const get = (id, g) => {
    const p = s.photos[id];
    if (!p) return { todo: `falta a foto ${slotNum(id)} (${slotOf(id).t})` };
    if (!groupOk(p, g)) return { todo: `marcar pontos na foto ${slotNum(id)}`, go: id };
    return { m: measure(p, slotOf(id), s), src: id };
  };
  const pick = g => { const a = get('afast', g); if (a.m) return a; const b = get('sorA', g); return b.m ? b : a; };
  const add = (key, crit, field, ref, refShort, r, fn) => {
    const row = { key, crit, field, ref, refShort, src: r.src, todo: r.todo, go: r.go, measured: '', prop: '', sev: 0 };
    if (r.m) { Object.assign(row, fn(r.m, r.m.cal ? '' : '≈')); row.m = r.m; }
    row.prop = halfMm(row.prop);
    rows.push(row);
  };

  add('lm', 'Linha média dentária', 'linhaMedia',
    'Limiares de perceção por leigos: desvio ≥ 2 mm e inclinação ≥ 5° (Silva et al. 2013); a inclinação é menos tolerada do que o desvio paralelo (Kokich et al. 1999).',
    'desvio ≥ 2 mm; inclinação ≥ 5°', pick('lm'), (m, ap) => {
      const parts = [], det = [];
      if (m.lmMm != null && over(Math.abs(m.lmMm), rule('lmMm'))) {
        const to = Q(m.lmPx < 0), gain = to === '2Q' ? '11' : '21', lose = gain === '11' ? '21' : '11';
        parts.push(`deslocar ${mmS(m.lmMm, ap)} para o ${to}`);
        det.push(`O ${gain} ganha e o ${lose} perde ${mmS(m.lmMm, ap)} de largura, ou reparte-se a diferença até aos caninos.`);
      }
      if (over(Math.abs(m.lmDeg), rule('lmDeg'))) { parts.push(`endireitar (inclinada ${fmt(Math.abs(m.lmDeg))}°)`); det.push(`Levar a ameia incisal 11/21 para o ${Q(m.lmDeg < 0)} até ficar vertical.`); }
      return { measured: `${m.lmMm == null ? 'desvio sem escala' : Math.abs(m.lmMm) < .05 ? 'sem desvio' : mmS(m.lmMm, ap) + ' para o ' + Q(m.lmPx > 0)}; inclinação ${fmt(Math.abs(m.lmDeg))}°`,
        prop: parts.join('; '), det: det.join(' '), side: 'ambos (11 e 21)', sev: Math.max(m.lmMm == null ? 0 : ratio(Math.abs(m.lmMm), rule('lmMm')), ratio(Math.abs(m.lmDeg), rule('lmDeg'))) };
    });

  add('pl', 'Plano oclusal', 'plano', 'Inclinação até 2° é aceite; a partir de ≈ 3° é percetível por leigos (Silva et al. 2013). Para identificar o lado a corrigir, a altura de cada cúspide canina é comparada com o nível incisal dos IC (linha paralela à bipupilar): o habitual é a cúspide do canino ficar ao nível do bordo dos IC ou até ≈ 1,5 mm acima (arco do sorriso); critério clínico, ajustável na escolha do lado.', 'inclinação ≥ 3°', pick('pl'), (m, ap) => {
    const low = Q(m.plDeg > 0), high = Q(m.plDeg <= 0), H = h => `${fmt(Math.abs(h))} mm ${h >= 0 ? 'acima' : 'abaixo'}`;
    const sideTxt = m.h13 != null && m.h23 != null ? `; 13 ${H(m.h13)} e 23 ${H(m.h23)} do nível incisal dos IC` : '';
    const measured = `${fmt(Math.abs(m.plDeg))}° em relação à bipupilar` + (Math.abs(m.plDeg) >= .05 ? `, descai para o ${low}` : '') + sideTxt;
    if (!over(Math.abs(m.plDeg), rule('plDeg'))) return { measured, prop: '', sev: ratio(Math.abs(m.plDeg), rule('plDeg')) };
    const both = `nivelar (descai ${fmt(Math.abs(m.plDeg))}° para o ${low})`; let det = `Subir no ${low} e/ou descer no ${high}${m.plMm != null ? `; diferença entre caninos ${mmS(m.plMm, ap)}` : ''}.`;
    const auto = plSideAuto(m), sel = s.ref?.pl || '', side = sel === 'both' ? '' : sel || auto;
    let prop = both;
    // Plano oclusal = nivelamento entre os dois lados (a inclinação em relação à bipupilar). A correção nunca é maior do que a
    // diferença entre os dois caninos. Se um dos lados está na relação habitual com os centrais (cúspide 0–1 mm acima do bordo),
    // fica como referência e o outro lado sobe/desce de canino a molar até ao nível dele; se nenhum (ou se não for possível
    // saber), os dois lados dividem a diferença: um sobe e o outro desce metade cada.
    if (m.h13 != null && m.h23 != null && !s.ref?.pl) {
      const diff = m.h23 - m.h13, H2 = v => `${fmt(Math.abs(v))} mm ${v >= 0 ? 'acima' : 'abaixo'}`, cur = `cúspide do 13 ${H2(m.h13)} e do 23 ${H2(m.h23)} do bordo dos centrais`;
      const ok = v => v >= CAN_UP[0] - .25 && v <= CAN_UP[1] + .25, odd = Math.sign(m.h13) === Math.sign(m.h23) && Math.min(Math.abs(m.h13), Math.abs(m.h23)) > 3;
      const meas = measured.replace(/; 13 .*$/, '') + `; diferença entre caninos ${mmS(diff, ap)}`;
      if (Math.abs(diff) > 4) return { measured: meas, prop: '', det: '', check: `Diferença de ${fmt(Math.abs(diff))} mm entre as cúspides do 13 e do 23 — valor improvável. Confirme os pontos 13 e 23 na foto ${slotNum(r0src(s))}.`, auto: '', autoLbl: 'ambos', sev: ratio(Math.abs(m.plDeg), rule('plDeg')) };
      const hint = odd ? { hint: `As duas cúspides estão a mais de 3 mm do bordo dos centrais (${cur}) — confirme os bordos dos centrais na foto ${slotNum(r0src(s))}. Enquanto isso, a app não consegue saber qual dos lados está correto e divide a correção.`, hintGo: r0src(s), hintBtn: 'Ajustar pontos' } : {};
      if (!over(Math.abs(m.plDeg), rule('plDeg')) || Math.abs(diff) < .25) return { measured: meas, prop: '', det: `Plano nivelado com a bipupilar (${cur}).`, ...hint, sev: ratio(Math.abs(m.plDeg), rule('plDeg')) };
      const hiQ = diff > 0 ? '2Q' : '1Q', loQ = diff > 0 ? '1Q' : '2Q', inB = v => v >= -.5 && v <= 2; // classificação: −0,5 a 2 mm do bordo
      let o13 = !odd && inB(m.h13), o23 = !odd && inB(m.h23);
      if (o13 && o23) { const mid = .75, a13 = Math.abs(m.h13 - mid), a23 = Math.abs(m.h23 - mid); if (Math.abs(a13 - a23) < .5) o13 = o23 = false; else if (a13 < a23) o23 = false; else o13 = false; }
      let prop, det, side, autoS = '';
      if (o13 !== o23) { // um lado está bem: o outro iguala-o
        const W = o13 ? '2Q' : '1Q', K = o13 ? '1Q' : '2Q'; autoS = W;
        prop = `${W === hiQ ? 'descer' : 'subir'} o ${W} (de canino a molar) ${mmS(diff, ap)}, até ao nível do ${K}`; side = W;
        det = `O ${K} está na relação habitual com os centrais e serve de referência (${cur}).`;
      } else {
        prop = `descer o ${hiQ} e subir o ${loQ} ${mmS(diff / 2, ap)} cada (de canino a molar)`; side = 'ambos os lados';
        det = `${odd ? 'Não é possível saber qual dos lados está correto' : inB(m.h13) && inB(m.h23) ? 'Os dois lados estão igualmente próximos da relação habitual com os centrais' : 'Nenhum dos lados está na relação habitual com os centrais'} (${cur}): os dois lados dividem a diferença de ${mmS(diff, ap)}.`;
      }
      return { measured: meas, prop, det, ...hint, auto: autoS, autoLbl: autoS || 'ambos', side, sev: Math.max(ratio(Math.abs(m.plDeg), rule('plDeg')), 1.01) };
    }
    const hasG = m.g13 != null && m.g23 != null;
    if (hasG && m.h13 != null && m.h23 != null) { // dente a dente: posição (margem) e comprimento (cúspide) de cada canino
      const C13 = { g: m.g13, h: m.h13 }, C23 = { g: m.g23, h: m.h23 }, why = `13: margem ${H(m.g13)}, cúspide ${H(m.h13)}; 23: margem ${H(m.g23)}, cúspide ${H(m.h23)} (em relação ao nível incisal dos IC).`;
      if (side) { const [t, W, R] = side === '1Q' ? ['13', C13, C23] : ['23', C23, C13], f = toothFix(t, W, R, ap);
        prop = f.txt || both; det = `O ${t} fica com a mesma posição e o mesmo comprimento do ${t === '13' ? '23' : '13'}${f.u && Math.abs(f.u) >= .25 ? ' (desloca-se o dente inteiro' + (Math.abs(f.rem) >= .25 ? ' e ajusta-se o comprimento)' : ', sem mudar o comprimento)') : ''}. ${why}`; }
      else { const T = { g: (m.g13 + m.g23) / 2, h: (m.h13 + m.h23) / 2 }, a = toothFix('13', C13, T, ap), b = toothFix('23', C23, T, ap);
        prop = [a.txt, b.txt].filter(Boolean).join('; ') || both; det = `Os dois caninos encontram-se a meio, com a mesma posição e o mesmo comprimento. ${why}`; }
      if (Math.abs(m.g13 - m.g23) > 3 || Math.abs(m.h13 - m.h23) > 3) return { measured, prop: '', det: '', check: `Diferença de mais de 3 mm entre os caninos — valor improvável. Confirme as cúspides e as margens do 13 e do 23 na foto ${slotNum(r0src(s))}.`, auto, autoLbl: auto || 'ambos', sev: ratio(Math.abs(m.plDeg), rule('plDeg')) };
      return { measured: measured.replace(/; 13 .*$/, '') + `; 13: margem ${H(m.g13)}, cúspide ${H(m.h13)} · 23: margem ${H(m.g23)}, cúspide ${H(m.h23)}`, prop, det, auto, autoLbl: auto || 'ambos', side: side || 'ambos os lados', sev: ratio(Math.abs(m.plDeg), rule('plDeg')) };
    }
    if (!side && m.h13 != null && m.h23 != null) { // ambos os lados: cada canino percorre metade, encontrando-se a meio
      const t = (m.h13 + m.h23) / 2, mv = (h, tt) => `${t - h > 0 ? 'encurtar' : 'alongar'} o ${tt} ${mmS(t - h, ap)}`;
      prop = `${mv(m.h13, '13')} e ${mv(m.h23, '23')}`; det = `Os dois caninos ficam ao mesmo nível (inclinação atual ${fmt(Math.abs(m.plDeg))}°).`;
    }
    if (side && m.h13 != null && m.h23 != null) {
      const W = side === '1Q' ? { q: '1Q', t: '13', h: m.h13 } : { q: '2Q', t: '23', h: m.h23 }, K = side === '1Q' ? { q: '2Q', t: '23', h: m.h23 } : { q: '1Q', t: '13', h: m.h13 };
      const d = K.h - W.h; // quanto o lado a corrigir tem de subir (>0) ou descer (<0) para ficar ao nível do outro
      prop = `${d > 0 ? 'encurtar' : 'alongar'} o ${W.t} ${mmS(d, ap)}`; det = `Cúspide do ${W.t} ${d > 0 ? 'mais para gengival' : 'mais para incisal'}, ao nível do ${K.t} (${K.q}), que está ${H(K.h)} do nível incisal dos IC; inclinação atual ${fmt(Math.abs(m.plDeg))}°. Sem as margens dos caninos não é possível saber se o dente deve ser deslocado inteiro ou alongado.`; var needCan = true;
    }
    // diferença improvável entre caninos (> 3 mm): quase sempre um ponto mal colocado — pedir para confirmar em vez de prescrever
    if (m.h13 != null && m.h23 != null && Math.abs(m.h13 - m.h23) > 3) {
      return { measured, prop: '', det: '', check: `Diferença de ${fmt(Math.abs(m.h13 - m.h23))} mm entre as cúspides do 13 e do 23 — valor improvável. Confirme os pontos 13 e 23 na foto ${slotNum(r0src(s))}.`, auto, autoLbl: auto || 'ambos', sev: ratio(Math.abs(m.plDeg), rule('plDeg')) };
    }
    return { measured, prop, det, auto, autoLbl: auto || 'ambos', side: side || (m.h13 != null ? 'ambos os lados' : 'por definir (marque os bordos dos IC)'), sev: ratio(Math.abs(m.plDeg), rule('plDeg')),
      ...(typeof needCan !== 'undefined' && s.photos.afast ? { hint: 'Marque as margens do 13 e do 23 na foto 4: a app passa a indicar se o canino deve ser deslocado inteiro (ex.: «descer o 23») ou só alongado/encurtado.', hintGo: 'afast' } : {}) };
  });

  add('cb', 'Corredor bucal', 'corredor', 'Corredores mínimos são preferidos por leigos (Moore et al. 2005); acima de ≈ 15% o sorriso é avaliado como menos atrativo. Não há limite inferior definido na literatura.',
    `total ≤ ${rule('cbMax')}%`, get('sorA', 'cb'), (m, ap) => {
      const pct = `${fmt(m.cbR, 0)}% no 1Q + ${fmt(m.cbL, 0)}% no 2Q`, wide = m.cbT > rule('cbMax'), narrow = !wide && rule('cbMin') > 0 && m.cbT < rule('cbMin');
      const sev = Math.max(ratio(m.cbT, rule('cbMax')), rule('cbMin') > 0 ? rule('cbMin') / Math.max(.1, m.cbT) : 0);
      const measured = `${fmt(m.cbT, 0)}% da largura do sorriso (${pct})`;
      if (!wide && !narrow) return { measured, prop: '', sev };
      const pl = cbPlan(m, wide, s.ref?.cb || ''), who = pl.sides.length > 1 ? 'ambos os lados' : `o ${pl.sides[0].q}`;
      const amt = x => x.mm != null ? ` ${ap}${fmt(x.mm)} mm` : '', det = pl.sides.map(x => `${x.q}: corredor ${fmt(x.from, 0)}% → ${fmt(x.to, 0)}%`).join('; ');
      const vb = wide ? 'alargar' : 'estreitar', how = wide ? 'Vestibularizar ou dar mais volume vestibular a pré-molares e 1.º molar' : 'Palatinizar ou reduzir o volume vestibular de pré-molares e 1.º molar';
      return { measured, sev, auto: pl.auto, autoLbl: pl.auto || 'ambos', side: pl.sides.length > 1 ? 'ambos os lados' : pl.sides[0].q,
        prop: pl.sides.length > 1 ? `${vb} o arco${amt(pl.sides[0])} no 1Q e${amt(pl.sides[1])} no 2Q` : `${vb} o arco${amt(pl.sides[0])} no ${pl.sides[0].q}`,
        det: `${how}. ${det}; total ${fmt(m.cbT, 0)}% → ${wide ? '≤' : '≥'} ${wide ? rule('cbMax') : rule('cbMin')}%.` };
    });

  const tg = restTarget(info);
  add('rest', 'Exposição do IC em repouso', 'bordo',
    `Vig & Brundo 1978: homens 1,91 mm, mulheres 3,40 mm; <30 anos 3,37 · 30–39 1,58 · 40–49 0,95 · 50–59 0,46 · ≥60 ≈0 mm.${tg ? ` Neste caso: ${tg.how} (alvo ${fmt(tg.v)} mm).` : ' Indique sexo e idade no passo «Caso» para calcular o alvo.'}`,
    tg ? `alvo ${fmt(tg.v)} mm (sexo/idade)` : 'sexo e idade por indicar', get('entre', 'rest'), (m, ap) => {
      if (m.restMm == null) return { measured: 'sem escala' };
      if (!tg) return { measured: `${ap}${fmt(m.restMm)} mm (sem alvo: indique sexo e idade)` };
      // dente marcado (11 ou 21); com os bordos da foto 4, a correção do outro central é calculada pelo desnível entre os dois
      const T = s.photos.entre?.riTooth || '11', O = T === '11' ? '21' : '11', d = tg.v - m.restMm, need = over(Math.abs(d), rule('restTol'));
      const tp = toothPx(s), sa = tp && mmpxOf(tp.p, slotOf('afast'), s), lv = tp && sa && groupOk(tp.p, 'teeth') ? (tp['i' + T] - tp['i' + O]) * sa.mm : null; // >0: T mais comprido que O
      const mv = (t, v) => Math.abs(v) < .25 ? `manter o ${t}` : `${v > 0 ? 'alongar' : 'encurtar'} o ${t} ${mmS(v, ap)}`;
      const hidI = m.riHidden, least = hidI ? ' (pelo menos)' : '';
      let prop = '', det = hidI ? `Bordo do ${T} não visível em repouso (tapado pelo lábio): exposição ≤ 0 mm → alvo ${fmt(tg.v)} mm; o valor é o mínimo a alongar.` : `Exposição do ${T} em repouso ${ap}${fmt(m.restMm)} mm → alvo ${fmt(tg.v)} mm.`, both = false;
      if (lv != null && (need || over(Math.abs(lv), rule('symI')))) { const dO = d + lv, a = mv(T, d), b = mv(O, dO), va = a.split(' ')[0];
        prop = (va !== 'manter' && b.startsWith(va + ' ') ? `${a} e ${b.slice(va.length + 1)}` : `${a} e ${b}`) + least; both = true; det += ` O ${O} acompanha, corrigindo também o desnível de ${fmt(Math.abs(lv))} mm entre os bordos (foto 4).`; }
      else if (need) { prop = `${mv(T, d)}${least}`; det += ` O ${O} acerta-se pelos bordos 11/21 (marque a foto 4 para a app calcular).`; }
      const dEdge = need ? d : 0;
      return { dEdge, measured: hidI ? `${T}: bordo não visível — ≤ 0 mm (alvo ${fmt(tg.v)} mm)` : `${T}: ${ap}${fmt(m.restMm)} mm (alvo ${fmt(tg.v)} mm)`, prop, det, side: both ? '11 e 21' : T, restBoth: both, riT: T,
        sev: Math.max(ratio(Math.abs(d), rule('restTol')), both ? ratio(Math.abs(lv), rule('symI')) : 0) };
    });

  add('smile', 'Exposição no sorriso', 'margem', 'O sorriso médio expõe 75–100% da coroa do IC (Tjan et al. 1984); exposição gengival de 3 mm é avaliada como pouco atrativa (Kokich et al. 2006). Se o zénite estiver coberto pelo lábio, não há gengiva visível e a margem cervical / transição fica escondida no sorriso máximo; a percentagem da coroa usa a altura do 11 medida na foto com afastadores.',
    'gengiva < 3 mm', get('sorA', 'smile'), (m, ap) => {
      if (m.zHidden) {
        const e = m.expoPct, cls = e == null ? '' : e >= 75 ? ' — sorriso médio' : ' — sorriso baixo';
        return { measured: `margem cervical coberta pelo lábio${m.visMm != null ? `; ${ap}${fmt(m.visMm)} mm do 11 visíveis` : ''}${e != null ? ` (${fmt(e, 0)}% da coroa)` : m.visMm != null ? ' (marque a foto com afastadores para obter a % da coroa)' : ''}${cls}`, prop: '', sev: 0 };
      }
      const g = m.gingMm, cls = g > 0 || (g == null && m.expoPct >= 100) ? 'sorriso alto' : m.expoPct >= 75 ? 'sorriso médio' : 'sorriso baixo';
      return { measured: (g > 0 ? `gengiva ${mmS(g, ap)}` : `${fmt(m.expoPct ?? 0, 0)}% da coroa do IC`) + ` — ${cls}`,
        prop: g != null && over(g, rule('ging')) ? `margem de 11 e 21 ${mmS(g - rule('ging'), ap)} para apical` : '', det: `${mmS(g, ap)} de gengiva visível no sorriso máximo; alvo: lábio ao nível da margem dos centrais, com até ${fmt(rule('ging'))} mm de gengiva. Os laterais e caninos acompanham (ver «Laterais e caninos»).`, side: '11 e 21',
        sev: g == null ? 0 : ratio(g, rule('ging')) };
    });

  const teeth = get('afast', 'teeth');
  add('wh', 'Proporção largura/altura dos IC', 'forma', 'Ideal ≈ 78–80% (Ward 2001); intervalo habitualmente aceite 75–85%. Cada IC é avaliado em separado; os mm indicados levam a proporção a 79%.', '75–85% (ideal 78–80%)', teeth, (m, ap) => {
    const out = [], lo = rule('whMin'), hi = rule('whMax'), mm = v => v == null ? '' : ` ${ap}${fmt(Math.abs(v))} mm`;
    for (const [t, wh, w, h] of [['11', m.wh11, m.w11, m.h11], ['21', m.wh21, m.w21, m.h21]]) {
      const sc = w != null && h != null;
      if (wh > hi) out.push([t, `${t}: alongar${mm(sc ? w / .79 - h : null)} ou estreitar${mm(sc ? w - .79 * h : null)}`, `${t} largo/curto (${fmt(wh, 0)}%)`]);
      else if (wh < lo) out.push([t, `${t}: encurtar${mm(sc ? h - w / .79 : null)} ou alargar${mm(sc ? .79 * h - w : null)}`, `${t} estreito/longo (${fmt(wh, 0)}%)`]);
    }
    return { measured: `11: ${fmt(m.wh11, 0)}% · 21: ${fmt(m.wh21, 0)}%`, side: out.map(x => x[0]).join(' e '),
      prop: out.map(x => x[1]).join('; '), det: out.length ? `${out.map(x => x[2]).join('; ')} — alvo de largura/altura 79%.` : '',
      sev: Math.max(rangeSev(m.wh11, lo, hi), rangeSev(m.wh21, lo, hi)) };
  });
  add('lc', 'Largura aparente lateral/central', 'largura', 'Vista frontal: proporção RED 70% (Ward 2001); 66% (Preston 1993); proporção áurea 62% (Levin 1978). Canino/lateral 84% (Preston 1993).',
    'lateral 62–70% do central', teeth, (m, ap) => {
      const bad = [], lo = rule('lcMin'), hi = rule('lcMax');
      for (const [v, t, c, q, wl, wc] of [[m.lcR, '12', '11', '1Q', m.wd[1], m.wd[2]], [m.lcL, '22', '21', '2Q', m.wd[4], m.wd[3]]]) if (v < lo || v > hi) {
        const lim = v < lo ? lo : hi, dmm = m.mm ? Math.abs(lim / 100 * wc - wl) * m.mm : null;
        bad.push([q, `${v < lo ? 'alargar' : 'estreitar'} o ${t}${dmm != null ? ` ${ap}${fmt(dmm)} mm` : ''}`, `${t}/${c} ${fmt(v, 0)}% → ${v < lo ? '≥' : '≤'} ${lim}%`]);
      }
      return { measured: `12/11: ${fmt(m.lcR, 0)}% · 22/21: ${fmt(m.lcL, 0)}% (canino/lateral ${fmt(m.clR, 0)}% · ${fmt(m.clL, 0)}%)`,
        prop: bad.map(x => x[1]).join('; '), det: bad.map(x => x[2]).join('; '), side: bad.length > 1 ? 'ambos os lados' : bad[0]?.[0] || '',
        sev: Math.max(rangeSev(m.lcR, rule('lcMin'), rule('lcMax')), rangeSev(m.lcL, rule('lcMin'), rule('lcMax'))) };
    });
  add('symW', 'Simetria de largura 11/21', 'largura', 'Uma diferença de 2 mm na largura de um IC é detetada por dentistas e leigos (Kokich et al. 2006).', 'diferença < 2 mm', teeth, (m, ap) => ({
    measured: m.dW == null ? 'sem escala' : `11: ${ap}${fmt(m.w11)} mm · 21: ${ap}${fmt(m.w21)} mm`,
    ...(m.dW != null && over(Math.abs(m.dW), rule('symW')) ? (() => {
      const wi = m.dW > 0 ? '11' : '21', na = wi === '11' ? '21' : '11';
      // automático: se a linha média está desviada para o lado do dente mais largo, estreitá-lo corrige as duas coisas
      const lm = rows.find(r => r.key === 'lm')?.m, lmTo = lm?.lmMm != null && over(Math.abs(lm.lmMm), rule('lmMm')) ? Q(lm.lmPx > 0) : '', auto = lmTo && (wi === '11') === (lmTo === '2Q') ? na : '';
      const R = s.ref?.symW === 'both' ? '' : s.ref?.symW || auto, O = R === '11' ? '21' : '11';
      return { auto, autoLbl: auto ? `ref. ${auto}` : 'dividir', autoWhy: auto ? `Automático: estreitar o ${wi} também aproxima a linha média do centro` : '', side: R ? O : '11 e 21',
        prop: R ? `${O === wi ? 'estreitar' : 'alargar'} o ${O} ${mmS(m.dW, ap)}` : `estreitar o ${wi} e alargar o ${na} ${mmS(m.dW / 2, ap)} cada`,
        det: R ? `Iguala ao ${R}.` : 'Os dois centrais ficam com a mesma largura.' };
    })() : { prop: '' }),
    sev: m.dW == null ? 0 : ratio(Math.abs(m.dW), rule('symW')) }));
  add('symZ', 'Margens cervicais 11/21', 'margem', 'Assimetrias de comprimento coronário são detetadas primeiro por ortodontistas (Kokich et al. 2006); o limiar de 1 mm é um critério clínico, ajustável.', 'desnível < 1 mm', teeth, (m, ap) => ({
    measured: m.dZ == null ? 'sem escala' : Math.abs(m.dZ) < .05 ? 'niveladas' : `desnível ${mmS(m.dZ, ap)} (${m.dZ > 0 ? '21' : '11'} mais apical)`,
    prop: m.dZ != null && over(Math.abs(m.dZ), rule('symZ')) ? (() => {
      const hi = m.dZ > 0 ? '21' : '11', lo = hi === '11' ? '21' : '11', R = refPick(s, 'symZ', m); // hi = dente com a margem mais apical; R = dente de referência
      if (!R) return `margem do ${hi} ${mmS(m.dZ / 2, ap)} para coronal e do ${lo} ${mmS(m.dZ / 2, ap)} para apical`;
      const O = R === '11' ? '21' : '11';
      return `margem do ${O} ${mmS(m.dZ, ap)} para ${O === hi ? 'coronal' : 'apical'}`;
    })() : '', ...refInfo(s, 'symZ', m),
    sev: m.dZ == null ? 0 : ratio(Math.abs(m.dZ), rule('symZ')) }));
  add('symI', 'Bordos incisais 11/21', 'bordo', 'O limiar de 1 mm é um critério clínico, ajustável (cf. Kokich et al. 2006).', 'desnível < 1 mm', teeth, (m, ap) => ({
    measured: m.dI == null ? 'sem escala' : Math.abs(m.dI) < .05 ? 'nivelados' : `desnível ${mmS(m.dI, ap)} (${m.dI > 0 ? '11' : '21'} mais longo)`,
    prop: m.dI != null && over(Math.abs(m.dI), rule('symI')) ? (() => {
      const lg = m.dI > 0 ? '11' : '21', sh = lg === '11' ? '21' : '11', R = refPick(s, 'symI', m); // lg = dente mais longo; R = dente de referência
      if (!R) return `encurtar o ${lg} e alongar o ${sh} ${mmS(m.dI / 2, ap)} cada`;
      const O = R === '11' ? '21' : '11';
      return `${O === lg ? 'encurtar' : 'alongar'} o ${O} ${mmS(m.dI, ap)}`;
    })() : '', ...refInfo(s, 'symI', m),
    sev: m.dI == null ? 0 : ratio(Math.abs(m.dI), rule('symI')) }));
  { // bordos 11/21 vs exposição em repouso: o central marcado em repouso define o comprimento dos dois
    const rr = rows.find(r => r.key === 'rest'), si = rows.find(r => r.key === 'symI');
    if (rr && si?.prop && si.m) {
      if (rr.restBoth) { si.prop = ''; si.det = ''; si.covered = true; si.sev = 0; }
      else if (rr.riT && !rr.prop && !s.ref?.symI) {
        const R = rr.riT, O = R === '11' ? '21' : '11', lg = si.m.dI > 0 ? '11' : '21', ap = si.m.cal ? '' : '≈';
        Object.assign(si, { prop: halfMm(`${O === lg ? 'encurtar' : 'alongar'} o ${O} ${mmS(si.m.dI, ap)}`), det: `Nivela pelo ${R}.`, side: O, auto: R, autoLbl: `ref. ${R}`, autoWhy: `Automático: o ${R} já está no alvo de exposição em repouso` });
      }
    }
  }
  { // centrais dente a dente: se margem e bordo do mesmo dente estão desviados no mesmo sentido, desloca-se o dente inteiro
    const sz = rows.find(r => r.key === 'symZ'), si = rows.find(r => r.key === 'symI'), m = si?.m;
    if (sz?.prop && si?.prop && !si.covered && m && m.dZ != null && m.dI != null) {
      const R = refPick(s, 'symZ', m), R2 = refPick(s, 'symI', m);
      if (R && R === R2) { const O = R === '11' ? '21' : '11', sg = O === '11' ? 1 : -1, ap = m.cal ? '' : '≈';
        // alturas (positivas para gengival) do dente O em relação ao R: margem −dm, bordo −de
        const f = toothFix(O, { g: -sg * m.dZ, h: -sg * m.dI }, { g: 0, h: 0 }, ap);
        if (Math.abs(f.u) >= .25) { Object.assign(si, { prop: halfMm(f.txt), det: `O ${O} fica com a mesma posição e o mesmo comprimento do ${R} (desloca-se o dente inteiro${Math.abs(f.rem) >= .25 ? ' e ajusta-se o comprimento' : ', sem mudar o comprimento'}).`, side: O });
          Object.assign(sz, { prop: '', det: '', covered2: true, sev: 0 }); }
      }
    }
  }

  add('prof', 'Suporte labial (perfil)', 'suporte',
    'Ângulo nasolabial: referência 102° (Legan & Burstone 1980), intervalo clínico habitual 90–110°. Linha E de Ricketts: lábio superior ≈ 4 mm e inferior ≈ 2 mm atrás da linha (adulto caucasiano). Sem calibração, a escala é transferida da foto 1 (valores em mm aproximados).',
    'nasolabial 90–110°; lábio sup. −4 mm da linha E', get('pRep', 'prof'), (m, ap) => {
      const lo = rule('nlMin'), hi = rule('nlMax'), t = rule('eTol'), why = []; let up = 0;
      if (m.nl > hi) { up++; why.push(`nasolabial ${fmt(m.nl, 0)}°`); } else if (m.nl < lo) { up--; why.push(`nasolabial ${fmt(m.nl, 0)}°`); }
      if (m.ls != null) {
        if (m.ls < -4 - t) { up++; why.push(`lábio superior ${mmS(m.ls, ap)} atrás da linha E`); }
        else if (m.ls > -4 + t) { up--; why.push(`lábio superior ${m.ls >= 0 ? `${mmS(m.ls, ap)} à frente da` : `só ${mmS(m.ls, ap)} atrás da`} linha E`); }
      }
      const eStr = v => v == null ? 'sem escala' : `${ap}${v < 0 ? '−' : '+'}${fmt(Math.abs(v))} mm`;
      return { measured: `nasolabial ${fmt(m.nl, 0)}°; lábio sup. ${eStr(m.ls)} da linha E${m.li != null ? ` (inf. ${eStr(m.li)})` : ''}`,
        side: 'anterior (ambos os lados)', prop: up > 0 ? 'aumentar o suporte do lábio superior (anteriores mais vestibulares e/ou mais flange)'
          : up < 0 ? 'reduzir o suporte do lábio superior (anteriores mais palatinos e/ou menos flange)' : why.length ? 'avaliar o suporte labial' : '',
        det: up === 0 && why.length ? `Indicadores divergentes: ${why.join('; ')}.` : why.length ? cap(why.join('; ')) + '.' : '',
        sev: Math.max(rangeSev(m.nl, lo, hi), m.ls == null ? 0 : ratio(Math.abs(m.ls + 4), t)) };
    });

  const rp = s.photos.rep;
  const dvo = { key: 'dvo', crit: 'Terços faciais (indicador de DVO)', field: 'dvo', src: 'rep', prop: '', sev: 0, measured: '',
    ref: 'Proporção clássica dos terços faciais: terço inferior ≈ terço médio. Medição sobre tecidos moles com a boca fechada; é apenas indicativa e a DVO decide-se clinicamente.',
    refShort: 'terço inferior ≈ médio', todo: !rp ? `falta a foto 1 (${slotOf('rep').t})` : !rp.thirds ? 'face não detetada na foto 1' : null };
  if (!dvo.todo) {
    const r = rp.thirds.low / rp.thirds.mid, d = (r - 1) * 100;
    dvo.measured = `terço inferior = ${fmt(r * 100, 0)}% do terço médio`;
    dvo.sev = ratio(Math.abs(d), rule('terTol'));
    if (over(Math.abs(d), rule('terTol'))) { dvo.prop = d < 0 ? 'avaliar aumento' : 'avaliar redução'; dvo.det = `Terço inferior = ${fmt(r * 100, 0)}% do médio — confirmar clinicamente.`; }
  }
  rows.push(dvo);
  // Laterais e caninos: posições padrão em relação aos centrais (não são medidas; vão como desenho para o técnico)
  if (Object.keys(s.photos).some(id => !isExtra(id))) {
    const f = v => String(v).replace('.', ',');
    const ref = 'Relações habituais no desenho do sorriso (p. ex. Chiche & Pinault 1994; Ahmad 1998; Rufenacht 1990): bordo dos laterais 0,5–1,5 mm mais curto que o dos centrais; margem dos laterais 0,5–1 mm mais coronal que a dos centrais e caninos; margem dos caninos ao nível da dos centrais; cúspide dos caninos ao nível ou ligeiramente acima do bordo dos centrais (arco do sorriso paralelo ao lábio inferior).';
    const base = { src: 'afast', sev: 0, measured: 'posição padrão em relação aos centrais', ref, refShort: 'padrão da literatura', det: 'Desenho a partir dos centrais (bordo pelo repouso, margem pelo sorriso máximo); não é medido na foto. A correção da inclinação entre os dois caninos está em «Plano oclusal».' };
    rows.push({ ...base, key: 'latB', crit: 'Bordos de laterais e caninos (desenho)', field: 'bordo', prop: `12 e 22: ${f(LAT_EDGE[0])}–${f(LAT_EDGE[1])} mm mais curtos que os centrais; 13 e 23: cúspide ${CAN_UP.join('–')} mm acima do bordo dos centrais` });
    rows.push({ ...base, key: 'latZ', crit: 'Margens de laterais e caninos (desenho)', field: 'margem', prop: `12 e 22: ${f(LAT_MARG[0])}–${f(LAT_MARG[1])} mm mais coronal que os centrais; 13 e 23: ao nível dos centrais` });
  }
  return rows;
}

// lado do plano oclusal a corrigir: o canino mais afastado da faixa habitual (0 a 1,5 mm acima do nível incisal dos IC)
const PL_BAND = [0, 1.5];
function plSideAuto(m) {
  if (m.h13 == null || m.h23 == null) return '';
  const dev = h => h < PL_BAND[0] ? PL_BAND[0] - h : h > PL_BAND[1] ? h - PL_BAND[1] : 0, a = dev(m.h13), b = dev(m.h23);
  if (Math.abs(a - b) < .3) return ''; // sem diferença clara: corrigir dos dois lados
  return a > b ? '1Q' : '2Q';
}
// Na proposta (o que vai para o técnico) os mm são arredondados ao meio milímetro, para não sugerir mais precisão do que
// uma medida feita em fotografia tem (≈ ±0,5 mm). Valores entre 0 e 0,5 ficam 0,5. As explicações na app mantêm 0,1 mm.
const halfMm = t => !t ? t : t.replace(/(\d+(?:,\d+)?) mm/g, (_, v) => { const n = parseFloat(v.replace(',', '.')), r = Math.max(.5, Math.round(n * 2) / 2); return `${String(r).replace('.', ',')} mm`; });
// corredor bucal: quanto corrigir em cada lado (em % da largura do sorriso e em mm).
// Automático: se a assimetria chega para cumprir o limite, corrige-se só o lado mais afastado; senão equilibram-se os dois.
function cbPlan(m, wide, sel) {
  const tgt = wide ? rule('cbMax') : rule('cbMin'), R = Math.abs(m.cbT - tgt), v = { '1Q': m.cbR, '2Q': m.cbL };
  const far = wide ? (m.cbR >= m.cbL ? '1Q' : '2Q') : (m.cbR <= m.cbL ? '1Q' : '2Q'), near = far === '1Q' ? '2Q' : '1Q', gap = Math.abs(m.cbR - m.cbL);
  const auto = gap >= R ? far : '', pick = sel === 'both' ? '' : sel || auto, d = { '1Q': 0, '2Q': 0 };
  if (pick) d[pick] = R;
  else if (sel === 'both' && auto) d['1Q'] = d['2Q'] = R / 2;
  else { d[far] = gap + (R - gap) / 2; d[near] = (R - gap) / 2; }
  if (wide) for (const [a, b] of [['1Q', '2Q'], ['2Q', '1Q']]) if (d[a] > v[a]) { d[b] += d[a] - v[a]; d[a] = v[a]; } // não há corredor negativo
  const sides = ['1Q', '2Q'].filter(q => d[q] > .05).map(q => ({ q, d: d[q], from: v[q], to: v[q] + (wide ? -d[q] : d[q]), mm: m.cbWmm != null ? d[q] / 100 * m.cbWmm : null }));
  return { auto, sides };
}
const refPick = (s, key, m) => s.ref?.[key] === 'both' ? '' : s.ref?.[key] || refAuto(m);
const refInfo = (s, key, m) => { const a = refAuto(m), R = refPick(s, key, m); return { auto: a, autoLbl: a ? `ref. ${a}` : 'dividir', autoWhy: a ? `Automático: o ${a} tem a proporção largura/altura mais próxima de 79%` : 'Automático: proporções semelhantes, divide-se a correção pelos dois', side: R ? (R === '11' ? '21' : '11') : '11 e 21', det: R ? `Nivela pelo ${R}.` : 'Divide-se a diferença pelos dois centrais.' }; };
// dente de referência automático (11/21): o que tem a proporção largura/altura mais próxima do ideal (≈ 79%)
function refAuto(m) {
  if (m.wh11 == null || m.wh21 == null) return '';
  const a = Math.abs(m.wh11 - 79), b = Math.abs(m.wh21 - 79);
  return Math.abs(a - b) < 3 ? '' : a < b ? '11' : '21';
}
// Comparação dente a dente: para levar o dente W a coincidir com uma referência (margem g e bordo/cúspide h, alturas em mm,
// positivas para gengival), primeiro desloca-se o dente inteiro pela diferença das margens; o que sobra no bordo é comprimento.
function toothFix(t, W, R, ap) {
  const mmS = (v, a) => a + fmt(Math.abs(v)) + ' mm', parts = [], dg = R.g - W.g, dh = R.h - W.h;
  // margem e bordo desviados no mesmo sentido: o dente está deslocado — move-se inteiro e ajusta-se o comprimento que sobrar
  if (Math.abs(dg) >= .25 && Math.abs(dh) >= .25 && Math.sign(dg) === Math.sign(dh)) {
    const u = Math.abs(dg) < Math.abs(dh) ? dg : dh, rem = dh - u, rg = dg - u; // desloca pelo menor dos dois desvios
    parts.push(`${u > 0 ? 'subir' : 'descer'} o ${t} ${mmS(u, ap)}`);
    if (Math.abs(rem) >= .25) parts.push(`${rem > 0 ? 'encurtar' : 'alongar'} ${mmS(rem, ap)}`);
    if (Math.abs(rg) >= .25) parts.push(`margem ${mmS(rg, ap)} para ${rg > 0 ? 'apical' : 'coronal'}`);
    return { txt: parts.join(' e '), u, rem: rem || rg };
  }
  // sentidos opostos (ou só um dos lados): é uma diferença de comprimento — margem e bordo indicados em separado
  if (Math.abs(dg) >= .25) parts.push(`margem do ${t} ${mmS(dg, ap)} para ${dg > 0 ? 'apical' : 'coronal'}`);
  if (Math.abs(dh) >= .25) parts.push(`${dh > 0 ? 'encurtar' : 'alongar'} o ${t} ${mmS(dh, ap)}`);
  return { txt: parts.join(' e '), u: 0, rem: dh };
}
// Relações padrão a partir dos centrais (valores habituais da literatura): laterais com bordo 0,5–1,5 mm mais curto e margem
// 0,5–1 mm mais coronal; caninos com margem ao nível dos centrais e cúspide 0–1 mm acima do bordo dos centrais (arco do sorriso).
const CAN_UP = [0, 1], LAT_EDGE = [.5, 1.5], LAT_MARG = [.5, 1];
const r0src = s => ['afast', 'sorA'].find(id => s.photos[id] && groupOk(s.photos[id], 'pl')) || 'sorA';
const decision = (s, r) => s.decisions[r.key]?.s || 'accept';
function decidedText(s, r) {
  if (!r.prop) return '';
  const d = s.decisions[r.key];
  if (d?.s === 'ignore') return '';
  if (d?.s === 'edit') return d.t ?? r.prop;
  return r.prop;
}
// ---- instruções simples ⇄ desenho do sorriso ----
// Uma só forma de escrever, igual à da proposta: «alongar 11 e 21 1 mm», «descer 13 e 23 0,5 mm», «alargar 12 0,5 mm»,
// «mover 12 0,5 mm para distal», «margem de 11 e 21 0,5 mm para apical». O que se arrasta no desenho passa a texto
// (somado à instrução que já existir para esse dente); o que se escreve na proposta é lido e aplicado ao desenho.
const TEETH_ALL = ['16', '15', '14', '13', '12', '11', '21', '22', '23', '24', '25', '26'];
const VERB_RE = /along\w*|encurt\w*|desc(?:er|e|a|am)\b|sub(?:ir|a|am)\b|alarg\w*|estreit\w*|mov(?:er|a|am)\b|marge(?:m|ns)\b/g;
function parseOps(text) { // texto → Map «dente|tipo» → mm (dh: bordo, + alongar; dy: dente inteiro, + descer; dw: + alargar; dx: + distal; mz: margem, + apical)
  const ops = new Map(), add = (t, k, v) => ops.set(t + '|' + k, (ops.get(t + '|' + k) || 0) + v);
  for (let c of String(text || '').toLowerCase().replace(/aprox\./g, 'aprox').split(/;|\n|\.(?!\d)/)) {
    c = c.replace(/,?\s*até ao nível.*$/, ''); if (!c.trim() || /\barco\b|\bou\b|–|linha média|lábio/.test(c)) continue;
    const amts = [], verbs = [], toks = []; let m;
    const num = /(\d+(?:[.,]\d+)?)\s*mm/g; while ((m = num.exec(c))) amts.push({ i: m.index, v: parseFloat(m[1].replace(',', '.')) }); if (!amts.length) continue;
    const re = new RegExp(VERB_RE.source, 'g'); while ((m = re.exec(c))) if (!m.index || !/[a-zà-ú]/.test(c[m.index - 1])) verbs.push({ i: m.index, w: m[0] }); if (!verbs.length) continue;
    const tr = /\b([12][1-7])\b(?![.,]\d|\s*(?:mm|%|°))|\b(centrais|laterais|caninos|todos os dentes)\b|\b([12])\s*\.?º?\s*q\b/g;
    while ((m = tr.exec(c))) toks.push({ i: m.index, t: m[1] ? [m[1]] : m[2] ? ({ centrais: ['11', '21'], laterais: ['12', '22'], caninos: ['13', '23'] }[m[2]] || TEETH_ALL) : (/canino a molar/.test(c) ? '3456' : '123456').split('').map(n => m[3] + n) });
    let prev = null;
    verbs.forEach((vb, j) => { const end = verbs[j + 1]?.i ?? c.length, w = vb.w; let teeth = toks.filter(k => k.i > vb.i && k.i < end).flatMap(k => k.t);
      if (!teeth.length && j === 0) teeth = toks.filter(k => k.i < vb.i).flatMap(k => k.t); if (!teeth.length) teeth = prev || []; prev = teeth; if (!teeth.length) return;
      const a = amts.find(q => q.i > vb.i && q.i < end) || amts.find(q => q.i > vb.i) || amts.at(-1);
      if (w.startsWith('marge') || w.startsWith('mov')) { // o sentido vem depois («… para apical e do 21 … para coronal»): um grupo por cada sentido
        const isM = w.startsWith('marge'), dr = isM ? /apical|coronal/g : /mesial|distal/g, seg = c.slice(vb.i, end); let last = 0, q, n = 0;
        while ((q = dr.exec(seg))) { const lo = vb.i + last, hi = vb.i + q.index; let T = toks.filter(k => k.i >= lo && k.i < hi).flatMap(k => k.t); if (!T.length) T = n ? [] : teeth;
          const am = amts.filter(x => x.i >= lo && x.i < hi).at(-1) || a; for (const t of new Set(T)) add(t, isM ? 'mz' : 'dx', (/apical|distal/.test(q[0]) ? 1 : -1) * am.v); last = q.index; n++; }
        return; }
      const [k, sg] = w.startsWith('along') ? ['dh', 1] : w.startsWith('encurt') ? ['dh', -1] : w.startsWith('desc') ? ['dy', 1] : w.startsWith('sub') ? ['dy', -1] : ['dw', w.startsWith('alarg') ? 1 : -1];
      for (const t of new Set(teeth)) add(t, k, sg * a.v);
    });
  }
  return ops;
}
function opsLines(ops, ap = '') { // Map «dente|tipo» → mm ⇒ instruções simples (dentes com o mesmo valor juntos)
  const out = [], mmS = v => ap + String(Math.abs(v)).replace('.', ',') + ' mm', ord = t => +t[1] * 10 + +t[0];
  const list = T => { T = [...T].sort((a, b) => ord(a) - ord(b)); return T.length === 12 ? 'todos os dentes' : T.length < 2 ? T[0] : T.slice(0, -1).join(', ') + ' e ' + T.at(-1); };
  for (const k of ['dy', 'dh', 'mz', 'dw', 'dx']) { const g = new Map();
    for (const [key, v] of ops) { const [t, kk] = key.split('|'), r = Math.round(v * 2) / 2; if (kk !== k || !r) continue; g.has(r) ? g.get(r).push(t) : g.set(r, [t]); }
    for (const [v, T] of g) out.push(k === 'dy' ? `${v > 0 ? 'descer' : 'subir'} ${list(T)} ${mmS(v)}` : k === 'dh' ? `${v > 0 ? 'alongar' : 'encurtar'} ${list(T)} ${mmS(v)}` : k === 'dw' ? `${v > 0 ? 'alargar' : 'estreitar'} ${list(T)} ${mmS(v)}`
      : k === 'dx' ? `mover ${list(T)} ${mmS(v)} para ${v > 0 ? 'distal' : 'mesial'}` : `margem de ${list(T)} ${mmS(v)} para ${v > 0 ? 'apical' : 'coronal'}`); }
  return out;
}
const dsdOps = d => { const ops = new Map(); for (const [t, a] of Object.entries(d.t || {})) for (const k of ['dy', 'dh', 'dw', 'dx']) { const v = Math.round((a?.[k] || 0) * 2) / 2; if (v) ops.set(t + '|' + k, v); } return ops; };
// junta os ajustes do desenho às instruções: soma-os à instrução que já existir para o mesmo dente (bordo, largura);
// o que não tiver instrução onde somar fica em «Ajustes ao desenho», escrito da mesma maneira
const dsdExtraLines = d => { const r5 = v => Math.round((v || 0) * 2) / 2, f = v => String(Math.abs(r5(v))).replace('.', ','), L = [];
  if (r5(d.wid)) L.push(`${d.wid > 0 ? 'alargar' : 'estreitar'} todos os dentes na proporção (centrais ${f(d.wid)} mm)`);
  if (d.ratio != null) L.push(`laterais com ${Math.round(d.ratio * 100)}% da largura dos centrais`);
  if (r5(d.arch)) L.push(`arco ${f(d.arch)} mm ${d.arch > 0 ? 'mais largo' : 'mais estreito'} de cada lado`); return L; };
function mergeAdj(out, s, base) {
  const d = dsdOf(s), free = f => base || !s.manual[f]; if (!d.on) { if (free('desenho')) out.desenho = ''; return; }
  const ops = dsdOps(d), r5 = v => Math.round((v || 0) * 2) / 2, mmS = v => String(Math.abs(v)).replace('.', ',') + ' mm'; let len = r5(d.len);
  // bordo (dentes anteriores) e largura: soma à instrução do mesmo dente, ou acrescenta uma instrução nova ao campo
  const route = (f, kind, okTooth) => { if (!free(f)) return; const text = out[f] || '', keep = !text || /^manter\.?$/i.test(text); let ch = false;
    const parts = keep ? [] : text.split(/;\s*/).map(c => { const keepC = kind === 'dh' && /^\s*manter\b/i.test(c) && !/mm/.test(c); // «manter o 11 e manter o 21» = zero
      const P = keepC ? new Map((c.match(/\b[12][1-7]\b/g) || []).map(t => [t + '|dh', 0])) : parseOps(c), keys = [...P.keys()], nv = keepC ? 1 : (c.toLowerCase().match(VERB_RE) || []).length;
      if (nv !== 1 || !keys.length || keys.some(k => k.split('|')[1] !== kind) || /\dq\b|\d\s*º/i.test(c)) return c;
      const N = new Map(P), both = kind === 'dh' && len && P.has('11|dh') && P.has('21|dh'); let hit = false;
      for (const k of keys) { if (ops.has(k)) { N.set(k, N.get(k) + ops.get(k)); ops.delete(k); hit = true; } if (both && /^[12]1\|/.test(k)) { N.set(k, N.get(k) + len); hit = true; } }
      if (both) len = 0; if (!hit) return c; ch = true; const zero = [...N].filter(([, v]) => !Math.round(v * 2)).map(([k]) => k.split('|')[0]);
      return [...opsLines(N, /aprox|≈/i.test(c) ? '≈' : ''), ...(zero.length ? [`manter ${zero.join(' e ')}`] : [])].join('; '); }).filter(Boolean);
    const rest = new Map([...ops].filter(([k]) => k.endsWith('|' + kind) && okTooth(k.split('|')[0]))), extra = [];
    if (kind === 'dh' && len) { extra.push(`${len > 0 ? 'alongar' : 'encurtar'} todos os dentes ${mmS(len)}`); len = 0; }
    for (const k of rest.keys()) ops.delete(k); extra.push(...opsLines(rest));
    if (ch || extra.length) out[f] = cap(parts.concat(extra).join('; ')) || 'Manter'; };
  route('bordo', 'dh', t => +t[1] <= 3); route('largura', 'dw', () => true);
  if (!free('desenho')) return;
  if (len) for (const t of TEETH_ALL) ops.set(t + '|dh', (ops.get(t + '|dh') || 0) + len);
  out.desenho = cap(opsLines(ops).concat(dsdExtraLines(d)).join('; '));
}
function consAuto(s, rows, base) { // base: só o que a própria app propõe (sem o que o utilizador escreveu), para comparar com o texto final
  const out = {};
  for (const [f, , def] of CONS) {
    if (f === 'cor') { out[f] = s.cor || ''; continue; }
    if (f === 'desenho' && (base || !s.manual[f])) { out[f] = ''; continue; }
    if (!base && s.manual[f]) { out[f] = s.cons[f] ?? ''; continue; }
    if (f === 'dvo' && s.dvo?.mode) { out[f] = s.dvo.mode === 'Manter' ? 'Manter' : `${s.dvo.mode}${s.dvo.mm ? ` ${String(s.dvo.mm).replace('.', ',')} mm` : ''}`; continue; }
    const rel = rows.filter(r => r.field === f && !r.todo), texts = rel.map(r => base ? (decision(s, r) === 'ignore' ? '' : r.prop) : decidedText(s, r)).filter(Boolean);
    out[f] = texts.length ? cap(texts.join('; ')) : rel.length ? 'Manter' : def;
  }
  mergeAdj(out, s, base);
  return out;
}
function composeCons(s, rows = findings(s)) { return consAuto(s, rows, false); }
// o que o utilizador escreveu na proposta e difere do que a app propôs, em ajustes ao desenho (mm por dente)
const TXT_FIELDS = ['bordo', 'margem', 'largura', 'plano', 'forma', 'desenho'];
function dsdTextAdj(s, rows) {
  const d = dsdOf(s); if (!d.on) return null;
  if (!TXT_FIELDS.some(f => s.manual[f]) && !rows.some(r => TXT_FIELDS.includes(r.field) && s.decisions[r.key]?.s === 'edit')) return null;
  const fin = consAuto(s, rows, false), bas = consAuto(s, rows, true), t = {}, ops = new Map(); let any = false;
  for (const f of TXT_FIELDS) { if ((fin[f] || '') === (bas[f] || '')) continue; const a = parseOps(fin[f]), b = parseOps(bas[f]); if (!a.size) continue; // texto livre, sem instruções reconhecidas: não mexe no desenho
    for (const k of new Set([...a.keys(), ...b.keys()])) { const dv = (a.get(k) || 0) - (b.get(k) || 0); if (Math.abs(dv) < .05) continue; const [tt, kind] = k.split('|'), o = t[tt] ||= {};
      ops.set(k, (ops.get(k) || 0) + dv); if (kind === 'mz') { o.dy = (o.dy || 0) - dv; o.dh = (o.dh || 0) + dv; } else o[kind] = (o[kind] || 0) + dv; any = true; } }
  if (!any) return null;
  let len = 0; const a = t['11']?.dh, b = t['21']?.dh; // o mesmo no bordo dos dois centrais, e só neles: os restantes dentes acompanham
  if (a && a === b && !t['11'].dy && !t['21'].dy && !Object.entries(t).some(([k, o]) => k !== '11' && k !== '21' && o.dh)) { len = a; delete t['11'].dh; delete t['21'].dh; }
  return { t, len, lines: opsLines(ops) };
}
// para a carta do desenho: o que foi ajustado (lines), o que veio do texto da proposta (txt) e a revisão pelos critérios (warns)
function dsdAdj(s) {
  const d = dsdOf(s), warns = []; if (!d.on) return { lines: [], txt: [], warns };
  const all = dsdOps(d), r5 = Math.round((d.len || 0) * 2) / 2; if (r5) for (const t of TEETH_ALL) all.set(t + '|dh', (all.get(t + '|dh') || 0) + r5); const lines = opsLines(all).concat(dsdExtraLines(d));
  const txt = dsdTextAdj(s, findings(s))?.lines || [], f1 = v => Math.abs(v).toFixed(1).replace('.', ',');
  const M = (lines.length || txt.length) && dsdModel(s); if (!M) return { lines, txt, warns };
  const mm = M.sc.mm, by = Object.fromEntries(M.teeth.map(T => [T.t, T])), wd = T => Math.abs(T.x1 - T.x0) * mm;
  for (const q of ['1', '2']) { const c = by[q + '1'], l = by[q + '2'], k = by[q + '3']; if (!c || !l || !k) continue;
    const dl = (c.yE - l.yE) * mm, dk = (c.yE - k.yE) * mm, wl = wd(c) / ((c.yE - c.yM) * mm) * 100, lc = wd(l) / wd(c) * 100;
    if (dl < .25 || dl > 1.75) warns.push(`${q}2: bordo ${dl < -.25 ? `${f1(dl)} mm abaixo do` : dl < .25 ? 'ao nível do' : `${f1(dl)} mm acima do`} bordo do central (referência: 0,5–1,5 mm mais curto)`);
    if (dk < -.25 || dk > 1.25) warns.push(`${q}3: cúspide ${dk < 0 ? `${f1(dk)} mm abaixo` : `${f1(dk)} mm acima`} do bordo do central (referência: 0–1 mm acima)`);
    if (wl < rule('whMin') - 1 || wl > rule('whMax') + 1) warns.push(`${q}1: largura/altura ${Math.round(wl)}% (referência: ${rule('whMin')}–${rule('whMax')}%)`);
    if (lc < rule('lcMin') - 1 || lc > rule('lcMax') + 1) warns.push(`${q}2: ${Math.round(lc)}% da largura do central (referência: ${rule('lcMin')}–${rule('lcMax')}%)`);
    for (let i = 1; i < 6; i++) { const a = by[q + i], b = by[q + (i + 1)]; if (!a || !b) continue; const gap = (b.x0 - a.x1) * a.side * mm;
      if (gap > .3) warns.push(`espaço de ${f1(gap)} mm entre ${a.t} e ${b.t}`); else if (gap < -.3) warns.push(`sobreposição de ${f1(gap)} mm entre ${a.t} e ${b.t}`); } }
  if (by['11'] && by['21']) { const gap = (by['21'].x0 - by['11'].x0) * mm; if (gap > .3) warns.push(`espaço de ${f1(gap)} mm entre 11 e 21`); else if (gap < -.3) warns.push(`sobreposição de ${f1(gap)} mm entre 11 e 21`); }
  for (const n of '123456') { const a = by['1' + n], b = by['2' + n]; if (!a || !b) continue; const de = (a.yE - b.yE) * mm, dm = (a.yM - b.yM) * mm, dwd = wd(a) - wd(b), p = [];
    if (Math.abs(de) > .3) p.push(`bordos com ${f1(de)} mm de diferença`); if (Math.abs(dm) > .3) p.push(`margens com ${f1(dm)} mm de diferença`); if (Math.abs(dwd) > .3) p.push(`larguras com ${f1(dwd)} mm de diferença`);
    if (p.length) warns.push(`1${n} e 2${n} assimétricos: ${p.join(', ')}`); }
  return { lines, txt, warns };
}
function funcLines(s) {
  const f = s.func || {}, L = [];
  if (f.esquema) L.push(['Esquema oclusal', f.esquema]);
  if (f.guia) L.push(['Guia anterior', f.guia]);
  if (f.brux) { // critério opcional: só aparece se assinalado
    const art = [];
    if (parseNum(f.incl) != null) art.push(`inclinação condilar ${String(f.incl).replace('.', ',')}°`);
    if (parseNum(f.bennett) != null) art.push(`ângulo de Bennett ${String(f.bennett).replace('.', ',')}°`);
    L.push(['Paciente bruxómano', art.length ? `valores no articulador: ${art.join(', ')}` : 'Sim']);
  }
  return L;
}

// ================= desenho =================
function drawLeveled(ctx, img, p, slot) {
  if ((slot.face || slot.alignTo) && p.rot) { ctx.save(); ctx.translate(p.W / 2, p.H / 2); ctx.rotate(-p.rot); ctx.drawImage(img, -p.W / 2, -p.H / 2, p.W, p.H); ctx.restore(); }
  else ctx.drawImage(img, 0, 0, p.W, p.H);
}
function txt(ctx, s, x, y, col, size, align = 'left') {
  ctx.font = `600 ${size}px -apple-system, "Helvetica Neue", Arial, sans-serif`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round'; ctx.lineWidth = size * .28; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y);
}
const AUTO_KEYS = new Set(['E', 'F', 'C1', 'C2', 'RL', 'SL', 'S1', 'S2']);
function visibleKeys(p, slot) {
  const ks = [];
  if (slot.face) ks.push('E', 'F');
  for (const g of slot.groups || []) { for (const k of GROUPS[g].auto) ks.push(k); for (const [k] of GROUPS[g].need) if ((p.moved?.[k] || (p.sug && g === 'prof') || (p.sugD?.[k] && !p.sugHid?.[k])) && !p.hid?.[k]) ks.push(k); }
  if (p.calOn) ks.push('S1', 'S2');
  return ks;
}
function drawOverlay(ctx, p, slot, s, o) {
  const D = dispPts(p, slot), lw = o.lw, W = p.W, H = p.H, G = slot.groups || [];
  const has = k => AUTO_KEYS.has(k) || p.moved?.[k] || (p.sug && NEED[k]?.g === 'prof') || (p.sugD?.[k] && !p.sugHid?.[k]);
  const show = (g, keys) => G.includes(g) && (o.handles ? keys.every(has) : groupOk(p, g));
  const line = (a, b, col, w = lw, dash) => { ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash.map(d => d * w)); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); };
  const ext = (a, b, k) => [{ x: a.x - (b.x - a.x) * k, y: a.y - (b.y - a.y) * k }, { x: b.x + (b.x - a.x) * k, y: b.y + (b.y - a.y) * k }];
  const hT = (q, len, col) => line({ x: q.x - len, y: q.y }, { x: q.x + len, y: q.y }, col);
  const vT = (q, len, col) => line({ x: q.x, y: q.y - len }, { x: q.x, y: q.y + len }, col);
  const mw = slot.face && D.C1 ? Math.max(20, Math.abs(D.C2.x - D.C1.x)) : W * .12;
  if (slot.face && !o.noRef) { line({ x: -W, y: D.E.y }, { x: 2 * W, y: D.E.y }, '#fff'); line({ x: D.F.x, y: -H }, { x: D.F.x, y: 2 * H }, '#fff'); }
  if (show('lm', ['M1', 'M2'])) line(...ext(D.M1, D.M2, 1.5), GROUPS.lm.col);
  if (show('pl', ['P1', 'P2'])) line(...ext(D.P1, D.P2, .6), GROUPS.pl.col);
  if (G.includes('cb')) for (const k of ['C1', 'C2', 'D1', 'D2']) if (o.handles ? has(k) : groupOk(p, 'cb')) vT(D[k], mw * .12, GROUPS.cb.col);
  if (G.includes('rest') && (o.handles || groupOk(p, 'rest'))) { hT(D.RL, mw * .18, GROUPS.rest.col); if (has('RI')) hT(D.RI, mw * .18, GROUPS.rest.col); }
  if (G.includes('smile') && (o.handles || groupOk(p, 'smile'))) for (const k of ['SL', 'SZ', 'SI']) if (has(k) && !p.hid?.[k]) hT(D[k], mw * .08, GROUPS.smile.col);
  if (G.includes('teeth')) {
    const ok = groupOk(p, 'teeth');
    if (o.handles || ok) {
      const zs = ['Z1', 'Z2'].filter(has).map(k => D[k].y), is = ['I1', 'I2'].filter(has).map(k => D[k].y);
      const y0 = zs.length ? Math.min(...zs) : D.T3.y - mw * .12, y1 = is.length ? Math.max(...is) : D.T3.y + mw * .05;
      for (let i = 0; i < 7; i++) if (has('T' + i)) line({ x: D['T' + i].x, y: y0 }, { x: D['T' + i].x, y: y1 }, GROUPS.teeth.col, lw * .8);
      for (const k of ['Z1', 'Z2', 'I1', 'I2']) if (has(k)) hT(D[k], mw * .05, GROUPS.teeth.col);
    }
  }
  if (G.includes('prof') && (o.handles || groupOk(p, 'prof'))) {
    const c = GROUPS.prof.col;
    if (has('PN') && has('PG')) line(...ext(D.PN, D.PG, .25), '#fff', lw, [4, 3]);
    if (has('SN') && has('CM')) line(D.SN, mix(D.SN, D.CM, 2.2), c);
    if (has('SN') && has('LS')) line(D.SN, mix(D.SN, D.LS, 1.6), c);
    if (!o.handles && groupOk(p, 'prof')) {
      const m = measure(p, slot, s), fs = Math.max(14, W / 55), x = D.SN.x + m.fwd * fs * 1.2, ap = m.cal ? '' : '≈';
      const e = v => v == null ? '' : `${ap}${v < 0 ? '−' : '+'}${fmt(Math.abs(v))} mm`;
      txt(ctx, `${fmt(m.nl, 0)}°`, x, D.SN.y + fs * .2, c, fs, m.fwd > 0 ? 'left' : 'right');
      if (m.ls != null) txt(ctx, `Ls ${e(m.ls)}`, D.LS.x + m.fwd * fs * 1.6, D.LS.y, '#fff', fs * .85, m.fwd > 0 ? 'left' : 'right');
      if (m.li != null) txt(ctx, `Li ${e(m.li)}`, D.LI.x + m.fwd * fs * 1.6, D.LI.y, '#fff', fs * .85, m.fwd > 0 ? 'left' : 'right');
    }
  }
  if (o.handles && p.calOn) line(D.S1, D.S2, '#ffd84a');
  if (o.sim) drawSim(ctx, p, slot, s, D, { ...o, mw });
  if (!o.handles) return;
  // com a foto afastada os pontos dentários ficam mais pequenos e sem legenda, para não se sobreporem
  const near = mw * (o.vs || 1) > 240, rSmall = Math.min(o.r, Math.max(3 / (o.vs || 1), mw / 30));
  for (const k of visibleKeys(p, slot)) {
    const q = D[k], col = colOf(k), big = k === o.drag, r = k === 'E' || k === 'F' ? o.r * .8 : near || slot.profile ? o.r : rSmall;
    ctx.beginPath(); ctx.arc(q.x, q.y, big ? r * 1.35 : r, 0, 7); ctx.fillStyle = col; ctx.globalAlpha = .9; ctx.fill(); ctx.globalAlpha = 1;
    ctx.lineWidth = lw * .9; ctx.strokeStyle = '#000'; ctx.stroke();
    const L = letterOf(k); if (L && r > o.r * .7) { ctx.font = `800 ${r * 1.15}px -apple-system, Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#000'; ctx.fillText(L, q.x, q.y + r * .05); }
    if (o.labels && (near || slot.profile)) { const lbl = k === 'RI' ? `bordo ${p.riTooth || '11'}` : NEED[k]?.lbl || AUTO_LBL[k]; if (lbl && k !== 'E' && k !== 'F') txt(ctx, lbl, q.x + r * 1.5, q.y - r * 1.5, col, o.font); }
  }
  if (o.aim) {
    const a = o.aim, c = o.active ? colOf(o.active) : '#fff', R = r * 2.2;
    line({ x: a.x - R, y: a.y }, { x: a.x - r * .5, y: a.y }, c); line({ x: a.x + r * .5, y: a.y }, { x: a.x + R, y: a.y }, c);
    line({ x: a.x, y: a.y - R }, { x: a.x, y: a.y - r * .5 }, c); line({ x: a.x, y: a.y + r * .5 }, { x: a.x, y: a.y + R }, c);
  }
}
function hasSim(p, slot, s) {
  if (!p?.pts) return false;
  if (slot.id === 'entre') { const m = groupOk(p, 'rest') && measure(p, slot, s); return !!(m && m.mm && restTarget(S.c.info)); }
  return (slot.id === 'sorA' || slot.id === 'afast') && (groupOk(p, 'lm') || groupOk(p, 'pl') || groupOk(p, 'teeth'));
}
function drawSim(ctx, p, slot, s, D, o) {
  const lw = o.lw * 1.15, mw = o.mw, fs = o.handles ? o.font * 1.1 : Math.max(16, p.W / 60), dash = [5, 4];
  const line = (a, b) => { ctx.save(); ctx.strokeStyle = TARGET; ctx.lineWidth = lw; ctx.setLineDash(dash.map(d => d * lw)); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.restore(); };
  const arrow = (a, b) => { const ang = Math.atan2(b.y - a.y, b.x - a.x), h = lw * 4; ctx.save(); ctx.strokeStyle = TARGET; ctx.fillStyle = TARGET; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - h * Math.cos(ang - .5), b.y - h * Math.sin(ang - .5)); ctx.lineTo(b.x - h * Math.cos(ang + .5), b.y - h * Math.sin(ang + .5)); ctx.closePath(); ctx.fill(); ctx.restore(); };
  const m = measure(p, slot, s), ap = m.cal ? '' : '≈';
  if (slot.id === 'entre') {
    const tg = restTarget(S.c.info); if (!tg || !m.mm || !groupOk(p, 'rest')) return;
    const y = D.RL.y + tg.v / m.mm; line({ x: D.RL.x - mw * .3, y }, { x: D.RL.x + mw * .3, y });
    txt(ctx, `bordo alvo ${fmt(tg.v)} mm`, D.RL.x + mw * .33, y, TARGET, fs);
    if (Math.abs(y - D.RI.y) > lw * 3) arrow({ x: D.RI.x, y: D.RI.y }, { x: D.RI.x, y });
  }
  if (groupOk(p, 'lm')) {
    const ys = [D.M1.y, D.M2.y], y0 = Math.min(...ys) - mw * .05, y1 = Math.max(...ys) + mw * .05;
    line({ x: D.F.x, y: y0 }, { x: D.F.x, y: y1 });
    const cx = (D.M1.x + D.M2.x) / 2, cy = (y0 + y1) / 2;
    if (Math.abs(cx - D.F.x) > lw * 3) arrow({ x: cx, y: cy }, { x: D.F.x, y: cy });
    if (m.lmMm != null && Math.abs(m.lmMm) >= .3) txt(ctx, `LM ${ap}${fmt(Math.abs(m.lmMm))} mm`, D.F.x + (cx > D.F.x ? -1 : 1) * fs * .5, y0 - fs * .9, TARGET, fs, cx > D.F.x ? 'right' : 'left');
  }
  if (groupOk(p, 'pl')) {
    const c = m.plMid; line({ x: c.x - mw * .65, y: c.y }, { x: c.x + mw * .65, y: c.y });
    txt(ctx, 'plano alvo ∥ bipupilar', c.x + mw * .67, c.y, TARGET, fs * .9);
  }
  if (slot.id === 'afast' && groupOk(p, 'teeth')) {
    const t3 = m.tx[3], wc = (m.wd[2] + m.wd[3]) / 2, cum = [wc, wc * 1.7, wc * 2.19];
    const y0 = Math.max(D.I1.y, D.I2.y) + mw * .02, y1 = y0 + mw * .09;
    for (const sgn of [-1, 1]) for (const c of cum) line({ x: t3 + sgn * c, y: y0 }, { x: t3 + sgn * c, y: y1 });
    txt(ctx, 'larguras alvo RED 70%', t3, y1 + fs * .9, TARGET, fs * .85, 'center');
  }
  if (!o.handles) { // legenda no diapositivo
    const pad = fs * .6, x = pad * 2, y = p.H - pad * 2 - fs * 2.6;
    ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.72)'; ctx.fillRect(x - pad, y - pad, fs * 17, fs * 2.6 + pad * 2); ctx.restore();
    txt(ctx, '—  referências faciais (bipupilar e linha média)', x, y + fs * .5, '#fff', fs * .8);
    txt(ctx, '- -  posição alvo proposta', x, y + fs * 1.8, TARGET, fs * .8);
  }
}
function renderPhoto(s, id, mode = 'plain', o = {}) {
  const p = s.photos[id], img = imgOf(s, id), slot = slotOf(id);
  if (!p || !img) return null;
  if (slot.alignTo) alignRot(s, p, slot);
  const k = o.maxW ? Math.min(1, o.maxW / p.W) : 1, c = document.createElement('canvas');
  c.width = Math.round(p.W * k); c.height = Math.round(p.H * k);
  const ctx = c.getContext('2d'); ctx.fillStyle = o.bg || PHOTO_BG; ctx.fillRect(0, 0, c.width, c.height); ctx.scale(k, k); ctx.imageSmoothingQuality = 'high';
  drawLeveled(ctx, img, p, slot);
  if (o.anon && slot.face && p.pts?.E && p.icPx) { const D = toDisp(p.pts.E, p), w = p.icPx * 3.1, h = (p.irisPx || p.icPx / 3) * 1.9; ctx.fillStyle = '#000'; ctx.fillRect(D.x - w / 2, D.y - h / 2, w, h); }
  const lw = Math.max(2, p.W / 450) * (o.maxW && o.maxW < 500 ? 1.8 : 1);
  if (mode === 'ref') { // só as referências faciais: bipupilar e linha média facial
    if (hasRef(p) && !o.noRef) { const D = dispPts(p, slot); ctx.save(); ctx.strokeStyle = '#fff'; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(-p.W, D.E.y); ctx.lineTo(2 * p.W, D.E.y); ctx.moveTo(D.F.x, -p.H); ctx.lineTo(D.F.x, 2 * p.H); ctx.stroke(); ctx.restore(); }
  } else if (mode === 'dsd') drawDsd(ctx, s, lw, o.sel);
  else if (mode !== 'plain' && p.pts) drawOverlay(ctx, p, slot, s, { lw, handles: false, sim: mode === 'sim', noRef: o.noRef });
  return c;
}
// Escala anatómica de uma foto (px da foto nivelada por distância intercantal) e ponto central para alinhar a comparação
function cmpScale(s, id) {
  const p = s.photos[id], slot = slotOf(id); if (!p) return null;
  if (slot.face && p.icPx && p.pts?.E) return { u: p.icPx, c: dispPts(p, slot).E };
  if (slot.alignTo && p.al?.ok && p.al.map?.s) { const r = s.photos[p.al.ref]; if (r?.icPx) return { u: r.icPx / p.al.map.s, c: { x: p.W / 2, y: p.H / 2 } }; }
  return null;
}
// Inicial | planeamento, à mesma escala, com rótulos por cima
function cmpCanvas(s, id, mode, o = {}) {
  const I = iniPhoto(s, id); if (!I) return null;
  const a = renderPhoto(I, id, 'plain', o), b = renderPhoto(s, id, mode, o); if (!a || !b) return b || a;
  // mesma escala: recorta as duas fotos à mesma janela anatómica (em distâncias intercantais), centrada entre os olhos
  // nas fotos de face e no centro nos close-ups; sem referência de escala, ficam só à mesma altura
  let ra = { x: 0, y: 0, w: a.width, h: a.height }, rb = { x: 0, y: 0, w: b.width, h: b.height };
  const ua = cmpScale(I, id), ub = cmpScale(s, id);
  if (ua && ub) {
    const ka = a.width / I.photos[id].W, kb = b.width / s.photos[id].W, A = { x: ua.c.x * ka, y: ua.c.y * ka, u: ua.u * ka }, B = { x: ub.c.x * kb, y: ub.c.y * kb, u: ub.u * kb };
    const L = Math.min(A.x / A.u, B.x / B.u), R = Math.min((a.width - A.x) / A.u, (b.width - B.x) / B.u), T = Math.min(A.y / A.u, B.y / B.u), Bt = Math.min((a.height - A.y) / A.u, (b.height - B.y) / B.u);
    if (L + R > 1 && T + Bt > 1) { ra = { x: A.x - L * A.u, y: A.y - T * A.u, w: (L + R) * A.u, h: (T + Bt) * A.u }; rb = { x: B.x - L * B.u, y: B.y - T * B.u, w: (L + R) * B.u, h: (T + Bt) * B.u }; }
  }
  const H = Math.min(ra.h, rb.h, o.maxH || 1e9), wa = ra.w * H / ra.h, wb = rb.w * H / rb.h, gap = Math.round(H * .02), band = Math.round(H * .075);
  const c = document.createElement('canvas'); c.width = Math.round(wa + gap + wb); c.height = Math.round(H + band);
  const x = c.getContext('2d'); x.fillStyle = o.bg || '#000'; x.fillRect(0, 0, c.width, c.height); x.imageSmoothingQuality = 'high';
  x.drawImage(a, ra.x, ra.y, ra.w, ra.h, 0, band, wa, H); x.drawImage(b, rb.x, rb.y, rb.w, rb.h, wa + gap, band, wb, H);
  x.font = `700 ${Math.round(band * .5)}px ${JK ? "'Plus Jakarta Sans'," : ''} system-ui, sans-serif`; x.textBaseline = 'middle'; x.textAlign = 'center';
  x.fillStyle = '#a3a3ab'; x.fillText('INICIAL', wa / 2, band / 2);
  x.fillStyle = '#ff4f12'; x.fillText(`PLANEAMENTO${S.c.sessions.filter(z => !z.ini).length > 1 ? ' · ' + s.name.toUpperCase() : ''}`, wa + gap + wb / 2, band / 2);
  return c;
}
function teethSvg(hl) {
  const Wd = [7, 9, 13, 18, 26, 26, 18, 13, 9, 7], Hd = [22, 24, 31, 27, 34, 34, 27, 31, 24, 22];
  let x = 120 - Wd.reduce((a, b) => a + b, 0) / 2;
  const T = Wd.map((w, i) => { const top = 14 + (34 - Hd[i]) * .3, t = { x0: x, x1: x + w, top, bot: top + Hd[i] }; x += w; return t; });
  const c = i => (T[i].x0 + T[i].x1) / 2, mid = i => (T[i].top + T[i].bot) / 2;
  const P = { T0: [T[2].x0, T[2].bot - 9], T1: [T[3].x0, T[3].bot - 7], T2: [T[4].x0, T[4].bot - 7], T3: [T[5].x0, T[5].bot - 7], T4: [T[6].x0, T[6].bot - 7], T5: [T[7].x0, T[7].bot - 7], T6: [T[7].x1, T[7].bot - 9],
    Z1: [c(4), T[4].top], I1: [c(4), T[4].bot], Z2: [c(5), T[5].top], I2: [c(5), T[5].bot], M1: [T[5].x0, T[5].top + 3], M2: [T[5].x0, T[5].bot],
    P1: [c(2), T[2].bot], P2: [c(7), T[7].bot], D1: [T[0].x0, mid(0)], D2: [T[9].x1, mid(9)], RI: [c(4), T[4].bot], SZ: [c(4), T[4].top], SI: [c(4), T[4].bot] };
  const q = P[hl] || [120, 30];
  return `<svg viewBox="0 0 240 64" aria-hidden="true"><path d="M8 18 Q120 2 232 18 L232 26 Q120 14 8 26Z" fill="#c96f7d" opacity=".55"/>
    ${T.map(t => `<rect x="${t.x0 + .6}" y="${t.top}" width="${t.x1 - t.x0 - 1.2}" height="${t.bot - t.top}" rx="3" fill="#efe9dc" stroke="#9a948a" stroke-width=".7"/>`).join('')}
    <circle cx="${q[0]}" cy="${q[1]}" r="7" fill="none" stroke="#ff4f12" stroke-width="2"/><circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#ff4f12"/></svg>`;
}
function profileSvg(hl) {
  const P = { PN: [92, 50], CM: [84, 60], SN: [78, 64], LS: [83, 78], LI: [81, 93], PG: [80, 117], ME: [69, 130] }, q = P[hl] || [80, 80];
  return `<svg viewBox="0 0 120 140" aria-hidden="true" style="width:72px"><path d="M58 0 C64 12 66 26 70 36 L92 50 L84 60 L78 64 C80 68 84 73 83 78 C82 82 76 84 76 86 C78 88 82 90 81 93 C80 98 74 100 72 103 C76 108 81 112 80 117 C79 124 75 129 69 130 C60 132 52 134 44 140" fill="none" stroke="#a3a3ab" stroke-width="2.2"/>
    <circle cx="${q[0]}" cy="${q[1]}" r="7" fill="none" stroke="#ff4f12" stroke-width="2"/><circle cx="${q[0]}" cy="${q[1]}" r="2.6" fill="#ff4f12"/></svg>`;
}
const diagram = k => NEED[k]?.g === 'prof' ? profileSvg(k) : teethSvg(k);

// ================= aprender: guia didático das fotografias e dos critérios =================
const LEARN_LIST = () => [...SLOTS.filter(o => GUIDE_PHOTOS[o.id]).map(o => 'photo:' + o.id), ...Object.keys(GUIDE_CRIT).map(k => 'crit:' + k)];
const learnTitle = k => { const [t, id] = k.split(':'); return t === 'photo' ? slotOf(id).t : GUIDE_CRIT[id].t; };
const LQ = {}; // respostas do «Teste-se» nesta sessão
function openLearn(start) {
  const list = LEARN_LIST(); let cur = list.includes(start) ? start : list[0];
  openDlg(`<div class="lrn-dlg"><div class="pv-top"><b>Aprender</b><span class="small muted hide-m">Para que serve cada fotografia e cada critério</span><span class="sp"></span><button class="ghost" data-x aria-label="Fechar">✕</button></div>
    <div class="lrn-body"><nav class="lrn-nav" id="lrnNav"></nav><article class="lrn-main" id="lrnMain"></article></div></div>`, 'full');
  const nav = $('#lrnNav', dlg), main = $('#lrnMain', dlg);
  nav.innerHTML = `<div class="lrn-sec">Fotografias</div>${SLOTS.filter(o => GUIDE_PHOTOS[o.id]).map(o => `<button data-lk="photo:${o.id}"><span class="n">${slotNum(o.id)}</span>${esc(shortT(o.id))}</button>`).join('')}
    <div class="lrn-sec">Critérios</div>${Object.entries(GUIDE_CRIT).map(([k, c]) => `<button data-lk="crit:${k}"><span class="n dot"></span>${esc(c.t)}</button>`).join('')}`;
  const chipP = id => `<button class="chip" data-lk="photo:${id}">${slotNum(id)} · ${esc(shortT(id))}</button>`;
  const chipC = k => GUIDE_CRIT[k] ? `<button class="chip" data-lk="crit:${k}">${esc(GUIDE_CRIT[k].t)}</button>` : '';
  const quiz = (k, q) => { const a = LQ[k];
    return `<section class="lrn-q"><h3>Teste-se</h3><p>${esc(q.q)}</p><div class="lrn-opts">${q.o.map((t, i) => `<button data-qa="${i}" class="${a == null ? '' : i === q.a ? 'right' : i === a ? 'wrong' : 'dim'}" ${a == null ? '' : 'disabled'}>${esc(t)}</button>`).join('')}</div>
      ${a == null ? '' : `<div class="lrn-fb ${a === q.a ? 'ok' : 'no'}"><b>${a === q.a ? 'Certo.' : 'Não é bem assim.'}</b> ${esc(q.why)} <button class="linkb" data-qr>Responder de novo</button></div>`}</section>`; };
  const show = k => {
    cur = k; const [t, id] = k.split(':'), i = list.indexOf(k), prev = list[i - 1], next = list[i + 1];
    for (const b of $$('[data-lk]', nav)) b.classList.toggle('on', b.dataset.lk === k);
    let h;
    if (t === 'photo') {
      const g = GUIDE_PHOTOS[id];
      h = `<div class="lrn-kicker">Fotografia ${slotNum(id)}</div><h2>${esc(slotOf(id).t)}</h2>
        <div class="lrn-hero"><div class="lrn-art">${guideArt(id)}</div><div class="lrn-goal"><span>Objetivo</span><p>${esc(g.goal)}</p></div></div>
        <div class="lrn-cols"><section><h3>Como tirar</h3><ol>${g.take.map(x => `<li>${esc(x)}</li>`).join('')}</ol></section>
        <section><h3>Erros frequentes</h3><ul class="lrn-err">${g.errors.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section></div>
        <section class="lrn-app"><h3>No ProsthoPlan</h3><p>${esc(g.app)}</p>${g.uses.length ? `<div class="chips"><span class="small muted">Serve para:</span>${g.uses.map(chipC).join('')}</div>` : ''}</section>`
        + quiz(k, g.q);
    } else {
      const c = GUIDE_CRIT[id], art = c.art ? (NEED[c.art]?.g === 'prof' ? profileSvg(c.art) : teethSvg(c.art)) : guideArt(id === 'dvo' ? 'rep' : 'ioE');
      h = `<div class="lrn-kicker">Critério</div><h2>${esc(c.t)}</h2>
        <div class="lrn-hero"><div class="lrn-art sm">${art}</div><div class="lrn-goal"><span>O que é</span><p>${esc(c.what)}</p></div></div>
        <div class="lrn-cols"><section><h3>Porque importa</h3><p>${esc(c.why)}</p></section><section><h3>Valores de referência</h3><p>${esc(c.normal)}</p></section></div>
        <div class="lrn-cols"><section><h3>Como a app mede</h3><p>${esc(c.how)}</p></section><section><h3>Como corrigir</h3><p>${esc(c.fix)}</p></section></div>
        <section class="lrn-app"><div class="chips"><span class="small muted">Fotografias usadas:</span>${c.src.map(chipP).join('')}</div></section>` + quiz(k, c.q);
    }
    main.innerHTML = h + `<div class="lrn-pn">${prev ? `<button data-lk="${prev}">‹ ${esc(learnTitle(prev))}</button>` : '<span></span>'}${next ? `<button class="primary" data-lk="${next}">${esc(learnTitle(next))} ›</button>` : ''}</div>`;
    main.scrollTop = 0;
    for (const b of $$('[data-qa]', main)) b.onclick = () => { LQ[k] = +b.dataset.qa; show(k); };
    $('[data-qr]', main)?.addEventListener('click', () => { delete LQ[k]; show(k); });
    nav.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };
  const onLk = e => { const b = e.target.closest('[data-lk]'); if (b) { e.stopPropagation(); show(b.dataset.lk); } };
  dlg.addEventListener('click', onLk); dlg.addEventListener('close', () => dlg.removeEventListener('click', onLk), { once: true });
  show(cur);
}

// ================= navegação =================
const STEPS = [['caso', 'Caso'], ['fotos', 'Fotos'], ['marcar', 'Marcação'], ['proposta', 'Proposta'], ['exportar', 'Exportar']];
function stepStatus(id) {
  const s = sess();
  if (id === 'caso') return S.c.info.paciente || S.c.info.codigo ? '✓' : '';
  if (id === 'fotos') { const n = SLOTS.filter(o => s.photos[o.id]).length, x = extraIds(s).length; return `${n}/${SLOTS.length}${x ? ` +${x}` : ''}`; }
  if (id === 'marcar') { const av = SLOTS.filter(o => o.groups && s.photos[o.id]); return av.length ? `${av.filter(o => needKeys(o).every(k => s.photos[o.id].moved?.[k])).length}/${av.length}` : ''; }
  if (id === 'proposta') { const n = findings(s).filter(r => statusOf(r) === 'bad').length; return n ? `${n} a corrigir` : ''; }
  return '';
}
function renderSteps() {
  if (!S.c) return;
  const ini = !!sess()?.ini; // fotos iniciais: só referência para comparação, sem marcação nem proposta
  $('#steps').innerHTML = STEPS.filter(([id]) => !ini || id === 'caso' || id === 'fotos').map(([id, l], i) => { const st = stepStatus(id);
    return `<button data-go="${id}" class="${S.step === id ? 'on' : ''} ${st === '✓' ? 'done' : ''}"><span class="n">${st === '✓' && S.step !== id ? '✓' : i + 1}</span><span>${l}</span>${st && st !== '✓' ? `<span class="ss">${st}</span>` : ''}</button>`; }).join('');
}
function renderHeader() {
  const home = !S.c;
  $('#btnBack').hidden = home; $('#brand').hidden = !home; $('#caseTitle').hidden = home; $('#sessSel').hidden = home; $('#steps').hidden = home;
  $('#btnCompare').hidden = home || S.c.sessions.length < 2; $('#saveState').textContent = home ? '' : $('#saveState').textContent;
  if (home) return;
  $('#caseTitle').textContent = S.c.info.paciente || S.c.info.codigo || 'Novo caso';
  $('#sessSel').innerHTML = S.c.sessions.map((s, i) => `<option value="${i}" ${i === S.c.si ? 'selected' : ''}>${esc(s.name)}</option>`).join('') + '<option value="new">+ Nova prova</option>' + (iniSess() ? '' : '<option value="ini">+ Fotos iniciais</option>');
}
function go(step, hist = 'replace') {
  if (!S.c) return;
  if (sess()?.ini && !['caso', 'fotos', 'comparar'].includes(step)) step = 'fotos';
  S.step = step;
  const url = `#c/${S.c.id}/${step}`;
  try { if (hist === 'push') history.pushState({ app: 1 }, '', url); else if (hist === 'replace') history.replaceState(history.state, '', url); } catch { /* moldura sem histórico */ }
  for (const sec of $$('#casePage > .step')) sec.hidden = sec.dataset.step !== step;
  if (step !== 'marcar') { ro?.disconnect(); }
  renderSteps(); renderHeader();
  ({ caso: renderCaso, fotos: renderFotos, marcar: renderMarcar, proposta: renderProposta, exportar: renderExportar, comparar: renderComparar })[step]();
  window.scrollTo(0, 0);
}
const STEP_L = Object.fromEntries(STEPS);
function caseProg(c) {
  const s = c.sessions[c.si] || c.sessions[c.sessions.length - 1], ph = SLOTS.filter(o => s.photos[o.id]).length; let tot = 0, done = 0;
  for (const o of markSlots()) { const p = s.photos[o.id]; if (!p) continue; const ks = needKeys(o); tot += ks.length; done += ks.filter(k => p.moved?.[k]).length; }
  const next = !(c.info.paciente || c.info.codigo) ? 'caso' : !ph ? 'fotos' : done < tot ? 'marcar' : 'proposta';
  return { ph, pts: tot ? done / tot : 0, next };
}
function ring2(a, b) {
  const arc = (r, f, col, w) => { const C = 2 * Math.PI * r; return `<circle cx="50" cy="50" r="${r}" fill="none" stroke="#2c2c32" stroke-width="${w}"/>` + (f > 0 ? `<circle cx="50" cy="50" r="${r}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-dasharray="${(C * Math.min(f, 1)).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 50 50)"/>` : ''); };
  return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true">${arc(42, a, '#ff4f12', 10)}${arc(27, b, '#ffffff', 8)}</svg>`;
}
function donut(parts) {
  const C = 2 * Math.PI * 40, tot = parts.reduce((t, [n]) => t + n, 0) || 1, nz = parts.filter(([n]) => n), g = nz.length > 1 ? 2 : 0; let off = 0;
  return `<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="40" fill="none" stroke="#2c2c32" stroke-width="12"/>${nz.map(([n, col]) => { const L = C * n / tot;
    const s = `<circle cx="50" cy="50" r="40" fill="none" stroke="${col}" stroke-width="12" stroke-dasharray="${Math.max(L - g, 0).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-off).toFixed(1)}" transform="rotate(-90 50 50)"/>`; off += L; return s; }).join('')}</svg>`;
}
async function showHome(hist = 'replace') {
  S.c = null; S.imgs.clear(); ro?.disconnect();
  if (hist === 'replace') try { history.replaceState(null, '', location.pathname + location.search); } catch { /* moldura sem histórico */ }
  $('#home').hidden = false; $('#casePage').hidden = true; renderHeader();
  const cases = (await DB.all('cases').catch(() => [])).sort((a, b) => b.updated - a.updated), list = $('#caseList');
  { const cc = $('#caseCount'); if (cc) cc.textContent = cases.length ? String(cases.length) : ''; }
  const hero = $('#hero'), q = $('#caseSearch');
  q.hidden = cases.length < 5; q.value = '';
  if (!cases.length) { hero.innerHTML = ''; list.innerHTML = `<div class="empty-state">Comece por criar um caso: dados do paciente, fotos do protocolo, marcação e proposta para o técnico.<br><br><button class="primary" data-act="new">+ Criar o primeiro caso</button></div>`; return; }
  const nm = c => c.info.paciente || c.info.codigo || 'Sem nome', ini = c => nm(c).split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const c0 = cases[0], P = caseProg(c0);
  hero.innerHTML = `<div class="hero"><div class="hl"><div class="row"><div class="av" data-thumb="${c0.id}">${P.ph ? '' : esc(ini(c0))}</div><div style="min-width:0"><span class="small muted">Último caso · ${fmtDate(c0.updated)}</span><b>${esc(nm(c0))}</b></div></div>
    <div class="hstats"><div><span class="big">${P.ph}<small>/${SLOTS.length}</small></span><span class="small muted"><i class="lg o"></i>fotos</span></div><div><span class="big">${Math.round(P.pts * 100)}<small>%</small></span><span class="small muted"><i class="lg w"></i>pontos marcados</span></div></div>
    <button class="primary" data-open="${c0.id}" data-to="${P.next}">Continuar · ${STEP_L[P.next]} →</button></div>${ring2(P.ph / SLOTS.length, P.pts)}</div>`;
  list.innerHTML = cases.map(c => { const s = c.sessions[c.si] || c.sessions[c.sessions.length - 1], R = caseProg(c);
    return `<div class="crow" data-open="${c.id}" data-to="${R.next}"><div class="av" data-thumb="${c.id}">${R.ph ? '' : esc(ini(c))}</div><div class="ci"><b>${esc(nm(c))}</b>
      <span class="small muted">${esc(c.info.tratamento || 'Sem tratamento')} · ${esc(s.name)} · ${R.ph}/${SLOTS.length} fotos</span></div>
      <span class="cnext">${STEP_L[R.next]}</span><button class="more" data-cmenu="${c.id}" aria-label="Mais ações">⋯</button></div>`; }).join('');
  q.oninput = () => { const v = q.value.trim().toLowerCase(); for (const r of $$('.crow', list)) r.hidden = !!v && !r.textContent.toLowerCase().includes(v); };
  for (const c of cases) { const s = c.sessions[c.sessions.length - 1], slot = SLOTS.find(o => s.photos[o.id]); if (!slot) continue;
    DB.get('blobs', bk(s.id, slot.id, c.id)).then(b => { if (!b) return; const u = URL.createObjectURL(b); for (const el of $$(`[data-thumb="${c.id}"]`)) { el.style.backgroundImage = `url(${u})`; el.textContent = ''; } }).catch(() => {}); }
}
async function openCase(id, step = 'caso', hist = 'push') {
  const c = await DB.get('cases', id).catch(() => null);
  if (!c) { toast('Caso não encontrado', 'bad'); return showHome(); }
  S.c = c; S.imgs.clear(); S.cmp = null; ED.slot = null;
  for (const s of c.sessions) {
    for (const id of Object.keys(s.photos)) if (!slotOf(id)) { delete s.photos[id]; DB.del('blobs', bk(s.id, id, c.id)).catch(() => {}); } // posições retiradas do protocolo
    s.decisions ||= {}; s.cons ||= {}; s.manual ||= {}; s.func ||= {}; s.opt ||= {}; s.ref ||= {}; s.dvo ||= { mode: '', mm: '' }; }
  await loadSessionImgs(sess()); if (iniSess()) await loadSessionImgs(iniSess());
  $('#home').hidden = true; $('#casePage').hidden = false; $('#saveState').textContent = 'Guardado ✓';
  go(STEPS.some(x => x[0] === step) || step === 'comparar' ? step : 'caso', hist);
}
async function createCase() { const c = newCase(); await DB.put('cases', c.id, strip(c)); openCase(c.id, 'caso'); }
async function deleteCase(id) {
  const c = await DB.get('cases', id); if (!c) return;
  if (!await ask(`Apagar o caso «${c.info.paciente || c.info.codigo || 'Sem nome'}» e todas as fotografias? Esta ação não pode ser desfeita.`, 'Apagar', true)) return;
  for (const k of await DB.keys('blobs')) if (String(k).startsWith(id + '|')) await DB.del('blobs', k);
  await DB.del('cases', id); toast('Caso apagado'); showHome();
}
async function switchSession(i) {
  S.c.si = i; S.cmp = null; ED.slot = null; await loadSessionImgs(sess()); if (iniSess()) await loadSessionImgs(iniSess()); save(); renderHeader(); go(S.step === 'comparar' ? 'fotos' : S.step);
}
async function addSession() {
  const prev = sess().ini ? S.c.sessions.filter(x => !x.ini).at(-1) : sess(), s = newSession(S.c.sessions.filter(x => !x.ini).length + 1, prev);
  S.c.sessions.push(s); S.c.si = S.c.sessions.length - 1; ED.slot = null; save(); toast(`${s.name} criada — carregue as fotos desta consulta`, 'ok'); renderHeader(); go('fotos');
}
async function addIni() {
  if (iniSess()) return switchSession(S.c.sessions.indexOf(iniSess()));
  const s = { ...newSession(0), ini: true, name: 'Fotos iniciais' }; S.c.backSi = S.c.sessions[S.c.si]?.id;
  S.c.sessions.unshift(s); S.c.si = 0; ED.slot = null; save(); toast('Carregue as fotos iniciais (antes do tratamento)', 'ok'); renderHeader(); go('fotos');
}
async function deleteSession(i) {
  const s = S.c.sessions[i];
  if (S.c.sessions.length < 2) { toast('O caso precisa de pelo menos uma prova', 'bad'); return; }
  if (!await ask(`Apagar «${s.name}» e as fotografias ${s.ini ? 'iniciais' : 'desta prova'}? Esta ação não pode ser desfeita.`, 'Apagar', true)) return;
  for (const slot of Object.keys(s.photos)) { await DB.del('blobs', bk(s.id, slot)); S.imgs.delete(bk(s.id, slot)); }
  S.c.sessions.splice(i, 1); S.c.si = Math.min(S.c.si, S.c.sessions.length - 1); ED.slot = null;
  await loadSessionImgs(sess()); save(); renderHeader(); go('caso');
}

// ================= passo 1: caso =================
// Cartão «Calibração por um dente»: comprimento ou largura do 11 ou 21 medidos na boca (por prova)
function renderCalCard() {
  const el = $('#calCard'); if (!el) return;
  const s = sess(), c = s.calTooth ||= { t: '11', dim: 'h', mm: '' }, T = toothPx(s), tc = toothCal(s), iris = scaleRef(s, true);
  let st;
  if (!c.mm) st = `<span class="muted">Sem calibração: a escala é ${iris ? (iris.cal ? 'a da calibração manual numa foto' : 'estimada pela íris (≈ ±5%)') : 'ainda desconhecida'}.</span>`;
  else if (!T) st = '<span class="warn-t">Para usar esta medida, marque os dentes na foto 4 (afastadores) — a calibração entra assim que os pontos estiverem marcados.</span>';
  else if (tc) {
    const est = iris && !iris.cal ? T[c.dim + c.t] * iris.icMm / T.p.icPx : null, diff = est ? (est / c.mm - 1) * 100 : null;
    st = `<span class="ok-t">✓ Escala ${esc(tc.how)} — os valores deixam de ser aproximados (sem «≈»).</span>${est ? `<br><span class="${Math.abs(diff) > 20 ? 'warn-t' : 'muted'}">Pela íris, este dente mediria ${fmt(est)} mm (${diff > 0 ? '+' : ''}${fmt(diff, 0)}%).${Math.abs(diff) > 20 ? ' Diferença grande: confirme a medida e o dente escolhido.' : ''}</span>` : ''}`;
  } else st = '<span class="warn-t">Não foi possível usar esta medida — confirme os pontos do dente na foto 4.</span>';
  el.innerHTML = `<h2>Calibração por um dente <small>opcional · nesta prova</small></h2>
    <p class="small muted" style="margin:0 0 10px">Meça na boca (paquímetro ou sonda) o comprimento ou a largura de um incisivo central. A app usa essa medida, com os pontos marcados na foto 4, como escala de todas as fotos desta prova.</p>
    <div class="grid calgrid"><label class="fld"><span>Dente</span><div class="seg" data-calt>${['11', '21'].map(t => `<button data-v="${t}" class="${c.t === t ? 'on' : ''}">${t}</button>`).join('')}</div></label>
      <label class="fld"><span>Medida</span><div class="seg" data-cald>${[['h', 'Comprimento (margem → bordo)'], ['w', 'Largura (mesiodistal)']].map(([v, l]) => `<button data-v="${v}" class="${c.dim === v ? 'on' : ''}">${l}</button>`).join('')}</div></label>
      <label class="fld"><span>Valor medido (mm)</span><input type="number" inputmode="decimal" step="0.1" min="0" data-calv value="${esc(c.mm)}" placeholder="ex.: 10,5"></label></div>
    <p class="small" style="margin:10px 0 0" id="calSt">${st}</p>`;
  for (const b of $$('[data-calt] button', el)) b.onclick = () => { c.t = b.dataset.v; save(); renderCalCard(); renderSteps(); };
  for (const b of $$('[data-cald] button', el)) b.onclick = () => { c.dim = b.dataset.v; save(); renderCalCard(); renderSteps(); };
  const inp = $('[data-calv]', el);
  inp.addEventListener('change', () => { const v = parseNum(inp.value); c.mm = v > 0 && v < 30 ? v : ''; save(); renderCalCard(); renderSteps(); });
}
function renderCaso() {
  const c = S.c, i = c.info, el = $('[data-step=caso]');
  el.innerHTML = `<div class="card"><h2>Dados do caso <small>aparecem no 1.º diapositivo</small></h2><div class="grid">
      ${INFO_FIELDS.map(([k, l, ph]) => `<label class="fld"><span>${l}</span><input type="text" data-info="${k}" value="${esc(i[k] || '')}" ${ph ? `placeholder="${ph}"` : ''} autocomplete="off"></label>`).join('')}
    </div></div>
    <div class="card"><h2>Dados para a análise <small>não saem no PowerPoint</small></h2><div class="grid">
      <label class="fld"><span>Sexo</span><select data-info="sexo"><option value="">—</option><option value="M">Masculino</option><option value="F">Feminino</option></select></label>
      <label class="fld"><span>Idade (anos)</span><input type="number" inputmode="numeric" min="0" max="120" data-info="idade" value="${esc(i.idade || '')}"></label>
      <label class="fld"><span>Exposição incisal alvo em repouso (mm)</span><input type="number" inputmode="decimal" step="0.1" data-info="alvo" value="${esc(i.alvo || '')}" placeholder="automática pelo sexo e idade"></label>
    </div></div>
    ${sess().ini ? '' : '<div class="card" id="calCard"></div>'}
    <div class="card"><h2>Provas <small>cada consulta de prova guarda as suas fotos e considerações</small></h2><div id="sessList"></div>
      <button data-act="addSess" style="margin-top:10px">+ Nova prova</button></div>
    <div class="next"><button class="primary" data-go="fotos">Continuar para as fotos ›</button></div>`;
  el.querySelector('[data-info=sexo]').value = i.sexo || '';
  renderCalCard();
  for (const inp of $$('[data-info]', el)) inp.addEventListener('input', () => { i[inp.dataset.info] = inp.value; save(); renderHeader(); renderSteps(); });
  $('#sessList').innerHTML = c.sessions.map((s, k) => `<div class="row wr" style="margin-bottom:8px">
      <input type="text" data-sname="${k}" value="${esc(s.name)}" style="flex:2;min-width:140px"><input type="date" data-sdate="${k}" value="${esc(s.date)}" style="flex:1;min-width:140px">
      ${k === c.si ? '<span class="tag acc">atual</span>' : `<button data-sopen="${k}">Abrir</button>`}
      ${c.sessions.length > 1 ? `<button class="danger" data-sdel="${k}" aria-label="Apagar prova">Apagar</button>` : ''}</div>`).join('');
  for (const inp of $$('[data-sname]', el)) inp.addEventListener('input', () => { c.sessions[+inp.dataset.sname].name = inp.value || `Prova ${+inp.dataset.sname + 1}`; save(); renderHeader(); });
  for (const inp of $$('[data-sdate]', el)) inp.addEventListener('input', () => { c.sessions[+inp.dataset.sdate].date = inp.value; save(); });
}

// ================= passo 2: fotos =================
function iniBanner() {
  const s = sess(), I = iniSess(), n = I ? Object.keys(I.photos).length : 0;
  if (s.ini) return `<div class="inibar on"><div><b>Fotos iniciais</b><span class="small muted">Situação antes do tratamento, só como referência: não são marcadas nem analisadas. Ficam lado a lado com as fotos do planeamento na Proposta e no ficheiro exportado. Use os mesmos enquadramentos do protocolo.</span></div><button class="primary" data-ini="back">Voltar ao planeamento ›</button></div>`;
  return `<div class="inibar"><div><b>Fotos iniciais</b><span class="small muted">${I ? `${n} foto${n === 1 ? '' : 's'} — aparecem lado a lado com estas na Proposta e na exportação.` : 'Opcional: carregue as fotos de antes do tratamento para as comparar lado a lado com as do planeamento.'}</span></div><button data-ini="add">${I ? 'Ver ou alterar' : '+ Carregar fotos iniciais'}</button></div>`;
}
function renderFotos() {
  setTimeout(alignLater, 0); // casos antigos: orientar os close-ups que ainda não foram orientados
  const el = $('[data-step=fotos]');
  el.innerHTML = `<div class="drop" id="drop"><b>${coarse ? 'Adicione as fotografias do protocolo' : 'Arraste as fotografias para aqui'}</b>
      <div style="margin-top:10px"><button class="primary" data-act="pick">${coarse ? 'Escolher ou tirar fotos' : 'Escolher fotos'}</button></div>
      <p class="small muted">As fotos de face e de perfil são reconhecidas automaticamente; as restantes são ordenadas pelo nome do ficheiro. Toque numa foto para a ver, substituir ou mover.</p></div>
    <div class="proc" id="proc" hidden><div class="bar"><i></i></div><span></span></div>
    ${iniBanner()}<div id="qsum"></div><div class="slots" id="slots"></div>
    <div class="next"><button data-go="caso">‹ Caso</button>${sess().ini ? '<button class="primary" data-ini="back">Voltar ao planeamento ›</button>' : '<button class="primary" data-go="marcar">Continuar para a marcação ›</button>'}</div>`;
  $('[data-ini=add]', el)?.addEventListener('click', addIni);
  for (const b of $$('[data-ini=back]', el)) b.addEventListener('click', () => { const i = S.c.sessions.findIndex(x => x.id === S.c.backSi && !x.ini); switchSession(i >= 0 ? i : S.c.sessions.findIndex(x => !x.ini)); });
  const drop = $('#drop');
  drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
  drop.ondragleave = () => drop.classList.remove('over');
  drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); addFiles(e.dataTransfer.files); };
  renderSlots();
}
function qualityOf(p, slot) {
  const q = [];
  if (Math.min(p.W, p.H) < CLS.minSide) q.push(['warn', `Resolução baixa (${p.W}×${p.H} px)`]);
  if (p.sharp != null && p.sharp < CLS.blur) q.push(['warn', 'Foto possivelmente desfocada']);
  if (slot.face) {
    if (p.det === 'fail') q.push(['warn', 'Face não detetada — linhas em posição genérica, ajuste-as']);
    if (p.feat) {
      if (Math.abs(p.feat.yaw) > CLS.yawWarn) q.push(['warn', `Cabeça rodada para a ${p.feat.yaw > 0 ? 'esquerda' : 'direita'} do paciente — se possível repita a foto`]);
      const roll = Math.abs((p.rot || 0) * 180 / Math.PI); if (roll >= 2) q.push(['info', `Cabeça inclinada ${fmt(roll)}° — nivelada automaticamente`]);
      if (slot.id !== 'entre' && p.open < .2) q.push(['info', 'Olhos fechados — a escala é calculada noutra foto']);
      if (p.midRefs) q.push(['info', p.midRefs === 'glab' ? 'Linha média facial: glabela, násio, subnasal e filtro' : 'Linha média facial: násio, subnasal e filtro (glabela tapada ou pouco nítida)']);
    }
  }
  if (p.cat && slot.exp && p.cat !== slot.exp) q.push(['warn', `Não parece ser «${slot.t}» (parece ${CAT_LBL[p.cat]})`]);
  if (p.cat && !slot.exp && !slot.extra) q.push(['warn', `Parece uma foto de ${CAT_LBL[p.cat]}`]);
  return q;
}
function renderSlots() {
  const s = sess(), el = $('#slots'); if (!el) return;
  el.innerHTML = '';
  let nWarn = 0;
  SLOTS.forEach((slot, i) => {
    const p = s.photos[slot.id], d = document.createElement('div');
    d.className = 'slot'; d.dataset.slot = slot.id; d.draggable = !!p && !coarse;
    const th = document.createElement('div'); th.className = 'th';
    const cv = p && renderPhoto(s, slot.id, slot.lines && !s.ini ? 'lines' : 'plain', { maxW: 380 });
    if (cv) th.append(cv); else th.innerHTML = `<div class="plus"><b>+</b>${p ? 'imagem em falta' : 'adicionar'}</div>`;
    const q = p ? qualityOf(p, slot) : [], warns = q.filter(x => x[0] === 'warn');
    if (warns.length) nWarn++;
    const tags = [];
    if (p) {
      if (p.how === 'auto') tags.push('<span class="tag acc">reconhecida</span>');
      else if (p.how === 'ordem') tags.push('<span class="tag">pela ordem</span>');
      if (slot.groups && !s.ini) { const left = needKeys(slot).filter(k => !p.moved?.[k]).length; tags.push(left ? `<span class="tag warn">${left} ponto${left > 1 ? 's' : ''} por marcar</span>` : '<span class="tag ok">marcada ✓</span>'); }
      if (slot.alignTo) { const [k] = alignTxt(s, p, slot); tags.push(k === 'ok' ? '<span class="tag ok">orientada ✓</span>' : k === 'warn' ? `<span class="tag warn">${Math.abs(p.al?.adj || 0) > 1e-4 ? 'orientação manual' : 'orientar à mão'}</span>` : '<span class="tag">a orientar…</span>'); }
      if (warns.length) tags.push(`<span class="tag warn">⚠ ${esc(warns[0][1])}${warns.length > 1 ? ` (+${warns.length - 1})` : ''}</span>`);
    }
    const cp = document.createElement('div'); cp.className = 'cp';
    cp.innerHTML = `<div><span class="muted">${i + 1}.</span> ${esc(slot.t)}</div>${slot.d && !s.ini ? `<div class="d">${esc(slot.d)}</div>` : ''}${tags.length ? `<div class="tags">${tags.join('')}</div>` : ''}`;
    if (GUIDE_PHOTOS[slot.id]) th.insertAdjacentHTML('beforeend', `<button class="qmark" data-learn="photo:${slot.id}" aria-label="Para que serve esta foto?" title="Para que serve esta foto?">?</button>`);
    d.append(th, cp);
    d.onclick = e => { if (e.target.closest('[data-learn]')) return; p ? photoSheet(slot.id) : pickFor(slot.id); };
    d.ondragstart = e => e.dataTransfer.setData('text/slot', slot.id);
    d.ondragover = e => { e.preventDefault(); d.classList.add('over'); };
    d.ondragleave = () => d.classList.remove('over');
    d.ondrop = async e => {
      e.preventDefault(); e.stopPropagation(); d.classList.remove('over');
      const from = e.dataTransfer.getData('text/slot');
      if (from && from !== slot.id) await relocate(from, slot.id);
      else if (!from && e.dataTransfer.files.length) await addFiles([e.dataTransfer.files[0]], slot.id);
    };
    el.append(d);
  });
  const xs = extraIds(s);
  const hx = document.createElement('div'); hx.className = 'slots-h';
  hx.innerHTML = `<b>Fotos adicionais</b> <span class="small muted">fora do protocolo; também entram no ficheiro exportado</span>`;
  el.append(hx);
  xs.forEach(id => {
    const p = s.photos[id], d = document.createElement('div'); d.className = 'slot'; d.dataset.slot = id; d.draggable = !coarse;
    const th = document.createElement('div'); th.className = 'th';
    const cv = renderPhoto(s, id, 'plain', { maxW: 380 });
    if (cv) th.append(cv); else th.innerHTML = '<div class="plus"><b>+</b>imagem em falta</div>';
    const cp = document.createElement('div'); cp.className = 'cp';
    cp.innerHTML = `<div><span class="muted">${slotNum(id)}.</span> Foto adicional</div><div class="d">${esc(p.name || '')}</div>`;
    d.append(th, cp); d.onclick = () => photoSheet(id);
    d.ondragstart = e => e.dataTransfer.setData('text/slot', id);
    el.append(d);
  });
  const add = document.createElement('div'); add.className = 'slot';
  add.innerHTML = `<div class="th"><div class="plus"><b>+</b>adicionar</div></div><div class="cp"><div>Outra foto</div><div class="d">qualquer foto que queira enviar ao técnico</div></div>`;
  add.onclick = () => pickFor('x_' + uid());
  add.ondragover = e => { e.preventDefault(); add.classList.add('over'); };
  add.ondragleave = () => add.classList.remove('over');
  add.ondrop = async e => { e.preventDefault(); e.stopPropagation(); add.classList.remove('over'); if (!e.dataTransfer.getData('text/slot') && e.dataTransfer.files.length) for (const f of e.dataTransfer.files) await addFiles([f], 'x_' + uid()); };
  el.append(add);
  $('#qsum').innerHTML = nWarn ? `<p class="small warn-t">⚠ ${nWarn} foto${nWarn > 1 ? 's têm' : ' tem'} avisos de qualidade — toque na foto para ver o detalhe.</p>` : '';
}
let pickTarget = null;
function pickFor(id) { pickTarget = id; $('#fileOne').click(); }
async function decodeFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, MAX_SIDE / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.round(im.naturalWidth * k), H = Math.round(im.naturalHeight * k);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(im, 0, 0, W, H);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)); // re-codificar remove EXIF/localização
    return { blob, bmp: await createImageBitmap(blob), W, H };
  } finally { URL.revokeObjectURL(url); }
}
async function loadRec(file) {
  try {
    const r = await decodeFile(file); r.name = file.name;
    r.A = analyze(r.bmp, r.W, r.H); r.cat = r.A ? classify(r.A.feat) : profileGuess(r.bmp, r.W, r.H); r.sharp = sharpness(r.bmp, r.W, r.H);
    return r;
  } catch (e) {
    console.error(e);
    toast(`Não foi possível abrir «${file.name}»${/heic|heif/i.test(file.name + file.type) ? ' — formato HEIC: exporte como JPG' : ''}`, 'bad');
    return null;
  }
}
function initPhotoForSlot(p, slot, A, bmp) {
  if (slot.face) {
    if (!A && bmp && landmarker) A = analyze(bmp, p.W, p.H);
    if (A) setupFace(p, A); else { p.det = landmarker ? 'fail' : 'none'; facePlaceholder(p); }
  } else if (slot.profile) profilePlaceholder(p);
  else { p.pts = null; p.rot = 0; }
}
async function place(s, slotId, r) {
  const slot = slotOf(slotId);
  const p = { added: Date.now(), name: r.name, W: r.W, H: r.H, sharp: r.sharp, cat: r.cat, how: r.how || 'manual', feat: r.A?.feat || null, det: r.A ? 'ok' : (landmarker ? 'fail' : 'none'), rot: 0, pts: null, moved: {}, calOn: false, calMm: 8.5, open: r.A?.open ?? 0 };
  initPhotoForSlot(p, slot, slot.face ? r.A : null, r.bmp);
  s.photos[slotId] = p; S.imgs.set(bk(s.id, slotId), r.bmp);
  await DB.put('blobs', bk(s.id, slotId), r.blob);
  save();
}
async function addFiles(fileList, target = null) {
  const files = [...fileList].filter(f => f.type.startsWith('image/') || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name)).sort(byName);
  if (!files.length) { toast('Nenhuma imagem encontrada nos ficheiros escolhidos', 'bad'); return; }
  const s = sess(), proc = $('#proc');
  const show = (i, n) => { if (!proc) return; proc.hidden = false; proc.querySelector('i').style.width = `${i / n * 100}%`; proc.querySelector('span').textContent = `A analisar ${i}/${n}…`; };
  show(0, target ? 1 : files.length);
  await detReady;
  if (target) {
    const r = await loadRec(files[0]); if (proc) proc.hidden = true; if (!r) return;
    r.how = 'manual'; await place(s, target, r); afterPhotos(); toast(`Foto colocada em «${slotOf(target).t}»`, 'ok'); return;
  }
  const recs = [];
  for (let i = 0; i < files.length; i++) { const r = await loadRec(files[i]); show(i + 1, files.length); if (r) recs.push(r); await new Promise(requestAnimationFrame); }
  const plan = assign(recs, s);
  for (const [id, r] of plan.out) await place(s, id, r);
  if (proc) proc.hidden = true;
  const nA = plan.out.filter(x => x[1].how === 'auto').length, nX = plan.out.filter(x => x[1].how === 'extra').length, nO = plan.out.length - nA - nX;
  toast([nA && `${nA} reconhecida${nA > 1 ? 's' : ''} automaticamente`, nO && `${nO} colocada${nO > 1 ? 's' : ''} pela ordem do nome`, nX && `${nX} em «Fotos adicionais»`].filter(Boolean).join(' · '), 'ok');
  afterPhotos();
}
function assign(recs, s) {
  const free = new Set(SLOTS.map(o => o.id).filter(id => !s.photos[id])), out = [], used = new Set();
  const take = (id, r, how) => { if (!free.has(id) || used.has(r)) return false; free.delete(id); used.add(r); r.how = how; out.push([id, r]); return true; };
  const cat = c => recs.filter(r => r.cat === c);
  for (const r of cat('fechada')) take('rep', r, 'auto');
  for (const r of cat('semi')) take('entre', r, 'auto');
  for (const r of cat('afast')) take('afast', r, 'auto');
  for (const r of cat('sorriso').sort((a, b) => b.A.feat.mouthW - a.A.feat.mouthW)) take('sorA', r, 'auto'); // o sorriso mais largo
  const pd = cat('perfilD').sort((a, b) => a.A && b.A ? a.A.feat.lipGap - b.A.feat.lipGap : byName(a, b)); // boca fechada antes do sorriso
  for (const r of pd) take('pRep', r, 'auto') || take('pSorD', r, 'auto');
  for (const r of cat('perfilE')) take('pSorE', r, 'auto');
  const rest = recs.filter(r => !used.has(r)).sort(byName);
  // fotos de face/perfil sem lugar livre do seu tipo ficam por colocar; as restantes seguem a ordem do nome
  const plain = SLOTS.filter(o => !o.face && !o.profile).map(o => o.id), other = SLOTS.filter(o => o.face || o.profile).map(o => o.id);
  for (const r of rest) { const pref = r.cat ? SLOTS.filter(o => o.exp === r.cat).map(o => o.id) : [...plain, ...other]; for (const id of pref) if (take(id, r, 'ordem')) break; }
  for (const r of recs) if (!used.has(r)) { r.how = 'extra'; out.push(['x_' + uid(), r]); } // nada se perde: o que não cabe no protocolo fica em «Fotos adicionais»
  return { out, left: 0 };
}
async function relocate(from, to) {
  const s = sess(), a = s.photos[from], b = s.photos[to];
  const ka = bk(s.id, from), kb = bk(s.id, to), ba = await DB.get('blobs', ka), bb = b ? await DB.get('blobs', kb) : null;
  const ia = S.imgs.get(ka), ib = S.imgs.get(kb);
  const fix = (p, oldId, newId, img) => { const o = slotOf(oldId), n = slotOf(newId); p.how = 'manual';
    const same = (o.face && n.face) || (o.profile && n.profile);
    if (!same) { p.moved = {}; initPhotoForSlot(p, n, null, img); } };
  delete s.photos[from]; delete s.photos[to]; S.imgs.delete(ka); S.imgs.delete(kb);
  if (a) { fix(a, from, to, ia); s.photos[to] = a; S.imgs.set(kb, ia); await DB.put('blobs', kb, ba); } else await DB.del('blobs', kb);
  if (b) { fix(b, to, from, ib); s.photos[from] = b; S.imgs.set(ka, ib); await DB.put('blobs', ka, bb); } else await DB.del('blobs', ka);
  ED.slot = null; save(); afterPhotos(); toast(b ? 'Fotos trocadas' : `Foto movida para «${slotOf(to).t}»`, 'ok');
}
async function removePhoto(id) {
  const s = sess();
  if (!await ask(`Remover a foto «${slotOf(id).t}» desta prova?`, 'Remover', true)) return;
  delete s.photos[id]; S.imgs.delete(bk(s.id, id)); await DB.del('blobs', bk(s.id, id)); ED.slot = null; save(); afterPhotos();
}
function afterPhotos() { renderSlots(); renderSteps(); alignLater(); }
const alignLater = () => autoAlign(sess()).then(n => { if (n && $('#slots')) renderSlots(); }).catch(e => console.error(e));
function photoSheet(id) {
  const s = sess(), p = s.photos[id], slot = slotOf(id), q = qualityOf(p, slot);
  openDlg(`<div class="dlg"><div class="dlg-h"><b>${slotNum(id)}. ${esc(slot.t)}</b><button class="ghost" data-x aria-label="Fechar">✕</button></div>
    <div class="sheet-img"></div>
    ${q.length ? `<ul class="warns">${q.map(([k, t]) => `<li class="${k}">${esc(t)}</li>`).join('')}</ul>` : '<p class="small ok-t">✓ Sem avisos de qualidade</p>'}
    ${GUIDE_PHOTOS[id] ? `<button class="linkb" data-learn="photo:${id}">Para que serve esta foto? ›</button>` : ''}
    ${slot.alignTo ? '<div class="alnbox"></div>' : ''}
    <p class="small muted" style="margin:0">${esc(p.name || '')} · ${p.W}×${p.H} px</p>
    <div class="acts">${slot.groups && !s.ini ? '<button class="primary" data-a="mark">Marcar pontos</button>' : ''}
      <button data-a="replace">Substituir</button>
      <select data-a="move" aria-label="Mover para"><option value="">Mover para…</option>${SLOTS.filter(o => o.id !== id).map(o => `<option value="${o.id}">${slotNum(o.id)}. ${esc(o.t)}${s.photos[o.id] ? ' (trocar)' : ''}</option>`).join('')}</select>
      <button class="danger" data-a="remove">Remover</button></div></div>`);
  const paint = () => { const cv = renderPhoto(s, id, slot.lines && !s.ini ? 'lines' : 'plain', { maxW: 1100 }); $('.sheet-img', dlg).replaceChildren(...(cv ? [cv] : [])); };
  paint();
  if (slot.alignTo) { // orientação pela foto extraoral, com ajuste manual
    const box = $('.alnbox', dlg), base = () => alignRot(s, p, slot) - (p.al?.slot === id ? p.al.adj || 0 : 0);
    const ui = () => { const [k, t] = alignTxt(s, p, slot), deg = (p.rot || 0) * 180 / Math.PI;
      box.innerHTML = `<div class="small ${k === 'ok' ? 'ok-t' : k === 'warn' ? 'warn-t' : 'muted'}">${esc(t)}</div>
        <label class="fld"><span>Orientação: ${fmt(deg)}°</span><input type="range" min="-20" max="20" step="0.1" value="${deg.toFixed(1)}" data-al></label>
        <div class="row wr"><button data-a="realign">Orientar de novo pela foto extraoral</button>${Math.abs(p.al?.adj || 0) > 1e-4 ? '<button data-a="alreset">Retirar ajuste manual</button>' : ''}</div>`;
      $('[data-al]', box).oninput = e => { p.al ||= { v: AL_V, slot: id, ref: '', added: p.added, ok: false }; p.al.adj = parseFloat(e.target.value) * Math.PI / 180 - base(); alignRot(s, p, slot); paint(); $('span', $('[data-al]', box).parentNode).textContent = `Orientação: ${e.target.value.replace('.', ',')}°`; };
      $('[data-al]', box).onchange = () => { save(); ui(); renderSlots(); };
      $('[data-a=realign]', box).onclick = async e => { e.target.disabled = true; e.target.textContent = 'A procurar…'; await autoAlign(s, id); paint(); ui(); renderSlots(); };
      $('[data-a=alreset]', box)?.addEventListener('click', () => { p.al.adj = 0; alignRot(s, p, slot); save(); paint(); ui(); renderSlots(); });
    };
    ui();
  }
  $('[data-x]', dlg).onclick = () => dlg.close();
  $('[data-a=mark]', dlg)?.addEventListener('click', () => { dlg.close(); openMark(id); });
  $('[data-a=replace]', dlg).onclick = () => { dlg.close(); pickFor(id); };
  $('[data-a=remove]', dlg).onclick = () => { dlg.close(); removePhoto(id); };
  $('[data-a=move]', dlg).onchange = e => { const to = e.target.value; if (to) { dlg.close(); relocate(id, to); } };
}

// ================= passo 3: marcação guiada =================
const ED = { slot: null, active: null, view: null, ptr: new Map(), g: null, sim: false, labels: true, cw: 0, ch: 0, dpr: 1, undo: new Map() };
let ro = null;
const markSlots = () => SLOTS.filter(o => o.groups);
function nextUnplaced(p, slot, from) {
  const ks = needKeys(slot), i0 = from ? ks.indexOf(from) : -1;
  for (let j = 1; j <= ks.length; j++) { const k = ks[(i0 + j) % ks.length]; if (!p.moved?.[k] && k !== from) return k; }
  return null;
}
function openMark(id) { ED.slot = id; ED.view = null; ED.active = null; go('marcar'); }
function renderMarcar() {
  const s = sess(), el = $('[data-step=marcar]'), avail = markSlots().filter(o => s.photos[o.id]);
  if (!ED.slot || !s.photos[ED.slot]) {
    ED.slot = (avail.find(o => needKeys(o).some(k => !s.photos[o.id].moved?.[k])) || avail[0])?.id || null; ED.view = null; ED.active = null;
  }
  el.innerHTML = `<div class="mark"><aside class="plist" id="plist"></aside><div class="center">
    ${ED.slot ? `<div class="stage" id="stage"><canvas id="cv"></canvas><canvas class="loupe" id="loupe" width="264" height="264"></canvas>
      <div class="tb"><button data-ed="zin" title="Aproximar (+)">+</button><button data-ed="zout" title="Afastar (−)">−</button><button data-ed="fit" title="Foto inteira (0)">⤢</button>
      <button data-ed="mouth" title="Zoom na boca">👄</button><button data-ed="undo" title="Anular (Ctrl+Z)">↶</button>
      <button data-ed="sim" class="${ED.sim ? 'on' : ''}" title="Mostrar posição alvo">◎</button><button data-ed="lbl" class="${ED.labels ? 'on' : ''}" title="Legendas">Aa</button></div>
      <div class="scalechip" id="scalechip"></div></div><div class="guide" id="guide"></div>`
    : `<div class="empty-state">Carregue as fotos ${markSlots().map(o => slotNum(o.id)).join(', ').replace(/, (\d+)$/, ' e $1')} no passo «Fotos» para marcar os pontos.<br><br><button class="primary" data-go="fotos">Ir para as fotos</button></div>`}
    </div><aside class="side" id="side"></aside></div>
    <div class="next"><button data-go="fotos">‹ Fotos</button><button class="primary" data-go="proposta">Ver proposta ›</button></div>`;
  renderPlist();
  if (!ED.slot) { $('#side').innerHTML = ''; return; }
  const p = s.photos[ED.slot], sl0 = slotOf(ED.slot);
  if (sl0.profile && !groupOk(p, 'prof') && suggestProfile(p, imgOf(s, ED.slot))) save();
  if (sl0.face && sl0.groups && !needKeys(sl0).every(kk => p.moved?.[kk]) && suggestDental(p, sl0, imgOf(s, ED.slot))) save();
  if (sl0.profile && p.sug && !groupOk(p, 'prof')) ED.active = null;
  else if (sugPending(p, sl0)) ED.active = null;
  else if (!ED.active || p.moved?.[ED.active]) ED.active = nextUnplaced(p, sl0, null);
  setupCanvas(); renderGuide(); renderSide();
}
function renderPlist() {
  const s = sess(), el = $('#plist'); if (!el) return;
  el.innerHTML = '';
  for (const o of markSlots()) {
    const p = s.photos[o.id], b = document.createElement('button');
    b.className = `pitem ${o.id === ED.slot ? 'on' : ''} ${p ? '' : 'off'}`;
    const ks = needKeys(o), done = p ? ks.filter(k => p.moved?.[k]).length : 0;
    b.innerHTML = `<div><b>${slotNum(o.id)}.</b> ${esc(o.t.replace('Face — ', '').replace('Perfil direito — ', 'Perfil — '))}<div class="pg">${p ? (done === ks.length ? '✓ marcada' : `${done}/${ks.length} pontos`) : 'sem foto'}</div></div>`;
    const cv = p && renderPhoto(s, o.id, 'plain', { maxW: 120 }); if (cv) b.prepend(cv);
    b.onclick = () => p ? (ED.slot = o.id, ED.view = null, ED.active = null, renderMarcar()) : (go('fotos'), pickFor(o.id));
    el.append(b);
  }
}
function curP() { const s = sess(); return { s, p: s.photos[ED.slot], slot: slotOf(ED.slot), img: imgOf(s, ED.slot) }; }
function sizeCanvas() {
  const cv = $('#cv'); if (!cv) return false;
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, ow = ED.cw, oh = ED.ch;
  if (r.width < 2) return false;
  ED.cw = r.width; ED.ch = r.height; ED.dpr = dpr;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  if (ED.view && ow && (ow !== ED.cw || oh !== ED.ch)) { const v = ED.view; v.x += ow / (2 * v.s) - ED.cw / (2 * v.s); v.y += oh / (2 * v.s) - ED.ch / (2 * v.s); }
  return true;
}
const fitS = p => Math.min(ED.cw / p.W, ED.ch / p.H);
function frame(r) { const s = Math.min(ED.cw / r.w, ED.ch / r.h); return { s, x: r.x + r.w / 2 - ED.cw / (2 * s), y: r.y + r.h / 2 - ED.ch / (2 * s) }; }
function mouthRect(p, slot) {
  if (!slot.face || !p.pts?.C1) return { x: 0, y: 0, w: p.W, h: p.H };
  const a = toDisp(p.pts.C1, p), b = toDisp(p.pts.C2, p), w = Math.max(dist(a, b) * 1.8, p.W * .12), c = mix(a, b, .5);
  return { x: c.x - w / 2, y: c.y - w * .36, w, h: w * .72 };
}
function initialView() {
  const { p, slot } = curP();
  return slot.face ? frame(mouthRect(p, slot)) : frame({ x: 0, y: 0, w: p.W, h: p.H });
}
function setupCanvas() {
  const cv = $('#cv'), stage = $('#stage');
  ro?.disconnect(); ro = new ResizeObserver(() => { if (sizeCanvas()) { if (!ED.view) ED.view = initialView(); draw(); } }); ro.observe(stage);
  if (sizeCanvas()) { if (!ED.view) ED.view = initialView(); draw(); }
  cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove);
  cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !ED.ptr.size) cv.style.cursor = ''; });
  cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(posOf(e), Math.exp(-e.deltaY * .0015)); }, { passive: false });
  cv.addEventListener('dblclick', () => toggleMouth());
  cv.addEventListener('contextmenu', e => e.preventDefault());
}
function draw() {
  const cv = $('#cv'); if (!cv || !ED.slot || !ED.view) return;
  const { s, p, slot, img } = curP(), v = ED.view, d = ED.dpr, ctx = cv.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = PHOTO_BG; ctx.fillRect(0, 0, cv.width, cv.height);
  if (!img) return;
  ctx.setTransform(d * v.s, 0, 0, d * v.s, -v.x * v.s * d, -v.y * v.s * d); ctx.imageSmoothingQuality = 'high';
  drawLeveled(ctx, img, p, slot);
  drawOverlay(ctx, p, slot, s, { lw: 1.6 / v.s, handles: true, r: (coarse ? 10 : 7) / v.s, font: 12 / v.s, vs: v.s, sim: ED.sim, labels: ED.labels,
    aim: ED.g?.type === 'aim' ? ED.g.aim : null, active: ED.active, drag: ED.g?.type === 'drag' ? ED.g.hit : null });
}
const posOf = e => { const r = $('#cv').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
const toImg = q => ({ x: q.x / ED.view.s + ED.view.x, y: q.y / ED.view.s + ED.view.y });
const toScr = d => ({ x: (d.x - ED.view.x) * ED.view.s, y: (d.y - ED.view.y) * ED.view.s });
function zoomAt(q, f) {
  const { p } = curP(), v = ED.view, s2 = clamp(v.s * f, fitS(p) * .6, fitS(p) * 30), ix = q.x / v.s + v.x, iy = q.y / v.s + v.y;
  v.s = s2; v.x = ix - q.x / s2; v.y = iy - q.y / s2; draw();
}
function toggleMouth() {
  const { p, slot } = curP(), m = frame(mouthRect(p, slot)), f = frame({ x: 0, y: 0, w: p.W, h: p.H });
  ED.view = Math.abs(ED.view.s - m.s) < m.s * .05 ? f : m; draw();
}
function hitHandle(q, type) {
  const { p, slot } = curP(), D = dispPts(p, slot), tol = type === 'mouse' ? 11 : 24; let best = null, bd = tol;
  for (const k of visibleKeys(p, slot)) { const sc = toScr(D[k]), d = dist(sc, q); if (d < bd) { bd = d; best = k; } }
  return best;
}
const dispOf = k => { const { p, slot } = curP(); return slot.face ? toDisp(p.pts[k], p) : { ...p.pts[k] }; };
function setDisp(k, d) { const { p, slot } = curP(); p.pts[k] = slot.face ? toOrig(d, p) : { x: d.x, y: d.y }; }
const undoKey = () => `${sess().id}|${ED.slot}`;
function pushUndo(k) { const { p } = curP(), st = ED.undo.get(undoKey()) || []; st.push({ k, pt: p.pts[k] ? { ...p.pts[k] } : null, moved: !!p.moved?.[k], hid: !!p.hid?.[k] }); if (st.length > 200) st.shift(); ED.undo.set(undoKey(), st); }
function undo() {
  const st = ED.undo.get(undoKey()); if (!st?.length) { toast('Nada para anular'); return; }
  const { p } = curP(), u = st.pop(); if (u.pt) p.pts[u.k] = u.pt; if (p.hid?.[u.k] && !u.hid) delete p.hid[u.k]; if (u.hid) p.hid = { ...p.hid, [u.k]: true }; p.moved ||= {}; if (u.moved) p.moved[u.k] = true; else { delete p.moved[u.k]; if (NEED[u.k]) ED.active = u.k; }
  commit();
}
function placeActive(d) {
  const { p, slot } = curP(), k = ED.active; if (!k) return;
  pushUndo(k); setDisp(k, d); p.moved ||= {}; p.moved[k] = true; if (p.hid) delete p.hid[k]; if (p.sugHid) delete p.sugHid[k];
  ED.active = nextUnplaced(p, slot, k); navigator.vibrate?.(8);
  commit();
}
let sideRaf = 0;
function commit(light = false) {
  save(); draw();
  if (!light && ED.slot) learnPts(sess(), ED.slot);
  if (light) { cancelAnimationFrame(sideRaf); sideRaf = requestAnimationFrame(() => renderSide()); return; }
  renderGuide(); renderSide(); renderPlist(); renderSteps();
}
function showLoupe(q) {
  const L = $('#loupe'), cv = $('#cv'); if (!L) return;
  const size = 132, src = size / 3, d = ED.dpr; L.style.display = 'block';
  let top = q.y - size - 30; if (top < 6) top = q.y + 34;
  L.style.left = clamp(q.x - size / 2, 6, ED.cw - size - 6) + 'px'; L.style.top = Math.min(top, ED.ch - size - 6) + 'px';
  const c = L.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, L.width, L.height);
  c.drawImage(cv, (q.x - src / 2) * d, (q.y - src / 2) * d, src * d, src * d, 0, 0, L.width, L.height);
  c.strokeStyle = '#fff'; c.lineWidth = 2; const m = L.width / 2;
  c.beginPath(); c.moveTo(m - 26, m); c.lineTo(m - 7, m); c.moveTo(m + 7, m); c.lineTo(m + 26, m); c.moveTo(m, m - 26); c.lineTo(m, m - 7); c.moveTo(m, m + 7); c.lineTo(m, m + 26); c.stroke();
}
const hideLoupe = () => { const L = $('#loupe'); if (L) L.style.display = 'none'; };
function onDown(e) {
  const cv = $('#cv'); cv.setPointerCapture(e.pointerId); const q = posOf(e); ED.ptr.set(e.pointerId, q);
  if (ED.ptr.size === 2) { const [a, b] = [...ED.ptr.values()]; ED.g = { type: 'pinch', d0: dist(a, b), m0: mix(a, b, .5), v0: { ...ED.view } }; hideLoupe(); draw(); return; }
  if (ED.ptr.size > 2) return;
  const hit = hitHandle(q, e.pointerType);
  ED.g = { type: 'pending', q0: q, hit, v0: { ...ED.view }, pt0: hit ? dispOf(hit) : null, mouse: e.pointerType === 'mouse' };
  if (!ED.g.mouse && ED.active && !hit) { ED.g.type = 'aim'; ED.g.aim = toImg(q); draw(); showLoupe(q); }
}
function onMove(e) {
  const cv = $('#cv'), q = posOf(e);
  if (!ED.ptr.has(e.pointerId)) { if (e.pointerType === 'mouse') cv.style.cursor = hitHandle(q, 'mouse') ? 'grab' : ED.active ? 'crosshair' : 'default'; return; }
  ED.ptr.set(e.pointerId, q); const g = ED.g; if (!g) return;
  if (g.type === 'pinch') {
    if (ED.ptr.size < 2) return;
    const [a, b] = [...ED.ptr.values()], { p } = curP(), m = mix(a, b, .5), s2 = clamp(g.v0.s * dist(a, b) / g.d0, fitS(p) * .6, fitS(p) * 30);
    const ix = g.m0.x / g.v0.s + g.v0.x, iy = g.m0.y / g.v0.s + g.v0.y; ED.view = { s: s2, x: ix - m.x / s2, y: iy - m.y / s2 }; draw(); return;
  }
  if (g.type === 'pending' && dist(q, g.q0) > 6) { g.type = g.hit ? 'drag' : 'pan'; if (g.hit) pushUndo(g.hit); if (g.mouse) cv.style.cursor = g.hit ? 'grabbing' : 'move'; }
  if (g.type === 'drag') {
    const d = { x: g.pt0.x + (q.x - g.q0.x) / ED.view.s, y: g.pt0.y + (q.y - g.q0.y) / ED.view.s };
    setDisp(g.hit, d); draw(); if (!g.mouse) showLoupe(toScr(d)); commit(true);
  } else if (g.type === 'pan') {
    ED.view.x = g.v0.x - (q.x - g.q0.x) / ED.view.s; ED.view.y = g.v0.y - (q.y - g.q0.y) / ED.view.s; draw();
  } else if (g.type === 'aim') { g.aim = toImg(q); draw(); showLoupe(q); }
}
function onUp(e) {
  const g = ED.g; ED.ptr.delete(e.pointerId);
  if (!g) return;
  if (g.type === 'pinch') { if (!ED.ptr.size) ED.g = null; return; }
  ED.g = null; hideLoupe();
  if (g.type === 'drag') { const { p } = curP(); if (NEED[g.hit]) { p.moved ||= {}; p.moved[g.hit] = true; if (ED.active === g.hit) ED.active = nextUnplaced(p, slotOf(ED.slot), g.hit); } commit(); }
  else if (g.type === 'aim' && e.type === 'pointerup') placeActive(g.aim);
  else if (g.type === 'pending' && ED.active) placeActive(toImg(g.q0));
  else draw();
}
const riSel = p => { const t = p.riTooth || '11'; return `<div class="risel"><span class="small muted">O bordo marcado é do</span><div class="seg">${['11', '21'].map(v => `<button data-rit="${v}" class="${t === v ? 'on' : ''}" aria-pressed="${t === v}">${v}</button>`).join('')}</div></div>`; };
function renderGuide() {
  const g = $('#guide'); if (!g) return;
  const { s, p, slot } = curP(), ks = needKeys(slot), st = ED.undo.get(undoKey());
  $('#scalechip').textContent = (() => { const sc = mmpxOf(p, slot, s); return sc ? `Escala ${sc.cal ? 'calibrada' : 'estimada ≈'}` : 'Sem escala'; })();
  if (slot.profile && p.sug && !ED.active && !groupOk(p, 'prof')) {
    g.innerHTML = `${profileSvg('SN')}<div class="gt"><div class="gc"><span class="dot" style="background:${GROUPS.prof.col}">F</span>Perfil · pontos sugeridos</div>
      <b>Verifique os pontos e confirme</b><div class="small muted">A app colocou os pontos pelo contorno do perfil. Arraste algum que não esteja certo e toque em «Confirmar pontos».</div></div>
      <div class="gb"><button data-ed="undo" ${st?.length ? '' : 'disabled'}>↶ Anular</button><button class="primary" data-ed="profOk">Confirmar pontos</button></div>`;
    return;
  }
  if (!ED.active && sugPending(p, slot)) {
    const ks2 = needKeys(slot).filter(kk => p.sugD[kk] && !p.moved?.[kk]), hidTxt = ks2.filter(kk => p.sugHid?.[kk]).map(kk => kk === 'RI' ? 'bordo incisal não visível' : 'zénite coberto pelo lábio');
    g.innerHTML = `<div class="gt"><div class="gc"><span class="dot" style="background:#ff4f12">✦</span>Pontos sugeridos pela app</div>
      <b>Verifique os ${ks2.length} pontos sugeridos e confirme</b><div class="small muted">Arraste os que não estiverem certos (ficam logo confirmados) ou toque num ponto da lista para o colocar de novo.${hidTxt.length ? ` A app sugere: ${hidTxt.join(' e ')}.` : ''} As suas correções ensinam a app a sugerir melhor.</div></div>
      <div class="gb"><button data-ed="undo" ${st?.length ? '' : 'disabled'}>↶ Anular</button><button data-ed="sugRedo">Sugerir de novo</button><button class="primary" data-ed="sugOk">Confirmar pontos</button></div>`;
    return;
  }
  if (ED.active) {
    const n = NEED[ED.active], G = GROUPS[n.g];
    g.innerHTML = `<div class="gn">${String(ks.indexOf(ED.active) + 1).padStart(2, '0')}<small>/${String(ks.length).padStart(2, '0')}</small></div>${diagram(ED.active)}<div class="gt"><div class="gc"><span class="dot" style="background:${G.col}">${G.letter}</span>${G.t} · ponto ${ks.indexOf(ED.active) + 1} de ${ks.length}</div>
      <b>${esc(n.name)}</b><div class="small muted">${esc(n.ins)} ${coarse ? 'Deslize o dedo para afinar com a lupa e solte para colocar.' :'Clique para colocar; arraste um ponto para o ajustar; roda do rato para zoom.'}</div></div>
      ${ED.active === 'RI' ? riSel(p) : ''}<div class="gb"><button data-ed="undo" ${st?.length ? '' : 'disabled'}>↶ Anular</button>${ED.active === 'SZ' ? '<button data-ed="hideZ">Zénite não visível</button>' : ED.active === 'RI' ? '<button data-ed="hideI">Bordo não visível</button>' : '<button data-ed="skip">Saltar ›</button>'}</div>`;
  } else {
    const nx = markSlots().find(o => o.id !== ED.slot && s.photos[o.id] && needKeys(o).some(k => !s.photos[o.id].moved?.[k]));
    g.innerHTML = `<div class="gt"><b>✓ Todos os pontos desta foto estão marcados</b><div class="small muted">Pode ajustar qualquer ponto arrastando-o${coarse ? '' : ' (Ctrl+Z anula)'}. Para voltar a colocar um ponto, escolha-o na lista.</div></div>
      <div class="gb"><button data-ed="undo" ${st?.length ? '' : 'disabled'}>↶ Anular</button>${nx ? `<button class="primary" data-mark="${nx.id}">Foto ${slotNum(nx.id)} ›</button>` : '<button class="primary" data-go="proposta">Ver proposta ›</button>'}</div>`;
  }
}
function renderSide() {
  const el = $('#side'); if (!el || !ED.slot) return;
  const { s, p, slot } = curP(), sc = mmpxOf(p, slot, s), rows = findings(s).filter(r => r.src === ED.slot && !r.todo);
  const groupsHtml = slot.groups.map(g => { const G = GROUPS[g];
    return `<div class="gh"><span class="dot" style="background:${G.col}">${G.letter}</span>${G.t}</div><div class="plst">${G.need.map(([k, lbl]) =>
      `<button class="pbtn ${p.moved?.[k] ? 'done' : ''} ${ED.active === k ? 'act' : ''}" data-key="${k}">${p.hid?.[k] ? '⌀' : p.moved?.[k] ? '✓' : p.sugD?.[k] ? '✦' : '○'} ${esc(k === 'RI' ? `bordo ${p.riTooth || '11'}` : lbl)}${p.hid?.[k] ? (k === 'RI' ? ' (não visível)' : ' (coberto)') : p.sugD?.[k] && !p.moved?.[k] ? (p.sugHid?.[k] ? ' (sugerido: não visível)' : ' (sugerido)') : ''}</button>`).join('')}</div>`; }).join('');
  const ks = needKeys(slot), done = ks.filter(k => p.moved?.[k]).length;
  el.innerHTML = `<div class="card"><h2>Pontos <small>${done}/${ks.length} · toque num ponto para o (re)colocar</small></h2>${groupsHtml}${slot.groups.includes('rest') ? riSel(p) : ''}</div>

    <div class="card"><h2>Medições desta foto</h2>${rows.length ? `<table class="mini">${rows.map(r => { const st = statusOf(r);
      return `<tr><td style="width:26px"><span class="st ${st}" title="${ST_LBL[st]}">${ICON[st]}</span></td><td><b>${esc(r.crit)}</b><br><span class="muted">${esc(r.measured)}</span>${r.prop ? `<br><span style="color:var(--accent-t)">${esc(cap(r.prop))}</span>` : ''}</td></tr>`; }).join('')}</table>`
      : '<p class="small muted" style="margin:0">Aparecem quando os pontos de um grupo estiverem todos colocados.</p>'}</div>
    <div class="card"><h2>Ajustes</h2>
      ${slot.profile ? '<button data-ed="profAuto" style="margin:0 0 12px">Sugerir pontos automaticamente</button>' : slot.face && slot.groups ? '<button data-ed="sugRedo" style="margin:0 0 12px">Sugerir pontos automaticamente</button>' : ''}
      ${slot.face ? `<label class="fld"><span>Nivelamento pela bipupilar: ${fmt((p.rot || 0) * 180 / Math.PI)}°${p.det === 'ok' ? ' (automático)' : ''}</span><input type="range" min="-15" max="15" step="0.1" value="${((p.rot || 0) * 180 / Math.PI).toFixed(1)}" data-rot></label>
        <button data-ed="redetect" style="margin:6px 0 12px">Repor deteção automática</button>` : ''}
      <div class="small"><b>Escala:</b> ${sc ? esc(cap(sc.how)) + (sc.cal ? '' : ' — valores em mm aproximados') : 'sem escala nesta foto'}</div>
      <label class="chk small"><input type="checkbox" data-cal ${p.calOn ? 'checked' : ''}> Calibrar com uma medida conhecida (ex.: largura do 11)</label>
      ${p.calOn ? `<label class="fld"><span>Distância entre os pontos amarelos ↔ (mm)</span><input type="number" inputmode="decimal" step="0.1" data-calmm value="${p.calMm}"></label>` : ''}</div>`;
  $('[data-rot]', el)?.addEventListener('input', e => { p.rot = parseFloat(e.target.value) * Math.PI / 180; draw(); save(); });
  $('[data-rot]', el)?.addEventListener('change', () => renderSide());
  $('[data-cal]', el).onchange = e => {
    p.calOn = e.target.checked;
    if (p.calOn) { const c = toImg({ x: ED.cw / 2, y: ED.ch / 2 }), w = 60 / ED.view.s; setDisp('S1', { x: c.x - w, y: c.y }); setDisp('S2', { x: c.x + w, y: c.y }); toast('Arraste os pontos amarelos ↔ para os extremos da medida conhecida'); }
    commit();
  };
  $('[data-calmm]', el)?.addEventListener('input', e => { p.calMm = parseNum(e.target.value) || 0; save(); renderGuide(); });
}
function editorAction(a) {
  const { p, slot } = curP();
  if (a === 'zin') zoomAt({ x: ED.cw / 2, y: ED.ch / 2 }, 1.4);
  else if (a === 'zout') zoomAt({ x: ED.cw / 2, y: ED.ch / 2 }, 1 / 1.4);
  else if (a === 'fit') { ED.view = frame({ x: 0, y: 0, w: p.W, h: p.H }); draw(); }
  else if (a === 'mouth') { ED.view = frame(mouthRect(p, slot)); draw(); }
  else if (a === 'undo') undo();
  else if (a === 'skip') { ED.active = nextUnplaced(p, slot, ED.active); renderGuide(); renderSide(); }
  else if (a === 'profOk') { p.moved ||= {}; for (const [k] of GROUPS.prof.need) p.moved[k] = true; ED.active = null; commit(); toast('Pontos do perfil confirmados', 'ok'); }
  else if (a === 'profAuto') {
    if (suggestProfile(p, imgOf(sess(), ED.slot), true)) { ED.active = null; commit(); toast('Pontos sugeridos de novo pelo contorno — verifique e confirme'); }
    else toast('Não foi possível ler o contorno do perfil nesta foto — marque os pontos à mão', 'bad');
  }
  else if (a === 'sugOk') {
    p.moved ||= {}; const ks2 = needKeys(slot).filter(kk => p.sugD?.[kk] && !p.moved[kk]);
    for (const kk of ks2) { p.moved[kk] = true; if (p.sugHid?.[kk]) { p.hid = { ...p.hid, [kk]: true }; if (kk === 'SZ' && p.pts.SL) p.pts.SZ = { ...p.pts.SL }; if (kk === 'RI' && p.pts.RL) p.pts.RI = { ...p.pts.RL }; } }
    ED.active = null; commit(); toast('Pontos confirmados', 'ok');
  }
  else if (a === 'sugRedo') {
    if (suggestDental(p, slot, imgOf(sess(), ED.slot), true)) { ED.active = null; commit(); toast('Pontos sugeridos de novo — verifique e confirme'); }
    else toast('Não foi possível sugerir os pontos nesta foto — marque-os à mão', 'bad');
  }
  else if (a === 'hideI') {
    pushUndo('RI'); p.hid = { ...p.hid, RI: true }; p.moved ||= {}; p.moved.RI = true;
    if (p.pts.RL) p.pts.RI = { ...p.pts.RL };
    ED.active = nextUnplaced(p, slot, 'RI'); commit();
    toast('Bordo incisal marcado como não visível em repouso (tapado pelo lábio)');
  }
  else if (a === 'hideZ') {
    pushUndo('SZ'); p.hid = { ...p.hid, SZ: true }; p.moved ||= {}; p.moved.SZ = true;
    if (p.pts.SL) p.pts.SZ = { ...p.pts.SL };
    ED.active = nextUnplaced(p, slot, 'SZ'); commit();
    toast('Zénite marcado como coberto pelo lábio. Confirme que o ponto do lábio superior (S) está na linha do lábio sobre o 11.');
  }
  else if (a === 'sim') { ED.sim = !ED.sim; $('[data-ed=sim]')?.classList.toggle('on', ED.sim); draw(); }
  else if (a === 'lbl') { ED.labels = !ED.labels; $('[data-ed=lbl]')?.classList.toggle('on', ED.labels); draw(); }
  else if (a === 'redetect') {
    const A = analyze(imgOf(sess(), ED.slot), p.W, p.H);
    if (A) { setupFace(p, A); toast('Deteção automática reposta (os pontos marcados mantêm-se)', 'ok'); } else toast('Face não detetada nesta foto', 'bad');
    commit();
  }
}

// ================= passo 4: proposta =================
// Cartão do desenho do sorriso (opcional): ligar, ajustar e ver antes/depois
// Editor dos dentes do desenho: tocar num dente para o escolher; arrastar o meio move-o, o bordo muda o comprimento e o
// lado distal a largura. «Simétrico» aplica o mesmo ao homólogo (espelhado). Os ajustes ficam em mm (s.dsd.t).
const HOMO = t => (t[0] === '1' ? '2' : '1') + t[1];
function dsdEditor(box, bar, s, done) {
  const d = dsdOf(s); d.t ||= {}; let sel = PV.dsdSel || null, sym = PV.dsdSym ?? true;
  const p = s.photos.sorA, c = renderPhoto(s, 'sorA', 'dsd', { maxW: 1800, sel }); box.innerHTML = ''; box.classList.remove('zoomed'); box.append(c); box.onclick = null; box.onpointerdown = box.onpointermove = box.onpointerup = null;
  c.style.touchAction = 'none'; c.style.cursor = 'pointer';
  const redraw = () => { const n = renderPhoto(s, 'sorA', 'dsd', { maxW: 1800, sel }); c.getContext('2d').drawImage(n, 0, 0); };
  const toImg = e => { const r = c.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * p.W, y: (e.clientY - r.top) / r.height * p.H }; };
  const ui = () => { bar.innerHTML = `<div class="seg"><span class="small" style="padding:0 8px">${sel ? `Dente <b>${sel}</b> · arraste o meio para mover, o bordo para o comprimento, o lado distal para a largura` : 'Toque num dente para o ajustar'}</span></div>
      <div class="seg"><label class="chk" style="padding:0 10px"><input type="checkbox" data-sym ${sym ? 'checked' : ''}> Simétrico</label>${sel ? '<button data-rt>Repor dente</button>' : ''}<button data-ra>Repor todos</button><button class="primary" data-ok>Concluir</button></div>`;
    $('[data-sym]', bar).onchange = e => { sym = PV.dsdSym = e.target.checked; };
    $('[data-rt]', bar)?.addEventListener('click', () => { delete d.t[sel]; if (sym) delete d.t[HOMO(sel)]; save(); redraw(); });
    $('[data-ra]', bar).onclick = () => { d.t = {}; save(); redraw(); };
    $('[data-ok]', bar).onclick = () => { PV.dsdEdit = false; PV.dsdSel = null; save(); renderPView(); renderDsdCard(); updateConsValues(); done(); };
  };
  let drag = null, raf = 0;
  c.onpointerdown = e => {
    const q = toImg(e), M = dsdModel(s), sc = M.sc.mm, hit = M.teeth.find(T => q.x >= Math.min(T.x0, T.x1) && q.x <= Math.max(T.x0, T.x1) && q.y >= T.yM - (T.yE - T.yM) * .1 && q.y <= T.yE + (T.yE - T.yM) * .15);
    if (!hit) { sel = PV.dsdSel = null; ui(); redraw(); return; }
    sel = PV.dsdSel = hit.t; const h = hit.yE - hit.yM, w = Math.abs(hit.x1 - hit.x0), distal = hit.side * (q.x - (hit.x0 + hit.x1) / 2) > w * .3;
    const kind = q.y > hit.yE - h * .18 ? 'h' : distal ? 'w' : 'm';
    drag = { q, sc, side: hit.side, kind, a0: { ...(d.t[sel] || {}) } }; c.setPointerCapture(e.pointerId); ui(); redraw();
  };
  c.onpointermove = e => {
    if (!drag) { if (sel) { const q = toImg(e), M = dsdModel(s), T = M.teeth.find(x => x.t === sel); if (T) { const h = T.yE - T.yM, w = Math.abs(T.x1 - T.x0); c.style.cursor = q.y > T.yE - h * .18 && q.y < T.yE + h * .15 ? 'ns-resize' : T.side * (q.x - (T.x0 + T.x1) / 2) > w * .3 ? 'ew-resize' : 'move'; } } return; }
    const q = toImg(e), dxmm = (q.x - drag.q.x) * drag.sc * drag.side, dymm = (q.y - drag.q.y) * drag.sc, a = { ...drag.a0 };
    if (drag.kind === 'm') { a.dx = (a.dx || 0) + dxmm; a.dy = (a.dy || 0) + dymm; } else if (drag.kind === 'h') a.dh = (a.dh || 0) + dymm; else a.dw = (a.dw || 0) + dxmm;
    for (const k of ['dx', 'dy', 'dh', 'dw']) if (a[k] != null) a[k] = Math.round(a[k] * 10) / 10;
    d.t[sel] = a; if (sym) d.t[HOMO(sel)] = { ...a };
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; redraw(); });
  };
  c.onpointerup = () => { if (drag) { drag = null; save(); } };
  ui();
}
function renderDsdCard() {
  const el = $('#dsdCard'); if (!el) return;
  const s = sess(), d = dsdOf(s), M = d.on ? dsdModel(s) : null, f = v => String(+(+v).toFixed(2)).replace('.', ',');
  const why = !s.photos.sorA ? 'Falta a foto 3 (sorriso máximo).' : !groupOk(s.photos.sorA, 'smile') ? 'Marque o bordo e o zénite do 11 na foto 3.' : !M ? 'Falta a escala ou as comissuras na foto 3.' : '';
  const sl = (k, l, min, max, st, v, unit) => `<label class="fld dsl"><span>${l} <b>${f(v)}${unit}</b></span><input type="range" min="${min}" max="${max}" step="${st}" value="${v}" data-dsd="${k}"></label>`;
  el.innerHTML = `<h2>Desenho do sorriso <small>opcional · simulação 2D sobre a foto 3</small></h2>
    <label class="chk"><input type="checkbox" data-dsdon ${d.on ? 'checked' : ''}> Criar a pré-visualização da arcada superior (16 a 26) a partir da proposta</label>
    ${d.on ? (why ? `<p class="small warn-t">${why}</p>` : `<p class="small muted" style="margin:6px 0 10px">Centrais pelo bordo (repouso) e pela margem (sorriso); laterais e caninos pelas relações padrão; larguras aparentes em proporção constante; últimos dentes até ao corredor bucal pretendido. Ajuste abaixo; a proposta não muda.</p>
      <div class="grid dsdgrid">${sl('len', 'Comprimento dos centrais', -2, 2, .25, d.len, ' mm')}${sl('wid', 'Largura dos centrais', -1, 1, .25, d.wid, ' mm')}
        ${sl('ratio', 'Lateral/central (proporção)', .6, .8, .01, M.r, '')}${sl('arch', 'Largura do arco (por lado)', -3, 3, .25, d.arch, ' mm')}
        ${d.real ? sl('lum', 'Brilho (mais escuro ↔ mais claro)', -1, 1, .05, d.lum || 0, '') + sl('warm', 'Tom (mais frio ↔ mais quente)', -1, 1, .05, d.warm || 0, '') : ''}</div>
      <div class="row wr" style="margin-top:8px"><div class="seg" role="group" aria-label="Aspeto"><button data-dsdmode="1" class="${d.real ? 'on' : ''}">Realista</button><button data-dsdmode="0" class="${d.real ? '' : 'on'}">Contornos</button></div>${d.real ? `<span class="small muted">cor ${esc(String(s.cor || 'A2'))} (campo «Cor»)</span>` : `<label class="chk"><input type="checkbox" data-dsdfill ${d.fill ? 'checked' : ''}> Preencher os dentes</label>`}</div>
      ${ARCS.length ? `<div class="famrow"><span class="small muted">Dentes:</span>${ARCS.map((a, i) => `<button class="fam arc${arcOf(d)?.id === a.id ? ' on' : ''}" data-arc="${a.id}" title="Arcada real ${i + 1}: fotografia de uma arcada completa"><img src="${a.url}" alt=""><span>Arcada ${i + 1}</span></button>`).join('')}<button class="fam arc${arcOf(d) ? '' : ' on'}" data-arc="x" title="Monta o sorriso com dentes soltos da biblioteca"><span style="padding:12px 6px">Dente a dente</span></button></div>` : ''}
      ${arcOf(d) ? '' : tlib() ? (true ? `<div class="famrow"><span class="small muted">Forma:</span>${Object.entries(tlib()).map(([F, e]) => `<button class="fam${(d.fam || Object.keys(tlib())[0]) === F ? ' on' : ''}" data-fam="${F}" title="Família ${F}"><img src="${e.c?.tex || ''}" alt=""><span>${F}</span></button>`).join('')}</div>` : '')
        : `<p class="small muted" style="margin:6px 0 0">A carregar a biblioteca de dentes…</p>`}
      ${d.real && !arcOf(d) ? `<p class="small muted" style="margin:6px 0 0"><label class="linkb">+ Acrescentar formas (ficheiro de biblioteca)<input type="file" accept=".json,application/json" data-tlibin hidden></label></p>` : ''}
      <div class="row wr" style="margin-top:8px"><button data-dsdreset>Repor</button><span class="sp"></span><button data-dsdedit>✎ Ajustar dentes à mão</button><button class="primary" data-dsdview>Ver antes / depois</button></div>
      ${(A => A.lines.length || A.txt.length ? `<div class="adjbox"><div class="small"><b>Ajustes ao desenho</b> <span class="muted">· passam para a proposta escrita</span></div><ul>${A.lines.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${A.txt.length ? `<div class="small" style="margin-top:8px"><b>Do texto da proposta</b> <span class="muted">· aplicado ao desenho</span></div><ul>${A.txt.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${A.warns.length ? `<div class="small adjw"><b>⚠ Revisão pelos critérios</b></div><ul class="adjw">${A.warns.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : `<div class="small adjok">✓ Revisão: dentro dos valores de referência.</div>`}</div>` : '')(dsdAdj(s))}
      <p class="small muted" style="margin:8px 0 0">Central: ${f(M.W1.toFixed(1))} × ${f(M.L1.toFixed(1))} mm (${Math.round(M.W1 / M.L1 * 100)}%). É uma simulação para comunicar a ideia — não substitui o enceramento nem a prova.</p>`) : ''}`;
  $('[data-dsdon]', el).onchange = e => { d.on = e.target.checked; if (d.on && d.real == null) d.real = true; save(); if (d.on) { PV.slot = 'sorA'; PV.mode = 'dsd'; PV.ini = false; } else if (PV.mode === 'dsd') PV.mode = 'lines'; renderDsdCard(); renderPView(); };
  for (const i of $$('[data-dsd]', el)) { i.oninput = () => { d[i.dataset.dsd] = +i.value; $('b', i.parentNode).textContent = f(i.value) + (['ratio', 'lum', 'warm'].includes(i.dataset.dsd) ? '' : ' mm'); PV.slot = 'sorA'; PV.mode = 'dsd'; renderPView(); }; i.onchange = () => { save(); renderDsdCard(); updateConsValues(); }; }
  $('[data-dsdfill]', el)?.addEventListener('change', e => { d.fill = e.target.checked; save(); renderPView(); });
  $('[data-dsdreset]', el)?.addEventListener('click', () => { Object.assign(d, { len: 0, wid: 0, ratio: null, arch: 0, lum: 0, warm: 0, t: {} }); save(); renderDsdCard(); renderPView(); updateConsValues(); });
  for (const b of $$('[data-dsdmode]', el)) b.onclick = () => { d.real = b.dataset.dsdmode === '1'; save(); renderDsdCard(); renderPView(); };
  for (const b of $$('[data-arc]', el)) b.onclick = () => { d.arc = b.dataset.arc; save(); renderDsdCard(); renderPView(); };
  for (const b of $$('[data-fam]', el)) b.onclick = () => { d.fam = b.dataset.fam; save(); renderDsdCard(); renderPView(); };
  $('[data-tlibin]', el)?.addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; try { const j = JSON.parse(await f.text()), L = j.familias || j; if (!Object.values(L).some(v => v?.c?.tex)) throw 0; const mine = { ...(S.settings.tlib || {}) }; for (const [k, v] of Object.entries(L)) mine[TLIB_BUILTIN?.[k] ? k + '2' : k] = v; S.settings.tlib = mine; saveSettings(); toast(`Acrescentadas ${Object.keys(L).length} formas`, 'ok'); renderDsdCard(); } catch { toast('Ficheiro de biblioteca inválido', 'bad'); } });
  $('[data-dsdedit]', el)?.addEventListener('click', () => { PV.slot = 'sorA'; PV.mode = 'dsd'; PV.ini = false; PV.dsdEdit = true; pvFull(findings(s)); });
  $('[data-dsdview]', el)?.addEventListener('click', () => { PV.slot = 'sorA'; PV.mode = 'dsd'; PV.ini = false; pvFull(findings(s)); });
}
function renderProposta() {
  if (tlib() && !tlibLoaded()) tlibReady().then(() => { if (S.step === 'proposta' && sess().dsd?.real) renderPView(); });
  const s = sess(), el = $('[data-step=proposta]'), f = s.func;
  el.innerHTML = `<div class="pwrap"><aside class="pview" id="pview" aria-label="Fotos do caso"></aside><div class="pcol"><div id="learnTips"></div><div class="sumchips" id="sumchips"></div><div class="card dsdc" id="dsdCard"></div><div class="fcards" id="fcards"></div></div></div>
    <div class="card"><h2>Funcional <small>não medido em fotografia</small></h2><div class="grid">
      <label class="fld"><span>Esquema oclusal</span><select data-func="esquema"><option value="">—</option>${ESQUEMAS.map(x => `<option>${esc(x)}</option>`).join('')}</select></label>
      <label class="fld"><span>Guia anterior</span><input type="text" data-func="guia" value="${esc(f.guia || '')}" placeholder="ex.: manter guia atual"></label>
      <label class="chk"><input type="checkbox" data-func="brux" ${f.brux ? 'checked' : ''}> <span>Paciente bruxómano <small class="muted">(opcional)</small></span></label>
      <div class="grid brux" id="bruxVals" ${f.brux ? '' : 'hidden'}>
      <label class="fld"><span>Inclinação condilar (°) <small class="muted">predefinido ${BRUX_DEF.incl}°</small></span><input type="number" inputmode="decimal" data-func="incl" value="${esc(f.incl || '')}"></label>
      <label class="fld"><span>Ângulo de Bennett (°) <small class="muted">predefinido ${BRUX_DEF.bennett}°</small></span><input type="number" inputmode="decimal" data-func="bennett" value="${esc(f.bennett || '')}"></label></div></div></div>
    <div class="card"><h2>Considerações para o técnico <small>preenchidas a partir da proposta; pode editar</small></h2><div class="cons" id="consForm"></div></div>
    <details class="card"><summary>Limiares usados nas propostas</summary><div class="grid" id="rulesF"></div>
      <p class="small muted">Por defeito são os critérios clínicos definidos para a ProsthoPlan, mais exigentes do que os limiares de perceção publicados (indicados em cada critério); 0 significa tolerância zero. Pode ajustá-los. A proposta é um apoio à decisão e deve ser sempre validada clinicamente.</p>
      <button data-act="resetRules">Repor valores por defeito</button></details>
    <details class="card"><summary>O que a app aprendeu consigo</summary><div id="learnF"></div></details>
    <div class="next"><button data-go="marcar">‹ Marcação</button><button class="primary" data-go="exportar">Continuar para exportar ›</button></div>`;
  $('[data-func=esquema]', el).value = f.esquema || '';
  for (const inp of $$('[data-func]', el)) inp.addEventListener(inp.type === 'checkbox' ? 'change' : 'input', () => {
    f[inp.dataset.func] = inp.type === 'checkbox' ? inp.checked : inp.value;
    if (inp.dataset.func === 'brux') { // ao assinalar, preencher os valores predefinidos (que o utilizador pode alterar)
      if (f.brux) for (const k of ['incl', 'bennett']) if (parseNum(f[k]) == null) { f[k] = BRUX_DEF[k]; $(`[data-func=${k}]`, el).value = BRUX_DEF[k]; }
      $('#bruxVals').hidden = !f.brux;
    }
    save();
  });
  $('#rulesF').innerHTML = Object.entries(RULES).map(([k, [, l]]) => `<label class="fld"><span>${esc(l)}</span><input type="number" inputmode="decimal" step="0.5" data-rule="${k}" value="${rule(k)}"></label>`).join('');
  for (const inp of $$('[data-rule]', el)) inp.addEventListener('input', () => { S.settings.rules[inp.dataset.rule] = inp.value; saveSettings(); refreshProposta(); });
  renderConsForm(); refreshProposta(); renderLearnPanel(); renderDsdCard();
}
// Painel de fotos no passo Proposta: ver a foto do critério enquanto se valida ou edita a proposta.
// Modos: sem linhas, linhas e pontos marcados, simulação da posição pretendida (quando existe). Toque na foto para ampliar.
const PV = { slot: null, key: null, mode: 'lines', zoom: 1, hide: false, ini: null }; // ini: null = automático (ligado quando há fotos iniciais)
function pvSlots(s, rows) {
  const used = new Set((rows || []).map(r => r.src).filter(Boolean));
  const all = SLOTS.map(o => o.id).concat(extraIds(s)).filter(id => s.photos[id] && imgOf(s, id));
  return all.filter(id => used.has(id)).concat(all.filter(id => !used.has(id)));
}
const PV_SHORT = { rep: 'Boca fechada', entre: 'Repouso', sorA: 'Sorriso máximo', afast: 'Afastadores', cuRep: 'Close-up repouso', cuSor: 'Close-up sorriso', ioF: 'Intraoral frontal', ioE: 'Intraoral esq.', ioD: 'Intraoral dir.', pRep: 'Perfil repouso', pSorD: 'Perfil sorriso dir.', pSorE: 'Perfil sorriso esq.' };
const shortT = id => isExtra(id) ? 'Adicional' : PV_SHORT[id] || slotOf(id).t;
function renderPView(rows) {
  const el = $('#pview'); if (!el) return;
  const s = sess(); rows ||= findings(s);
  const ids = pvSlots(s, rows);
  if (!ids.length) { el.innerHTML = '<div class="pv-empty small muted">Sem fotos neste caso.</div>'; return; }
  if (!PV.slot || !ids.includes(PV.slot)) { const first = rows.find(r => statusOf(r) === 'bad' && r.src && ids.includes(r.src)); PV.slot = first?.src || ids[0]; PV.zoom = 1; }
  const id = PV.slot, p = s.photos[id], slot = slotOf(id), canLines = !!(slot.lines && p.pts), canSim = canLines && hasSim(p, slot, s), canD = id === 'sorA' && canDsd(s);
  if (PV.mode === 'sim' && !canSim) PV.mode = 'lines';
  const mode = PV.mode === 'dsd' ? (canD ? 'dsd' : 'lines') : canLines ? PV.mode : 'plain', crit = PV.key && rows.find(r => r.key === PV.key && r.src === id);
  el.classList.toggle('min', PV.hide);
  const I = iniFor(s), nPairs = I ? ids.filter(x => iniPhoto(s, x)).length : 0, cmpOn = !!(I && nPairs && (PV.ini ?? true)), hasIni = !!iniPhoto(s, id);
  el.innerHTML = `<div class="pv-h"><b>Fotos</b>${crit ? `<span class="small muted">· ${esc(crit.crit)}</span>` : ''}
    ${nPairs ? `<div class="seg pv-cmpseg" role="group" aria-label="Comparação com as fotos iniciais"><button data-pvc="0" class="${cmpOn ? '' : 'on'}" aria-pressed="${!cmpOn}">Planeamento</button><button data-pvc="1" class="${cmpOn ? 'on' : ''}" aria-pressed="${cmpOn}">⇆ Inicial vs planeamento</button></div>` : ''}
    <button class="ghost pv-tg" data-pva="hide" aria-expanded="${!PV.hide}">${PV.hide ? 'Mostrar' : 'Ocultar'}</button></div>
    <div class="pv-body"${PV.hide ? ' hidden' : ''}>
    <div class="pv-tabs" role="tablist">${ids.map(x => `<button role="tab" aria-selected="${x === id}" class="${x === id ? 'on' : ''}${cmpOn && iniPhoto(s, x) ? ' has-ini' : ''}" data-pvs="${x}" title="${esc(slotOf(x).t)}${iniPhoto(s, x) ? ' — tem foto inicial' : ''}"><span>${slotNum(x)}</span>${esc(shortT(x))}</button>`).join('')}</div>
    ${cmpOn && !hasIni ? '<div class="small muted pv-noini">Sem foto inicial deste enquadramento — a mostrar só a do planeamento. As fotos com inicial estão assinaladas com ⇆.</div>' : ''}
    <div class="pv-stage"><div class="pv-img" id="pvImg" title="Toque para ampliar"></div>
    <div class="pv-f">${canLines ? `<div class="seg" role="group" aria-label="Ver">${[['plain', 'Sem linhas'], ['lines', 'Marcações'], ...(canSim ? [['sim', 'Simulação']] : []), ...(canD ? [['dsd', 'Desenho']] : [])].map(([v, l]) => `<button data-pvm="${v}" class="${mode === v ? 'on' : ''}" aria-pressed="${mode === v}">${l}</button>`).join('')}</div>` : '<span class="small muted">Foto sem marcações</span>'}
      <span class="sp"></span>${slot.groups ? `<button class="ghost" data-mark="${id}">Ajustar pontos</button>` : ''}<button class="ghost" data-pva="full">Ampliar</button></div></div></div>`;
  if (!PV.hide) { const c = (cmpOn && cmpCanvas(s, id, mode, { maxW: 1400 })) || renderPhoto(s, id, mode, { maxW: 1800 }); if (c) mountZoom($('#pvImg'), c); }
  for (const b of $$('[data-pvc]', el)) b.onclick = () => { PV.ini = b.dataset.pvc === '1'; renderPView(); };
  const tabs = $('.pv-tabs', el), on = $('.pv-tabs .on', el); if (tabs && on) requestAnimationFrame(() => { tabs.scrollLeft = on.getBoundingClientRect().left - tabs.getBoundingClientRect().left + tabs.scrollLeft - 8; });
  for (const b of $$('[data-pvs]', el)) b.onclick = () => { PV.slot = b.dataset.pvs; PV.key = null; PV.zoom = 1; for (const o of $$('#fcards .fc')) o.classList.remove('sel'); renderPView(); };
  for (const b of $$('[data-pvm]', el)) b.onclick = () => { PV.mode = b.dataset.pvm; renderPView(); };
  $('[data-pva=hide]', el).onclick = () => { PV.hide = !PV.hide; renderPView(); };
  $('[data-pva=full]', el)?.addEventListener('click', () => pvFull(rows));
}
// Vista ampliada: alternar entre fotos com os separadores, as setas ‹ › ou as teclas ← →
function pvFull(rows) {
  const s = sess(), ids = pvSlots(s, rows);
  openDlg(`<div class="pv-dlg"><div class="pv-top"><b id="pvT"></b><div class="pv-tabs" role="tablist" id="pvTabs"></div><button class="ghost" data-x aria-label="Fechar">✕</button></div>
    <div class="pv-full"><button class="pv-nav prev" data-pvn="-1" aria-label="Foto anterior">‹</button><div class="pv-img big" id="pvBig" title="Toque para ampliar ou reduzir; ampliada, arraste para percorrer. Setas ← → mudam de foto."></div><button class="pv-nav next" data-pvn="1" aria-label="Foto seguinte">›</button>
    <div class="pv-fm" id="pvFm"></div></div></div>`, 'full');
  const show = id => {
    PV.slot = id; const p = s.photos[id], slot = slotOf(id), canLines = !!(slot.lines && p.pts), canSim = canLines && hasSim(p, slot, s);
    const canD = id === 'sorA' && canDsd(s), mode = PV.mode === 'dsd' ? (canD ? 'dsd' : 'lines') : !canLines ? 'plain' : PV.mode === 'sim' && !canSim ? 'lines' : PV.mode;
    $('#pvT', dlg).textContent = `${slotNum(id)}. ${slot.t}`;
    $('#pvTabs', dlg).innerHTML = ids.map(x => `<button role="tab" aria-selected="${x === id}" class="${x === id ? 'on' : ''}" data-pvs="${x}" title="${esc(slotOf(x).t)}"><span>${slotNum(x)}</span>${esc(shortT(x))}</button>`).join('');
    const hasIni = !!iniPhoto(s, id);
    $('#pvFm', dlg).innerHTML = `${canLines ? `<div class="seg" role="group" aria-label="Ver">${[['plain', 'Sem linhas'], ['lines', 'Marcações'], ...(canSim ? [['sim', 'Simulação']] : []), ...(canD ? [['dsd', 'Desenho']] : [])].map(([v, l]) => `<button data-pvm="${v}" class="${mode === v ? 'on' : ''}" aria-pressed="${mode === v}">${l}</button>`).join('')}</div>` : ''}${iniFor(s) ? `<div class="seg"><button data-pvi class="${(PV.ini ?? true) && hasIni ? 'on' : ''}" aria-pressed="${(PV.ini ?? true) && hasIni}" ${hasIni ? '' : 'disabled title="Sem foto inicial deste enquadramento"'}>Inicial lado a lado</button></div>` : ''}`;
    let c = mode !== 'dsd' && ((PV.ini ?? true) && cmpCanvas(s, id, mode, { maxW: 2400 })) || renderPhoto(s, id, mode, { maxW: 3200 });
    if (mode === 'dsd' && c && PV.dsdEdit) { dsdEditor($('#pvBig', dlg), $('#pvFm', dlg), s, () => show(id)); return; }
    if (mode === 'dsd' && c) { // antes/depois: deslizar para comparar
      const base = renderPhoto(s, id, 'plain', { maxW: 3200 }), over = c; c = document.createElement('canvas'); c.width = over.width; c.height = over.height;
      const cx = c.getContext('2d'), paint = f => { cx.drawImage(over, 0, 0); const w = Math.round(c.width * f); if (w > 0) cx.drawImage(base, 0, 0, w, c.height, 0, 0, w, c.height); cx.fillStyle = '#ff4f12'; cx.fillRect(w - 2, 0, 4, c.height); };
      paint(.5); $('#pvFm', dlg).insertAdjacentHTML('beforeend', '<div class="seg wipe"><span class="small">Atual</span><input type="range" min="0" max="1" step="0.01" value="0.5" aria-label="Atual / desenho"><span class="small">Desenho</span></div><div class="seg"><button data-dsded>✎ Ajustar dentes</button></div>');
      $('.wipe input', dlg).oninput = e => paint(+e.target.value);
      $('[data-dsded]', dlg).onclick = () => { PV.dsdEdit = true; show(id); };
    }
    if (c) mountZoom($('#pvBig', dlg), c);
    $('[data-pvi]', dlg)?.addEventListener('click', () => { PV.ini = !(PV.ini ?? true); show(id); });
    for (const b of $$('[data-pvs]', dlg)) b.onclick = () => show(b.dataset.pvs);
    for (const b of $$('[data-pvm]', dlg)) b.onclick = () => { PV.mode = b.dataset.pvm; show(id); };
    const on = $('#pvTabs .on', dlg), tabs = $('#pvTabs', dlg); if (on) tabs.scrollLeft = on.offsetLeft - tabs.offsetLeft - 8;
  };
  const step = d => show(ids[(ids.indexOf(PV.slot) + d + ids.length) % ids.length]);
  for (const b of $$('[data-pvn]', dlg)) b.onclick = () => step(+b.dataset.pvn);
  const big = $('#pvBig', dlg); let sw = null, swT = 0;
  big.addEventListener('click', ev => { if (Date.now() - swT < 500) ev.stopImmediatePropagation(); }, { capture: true }); // deslizar para o lado também muda de foto (quando não está ampliada)
  big.addEventListener('pointerdown', e => { sw = big.classList.contains('zoomed') || PV.dsdEdit ? null : { x: e.clientX, y: e.clientY }; });
  big.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) { swT = Date.now(); step(dx < 0 ? 1 : -1); } });
  const key = e => { if (PV.dsdEdit) return; if (e.key === 'ArrowRight') { e.preventDefault(); step(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); } };
  dlg.addEventListener('keydown', key);
  dlg.addEventListener('close', () => { dlg.removeEventListener('keydown', key); PV.key = null; if (PV.dsdEdit) { PV.dsdEdit = false; PV.dsdSel = null; renderDsdCard(); } renderPView(); }, { once: true });
  show(PV.slot && ids.includes(PV.slot) ? PV.slot : ids[0]);
}
// Ampliação simples: tocar amplia 2,5× no ponto tocado; tocar de novo volta ao tamanho inteiro. Ampliada, a foto percorre-se arrastando ou com a roda.
function mountZoom(box, c) {
  box.innerHTML = ''; box.append(c);
  let z = false, drag = null, moved = false;
  box.onpointerdown = e => { if (!z) return; drag = { x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop }; moved = false; box.setPointerCapture(e.pointerId); };
  box.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) moved = true; box.scrollLeft = drag.l - dx; box.scrollTop = drag.t - dy; };
  box.onpointerup = () => { drag = null; };
  box.onclick = e => {
    if (moved) { moved = false; return; }
    const r = c.getBoundingClientRect(), fx = (e.clientX - r.left) / r.width, fy = (e.clientY - r.top) / r.height;
    const w0 = c.getBoundingClientRect().width; z = !z; box.classList.toggle('zoomed', z); c.style.width = z ? `${Math.round(w0 * 2.5)}px` : '';
    if (z) { const r2 = c.getBoundingClientRect(); box.scrollLeft = fx * r2.width - box.clientWidth / 2; box.scrollTop = fy * r2.height - box.clientHeight / 2; }
  };
}
// escolha do lado / dente a corrigir em cada critério (s.ref[key]); '' = automático
const SIDES = [['1Q', '1Q'], ['2Q', '2Q'], ['both', 'Ambos']], TEETH = [['11', '11'], ['21', '21'], ['both', 'Dividir']];
const REFSEL = { pl: { lbl: 'Lado a corrigir', opts: SIDES, need: r => r.m?.h13 != null }, cb: { lbl: 'Lado a corrigir', opts: SIDES },
  symW: { lbl: 'Dente de referência', opts: TEETH }, symZ: { lbl: 'Dente de referência', opts: TEETH }, symI: { lbl: 'Dente de referência', opts: TEETH } };
let PF = 'all';
function refreshProposta() {
  const s = sess(), rows = findings(s), cnt = { bad: 0, warn: 0, ok: 0, na: 0 };
  rows.forEach(r => cnt[statusOf(r)]++);
  const meas = rows.length - cnt.na, FL = [['all', 'Todos', rows.length], ['bad', 'A corrigir', cnt.bad], ['warn', 'No limite', cnt.warn], ['ok', 'Dentro', cnt.ok], ['na', 'Por medir', cnt.na]];
  if (PF !== 'all' && !cnt[PF]) PF = 'all';
  $('#sumchips').innerHTML = `<div class="psum"><div class="pl"><span class="small muted">Dentro da referência</span><span class="big">${cnt.ok}<small> / ${meas}</small></span>
    <div class="small muted lgd">${cnt.bad ? `<span><i class="lg o"></i>${cnt.bad} a corrigir</span>` : ''}${cnt.warn ? `<span><i class="lg y"></i>${cnt.warn} no limite</span>` : ''}${cnt.na ? `<span><i class="lg n"></i>${cnt.na} por medir</span>` : ''}</div></div>
    ${donut([[cnt.ok, '#8fe3a9'], [cnt.warn, '#f5c542'], [cnt.bad, '#ff4f12']])}</div>
    <div class="pfil" role="group" aria-label="Filtrar critérios">${FL.filter(([k, , n]) => k === 'all' || n).map(([k, l, n]) => `<button class="pf ${PF === k ? 'on' : ''}" data-pf="${k}" aria-pressed="${PF === k}">${l}<span>${n}</span></button>`).join('')}</div>`;
  const ORD = { bad: 0, warn: 1, na: 2, ok: 3 }, shown = rows.map((r, i) => [r, i]).filter(([r]) => PF === 'all' || statusOf(r) === PF).sort((x, y) => ORD[statusOf(x[0])] - ORD[statusOf(y[0])] || x[1] - y[1]).map(([r]) => r);
  $('#fcards').innerHTML = shown.map(r => {
    const st = statusOf(r), d = decision(s, r);
    let body = '';
    if (r.todo) body = `<div class="ms warn-t">${esc(r.todo)}${r.go ? ` <button class="pbtn" data-mark="${r.go}">Marcar</button>` : ''}</div>`;
    else {
      const mv = /^(?:≈\s?)?[-+−]?\d+(?:[.,]\d+)?\s?(?:mm|%|°)/.exec(r.measured || '');
      body = mv ? `<div class="ms"><span class="mv">${esc(mv[0])}</span><span class="muted">${esc(r.measured.slice(mv[0].length).replace(/^[\s;,:·]+/, ''))}</span></div>` : `<div class="ms"><span class="muted">Medido:</span> ${esc(r.measured)}</div>`;
      const rs = r.prop && REFSEL[r.key];
      if (rs && (!rs.need || rs.need(r))) { const R = s.ref?.[r.key] || ''; body += `<div class="refsel"><span class="small muted">${rs.lbl}</span><div class="seg" data-reft="${r.key}">${[['', `Automático (${esc(r.autoLbl || 'ambos')})`], ...rs.opts].map(([v, l]) => `<button data-v="${v}" class="${R === v ? 'on' : ''}" aria-pressed="${R === v}">${l}</button>`).join('')}</div>${!R && r.autoWhy ? `<span class="small muted">${esc(r.autoWhy)}</span>` : ''}</div>`; }
      if (r.hint) body += `<div class="hintbox small"><span>⚠ ${esc(r.hint)}</span><button class="ghost" data-mark="${r.hintGo}">${r.hintBtn || 'Marcar margens'}</button></div>`;
      if (r.prop && r.side && d !== 'ignore') body += `<div class="sidepill">Corrigir: <b>${esc(r.side)}</b></div>`;
      if (r.prop) body += `<div class="seg" data-dec="${r.key}">${[['accept', 'Aceitar'], ['edit', 'Editar'], ['ignore', 'Ignorar']].map(([v, l]) => `<button data-v="${v}" class="${d === v ? 'on' : ''}">${l}</button>`).join('')}</div>` +
        (d === 'edit' ? `<textarea data-dect="${r.key}" rows="2">${esc(s.decisions[r.key]?.t ?? cap(r.prop))}</textarea>${(lp => lp.length ? `<div class="chips lchips"><span class="small muted">Usadas antes:</span>${lp.map(t => `<button class="chip learn" data-lp="${r.key}" title="${esc(t)}">${chipTxt(t)}</button>`).join('')}</div>` : '')(learnPhrases('p:' + r.key, [s.decisions[r.key]?.t ?? cap(r.prop)]))}` : `<div class="pr ${d === 'ignore' ? 'ign' : ''}">${esc(cap(r.prop))}</div>${r.det && d !== 'ignore' ? `<div class="pdet small muted">${esc(r.det)} <span class="nolab">· só na app, não vai para o técnico</span></div>` : ''}`);
      else body += r.covered2 ? '<div class="small muted">Corrigido em «Bordos incisais 11/21» (o dente desloca-se inteiro).</div>' : r.check ? `<div class="small warn-t">⚠ ${esc(r.check)}</div>${r.src ? `<button class="ghost" data-mark="${r.src}" style="margin-top:6px">Ajustar pontos</button>` : ''}` : r.covered ? '<div class="small muted">Corrigido em «Exposição do IC em repouso» (comprimento de cada central).</div>' : st === 'warn' ? '<div class="small warn-t">Perto do limite — Manter (avaliar clinicamente)</div>' : '<div class="small ok-t">Dentro da referência — Manter</div>';
    }
    const pvb = r.src && s.photos[r.src] ? `<button class="pvbtn" data-pvk="${r.key}" title="Mostrar a foto ${slotNum(r.src)} no painel">Foto ${slotNum(r.src)}</button>` : '';
    return `<div class="fc ${st}${PV.key === r.key ? ' sel' : ''}" data-fk="${r.key}"><div class="hd"><span class="st ${st}" title="${ST_LBL[st]}">${ICON[st]}</span><b>${esc(r.crit)}</b>${pvb}<button class="info" data-ref="${r.key}" aria-label="Ver referência">i</button></div>
      <div class="ref" id="ref-${r.key}" hidden>${esc(r.ref)}${GUIDE_CRIT[r.key] ? ` <button class="linkb" data-learn="crit:${r.key}">Aprender este critério ›</button>` : ''}</div>${body}</div>`;
  }).join('');
  for (const ta of $$('[data-dect]')) { ta.addEventListener('input', () => { s.decisions[ta.dataset.dect] = { s: 'edit', t: ta.value }; save(); updateConsValues(); }); ta.addEventListener('change', () => { learnTxt('p:' + ta.dataset.dect, ta.value); if (dsdOf(s).on) { renderPView(); renderDsdCard(); } }); }
  for (const b of $$('[data-lp]')) b.onclick = () => { s.decisions[b.dataset.lp] = { s: 'edit', t: b.title }; save(); refreshProposta(); };
  renderLearnTips();
  updateConsValues(rows); renderSteps();
  for (const c of $$('#fcards .fc')) c.addEventListener('click', e => { // tocar numa carta mostra a foto desse critério
    if (e.target.closest('button:not(.pvbtn),textarea,input,select,a,.seg')) return;
    const r = rows.find(x => x.key === c.dataset.fk); if (!r?.src || !s.photos[r.src]) return;
    PV.key = r.key; PV.slot = r.src; for (const o of $$('#fcards .fc')) o.classList.toggle('sel', o === c); renderPView();
  });
  renderPView(rows);
}
function renderConsForm() {
  const s = sess(), el = $('#consForm');
  $('#vitaList').innerHTML = VITA.map(v => `<option value="${v}">`).join('');
  el.innerHTML = CONS.map(([f, l]) => {
    let w;
    if (f === 'cor') w = `<input type="text" list="vitaList" data-cor value="${esc(s.cor || '')}" placeholder="ex.: BL3 (escala VITA)" autocomplete="off">`;
    else if (f === 'dvo') w = `<div class="row wr"><select data-dvo="mode" style="flex:2;min-width:160px"><option value="">Usar proposta</option><option>Manter</option><option>Aumentar</option><option>Diminuir</option></select>
      <input type="number" inputmode="decimal" step="0.5" data-dvo="mm" placeholder="mm" value="${esc(s.dvo.mm || '')}" style="flex:1;min-width:80px"></div><div class="small muted" data-dvotxt style="margin-top:4px"></div>`;
    else w = `<div class="fw"><textarea data-cons="${f}" rows="${f === 'notas' ? 3 : f === 'desenho' ? 2 : 1}"></textarea><button class="reset" data-reset="${f}" title="Repor proposta" hidden>↺</button></div>` +
      (f === 'notas' ? `<div class="chips" id="phrases"></div>` : `<div class="chips lchips" data-lfor="${f}" hidden></div>`);
    if (f === 'suporte') return `<div class="lb">${l}<small>critério opcional</small></div><div class="optbox ${s.opt?.suporte ? 'on' : ''}" id="optSup">
      <label class="chk"><input type="checkbox" data-opt-sup ${s.opt?.suporte ? 'checked' : ''}> <span>Incluir o <b>suporte labial</b> nas guidelines para o técnico</span></label>${w}</div>`;
    return `<div class="lb">${l}${f === 'notas' ? '<small>frases rápidas abaixo</small>' : f === 'desenho' ? '<small>do desenho do sorriso</small>' : ''}</div><div>${w}</div>`;
  }).join('');
  $('[data-dvo=mode]', el).value = s.dvo.mode || '';
  for (const inp of $$('[data-dvo]', el)) inp.addEventListener('input', () => { s.dvo[inp.dataset.dvo] = inp.value; save(); updateConsValues(); });
  $('[data-cor]', el).addEventListener('input', e => { s.cor = e.target.value; save(); });
  $('[data-opt-sup]', el).addEventListener('change', e => { (s.opt ||= {}).suporte = e.target.checked; $('#optSup').classList.toggle('on', e.target.checked); save(); });
  for (const ta of $$('[data-cons]', el)) {
    ta.addEventListener('input', () => { const f = ta.dataset.cons; s.manual[f] = true; s.cons[f] = ta.value; save(); $(`[data-reset=${f}]`).hidden = f === 'notas'; });
    ta.addEventListener('change', () => { const f = ta.dataset.cons; if (!s.manual[f]) return; if (TXT_FIELDS.includes(f) && dsdOf(s).on) { renderPView(); renderDsdCard(); if (dsdTextAdj(s, findings(s))) toast('Desenho do sorriso atualizado pelo texto', 'ok'); } if (f === 'notas') ta.value.split('\n').forEach(l => learnTxt('c:notas', l)); else learnTxt('c:' + f, ta.value); renderLearnChips(); renderPhrases(); });
  }
  renderPhrases(); updateConsValues();
}
let phraseEdit = false;
function renderPhrases() {
  const el = $('#phrases'); if (!el) return;
  const ln = phraseEdit ? [] : learnPhrases('c:notas', [...S.settings.phrases, ...(composeCons(sess()).notas || '').split('\n')], 2, 4);
  el.innerHTML = S.settings.phrases.map((t, i) => `<button class="chip" data-phrase="${i}">${phraseEdit ? '✕ ' : '+ '}${esc(t)}</button>`).join('') +
    ln.map(t => `<button class="chip learn" data-lnote="${esc(t)}" title="Escrita por si em vários casos">+ ${chipTxt(t)}</button>`).join('') +
    `<button class="chip add" data-act="addPhrase">＋ Nova frase</button><button class="chip" data-act="editPhrases">${phraseEdit ? 'Concluir' : 'Editar frases'}</button>`;
  for (const b of $$('[data-lnote]', el)) b.onclick = () => { const s = sess(), cur = composeCons(s).notas; s.manual.notas = true; s.cons.notas = (cur ? cur.replace(/\s+$/, '') + '\n' : '') + b.dataset.lnote; save(); updateConsValues(); renderPhrases(); };
}
function renderLearnChips(vals) {
  const s = sess(); vals ||= composeCons(s);
  for (const el of $$('[data-lfor]')) {
    const f = el.dataset.lfor, list = learnPhrases('c:' + f, [vals[f]]);
    el.hidden = !list.length;
    el.innerHTML = list.length ? `<span class="small muted">As suas frases:</span>${list.map(t => `<button class="chip learn" title="${esc(t)}">${chipTxt(t)}</button>`).join('')}` : '';
    for (const b of $$('button', el)) b.onclick = () => { s.manual[f] = true; s.cons[f] = b.title; save(); const ta = $(`[data-cons=${f}]`); if (ta) ta.value = b.title; updateConsValues(); };
  }
}
function renderLearnTips() {
  const el = $('#learnTips'); if (!el) return;
  const tips = learnTips();
  el.innerHTML = tips.map((t, i) => `<div class="ltip"><div class="small"><b>A app aprendeu consigo</b></div><p>${esc(t.txt)}</p>
    <div class="acts"><button class="primary" data-ltip="${i}">Subir para ${t.lbl}</button><button data-ltipno="${i}">Agora não</button></div></div>`).join('');
  for (const b of $$('[data-ltip]', el)) b.onclick = () => { const t = tips[+b.dataset.ltip]; S.settings.rules[t.rule] = String(t.cand); saveSettings(); toast(`Limite atualizado para ${t.lbl}`, 'ok'); renderProposta(); };
  for (const b of $$('[data-ltipno]', el)) b.onclick = () => { const t = tips[+b.dataset.ltipno]; learnStore().dis[t.key] = t.n; saveSettings(); renderLearnTips(); };
}
function updateConsValues(rows) {
  const s = sess(), vals = composeCons(s, rows);
  renderLearnChips(vals);
  for (const ta of $$('[data-cons]')) { const f = ta.dataset.cons; if (document.activeElement !== ta) ta.value = vals[f] ?? ''; const r = $(`[data-reset=${f}]`); if (r) r.hidden = !s.manual[f] || f === 'notas'; }
  const dt = $('[data-dvotxt]'); if (dt) dt.textContent = `No PowerPoint: «${vals.dvo}»`;
}

// ================= passo 5: exportar =================
function missing(s, o) {
  const m = [], i = S.c.info;
  if (!(i.paciente || i.codigo)) m.push('Indique o nome ou o código do paciente (passo «Caso»).');
  if (o.anon && !i.codigo) m.push('Para anonimizar, indique o código do paciente (passo «Caso»).');
  if (!Object.keys(s.photos).length) m.push('Carregue pelo menos uma fotografia.');
  return m;
}
function coverLines(s, o) {
  const i = S.c.info, name = o.anon ? i.codigo : i.paciente || i.codigo;
  const rows = INFO_FIELDS.filter(([k]) => !['paciente', 'codigo'].includes(k)).map(([k, l]) => [l, i[k] || '']);
  if (S.c.sessions.length > 1) rows.push(['Prova', `${s.name}${s.date ? ` (${new Date(s.date).toLocaleDateString('pt-PT')})` : ''}`]);
  return { name, rows };
}
function consGroups(s) {
  const v = composeCons(s), change = [], keep = [];
  for (const [f, l] of CONS) {
    if (f === 'cor' || f === 'notas') continue;
    const t = (v[f] || '').trim(); if (!t) continue;
    if (/^manter\.?$/i.test(t)) keep.push(l); else change.push([l, t]);
  }
  const other = [], cor = (v.cor || '').trim();
  if (cor) other.push(['Cor', cor]);
  other.push(...funcLines(s).map(([l, t]) => [l || 'Atenção', t]));
  return { change, keep, other, notes: (v.notas || '').split('\n').map(x => x.trim()).filter(Boolean) };
}
// Diapositivos e PDF partilham o mesmo desenho (4:3, fundo preto, marca «lab.»): deckPages() pagina, drawPage() desenha numa
// «superfície» que pode ser o PowerPoint (PptxGenJS) ou o PDF (jsPDF). Unidades em polegadas, tamanhos de letra em pontos.
const DK = { SW: 14.222, SH: 10.667, M: .55, ACC: 'FF4F12', ACC2: 'FF6A33', WHITE: 'FFFFFF', SOFT: 'DDDDE2', GREY: '9A9AA2', DIM: '6E6E76', RULE: '2E2E34', FONT: 'Plus Jakarta Sans', TAG: 'Comunicação clínica → laboratório' };
const REF_SLOTS = ['sorA', 'afast']; // sorriso máximo e afastadores: sempre em duplicado (sem linhas / bipupilar + linha média facial)
const hasRef = p => !!(p?.pts?.E && p?.pts?.F);
// Letra da app (Plus Jakarta Sans, OFL) embutida no PDF; carregada em segundo plano e antes de exportar.
const JK_FILES = { normal: 'PlusJakartaSans_400Regular.ttf', bold: 'PlusJakartaSans_700Bold.ttf', xbold: 'PlusJakartaSans_800ExtraBold.ttf' };
let JK = null, JK_LOADING = null;
function loadFonts() {
  if (JK || JK_LOADING) return JK_LOADING || Promise.resolve(JK);
  const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  JK_LOADING = Promise.all(Object.entries(JK_FILES).map(async ([k, f]) => { const r = await fetch('vendor/fonts/' + f); if (!r.ok) throw new Error(f); return [k, b64(await r.arrayBuffer())]; }))
    .then(e => (JK = Object.fromEntries(e))).catch(e => { console.warn('letra da app indisponível no PDF', e); JK_LOADING = null; return null; });
  return JK_LOADING;
}
// regista a letra num documento jsPDF; devolve true se ficou disponível
function useAppFont(doc) {
  if (!JK) return false;
  for (const [k, f] of Object.entries(JK_FILES)) { doc.addFileToVFS(f, JK[k]); doc.addFont(f, k === 'xbold' ? 'JakartaX' : 'Jakarta', k === 'xbold' ? 'normal' : k); }
  return true;
}
const setPdfFont = (doc, jk, b) => b === 'x' && jk ? doc.setFont('JakartaX', 'normal') : doc.setFont(jk ? 'Jakarta' : 'helvetica', b ? 'bold' : 'normal');
// Sem a letra da app, a Helvetica do PDF só cobre Latin-1: trocar símbolos que não existem nela
const pdfTJ = t => String(t ?? '').replace(/∥/g, '//').replace(/[✓✕]/g, '');
const pdfT = t => JK ? pdfTJ(t) : String(t ?? '').replace(/≈\s?/g, '~').replace(/→/g, '->').replace(/≤\s?/g, '<= ').replace(/≥\s?/g, '>= ').replace(/−/g, '-').replace(/∥/g, '//').replace(/↔/g, '<->').replace(/[✓✕]/g, '').replace(/[^\x00-\xFF–—‘’“”•…]/g, '');
function measurer() {
  const J = window.jspdf?.jsPDF;
  if (!J) return (t, sz, w) => Math.max(1, Math.ceil(String(t).length * sz * .52 / 72 / (w * .95)));
  const d = new J({ unit: 'in' }), jk = useAppFont(d);
  return (t, sz, w, b) => { setPdfFont(d, jk, b); d.setFontSize(sz); return Math.max(1, d.splitTextToSize(pdfT(t), w * .95).length); };
}
const lhIn = sz => sz / 72 * 1.22;

function photoPlan(s, o) {
  const out = [];
  for (const sl of SLOTS) {
    const p = s.photos[sl.id]; if (!p || !imgOf(s, sl.id)) continue;
    out.push({ kind: 'photo', slot: sl.id, mode: 'plain' });
    if (o.marks && sl.lines && (sl.face || groupOk(p, 'prof'))) out.push({ kind: 'photo', slot: sl.id, mode: 'lines' });
    else if (REF_SLOTS.includes(sl.id) && hasRef(p)) out.push({ kind: 'photo', slot: sl.id, mode: 'ref' });
    if (o.marks && o.sim && hasSim(p, sl, s)) out.push({ kind: 'photo', slot: sl.id, mode: 'sim' });
    if (o.ini !== false && iniPhoto(s, sl.id)) out.push({ kind: 'photo', slot: sl.id, mode: 'cmp' }); // inicial | planeamento
    if (sl.id === 'sorA' && canDsd(s)) out.push({ kind: 'photo', slot: 'sorA', mode: 'dsdface' }, { kind: 'photo', slot: 'sorA', mode: 'dsdcmp' }); // atual | desenho: face completa e close-up
  }
  for (const id of extraIds(s)) if (imgOf(s, id)) out.push({ kind: 'photo', slot: id, mode: 'plain' }); // todas as fotos submetidas
  return out;
}

// Guidelines: os itens da ficha de comunicação com o laboratório (cor, forma, largura, bordo, margem, DVO, linha média,
// corredor bucal, plano oclusal e suporte labial), com a indicação final de cada um; depois a oclusão e as notas, se existirem.
const GL_ITEMS = [['cor', 'Cor'], ['forma', 'Forma Dentes'], ['largura', 'Largura Dentes'], ['bordo', 'Posição Bordo Incisal IC'], ['margem', 'Posição Margem Cervical IC'],
  ['dvo', 'DVO'], ['linhaMedia', 'Linha média'], ['corredor', 'Corredor Bucal'], ['plano', 'Plano Oclusal'], ['suporte', 'Suporte Labial'], ['desenho', 'Ajustes ao Desenho']];
function checklist(s) {
  const v = composeCons(s), items = [], func = [];
  for (const [f, l] of GL_ITEMS) {
    if (f === 'suporte' && !s.opt?.suporte) continue; // critério opcional
    const t = (v[f] || '').trim(); if (f === 'desenho' && !t) continue; // só aparece se houver ajustes ao desenho
    if (f === 'cor') items.push({ l, v: t || 'não indicada', change: false, strong: !!t, dim: !t });
    else items.push({ l, v: cap(t) || 'Manter', change: !!t && !/^manter\b/i.test(t) });
  }
  for (const [l, t] of funcLines(s)) func.push({ l, v: t, change: false });
  return { items, func, notes: (v.notas || '').split('\n').map(x => x.trim()).filter(Boolean) };
}
const GL = { x: DK.M + .38, R: DK.SW - DK.M, size: 18, top: 1.95, max: DK.SH - .8 };
const itemHeight = (it, meas) => meas(`${it.l}: ${it.v}`, GL.size, GL.R - GL.x, true) * lhIn(GL.size) + .2;
function deckPages(s, o, meas = measurer()) {
  const pages = [{ kind: 'cover' }], ck = checklist(s), blocks = [];
  ck.items.forEach(it => blocks.push({ type: 'item', it, h: itemHeight(it, meas) }));
  if (ck.func.length) { blocks.push({ type: 'sec', t: 'OCLUSÃO', h: .62 }); ck.func.forEach(it => blocks.push({ type: 'item', it, h: itemHeight(it, meas) })); }
  if (ck.notes.length) { blocks.push({ type: 'sec', t: 'NOTAS', h: .62 }); ck.notes.forEach(t => blocks.push({ type: 'note', t, h: meas(t, GL.size, GL.R - GL.x) * lhIn(GL.size) + .2 })); }
  let cur = null, y = 0;
  blocks.forEach((b, i) => {
    const need = b.h + (b.type === 'sec' && blocks[i + 1] ? blocks[i + 1].h : 0);
    if (!cur || y + need > GL.max) { cur = { kind: 'check', blocks: [], cont: !!cur }; pages.push(cur); y = GL.top; }
    cur.blocks.push({ ...b, y }); y += b.h;
  });
  return pages.concat(photoPlan(s, o));
}
const slidePlan = (s, o) => deckPages(s, o);

const PHOTO_CAP = { plain: '', ref: 'bipupilar e linha média facial', lines: 'linhas de referência e marcações', sim: 'simulação da posição pretendida', cmp: 'inicial e planeamento', dsdface: 'atual e desenho proposto, face completa (simulação 2D)', dsdcmp: 'atual e desenho proposto, close-up (simulação 2D)' };
const photoCaption = (id, mode) => isExtra(id) ? `Foto ${slotNum(id)} · Foto adicional` : `Foto ${slotNum(id)} · ${slotOf(id).t.replace('Face — ', '').replace(/^./, c => c.toUpperCase())}${PHOTO_CAP[mode] ? ` — ${PHOTO_CAP[mode]}` : ''}`;
const fileBase = (s, o) => `ProsthoPlan - ${((o.anon ? S.c.info.codigo : S.c.info.paciente || S.c.info.codigo) || 'caso').replace(/[\\/:*?"<>|]/g, '')}${S.c.sessions.length > 1 ? ` - ${s.name}` : ''}`;
// Logótipo «Prostho | Plan.»: a barra laranja entre as duas palavras evoca a linha média; o ponto final é laranja.
let _wmDoc = null;
const textWidthIn = (t, sz, b = true) => { const J = window.jspdf?.jsPDF; if (!J) return t.length * sz / 72 * .62; if (!_wmDoc || (JK && !_wmDoc.jk)) { _wmDoc = new J({ unit: 'in' }); _wmDoc.jk = useAppFont(_wmDoc); } setPdfFont(_wmDoc, _wmDoc.jk, b); _wmDoc.setFontSize(sz); return _wmDoc.getTextWidth(pdfT(t)); };
function drawWordmark(sf, x, y, sz) {
  const wt = sf.wm || true, em = sz / 72, w1 = textWidthIn('Prostho', sz, wt) * (sf.wf || 1), gap = em * .15, bw = em * .08;
  sf.text('Prostho', x, y, w1 + em, em * 1.3, { size: sz, bold: wt });
  sf.rect(x + w1 + gap, y + em * .16, bw, em * .76, { fill: DK.ACC });
  sf.text([{ t: 'Plan', c: DK.WHITE }, { t: '.', c: DK.ACC }], x + w1 + 2 * gap + bw, y, em * 4, em * 1.3, { size: sz, bold: wt });
}

// Logótipo da clínica (carregado no passo Exportar; guardado nas definições deste dispositivo)
const brandLogo = () => S.settings.brand?.logo ? S.settings.brand : null;
function drawLogo(sf, x, y, w, h, align = 'right') { // desenha dentro da caixa, sem deformar; devolve a largura ocupada
  const b = brandLogo(); if (!b) return 0;
  const pad = b.plate ? Math.min(w, h) * .12 : 0, k = Math.min((w - 2 * pad) / b.w, (h - 2 * pad) / b.h), lw = b.w * k, lh = b.h * k;
  const bw = lw + 2 * pad, bx = align === 'right' ? x + w - bw : x, by = y + (h - lh - 2 * pad) / 2;
  if (b.plate) sf.rect(bx, by, bw, lh + 2 * pad, { fill: 'FFFFFF' });
  sf.image(b.logo, bx + pad, by + pad, lw, lh, 'Logótipo da clínica');
  return bw;
}
function drawPage(sf, pg, n, N, s, o, ctx) {
  const { SW, SH, M } = DK;
  sf.page();
  const footer = () => {
    sf.rect(M, SH - .5, .12, .12, { fill: DK.ACC });
    sf.text(ctx.foot, M + .24, SH - .53, 9, .25, { size: 9, color: DK.DIM });
    sf.text(`${n} / ${N}`, SW - M - 2, SH - .53, 2, .25, { size: 9, color: DK.DIM, align: 'right' });
  };
  const chrome = cap => {
    drawWordmark(sf, M, .3, 22);
    const lw = drawLogo(sf, SW - M - 1.9, .26, 1.9, .5), cw = SW - 2 * M - 3.1 - (lw ? lw + .3 : 0);
    sf.text(cap, M + 3.1, .4, cw, .3, { size: 12, color: DK.GREY, align: 'right' });
    sf.line(M, .9, SW - M, .9, DK.RULE, .75); sf.rect(M, .885, .9, .035, { fill: DK.ACC });
    footer();
  };
  if (pg.kind === 'cover') {
    const c = coverLines(s, o);
    sf.rect(0, 0, .16, SH, { fill: DK.ACC });
    drawLogo(sf, SW - M - 3.4, .5, 3.4, 1.35);
    drawWordmark(sf, M + .15, 1.2, 72);
    sf.text(sf.tag || DK.TAG, M + .2, 2.55, 9, .4, { size: 17, color: DK.GREY });
    sf.text('PEDIDO AO LABORATÓRIO', M + .2, 3.85, 9, .3, { size: 12, bold: true, color: DK.ACC });
    sf.text(`Paciente: ${c.name || ''}`, M + .2, 4.2, SW - 2 * M - .2, .75, { size: 36, bold: true });
    const rows = c.rows.filter(([, v]) => v), cw = (SW - 2 * M - .2) / 3;
    rows.forEach(([l, v], i) => {
      const x = M + .2 + (i % 3) * cw, y = 5.4 + Math.floor(i / 3) * 1.0;
      sf.text(l.toUpperCase(), x, y, cw - .25, .25, { size: 9.5, color: DK.GREY });
      sf.text(v, x, y + .27, cw - .25, .6, { size: 15, bold: true });
    });
    footer();
    sf.text(`Exportado em ${new Date().toLocaleDateString('pt-PT')}`, SW / 2 - 2, SH - .53, 4, .25, { size: 9, color: DK.DIM, align: 'center' });
  } else if (pg.kind === 'check') {
    chrome('Guidelines');
    sf.text(`Guidelines${pg.cont ? ' (continuação)' : ''}`, M, 1.12, SW - 2 * M, .5, { size: 26, bold: true });
    for (const b of pg.blocks) {
      if (b.type === 'sec') { sf.text(b.t, M, b.y + .2, 8, .3, { size: 12, bold: true, color: DK.ACC }); continue; }
      const y = b.y + .08;
      sf.text('•', M + .08, y, .3, b.h, { size: GL.size, color: DK.WHITE });
      if (b.type === 'note') { sf.text(b.t, GL.x, y, GL.R - GL.x, b.h, { size: GL.size }); continue; }
      const it = b.it;
      sf.item(`${it.l}:`, it.v, GL.x, y, GL.R - GL.x, b.h, { size: GL.size, color: DK.WHITE, bold: false }); // rótulo branco a negrito com sublinhado laranja; prescrição branca normal
    }
  } else {
    chrome(photoCaption(pg.slot, pg.mode));
    // PowerPoint: bipupilar e linha média facial como linhas próprias sobre a foto (podem ser movidas no PowerPoint); no PDF ficam na imagem
    const p = s.photos[pg.slot], slot = slotOf(pg.slot), dsdM = pg.mode === 'dsdcmp' || pg.mode === 'dsdface', vec = !!sf.vector && pg.mode !== 'plain' && pg.mode !== 'cmp' && !dsdM && slot.face && hasRef(p);
    const c = dsdM ? dsdPair(s, { anon: o.anon, bg: '#000000', maxW: ctx.maxW, full: pg.mode === 'dsdface' }) : pg.mode === 'cmp' ? cmpCanvas(s, pg.slot, 'plain', { anon: o.anon, bg: '#000000', maxW: ctx.maxW }) : renderPhoto(s, pg.slot, pg.mode, { anon: o.anon, bg: '#000000', maxW: ctx.maxW, noRef: vec });
    if (!c) return;
    const top = 1.12, bh = SH - top - .72, bw = SW - 2 * M, k = Math.min(bw / c.width, bh / c.height), w = c.width * k, h = c.height * k, x0 = M + (bw - w) / 2, y0 = top + (bh - h) / 2;
    sf.image(c.toDataURL('image/jpeg', .92), x0, y0, w, h, photoCaption(pg.slot, pg.mode));
    if (vec) {
      const D = dispPts(p, slot), u = w / p.W, ey = y0 + D.E.y * u, fx = x0 + D.F.x * u, pt = 1.5;
      if (ey > y0 && ey < y0 + h) sf.line(x0, ey, x0 + w, ey, DK.WHITE, pt, 'Linha bipupilar');
      if (fx > x0 && fx < x0 + w) sf.line(fx, y0, fx, y0 + h, DK.WHITE, pt, 'Linha média facial');
    }
  }
}
function renderDeck(sf, s, o, ctx = {}) {
  const pages = deckPages(s, o), c = coverLines(s, o);
  ctx.foot = `ProsthoPlan · ${c.name || ''}${S.c.sessions.length > 1 ? ' · ' + s.name : ''}`;
  pages.forEach((pg, i) => drawPage(sf, pg, i + 1, pages.length, s, o, ctx));
}
function pptxSurface() {
  const pres = new PptxGenJS(); pres.defineLayout({ name: 'LAB', width: DK.SW, height: DK.SH }); pres.layout = 'LAB';
  pres.defineSlideMaster({ title: 'PRETO', background: { color: '000000' } });
  let sl;
  return { pres, wf: JK ? 1 : 1.05, vector: true,
    page() { sl = pres.addSlide({ masterName: 'PRETO' }); },
    text(t, x, y, w, h, o = {}) {
      const base = { fontFace: DK.FONT, fontSize: o.size || 12, bold: !!o.bold, color: o.color || DK.WHITE };
      const body = Array.isArray(t) ? t.map(r => ({ text: r.t, options: { color: r.c || base.color, bold: r.b ?? base.bold } })) : String(t ?? '');
      sl.addText(body, { x, y, w, h, ...base, align: o.align || 'left', valign: 'top', margin: 0, isTextBox: true });
    },
    rect(x, y, w, h, o = {}) { sl.addShape(pres.ShapeType.rect, { x, y, w, h, fill: o.fill ? { color: o.fill } : { type: 'none' }, line: o.line ? { color: o.line, width: o.lw || 1 } : { type: 'none' } }); },
    line(x1, y1, x2, y2, col, pt, name) { sl.addShape(pres.ShapeType.line, { x: x1, y: y1, w: x2 - x1, h: y2 - y1, line: { color: col, width: pt }, ...(name ? { objectName: name } : {}) }); },
    image(data, x, y, w, h, alt) { sl.addImage({ data, x, y, w, h, altText: alt }); },
    item(label, val, x, y, w, h, o = {}) {
      sl.addText([{ text: label, options: { bold: true, underline: { style: 'sng', color: DK.ACC }, color: DK.WHITE } }, { text: ' ' + val, options: { bold: !!o.bold, color: o.color || DK.WHITE } }],
        { x, y, w, h, fontFace: DK.FONT, fontSize: o.size || 12, valign: 'top', margin: 0, isTextBox: true });
    },
  };
}
function pdfSurface() {
  const { jsPDF } = window.jspdf, doc = new jsPDF({ orientation: 'landscape', unit: 'in', format: [DK.SH, DK.SW], compress: true });
  const rgb = h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  const jk = useAppFont(doc), font = (sz, b) => { setPdfFont(doc, jk, b); doc.setFontSize(sz); };
  let first = true;
  return { doc, tag: jk ? null : 'Comunicação clínica » laboratório', wm: jk ? 'x' : true,
    page() { if (!first) doc.addPage([DK.SH, DK.SW], 'landscape'); first = false; doc.setFillColor(0, 0, 0); doc.rect(0, 0, DK.SW, DK.SH, 'F'); },
    text(t, x, y, w, h, o = {}) {
      const sz = o.size || 12, lh = lhIn(sz), asc = sz / 72 * .9;
      if (Array.isArray(t)) { let cx = x; for (const r of t) { font(sz, r.b ?? o.bold); doc.setTextColor(...rgb(r.c || o.color || DK.WHITE)); const q = pdfT(r.t); doc.text(q, cx, y + asc); cx += doc.getTextWidth(q); } return; }
      font(sz, o.bold); doc.setTextColor(...rgb(o.color || DK.WHITE));
      const xx = o.align === 'right' ? x + w : o.align === 'center' ? x + w / 2 : x;
      doc.splitTextToSize(pdfT(t), w * .95).forEach((ln, i) => doc.text(ln, xx, y + asc + i * lh, { align: o.align || 'left' }));
    },
    rect(x, y, w, h, o = {}) {
      if (o.fill) doc.setFillColor(...rgb(o.fill));
      if (o.line) { doc.setDrawColor(...rgb(o.line)); doc.setLineWidth((o.lw || 1) / 72); }
      doc.rect(x, y, w, h, o.fill && o.line ? 'FD' : o.fill ? 'F' : 'S');
    },
    line(x1, y1, x2, y2, col, pt) { doc.setDrawColor(...rgb(col)); doc.setLineWidth(pt / 72); doc.line(x1, y1, x2, y2); },
    image(data, x, y, w, h) { doc.addImage(data, /^data:image\/png/.test(data) ? 'PNG' : 'JPEG', x, y, w, h, undefined, 'FAST'); },
    item(label, val, x, y, w, h, o = {}) { // rótulo a negrito sublinhado + valor, com quebra de linha
      const sz = o.size || 12, lh = lhIn(sz), asc = sz / 72 * .9, L = pdfT(label), V = pdfT(val);
      font(sz, true); doc.setTextColor(255, 255, 255); doc.text(L, x, y + asc);
      const lw = doc.getTextWidth(L), sp = doc.getTextWidth(' ');
      doc.setDrawColor(...rgb(DK.ACC)); doc.setLineWidth(sz / 72 / 12); doc.line(x, y + asc + sz / 72 * .12, x + lw, y + asc + sz / 72 * .12);
      font(sz, o.bold); doc.setTextColor(...rgb(o.color || DK.WHITE));
      const first = doc.splitTextToSize(V, Math.max(.5, (w - lw - sp) * .95))[0] || '', rest = V.slice(first.length).trim();
      doc.text(first, x + lw + sp, y + asc);
      if (rest) doc.splitTextToSize(rest, w * .95).forEach((ln, i) => doc.text(ln, x, y + asc + (i + 1) * lh));
    },
  };
}
function buildPres(s, o) { const sf = pptxSurface(); renderDeck(sf, s, o); return sf.pres; }
function buildPdf(s, o) {
  const sf = pdfSurface(); renderDeck(sf, s, o, { maxW: 2200 });
  // identificação do documento (sem dados do paciente): os antivírus desconfiam menos de PDF com autor/criador declarados
  sf.doc.setProperties({ title: 'ProsthoPlan — pedido ao laboratório', subject: 'Comunicação clínica → laboratório', creator: 'ProsthoPlan', author: 'ProsthoPlan' });
  return sf.doc;
}
// O jsPDF põe sempre no catálogo uma ação de abertura (/OpenAction, só «abrir na página 1 à largura»). É inofensiva, mas
// alguns antivírus contam-na como sinal de risco; troca-se por espaços do mesmo tamanho, para não mexer nos índices do PDF.
// Reestrutura o PDF com o pdf-lib (PDF 1.7, objetos agrupados, novo índice), sem mudar páginas, texto, letras ou fotos.
// Teste de 06/12/2026: o Avast assinalava o PDF tal como sai do jsPDF («PDF:MalwareX-gen [Scam]», falso positivo),
// mas não o mesmo PDF reestruturado (PDF 1.7 com objetos agrupados ou PDF 1.4 reescrito).
let pdfLibP = null;
const loadPdfLib = () => window.PDFLib ? Promise.resolve(window.PDFLib) : (pdfLibP ||= new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'vendor/pdf-lib.min.js'; sc.onload = () => res(window.PDFLib); sc.onerror = rej; document.head.append(sc); }));
async function pdfFinal(doc) {
  try {
    const L = await loadPdfLib(), pd = await L.PDFDocument.load(doc.output('arraybuffer'), { updateMetadata: false });
    pd.catalog.delete(L.PDFName.of('OpenAction'));
    pd.setTitle('ProsthoPlan — pedido ao laboratório'); pd.setSubject('Comunicação clínica → laboratório');
    pd.setAuthor('ProsthoPlan'); pd.setCreator('ProsthoPlan'); pd.setProducer('ProsthoPlan'); pd.setCreationDate(new Date()); pd.setModificationDate(new Date());
    return new Blob([await pd.save({ useObjectStreams: true })], { type: 'application/pdf' });
  } catch (e) { console.warn('pdf-lib indisponível; PDF guardado tal como gerado', e); return pdfBlob(doc); }
}
function pdfBlob(doc) {
  const raw = doc.output(), m = raw.match(/\/OpenAction \[\d+ 0 R \/\w+(?: null)?\]/);
  const out = m ? raw.replace(m[0], ' '.repeat(m[0].length)) : raw, u = new Uint8Array(out.length);
  for (let i = 0; i < out.length; i++) u[i] = out.charCodeAt(i) & 255;
  return new Blob([u], { type: 'application/pdf' });
}

// Lê o logótipo (PNG, JPG, WEBP ou SVG), corta as margens transparentes, reduz para ≤ 900 px e deteta se é escuro
async function prepLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    let W = img.naturalWidth || 600, H = img.naturalHeight || 300; const k0 = Math.min(1, 1600 / Math.max(W, H)); W = Math.round(W * k0); H = Math.round(H * k0);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(img, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data; let x0 = W, y0 = H, x1 = -1, y1 = -1, alpha = false, lum = 0, n = 0;
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) { const i = (yy * W + xx) * 4, a = d[i + 3]; if (a < 250) alpha = true; if (a > 16) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; } if (a > 128) { lum += (.2126 * d[i] + .7152 * d[i + 1] + .0722 * d[i + 2]) / 255; n++; } }
    if (x1 < 0) throw new Error('imagem vazia');
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1, k = Math.min(1, 900 / Math.max(cw, ch)), o = document.createElement('canvas');
    o.width = Math.round(cw * k); o.height = Math.round(ch * k); o.getContext('2d').drawImage(c, x0, y0, cw, ch, 0, 0, o.width, o.height);
    return { logo: o.toDataURL('image/png'), w: o.width, h: o.height, plate: alpha && n > 0 && lum / n < .35 };
  } finally { URL.revokeObjectURL(url); }
}
function renderExportar() {
  if (tlib() && sess().dsd?.real && !tlibLoaded()) tlibReady().then(() => { if (S.step === 'exportar') renderExportar(); });
  const s = sess(), o = S.settings.exp, el = $('[data-step=exportar]');
  const draw = () => {
    const miss = missing(s, o), pages = deckPages(s, o);
    el.innerHTML = `<div class="card"><h2>Exportar para o técnico</h2>
      ${miss.length ? `<ul class="warns">${miss.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : '<p class="small ok-t">✓ Pronto para exportar</p>'}
      ${(chk => chk.length ? `<ul class="warns">${chk.map(r => `<li>${esc(r.crit)}: ${esc(r.check)} Até lá, segue como «Manter».</li>`).join('')}</ul>` : '')(findings(s).filter(r => r.check))}
      <p class="small muted">As fotos seguem a ordem do protocolo. As de sorriso máximo e com afastadores vão em duplicado: sem linhas e com a bipupilar e a linha média facial.</p>
      <label class="chk"><input type="checkbox" data-opt="marks" ${o.marks ? 'checked' : ''}> Incluir as restantes marcações (linha média dentária, plano oclusal, corredor bucal, proporções dentárias e perfil)</label>
      <label class="chk sub"><input type="checkbox" data-opt="sim" ${o.sim ? 'checked' : ''} ${o.marks ? '' : 'disabled'}> Incluir diapositivos de simulação (posição alvo sobre a foto)</label>
      ${iniFor(s) ? `<label class="chk"><input type="checkbox" data-opt="ini" ${o.ini !== false ? 'checked' : ''}> Incluir as fotos iniciais lado a lado com as do planeamento</label>` : ''}
      <div class="brandup"><div class="bprev${S.settings.brand?.plate ? ' plate' : ''}">${brandLogo() ? `<img src="${brandLogo().logo}" alt="Logótipo da clínica">` : '<span class="small muted">Sem logótipo</span>'}</div>
        <div><b>Logótipo da clínica</b><p class="small muted" style="margin:4px 0 8px">Aparece na capa e no cabeçalho de cada página do PowerPoint e do PDF. Um PNG ou SVG com fundo transparente fica melhor.</p>
        <div class="acts" style="margin:0"><button data-blogo>${brandLogo() ? 'Trocar logótipo' : 'Carregar logótipo'}</button>${brandLogo() ? '<button data-blogorm>Remover</button>' : ''}</div>
        ${brandLogo() ? `<label class="chk"><input type="checkbox" data-bplate ${S.settings.brand.plate ? 'checked' : ''}> <span>Mostrar sobre fundo branco <small class="muted">(para logótipos escuros, que não se veem no fundo preto)</small></span></label>` : ''}</div></div>
      <label class="chk"><input type="checkbox" data-opt="anon" ${o.anon ? 'checked' : ''}> Anonimizar: código em vez do nome e barra nos olhos</label>
      <div class="acts"><button class="primary" data-act="pptx" ${miss.length ? 'disabled' : ''}>Exportar PowerPoint</button><button class="primary" data-act="pdf" ${miss.length ? 'disabled' : ''}>Exportar PDF</button><button data-act="caseFile">Exportar ficheiro do caso</button></div>
      <p class="small muted">As fotografias são processadas apenas neste dispositivo; ao exportar, os metadados das fotos (EXIF, localização) são removidos.</p></div>
      <div class="card"><h2>Pré-visualização <small>${pages.length} diapositivos · o PDF é igual · toque num diapositivo para o ampliar</small></h2><div class="slides" id="slides"></div></div>
      <div class="next"><button data-go="proposta">‹ Proposta</button></div>`;
    for (const inp of $$('[data-opt]', el)) inp.onchange = () => { o[inp.dataset.opt] = inp.checked; saveSettings(); draw(); };
    $('[data-blogo]', el).onclick = () => { const f = document.createElement('input'); f.type = 'file'; f.accept = 'image/png,image/jpeg,image/webp,image/svg+xml'; f.onchange = async () => { if (!f.files[0]) return; try { S.settings.brand = await prepLogo(f.files[0]); saveSettings(); toast('Logótipo guardado', 'ok'); draw(); } catch (e) { console.error(e); toast('Não foi possível ler essa imagem', 'bad'); } }; f.click(); };
    $('[data-blogorm]', el)?.addEventListener('click', () => { delete S.settings.brand; saveSettings(); draw(); });
    $('[data-bplate]', el)?.addEventListener('change', e => { S.settings.brand.plate = e.target.checked; saveSettings(); draw(); });
    const wrap = $('#slides'), K = { plain: '', ref: 'bipupilar + LM', lines: 'marcações', sim: 'simulação', cmp: 'inicial | planeamento', dsdface: 'atual | desenho · face', dsdcmp: 'atual | desenho · close-up' }, thumbs = [];
    pages.forEach((it, n) => {
      const d = document.createElement('div'); d.className = 'sl'; d.title = 'Ampliar este diapositivo'; d.tabIndex = 0; d.setAttribute('role', 'button'); thumbs.push(d);
      d.onclick = () => slideFull(pages, n, s, o, thumbs); d.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); slideFull(pages, n, s, o, thumbs); } };
      if (it.kind === 'photo') { const c = it.mode === 'dsdcmp' || it.mode === 'dsdface' ? dsdPair(s, { maxW: 600, anon: o.anon, bg: '#000000', full: it.mode === 'dsdface' }) : it.mode === 'cmp' ? cmpCanvas(s, it.slot, 'plain', { maxW: 320, anon: o.anon, bg: '#000000' }) : renderPhoto(s, it.slot, it.mode, { maxW: 320, anon: o.anon, bg: '#000000' }); if (c) d.append(c); if (K[it.mode]) d.insertAdjacentHTML('beforeend', `<span class="kind">${K[it.mode]}</span>`); }
      else if (it.kind === 'cover') { const c = coverLines(s, o); d.innerHTML = `<div class="tx cover">${brandLogo() ? `<img class="blogo${brandLogo().plate ? ' plate' : ''}" src="${brandLogo().logo}" alt="">` : ''}<span class="wm">Prostho<span class="mid"></span>Plan<i>.</i></span><b>Paciente: ${esc(c.name || '')}</b>${c.rows.filter(([, v]) => v).map(([l, v]) => `<div><b style="display:inline;font-size:inherit">${esc(l)}:</b> ${esc(v)}</div>`).join('')}</div>`; }
      else d.innerHTML = `<div class="tx"><b>Guidelines${it.cont ? ' (cont.)' : ''}</b>${it.blocks.map(b => b.type === 'sec' ? `<div style="color:#ff6a33;font-weight:700;margin-top:3px">${esc(b.t)}</div>` : b.type === 'note' ? `<div>• ${esc(b.t)}</div>` : `<div>• <u style="text-decoration-color:#ff4f12"><b style="display:inline;font-size:inherit">${esc(b.it.l)}:</b></u> ${esc(b.it.v)}</div>`).join('')}</div>`;
      d.insertAdjacentHTML('beforeend', `<span class="no">${n + 1}</span>`); wrap.append(d);
    });
  };
  draw();
}
// Exportar: ver um diapositivo em grande (fotos em alta resolução; tocar amplia, arrastar percorre; setas mudam de diapositivo)
function slideFull(pages, n0, s, o, thumbs) {
  let n = n0;
  openDlg(`<div class="pv-dlg"><div class="pv-top"><b id="slT"></b><span class="small muted" id="slC" style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"></span><button class="ghost" data-x aria-label="Fechar">✕</button></div>
    <div class="pv-full"><button class="pv-nav prev" data-sln="-1" aria-label="Diapositivo anterior">‹</button><div class="pv-img big" id="slBig" title="Toque para ampliar ou reduzir; ampliado, arraste para percorrer. Setas ← → mudam de diapositivo."></div><button class="pv-nav next" data-sln="1" aria-label="Diapositivo seguinte">›</button></div></div>`, 'full');
  const big = $('#slBig', dlg), O = { anon: o.anon, bg: '#000000' };
  const show = i => { n = (i + pages.length) % pages.length; const it = pages[n]; big.classList.remove('zoomed'); big.scrollLeft = big.scrollTop = 0;
    $('#slT', dlg).textContent = `Diapositivo ${n + 1} de ${pages.length}`;
    $('#slC', dlg).textContent = it.kind === 'photo' ? photoCaption(it.slot, it.mode) : it.kind === 'cover' ? 'Capa' : `Guidelines${it.cont ? ' (cont.)' : ''}`;
    let c = null;
    if (it.kind === 'photo') c = it.mode === 'dsdcmp' || it.mode === 'dsdface' ? dsdPair(s, { ...O, maxW: 3200, full: it.mode === 'dsdface' }) : it.mode === 'cmp' ? cmpCanvas(s, it.slot, 'plain', { ...O, maxW: 2400 }) : renderPhoto(s, it.slot, it.mode, { ...O, maxW: 3200 });
    else { c = document.createElement('div'); c.className = 'slbig'; c.innerHTML = $('.tx', thumbs[n])?.outerHTML || ''; }
    if (c) mountZoom(big, c); else big.innerHTML = '';
  };
  for (const b of $$('[data-sln]', dlg)) b.onclick = () => show(n + +b.dataset.sln);
  let sw = null, swT = 0;
  big.addEventListener('click', ev => { if (Date.now() - swT < 500) ev.stopImmediatePropagation(); }, { capture: true });
  big.addEventListener('pointerdown', e => { sw = big.classList.contains('zoomed') ? null : { x: e.clientX, y: e.clientY }; });
  big.addEventListener('pointerup', e => { if (!sw) return; const dx = e.clientX - sw.x, dy = e.clientY - sw.y; sw = null; if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) { swT = Date.now(); show(n + (dx < 0 ? 1 : -1)); } });
  const key = e => { if (e.key === 'ArrowRight') { e.preventDefault(); show(n + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); show(n - 1); } };
  dlg.addEventListener('keydown', key); dlg.addEventListener('close', () => dlg.removeEventListener('keydown', key), { once: true });
  show(n0);
}
async function exportPptx() {
  if (!window.PptxGenJS) { toast('Biblioteca de exportação não carregada — recarregue a página', 'bad'); return; }
  const s = sess(), o = S.settings.exp, btn = $('[data-act=pptx]'); if (btn) { btn.disabled = true; btn.textContent = 'A exportar…'; }
  try {
    await loadFonts(); await tlibReady(); const pres = buildPres(s, o);
    if (await saveFile(await pres.write({ outputType: 'blob' }), fileBase(s, o) + '.pptx')) toast('PowerPoint exportado', 'ok');
  } catch (e) { console.error(e); toast('Erro ao exportar: ' + e.message, 'bad'); }
  if (btn) { btn.disabled = false; btn.textContent = 'Exportar PowerPoint'; }
}
async function exportPdf() {
  if (!window.jspdf?.jsPDF) { toast('Biblioteca de PDF não carregada — recarregue a página', 'bad'); return; }
  const s = sess(), o = S.settings.exp, btn = $('[data-act=pdf]'); if (btn) { btn.disabled = true; btn.textContent = 'A exportar…'; }
  try {
    await loadFonts(); await tlibReady(); const doc = buildPdf(s, o);
    if (await saveFile(await pdfFinal(doc), fileBase(s, o) + '.pdf')) toast('PDF exportado', 'ok');
  } catch (e) { console.error(e); toast('Erro ao exportar: ' + e.message, 'bad'); }
  if (btn) { btn.disabled = false; btn.textContent = 'Exportar PDF'; }
}
const blobToDataURL = b => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
// Na versão publicada (claude.ai) a página não pode descarregar ficheiros sozinha: usa a capacidade «downloads»,
// que pede confirmação ao utilizador. Devolve true se o ficheiro foi entregue.
async function saveFile(blob, name) {
  const dl = window.LAB_CFG?.artifact && window.claude?.use ? await window.claude.use('downloads').catch(() => null) : null;
  if (!dl) { if (window.LAB_CFG?.artifact) { toast('Este ambiente não permite guardar ficheiros — abra a app num navegador', 'bad'); return false; } download(blob, name); return true; }
  try { await dl.save({ filename: name, data: blob }); return true; }
  catch (e) {
    const msg = { declined: 'Gravação cancelada', rate_limited: 'Já há um pedido de gravação aberto — tente de novo dentro de momentos', host_unavailable: 'Esta app não consegue guardar ficheiros — abra a página num navegador' }[e?.code] || 'Não foi possível guardar o ficheiro';
    toast(msg, e?.code === 'declined' ? '' : 'bad'); return false;
  }
}
async function exportCaseFile(id = S.c?.id) {
  const c = await DB.get('cases', id); if (!c) return;
  const blobs = {};
  for (const s of c.sessions) for (const slot of Object.keys(s.photos)) { const b = await DB.get('blobs', bk(s.id, slot, c.id)); if (b) blobs[`${s.id}|${slot}`] = await blobToDataURL(b); }
  const nm = (c.info.paciente || c.info.codigo || 'caso').replace(/[\\/:*?"<>|]/g, '');
  if (await saveFile(new Blob([JSON.stringify({ format: 'comunicacao-lab', version: 1, case: c, blobs })], { type: 'application/json' }), `${nm}.lab.json`)) toast('Ficheiro do caso exportado — contém as fotografias: guarde-o em local seguro', 'ok');
}
async function importCaseFile(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data.format !== 'comunicacao-lab' || !data.case?.sessions) throw new Error('formato desconhecido');
    const c = data.case; c.id = uid(); c.updated = Date.now();
    for (const [k, url] of Object.entries(data.blobs || {})) { const [sid, slot] = k.split('|'); await DB.put('blobs', bk(sid, slot, c.id), await (await fetch(url)).blob()); }
    await DB.put('cases', c.id, c); toast('Caso importado', 'ok'); openCase(c.id, 'caso');
  } catch (e) { console.error(e); toast('Não foi possível importar: ficheiro inválido', 'bad'); }
}

// ================= comparar provas =================
async function renderComparar() {
  const c = S.c, el = $('[data-step=comparar]');
  if (c.sessions.length < 2) { el.innerHTML = `<div class="empty-state">Crie uma segunda prova para comparar a evolução entre consultas.<br><br><button class="primary" data-act="addSess">+ Nova prova</button></div>`; return; }
  S.cmp ||= iniSess() && !sess().ini ? { a: c.sessions.indexOf(iniSess()), b: c.si, slot: 'sorA' } : { a: c.si > 0 ? c.si - 1 : 0, b: c.si > 0 ? c.si : 1, slot: 'sorA' };
  const A = c.sessions[S.cmp.a], B = c.sessions[S.cmp.b];
  await loadSessionImgs(A); await loadSessionImgs(B);
  const opts = sel => c.sessions.map((s, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${esc(s.name)}</option>`).join('');
  const slots = SLOTS.filter(o => A.photos[o.id] || B.photos[o.id]);
  if (!slots.some(o => o.id === S.cmp.slot)) S.cmp.slot = slots[0]?.id;
  const fa = findings(A), fb = findings(B);
  el.innerHTML = `<div class="card"><h2>Comparar provas</h2><div class="grid">
      <label class="fld"><span>Antes</span><select data-cmp="a">${opts(S.cmp.a)}</select></label>
      <label class="fld"><span>Depois</span><select data-cmp="b">${opts(S.cmp.b)}</select></label>
      <label class="fld"><span>Fotografia</span><select data-cmp="slot">${slots.map(o => `<option value="${o.id}" ${o.id === S.cmp.slot ? 'selected' : ''}>${slotNum(o.id)}. ${esc(o.t)}</option>`).join('')}</select></label></div></div>
    <div class="card"><div class="cmp"><div><h3>${esc(A.name)}</h3><div id="cmpA" class="small muted">sem foto</div></div><div><h3>${esc(B.name)}</h3><div id="cmpB" class="small muted">sem foto</div></div></div></div>
    <div class="card"><h2>Evolução das medições</h2><div style="overflow-x:auto"><table class="cmpt"><tr><th>Critério</th><th>${esc(A.name)}</th><th>${esc(B.name)}</th></tr>
      ${fa.map((r, i) => { const q = fb[i], cell = x => x.todo ? '<span class="muted">—</span>' : `<span class="st ${statusOf(x)}" style="width:18px;height:18px;font-size:10px">${ICON[statusOf(x)]}</span> ${esc(x.measured)}`;
        return `<tr><td>${esc(r.crit)}</td><td>${cell(r)}</td><td>${cell(q)}</td></tr>`; }).join('')}</table></div></div>
    <div class="next"><button data-go="proposta">‹ Voltar à proposta</button></div>`;
  for (const [id, s] of [['#cmpA', A], ['#cmpB', B]]) { const sl = slotOf(S.cmp.slot), cv = S.cmp.slot && renderPhoto(s, S.cmp.slot, sl?.lines ? 'lines' : 'plain', { maxW: 900 }); if (cv) { $(id).innerHTML = ''; $(id).append(cv); } }
  for (const s of $$('[data-cmp]', el)) s.onchange = () => { S.cmp[s.dataset.cmp] = s.dataset.cmp === 'slot' ? s.value : +s.value; renderComparar(); };
}

// ================= eventos globais =================
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-go],[data-act],[data-mark],[data-key],[data-ed],[data-ref],[data-phrase],[data-dec] button,[data-reft] button,[data-open],[data-cmenu],[data-sopen],[data-sdel],[data-reset],[data-pf],[data-learn],[data-rit]');
  if (!t) return;
  const d = t.dataset;
  if (d.cmenu) { e.stopPropagation(); return caseMenu(d.cmenu); }
  if (d.go) return go(d.go);
  if (d.open) return openCase(d.open, d.to || 'caso');
  if (d.pf) { PF = d.pf; return refreshProposta(); }
  if (d.mark) return openMark(d.mark);
  if (d.ed) return editorAction(d.ed);
  if (d.key) { ED.active = d.key; renderGuide(); renderSide(); toast(`Toque na foto para colocar: ${NEED[d.key].name}`); return; }
  if (d.ref) { const r = $('#ref-' + d.ref); r.hidden = !r.hidden; return; }
  if (d.learn) return openLearn(d.learn);
  if (d.rit) { const { p } = curP(); p.riTooth = d.rit; save(); renderGuide(); renderSide(); return; }
  if (d.sopen) return switchSession(+d.sopen);
  if (d.sdel) return deleteSession(+d.sdel);
  if (d.reset) { const s = sess(); delete s.manual[d.reset]; delete s.cons[d.reset]; save(); updateConsValues(); if (TXT_FIELDS.includes(d.reset) && dsdOf(s).on) { renderPView(); renderDsdCard(); } return; }
  if (d.phrase != null) {
    const i = +d.phrase, s = sess();
    if (phraseEdit) { S.settings.phrases.splice(i, 1); saveSettings(); renderPhrases(); return; }
    const cur = composeCons(s).notas; s.manual.notas = true; s.cons.notas = (cur ? cur.replace(/\s+$/, '') + '\n' : '') + S.settings.phrases[i]; save(); updateConsValues(); return;
  }
  if (t.closest('[data-reft]')) { const key = t.closest('[data-reft]').dataset.reft, s = sess(); (s.ref ||= {})[key] = t.dataset.v; if (s.decisions[key]?.s === 'edit') delete s.decisions[key]; save(); refreshProposta(); return; }
  if (t.closest('[data-dec]')) { const key = t.closest('[data-dec]').dataset.dec, s = sess(), v = t.dataset.v, r = findings(s).find(x => x.key === key);
    s.decisions[key] = { s: v, t: s.decisions[key]?.t ?? cap(r?.prop || '') }; learnDec(s, r, v); save(); refreshProposta(); return; }
  switch (d.act) {
    case 'new': return createCase();
    case 'import': return $('#fileCase').click();
    case 'pick': return $('#fileMulti').click();
    case 'addSess': return addSession();
    case 'pptx': return exportPptx();
    case 'pdf': return exportPdf();
    case 'caseFile': return exportCaseFile();
    case 'learnReset': if (await ask('Esquecer tudo o que a app aprendeu consigo neste dispositivo (correções de pontos, decisões e frases)? Os casos não são alterados.', 'Esquecer', true)) { const on = learnStore().on; S.settings.learn = { on }; saveSettings(); renderProposta(); toast('Aprendizagem apagada', 'ok'); } return;
    case 'resetRules': S.settings.rules = {}; saveSettings(); return renderProposta();
    case 'editPhrases': phraseEdit = !phraseEdit; return renderPhrases();
    case 'addPhrase': { const v = await ask('Nova frase rápida para as notas:', 'Guardar', false, ''); if (v && v.trim()) { S.settings.phrases.push(v.trim()); saveSettings(); renderPhrases(); } return; }
  }
});
function caseMenu(id) {
  openDlg(`<div class="dlg"><div class="dlg-h"><b>Caso</b><button class="ghost" data-x>✕</button></div><div class="acts" style="flex-direction:column;align-items:stretch">
    <button data-m="open" class="primary">Abrir</button><button data-m="file">Exportar ficheiro do caso</button><button data-m="del" class="danger">Apagar caso</button></div></div>`, true);
  $('[data-x]', dlg).onclick = () => dlg.close();
  $('[data-m=open]', dlg).onclick = () => { dlg.close(); openCase(id, 'caso'); };
  $('[data-m=file]', dlg).onclick = () => { dlg.close(); exportCaseFile(id); };
  $('[data-m=del]', dlg).onclick = () => { dlg.close(); deleteCase(id); };
}
$('#fileMulti').onchange = e => { const f = [...e.target.files]; e.target.value = ''; addFiles(f); };
$('#fileOne').onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length && pickTarget) addFiles(f, pickTarget); };
$('#fileCase').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) importCaseFile(f); };
$('#btnBack').onclick = () => history.state?.app ? history.back() : showHome();
$('#btnCompare').onclick = () => go('comparar');
$('#btnLearn').onclick = () => openLearn(S.c && S.step === 'fotos' ? 'photo:entre' : 'photo:rep');
$('#sessSel').onchange = e => { const v = e.target.value; if (v === 'new') { e.target.value = S.c.si; addSession(); } else if (v === 'ini') { e.target.value = S.c.si; addIni(); } else switchSession(+v); };
window.addEventListener('popstate', () => route());
document.addEventListener('keydown', e => {
  if (S.step !== 'marcar' || !S.c || $('#casePage').hidden || dlg.open || /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); }
  else if (e.key === 'Tab' && ED.active) { e.preventDefault(); editorAction('skip'); }
  else if (e.key === '+' || e.key === '=') editorAction('zin');
  else if (e.key === '-') editorAction('zout');
  else if (e.key === '0') editorAction('fit');
});
function route() {
  const m = location.hash.match(/^#c\/([^/]+)\/(\w+)/);
  if (m) { if (S.c?.id === m[1]) go(m[2], 'none'); else openCase(m[1], m[2], 'none'); }
  else showHome('none');
}

// ================= arranque =================
(async function init() {
  await DB.open();
  const st = await DB.get('settings', 'main').catch(() => null);
  if (st) S.settings = { ...S.settings, ...st, exp: { ...S.settings.exp, ...(st.exp || {}) } };
  // 03/12/2026: o máximo do corredor bucal passou de 15% para 25%; um 15% guardado era o valor antigo por defeito
  if (!S.settings.g05) { if (parseNum(S.settings.rules?.ging) === 0) delete S.settings.rules.ging; S.settings.g05 = true; saveSettings(); }
  if (!S.settings.cb25) { if (parseNum(S.settings.rules?.cbMax) === 15) delete S.settings.rules.cbMax; S.settings.cb25 = true; saveSettings(); }
  try { if (!window.LAB_CFG?.artifact && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch { /* sem cache offline */ }
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* armazenamento não persistente */ }
  route();
  loadFonts();
  detReady.then(ok => { if (!ok) toast('Deteção facial indisponível neste navegador — as linhas ficam em posição genérica para ajustar', 'bad'); });
})();
window.__lab = { S, sess, dsdModel, dsdTex, dsdArc, dsdAdj, composeCons, checklist, parseOps, opsLines, dsdTextAdj, findings, dsdPair, dentalAuto, LIP_IN, cmpCanvas, iniSess, addIni, glabVisible, autoAlign, alignMatch, alignRot, findings, renderPhoto, buildPres, buildPdf, pdfBlob, pdfFinal, consGroups, checklist, deckPages, loadFonts, prepLogo, PV, renderPView, learnStore, learnPts, learnApply, learnMean, learnDec, learnTips, learnTxt, learnPhrases, profileAuto, imgOf, relocate, analyze, classify, assign, addFiles, loadRec, measure, composeCons, slidePlan, openMark, CLS, detReady, ED, go };

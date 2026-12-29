/** Strict, bounded Standard MIDI File reader. Formats 0/1 and PPQN only. */
export const INSTRUMENTS = [
  { id: 'kick', label: 'Bombo', short: 'BO', color: '#ffd96b' },
  { id: 'snare', label: 'Caja', short: 'CA', color: '#ff84ce' },
  { id: 'hihat', label: 'Charles', short: 'CH', color: '#64eed6' },
  { id: 'tom1', label: 'Tom alto', short: 'T1', color: '#adadff' },
  { id: 'tom2', label: 'Tom medio', short: 'T2', color: '#d99aff' },
  { id: 'floor', label: 'Tom base', short: 'TB', color: '#ffab7b' },
  { id: 'crash', label: 'Crash', short: 'CR', color: '#eaff92' },
  { id: 'ride', label: 'Ride', short: 'RI', color: '#81dfff' },
];
const ids = new Set(INSTRUMENTS.map(x => x.id));
export function gmInstrument(note) {
  if ([35, 36].includes(note)) return 'kick';
  if ([37, 38, 39, 40].includes(note)) return 'snare';
  if ([42, 44, 46].includes(note)) return 'hihat';
  if ([48, 50].includes(note)) return 'tom1';
  if ([45, 47].includes(note)) return 'tom2';
  if ([41, 43].includes(note)) return 'floor';
  if ([49, 52, 55, 57].includes(note)) return 'crash';
  if ([51, 53, 59].includes(note)) return 'ride';
  return null;
}
export function parseMidi(input, filename = 'Ejercicio MIDI') {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  if (!bytes.length || bytes.length > 5 * 1024 * 1024) throw Error('Elige un MIDI de hasta 5 MB.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let p = 0, eventsRead = 0;
  const fail = () => { throw Error('El archivo MIDI está incompleto o tiene datos inválidos.'); };
  const need = (n, end = bytes.length) => { if (p + n > end) fail(); };
  const u8 = () => { need(1); return bytes[p++]; };
  const u16 = () => { need(2); const n = view.getUint16(p); p += 2; return n; };
  const u32 = () => { need(4); const n = view.getUint32(p); p += 4; return n; };
  const text = n => { need(n); const s = String.fromCharCode(...bytes.slice(p, p + n)); p += n; return s; };
  const vlq = end => {
    let value = 0;
    for (let i = 0; i < 4; i++) {
      need(1, end); const b = u8(); value = value * 128 + (b & 127);
      if (!(b & 128)) return value;
    }
    fail();
  };
  if (text(4) !== 'MThd') throw Error('Este archivo no es un MIDI estándar (.mid o .midi).');
  const header = u32(); if (header < 6) fail(); need(header);
  const format = u16(), tracks = u16(), division = u16();
  if (format > 1) throw Error('La V1 admite MIDI de tipo 0 o 1; exporta este ejercicio en uno de esos formatos.');
  if (!tracks || tracks > 256 || (format === 0 && tracks !== 1)) fail();
  if (!division || division & 0x8000) throw Error('Exporta el ejercicio con tiempo musical PPQN; SMPTE no está admitido en la V1.');
  p += header - 6;
  const notes = [], tempos = [], signatures = [];
  let maxTick = 0;
  for (let tr = 0; tr < tracks; tr++) {
    if (text(4) !== 'MTrk') fail();
    const len = u32(); need(len); const end = p + len;
    let tick = 0, running = null;
    while (p < end) {
      if (++eventsRead > 200000) throw Error('El MIDI contiene demasiados eventos para un ejercicio.');
      tick += vlq(end); maxTick = Math.max(maxTick, tick);
      need(1, end); let status = u8(), first = null;
      if (status < 0x80) { if (running === null) fail(); first = status; status = running; }
      if (status === 0xff) {
        running = null; need(1, end); const kind = u8(), size = vlq(end); need(size, end);
        if (kind === 0x51) {
          if (size !== 3) fail(); const us = bytes[p] * 65536 + bytes[p + 1] * 256 + bytes[p + 2];
          if (!us) fail(); tempos.push({ tick, us });
        }
        if (kind === 0x58) {
          if (size !== 4 || !bytes[p] || bytes[p + 1] > 6) fail();
          signatures.push({ tick, numerator: bytes[p], denominator: 2 ** bytes[p + 1] });
        }
        p += size;
        if (kind === 0x2f) { if (size !== 0) fail(); p = end; }
      } else if (status === 0xf0 || status === 0xf7) {
        running = null; const size = vlq(end); need(size, end); p += size;
      } else {
        if (status < 0x80 || status >= 0xf0) fail(); running = status;
        const kind = status >> 4, count = [0xc, 0xd].includes(kind) ? 1 : 2;
        const data = first === null ? [] : [first];
        while (data.length < count) { need(1, end); const b = u8(); if (b > 127) fail(); data.push(b); }
        if (kind === 9 && data[1] > 0) notes.push({ tick, note: data[0], velocity: data[1], channel: status & 15, track: tr });
      }
    }
  }
  if (!notes.length) throw Error('Este MIDI no contiene golpes (eventos Note On).');
  const hasChannel10 = notes.some(n => n.channel === 9);
  const hits = notes.filter(n => !hasChannel10 || n.channel === 9).sort((a, b) => a.tick - b.tick);
  if (hits.length > 50000) throw Error('Elige un ejercicio con menos de 50 000 golpes.');
  const sigs = signatures.sort((a, b) => a.tick - b.tick);
  const signature = sigs.find(s => s.tick === 0) ?? { numerator: 4, denominator: 4 };
  if (sigs.some(s => s.numerator !== signature.numerator || s.denominator !== signature.denominator)) {
    throw Error('La V1 admite un solo compás por ejercicio. Divide el MIDI en fragmentos con el mismo compás.');
  }
  const sortedTempos = [{ tick: 0, us: 500000 }, ...tempos.sort((a, b) => a.tick - b.tick)];
  const tempoMap = [];
  for (const t of sortedTempos) {
    if (tempoMap.length && tempoMap.at(-1).tick === t.tick) tempoMap[tempoMap.length - 1] = { ...t };
    else tempoMap.push({ ...t });
  }
  let seconds = 0;
  for (let i = 0; i < tempoMap.length; i++) {
    if (i) seconds += (tempoMap[i].tick - tempoMap[i - 1].tick) / division * tempoMap[i - 1].us / 1e6;
    tempoMap[i].seconds = seconds;
  }
  const beatsPerBar = signature.numerator * 4 / signature.denominator;
  const barTicks = division * beatsPerBar;
  const bars = Math.max(1, Math.ceil(Math.max(maxTick, hits.at(-1).tick + 1) / barTicks));
  const exercise = {
    title: filename.replace(/\.(mid|midi)$/i, ''), ppqn: division, signature, beatsPerBar, bars,
    totalTicks: bars * barTicks, tempoMap, notes: hits, hasChannel10,
    mapping: Object.fromEntries([...new Set(hits.map(n => n.note))].map(n => [n, gmInstrument(n)])),
  };
  if (ticksToSeconds(exercise, exercise.totalTicks) > 1800) throw Error('La V1 admite ejercicios de hasta 30 minutos.');
  return exercise;
}
export function ticksToSeconds(exercise, tick) {
  const map = exercise.tempoMap;
  let lo = 0, hi = map.length - 1;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (map[mid].tick <= tick) lo = mid; else hi = mid - 1; }
  const t = map[lo]; return t.seconds + (tick - t.tick) / exercise.ppqn * t.us / 1e6;
}
export function secondsToTicks(exercise, seconds) {
  const map = exercise.tempoMap; let lo = 0, hi = map.length - 1;
  while (lo < hi) { const mid = Math.ceil((lo + hi) / 2); if (map[mid].seconds <= seconds) lo = mid; else hi = mid - 1; }
  const t = map[lo]; return t.tick + (seconds - t.seconds) * 1e6 / t.us * exercise.ppqn;
}
export function compileExercise(exercise) {
  return exercise.notes.flatMap((n, i) => ids.has(n.pad||exercise.mapping[n.note]) ? [{ ...n, id: i, instrument: n.pad||exercise.mapping[n.note], seconds: ticksToSeconds(exercise, n.tick) }] : []);
}
export function barRegion(exercise, from = 1, through = exercise.bars) {
  const a = Math.max(1, Math.min(exercise.bars, Math.trunc(from)));
  const b = Math.max(a, Math.min(exercise.bars, Math.trunc(through)));
  return { start: ticksToSeconds(exercise, (a - 1) * exercise.ppqn * exercise.beatsPerBar), end: ticksToSeconds(exercise, b * exercise.ppqn * exercise.beatsPerBar) };
}

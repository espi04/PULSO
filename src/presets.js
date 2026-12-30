export const LEGACY_PRESETS = [
  { id: 'demo-pulse', title: 'Primer pulso de Rumi', previous: ['Primer pulso'], file: '01-primer-pulso.mid', persona: 'Rumi', accent: '#b59aff' },
  { id: 'demo-rock', title: 'El groove de Mira', previous: ['Rock, paso a paso'], file: '02-rock.mid', persona: 'Mira', accent: '#ff79c7' },
  { id: 'demo-eighths', title: 'Los octavos de Zoey', previous: ['Charles en octavos'], file: '03-octavos.mid', persona: 'Zoey', accent: '#64eed6' },
];
export const PRESETS = [
  {id:'song-wwry',title:'We Will Rock You',artist:'Queen',file:'we-will-rock-you.mid',audio:'we-will-rock-you.mp3',persona:'Rumi',accent:'#b59aff'},
  {id:'song-billie',title:'Billie Jean',artist:'Michael Jackson',file:'billie-jean.mid',audio:'billie-jean.mp3',persona:'Mira',accent:'#ff79c7'},
  {id:'song-believer',title:'Believer',artist:'Imagine Dragons',file:'believer.mid',audio:'believer.mp3',persona:'Zoey',accent:'#64eed6'},
  {id:'song-golden',title:'Golden',artist:'KPop Demon Hunters',file:'golden.mid',audio:'golden.mp3',persona:'HUNTR/X',accent:'#ffd96b'},
];
/** Change shipped names only; preserve personal names, mappings and imported MIDI. */
export function upgradePreset(exercise) {
  const preset = LEGACY_PRESETS.find(p => p.id === exercise.id);
  if (!preset || !exercise.bundled) return exercise;
  return { ...exercise, title: preset.previous.includes(exercise.title) ? preset.title : exercise.title };
}
/** Hide unchanged retired defaults only. Keep imports, renamed/edited lessons and audio. */
export function retiredDefault(exercise, baseline) {
  const p=LEGACY_PRESETS.find(p=>p.id===exercise.id);
  return !!p && !PRESETS.some(p=>p.id===exercise.id) && exercise.bundled && !exercise.backing &&
    [p.title,...p.previous].includes(exercise.title) &&
    ['ppqn','signature','bars','totalTicks','tempoMap','notes','mapping'].every(k=>JSON.stringify(exercise[k])===JSON.stringify(baseline[k]));
}

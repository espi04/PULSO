export const PRESETS = [
  { id: 'demo-pulse', title: 'Primer pulso de Rumi', previous: ['Primer pulso'], file: '01-primer-pulso.mid', persona: 'Rumi', accent: '#b59aff' },
  { id: 'demo-rock', title: 'El groove de Mira', previous: ['Rock, paso a paso'], file: '02-rock.mid', persona: 'Mira', accent: '#ff79c7' },
  { id: 'demo-eighths', title: 'Los octavos de Zoey', previous: ['Charles en octavos'], file: '03-octavos.mid', persona: 'Zoey', accent: '#64eed6' },
];
/** Change shipped names only; preserve personal names, mappings and imported MIDI. */
export function upgradePreset(exercise) {
  const preset = PRESETS.find(p => p.id === exercise.id);
  if (!preset || !exercise.bundled) return exercise;
  return { ...exercise, title: preset.previous.includes(exercise.title) ? preset.title : exercise.title };
}

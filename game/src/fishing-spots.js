// Four fishing spots around Duskwater. Moving spot changes the water colour,
// the skyline, the depth under the bobber, and — most importantly — which
// species live there. Keys 1-4 (or clicking the spot signs) travel.

export const SPOTS = [
  { id: 'willow-dock', name: 'Willow Dock', key: '1', depth: 'shallow',
    blurb: 'Calm home water under the willows. Perch, bream, night carp.',
    waterTint: '#1d5f6e', deepTint: '#0e3542', skyline: 'willows', dockStyle: 'planks' },
  { id: 'river-mouth', name: 'River Mouth', key: '2', depth: 'current',
    blurb: 'Where the river argues with the lake. Trout run at dawn.',
    waterTint: '#256b5e', deepTint: '#123c36', skyline: 'reeds', dockStyle: 'stones' },
  { id: 'reef-rocks', name: 'Reef Rocks', key: '3', depth: 'rocky',
    blurb: 'Red snapper and glass pike over broken stone. Snaggy, rich.',
    waterTint: '#1b5a7a', deepTint: '#0d3049', skyline: 'rocks', dockStyle: 'rocks' },
  { id: 'deep-hollow', name: 'Deep Hollow', key: '4', depth: 'deep',
    blurb: 'Black water, old fish. Sturgeon below, legend below that.',
    waterTint: '#173f5c', deepTint: '#081c2c', skyline: 'cliffs', dockStyle: 'planks' },
];

export const spotById = (id) => SPOTS.find((s) => s.id === id);
export const spotIndex = (id) => SPOTS.findIndex((s) => s.id === id);

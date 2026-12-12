// Theme palettes for the town generator. Add a theme = a new entry here.
export const THEMES = {
  maple: { walls: ['brick','siding','stucco'], name: 'Maple Crossing', sky: ['#4ea4ee', '#d4ebff'], fog: '#d4e9fa', fogN: 90, fogF: 260, sun: ['#fff1dc', 2.6], sunPos: [40, 70, 60], hemi: ['#e2eeff', '#e8d8c4', 1.0],
    bld: ['#f4c7a1', '#a8d4f0', '#f2a6a6', '#c3e2b0', '#f6e08f', '#c9b5ea', '#fbf6ea'], roof: ['#a0503c', '#6b4a8a', '#3e6a8a', '#8a3c3c'], trim: '#ffffff', door: ['#8a5a3a', '#3e6a8a', '#b2453e', '#2f7a5a'],
    grass: '#6dbf5a', ground: '#6dbf5a', road: '#5b606a', walk: '#d9dde2', tree: ['#4fa65c', '#5cb868', '#7acb6d'], flowers: ['#ff7a9c', '#ffd23f', '#ffffff', '#c58bff'], cars: ['#d94f4f', '#3f7ad9', '#f2c230', '#ffffff', '#3aa66a'], windows: 0, glass: '#bfe6ff', hills: '#7fc27a' },
  seaside: { walls: ['stucco','siding','stucco'], name: 'Pastel Bay', sky: ['#2fb4ee', '#eafaff'], fog: '#dff4ff', fogN: 100, fogF: 280, sun: ['#fffaf0', 2.8], sunPos: [-30, 80, 55], hemi: ['#e6f6ff', '#f6e9cf', 1.05],
    bld: ['#ffd6df', '#d2f3ea', '#fff0c0', '#d3e3ff', '#ffe0c4', '#f6d7ff'], roof: ['#35b3ad', '#ff8a7a', '#4a7ad0', '#ffb347'], trim: '#ffffff', door: ['#35b3ad', '#ff8a7a', '#4a7ad0'],
    grass: '#8fd47a', ground: '#f1dfae', road: '#6a7079', walk: '#f3efe6', tree: ['#58c47a', '#7ad68a'], flowers: ['#ff8fb1', '#ffffff', '#ffe066'], cars: ['#ff8a7a', '#4ac7d9', '#ffe066', '#ffffff'], windows: 0, glass: '#c6efff', hills: '#8fd9c4', water: '#35b8e8' },
  autumn: { walls: ['brick','siding','brick'], name: 'Amber Hollow', sky: ['#f08c5a', '#ffe6c2'], fog: '#ffd8ae', fogN: 70, fogF: 230, sun: ['#ffc98f', 2.3], sunPos: [-70, 36, 50], hemi: ['#ffe6cc', '#c9a27a', .95],
    bld: ['#d9a56f', '#b9573f', '#e8c98a', '#8f6a4d', '#c97b4a', '#a66f55'], roof: ['#5a3a2a', '#7a2f2f', '#3f4a3a'], trim: '#f6ead6', door: ['#3f4a3a', '#7a2f2f', '#2f4f6a'],
    grass: '#a9a24a', ground: '#a9a24a', road: '#55535a', walk: '#cfc4b0', tree: ['#e0702a', '#d9a21f', '#b8421f', '#c9812a'], flowers: ['#ff8a2a', '#ffd23f', '#a62f1f'], cars: ['#8a3c2f', '#2f4f6a', '#d9a21f', '#e8e0d0'], windows: .25, glass: '#ffe2a8', hills: '#c98f4a' },
  night: { walls: ['brick','stucco','siding'], name: 'Neon Hollow', sky: ['#070b26', '#2b3a80'], fog: '#18214f', fogN: 50, fogF: 200, sun: ['#8fa6ff', .75], sunPos: [-40, 80, 50], hemi: ['#6c7cd8', '#2d3270', .95],
    bld: ['#4a5a9a', '#7a4a8a', '#3a7a8a', '#8a5a6a', '#5a6a8a', '#6a4a7a'], roof: ['#2a2f5a', '#3a2a5a', '#1f4a5a'], trim: '#c9d4ff', door: ['#ff4fa3', '#35e0ff', '#ffd23f'],
    grass: '#2c5a48', ground: '#2c5a48', road: '#2a2e45', walk: '#6a7090', tree: ['#2f7a5a', '#3a8f6a'], flowers: ['#ff4fa3', '#35e0ff', '#ffd23f'], cars: ['#ff4fa3', '#35e0ff', '#ffd23f', '#c9d4ff'], windows: 1.6, glass: '#ffd98a', hills: '#26356e', night: true },
};

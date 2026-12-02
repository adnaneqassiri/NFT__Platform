export const demoAccount = '0xDEMO';
const start = Math.floor(Date.now() / 1000);
export const demoItems = [
  { id: '1', name: 'Cyber Landscape', description: 'A quiet horizon beyond the digital world.', image: '/artworks/landscape.svg', creator: 'Studio Nova', owner: 'Demo artist', royalty: 10, mode: 'fixed', price: '1.00' },
  { id: '2', name: 'Orbital Echo', description: 'An exploration of light, orbit and negative space.', image: '/artworks/orbit.svg', creator: 'Atlas', owner: 'Demo seller', royalty: 5, mode: 'auction', price: '1.20', highestBid: '1.50', endTime: start + 3600 },
  { id: '3', name: 'Prism Theory', description: 'A geometric study of color and refraction.', image: '/artworks/prism.svg', creator: 'Studio Nova', owner: 'Demo seller', royalty: 7, mode: 'fixed', price: '0.80' },
  { id: '4', name: 'Silent Dunes', description: 'Soft contours shaped by imaginary winds.', image: '/artworks/dunes.svg', creator: 'Mira', owner: demoAccount, royalty: 10, mode: 'auction', price: '0.60', highestBid: null, endTime: start + 1800 },
  { id: '5', name: 'Afterlight', description: 'An abstract composition of luminous rings.', image: '/artworks/rings.svg', creator: 'Demo artist', owner: demoAccount, royalty: 5, mode: 'owned', price: null },
  { id: '6', name: 'Liquid Signal', description: 'A flowing arrangement of generative waves.', image: '/artworks/waves.svg', creator: 'Atlas', owner: demoAccount, royalty: 0, mode: 'fixed', price: '0.95' },
];

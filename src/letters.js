// this is just to calculate my beautiful name
// and projects too
const rows = (n, ...ranges) => Array(n).fill(ranges);
const mirror = top => [...top, ...top.slice(0,-1).reverse()];
const glyphs = {
  b: [
    ...rows(6,0,3),
    ...mirror([
      [0,3,6,10], [0,3,5,12], [0,13], [0,5,9,13],
      [0,4,10,14], ...rows(3,0,3,11,14)
    ])
  ],
  l: rows(21,0,3),
  e: [
    [5,9], [3,11], [2,12], [1,5,9,13],
    [1,4,10,13], [0,3,11,14], ...rows(3,0,14),
    [0,3], [1,4,11,13], [1,5,9,13], [2,12], [3,11], [5,9]
  ],
  r: [
    [0,3,7,9], [0,3,6,9], [0,9], [0,9],
    [0,5], [0,4], ...rows(9,0,3)
  ],
  o: mirror([
    [5,9], [3,11], [2,12], [1,5,9,13],
    [1,4,10,13], ...rows(3,0,3,11,14)
  ]),
  n: [
    [0,3,6,10], [0,3,5,11], [0,12], [0,5,9,13],
    [0,4,10,13], ...rows(10,0,3,10,13)
  ]
};


glyphs.p = glyphs.b.slice(6).concat(rows(6,0,3));
glyphs.j = [
  ...rows(4,3,6), [], [], ...rows(18,3,6), [2,6], [0,5], [0,4]
];
glyphs.c = mirror([
  [5,9], [3,11], [2,12], [1,5,9,13], [1,4,10,13],
  [0,3,11,14], [0,3], [0,3]
]);
glyphs.t = [...rows(4,3,6), ...rows(3,0,10), ...rows(8,3,6),
  [3,7], [3,10], [4,10], [5,10]];
glyphs.s = [
  [4,9],[2,11],[1,12],[0,4,9,13],[0,3],[0,6],[1,10],[3,12],
  [6,13],[10,13],[0,3,10,13],[0,4,9,13],[1,12],[2,11],[4,9]
];

function typeset(word) {
  const dots = [];
  let offset = 0;
  let height = 0;
  for (const letter of word) {
    const pattern = glyphs[letter];
    const top = 21 - pattern.length + ('pj'.includes(letter) ? 6 : 0);
    height = Math.max(height, top + pattern.length);
    pattern.forEach((row, i) => {
      for(let k=0; k<row.length; k+=2) {
        for(let x=row[k]; x<=row[k+1]; x++) {
          dots.push({x:offset+x+.5, y:top+i+.5});
        }
      }
    });
    offset += Math.max(...pattern.flat()) + 1 + (letter === 'r' ? 1 : 2); 
  }
  return {dots, width:offset-2, height};
}

export const name = 'bleron';
export const {dots,width,height} = typeset(name);
export const projects = typeset('projects');

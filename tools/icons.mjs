import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length),input,number(crc32(input))]);
}
mkdirSync('icons',{recursive:true});
for (const n of [180,192,512]) {
  const data = Buffer.alloc((n*3+1)*n);
  for (let y=0;y<n;y++) for (let x=0;x<n;x++) {
    // A pendulum, its sliding weight and a trapezoidal metronome case.
    const u = (x + 0.5) / n, v = (y + 0.5) / n;
    const edge = 0.09 + (v - 0.2) * 0.31;
    const shell = v > 0.2 && v < 0.81 && Math.abs(u - 0.465) < edge;
    const dial = shell && v > 0.27 && v < 0.65 && Math.abs(u - 0.465) < edge - 0.06;
    const arm = (u - 0.43) * 0.8 + (v - 0.68) * 0.6;
    const along = (u - 0.43) * 0.6 - (v - 0.68) * 0.8;
    const rod = Math.abs(arm) < 0.028 && along > 0 && along < 0.68;
    const weight = Math.abs(arm) < 0.092 && Math.abs(along - 0.49) < 0.062;
    const color = weight ? 0xff824a : rod || (shell && !dial) ? 0x203f3d : dial ? 0xfffcf0 : 0x90dbcf;
    data.writeUIntBE(color, y*(n*3+1)+1+x*3, 3);
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([number(n),number(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(data)),chunk('IEND',Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-'+n+'.png',png);
}

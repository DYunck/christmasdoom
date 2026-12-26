import { generate } from './texgen.js';
onmessage = e => { const { name, size } = e.data, t = generate(name, size); postMessage({ name, ...t }, [t.A.buffer, t.N.buffer, t.M.buffer]); };

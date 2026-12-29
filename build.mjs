import esbuild from 'esbuild';
import fs from 'node:fs/promises';
await fs.mkdir('dist',{recursive:true});
await fs.writeFile('public/logo.base64',(await fs.readFile('public/logo.png')).toString('base64'));
await esbuild.build({entryPoints:['src/worker.mjs'],outfile:'dist/worker.mjs',bundle:true,format:'esm',target:'es2022',platform:'node',external:['node:*','cloudflare:*'],loader:{'.html':'text','.base64':'text'},minify:true,plugins:[{name:'browser-scripts-as-text',setup(build){build.onLoad({filter:/public\/.*-live\.js$/},async ({path})=>({contents:await fs.readFile(path,'utf8'),loader:'text'}))}}]});
console.log('Worker bundle built');

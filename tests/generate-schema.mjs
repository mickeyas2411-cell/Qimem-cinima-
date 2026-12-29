import { Miniflare } from 'miniflare';
import {getMigrations} from 'better-auth/db/migration';
import {authFor} from '../src/auth.mjs';
import {writeFile} from 'node:fs/promises';
const mf=new Miniflare({modules:true,script:'export default {fetch(){return new Response("ok")}}',d1Databases:{DB:'qimem-test'}});
try {
 const DB=await mf.getD1Database('DB');
 const auth=authFor({DB,APP_ORIGIN:'https://qimem-cinema.mickeyas2411.workers.dev',AUTH_SECRET:'schema-generation-only-000000000000000000'});
 const m=await getMigrations(auth.options);
 const sql=await m.compileMigrations();
 await writeFile('migrations/0001-auth.sql',sql);
 console.log('Auth schema generated');
}finally{await mf.dispose()}

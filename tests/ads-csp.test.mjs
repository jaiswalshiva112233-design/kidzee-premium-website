import assert from 'node:assert/strict';
import test from 'node:test';
import config from '../next.config.ts';

test('Google measurement endpoints are allowed without removing the rest of the security policy',async()=>{
  const [{headers}]=await config.headers();
  const policy=headers.find(h=>h.key==='Content-Security-Policy').value;
  const directives=new Map(policy.split('; ').map(d=>{const [name,...values]=d.split(' ');return [name,values];}));
  for(const directive of ['connect-src','img-src']) assert.ok(directives.get(directive).includes('https://pagead2.googlesyndication.com'));
  assert.ok(directives.get('frame-src').includes('https://www.googletagmanager.com'));
  assert.deepEqual(directives.get('object-src'),["'none'"]);
  assert.deepEqual(directives.get('default-src'),["'self'"]);
  assert.ok(!directives.get('connect-src').includes('*'));
  if(process.env.NODE_ENV!=='development') assert.ok(!directives.get('script-src').includes("'unsafe-eval'"));
});

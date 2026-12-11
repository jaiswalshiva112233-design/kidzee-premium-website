import assert from 'node:assert/strict';
import test from 'node:test';
import { distributedRateLimitResult } from '../lib/server/rateLimitResult.ts';

test('a missing or invalid database counter denies the request without throwing',()=>{
  for(const count of [null,undefined,NaN,Infinity,0,-1,1.5]) {
    assert.deepEqual(distributedRateLimitResult(count,10,60000,12500),{allowed:false,remaining:0,retryAfterSeconds:48});
  }
});
test('valid distributed counts retain the exact limit and remaining allowance',()=>{
  assert.deepEqual(distributedRateLimitResult(1,10,60000,12500),{allowed:true,remaining:9,retryAfterSeconds:48});
  assert.deepEqual(distributedRateLimitResult(10,10,60000,12500),{allowed:true,remaining:0,retryAfterSeconds:48});
  assert.deepEqual(distributedRateLimitResult(11,10,60000,12500),{allowed:false,remaining:0,retryAfterSeconds:48});
});
test('retry duration is rounded up and remains usable at the window boundary',()=>{
  assert.equal(distributedRateLimitResult(null,10,60000,59999).retryAfterSeconds,1);
  assert.equal(distributedRateLimitResult(null,10,60000,60001).retryAfterSeconds,1);
});

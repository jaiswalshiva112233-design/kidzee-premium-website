import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';
register(new URL('./test-loader.mjs', import.meta.url).href);
const { enqueueMarketingConversions, enqueuePendingAdmissionConversions, processAdmissionConversionQueue, retryMarketingConversion } = await import('../lib/marketing/admissionConversions.ts');
const { hasCompletedAdmission } = await import('../lib/marketing/conversionEligibility.ts');

const confirmed = { status:'CONFIRMED', documentsComplete:true, studentId:'synthetic-student' };
function fixture(admission = confirmed) {
  const enquiry = { id:'e1', enquiryNumber:'ENQ-SYNTHETIC-CONFIRMED', status:'ADMITTED', admission, parentName:'Synthetic', phone:'+919000000000', createdAt:new Date('2026-12-01T10:00:00Z'), admittedAt:new Date('2026-12-11T10:00:00Z'), websiteSubmissions:[{source:'GOOGLE_ADS',gclid:'synthetic-click'}] };
  const ledger = new Map(); let filter;
  const db = {enquiry:{findUnique:async()=>enquiry,findMany:async(args)=>{ filter=args.where;return args.skip?[]:[enquiry]; }},marketingConversionJob:{findMany:async()=>[...ledger.values()],upsert:async({where,create,update})=>{assert.deepEqual(update,{});if(!ledger.has(where.deduplicationKey))ledger.set(where.deduplicationKey,create);return ledger.get(where.deduplicationKey);}}};
  return {enquiry,ledger,db,filter:()=>filter};
}
test('stage-only, incomplete documents and unlinked student never count as a completed admission', async()=>{
  for(const admission of [null,{...confirmed,status:'DOCUMENTS_PENDING'},{...confirmed,documentsComplete:false},{...confirmed,studentId:null}]) {
    const f=fixture(admission);
    assert.equal(hasCompletedAdmission(f.enquiry),false);
    assert.deepEqual(await enqueueMarketingConversions('e1','ADMISSION',f.db),{eligible:false,queued:0});
    assert.equal(f.ledger.size,0);
  }
  assert.equal(hasCompletedAdmission({...fixture().enquiry,status:'NEW'}),false);
});
test('confirmed admission retains the original time and stable deduplication key on retries',async()=>{
  const f=fixture();
  await enqueueMarketingConversions('e1','ADMISSION',f.db);
  const first=[...f.ledger.values()][0];
  f.enquiry.admittedAt=new Date();
  await enqueueMarketingConversions('e1','ADMISSION',f.db);
  assert.equal(f.ledger.size,1);
  assert.equal([...f.ledger.values()][0],first);
  assert.equal(first.payload.conversionTime,'2026-12-11T10:00:00.000Z');
  assert.equal(first.deduplicationKey,'GOOGLE_ADS:ADMISSION:ENQ-SYNTHETIC-CONFIRMED');
});
test('recovery requires a confirmed admission, completed documents and linked student at the database boundary',async()=>{
  const f=fixture();
  await enqueuePendingAdmissionConversions(10,f.db);
  assert.deepEqual(f.filter().admission,{is:{status:'CONFIRMED',documentsComplete:true,studentId:{not:null}}});
});
test('a queued legacy admission waits without consuming an attempt or calling a provider; manual retry is refused',async()=>{
  const job={id:'j1',enquiryId:'e1',eventType:'ADMISSION',provider:'GOOGLE_ADS',status:'PENDING',attempts:2,payload:{enquiryNumber:'immutable'}};
  const original=JSON.stringify(job.payload); const updates=[];
  const db={enquiry:{findUnique:async()=>({status:'ADMITTED',admission:null})},marketingConversionJob:{updateMany:async()=>({count:1}),findMany:async()=>[{id:'j1'}],findUnique:async()=>job,update:async({data})=>{updates.push(data);Object.assign(job,data);}},$transaction:async()=>{throw Error('No provider or transaction should run');}};
  assert.deepEqual(await processAdmissionConversionQueue({},db),{processed:1,sent:0,dead:0,googleSent:0,metaSent:0});
  assert.equal(job.attempts,2);
  assert.equal(job.lastError,'awaiting_confirmed_admission');
  assert.equal(job.lockedBy,null);
  assert.equal(JSON.stringify(job.payload),original);
  assert.equal(await retryMarketingConversion('j1',null,db),false);
  assert.equal(updates.length,1);
});

import assert from 'node:assert/strict';
import test from 'node:test';
import { getAdmissionsCampaignMetadata, getAdmissionsMessageTheme, getAdmissionsEnquiry } from '../lib/website/admissionsCampaign.ts';
import { earlyStartOffer } from '../lib/website/admissionsSession.ts';

test('message matching accepts only the named play-school theme and cannot echo arbitrary query text',()=>{
  assert.equal(getAdmissionsMessageTheme({intent:['play-school','preschool']}),'play-school');
  assert.equal(getAdmissionsMessageTheme({intent:'<script>bad</script>'}),'preschool');
  assert.match(getAdmissionsCampaignMetadata({intent:'play-school'}).title,/Play School in Dwarka Sector 12/);
  assert.match(getAdmissionsCampaignMetadata({}).title,/Preschool in Dwarka Sector 12/);
  assert.doesNotMatch(JSON.stringify(getAdmissionsCampaignMetadata({intent:'injected-value'})),/injected-value/);
});
test('daycare takes precedence over a preschool theme without inheriting the preschool promotion',()=>{
  const metadata=getAdmissionsCampaignMetadata({programme:'daycare',intent:'play-school'});
  assert.match(metadata.title,/Daycare/);
  assert.match(metadata.description,/12:30 PM to 7 PM/);
  assert.doesNotMatch(JSON.stringify(metadata),/30%|Summer Camp|Tuition Begins/);
  assert.deepEqual(getAdmissionsEnquiry({programme:'daycare',intent:'play-school'}),{initialProgramme:'DAYCARE',initialEnquiryType:'DAYCARE'});
});
test('public offer terms state December eligibility, attendance conditions and daycare exclusion without amounts',()=>{
  const text=JSON.stringify(earlyStartOffer);
  assert.match(text,/December 2026 for a January start/);
  assert.match(text,/working days, holidays/);
  assert.match(text,/do not apply to daycare/);
  assert.match(text,/Tuition Begins in March 2027/);
  assert.doesNotMatch(text,/₹|\b(?:INR|Rs\.?|rupees)\b|\b\d[\d,]*\s*(?:per month|\/month)|limited number|limited-seat/i);
});

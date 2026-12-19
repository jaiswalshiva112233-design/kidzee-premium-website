import assert from "node:assert/strict";
import test from "node:test";
import { evaluateConsentState, googleAdsLeadPayload, googleAdsPageConfig, configureGoogleConsentMode } from "../lib/marketing/consent.ts";
import { ensureGoogleTagQueue } from "../lib/marketing/googleTagQueue.ts";
import { admissionReceipt, dispatchSavedEnquiry, sendAdmissionMeasurement } from "../lib/marketing/admissionMeasurement.ts";

test("approved adult hash is confined to Ads events, with a single labelled conversion", () => {
  const sent = [];
  const digest = "a".repeat(64);
  const payload = {send_to:"AW-123456/lead", transaction_id:"SYNTHETIC"};
  sendAdmissionMeasurement((...cmd)=>sent.push(cmd), payload, {canMeasure:true, parentPhoneDigest:digest}, true);
  assert.deepEqual(sent.map(cmd=>[cmd[1],cmd[2].send_to]), [["form_submit","AW-123456"],["conversion","AW-123456/lead"]]);
  assert.deepEqual(sent[0][2].user_data,{sha256_phone_number:digest});
  assert.equal(sent[1][2].transaction_id,"SYNTHETIC");
  assert.ok(!("user_data" in payload));
});

test("ineligible saves, missing consent and invalid identifiers never pass a phone to Ads", () => {
  const sent = [];
  const tag = (...cmd)=>sent.push(cmd);
  const payload = {send_to:"AW-123456/lead",transaction_id:"SYNTHETIC"};
  const valid = {canMeasure:true,parentPhoneDigest:"b".repeat(64)};
  sendAdmissionMeasurement(tag,payload,{...valid,canMeasure:false},true);
  sendAdmissionMeasurement(tag,payload,{},true);
  assert.equal(sent.length,0);
  sendAdmissionMeasurement(tag,payload,valid,false);
  sendAdmissionMeasurement(tag,payload,{...valid,parentPhoneDigest:"+919000000080"},true);
  sendAdmissionMeasurement(tag,{send_to:payload.send_to},valid,true);
  sendAdmissionMeasurement(tag,payload,undefined,true);
  assert.equal(sent.length,4);
  for (const [,name,data] of sent) {
    assert.equal(name,"conversion");
    assert.ok(!("user_data" in data));
  }
});

test("a blocked matching command cannot cancel the existing lead conversion", () => {
  const sent = [];
  sendAdmissionMeasurement((_,name)=>{if(name==="form_submit")throw new Error("blocked");sent.push(name);},
    {send_to:"AW-123456/lead",transaction_id:"SYNTHETIC"},{canMeasure:true,parentPhoneDigest:"a".repeat(64)},true);
  assert.deepEqual(sent,["conversion"]);
});

test("the analytics event never carries private matching fields and the receipt expires synchronously", t => {
  const event = new CustomEvent("kidzee:website-event",{detail:{eventType:"FORM_SUBMITTED"}});
  const receipt = {canMeasure:true,parentPhoneDigest:"b".repeat(64)};
  const previous = globalThis.window;
  t.after(()=>{if(previous===undefined)delete globalThis.window;else globalThis.window=previous;});
  globalThis.window = {dispatchEvent(e) {
    assert.deepEqual(admissionReceipt(e),receipt);
    assert.deepEqual(e.detail,{eventType:"FORM_SUBMITTED"});
    assert.equal(admissionReceipt(new Event("other")),undefined);
  }};
  dispatchSavedEnquiry(event,receipt);
  assert.equal(admissionReceipt(event),undefined);
});
const settings={ advertisingEnabled:true,googleAdsId:"AW-123456",googleAdsConversionLabel:"synthetic",googleAdsAdvancedConsentMode:true,googleTagManagerId:"",analyticsEnabled:true,googleAnalyticsId:"G-ABC123",metaPixelEnabled:true,metaPixelId:"123456" };
const denied={analytics:false,marketing:false};
test("consent denied loads only the direct Google Ads cookieless path, without GA4 or Meta",()=>{
  for(const consent of [null,denied]){
    const state=evaluateConsentState({settings,consent,pathname:"/admissions"});
    assert.equal(state.loadedGoogleAds,true);assert.equal(state.loadedDirectGa4,false);assert.equal(state.loadedMetaPixel,false);
    assert.equal(state.consentMode.ad_storage,"denied");assert.equal(state.consentMode.ad_user_data,"denied");
    assert.equal(state.canEmitGoogleAdsConversion,true);
  }
});
test("consent-denied conversion excludes enquiry and click identifiers from its payload and URLs",()=>{
  const payload=googleAdsLeadPayload({settings,consent:denied,enquiryNumber:"ENQ-PRIVATE",pageUrl:"https://example.com/admissions?gclid=PRIVATE_CLICK&email=private@example.com#private",referrer:"https://google.com/search?q=private"});
  assert.deepEqual(payload,{send_to:"AW-123456/synthetic",value:1,currency:"INR",page_location:"https://example.com/admissions",page_referrer:"https://google.com/search"});
  assert.equal(JSON.stringify(payload).includes("PRIVATE"),false);
  assert.equal(googleAdsPageConfig(denied,"https://example.com/?gclid=private","").allow_ad_personalization_signals,false);
});
test("default denied and redaction precede grant updates, and withdrawal sends denied again",()=>{
  const commands=[];const tag=(...args)=>commands.push(args);
  configureGoogleConsentMode(tag,{analytics:true,marketing:true});
  assert.equal(commands[0][1],"default");assert.equal(commands[0][2].ad_user_data,"denied");
  assert.deepEqual(commands[1],["set","ads_data_redaction",true]);
  assert.deepEqual(commands[2],["set","url_passthrough",false]);
  assert.equal(commands[3][2].ad_user_data,"granted");
  configureGoogleConsentMode(tag,denied,true);
  assert.equal(commands.at(-1)[2].ad_user_data,"denied");
  assert.equal(commands.filter(c=>c[1]==="default").length,1);
});
test("admin, staff, disabled integrations and unreviewed GTM containers cannot use the denied path",()=>{
  for(const args of [{settings,pathname:"/admin"},{settings,pathname:"/api/test"},{settings,pathname:"/",staffExcluded:true},{settings:{...settings,advertisingEnabled:false},pathname:"/"},{settings:{...settings,googleTagManagerId:"GTM-ABC123"},pathname:"/"}]) {
    assert.equal(evaluateConsentState({...args,consent:denied}).canEmitGoogleAdsConversion,false);
  }
  assert.equal(evaluateConsentState({settings:{...settings,googleAdsAdvancedConsentMode:false},consent:denied,pathname:"/"}).loadedGoogleAds,false);
});
test("granted conversions retain deduplication while malformed or admin-page events are rejected",()=>{
  const input={settings,consent:{analytics:true,marketing:true},enquiryNumber:"ENQ-SYNTHETIC",pageUrl:"https://example.com/admissions",referrer:""};
  assert.equal(googleAdsLeadPayload(input).transaction_id,"ENQ-SYNTHETIC");
  assert.equal(googleAdsLeadPayload({...input,enquiryNumber:""}),null);
  assert.equal(googleAdsLeadPayload({...input,pageUrl:"https://example.com/admin"}),null);
});

test("real Google command queue entries use Arguments, not rest-parameter arrays",()=>{
  const target={};
  const tag=ensureGoogleTagQueue(target);
  configureGoogleConsentMode(tag,{analytics:true,marketing:true});
  tag('js',new Date('2026-11-16T00:00:00Z'));
  tag('config','G-SYNTHETIC',{send_page_view:false});
  tag('config','AW-123456',{send_page_view:false});
  tag('event','page_view',{page_location:'https://example.com/admissions'});
  const accepted=target.dataLayer.filter(command=>Object.prototype.toString.call(command)==='[object Arguments]');
  assert.equal(accepted.length,8,'Every consent, config and event command must be recognized');
  assert.ok(accepted.every(command=>!Array.isArray(command)));
  assert.equal(accepted[0][0],'consent');
  assert.equal(accepted[0][1],'default');
  assert.equal(accepted[3][2].ad_user_data,'granted');
  assert.deepEqual(Array.from(accepted[6]),['config','AW-123456',{send_page_view:false}]);
  assert.equal(accepted[7][1],'page_view');
});

test("Google queue setup preserves existing entries and an existing tag implementation",()=>{
  const initialEvent={event:'existing_event'};
  const layer=[initialEvent];
  const target={dataLayer:layer};
  const tag=ensureGoogleTagQueue(target);
  assert.equal(ensureGoogleTagQueue(target),tag);
  assert.equal(target.dataLayer,layer);
  assert.equal(layer[0],initialEvent);
  tag('config','AW-123456');
  assert.equal(layer.length,2);
  const existingTag=()=>{};
  const existing={dataLayer:layer,gtag:existingTag};
  assert.equal(ensureGoogleTagQueue(existing),existingTag,'Do not replace a provider-owned tag or replay queued events');
});

test("Google queue forwards callbacks and values unchanged through its live push hook",()=>{
  const target={};
  const tag=ensureGoogleTagQueue(target);
  const received=[];
  target.dataLayer.push=command=>{received.push(command);return received.length;};
  const callback=()=>{};
  const config={phone_conversion_number:'+919000000000',phone_conversion_callback:callback};
  tag('config','AW-123456/synthetic-call',config);
  assert.equal(Object.prototype.toString.call(received[0]),'[object Arguments]');
  assert.equal(received[0][2],config);
  assert.equal(received[0][2].phone_conversion_callback,callback);
});

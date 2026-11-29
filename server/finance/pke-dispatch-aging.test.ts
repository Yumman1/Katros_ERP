import {test} from "node:test";
import assert from "node:assert/strict";
import {dispatchClock} from "./pke-dispatch-aging";

test("PKE credit starts at release, with elapsed days measured at Karachi midnight",()=>{
  const release=new Date("2026-11-19T18:55:00Z");
  assert.equal(dispatchClock(null,20).elapsed,null);
  assert.equal(dispatchClock(release,20,release).elapsed,0);
  assert.equal(dispatchClock(release,20,new Date("2026-11-19T19:05:00Z")).elapsed,1);
  assert.equal(dispatchClock(release,20,new Date("2026-12-09T12:00:00Z")).overdue,0);
  assert.equal(dispatchClock(release,20,new Date("2026-12-10T12:00:00Z")).overdue,1);
  assert.equal(dispatchClock(release,null).due,null);
});

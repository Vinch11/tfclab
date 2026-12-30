import assert from "node:assert/strict";
import test from "node:test";
import {selectActivity, corroborate, calendarAction} from "./emptyRecordCalendar.mjs";
const row = {user:"fixture", sport:"bike", id:"trn_fixture", date_start:"2026-10-12",
  duration:{unit:{untrusted_text:"s"}, value:1200}};
const select = rows => selectActivity({complete:true, rows}, "fixture", "bike");

test("only complete, scoped, unambiguous calendars support an absence", () => {
  assert.equal(select([]).state, "no_session");
  assert.equal(select([{...row,sport:"run"}]).state, "no_session");
  assert.equal(selectActivity({complete:false,rows:[]}, "fixture","bike").state, "indeterminate");
  for (const change of [{user:"other"}, {restricted:true}, {date_start:"2026-11-31"}, {sport:null}])
    assert.equal(select([{...row,...change}]).state, "indeterminate");
  assert.equal(select([row,row]).state, "indeterminate");
});

test("longest documented duration, deterministic ties and unknown units", () => {
  const unknown = {...row,id:"trn_unknown",duration:{unit:"min",value:1200}};
  const earlier = {...row,id:"trn_earlier",date_start:"2026-09-20"};
  assert.equal(select([unknown,row,earlier]).row.id,earlier.id);
  assert.equal(corroborate(select([unknown]),unknown),"session_only");
  assert.equal(corroborate(select([row]),row),"session_20min_or_longer");
  for (const change of [{restriction:"withheld"},{sport:"run"},{id:"trn_other"},
      {user:"other"},{date_start:"2026-10-13"},{duration:{unit:"s",value:1199}}])
    assert.equal(corroborate(select([row]),{...row,...change}),"indeterminate");
});

test("calendar can only describe a session, abstain or request source verification", () => {
  for (const [result,action] of Object.entries({session_20min_or_longer:"describe_session_duration",
    session_only:"describe_participation",no_session:"abstain_on_selected_calendar",
    indeterminate:"verify_source",unrecognized:"verify_source"}))
    assert.equal(calendarAction(result),action);
});

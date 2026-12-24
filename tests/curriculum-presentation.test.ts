import test from "node:test";
import assert from "node:assert/strict";
import {collapseContext,displayPrompt,presentationRole} from "../src/core/curriculum/presentation";

test("presentation metadata is opt-in and oral/context are not exercises",()=>{
  assert.equal(presentationRole(), "exercise");
  assert.equal(presentationRole({role:"oral"}), "oral");
  assert.equal(presentationRole({role:"context"}), "context");
});
test("only linked non-passage context can collapse",()=>{
  assert.equal(collapseContext({role:"context",target:"i1",category:"table"}),true);
  for(const category of ["passage-context","dialogue-context"]){
    assert.equal(collapseContext({role:"context",target:"i1",category}),false);
  }
  assert.equal(collapseContext({role:"context"}),false);
  assert.equal(collapseContext({role:"oral",target:"i1"}),false);
});
test("writing line compaction preserves blank runs and source string",()=>{
  const source="我__________。你＿＿＿＿＿＿吗？____";
  assert.equal(displayPrompt(source),"我____。你____吗？____");
  assert.equal(source,"我__________。你＿＿＿＿＿＿吗？____");
});

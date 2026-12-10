import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
test("shared CI does not reference deployment or database secrets",()=>{
 const ci=readFileSync(".github/workflows/ci.yml","utf8");
 assert.match(ci,/permissions:\s*\r?\n\s*contents: read/);
 assert.doesNotMatch(ci,/secrets\.|pull_request_target|workflow_run|vercel deploy|db:migrate|db:push/);
 const template=readFileSync(".env.example","utf8");
 assert.match(template,/DATABASE_URL=postgresql:\/\/postgres:postgres@127\.0\.0\.1:55439\/postgres/);
 assert.match(template,/NEXT_PUBLIC_SUPABASE_URL=http:\/\/127\.0\.0\.1:55441/);
 assert.doesNotMatch(template,/supabase\.co|SERVICE_ROLE|sb_secret_|GEMINI_API_KEY/);
});

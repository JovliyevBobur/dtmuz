// @vitest-environment node
import postgres from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const connection = process.env["SUPABASE_DB_URL"];
// The sandbox database connection cannot impersonate authenticated users.
// Verify the deployed authorization definition and grants without elevating it.
const sql = connection ? postgres(connection, { max: 1, connect_timeout: 10 }) : null;
let policy = "";
let helper = "";
let roles: string[] = [];

describe.skipIf(!sql)("Deployed question asset authorization", () => {
  beforeAll(async () => {
    if (!sql) throw new Error("Database connection required");
    const [row] = await sql`select qual, roles from pg_policies where schemaname='storage'
      and tablename='objects' and policyname='signed in read question assets'`;
    const [fn] =
      await sql`select pg_get_functiondef('public.can_read_question_asset(text)'::regprocedure) as definition`;
    if (!row || !fn) throw new Error("Question asset authorization missing");
    policy = String(row["qual"]);
    helper = String(fn["definition"]);
    roles = row["roles"];
  }, 30000);
  afterAll(async () => {
    await sql?.end();
  });

  it("binds image reads to the caller rather than merely requiring sign-in", () => {
    expect(roles).toEqual(["authenticated"]);
    expect(policy).toMatch(/owner_id\s*=.*auth\.uid\(\)/s);
    expect(policy).toContain("can_read_question_asset(name)");
    expect(policy).toContain("bucket_id = 'question-assets'");
  });
  it("requires an assigned question in the current user’s attempt", () => {
    expect(helper).toContain("aq.question_id = q.id AND a.user_id = auth.uid()");
    expect(helper).toContain("q.image_path = p_path");
    expect(helper).toContain("o.question_id = q.id AND o.image_path = p_path");
  });
  it("keeps staff authorization scoped to the test set", () => {
    expect(helper).toContain("can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')");
    expect(helper).toContain("can_on_test_set(auth.uid(), q.test_set_id, 'tests.review')");
  });
  it("respects review settings for completed attempts without blocking active exams", () => {
    expect(helper).toMatch(/a\.status = 'in_progress' OR COALESCE\([\s\S]*value->>'show_review'/);
  });
  it("prevents anonymous callers from executing the access helper", async () => {
    if (!sql) throw new Error("Database connection required");
    const [row] =
      await sql`select has_function_privilege('anon','public.can_read_question_asset(text)','EXECUTE') as anonymous,
      has_function_privilege('authenticated','public.can_read_question_asset(text)','EXECUTE') as authenticated`;
    expect(row?.["anonymous"]).toBe(false);
    expect(row?.["authenticated"]).toBe(true);
  });
});

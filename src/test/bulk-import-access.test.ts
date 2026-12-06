// @vitest-environment node
import postgres from 'postgres';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const connection = process.env['SUPABASE_DB_URL'];
const sql = connection ? postgres(connection, { max: 1, connect_timeout: 10 }) : null;
let definition = '';
describe.skipIf(!sql)('Deployed bulk import safeguards', () => {
  beforeAll(async () => {
    if (!sql) throw new Error('Database connection required');
    const [row] = await sql`select pg_get_functiondef('public.bulk_import_test_questions(uuid,text,jsonb,uuid)'::regprocedure) as definition`;
    if (!row) throw new Error('Bulk import function missing');
    definition = String(row['definition']);
  });
  afterAll(async () => { await sql?.end(); });
  it('requires a signed-in caller with scoped test management permission', () => {
    expect(definition).toContain('v_user IS NULL');
    expect(definition).toContain("public.has_permission(v_user, 'tests.manage')");
    expect(definition).toContain('public.can_access_subject(v_user, p_subject)');
    expect(definition).toContain("public.can_on_test_set(v_user,v_set,'tests.manage')");
  });
  it('enforces exactly 10 or 30 questions and refuses to overwrite existing content', () => {
    expect(definition).toContain('v_count NOT IN (10,30) OR v_count <> v_expected');
    expect(definition).toContain('BULK_IMPORT_NOT_EMPTY');
    expect(definition).toContain("v_status IN ('active','archived','processing')");
  });
  it('never grants anonymous callers access to the bulk write', async () => {
    if (!sql) throw new Error('Database connection required');
    const [row] = await sql`select has_function_privilege('anon','public.bulk_import_test_questions(uuid,text,jsonb,uuid)','EXECUTE') as anonymous, has_function_privilege('authenticated','public.bulk_import_test_questions(uuid,text,jsonb,uuid)','EXECUTE') as authenticated`;
    expect(row?.['anonymous']).toBe(false);
    expect(row?.['authenticated']).toBe(true);
  });
});
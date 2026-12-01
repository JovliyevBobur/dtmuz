import { describe, expect, it } from 'vitest';
import { avatarValidation, deletionReasonSchema, profileNameSchema } from '@/lib/account-data';
import { canManageUser, subjectSchema, type AdminAccess } from '@/lib/admin-data';

describe('Account validation', () => {
  it('accepts supported images through the 5 MB limit', () => {
    expect(avatarValidation({type:'image/png',size:5*1024*1024})).toBeNull();
    expect(avatarValidation({type:'image/png',size:5*1024*1024+1})).not.toBeNull();
  });
  it('rejects executable image formats and empty files', () => {
    expect(avatarValidation({type:'image/svg+xml',size:100})).not.toBeNull();
    expect(avatarValidation({type:'image/jpeg',size:0})).not.toBeNull();
  });
  it('keeps profile names within 120 characters', () => {
    expect(profileNameSchema.safeParse('a'.repeat(120)).success).toBe(true);
    expect(profileNameSchema.safeParse('a'.repeat(121)).success).toBe(false);
    expect(profileNameSchema.safeParse('  ').success).toBe(false);
  });
  it('allows an optional deletion reason with a 1000-character limit', () => {
    expect(deletionReasonSchema.safeParse('').success).toBe(true);
    expect(deletionReasonSchema.safeParse('a'.repeat(1000)).success).toBe(true);
    expect(deletionReasonSchema.safeParse('a'.repeat(1001)).success).toBe(false);
  });
});
describe('Existing administrator safeguards', () => {
  const access: Pick<AdminAccess,'superAdmin'|'users.manage'> = {superAdmin:false,'users.manage':true};
  it('does not offer self-blocking', () => {
    expect(canManageUser('same',{id:'same',roles:['admin']},access)).toBe(false);
  });
  it('does not let an ordinary admin block a Super Admin', () => {
    expect(canManageUser('admin',{id:'super',roles:['super_admin']},access)).toBe(false);
  });
  it('requires user management permission', () => {
    expect(canManageUser('admin',{id:'user',roles:['user']},{superAdmin:false,'users.manage':false})).toBe(false);
    expect(canManageUser('admin',{id:'user',roles:['user']},access)).toBe(true);
  });
  const draft = {name:'Matematika',description:'',category:'compulsory',icon_key:'calculator',sort_order:0,compulsory_question_count:30,is_active:false,is_archived:false};
  it('limits one compulsory subject to 30 questions', () => {
    expect(subjectSchema.safeParse(draft).success).toBe(true);
    expect(subjectSchema.safeParse({...draft,compulsory_question_count:31}).success).toBe(false);
  });
  it('keeps main subjects outside the compulsory allocation', () => {
    expect(subjectSchema.safeParse({...draft,category:'main',compulsory_question_count:0}).success).toBe(true);
    expect(subjectSchema.safeParse({...draft,category:'main',compulsory_question_count:10}).success).toBe(false);
  });
});
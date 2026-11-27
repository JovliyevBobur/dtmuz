import { describe,it,expect } from 'vitest';
import { computeScore } from '@/lib/score';
import { EXAM } from '@/lib/brand';
import { examStartAllowed,type Readiness } from '@/lib/exam-data';
import { questionDraftSchema } from '@/lib/test-editor';
describe('Exam rules',()=>{
 it('awards exactly 3.1 for a correct first-block answer',()=>expect(computeScore(1,0,0)).toBe(3.1));
 it('awards exactly 2.1 for a correct second-block answer',()=>expect(computeScore(0,1,0)).toBe(2.1));
 it('awards exactly 1.1 for a correct compulsory answer',()=>expect(computeScore(0,0,1)).toBe(1.1));
 it('caps a fully correct 90-question exam at 189',()=>expect(computeScore(30,30,30)).toBe(189));
 it('does not deduct marks for unanswered or incorrect answers',()=>expect(computeScore(0,0,0)).toBe(0));
 it('uses 120 minutes',()=>expect(EXAM.minutes).toBe(120));
 it('requires two different main subjects',()=>{const r:Readiness={main:[{id:'a',name:'Math',icon_key:'',available_sets:1},{id:'b',name:'Physics',icon_key:'',available_sets:1}],compulsory:[{id:'c',name:'Compulsory',icon_key:'',available_sets:1}],compulsory_total:30};expect(examStartAllowed('a','a',r)).toBe(false);expect(examStartAllowed('a','b',r)).toBe(true);});
 it('rejects incomplete A/B/C/D variants',()=>expect(questionDraftSchema.safeParse({body:'Question',options:{A:'One',B:'Two',C:'Three',D:''},correct:'A'}).success).toBe(false));
});

import { candidateReviewMessages, messages, translate } from './messages';
import { UI_LANGUAGES } from './types';

describe('localized Profile and usage-policy copy', () => {
  it.each(UI_LANGUAGES)('has policy draft copy for %s', ({ code }) => {
    expect(translate(code, 'policyTitle')).toBeTruthy();
    expect(translate(code, 'draft')).toBeTruthy();
    expect(translate(code, 'policyIntro')).toBeTruthy();
  });

  it('keeps Japanese UI code distinct from the AI explanation code', () => {
    expect(UI_LANGUAGES.map((language) => language.code)).toEqual(['ja', 'vi', 'my', 'ne', 'id', 'km']);
    expect(UI_LANGUAGES.some((language) => (language.code as string) === 'ja_simple')).toBe(false);
  });

  it.each(UI_LANGUAGES)('has complete authentication copy for %s', ({ code }) => {
    expect(translate(code, 'checkingSession')).toBeTruthy();
    expect(translate(code, 'signIn')).toBeTruthy();
    expect(translate(code, 'createAccount')).toBeTruthy();
    expect(translate(code, 'passwordMinimum')).toBeTruthy();
    expect(translate(code, 'passwordsMismatch')).toBeTruthy();
    expect(translate(code, 'backToSignIn')).toBeTruthy();
  });

  it.each(UI_LANGUAGES)('interpolates complete messages for %s', ({ code }) => {
    expect(translate(code, 'welcomeUser', { name: 'Lan' })).not.toContain('{name}');
    expect(translate(code, 'taskCount', { count: 3 })).not.toContain('{count}');
  });

  it.each(UI_LANGUAGES)('keeps the same message keys for %s', ({ code }) => {
    expect(Object.keys(messages[code]).sort()).toEqual(Object.keys(messages.ja).sort());
    expect(Object.keys(candidateReviewMessages[code]).sort()).toEqual(Object.keys(candidateReviewMessages.ja).sort());
    expect(Object.values(candidateReviewMessages[code]).every((message) => message.trim().length > 0)).toBe(true);
    for (const key of Object.keys(candidateReviewMessages.ja) as Array<keyof typeof candidateReviewMessages.ja>) {
      expect(translate(code, key)).not.toBe(key);
    }
  });

  it.each(UI_LANGUAGES)('has localized payment and task prompts for %s', ({ code }) => {
    expect(translate(code, 'addPaymentPlan')).toBeTruthy();
    expect(translate(code, 'deleteAllHistoryBody', { count: 2 })).not.toContain('{count}');
    expect(translate(code, 'monthCellA11y', { title: 'Rent', month: 'Dec 2026' })).not.toContain('{');
    expect(translate(code, 'daysBeforeDue', { days: 3 })).not.toContain('{days}');
  });

  it.each(UI_LANGUAGES)('localizes AI results and task candidate review for %s', ({ code }) => {
    expect(translate(code, 'aiExplanationTitle')).toBeTruthy();
    expect(translate(code, 'taskComboTogether')).toBeTruthy();
    expect(translate(code, 'pageValue', { page: 2 })).not.toContain('{page}');
    expect(translate(code, 'documentDeadlineValue', { date: '2026-12-10' })).not.toContain('{date}');
    expect(translate(code, 'selectCandidateA11y', { title: 'Renew card' })).not.toContain('{title}');
  });
});

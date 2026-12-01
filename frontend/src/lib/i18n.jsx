import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const he = {
  appName: 'SufgaVote',
  contest: 'תחרות הסופגניות',
  langToggle: 'EN',

  // Common
  loading: 'רגע, מטגנים…',
  retry: 'נסו שוב',
  save: 'שמירה',
  saving: 'שומרים…',
  cancel: 'ביטול',
  close: 'סגירה',
  back: 'חזרה',
  next: 'הבא',
  edit: 'עריכה',
  delete: 'מחיקה',
  copy: 'העתקה',
  copied: 'הועתק!',
  signOut: 'יציאה',
  optional: 'לא חובה',
  networkError: 'אין חיבור לשרת. בדקו את האינטרנט ונסו שוב.',
  genericError: 'משהו השתבש. נסו שוב.',
  serverWaking: 'השרת מתעורר… זה יכול לקחת עד דקה בפעם הראשונה.',

  // Countdown
  days: 'ימים',
  hours: 'שעות',
  minutes: 'דקות',
  seconds: 'שניות',
  untilContest: 'עד התחרות',
  untilVotingEnds: 'עד סוף ההצבעה',

  // Home
  heroTag: 'ההרשמה המוקדמת פתוחה!',
  heroTitle: 'תחרות הסופגניות',
  heroSubtitle: 'נרשמים כזוג, אופים סופגניה אחת מטורפת, וכולם מצביעים. מי ייקח את הגביע השנה?',
  registerCta: 'להרשמה לתחרות',
  myEntryCta: 'הסופגניה שלנו',
  haveCode: 'כבר נרשמתם?',
  signInWithCode: 'כניסה עם הקוד',
  registeredCount: '{n} זוגות כבר נרשמו',
  registeredCountOne: 'זוג אחד כבר נרשם',
  registeredCountZero: 'היו הזוג הראשון שנרשם!',
  spotsLeft: 'נשארו {n} מקומות',
  howItWorks: 'איך זה עובד?',
  step1Title: 'נרשמים',
  step1Body: 'רק השמות שלכם – ומקבלים קוד אישי. את הסופגניה מגדירים אחר כך.',
  step2Title: 'אופים',
  step2Body: 'מביאים את הסופגניה לערב התחרות. אפשר להעלות תמונה עד אז.',
  step3Title: 'מצביעים',
  step3Body: 'כל זוג מדרג את כל הסופגניות (חוץ משלו) בטעם, יצירתיות והגשה.',
  categoriesTitle: 'שלוש קטגוריות, גביע אחד',
  registrationFull: 'ההרשמה מלאה',
  registrationClosed: 'ההרשמה נסגרה',
  phasePreTitle: 'ההרשמה נסגרה – נתראה בתחרות!',
  phasePreBody: 'עדיין אפשר לעדכן את פרטי הסופגניה ולהעלות תמונה.',
  phaseVotingTag: 'ההצבעה פתוחה!',
  phaseVotingTitle: 'הגיע הזמן להצביע',
  phaseVotingBody: 'טעמתם הכל? היכנסו עם הקוד שלכם ודרגו.',
  voteNow: 'להצבעה',
  phaseClosedTitle: 'ההצבעה נסגרה',
  phaseClosedBody: 'סופרים קולות… התוצאות יוכרזו בקרוב.',
  phaseResultsTitle: 'יש לנו מנצחים!',
  seeResults: 'לתוצאות',
  eventWhen: 'מתי',
  eventWhere: 'איפה',
  locationTbd: 'פרטים בקרוב',

  // Categories
  cat_taste: 'טעם',
  cat_creativity: 'יצירתיות',
  cat_presentation: 'הגשה',
  catHint_taste: 'איזו הכי טעימה?',
  catHint_creativity: 'איזו הכי מקורית ומפתיעה?',
  catHint_presentation: 'איזו נראית הכי מושקעת?',

  // Register
  registerTitle: 'הרשמה מוקדמת',
  registerSubtitle: 'רק השמות שלכם – ואתם בפנים. את שם הסופגניה והתמונה מוסיפים מתי שבא לכם.',
  partner1: 'שם בן/בת הזוג הראשון',
  partner2: 'שם בן/בת הזוג השני',
  partnerPlaceholder1: 'למשל: דנה',
  partnerPlaceholder2: 'למשל: יוני',
  sufganiaName: 'שם הסופגניה',
  sufganiaPlaceholder: 'למשל: ריבת חלב ומלח ים',
  sufganiaHint: 'עוד לא החלטתם? אפשר להשאיר ריק ולהוסיף אחר כך',
  description: 'כמה מילים עליה',
  descriptionPlaceholder: 'מה יש בפנים? מה מיוחד בה?',
  photo: 'תמונה של הסופגניה',
  photoHint: 'אפשר להוסיף עכשיו או בהמשך',
  addPhoto: 'הוספת תמונה',
  changePhoto: 'החלפת תמונה',
  removePhoto: 'הסרה',
  submitRegistration: 'הרשמה',
  registering: 'נרשמים…',
  errNames: 'צריך את שני השמות',
  errSufganiaName: 'תנו לסופגניה שם',
  errDuplicateName: 'זוג בשם הזה כבר רשום. אם זה אתם – היכנסו עם הקוד.',
  errRegistrationClosed: 'ההרשמה כבר נסגרה',
  errRegistrationFull: 'ההרשמה מלאה',
  errPhotoTooLarge: 'התמונה גדולה מדי',

  // Registration success
  successTitle: 'נרשמתם! 🎉',
  successBody: 'זה הקוד האישי שלכם. תצטרכו אותו כדי להצביע בערב התחרות.',
  yourCode: 'הקוד שלכם',
  shareWhatsapp: 'שליחה לעצמנו בוואטסאפ',
  whatsappText: 'הקוד שלנו לתחרות הסופגניות: {code}\nכניסה: {url}',
  saveCodeHint: 'צלמו מסך או שלחו לעצמכם. הטלפון הזה יזכור אתכם.',
  continueToEntry: 'לסופגניה שלנו',

  // Login
  loginTitle: 'כניסה עם קוד',
  loginSubtitle: 'הקוד בן 6 התווים שקיבלתם בהרשמה',
  loginButton: 'כניסה',
  loggingIn: 'נכנסים…',
  errBadCode: 'הקוד לא נמצא. בדקו אותו ונסו שוב.',
  errTooMany: 'יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.',
  lostCode: 'איבדתם את הקוד? פנו למארגנים.',
  notRegistered: 'עוד לא נרשמתם?',

  // My entry
  hello: 'היי {name}!',
  entryNumber: 'סופגניה מס׳ {n}',
  statusRegistered: 'אתם רשומים לתחרות',
  noPhotoYet: 'עוד אין תמונה',
  addPhotoNudge: 'הוסיפו תמונה כדי שכולם יזהו את הסופגניה שלכם בהצבעה',
  nameNudge: 'עוד לא נתתם שם לסופגניה. יש לכם עד ערב התחרות!',
  addName: 'לתת שם לסופגניה',
  editEntry: 'עריכת הפרטים',
  entryLocked: 'הפרטים ננעלו – ההצבעה התחילה.',
  saved: 'נשמר!',
  photoUploaded: 'התמונה עלתה!',
  uploading: 'מעלים…',
  showCode: 'הקוד שלנו',
  contestDay: 'יום התחרות',
  signOutConfirm: 'לצאת? תצטרכו את הקוד כדי להיכנס שוב.',

  // Voting
  votingTitle: 'דירוג',
  stepOf: 'שלב {n} מתוך {total}',
  tapToRank: 'הקישו על הסופגניות לפי הסדר – מהטובה ביותר',
  yourRanking: 'הדירוג שלכם',
  leftToRank: 'נשארו לדרג',
  allRanked: 'דירגתם את כולן! אפשר לגרור כדי לשנות סדר.',
  dragHint: 'גררו מהידית כדי לשנות סדר',
  tapToRemove: 'הקישו שוב כדי להוציא מהדירוג',
  rankThemAll: 'דרגו את כולן כדי להמשיך',
  resetCategory: 'איפוס',
  copyFrom: 'אותו סדר כמו ב{cat}',
  review: 'סיכום',
  reviewTitle: 'הכל נראה טוב?',
  notesTitle: 'מילה טובה לאופים',
  reviewBody: 'אנונימי ולא חובה – האופים יראו את זה אחרי ההכרזה.',
  leaveNote: 'מילה טובה לאופים…',
  submitBallot: 'שליחת ההצבעה',
  updateBallot: 'עדכון ההצבעה',
  submitting: 'שולחים…',
  votedTitle: 'הצבעתם! 🍩',
  votedBody: 'תודה! אפשר לשנות את ההצבעה עד שהיא נסגרת.',
  changeVote: 'שינוי ההצבעה',
  votingClosedTitle: 'ההצבעה עוד לא פתוחה',
  votingClosedBody: 'נפתח את ההצבעה בערב התחרות, אחרי שכולם יטעמו.',
  votingEndedTitle: 'ההצבעה נסגרה',
  votingEndedBody: 'תודה שהשתתפתם! התוצאות יוכרזו בקרוב.',
  nothingToVote: 'אין עדיין סופגניות להצבעה',
  errIncomplete: 'צריך לדרג את כל הסופגניות בכל הקטגוריות',
  errVotingClosed: 'ההצבעה נסגרה',
  details: 'פרטים',
  rankLabel: 'מקום {n}',
  entriesUpdated: 'רשימת הסופגניות התעדכנה – בדקו את הדירוג',

  // Results
  resultsTitle: 'התוצאות',
  resultsSubtitle: 'תודה לכל האופים והטועמים!',
  points: 'נק׳',
  outOf30: 'מתוך 30',
  categoryWinners: 'מנצחי הקטגוריות',
  fullRanking: 'הדירוג המלא',
  nicewords: 'מה אמרו עליה',
  by: 'של {name}',
  resultsNotYet: 'התוצאות עוד לא פורסמו',
  you: 'אתם!',

  // Admin
  adminTitle: 'ניהול התחרות',
  adminPassword: 'סיסמת מנהל',
  errBadPassword: 'סיסמה שגויה',
};

const en = {
  appName: 'SufgaVote',
  contest: 'Sufganiot Contest',
  langToggle: 'עב',

  loading: 'Frying…',
  retry: 'Try again',
  save: 'Save',
  saving: 'Saving…',
  cancel: 'Cancel',
  close: 'Close',
  back: 'Back',
  next: 'Next',
  edit: 'Edit',
  delete: 'Delete',
  copy: 'Copy',
  copied: 'Copied!',
  signOut: 'Sign out',
  optional: 'optional',
  networkError: "Can't reach the server. Check your connection and try again.",
  genericError: 'Something went wrong. Please try again.',
  serverWaking: 'Waking up the server… this can take up to a minute the first time.',

  days: 'days',
  hours: 'hours',
  minutes: 'min',
  seconds: 'sec',
  untilContest: 'until the contest',
  untilVotingEnds: 'until voting ends',

  heroTag: 'Early registration is open!',
  heroTitle: 'The Sufganiot Contest',
  heroSubtitle: 'Sign up as a couple, bake one outrageous sufgania, and everyone votes. Who takes the trophy this year?',
  registerCta: 'Register now',
  myEntryCta: 'Our sufgania',
  haveCode: 'Already registered?',
  signInWithCode: 'Sign in with your code',
  registeredCount: '{n} couples registered',
  registeredCountOne: '1 couple registered',
  registeredCountZero: 'Be the first couple to register!',
  spotsLeft: '{n} spots left',
  howItWorks: 'How it works',
  step1Title: 'Register',
  step1Body: 'Just your names – and you get a personal code. Your sufgania comes later.',
  step2Title: 'Bake',
  step2Body: 'Bring your sufgania to contest night. Add a photo any time before.',
  step3Title: 'Vote',
  step3Body: 'Every couple ranks all the sufganiot (except their own) on taste, creativity and presentation.',
  categoriesTitle: 'Three categories, one trophy',
  registrationFull: 'Registration is full',
  registrationClosed: 'Registration is closed',
  phasePreTitle: 'Registration is closed – see you at the contest!',
  phasePreBody: 'You can still update your sufgania and add a photo.',
  phaseVotingTag: 'Voting is open!',
  phaseVotingTitle: 'Time to vote',
  phaseVotingBody: 'Tasted them all? Sign in with your code and rank.',
  voteNow: 'Vote now',
  phaseClosedTitle: 'Voting is closed',
  phaseClosedBody: 'Counting the votes… results coming soon.',
  phaseResultsTitle: 'We have winners!',
  seeResults: 'See results',
  eventWhen: 'When',
  eventWhere: 'Where',
  locationTbd: 'Details soon',

  cat_taste: 'Taste',
  cat_creativity: 'Creativity',
  cat_presentation: 'Presentation',
  catHint_taste: 'Which one tastes best?',
  catHint_creativity: 'Which one is the most original?',
  catHint_presentation: 'Which one looks the most impressive?',

  registerTitle: 'Early registration',
  registerSubtitle: 'Just your names and you’re in. Add your sufgania’s name and photo whenever you like.',
  partner1: 'First partner’s name',
  partner2: 'Second partner’s name',
  partnerPlaceholder1: 'e.g. Dana',
  partnerPlaceholder2: 'e.g. Yoni',
  sufganiaName: 'Sufgania name',
  sufganiaPlaceholder: 'e.g. Dulce de leche & sea salt',
  sufganiaHint: 'Not decided yet? Leave it empty and add it later',
  description: 'A few words about it',
  descriptionPlaceholder: 'What’s inside? What makes it special?',
  photo: 'Photo of your sufgania',
  photoHint: 'Add one now or later',
  addPhoto: 'Add photo',
  changePhoto: 'Change photo',
  removePhoto: 'Remove',
  submitRegistration: 'Register',
  registering: 'Registering…',
  errNames: 'We need both names',
  errSufganiaName: 'Give your sufgania a name',
  errDuplicateName: 'A couple with this name is already registered. If that’s you – sign in with your code.',
  errRegistrationClosed: 'Registration has closed',
  errRegistrationFull: 'Registration is full',
  errPhotoTooLarge: 'That photo is too large',

  successTitle: 'You’re in! 🎉',
  successBody: 'This is your personal code. You’ll need it to vote on contest night.',
  yourCode: 'Your code',
  shareWhatsapp: 'Send to ourselves on WhatsApp',
  whatsappText: 'Our Sufganiot Contest code: {code}\nSign in: {url}',
  saveCodeHint: 'Screenshot it or send it to yourselves. This phone will remember you.',
  continueToEntry: 'Go to our sufgania',

  loginTitle: 'Sign in with your code',
  loginSubtitle: 'The 6-character code you got when registering',
  loginButton: 'Sign in',
  loggingIn: 'Signing in…',
  errBadCode: 'Code not found. Check it and try again.',
  errTooMany: 'Too many attempts. Try again in a few minutes.',
  lostCode: 'Lost your code? Ask the organizers.',
  notRegistered: 'Not registered yet?',

  hello: 'Hi {name}!',
  entryNumber: 'Sufgania #{n}',
  statusRegistered: 'You’re registered',
  noPhotoYet: 'No photo yet',
  addPhotoNudge: 'Add a photo so everyone recognises your sufgania when voting',
  nameNudge: 'Your sufgania doesn’t have a name yet. You have until contest night!',
  addName: 'Name our sufgania',
  editEntry: 'Edit details',
  entryLocked: 'Details are locked – voting has started.',
  saved: 'Saved!',
  photoUploaded: 'Photo uploaded!',
  uploading: 'Uploading…',
  showCode: 'Our code',
  contestDay: 'Contest day',
  signOutConfirm: 'Sign out? You’ll need your code to sign in again.',

  votingTitle: 'Ranking',
  stepOf: 'Step {n} of {total}',
  tapToRank: 'Tap the sufganiot in order – best first',
  yourRanking: 'Your ranking',
  leftToRank: 'Left to rank',
  allRanked: 'All ranked! Drag to change the order.',
  dragHint: 'Drag the handle to reorder',
  tapToRemove: 'Tap again to remove from ranking',
  rankThemAll: 'Rank them all to continue',
  resetCategory: 'Reset',
  copyFrom: 'Same order as {cat}',
  review: 'Review',
  reviewTitle: 'All good?',
  notesTitle: 'A kind word for the bakers',
  reviewBody: 'Anonymous and optional – bakers see it after the results.',
  leaveNote: 'A kind word for the bakers…',
  submitBallot: 'Submit my vote',
  updateBallot: 'Update my vote',
  submitting: 'Submitting…',
  votedTitle: 'You voted! 🍩',
  votedBody: 'Thanks! You can change your vote until voting closes.',
  changeVote: 'Change my vote',
  votingClosedTitle: 'Voting isn’t open yet',
  votingClosedBody: 'Voting opens on contest night, after everyone has tasted.',
  votingEndedTitle: 'Voting is closed',
  votingEndedBody: 'Thanks for taking part! Results coming soon.',
  nothingToVote: 'No sufganiot to vote on yet',
  errIncomplete: 'Please rank every sufgania in every category',
  errVotingClosed: 'Voting is closed',
  details: 'Details',
  rankLabel: 'Place {n}',
  entriesUpdated: 'The list of sufganiot changed – check your ranking',

  resultsTitle: 'Results',
  resultsSubtitle: 'Thank you to all the bakers and tasters!',
  points: 'pts',
  outOf30: 'out of 30',
  categoryWinners: 'Category winners',
  fullRanking: 'Full ranking',
  nicewords: 'What people said',
  by: 'by {name}',
  resultsNotYet: 'Results haven’t been published yet',
  you: 'You!',

  adminTitle: 'Contest admin',
  adminPassword: 'Admin password',
  errBadPassword: 'Wrong password',
};

const dictionaries = { he, en };
const LANG_KEY = 'sv.lang';

const LangContext = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem(LANG_KEY) || 'he'; } catch { return 'he'; }
  });

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'he' ? 'rtl' : 'ltr';
    try { localStorage.setItem(LANG_KEY, lang); } catch { /* ignore */ }
  }, [lang]);

  const t = useCallback((key, vars) => {
    let str = dictionaries[lang][key] ?? dictionaries.he[key] ?? key;
    if (vars) {
      for (const [k, v] of Object.entries(vars)) str = str.replaceAll(`{${k}}`, v);
    }
    return str;
  }, [lang]);

  const value = useMemo(() => ({
    lang,
    dir: lang === 'he' ? 'rtl' : 'ltr',
    t,
    toggle: () => setLang((l) => (l === 'he' ? 'en' : 'he')),
    locale: lang === 'he' ? 'he-IL' : 'en-GB',
  }), [lang, t]);

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);

/** Maps API errors to friendly, translated messages. */
export function errorMessage(t, err) {
  if (!err) return t('genericError');
  switch (err.code) {
    case 'NETWORK': return t('networkError');
    case 'BAD_CODE': return t('errBadCode');
    case 'BAD_CREDENTIALS': return t('errBadPassword');
    case 'RATE_LIMITED': return t('errTooMany');
    case 'DUPLICATE_NAME': return t('errDuplicateName');
    case 'REGISTRATION_CLOSED': return t('errRegistrationClosed');
    case 'REGISTRATION_FULL': return t('errRegistrationFull');
    case 'INCOMPLETE': return t('errIncomplete');
    case 'VOTING_CLOSED': return t('errVotingClosed');
    case 'ENTRIES_LOCKED': return t('entryLocked');
    case 'UPLOAD_ERROR': return /large/i.test(err.message) ? t('errPhotoTooLarge') : err.message;
    default: return err.message && err.status && err.status < 500 ? err.message : t('genericError');
  }
}

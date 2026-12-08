import type { Locale } from "@/lib/i18n";
import type { PostField } from "./schema";

/** Interface text for the newsroom (kept apart from the reader dictionary in lib/i18n.ts). */
export interface NewsroomStrings {
  navLink: string;
  title: string;
  intro: string;
  notConfigured: string;
  signInTitle: string;
  signInNote: string;
  email: string;
  password: string;
  signIn: string;
  signingIn: string;
  wrongCredentials: string;
  tooManyAttempts: string;
  signOut: string;
  language: string;
  languageHint: string;
  section: string;
  chooseSection: string;
  headline: string;
  summary: string;
  summaryHint: string;
  body: string;
  bodyHint: string;
  author: string;
  photo: string;
  photoHint: string;
  photoUrl: string;
  photoUrlHint: string;
  publish: string;
  publishing: string;
  published: string;
  openStory: string;
  edit: string;
  editTitle: string;
  editIntro: string;
  save: string;
  saving: string;
  /** Has a {title} placeholder. */
  saved: string;
  currentPhoto: string;
  removePhoto: string;
  /** Shown after publishing: the story's title and description in each edition. */
  metasTitle: string;
  metasNote: string;
  metaOriginal: string;
  metaPending: string;
  /** The edit page's form for custom search and share text. */
  metaEdit: string;
  metaEditTitle: string;
  metaEditIntro: string;
  metaTitleLabel: string;
  metaDescriptionLabel: string;
  metaCustom: string;
  metaSave: string;
  metaSaving: string;
  metaSaved: string;
  metaTooLong: string;
  preview: string;
  previewEmpty: string;
  previewNote: string;
  yourStories: string;
  noStories: string;
  delete: string;
  deleteTitle: string;
  /** Has a {title} placeholder for the story's headline. */
  deleteDescription: string;
  cancel: string;
  deleting: string;
  deleteFailed: string;
  errors: Record<PostField | "invalid" | "saveFailed" | "signedOut" | "missing", string>;
}

const en: NewsroomStrings = {
  navLink: "Publish news",
  title: "Newsroom",
  intro: "Write a story in English, Hindi or Punjabi, choose its section and publish it. It goes straight to the front page and its section in all three editions; the other two languages get a machine translation.",
  notConfigured: "Publishing is switched off on this server. Set DATABASE_URL and SESSION_SECRET (32+ characters) in .env.local, run pnpm db:setup and restart.",
  signInTitle: "Sign in",
  signInNote: "Welcome back! Please sign in to continue.",
  email: "Email address",
  password: "Password",
  signIn: "Continue",
  signingIn: "Signing in…",
  wrongCredentials: "That email and password don't match. Check them and try again.",
  tooManyAttempts: "Too many attempts. Wait {minutes} minutes and try again.",
  signOut: "Sign out",
  language: "Written in",
  languageHint: "The other two editions show a machine translation.",
  section: "Section",
  chooseSection: "Choose a section",
  headline: "Headline",
  summary: "Summary",
  summaryHint: "One or two sentences. Shown under the headline on the front page.",
  body: "Story",
  bodyHint: "Each new line starts a new paragraph.",
  author: "Reporter",
  photo: "Photo",
  photoHint: "JPG, PNG or WebP, up to 3 MB.",
  photoUrl: "Or paste a photo link",
  photoUrlHint: "A full link that starts with https://",
  publish: "Publish story",
  publishing: "Publishing…",
  published: "Published. “{title}” is now live on the front page.",
  openStory: "Open the story",
  edit: "Edit",
  editTitle: "Edit story",
  editIntro: "Change anything and save. The story keeps its place and publish time, and the other editions are translated again.",
  save: "Save changes",
  saving: "Saving…",
  saved: "Saved. “{title}” is updated on the site.",
  currentPhoto: "Current photo. Choose a new one or paste a link to replace it.",
  removePhoto: "Remove the photo",
  metasTitle: "How it appears in search and when shared",
  metasNote: "The title and description each edition gives search engines and social apps.",
  metaOriginal: "As written",
  metaPending: "Not translated yet: this edition shows the original until the translator answers.",
  metaEdit: "Edit search and share text",
  metaEditTitle: "Search and share text",
  metaEditIntro: "The title and description each edition gives search engines and social apps. Leave a field empty to use the automatic text, shown in grey. Your text stays when you edit the story.",
  metaTitleLabel: "Title",
  metaDescriptionLabel: "Description",
  metaCustom: "Custom",
  metaSave: "Save search and share text",
  metaSaving: "Saving…",
  metaSaved: "Saved. Each edition now uses this text.",
  metaTooLong: "Too long: keep titles to 120 and descriptions to 300 characters.",
  preview: "How it will look",
  previewEmpty: "Your headline appears here",
  previewNote: "Front-page card",
  yourStories: "Published from the newsroom",
  noStories: "Nothing published yet. Your first story will be listed here.",
  delete: "Delete",
  deleteTitle: "Delete this story?",
  deleteDescription: "“{title}” will be taken off the site straight away. This can’t be undone.",
  cancel: "Cancel",
  deleting: "Deleting…",
  deleteFailed: "The story could not be deleted. Try again in a moment.",
  errors: {
    lang: "Choose the language this story is written in.",
    category: "Choose a section for this story.",
    title: "Write a headline between 12 and 160 characters.",
    summary: "Write a summary between 40 and 400 characters.",
    body: "Write a story of at least 150 characters.",
    author: "Add the reporter’s name.",
    imageUrl: "Use a full photo link that starts with https://",
    imageFile: "Use a JPG, PNG or WebP photo up to 3 MB.",
    invalid: "The story was not published. Fix the marked fields and try again.",
    saveFailed: "The story could not be saved. Try again in a moment.",
    signedOut: "Your sign-in has ended. Sign in again to publish.",
    missing: "This story no longer exists. It may have been deleted.",
  },
};

const hi: NewsroomStrings = {
  navLink: "ख़बर प्रकाशित करें",
  title: "न्यूज़रूम",
  intro: "ख़बर अंग्रेज़ी, हिंदी या पंजाबी में लिखें, उसका सेक्शन चुनें और प्रकाशित करें। ख़बर तीनों संस्करणों के पहले पन्ने और अपने सेक्शन में दिखेगी; बाक़ी दो भाषाओं में मशीन अनुवाद दिखेगा।",
  notConfigured: "इस सर्वर पर प्रकाशन बंद है। .env.local में DATABASE_URL और SESSION_SECRET (32+ अक्षर) सेट करें, pnpm db:setup चलाएँ और सर्वर दोबारा चलाएँ।",
  signInTitle: "साइन इन",
  signInNote: "फिर से स्वागत है! जारी रखने के लिए साइन इन करें।",
  email: "ईमेल पता",
  password: "पासवर्ड",
  signIn: "जारी रखें",
  signingIn: "साइन इन हो रहा है…",
  wrongCredentials: "ईमेल और पासवर्ड मेल नहीं खाते। जाँचकर दोबारा कोशिश करें।",
  tooManyAttempts: "बहुत ज़्यादा कोशिशें हो गईं। {minutes} मिनट बाद दोबारा कोशिश करें।",
  signOut: "साइन आउट",
  language: "किस भाषा में लिखी है",
  languageHint: "बाक़ी दो संस्करणों में मशीन अनुवाद दिखेगा।",
  section: "सेक्शन",
  chooseSection: "सेक्शन चुनें",
  headline: "शीर्षक",
  summary: "सारांश",
  summaryHint: "एक-दो वाक्य। पहले पन्ने पर शीर्षक के नीचे दिखेगा।",
  body: "पूरी ख़बर",
  bodyHint: "हर नई पंक्ति से नया पैराग्राफ़ शुरू होता है।",
  author: "संवाददाता",
  photo: "फ़ोटो",
  photoHint: "JPG, PNG या WebP, अधिकतम 3 MB।",
  photoUrl: "या फ़ोटो का लिंक डालें",
  photoUrlHint: "https:// से शुरू होने वाला पूरा लिंक",
  publish: "ख़बर प्रकाशित करें",
  publishing: "प्रकाशित हो रही है…",
  published: "प्रकाशित। “{title}” अब पहले पन्ने पर है।",
  openStory: "ख़बर खोलें",
  edit: "बदलें",
  editTitle: "ख़बर बदलें",
  editIntro: "जो बदलना है बदलें और सहेजें। ख़बर की जगह और प्रकाशन समय वही रहेगा, और बाक़ी संस्करणों का अनुवाद फिर से होगा।",
  save: "बदलाव सहेजें",
  saving: "सहेजा जा रहा है…",
  saved: "सहेजा गया। “{title}” साइट पर अपडेट हो गई।",
  currentPhoto: "मौजूदा फ़ोटो। बदलने के लिए नई फ़ोटो चुनें या लिंक डालें।",
  removePhoto: "फ़ोटो हटाएँ",
  metasTitle: "सर्च और शेयर में ऐसी दिखेगी",
  metasNote: "हर संस्करण सर्च इंजन और सोशल ऐप्स को यही शीर्षक और विवरण देता है।",
  metaOriginal: "मूल",
  metaPending: "अभी अनुवाद नहीं हुआ: अनुवाद मिलने तक यह संस्करण मूल ख़बर दिखाएगा।",
  metaEdit: "सर्च और शेयर का टेक्स्ट बदलें",
  metaEditTitle: "सर्च और शेयर का टेक्स्ट",
  metaEditIntro: "हर संस्करण सर्च इंजन और सोशल ऐप्स को यही शीर्षक और विवरण देता है। अपने-आप बना टेक्स्ट (धूसर) रखने के लिए खाना ख़ाली छोड़ें। ख़बर बदलने पर भी आपका टेक्स्ट बना रहेगा।",
  metaTitleLabel: "शीर्षक",
  metaDescriptionLabel: "विवरण",
  metaCustom: "आपका टेक्स्ट",
  metaSave: "सर्च और शेयर का टेक्स्ट सहेजें",
  metaSaving: "सहेजा जा रहा है…",
  metaSaved: "सहेजा गया। हर संस्करण अब यही टेक्स्ट दिखाएगा।",
  metaTooLong: "बहुत लंबा: शीर्षक 120 और विवरण 300 अक्षरों तक रखें।",
  preview: "ऐसी दिखेगी",
  previewEmpty: "आपका शीर्षक यहाँ दिखेगा",
  previewNote: "पहले पन्ने का कार्ड",
  yourStories: "न्यूज़रूम से प्रकाशित",
  noStories: "अभी कुछ प्रकाशित नहीं हुआ। आपकी पहली ख़बर यहाँ दिखेगी।",
  delete: "हटाएँ",
  deleteTitle: "यह ख़बर हटाएँ?",
  deleteDescription: "“{title}” तुरंत साइट से हट जाएगी। इसे वापस नहीं लाया जा सकता।",
  cancel: "रद्द करें",
  deleting: "हटाई जा रही है…",
  deleteFailed: "ख़बर हटाई नहीं जा सकी। थोड़ी देर बाद दोबारा कोशिश करें।",
  errors: {
    lang: "चुनें कि ख़बर किस भाषा में लिखी है।",
    category: "इस ख़बर के लिए सेक्शन चुनें।",
    title: "12 से 160 अक्षरों का शीर्षक लिखें।",
    summary: "40 से 400 अक्षरों का सारांश लिखें।",
    body: "कम से कम 150 अक्षरों की ख़बर लिखें।",
    author: "संवाददाता का नाम लिखें।",
    imageUrl: "https:// से शुरू होने वाला पूरा फ़ोटो लिंक डालें।",
    imageFile: "3 MB तक की JPG, PNG या WebP फ़ोटो चुनें।",
    invalid: "ख़बर प्रकाशित नहीं हुई। चिह्नित खाने ठीक करके दोबारा कोशिश करें।",
    saveFailed: "ख़बर सहेजी नहीं जा सकी। थोड़ी देर बाद दोबारा कोशिश करें।",
    signedOut: "आपका साइन-इन ख़त्म हो गया। प्रकाशित करने के लिए फिर से साइन इन करें।",
    missing: "यह ख़बर अब मौजूद नहीं है। शायद इसे हटा दिया गया है।",
  },
};

const pa: NewsroomStrings = {
  navLink: "ਖ਼ਬਰ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ",
  title: "ਨਿਊਜ਼ਰੂਮ",
  intro: "ਖ਼ਬਰ ਅੰਗਰੇਜ਼ੀ, ਹਿੰਦੀ ਜਾਂ ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖੋ, ਉਸਦਾ ਸੈਕਸ਼ਨ ਚੁਣੋ ਅਤੇ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ। ਖ਼ਬਰ ਤਿੰਨਾਂ ਸੰਸਕਰਣਾਂ ਦੇ ਪਹਿਲੇ ਪੰਨੇ ਅਤੇ ਆਪਣੇ ਸੈਕਸ਼ਨ ਵਿੱਚ ਦਿਖੇਗੀ; ਬਾਕੀ ਦੋ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਮਸ਼ੀਨੀ ਅਨੁਵਾਦ ਦਿਖੇਗਾ।",
  notConfigured: "ਇਸ ਸਰਵਰ 'ਤੇ ਪ੍ਰਕਾਸ਼ਨ ਬੰਦ ਹੈ। .env.local ਵਿੱਚ DATABASE_URL ਅਤੇ SESSION_SECRET (32+ ਅੱਖਰ) ਸੈੱਟ ਕਰੋ, pnpm db:setup ਚਲਾਓ ਅਤੇ ਸਰਵਰ ਮੁੜ ਚਲਾਓ।",
  signInTitle: "ਸਾਈਨ ਇਨ",
  signInNote: "ਜੀ ਆਇਆਂ ਨੂੰ! ਜਾਰੀ ਰੱਖਣ ਲਈ ਸਾਈਨ ਇਨ ਕਰੋ।",
  email: "ਈਮੇਲ ਪਤਾ",
  password: "ਪਾਸਵਰਡ",
  signIn: "ਜਾਰੀ ਰੱਖੋ",
  signingIn: "ਸਾਈਨ ਇਨ ਹੋ ਰਿਹਾ ਹੈ…",
  wrongCredentials: "ਈਮੇਲ ਅਤੇ ਪਾਸਵਰਡ ਮੇਲ ਨਹੀਂ ਖਾਂਦੇ। ਜਾਂਚ ਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  tooManyAttempts: "ਬਹੁਤ ਜ਼ਿਆਦਾ ਕੋਸ਼ਿਸ਼ਾਂ ਹੋ ਗਈਆਂ। {minutes} ਮਿੰਟ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  signOut: "ਸਾਈਨ ਆਊਟ",
  language: "ਕਿਸ ਭਾਸ਼ਾ ਵਿੱਚ ਲਿਖੀ ਹੈ",
  languageHint: "ਬਾਕੀ ਦੋ ਸੰਸਕਰਣਾਂ ਵਿੱਚ ਮਸ਼ੀਨੀ ਅਨੁਵਾਦ ਦਿਖੇਗਾ।",
  section: "ਸੈਕਸ਼ਨ",
  chooseSection: "ਸੈਕਸ਼ਨ ਚੁਣੋ",
  headline: "ਸਿਰਲੇਖ",
  summary: "ਸਾਰ",
  summaryHint: "ਇੱਕ-ਦੋ ਵਾਕ। ਪਹਿਲੇ ਪੰਨੇ 'ਤੇ ਸਿਰਲੇਖ ਦੇ ਹੇਠਾਂ ਦਿਖੇਗਾ।",
  body: "ਪੂਰੀ ਖ਼ਬਰ",
  bodyHint: "ਹਰ ਨਵੀਂ ਲਾਈਨ ਤੋਂ ਨਵਾਂ ਪੈਰਾ ਸ਼ੁਰੂ ਹੁੰਦਾ ਹੈ।",
  author: "ਪੱਤਰਕਾਰ",
  photo: "ਫ਼ੋਟੋ",
  photoHint: "JPG, PNG ਜਾਂ WebP, ਵੱਧ ਤੋਂ ਵੱਧ 3 MB।",
  photoUrl: "ਜਾਂ ਫ਼ੋਟੋ ਦਾ ਲਿੰਕ ਪਾਓ",
  photoUrlHint: "https:// ਨਾਲ ਸ਼ੁਰੂ ਹੋਣ ਵਾਲਾ ਪੂਰਾ ਲਿੰਕ",
  publish: "ਖ਼ਬਰ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ",
  publishing: "ਪ੍ਰਕਾਸ਼ਿਤ ਹੋ ਰਹੀ ਹੈ…",
  published: "ਪ੍ਰਕਾਸ਼ਿਤ। “{title}” ਹੁਣ ਪਹਿਲੇ ਪੰਨੇ 'ਤੇ ਹੈ।",
  openStory: "ਖ਼ਬਰ ਖੋਲ੍ਹੋ",
  edit: "ਬਦਲੋ",
  editTitle: "ਖ਼ਬਰ ਬਦਲੋ",
  editIntro: "ਜੋ ਬਦਲਣਾ ਹੈ ਬਦਲੋ ਅਤੇ ਸੰਭਾਲੋ। ਖ਼ਬਰ ਦੀ ਥਾਂ ਅਤੇ ਪ੍ਰਕਾਸ਼ਨ ਸਮਾਂ ਉਹੀ ਰਹੇਗਾ, ਅਤੇ ਬਾਕੀ ਸੰਸਕਰਣਾਂ ਦਾ ਅਨੁਵਾਦ ਮੁੜ ਹੋਵੇਗਾ।",
  save: "ਬਦਲਾਅ ਸੰਭਾਲੋ",
  saving: "ਸੰਭਾਲਿਆ ਜਾ ਰਿਹਾ ਹੈ…",
  saved: "ਸੰਭਾਲਿਆ ਗਿਆ। “{title}” ਸਾਈਟ 'ਤੇ ਅੱਪਡੇਟ ਹੋ ਗਈ।",
  currentPhoto: "ਮੌਜੂਦਾ ਫ਼ੋਟੋ। ਬਦਲਣ ਲਈ ਨਵੀਂ ਫ਼ੋਟੋ ਚੁਣੋ ਜਾਂ ਲਿੰਕ ਪਾਓ।",
  removePhoto: "ਫ਼ੋਟੋ ਹਟਾਓ",
  metasTitle: "ਸਰਚ ਅਤੇ ਸ਼ੇਅਰ ਵਿੱਚ ਇੰਝ ਦਿਖੇਗੀ",
  metasNote: "ਹਰ ਸੰਸਕਰਣ ਸਰਚ ਇੰਜਣਾਂ ਅਤੇ ਸੋਸ਼ਲ ਐਪਾਂ ਨੂੰ ਇਹੀ ਸਿਰਲੇਖ ਅਤੇ ਵੇਰਵਾ ਦਿੰਦਾ ਹੈ।",
  metaOriginal: "ਮੂਲ",
  metaPending: "ਹਾਲੇ ਅਨੁਵਾਦ ਨਹੀਂ ਹੋਇਆ: ਅਨੁਵਾਦ ਮਿਲਣ ਤੱਕ ਇਹ ਸੰਸਕਰਣ ਮੂਲ ਖ਼ਬਰ ਦਿਖਾਏਗਾ।",
  metaEdit: "ਸਰਚ ਅਤੇ ਸ਼ੇਅਰ ਦਾ ਟੈਕਸਟ ਬਦਲੋ",
  metaEditTitle: "ਸਰਚ ਅਤੇ ਸ਼ੇਅਰ ਦਾ ਟੈਕਸਟ",
  metaEditIntro: "ਹਰ ਸੰਸਕਰਣ ਸਰਚ ਇੰਜਣਾਂ ਅਤੇ ਸੋਸ਼ਲ ਐਪਾਂ ਨੂੰ ਇਹੀ ਸਿਰਲੇਖ ਅਤੇ ਵੇਰਵਾ ਦਿੰਦਾ ਹੈ। ਆਪਣੇ-ਆਪ ਬਣਿਆ ਟੈਕਸਟ (ਸਲੇਟੀ) ਰੱਖਣ ਲਈ ਖਾਨਾ ਖ਼ਾਲੀ ਛੱਡੋ। ਖ਼ਬਰ ਬਦਲਣ 'ਤੇ ਵੀ ਤੁਹਾਡਾ ਟੈਕਸਟ ਰਹੇਗਾ।",
  metaTitleLabel: "ਸਿਰਲੇਖ",
  metaDescriptionLabel: "ਵੇਰਵਾ",
  metaCustom: "ਤੁਹਾਡਾ ਟੈਕਸਟ",
  metaSave: "ਸਰਚ ਅਤੇ ਸ਼ੇਅਰ ਦਾ ਟੈਕਸਟ ਸੰਭਾਲੋ",
  metaSaving: "ਸੰਭਾਲਿਆ ਜਾ ਰਿਹਾ ਹੈ…",
  metaSaved: "ਸੰਭਾਲਿਆ ਗਿਆ। ਹਰ ਸੰਸਕਰਣ ਹੁਣ ਇਹੀ ਟੈਕਸਟ ਵਰਤੇਗਾ।",
  metaTooLong: "ਬਹੁਤ ਲੰਮਾ: ਸਿਰਲੇਖ 120 ਅਤੇ ਵੇਰਵਾ 300 ਅੱਖਰਾਂ ਤੱਕ ਰੱਖੋ।",
  preview: "ਇੰਝ ਦਿਖੇਗੀ",
  previewEmpty: "ਤੁਹਾਡਾ ਸਿਰਲੇਖ ਇੱਥੇ ਦਿਖੇਗਾ",
  previewNote: "ਪਹਿਲੇ ਪੰਨੇ ਦਾ ਕਾਰਡ",
  yourStories: "ਨਿਊਜ਼ਰੂਮ ਤੋਂ ਪ੍ਰਕਾਸ਼ਿਤ",
  noStories: "ਹਾਲੇ ਕੁਝ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਇਆ। ਤੁਹਾਡੀ ਪਹਿਲੀ ਖ਼ਬਰ ਇੱਥੇ ਦਿਖੇਗੀ।",
  delete: "ਹਟਾਓ",
  deleteTitle: "ਇਹ ਖ਼ਬਰ ਹਟਾਉਣੀ ਹੈ?",
  deleteDescription: "“{title}” ਤੁਰੰਤ ਸਾਈਟ ਤੋਂ ਹਟ ਜਾਵੇਗੀ। ਇਸਨੂੰ ਵਾਪਸ ਨਹੀਂ ਲਿਆਂਦਾ ਜਾ ਸਕਦਾ।",
  cancel: "ਰੱਦ ਕਰੋ",
  deleting: "ਹਟਾਈ ਜਾ ਰਹੀ ਹੈ…",
  deleteFailed: "ਖ਼ਬਰ ਹਟਾਈ ਨਹੀਂ ਜਾ ਸਕੀ। ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  errors: {
    lang: "ਚੁਣੋ ਕਿ ਖ਼ਬਰ ਕਿਸ ਭਾਸ਼ਾ ਵਿੱਚ ਲਿਖੀ ਹੈ।",
    category: "ਇਸ ਖ਼ਬਰ ਲਈ ਸੈਕਸ਼ਨ ਚੁਣੋ।",
    title: "12 ਤੋਂ 160 ਅੱਖਰਾਂ ਦਾ ਸਿਰਲੇਖ ਲਿਖੋ।",
    summary: "40 ਤੋਂ 400 ਅੱਖਰਾਂ ਦਾ ਸਾਰ ਲਿਖੋ।",
    body: "ਘੱਟੋ-ਘੱਟ 150 ਅੱਖਰਾਂ ਦੀ ਖ਼ਬਰ ਲਿਖੋ।",
    author: "ਪੱਤਰਕਾਰ ਦਾ ਨਾਂ ਲਿਖੋ।",
    imageUrl: "https:// ਨਾਲ ਸ਼ੁਰੂ ਹੋਣ ਵਾਲਾ ਪੂਰਾ ਫ਼ੋਟੋ ਲਿੰਕ ਪਾਓ।",
    imageFile: "3 MB ਤੱਕ ਦੀ JPG, PNG ਜਾਂ WebP ਫ਼ੋਟੋ ਚੁਣੋ।",
    invalid: "ਖ਼ਬਰ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਈ। ਨਿਸ਼ਾਨ ਲੱਗੇ ਖਾਨੇ ਠੀਕ ਕਰਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
    saveFailed: "ਖ਼ਬਰ ਸੰਭਾਲੀ ਨਹੀਂ ਜਾ ਸਕੀ। ਥੋੜ੍ਹੀ ਦੇਰ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
    signedOut: "ਤੁਹਾਡਾ ਸਾਈਨ-ਇਨ ਖ਼ਤਮ ਹੋ ਗਿਆ। ਪ੍ਰਕਾਸ਼ਿਤ ਕਰਨ ਲਈ ਮੁੜ ਸਾਈਨ ਇਨ ਕਰੋ।",
    missing: "ਇਹ ਖ਼ਬਰ ਹੁਣ ਮੌਜੂਦ ਨਹੀਂ ਹੈ। ਸ਼ਾਇਦ ਇਸਨੂੰ ਹਟਾ ਦਿੱਤਾ ਗਿਆ ਹੈ।",
  },
};

const STRINGS: Record<Locale, NewsroomStrings> = { en, hi, pa };

export function getNewsroomStrings(locale: Locale): NewsroomStrings {
  return STRINGS[locale];
}

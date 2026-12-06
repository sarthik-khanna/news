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
  password: string;
  signIn: string;
  signingIn: string;
  wrongPassword: string;
  tooManyAttempts: string;
  signOut: string;
  storyLanguage: string;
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
  preview: string;
  previewEmpty: string;
  previewNote: string;
  yourStories: string;
  noStories: string;
  delete: string;
  deleteConfirm: string;
  deskTitle: string;
  deskNote: string;
  errors: Record<PostField | "invalid" | "saveFailed" | "signedOut", string>;
}

const en: NewsroomStrings = {
  navLink: "Publish news",
  title: "Newsroom",
  intro: "Write a story, choose its section and publish it. It goes straight to the front page and its section.",
  notConfigured:
    "Publishing is switched off on this server. Set EDITOR_PASSWORD (10+ characters) and SESSION_SECRET (32+ characters) in the environment and restart.",
  signInTitle: "Editor sign-in",
  signInNote: "Only editors with the newsroom password can publish.",
  password: "Newsroom password",
  signIn: "Sign in",
  signingIn: "Signing in…",
  wrongPassword: "That password is not right. Check it and try again.",
  tooManyAttempts: "Too many attempts. Wait {minutes} minutes and try again.",
  signOut: "Sign out",
  storyLanguage: "Story language",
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
  preview: "How it will look",
  previewEmpty: "Your headline appears here",
  previewNote: "Front-page card",
  yourStories: "Published from the newsroom",
  noStories: "Nothing published yet. Your first story will be listed here.",
  delete: "Delete",
  deleteConfirm: "Delete “{title}”? It will be taken off the site and can’t be restored.",
  deskTitle: "From our newsroom",
  deskNote: "Reported and written by our own team",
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
  },
};

const hi: NewsroomStrings = {
  navLink: "ख़बर प्रकाशित करें",
  title: "न्यूज़रूम",
  intro: "ख़बर लिखें, उसका सेक्शन चुनें और प्रकाशित करें। ख़बर सीधे पहले पन्ने और अपने सेक्शन में दिखेगी।",
  notConfigured:
    "इस सर्वर पर प्रकाशन बंद है। एनवायरनमेंट में EDITOR_PASSWORD (10+ अक्षर) और SESSION_SECRET (32+ अक्षर) सेट करें और सर्वर दोबारा चलाएँ।",
  signInTitle: "संपादक साइन-इन",
  signInNote: "केवल न्यूज़रूम पासवर्ड वाले संपादक ख़बर प्रकाशित कर सकते हैं।",
  password: "न्यूज़रूम पासवर्ड",
  signIn: "साइन इन करें",
  signingIn: "साइन इन हो रहा है…",
  wrongPassword: "पासवर्ड सही नहीं है। जाँचकर दोबारा कोशिश करें।",
  tooManyAttempts: "बहुत ज़्यादा कोशिशें हो गईं। {minutes} मिनट बाद दोबारा कोशिश करें।",
  signOut: "साइन आउट",
  storyLanguage: "ख़बर की भाषा",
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
  preview: "ऐसी दिखेगी",
  previewEmpty: "आपका शीर्षक यहाँ दिखेगा",
  previewNote: "पहले पन्ने का कार्ड",
  yourStories: "न्यूज़रूम से प्रकाशित",
  noStories: "अभी कुछ प्रकाशित नहीं हुआ। आपकी पहली ख़बर यहाँ दिखेगी।",
  delete: "हटाएँ",
  deleteConfirm: "“{title}” हटाएँ? यह साइट से हट जाएगी और वापस नहीं आएगी।",
  deskTitle: "हमारे न्यूज़रूम से",
  deskNote: "हमारी अपनी टीम की रिपोर्ट",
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
  },
};

const pa: NewsroomStrings = {
  navLink: "ਖ਼ਬਰ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ",
  title: "ਨਿਊਜ਼ਰੂਮ",
  intro: "ਖ਼ਬਰ ਲਿਖੋ, ਉਸਦਾ ਸੈਕਸ਼ਨ ਚੁਣੋ ਅਤੇ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰੋ। ਖ਼ਬਰ ਸਿੱਧੀ ਪਹਿਲੇ ਪੰਨੇ ਅਤੇ ਆਪਣੇ ਸੈਕਸ਼ਨ ਵਿੱਚ ਦਿਖੇਗੀ।",
  notConfigured:
    "ਇਸ ਸਰਵਰ 'ਤੇ ਪ੍ਰਕਾਸ਼ਨ ਬੰਦ ਹੈ। ਐਨਵਾਇਰਨਮੈਂਟ ਵਿੱਚ EDITOR_PASSWORD (10+ ਅੱਖਰ) ਅਤੇ SESSION_SECRET (32+ ਅੱਖਰ) ਸੈੱਟ ਕਰੋ ਅਤੇ ਸਰਵਰ ਮੁੜ ਚਲਾਓ।",
  signInTitle: "ਸੰਪਾਦਕ ਸਾਈਨ-ਇਨ",
  signInNote: "ਸਿਰਫ਼ ਨਿਊਜ਼ਰੂਮ ਪਾਸਵਰਡ ਵਾਲੇ ਸੰਪਾਦਕ ਖ਼ਬਰ ਪ੍ਰਕਾਸ਼ਿਤ ਕਰ ਸਕਦੇ ਹਨ।",
  password: "ਨਿਊਜ਼ਰੂਮ ਪਾਸਵਰਡ",
  signIn: "ਸਾਈਨ ਇਨ ਕਰੋ",
  signingIn: "ਸਾਈਨ ਇਨ ਹੋ ਰਿਹਾ ਹੈ…",
  wrongPassword: "ਪਾਸਵਰਡ ਸਹੀ ਨਹੀਂ ਹੈ। ਜਾਂਚ ਕੇ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  tooManyAttempts: "ਬਹੁਤ ਜ਼ਿਆਦਾ ਕੋਸ਼ਿਸ਼ਾਂ ਹੋ ਗਈਆਂ। {minutes} ਮਿੰਟ ਬਾਅਦ ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰੋ।",
  signOut: "ਸਾਈਨ ਆਊਟ",
  storyLanguage: "ਖ਼ਬਰ ਦੀ ਭਾਸ਼ਾ",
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
  preview: "ਇੰਝ ਦਿਖੇਗੀ",
  previewEmpty: "ਤੁਹਾਡਾ ਸਿਰਲੇਖ ਇੱਥੇ ਦਿਖੇਗਾ",
  previewNote: "ਪਹਿਲੇ ਪੰਨੇ ਦਾ ਕਾਰਡ",
  yourStories: "ਨਿਊਜ਼ਰੂਮ ਤੋਂ ਪ੍ਰਕਾਸ਼ਿਤ",
  noStories: "ਹਾਲੇ ਕੁਝ ਪ੍ਰਕਾਸ਼ਿਤ ਨਹੀਂ ਹੋਇਆ। ਤੁਹਾਡੀ ਪਹਿਲੀ ਖ਼ਬਰ ਇੱਥੇ ਦਿਖੇਗੀ।",
  delete: "ਹਟਾਓ",
  deleteConfirm: "“{title}” ਹਟਾਉਣੀ ਹੈ? ਇਹ ਸਾਈਟ ਤੋਂ ਹਟ ਜਾਵੇਗੀ ਅਤੇ ਵਾਪਸ ਨਹੀਂ ਆਵੇਗੀ।",
  deskTitle: "ਸਾਡੇ ਨਿਊਜ਼ਰੂਮ ਤੋਂ",
  deskNote: "ਸਾਡੀ ਆਪਣੀ ਟੀਮ ਦੀ ਰਿਪੋਰਟ",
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
  },
};

const STRINGS: Record<Locale, NewsroomStrings> = { en, hi, pa };

export function getNewsroomStrings(locale: Locale): NewsroomStrings {
  return STRINGS[locale];
}

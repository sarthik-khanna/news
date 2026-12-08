export const LOCALES = ["en", "hi", "pa"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Site sections. "technology" is phones, gadgets, AI and apps; "digital-play" is gaming and esports. */
export const CATEGORIES = ["news", "sports", "entertainment", "technology", "digital-play"] as const;
export type Category = (typeof CATEGORIES)[number];

export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/**
 * Public URL path for a page in one language. English, the default, has no
 * prefix ("/", "/sports"); the others do ("/hi", "/hi/sports"). proxy.ts
 * rewrites unprefixed paths to the /en routes behind the scenes.
 */
export function localePath(lang: Locale, path = ""): string {
  const rest = path === "/" ? "" : path;
  return lang === DEFAULT_LOCALE ? rest || "/" : `/${lang}${rest}`;
}

/** Split a URL path into its language and the rest: "/hi/sports" → hi + "/sports", "/sports" → en + "/sports". */
export function splitLocalePath(pathname: string): { lang: Locale; rest: string } {
  const parts = pathname.split("/").filter(Boolean);
  const [first = ""] = parts;
  const lang = isLocale(first) ? first : DEFAULT_LOCALE;
  const restParts = isLocale(first) ? parts.slice(1) : parts;
  return { lang, rest: restParts.length ? `/${restParts.join("/")}` : "" };
}

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

/** BCP-47 tags used for Intl date/number formatting and hreflang. */
export const INTL_LOCALE: Record<Locale, string> = {
  en: "en-IN",
  hi: "hi-IN",
  pa: "pa-IN",
};

export const LANGUAGE_NAMES: Record<Locale, { native: string; english: string; short: string }> = {
  en: { native: "English", english: "English", short: "EN" },
  hi: { native: "हिन्दी", english: "Hindi", short: "हि" },
  pa: { native: "ਪੰਜਾਬੀ", english: "Punjabi", short: "ਪੰ" },
};

export interface Dictionary {
  site: { name: string; tagline: string; description: string };
  categories: Record<Category, { label: string; description: string }>;
  ui: {
    home: string;
    breaking: string;
    pauseTicker: string;
    playTicker: string;
    live: string;
    liveUpdates: string;
    liveRefresh: string;
    topStories: string;
    trending: string;
    trendingNote: string;
    latest: string;
    seeAll: string;
    search: string;
    searchPlaceholder: string;
    searchTitle: string;
    resultsFor: string;
    resultCount: string;
    noResults: string;
    searchPrompt: string;
    readFull: string;
    summaryNote: string;
    related: string;
    moreFrom: string;
    source: string;
    allSources: string;
    all: string;
    storyCount: string;
    updated: string;
    showMore: string;
    emptySection: string;
    menu: string;
    close: string;
    language: string;
    skipToContent: string;
    imageCredit: string;
    by: string;
    sections: string;
    languages: string;
    aboutTitle: string;
    about: string;
    sourcesTitle: string;
    sourcesNote: string;
    rights: string;
    notFoundTitle: string;
    notFoundBody: string;
    backHome: string;
    published: string;
    /** Shown on a story page translated from another language; {language} is a name from `writtenIn`. */
    translatedNote: string;
    /** Language names as they read inside `translatedNote`. */
    writtenIn: Record<Locale, string>;
  };
}

const en: Dictionary = {
  site: {
    name: "Taran Updates",
    tagline: "News from the land of five rivers",
    description:
      "Live news from Punjab, India and the world in English, Hindi and Punjabi — news, sports, entertainment, technology and digital play, updated through the day.",
  },
  categories: {
    news: { label: "News", description: "Top news from Punjab, India and the world: politics, cities, courts, weather and civic life." },
    sports: { label: "Sports", description: "Cricket, hockey, kabaddi, football and more — scores and stories." },
    entertainment: { label: "Entertainment", description: "Punjabi and Hindi cinema, music, OTT and celebrity news." },
    technology: { label: "Technology", description: "Phones, gadgets, AI, apps and the business of tech." },
    "digital-play": { label: "Digital Play", description: "Gaming, esports and new game releases — what's new in play." },
  },
  ui: {
    home: "Home",
    breaking: "Breaking",
    pauseTicker: "Pause breaking news",
    playTicker: "Play breaking news",
    live: "Live",
    liveUpdates: "Live updates",
    liveRefresh: "Refreshes every 2 minutes",
    topStories: "Top stories",
    trending: "Trending now",
    trendingNote: "Stories covered by the most newsrooms right now",
    latest: "Latest news",
    seeAll: "See all {category}",
    search: "Search",
    searchPlaceholder: "Search news, places, people",
    searchTitle: "Search the news",
    resultsFor: "Results for “{q}”",
    resultCount: "{n} stories found",
    noResults: "No stories match “{q}”. Try a shorter word or pick another section.",
    searchPrompt: "Type a name, place or topic to search today’s stories in every section.",
    readFull: "Read the full report on {source}",
    summaryNote: "You are reading the publisher’s summary. The complete report, with photos and video, is on {source}.",
    related: "Related stories",
    moreFrom: "More in {category}",
    source: "Source",
    allSources: "All sources",
    all: "All",
    storyCount: "{n} stories",
    updated: "Updated",
    showMore: "Show more stories",
    emptySection: "No stories in this section yet. Feeds refresh every five minutes.",
    menu: "Menu",
    close: "Close",
    language: "Language",
    skipToContent: "Skip to content",
    imageCredit: "Image: {source}",
    by: "By {author}",
    sections: "Sections",
    languages: "Read in",
    aboutTitle: "About Taran Updates",
    about:
      "Taran Updates gathers the day’s reporting from trusted Indian and international newsrooms into one front page, in the three languages Punjab reads in. Every story links back to the newsroom that reported it.",
    sourcesTitle: "Our sources",
    sourcesNote: "Headlines and summaries come from the public news feeds of these publishers.",
    rights: "Stories and images belong to their publishers.",
    notFoundTitle: "This story has left our feed",
    notFoundBody: "News feeds rotate every few hours, so older links can expire. Search for the story or head back to the front page.",
    backHome: "Go to the front page",
    published: "Published",
    translatedNote: "Machine translation of a report written in {language}.",
    writtenIn: { en: "English", hi: "Hindi", pa: "Punjabi" },
  },
};

const hi: Dictionary = {
  site: {
    name: "तरन अपडेट्स",
    tagline: "पाँच दरियाओं की धरती से खबरें",
    description:
      "पंजाब, देश और दुनिया की ताज़ा खबरें हिन्दी, पंजाबी और अंग्रेज़ी में — खबरें, खेल, मनोरंजन, टेक्नोलॉजी और डिजिटल प्ले, दिन भर अपडेट।",
  },
  categories: {
    news: { label: "खबरें", description: "पंजाब, देश और दुनिया की बड़ी खबरें: राजनीति, शहर, अदालत, मौसम।" },
    sports: { label: "खेल", description: "क्रिकेट, हॉकी, कबड्डी, फुटबॉल और बहुत कुछ।" },
    entertainment: { label: "मनोरंजन", description: "बॉलीवुड, पॉलीवुड, संगीत, ओटीटी और सितारों की खबरें।" },
    technology: { label: "टेक्नोलॉजी", description: "फोन, गैजेट, एआई, ऐप्स और टेक कारोबार की खबरें।" },
    "digital-play": { label: "डिजिटल प्ले", description: "गेमिंग, ई-स्पोर्ट्स और नए गेम्स की खबरें।" },
  },
  ui: {
    home: "होम",
    breaking: "ब्रेकिंग",
    pauseTicker: "ब्रेकिंग न्यूज़ रोकें",
    playTicker: "ब्रेकिंग न्यूज़ चलाएँ",
    live: "लाइव",
    liveUpdates: "लाइव अपडेट",
    liveRefresh: "हर 2 मिनट में ताज़ा",
    topStories: "प्रमुख खबरें",
    trending: "ट्रेंडिंग",
    trendingNote: "जिन खबरों को अभी सबसे ज़्यादा न्यूज़रूम कवर कर रहे हैं",
    latest: "ताज़ा खबरें",
    seeAll: "{category}: सभी देखें",
    search: "खोजें",
    searchPlaceholder: "खबरें, जगहें, लोग खोजें",
    searchTitle: "खबरें खोजें",
    resultsFor: "“{q}” के नतीजे",
    resultCount: "{n} खबरें मिलीं",
    noResults: "“{q}” से जुड़ी कोई खबर नहीं मिली। छोटा शब्द आज़माएँ या दूसरा सेक्शन चुनें।",
    searchPrompt: "आज की खबरों में खोजने के लिए कोई नाम, जगह या विषय लिखें।",
    readFull: "{source} पर पूरी खबर पढ़ें",
    summaryNote: "आप प्रकाशक का सार पढ़ रहे हैं। तस्वीरों और वीडियो के साथ पूरी खबर अंग्रेज़ी में {source} पर है।",
    related: "संबंधित खबरें",
    moreFrom: "{category} की और खबरें",
    source: "स्रोत",
    allSources: "सभी स्रोत",
    all: "सभी",
    storyCount: "{n} खबरें",
    updated: "अपडेट",
    showMore: "और खबरें दिखाएँ",
    emptySection: "इस सेक्शन में अभी कोई खबर नहीं है। फ़ीड हर पाँच मिनट में ताज़ा होती है।",
    menu: "मेन्यू",
    close: "बंद करें",
    language: "भाषा",
    skipToContent: "मुख्य सामग्री पर जाएँ",
    imageCredit: "तस्वीर: {source}",
    by: "{author}",
    sections: "सेक्शन",
    languages: "इसमें पढ़ें",
    aboutTitle: "तरन अपडेट्स के बारे में",
    about:
      "तरन अपडेट्स भरोसेमंद भारतीय और अंतरराष्ट्रीय न्यूज़रूम की खबरें एक पन्ने पर लाता है — उन तीन भाषाओं में जिनमें पंजाब पढ़ता है। हर खबर उसे रिपोर्ट करने वाले न्यूज़रूम से जुड़ी है।",
    sourcesTitle: "हमारे स्रोत",
    sourcesNote: "सुर्खियाँ और सार इन प्रकाशकों की अंग्रेज़ी न्यूज़ फ़ीड से आते हैं और मशीन द्वारा अनुवादित होते हैं।",
    rights: "खबरें और तस्वीरें उनके प्रकाशकों की हैं।",
    notFoundTitle: "यह खबर अब फ़ीड में नहीं है",
    notFoundBody: "न्यूज़ फ़ीड कुछ घंटों में बदल जाती हैं, इसलिए पुराने लिंक हट सकते हैं। खबर खोजें या पहले पन्ने पर लौटें।",
    backHome: "पहले पन्ने पर जाएँ",
    published: "प्रकाशित",
    translatedNote: "यह खबर {language} से मशीन द्वारा अनुवादित है।",
    writtenIn: { en: "अंग्रेज़ी", hi: "हिंदी", pa: "पंजाबी" },
  },
};

const pa: Dictionary = {
  site: {
    name: "ਤਰਨ ਅੱਪਡੇਟਸ",
    tagline: "ਪੰਜ ਦਰਿਆਵਾਂ ਦੀ ਧਰਤੀ ਤੋਂ ਖ਼ਬਰਾਂ",
    description:
      "ਪੰਜਾਬ, ਦੇਸ਼ ਅਤੇ ਦੁਨੀਆ ਦੀਆਂ ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ ਪੰਜਾਬੀ, ਹਿੰਦੀ ਅਤੇ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ — ਖ਼ਬਰਾਂ, ਖੇਡਾਂ, ਮਨੋਰੰਜਨ, ਤਕਨਾਲੋਜੀ ਅਤੇ ਡਿਜੀਟਲ ਪਲੇ, ਸਾਰਾ ਦਿਨ ਅੱਪਡੇਟ।",
  },
  categories: {
    news: { label: "ਖ਼ਬਰਾਂ", description: "ਪੰਜਾਬ, ਦੇਸ਼ ਅਤੇ ਦੁਨੀਆ ਦੀਆਂ ਵੱਡੀਆਂ ਖ਼ਬਰਾਂ: ਸਿਆਸਤ, ਸ਼ਹਿਰ, ਅਦਾਲਤ, ਮੌਸਮ।" },
    sports: { label: "ਖੇਡਾਂ", description: "ਕ੍ਰਿਕਟ, ਹਾਕੀ, ਕਬੱਡੀ, ਫੁੱਟਬਾਲ ਅਤੇ ਹੋਰ।" },
    entertainment: { label: "ਮਨੋਰੰਜਨ", description: "ਪਾਲੀਵੁੱਡ, ਬਾਲੀਵੁੱਡ, ਸੰਗੀਤ ਅਤੇ ਸਿਤਾਰਿਆਂ ਦੀਆਂ ਖ਼ਬਰਾਂ।" },
    technology: { label: "ਤਕਨਾਲੋਜੀ", description: "ਫ਼ੋਨ, ਗੈਜੇਟ, ਏਆਈ, ਐਪਸ ਅਤੇ ਟੈੱਕ ਕਾਰੋਬਾਰ ਦੀਆਂ ਖ਼ਬਰਾਂ।" },
    "digital-play": { label: "ਡਿਜੀਟਲ ਪਲੇ", description: "ਗੇਮਿੰਗ, ਈ-ਸਪੋਰਟਸ ਅਤੇ ਨਵੀਆਂ ਗੇਮਾਂ ਦੀਆਂ ਖ਼ਬਰਾਂ।" },
  },
  ui: {
    home: "ਮੁੱਖ ਪੰਨਾ",
    breaking: "ਤਾਜ਼ਾ",
    pauseTicker: "ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ ਰੋਕੋ",
    playTicker: "ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ ਚਲਾਓ",
    live: "ਲਾਈਵ",
    liveUpdates: "ਲਾਈਵ ਅੱਪਡੇਟ",
    liveRefresh: "ਹਰ 2 ਮਿੰਟ ਬਾਅਦ ਤਾਜ਼ਾ",
    topStories: "ਮੁੱਖ ਖ਼ਬਰਾਂ",
    trending: "ਚਰਚਾ ਵਿੱਚ",
    trendingNote: "ਜਿਨ੍ਹਾਂ ਖ਼ਬਰਾਂ ਨੂੰ ਇਸ ਵੇਲੇ ਸਭ ਤੋਂ ਵੱਧ ਨਿਊਜ਼ਰੂਮ ਕਵਰ ਕਰ ਰਹੇ ਹਨ",
    latest: "ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ",
    seeAll: "{category}: ਸਭ ਵੇਖੋ",
    search: "ਖੋਜੋ",
    searchPlaceholder: "ਖ਼ਬਰਾਂ, ਥਾਵਾਂ, ਲੋਕ ਖੋਜੋ",
    searchTitle: "ਖ਼ਬਰਾਂ ਖੋਜੋ",
    resultsFor: "“{q}” ਦੇ ਨਤੀਜੇ",
    resultCount: "{n} ਖ਼ਬਰਾਂ ਮਿਲੀਆਂ",
    noResults: "“{q}” ਨਾਲ ਜੁੜੀ ਕੋਈ ਖ਼ਬਰ ਨਹੀਂ ਮਿਲੀ। ਛੋਟਾ ਸ਼ਬਦ ਵਰਤੋ ਜਾਂ ਹੋਰ ਸੈਕਸ਼ਨ ਚੁਣੋ।",
    searchPrompt: "ਅੱਜ ਦੀਆਂ ਖ਼ਬਰਾਂ ਵਿੱਚ ਖੋਜਣ ਲਈ ਕੋਈ ਨਾਂ, ਥਾਂ ਜਾਂ ਵਿਸ਼ਾ ਲਿਖੋ।",
    readFull: "{source} 'ਤੇ ਪੂਰੀ ਖ਼ਬਰ ਪੜ੍ਹੋ",
    summaryNote: "ਤੁਸੀਂ ਪ੍ਰਕਾਸ਼ਕ ਦਾ ਸਾਰ ਪੜ੍ਹ ਰਹੇ ਹੋ। ਤਸਵੀਰਾਂ ਅਤੇ ਵੀਡੀਓ ਸਮੇਤ ਪੂਰੀ ਖ਼ਬਰ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ {source} 'ਤੇ ਹੈ।",
    related: "ਸਬੰਧਤ ਖ਼ਬਰਾਂ",
    moreFrom: "{category} ਦੀਆਂ ਹੋਰ ਖ਼ਬਰਾਂ",
    source: "ਸਰੋਤ",
    allSources: "ਸਾਰੇ ਸਰੋਤ",
    all: "ਸਾਰੀਆਂ",
    storyCount: "{n} ਖ਼ਬਰਾਂ",
    updated: "ਅੱਪਡੇਟ",
    showMore: "ਹੋਰ ਖ਼ਬਰਾਂ ਵੇਖੋ",
    emptySection: "ਇਸ ਸੈਕਸ਼ਨ ਵਿੱਚ ਅਜੇ ਕੋਈ ਖ਼ਬਰ ਨਹੀਂ। ਫ਼ੀਡ ਹਰ ਪੰਜ ਮਿੰਟ ਬਾਅਦ ਤਾਜ਼ਾ ਹੁੰਦੀ ਹੈ।",
    menu: "ਮੀਨੂ",
    close: "ਬੰਦ ਕਰੋ",
    language: "ਭਾਸ਼ਾ",
    skipToContent: "ਮੁੱਖ ਸਮੱਗਰੀ 'ਤੇ ਜਾਓ",
    imageCredit: "ਤਸਵੀਰ: {source}",
    by: "{author}",
    sections: "ਸੈਕਸ਼ਨ",
    languages: "ਇਸ ਵਿੱਚ ਪੜ੍ਹੋ",
    aboutTitle: "ਤਰਨ ਅੱਪਡੇਟਸ ਬਾਰੇ",
    about:
      "ਤਰਨ ਅੱਪਡੇਟਸ ਭਰੋਸੇਯੋਗ ਭਾਰਤੀ ਅਤੇ ਕੌਮਾਂਤਰੀ ਨਿਊਜ਼ਰੂਮਾਂ ਦੀਆਂ ਖ਼ਬਰਾਂ ਇੱਕ ਪੰਨੇ 'ਤੇ ਲਿਆਉਂਦਾ ਹੈ — ਉਨ੍ਹਾਂ ਤਿੰਨ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਜਿਨ੍ਹਾਂ ਵਿੱਚ ਪੰਜਾਬ ਪੜ੍ਹਦਾ ਹੈ। ਹਰ ਖ਼ਬਰ ਉਸ ਨੂੰ ਰਿਪੋਰਟ ਕਰਨ ਵਾਲੇ ਨਿਊਜ਼ਰੂਮ ਨਾਲ ਜੁੜੀ ਹੈ।",
    sourcesTitle: "ਸਾਡੇ ਸਰੋਤ",
    sourcesNote: "ਸੁਰਖ਼ੀਆਂ ਅਤੇ ਸਾਰ ਇਨ੍ਹਾਂ ਪ੍ਰਕਾਸ਼ਕਾਂ ਦੀਆਂ ਅੰਗਰੇਜ਼ੀ ਨਿਊਜ਼ ਫ਼ੀਡਾਂ ਤੋਂ ਆਉਂਦੇ ਹਨ ਅਤੇ ਮਸ਼ੀਨ ਰਾਹੀਂ ਅਨੁਵਾਦ ਕੀਤੇ ਜਾਂਦੇ ਹਨ।",
    rights: "ਖ਼ਬਰਾਂ ਅਤੇ ਤਸਵੀਰਾਂ ਉਨ੍ਹਾਂ ਦੇ ਪ੍ਰਕਾਸ਼ਕਾਂ ਦੀਆਂ ਹਨ।",
    notFoundTitle: "ਇਹ ਖ਼ਬਰ ਹੁਣ ਫ਼ੀਡ ਵਿੱਚ ਨਹੀਂ ਹੈ",
    notFoundBody: "ਨਿਊਜ਼ ਫ਼ੀਡਾਂ ਕੁਝ ਘੰਟਿਆਂ ਵਿੱਚ ਬਦਲ ਜਾਂਦੀਆਂ ਹਨ, ਇਸ ਲਈ ਪੁਰਾਣੇ ਲਿੰਕ ਹਟ ਸਕਦੇ ਹਨ। ਖ਼ਬਰ ਖੋਜੋ ਜਾਂ ਮੁੱਖ ਪੰਨੇ 'ਤੇ ਜਾਓ।",
    backHome: "ਮੁੱਖ ਪੰਨੇ 'ਤੇ ਜਾਓ",
    published: "ਪ੍ਰਕਾਸ਼ਿਤ",
    translatedNote: "ਇਹ ਖ਼ਬਰ {language} ਤੋਂ ਮਸ਼ੀਨ ਰਾਹੀਂ ਅਨੁਵਾਦ ਕੀਤੀ ਗਈ ਹੈ।",
    writtenIn: { en: "ਅੰਗਰੇਜ਼ੀ", hi: "ਹਿੰਦੀ", pa: "ਪੰਜਾਬੀ" },
  },
};

const DICTIONARIES: Record<Locale, Dictionary> = { en, hi, pa };

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale];
}

/** Replace `{name}` placeholders in a dictionary string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

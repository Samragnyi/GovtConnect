import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_LOCALE_MAP,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  TRANSLATION_MODULES,
  UI_DICTIONARIES,
  createTranslator,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getDictionary,
  getLocaleTag,
  isSupportedLanguage,
  normalizeLanguage,
  translate,
  translatePlural,
  type BoundTranslator,
  type DictionaryMap,
  type FullUiDictionary,
  type PluralForms,
  type SupportedLanguage,
  type TranslationKey,
  type TranslationModule,
  type TranslationVars,
} from "@/lib/locales";

export type {
  BoundTranslator,
  DictionaryMap,
  FullUiDictionary,
  PluralForms,
  SupportedLanguage,
  TranslationKey,
  TranslationModule,
  TranslationVars,
};

export {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  LANGUAGE_LOCALE_MAP,
  LANGUAGE_STORAGE_KEY,
  SUPPORTED_LANGUAGES,
  TRANSLATION_MODULES,
  UI_DICTIONARIES,
  createTranslator,
  formatCurrencyInr,
  formatDate,
  formatNumber,
  getDictionary,
  getLocaleTag,
  isSupportedLanguage,
  normalizeLanguage,
  translate,
  translatePlural,
};

export const LANGUAGE_OPTIONS: Array<{
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  speechLocale: string;
}> = [
  { code: "en", label: "English", nativeLabel: "English", speechLocale: "en-IN" },
  { code: "hi", label: "Hindi", nativeLabel: "हिन्दी", speechLocale: "hi-IN" },
  { code: "bn", label: "Bengali", nativeLabel: "বাংলা", speechLocale: "bn-IN" },
];

export function getSpeechLocale(lang: SupportedLanguage): string {
  return LANGUAGE_OPTIONS.find((o) => o.code === lang)?.speechLocale || "en-IN";
}

export function getUi(lang: SupportedLanguage): FullUiDictionary {
  return getDictionary(lang);
}

export interface HomeTranslations {
  nav: {
    home: string;
    exploreSchemes: string;
    categories: string;
    services: string;
    howItWorks: string;
    aboutUs: string;
    login: string;
    register: string;
    dashboard: string;
    assistant: string;
    accessibility: string;
  };
  hero: {
    kicker: string;
    heading: string;
    subtitle: string;
    searchPlaceholder: string;
    searchButton: string;
    primaryCta: string;
    secondaryCta: string;
  };
  sections: {
    categoriesTitle: string;
    categoriesSubtitle: string;
    howItWorksTitle: string;
    howItWorksSubtitle: string;
    featuredTitle: string;
    featuredSubtitle: string;
    stateDiscoveryTitle: string;
    stateDiscoverySubtitle: string;
    updatesTitle: string;
    updatesSubtitle: string;
    trustTitle: string;
    trustSubtitle: string;
  };
  lifeStage: {
    title: string;
    subtitle: string;
    disclaimer: string;
    ageLabel: string;
    agePlaceholder: string;
    circumstancesLabel: string;
    exploreCta: string;
    checkEligibilityCta: string;
    schemesAvailable: string;
  };
  assistant: {
    title: string;
    subtitle: string;
    privacyBanner: string;
    speakButton: string;
    listeningLabel: string;
    stopListeningLabel: string;
    readAloudLabel: string;
    stopSpeakingLabel: string;
    autoSpeakLabel: string;
    placeholder: string;
    askButton: string;
    thinkingLabel: string;
    voiceUnsupported: string;
    responseLangLabel: string;
    welcomeMessage: string;
    starterPrompts: string[];
  };
  accessibility: {
    title: string;
    subtitle: string;
    simplifiedTitle: string;
    simplifiedDesc: string;
    enableSimplified: string;
    disableSimplified: string;
    activeBanner: string;
    quickPathsTitle: string;
    languageTitle: string;
  };
  dashboard: {
    missedBenefitsTitle: string;
    missedBenefitsSubtitle: string;
    suggestedRemindersTitle: string;
    suggestedRemindersSubtitle: string;
    scheduleReminder: string;
    reminderScheduled: string;
    assistedCenterHeading: string;
  };
}

function buildHomeTranslations(dict: FullUiDictionary): HomeTranslations {
  return {
    nav: {
      home: dict.navigation.home,
      exploreSchemes: dict.navigation.exploreSchemes,
      categories: dict.navigation.categories,
      services: dict.navigation.services,
      howItWorks: dict.navigation.howItWorks,
      aboutUs: dict.navigation.aboutUs,
      login: dict.navigation.login,
      register: dict.navigation.register,
      dashboard: dict.navigation.dashboard,
      assistant: dict.navigation.assistant,
      accessibility: dict.navigation.accessibility,
    },
    hero: {
      kicker: dict.homepage.heroKicker,
      heading: dict.homepage.heroHeading,
      subtitle: dict.homepage.heroSubtitle,
      searchPlaceholder: dict.homepage.heroSearchPlaceholder,
      searchButton: dict.homepage.heroSearchButton,
      primaryCta: dict.homepage.heroPrimaryCta,
      secondaryCta: dict.homepage.heroSecondaryCta,
    },
    sections: {
      categoriesTitle: dict.homepage.categoriesTitle,
      categoriesSubtitle: dict.homepage.categoriesSubtitle,
      howItWorksTitle: dict.homepage.howItWorksTitle,
      howItWorksSubtitle: dict.homepage.howItWorksSubtitle,
      featuredTitle: dict.homepage.featuredTitle,
      featuredSubtitle: dict.homepage.featuredSubtitle,
      stateDiscoveryTitle: dict.homepage.stateDiscoveryTitle,
      stateDiscoverySubtitle: dict.homepage.stateDiscoverySubtitle,
      updatesTitle: dict.homepage.updatesTitle,
      updatesSubtitle: dict.homepage.updatesSubtitle,
      trustTitle: dict.homepage.trustTitle,
      trustSubtitle: dict.homepage.trustSubtitle,
    },
    lifeStage: {
      title: dict.homepage.lifeStageTitle,
      subtitle: dict.homepage.lifeStageSubtitle,
      disclaimer: dict.homepage.lifeStageDisclaimer,
      ageLabel: dict.homepage.lifeStageAgeLabel,
      agePlaceholder: dict.homepage.lifeStageAgePlaceholder,
      circumstancesLabel: dict.homepage.lifeStageCircumstancesLabel,
      exploreCta: dict.homepage.lifeStageExploreCta,
      checkEligibilityCta: dict.homepage.lifeStageCheckEligibilityCta,
      schemesAvailable: dict.homepage.lifeStageSchemesAvailable,
    },
    assistant: {
      title: dict.chatbot.title,
      subtitle: dict.chatbot.subtitle,
      privacyBanner: dict.chatbot.privacyBanner,
      speakButton: dict.chatbot.speakButton,
      listeningLabel: dict.chatbot.listeningLabel,
      stopListeningLabel: dict.chatbot.stopListeningLabel,
      readAloudLabel: dict.chatbot.readAloudLabel,
      stopSpeakingLabel: dict.chatbot.stopSpeakingLabel,
      autoSpeakLabel: dict.chatbot.autoSpeakLabel,
      placeholder: dict.chatbot.placeholder,
      askButton: dict.chatbot.askButton,
      thinkingLabel: dict.chatbot.thinkingLabel,
      voiceUnsupported: dict.chatbot.voiceUnsupported,
      responseLangLabel: dict.chatbot.responseLangLabel,
      welcomeMessage: dict.chatbot.welcomeMessage,
      starterPrompts: [
        dict.chatbot.starterPrompt1,
        dict.chatbot.starterPrompt2,
        dict.chatbot.starterPrompt3,
        dict.chatbot.starterPrompt4,
        dict.chatbot.starterPrompt5,
      ],
    },
    accessibility: {
      title: dict.accessibility.title,
      subtitle: dict.accessibility.subtitle,
      simplifiedTitle: dict.accessibility.simplifiedTitle,
      simplifiedDesc: dict.accessibility.simplifiedDesc,
      enableSimplified: dict.accessibility.enableSimplified,
      disableSimplified: dict.accessibility.disableSimplified,
      activeBanner: dict.accessibility.activeBanner,
      quickPathsTitle: dict.accessibility.quickPathsTitle,
      languageTitle: dict.accessibility.languageTitle,
    },
    dashboard: {
      missedBenefitsTitle: dict.dashboard.missedBenefitsTitle,
      missedBenefitsSubtitle: dict.dashboard.missedBenefitsSubtitle,
      suggestedRemindersTitle: dict.dashboard.suggestedRemindersTitle,
      suggestedRemindersSubtitle: dict.dashboard.suggestedRemindersSubtitle,
      scheduleReminder: dict.dashboard.scheduleReminder,
      reminderScheduled: dict.dashboard.reminderScheduled,
      assistedCenterHeading: dict.dashboard.assistedCenterHeading,
    },
  };
}

export const TRANSLATIONS: Record<SupportedLanguage, HomeTranslations> = {
  en: buildHomeTranslations(UI_DICTIONARIES.en),
  hi: buildHomeTranslations(UI_DICTIONARIES.hi),
  bn: buildHomeTranslations(UI_DICTIONARIES.bn),
};

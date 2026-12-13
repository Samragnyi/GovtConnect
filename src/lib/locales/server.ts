import { cookies } from "next/headers";
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_COOKIE_NAME,
  createTranslator,
  normalizeLanguage,
  type BoundTranslator,
  type SupportedLanguage,
} from "@/lib/locales";
import { TRANSLATIONS, type HomeTranslations } from "@/lib/i18n";

export async function getServerLanguage(): Promise<SupportedLanguage> {
  try {
    const cookieStore = await cookies();
    const raw = cookieStore.get(LANGUAGE_COOKIE_NAME)?.value;
    return normalizeLanguage(raw, DEFAULT_LANGUAGE);
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

export async function getServerI18n(): Promise<
  BoundTranslator & { t: HomeTranslations }
> {
  const lang = await getServerLanguage();
  const translator = createTranslator(lang);
  return {
    ...translator,
    t: TRANSLATIONS[lang],
  };
}

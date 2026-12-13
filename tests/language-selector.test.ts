import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
  getUi,
  type SupportedLanguage,
} from "../src/lib/i18n";
import {
  localizeDistrictName,
  localizeOption,
  localizeStateName,
} from "../src/lib/locales/helpers";
import {
  deriveBenefitTypes,
  getApplicationAvailability,
  getVerificationDisplay,
} from "../src/lib/scheme-search";
import { SEED_SCHEMES } from "../src/lib/seed-data";
import type { Scheme } from "../src/lib/types";

const BASE_URL = "http://127.0.0.1:3000";

function testSelectorOptionsAndTranslations() {
  assert.deepEqual(
    LANGUAGE_OPTIONS.map((o) => ({ code: o.code, nativeLabel: o.nativeLabel })),
    [
      { code: "en", nativeLabel: "English" },
      { code: "hi", nativeLabel: "हिन्दी" },
      { code: "bn", nativeLabel: "বাংলা" },
    ]
  );

  // Repeated switching sequence across all 3 languages
  const sequence: SupportedLanguage[] = ["en", "hi", "bn", "en", "bn", "hi", "en"];
  const sampleScheme = SEED_SCHEMES.find(
    (s) => s.slug === "kanyashree-prakalpa-west-bengal"
  ) as unknown as Scheme;
  assert.ok(sampleScheme, "kanyashree-prakalpa-west-bengal seed scheme must exist");

  const seenHomeHeadings = new Set<string>();
  const seenStates = new Set<string>();
  const seenDistricts = new Set<string>();
  const seenLevels = new Set<string>();
  const seenVerifications = new Set<string>();
  const seenAvailability = new Set<string>();
  const seenBenefitTypes = new Set<string>();

  for (const lang of sequence) {
    const ui = getUi(lang);
    const t = TRANSLATIONS[lang];
    seenHomeHeadings.add(t.hero.heading);
    seenStates.add(localizeStateName("West Bengal", lang));
    seenDistricts.add(localizeDistrictName("Kolkata", lang));
    seenLevels.add(localizeOption("governmentLevel", "State", lang));
    seenVerifications.add(getVerificationDisplay(sampleScheme, lang).label);
    seenAvailability.add(getApplicationAvailability(sampleScheme, lang).label);
    seenBenefitTypes.add(deriveBenefitTypes(sampleScheme, lang).primaryLabel);
    assert.ok(ui.navigation.register.length > 0);
  }

  assert.equal(seenHomeHeadings.size, 3, "Hero heading must differ across en/hi/bn");
  assert.equal(seenStates.size, 3, "West Bengal state name must localize across en/hi/bn");
  assert.equal(seenDistricts.size, 3, "Kolkata district name must localize across en/hi/bn");
  assert.equal(seenLevels.size, 3, "Government level must localize across en/hi/bn");
  assert.equal(seenVerifications.size, 3, "Verification label must localize across en/hi/bn");
  assert.equal(seenAvailability.size, 3, "Availability label must localize across en/hi/bn");
  assert.equal(seenBenefitTypes.size, 3, "Benefit type label must localize across en/hi/bn");
}

function testClientSwitchArchitecture() {
  const appProviderSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/AppProvider.tsx"),
    "utf8"
  );
  const navbarSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/Navbar.tsx"),
    "utf8"
  );

  // Ensure setLanguage does NOT trigger router.refresh() inside its callback
  const setLangStart = appProviderSrc.indexOf("const setLanguage = useCallback(");
  const setLangEnd = appProviderSrc.indexOf("const setSimplifiedMode = useCallback(");
  assert.ok(setLangStart > 0 && setLangEnd > setLangStart);
  const setLangBlock = appProviderSrc.slice(setLangStart, setLangEnd);
  assert.ok(
    !setLangBlock.includes("router.refresh"),
    "setLanguage must update UI immediately without router.refresh()"
  );
  assert.ok(
    !setLangBlock.includes("location.reload"),
    "setLanguage must not reload the page"
  );
  assert.ok(
    setLangBlock.includes("langSyncSeqRef"),
    "setLanguage must sequence PATCH /api/account updates for rapid switching"
  );

  // Navbar must keep both desktop and mobile/tablet selectors synced to language & setLanguage
  assert.ok(navbarSrc.includes('data-testid="language-selector-desktop"'));
  assert.ok(navbarSrc.includes('data-testid="language-selector-mobile"'));
  assert.ok(navbarSrc.includes("xl:flex") && navbarSrc.includes("xl:hidden"));
}

async function testLiveSsrAndAuthPersistence() {
  // 1. SSR checks on Home & individual scheme page for en, hi, bn
  const checks: Array<{
    lang: SupportedLanguage;
    homeSnippet: string;
    schemeSnippet: string;
  }> = [
    {
      lang: "en",
      homeSnippet: TRANSLATIONS.en.hero.heading,
      schemeSnippet: "Important Dates &amp; Status",
    },
    {
      lang: "hi",
      homeSnippet: TRANSLATIONS.hi.hero.heading,
      schemeSnippet: "महत्वपूर्ण तिथियां व स्थिति",
    },
    {
      lang: "bn",
      homeSnippet: TRANSLATIONS.bn.hero.heading,
      schemeSnippet: "গুরুত্বপূর্ণ তারিখ ও অবস্থা",
    },
  ];

  // Test repeated switching sequence over SSR navigation
  for (const c of [...checks, checks[0], checks[2], checks[1]]) {
    const homeRes = await fetch(`${BASE_URL}/`, {
      headers: { Cookie: `gc_language=${c.lang}` },
    });
    assert.equal(homeRes.status, 200);
    const homeHtml = await homeRes.text();
    assert.ok(
      homeHtml.includes(`<html lang="${c.lang}"`),
      `Home HTML <html lang> expected ${c.lang}`
    );
    assert.ok(
      homeHtml.includes(c.homeSnippet),
      `Home SSR missing expected ${c.lang} heading`
    );

    const schemeRes = await fetch(
      `${BASE_URL}/schemes/kanyashree-prakalpa-west-bengal`,
      {
        headers: { Cookie: `gc_language=${c.lang}` },
      }
    );
    assert.equal(schemeRes.status, 200);
    const schemeHtml = await schemeRes.text();
    assert.ok(
      schemeHtml.includes(`<html lang="${c.lang}"`),
      `Scheme detail HTML <html lang> expected ${c.lang}`
    );
    assert.ok(
      schemeHtml.includes(c.schemeSnippet),
      `Scheme detail page missing ${c.lang} section heading`
    );
  }

  // 2. Test login -> PATCH language (hi -> bn -> en) -> /api/auth/me -> logout
  const loginRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: BASE_URL,
    },
    body: JSON.stringify({
      identifier: "citizen@govtconnect.demo",
      password: "DemoPass@2026",
    }),
  });
  assert.equal(loginRes.status, 200, "Demo citizen login should succeed");

  const setCookieHeader = loginRes.headers.get("set-cookie") || "";
  const sessionCookie = setCookieHeader.split(";")[0];
  assert.ok(sessionCookie.includes("gc_session="), "Login must issue gc_session cookie");

  for (const lang of ["hi", "bn", "en"] as const) {
    const patchRes = await fetch(`${BASE_URL}/api/account`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
        Cookie: `${sessionCookie}; gc_language=${lang}`,
      },
      body: JSON.stringify({ preferred_language: lang }),
    });
    assert.equal(patchRes.status, 200, `PATCH /api/account to ${lang} must succeed`);
    const patchJson = (await patchRes.json()) as { user: { preferred_language: string } };
    assert.equal(patchJson.user.preferred_language, lang);

    const meRes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: `${sessionCookie}; gc_language=${lang}` },
    });
    assert.equal(meRes.status, 200);
    const meJson = (await meRes.json()) as { user: { preferred_language: string } };
    assert.equal(meJson.user.preferred_language, lang);
  }

  const logoutRes = await fetch(`${BASE_URL}/api/auth/logout`, {
    method: "POST",
    headers: {
      Origin: BASE_URL,
      Cookie: `${sessionCookie}; gc_language=bn`,
    },
  });
  assert.equal(logoutRes.status, 200, "Logout must succeed");

  // Confirm scheme page still honors gc_language=bn after logout
  const postLogoutSchemeRes = await fetch(
    `${BASE_URL}/schemes/kanyashree-prakalpa-west-bengal`,
    {
      headers: { Cookie: "gc_language=bn" },
    }
  );
  assert.equal(postLogoutSchemeRes.status, 200);
  const postLogoutHtml = await postLogoutSchemeRes.text();
  assert.ok(postLogoutHtml.includes('<html lang="bn"'));
  assert.ok(postLogoutHtml.includes("গুরুত্বপূর্ণ তারিখ ও অবস্থা"));
}

async function main() {
  testSelectorOptionsAndTranslations();
  testClientSwitchArchitecture();
  await testLiveSsrAndAuthPersistence();
  console.log(
    "All language selector switching, desktop/mobile markup, scheme page SSR, and auth persistence checks passed."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

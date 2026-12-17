"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { siteCopy, type SiteLang } from "@/lib/site-i18n";

type SiteLanguageContextValue = {
  lang: SiteLang;
  setLang: (lang: SiteLang) => void;
  copy: (typeof siteCopy)[SiteLang];
};

const SiteLanguageContext = createContext<SiteLanguageContextValue | null>(null);

// Keep a choice across client-side navigation even if storage is disabled.
let sessionLanguage: SiteLang | undefined;

export function SiteLanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<SiteLang>("zh");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem("bluewhale_site_lang");
        if (!sessionLanguage && (stored === "zh" || stored === "ja" || stored === "en")) {
          setLangState(stored);
        }
      } catch {
        // Some browsers deny access to local storage.
      }
      if (sessionLanguage) setLangState(sessionLanguage);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    document.documentElement.lang =
      lang === "zh" ? "zh-CN" : lang === "ja" ? "ja" : "en";
  }, [lang]);

  function setLang(value: SiteLang) {
    setLangState(value);
    sessionLanguage = value;
    try {
      window.localStorage.setItem("bluewhale_site_lang", value);
    } catch {
      // Continue with the in-memory selection.
    }
  }

  const value = useMemo(
    () => ({ lang, setLang, copy: siteCopy[lang] }),
    [lang]
  );

  return (
    <SiteLanguageContext.Provider value={value}>
      {children}
    </SiteLanguageContext.Provider>
  );
}

export function useSiteLanguage() {
  const ctx = useContext(SiteLanguageContext);
  if (!ctx) {
    throw new Error("useSiteLanguage must be used inside SiteLanguageProvider");
  }
  return ctx;
}

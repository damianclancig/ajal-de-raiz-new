
import { cookies } from "next/headers";
import type { Language } from "./types";

export const getLanguage = async (): Promise<Language> => {
    const cookieStore = await cookies();
    const langCookie = cookieStore.get('language');
    const lang = langCookie?.value;
    if (lang === 'en' || lang === 'es' || lang === 'pt') {
        return lang;
    }
    return 'es'; 
};

import { Injectable, signal } from '@angular/core';
import type { ReadingLanguage } from '../types';

type Copy = Record<string, string>;

const base: Copy = {
  'app.tagline': 'Vedic companion',
  'app.heroKicker': 'A considered cosmic reading',
  'app.heroTitle': 'Your chart,',
  'app.heroAccent': 'with clarity.',
  'app.heroText': 'Explore planetary patterns, dasha timing, and practical guidance grounded in Lahiri sidereal calculations and classical Vedic interpretation.',
  'app.consultation': 'Begin your consultation',
  'app.single': 'Single Chart',
  'app.milan': 'Kundli Milan',
  'app.transit': 'Transit',
  'app.fullName': 'Full name',
  'app.dob': 'Date of birth',
  'app.birthTime': 'Birth time',
  'app.timeUnknown': 'Time unknown',
  'app.sunriseFallback': 'Use sunrise / Chandra fallback',
  'app.birthPlace': 'Place of birth',
  'app.partnerDetails': 'Partner details',
  'app.partnerName': 'Partner name',
  'app.specificQuestion': 'Specific question',
  'app.calculate': 'Calculate',
  'app.reveal': 'Reveal my chart',
  'app.compatibility': 'Calculate compatibility',
  'app.calculating': 'Calculating…',
  'app.required': 'Please complete the required birth details.',
  'app.newChart': 'New chart',
  'app.workspace': 'Companion workspace',
  'app.footer': 'For self-reflection and cultural insight; not a substitute for professional medical, legal, or financial advice.',
  'app.placeholderName': 'Your name',
  'app.placeholderCity': 'Search city…',
  'app.placeholderQuestion': 'What would you like to understand?',
  'chat.title': 'Ask about your Kundli',
  'chat.clear': 'Clear chat',
  'chat.subtitle': 'Ask any question about your chart, timing, relationships, career, health, or dasha cycle.',
  'chat.placeholder': 'Ask a question related to your Kundli…',
  'chat.send': 'Send question',
  'chat.limitTooltip': 'Daily limit exhausted. Please try again tomorrow.',
  'chat.limitLoadError': 'Unable to verify today’s remaining limit. Please try again.',
};

const translations: Record<Exclude<ReadingLanguage, 'en'>, Copy> = {
  hi: {
    'app.tagline': 'वैदिक साथी',
    'app.heroKicker': 'एक विचारपूर्ण cosmic reading',
    'app.heroTitle': 'आपकी कुंडली,',
    'app.heroAccent': 'स्पष्टता के साथ।',
    'app.heroText': 'लाहिरी साइडरियल गणना और वैदिक व्याख्या के आधार पर ग्रहों, दशा और व्यावहारिक मार्गदर्शन जानें।',
    'app.consultation': 'अपनी consultation शुरू करें',
    'app.single': 'एकल कुंडली',
    'app.milan': 'कुंडली मिलान',
    'app.transit': 'गोचर',
    'app.fullName': 'पूरा नाम',
    'app.dob': 'जन्म तिथि',
    'app.birthTime': 'जन्म समय',
    'app.timeUnknown': 'समय अज्ञात',
    'app.sunriseFallback': 'सूर्योदय / चंद्र fallback',
    'app.birthPlace': 'जन्म स्थान',
    'app.partnerDetails': 'साथी का विवरण',
    'app.partnerName': 'साथी का नाम',
    'app.specificQuestion': 'विशिष्ट प्रश्न',
    'app.reveal': 'मेरी कुंडली देखें',
    'app.compatibility': 'अनुकूलता गणना करें',
    'app.calculating': 'गणना हो रही है…',
    'app.required': 'कृपया सभी आवश्यक जन्म विवरण भरें।',
    'app.newChart': 'नई कुंडली',
    'app.workspace': 'साथी workspace',
    'app.footer': 'स्व-अवलोकन और सांस्कृतिक समझ के लिए; पेशेवर चिकित्सा, कानूनी या वित्तीय सलाह का विकल्प नहीं।',
    'app.placeholderName': 'आपका नाम',
    'app.placeholderCity': 'शहर खोजें…',
    'app.placeholderQuestion': 'आप क्या समझना चाहेंगे?',
    'chat.title': 'अपनी कुंडली के बारे में पूछें',
    'chat.clear': 'चैट साफ़ करें',
    'chat.subtitle': 'कुंडली, समय, रिश्ते, करियर, स्वास्थ्य या दशा के बारे में कोई प्रश्न पूछें।',
    'chat.placeholder': 'अपनी कुंडली से संबंधित प्रश्न पूछें…',
    'chat.send': 'प्रश्न भेजें',
    'chat.limitTooltip': 'आज की दैनिक सीमा समाप्त हो गई है। कृपया कल फिर प्रयास करें।',
    'chat.limitLoadError': 'आज की शेष सीमा सत्यापित नहीं हो सकी। कृपया फिर प्रयास करें।',
  },
  hinglish: {
    'app.tagline': 'Vedic companion',
    'app.heroKicker': 'Ek thoughtful cosmic reading',
    'app.heroTitle': 'Aapki kundli,',
    'app.heroAccent': 'clarity ke saath.',
    'app.heroText': 'Lahiri sidereal calculations aur classical Vedic interpretation se planetary patterns, dasha timing aur practical guidance explore karein.',
    'app.consultation': 'Apni consultation shuru karein',
    'app.single': 'Single Chart',
    'app.milan': 'Kundli Milan',
    'app.transit': 'Transit',
    'app.fullName': 'Full name',
    'app.dob': 'Date of birth',
    'app.birthTime': 'Birth time',
    'app.timeUnknown': 'Time unknown',
    'app.sunriseFallback': 'Sunrise / Chandra fallback',
    'app.birthPlace': 'Place of birth',
    'app.partnerDetails': 'Partner details',
    'app.partnerName': 'Partner name',
    'app.specificQuestion': 'Specific question',
    'app.reveal': 'Meri chart dekhein',
    'app.compatibility': 'Compatibility calculate karein',
    'app.calculating': 'Calculate ho raha hai…',
    'app.required': 'Please required birth details complete karein.',
    'app.newChart': 'New chart',
    'app.workspace': 'Companion workspace',
    'app.footer': 'Self-reflection aur cultural insight ke liye; professional medical, legal ya financial advice ka substitute nahi.',
    'app.placeholderName': 'Aapka naam',
    'app.placeholderCity': 'City search karein…',
    'app.placeholderQuestion': 'Aap kya samajhna chahenge?',
    'chat.title': 'Apni Kundli ke baare mein poochhein',
    'chat.clear': 'Chat clear karein',
    'chat.subtitle': 'Chart, timing, relationships, career, health ya dasha cycle ke baare mein koi sawal poochhein.',
    'chat.placeholder': 'Apni Kundli se related sawal poochhein…',
    'chat.send': 'Sawal bhejein',
    'chat.limitTooltip': 'Daily limit khatam ho gayi hai. Kal dobara try karein.',
    'chat.limitLoadError': 'Aaj ki remaining limit verify nahi ho saki. Please dobara try karein.',
  },
};

@Injectable({ providedIn: 'root' })
export class I18nService {
  readonly language = signal<ReadingLanguage>('en');

  setLanguage(language: ReadingLanguage): void {
    this.language.set(language);
  }

  t(key: string): string {
    const language = this.language();
    return language === 'en' ? (base[key] ?? key) : (translations[language][key] ?? base[key] ?? key);
  }
}

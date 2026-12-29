export type ReadingLanguage = 'en' | 'hi' | 'hinglish';

export interface PlanetPosition {
  name: 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' | 'Rahu' | 'Ketu';
  sign: string;
  signSanskrit: string;
  signIndex: number;
  degree: number;
  longitude: number;
  house: number;
  nakshatra: string;
  nakshatraLord: string;
  pada: number;
  isRetrograde: boolean;
  isCombust: boolean;
  dignity: 'Exalted' | 'Debilitated' | 'Own Sign' | 'Friendly' | 'Neutral' | 'Enemy';
  houseFromMoon?: number;
}

export interface DashaPeriod {
  planet: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  antardashas?: { planet: string; startDate: string; endDate: string; isCurrent: boolean }[];
}

export interface KundliChartData {
  meta: {
    name: string;
    dob: string;
    tob: string;
    timeUnknown: boolean;
    usedFallback: 'sunrise' | 'chandra' | null;
    place: string;
    lat: number;
    lng: number;
    timezone: string;
    utcIso: string;
    ayanamsa: number;
    ayanamsaFormatted: string;
    computedAt: string;
  };
  ascendant: {
    sign: string;
    signSanskrit: string;
    signIndex: number;
    degree: number;
    longitude: number;
    nakshatra: string;
    nakshatraLord: string;
    pada: number;
  };
  d9Ascendant: KundliChartData['ascendant'];
  houses: { house: number; sign: string; signIndex: number; lord: string; planets: string[] }[];
  planets: PlanetPosition[];
  d9Planets: PlanetPosition[];
  dashas: DashaPeriod[];
  currentTransits: PlanetPosition[];
  sadeSati: {
    isActive: boolean;
    phase: 'Rising' | 'Peak' | 'Setting' | 'None';
    saturnSign: string;
    natalMoonSign: string;
    summary: string;
  };
}

export interface BirthInput {
  name: string;
  dob: string;
  tob: string;
  timeUnknown: boolean;
  place: string;
  lat: number;
  lng: number;
  timezone: string;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

export interface LifeAreaPrediction {
  area: 'Career' | 'Marriage' | 'Behaviour' | 'Wealth' | 'Home' | 'Health';
  prediction: string;
}

export interface LifeAreaPredictionsResult {
  predictions: LifeAreaPrediction[];
  generated: boolean;
  model?: string;
}

export interface CityEntry {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezone: string;
}

export interface MilanResult {
  personAChart: KundliChartData;
  personBChart: KundliChartData;
  totalScore: number;
  maxScore: number;
  percentage: number;
  compatibilityBand: string;
  kutas: {
    name: string;
    sanskritMeaning: string;
    score: number;
    maxScore: number;
    personAValue: string;
    personBValue: string;
    verdict: string;
    note: string;
  }[];
  manglik: { compatible: boolean; summary: string };
  doshaAlerts: string[];
  strengths: string[];
  considerations: string[];
  aiSummary: string;
  aiGenerated: boolean;
}

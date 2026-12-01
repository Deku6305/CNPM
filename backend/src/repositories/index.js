import Accounts from "./accountsRepository.js";
import Languages from "./languagesRepository.js";
import Pois from "./poisRepository.js";
import PoiTranslations from "./poiTranslationsRepository.js";
import Tours from "./toursRepository.js";
import TourTranslations from "./tourTranslationsRepository.js";
import TourPois from "./tourPoisRepository.js";
import AppSessions from "./appSessionsRepository.js";
import PoiListens from "./poiListensRepository.js";

export default {
    accounts: Accounts,
    languages: Languages,
    pois: Pois,
    poiTranslations: PoiTranslations,
    tours: Tours,
    tourTranslations: TourTranslations,
    tourPois: TourPois,
    appSessions: AppSessions,
    poiListens: PoiListens,
    Account: Accounts,
    Language: Languages,
    Poi: Pois,
    PoiTranslation: PoiTranslations,
    Tour: Tours,
    TourTranslation: TourTranslations,
    TourPoi: TourPois,
    AppSession: AppSessions,
    PoiListen: PoiListens,
};

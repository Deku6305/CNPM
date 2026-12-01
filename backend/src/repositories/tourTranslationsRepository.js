import TourTranslations from "../model/TourTranslations.js";

export const createTourTranslation = async (data) => {
    try { return await TourTranslations.create(data); } catch (error) { throw error; }
};
export const getAllTourTranslations = async () => {
    try { return await TourTranslations.findAll(); } catch (error) { throw error; }
};
export const getTourTranslation = async (tourId, languageCode) => {
    try {
        return await TourTranslations.findOne({ where: { tour_id: tourId, language_code: languageCode } });
    } catch (error) { throw error; }
};
export const updateTourTranslation = async (tourId, languageCode, data) => {
    try {
        const translation = await getTourTranslation(tourId, languageCode);
        if (!translation) return null;
        await translation.update(data);
        return translation;
    } catch (error) { throw error; }
};
export const deleteTourTranslation = async (tourId, languageCode) => {
    try {
        const translation = await getTourTranslation(tourId, languageCode);
        if (!translation) return null;
        await translation.destroy();
        return translation;
    } catch (error) { throw error; }
};
export default {
    createTourTranslation, getAllTourTranslations, getTourTranslation,
    updateTourTranslation, deleteTourTranslation,
};

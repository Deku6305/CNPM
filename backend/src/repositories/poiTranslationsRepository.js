import PoiTranslations from "../model/PoiTranslations.js";

export const createPoiTranslation = async (data) => {
    try { return await PoiTranslations.create(data); } catch (error) { throw error; }
};
export const getAllPoiTranslations = async () => {
    try { return await PoiTranslations.findAll(); } catch (error) { throw error; }
};

export const getTranslationsByPoiId = async (id) => {
    try { return await PoiTranslations.findAll({ where: { poi_id: id } }); } catch (error) { throw error; }
};

export const getPoiTranslation = async (poiId, languageCode) => {
    try {
        return await PoiTranslations.findOne({ where: { poi_id: poiId, language_code: languageCode } });
    } catch (error) { throw error; }
};
export const updatePoiTranslation = async (poiId, languageCode, data) => {
    try {
        const translation = await getPoiTranslation(poiId, languageCode);
        if (!translation) return null;
        await translation.update(data);
        return translation;
    } catch (error) { throw error; }
};
export const deletePoiTranslation = async (poiId, languageCode) => {
    try {
        const translation = await getPoiTranslation(poiId, languageCode);
        if (!translation) return null;
        await translation.destroy();
        return translation;
    } catch (error) { throw error; }
};
export default {
    createPoiTranslation, getAllPoiTranslations, getPoiTranslation, getTranslationsByPoiId,
    updatePoiTranslation, deletePoiTranslation,
};

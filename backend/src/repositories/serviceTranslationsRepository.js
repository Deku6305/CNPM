import ServiceTranslations from "../model/ServiceTranslations.js";

export const createServiceTranslation = async (data) => {
    try { return await ServiceTranslations.create(data); } catch (error) { throw error; }
};
export const getAllServiceTranslations = async () => {
    try { return await ServiceTranslations.findAll(); } catch (error) { throw error; }
};
export const getServiceTranslation = async (serviceId, languageCode) => {
    try {
        return await ServiceTranslations.findOne({ where: { service_id: serviceId, language_code: languageCode } });
    } catch (error) { throw error; }
};
export const updateServiceTranslation = async (serviceId, languageCode, data) => {
    try {
        const translation = await getServiceTranslation(serviceId, languageCode);
        if (!translation) return null;
        await translation.update(data);
        return translation;
    } catch (error) { throw error; }
};
export const deleteServiceTranslation = async (serviceId, languageCode) => {
    try {
        const translation = await getServiceTranslation(serviceId, languageCode);
        if (!translation) return null;
        await translation.destroy();
        return translation;
    } catch (error) { throw error; }
};
export default {
    createServiceTranslation, getAllServiceTranslations, getServiceTranslation,
    updateServiceTranslation, deleteServiceTranslation,
};

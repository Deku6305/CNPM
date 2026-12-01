import Languages from "../model/Languages.js";

export const createLanguage = async (languageData) => {
    try { return await Languages.create(languageData); } catch (error) { throw error; }
};
export const getAllLanguages = async () => {
    try { return await Languages.findAll(); } catch (error) { throw error; }
};
export const getLanguageByCode = async (code) => {
    try { return await Languages.findByPk(code); } catch (error) { throw error; }
};
export const updateLanguage = async (code, updatedData) => {
    try {
        const language = await Languages.findByPk(code);
        if (!language) return null;
        await language.update(updatedData);
        return language;
    } catch (error) { throw error; }
};
export const deleteLanguage = async (code) => {
    try {
        const language = await Languages.findByPk(code);
        if (!language) return null;
        await language.destroy();
        return language;
    } catch (error) { throw error; }
};
export default { createLanguage, getAllLanguages, getLanguageByCode, updateLanguage, deleteLanguage };

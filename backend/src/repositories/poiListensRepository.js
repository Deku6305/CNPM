import PoiListens from "../model/PoiListens.js";

export const createPoiListen = async (data) => {
    try { return await PoiListens.create(data); } catch (error) { throw error; }
};
export const getAllPoiListens = async () => {
    try { return await PoiListens.findAll(); } catch (error) { throw error; }
};
export const getPoiListenById = async (id) => {
    try { return await PoiListens.findByPk(id); } catch (error) { throw error; }
};
export const updatePoiListen = async (id, data) => {
    try {
        const listen = await PoiListens.findByPk(id);
        if (!listen) return null;
        await listen.update(data);
        return listen;
    } catch (error) { throw error; }
};
export const deletePoiListen = async (id) => {
    try {
        const listen = await PoiListens.findByPk(id);
        if (!listen) return null;
        await listen.destroy();
        return listen;
    } catch (error) { throw error; }
};
export default {
    createPoiListen, getAllPoiListens, getPoiListenById,
    updatePoiListen, deletePoiListen,
};

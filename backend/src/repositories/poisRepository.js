import Pois from "../model/Pois.js";

export const createPoi = async (poiData) => {
    try { return await Pois.create(poiData); } catch (error) { throw error; }
};
export const getAllPois = async () => {
    try { return await Pois.findAll(); } catch (error) { throw error; }
};
export const getPoiById = async (id) => {
    try { return await Pois.findByPk(id); } catch (error) { throw error; }
};
export const updatePoi = async (id, updatedData) => {
    try {
        const poi = await Pois.findByPk(id);
        if (!poi) return null;
        await poi.update(updatedData);
        return poi;
    } catch (error) { throw error; }
};
export const deletePoi = async (id) => {
    try {
        const poi = await Pois.findByPk(id);
        if (!poi) return null;
        await poi.destroy();
        return poi;
    } catch (error) { throw error; }
};
export default { createPoi, getAllPois, getPoiById, updatePoi, deletePoi };

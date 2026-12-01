import TourPois from "../model/TourPois.js";

export const createTourPoi = async (data) => {
    try { return await TourPois.create(data); } catch (error) { throw error; }
};
export const getAllTourPois = async () => {
    try { return await TourPois.findAll(); } catch (error) { throw error; }
};
export const getTourPoi = async (tourId, poiId) => {
    try { return await TourPois.findOne({ where: { tour_id: tourId, poi_id: poiId } }); }
    catch (error) { throw error; }
};
export const updateTourPoi = async (tourId, poiId, data) => {
    try {
        const tourPoi = await getTourPoi(tourId, poiId);
        if (!tourPoi) return null;
        await tourPoi.update(data);
        return tourPoi;
    } catch (error) { throw error; }
};
export const deleteTourPoi = async (tourId, poiId) => {
    try {
        const tourPoi = await getTourPoi(tourId, poiId);
        if (!tourPoi) return null;
        await tourPoi.destroy();
        return tourPoi;
    } catch (error) { throw error; }
};
export default { createTourPoi, getAllTourPois, getTourPoi, updateTourPoi, deleteTourPoi };

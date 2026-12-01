import Tours from "../model/Tours.js";

export const createTour = async (tourData) => {
    try { return await Tours.create(tourData); } catch (error) { throw error; }
};
export const getAllTours = async () => {
    try { return await Tours.findAll(); } catch (error) { throw error; }
};
export const getTourById = async (id) => {
    try { return await Tours.findByPk(id); } catch (error) { throw error; }
};
export const updateTour = async (id, updatedData) => {
    try {
        const tour = await Tours.findByPk(id);
        if (!tour) return null;
        await tour.update(updatedData);
        return tour;
    } catch (error) { throw error; }
};
export const deleteTour = async (id) => {
    try {
        const tour = await Tours.findByPk(id);
        if (!tour) return null;
        await tour.destroy();
        return tour;
    } catch (error) { throw error; }
};
export default { createTour, getAllTours, getTourById, updateTour, deleteTour };

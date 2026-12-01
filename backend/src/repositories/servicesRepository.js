import Services from "../model/Services.js";

export const createService = async (serviceData) => {
    try { return await Services.create(serviceData); } catch (error) { throw error; }
};
export const getAllServices = async () => {
    try { return await Services.findAll(); } catch (error) { throw error; }
};
export const getServiceById = async (id) => {
    try { return await Services.findByPk(id); } catch (error) { throw error; }
};
export const getServiceByCode = async (code) => {
    try { return await Services.findOne({ where: { code } }); } catch (error) { throw error; }
};
export const updateService = async (id, updatedData) => {
    try {
        const service = await Services.findByPk(id);
        if (!service) return null;
        await service.update(updatedData);
        return service;
    } catch (error) { throw error; }
};
export const deleteService = async (id) => {
    try {
        const service = await Services.findByPk(id);
        if (!service) return null;
        await service.destroy();
        return service;
    } catch (error) { throw error; }
};
export default {
    createService, getAllServices, getServiceById, getServiceByCode,
    updateService, deleteService,
};

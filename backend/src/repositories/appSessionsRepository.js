import AppSessions from "../model/AppSessions.js";

export const createAppSession = async (data) => {
    try { return await AppSessions.create(data); } catch (error) { throw error; }
};
export const getAllAppSessions = async () => {
    try { return await AppSessions.findAll(); } catch (error) { throw error; }
};
export const getAppSessionByDeviceId = async (deviceId) => {
    try { return await AppSessions.findByPk(deviceId); } catch (error) { throw error; }
};
export const updateAppSession = async (deviceId, data) => {
    try {
        const session = await AppSessions.findByPk(deviceId);
        if (!session) return null;
        await session.update(data);
        return session;
    } catch (error) { throw error; }
};
export const deleteAppSession = async (deviceId) => {
    try {
        const session = await AppSessions.findByPk(deviceId);
        if (!session) return null;
        await session.destroy();
        return session;
    } catch (error) { throw error; }
};
export default {
    createAppSession, getAllAppSessions, getAppSessionByDeviceId,
    updateAppSession, deleteAppSession,
};

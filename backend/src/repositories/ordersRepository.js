import Orders from "../model/Orders.js";

export const createOrder = async (orderData) => {
    try { return await Orders.create(orderData); } catch (error) { throw error; }
};
export const getAllOrders = async () => {
    try { return await Orders.findAll(); } catch (error) { throw error; }
};
export const getOrderById = async (id) => {
    try { return await Orders.findByPk(id); } catch (error) { throw error; }
};
export const getOrderByCode = async (orderCode) => {
    try { return await Orders.findOne({ where: { order_code: orderCode } }); } catch (error) { throw error; }
};
export const getOrderByQrToken = async (qrToken) => {
    try { return await Orders.findOne({ where: { qr_token: qrToken } }); } catch (error) { throw error; }
};
export const updateOrder = async (id, updatedData) => {
    try {
        const order = await Orders.findByPk(id);
        if (!order) return null;
        await order.update(updatedData);
        return order;
    } catch (error) { throw error; }
};
export const deleteOrder = async (id) => {
    try {
        const order = await Orders.findByPk(id);
        if (!order) return null;
        await order.destroy();
        return order;
    } catch (error) { throw error; }
};
export default {
    createOrder, getAllOrders, getOrderById, getOrderByCode,
    getOrderByQrToken, updateOrder, deleteOrder,
};

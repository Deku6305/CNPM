import { db } from "../configs/database.js";
import ordersRepository from "../repositories/ordersRepository.js";

export const listOrders = async (status) => {
    try {
        const { rows } = await db.query(`
            SELECT o.id, o.order_code AS "orderCode", o.status, o.quantity,
                   o.total_amount::float AS total,
                   o.customer_name AS "customerName",
                   o.customer_phone AS phone,
                   to_char(o.visit_date, 'DD/MM/YYYY') AS "visitDate",
                   o.note, o.created_at,
                   s.code AS "serviceCode",
                   COALESCE(st.name, s.code) AS "serviceName"
            FROM orders o
            JOIN services s ON s.id = o.service_id
            LEFT JOIN service_translations st
              ON st.service_id = s.id AND st.language_code = 'vi'
            WHERE ($1::text = '' OR o.status::text = $1)
            ORDER BY o.created_at DESC
        `, [status || '']);
        return rows;
    } catch (error) { throw error; }
};
export const confirmPayment = async (id, accountId) => {
    try {
        // Atomic transition: repeated/concurrent confirmations cannot move paid_at.
        const { rows: [order] } = await db.query(`
            UPDATE orders SET status = 'paid', paid_at = now(), confirmed_by = $2
            WHERE id = $1 AND status = 'pending'
            RETURNING *
        `, [id, accountId]);
        return order || null;
    } catch (error) { throw error; }
};

export const cancel = async (id) => {
    try {
        const order = await ordersRepository.getOrderById(id);
        if (!order || !["pending", "paid"].includes(order.status)) return null;
        return await ordersRepository.updateOrder(id, { status: "cancelled" });
    } catch (error) { throw error; }
};

export const checkin = async (code, accountId) => {
    try {
        const token = String(code || "").trim().replace(/^LU:/i, "");
        const order = await ordersRepository.getOrderByQrToken(token) ||
            await ordersRepository.getOrderByCode(token);
        if (!order) return { result: "not_found" };
        if (order.status === "pending") return { result: "unpaid", order };
        if (order.status === "cancelled") return { result: "cancelled", order };
        if (order.status === "used") return { result: "already_used", order };
        const updatedOrder = await ordersRepository.updateOrder(order.id, {
            status: "used",
            used_at: new Date(),
            checked_by: accountId,
        });
        return { result: "ok", order: updatedOrder };
    } catch (error) { throw error; }
};

export default { listOrders, confirmPayment, cancel, checkin };


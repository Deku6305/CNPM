import staffService from "../services/staffService.js";

const getAllOrders = async (req, res) => {
  try {
    const status = req.query.status;
    const orders = await staffService.listOrders(status);
    res.json(orders);
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const confirmPayment = async (req, res) => {
  try {
    const id = req.params.id;
    const accountId = req.user.id;
    const order = await staffService.confirmPayment(id, accountId);
    if (!order) return res.status(409).json({ error: "Đơn không ở trạng thái chờ thanh toán" });
    res.json({ ok: true, order });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const cancelOrder = async (req, res) => {
  try {
    const id = req.params.id;
    const order = await staffService.cancel(id);
    if (!order) return res.status(409).json({ error: "Không thể huỷ đơn này" });
    res.json({ ok: true, order });
  } catch (error) { res.status(400).json({ error: error.message }); }
};

const checkin = async (req, res) => {
  try {
    const code = req.body?.code;
    const accountId = req.user.id;
    const result = await staffService.checkin(code, accountId);
    res.json(result);
  } catch (error) { res.status(400).json({ error: error.message }); }
};

export default { getAllOrders, confirmPayment, cancelOrder, checkin };

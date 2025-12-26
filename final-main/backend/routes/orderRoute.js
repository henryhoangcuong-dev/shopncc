import express from 'express';
import { Order } from '../models/orderModel.js';
import { Cart } from '../models/cartModel.js';
import { Product } from '../models/productModel.js';
import { Voucher } from '../models/voucherModel.js'
import { verifyToken, verifyAdmin } from '../middleware/authMiddleware.js';
import { FixedSubtotalCalculator, VoucherDiscountDecorator } from '../services/pricing/priceCalculator.js';
import { PaymentService } from '../services/payment/paymentFactory.js';

const router = express.Router();

router.post('/', verifyToken, async (request, response) => {
    try {
        const { accountId, shippingAddress, phone, items, paymentMethod, note, voucherCode, voucherCodes } = request.body;

        if (!accountId) return response.status(400).send({ message: "Thiếu accountId" });
        if (request.user.id !== accountId) return response.status(403).json({ message: "Không có quyền!" });
        if (!items || items.length === 0) return response.status(400).send({ message: "Giỏ hàng rỗng" });

        let productTotal = 0;  
        const orderItems = [];
 
        for (const clientItem of items) {
            const productInDb = await Product.findById(clientItem.productId);
            if (!productInDb) {
                return response.status(404).json({ message: `Không tìm thấy sản phẩm ID: ${clientItem.productId}` });
            }
            if (productInDb.soLuongConLai < clientItem.quantity) {
                return response.status(400).json({ message: `Sản phẩm "${productInDb.tenSanPham}" không đủ hàng!` });
            } 
            orderItems.push({
                product: productInDb._id,
                quantity: clientItem.quantity,
                size: clientItem.size,
                price: productInDb.giaBan 
            });

            productTotal += clientItem.quantity * productInDb.giaBan;
        }
 
        const incomingCodes = Array.isArray(voucherCodes)
            ? voucherCodes
            : (voucherCode ? [voucherCode] : []);
        const normalizedCodes = incomingCodes
            .filter(Boolean)
            .map(c => String(c).trim())
            .filter(c => c.length > 0)
            .map(c => c.toUpperCase());

        const voucherDocs = normalizedCodes.length > 0
            ? await Voucher.find({ maGiamGia: { $in: normalizedCodes }, trangThai: 'Online' })
            : [];
        const voucherByCode = new Map(voucherDocs.map(v => [v.maGiamGia, v]));
        const orderedVouchers = normalizedCodes
            .map(code => voucherByCode.get(code))
            .filter(Boolean);

        let calculator = new FixedSubtotalCalculator(productTotal);
        for (const v of orderedVouchers) {
            calculator = new VoucherDiscountDecorator(calculator, v);
        }

        const pricing = await calculator.calculate();
        const discountAmount = pricing.discount;
        const appliedVoucherIds = Array.isArray(pricing.appliedVoucherIds)
            ? pricing.appliedVoucherIds
            : (pricing.appliedVoucherId ? [pricing.appliedVoucherId] : []);
        const finalTotalPrice = pricing.total;

        if (appliedVoucherIds.length > 0) {
            await Promise.all(
                appliedVoucherIds.map(id => Voucher.findByIdAndUpdate(id, { $inc: { soLanDaSuDung: 1 } }))
            );
        }
 
        const { payment } = PaymentService.run(paymentMethod);
        const paymentAuth = await payment.authorize();

        const newOrder = await Order.create({
            account: accountId,
            items: orderItems,
            totalPrice: finalTotalPrice,
            shippingAddress: shippingAddress,
            phone: phone,
            pttt: payment.method,
            note: note || "",
            status: "Pending",
            vouchers: appliedVoucherIds  
        });
 
        await Promise.all(orderItems.map(async (item) => {
            await Product.findByIdAndUpdate(item.product, {
                $inc: { soLuongConLai: -item.quantity, soLuongDaBan: item.quantity }
            });
        }));
 
        const currentCart = await Cart.findOne({ account: accountId });
        if (currentCart) {
            currentCart.items = currentCart.items.filter(cItem => { 
                return !orderItems.some(oItem => 
                    oItem.product.toString() === cItem.product.toString() && 
                    oItem.size === cItem.size
                );
            }); 
             await currentCart.save();
        }

        return response.status(201).json({
            message: payment.method === 'COD' ? "Đặt hàng thành công!" : "Tạo đơn hàng thành công, vui lòng thanh toán!",
            order: newOrder,
            payment: {
                method: payment.method,
                ...(paymentAuth || {})
            }
        });

    } catch (error) {
        console.error("Order Error:", error);
        return response.status(500).send({ message: error.message });
    }
});

router.get('/', verifyAdmin, async (request, response) => {
    try {
        const orders = await Order.find({})
            .populate('account', 'username email') 
            .populate({
                path: 'items.product',
                select: 'tenSanPham imageUrl' 
            })
            .populate('vouchers')
            .sort({ createdAt: -1 }); 
            
        return response.status(200).json({
            count: orders.length,
            data: orders
        });
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

router.get('/user/:accountId', verifyToken, async (request, response) => {
    try {
        const { accountId } = request.params;
        if (request.user.role !== 'admin' && request.user.id !== accountId) {
             return response.status(403).json({ message: "Không có quyền xem đơn hàng này!" });
        }

        const orders = await Order.find({ account: accountId })
            .populate({
                path: 'items.product',
                select: 'tenSanPham imageUrl' 
            })
            .sort({ createdAt: -1 });
        return response.status(200).json(orders);
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

router.get('/:id', verifyToken, async (request, response) => {
    try {
        const { id } = request.params;
        const order = await Order.findById(id)
            .populate('account', 'username email phone')
            .populate('items.product'); 

        if (!order) {
            return response.status(404).json({ message: "Order not found" });
        }

        if (request.user.role !== 'admin' && request.user.id !== order.account._id.toString()) {
            return response.status(403).json({ message: "Không có quyền xem chi tiết đơn hàng này!" });
        }

        return response.status(200).json(order);
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

router.put('/:id', verifyToken, async (request, response) => {
    try {
        const { id } = request.params;
        const { status } = request.body; 
        
        const order = await Order.findById(id);
        if (!order) {
            return response.status(404).send({ message: "Order not found!" });
        }

        if (request.user.role !== 'admin') {
            if (order.account.toString() !== request.user.id) {
                return response.status(403).json({ message: "Không phải đơn hàng của bạn!" });
            }
            if (status !== 'Cancelled') {
                return response.status(403).json({ message: "Bạn chỉ có quyền Hủy đơn hàng!" });
            }
            if (order.status !== 'Pending') {
                return response.status(400).json({ message: "Đơn hàng đã được xử lý, không thể hủy!" });
            }
        }
        if (status === 'Cancelled' && order.status !== 'Cancelled') {
            await Promise.all(order.items.map(async (item) => {
                await Product.findByIdAndUpdate(item.product, {
                    $inc: { 
                        soLuongConLai: +item.quantity, 
                        soLuongDaBan: -item.quantity  
                    }
                });
            }));
        }

        order.status = status;
        await order.save(); 

        return response.status(200).send({ message: "Order status updated successfully!", order });
    } catch (error) {
        console.log(error.message);
        return response.status(500).send({ message: error.message });
    }
});

router.delete('/:id', verifyAdmin, async (request, response) => {
    try {
        const { id } = request.params;
        const result = await Order.findByIdAndUpdate(
            id,
            {status: 'Cancelled'},
            { new: true }
        );
        if (!result) {
            return response.status(404).send({ message: "Order not found!" });
        }
        return response.status(200).send({ message: "Order deleted successfully!" });
    } catch (error) {
        return response.status(500).send({ message: error.message });
    }
});

export default router;
export class PriceCalculator {
    async calculate() {
        throw new Error('Not implemented');
    }
}
export class FixedSubtotalCalculator extends PriceCalculator {
    constructor(subtotal) {
        super();
        this.subtotal = subtotal;
    }
    async calculate() {
        return {
            subtotal: this.subtotal,
            discount: 0,
            total: this.subtotal,
            appliedVoucherId: null,
            appliedVoucherIds: [],
        };
    }
}
export class PriceCalculatorDecorator extends PriceCalculator {
    constructor(inner) {
        super();
        this.inner = inner;
    }
    async calculate() {
        return this.inner.calculate();
    }
}
export class VoucherDiscountDecorator extends PriceCalculatorDecorator {
    constructor(inner, voucher, now = new Date()) {
        super(inner);
        this.voucher = voucher;
        this.now = now;
    }
    async calculate() {
        const base = await this.inner.calculate();
        if (!this.voucher) return base;
        const subtotal = base.subtotal;
        const currentTotal = base.total;
        const expiresAt = new Date(this.voucher.ngayHetHan);
        if (this.now > expiresAt) return base;
        if (this.voucher.soLanDaSuDung >= this.voucher.soLanSuDungMax) return base;
        if (subtotal < (this.voucher.giaTriToiThieu || 0)) return base;
        let discount = 0;
        if (this.voucher.loaiMa === '%') {
            discount = (subtotal * this.voucher.giaTri) / 100;
        } else {
            discount = this.voucher.giaTri;
        }
        if (discount > currentTotal) discount = currentTotal;
        const total = currentTotal - discount;
        const appliedVoucherIds = Array.isArray(base.appliedVoucherIds)
            ? [...base.appliedVoucherIds]
            : (base.appliedVoucherId ? [base.appliedVoucherId] : []);
        appliedVoucherIds.push(this.voucher._id);
        return {
            subtotal,
            discount: (base.discount || 0) + discount,
            total,
            appliedVoucherId: this.voucher._id,
            appliedVoucherIds,
        };
    }
}
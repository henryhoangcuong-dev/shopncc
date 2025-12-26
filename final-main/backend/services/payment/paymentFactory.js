export class PaymentAbstractFactory {
    constructor() {
        if (new.target === PaymentAbstractFactory) {
            throw new Error('PaymentAbstractFactory is abstract and cannot be instantiated');
        }
    }
    createPaymentMethod() {
        throw new Error('Abstract method createPaymentMethod() must be implemented');
    }
    createRefundMethod() {
        throw new Error('Abstract method createRefundMethod() must be implemented');
    }
}
export class CodFactory extends PaymentAbstractFactory {
    createPaymentMethod() {
        return {
            method: 'COD',
            async authorize() {
                console.log('Đang sử dụng phương thức thanh toán COD');
                return;
            },
        };
    }
    createRefundMethod() {
        return {
            async refund() {

                return;
            },
        };
    }
}
export class VnpayFactory extends PaymentAbstractFactory {
    createPaymentMethod() {
        return {
            method: 'VNPAY',
            async authorize() {
                console.log('Đang sử dụng phương thức thanh toán VNPAY');
                return ;
            },
        };
    }
    createRefundMethod() {
        return {
            async refund() {
                return { status: 'refunded' };
            },
        };
    }
}
export class BankingFactory extends PaymentAbstractFactory {
    createPaymentMethod() {
        return {
            method: 'BANKING',
            async authorize() {
                console.log('Đang sử dụng phương thức thanh toán BANKING');
                return ;
            },
        };
    }
    createRefundMethod() {
        return {
            async refund() {
                return { status: 'refunded' };
            },
        };
    }
}
export class MomoFactory extends PaymentAbstractFactory {
    createPaymentMethod() {
        return {
            method: 'MOMO',
            async authorize() {
                console.log('Đang sử dụng phương thức thanh toán MOMO');
                return ;
            },
        };
    }
    createRefundMethod() {
        return {
            async refund() {
                console.log('refundeerrrrr')
                return { status: 'refunded' };
            },
        };
    }
}
export class PaymentService {
    static registry = new Map([
        ['COD', CodFactory],
        ['VNPAY', VnpayFactory],
        ['MOMO', MomoFactory],
        ['BANKING', BankingFactory],
    ]);
    static run(paymentMethod) {
        const method = (paymentMethod || 'COD').toUpperCase();
        const FactoryClass = PaymentService.registry.get(method) || CodFactory;
        const factory = new FactoryClass();
        const payment = factory.createPaymentMethod();
        const refund = factory.createRefundMethod();
        return { payment, refund };
    }
}

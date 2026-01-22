export const paymentMapper = (payment: any) => {
  return {
    id: payment.id,
    purchaseId: payment.purchaseId,
    userId: payment.userId,
    amount: payment.amount,
    penaltyAmount: payment.penaltyAmount || null,
    paymentDate: payment.paymentDate,
    method: payment.method,
    status: payment.status,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    email: payment.user?.email || null, // Aplanando los datos del user
    contractNumber: payment.user?.contractNumber || null, // Aplanando el contrato del user
    phone: payment.user?.phone || null, // Aplanando el teléfono del user
    name: payment.user?.name || null, // Aplanando el nombre del user
    lastname: payment.user?.lastname || null, // Aplanando el apellido del user
    document: payment.user?.document || null, // Aplanando el documento del user
    reference:
      payment.method === "MOBILE_PAYMENT"
        ? payment.mobilePayment?.reference || null
        : null, // Referencia solo si es MOBILE_PAYMENT
    amountInBs:
      payment.method === "MOBILE_PAYMENT"
        ? payment.mobilePayment?.amountInBs || null
        : null, // Referencia solo si es MOBILE_PAYMENT
    exchangeRateBs:
      payment.method === "MOBILE_PAYMENT"
        ? payment.mobilePayment?.exchangeRateBs || null
        : null, // Referencia solo si es MOBILE_PAYMENT
    mobilePaymentDate:
      payment.method === "MOBILE_PAYMENT"
        ? payment.mobilePayment?.paymentDate || null
        : null, // Referencia solo si es MOBILE_PAYMENT
    purchaseDate: payment.purchase?.createdAt,
  };
};

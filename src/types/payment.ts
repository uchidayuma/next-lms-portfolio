export type PlanStatus = 'draft' | 'published' | 'archived';

export type PlanInstallmentOption = {
  id: string;
  planId: string;
  installments: number;
  surchargeJpy: number;
  stripePriceId: string;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type PlanCourse = {
  planId: string;
  courseId: string;
};

export type PlanConsultation = {
  planId: string;
  consultationId: string;
};

export type Consultation = {
  id: string;
  name: string;
  description?: string | null;
  fulfillmentRule?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

export type Plan = {
  id: string;
  name: string;
  description?: string | null;
  priceJpy: number;
  status: PlanStatus;
  defaultInstallments: number;
  featured?: boolean;
  createdAt: string;
  updatedAt: string;
  installments?: PlanInstallmentOption[];
  courseIds?: string[];
  consultationIds?: string[];
};

export type OrderStatus = 'pending' | 'awaiting_transfer' | 'paid' | 'failed' | 'cancelled';

export type Order = {
  id: string;
  planId: string;
  userId: string;
  status: OrderStatus;
  amountJpy: number;
  installments: number;
  paymentMethod: 'card' | 'bank_transfer';
  externalSessionId?: string | null;
  providerStatus?: string | null;
  emailSentAt?: string | null;
  customerEmail?: string | null;
  customerName?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type OrderItemType = 'course' | 'consultation';

export type OrderItem = {
  id: string;
  orderId: string;
  itemType: OrderItemType;
  itemId: string;
  metadata?: Record<string, unknown> | null;
};

export type ConsultationEntitlementStatus = 'pending' | 'assigned' | 'completed';

export type ConsultationEntitlement = {
  id: string;
  orderId: string;
  consultationId: string;
  status: ConsultationEntitlementStatus;
  assignedTo?: string | null;
  notes?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
};

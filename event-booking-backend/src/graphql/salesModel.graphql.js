const salesModelService = require('../services/salesModel.service');

const salesModelTypeDefs = `#graphql
  type SellerProfileInfo {
    userId: ID!
    displayName: String
    email: String
    phone: String
    companyName: String
    taxCode: String
    address: String
    legalEntityType: String
    legalEntityTypeLabel: String
    legalRepresentative: String
    representativeTitle: String
    businessLicenseUrl: String
    businessLicenseFileName: String
    verificationStatus: String
    valid: Boolean!
    missing: [String!]
  }

  type SellerCandidate {
    userId: ID!
    name: String
    companyName: String
    taxCode: String
    role: String
  }

  type BConditionItem {
    key: String!
    label: String!
    hint: String
    status: String!
    met: Boolean!
    missing: [String!]
    fileUrl: String
    fileName: String
    note: String
    dataJson: String
    submittedByName: String
    submittedAt: String
    verifiedByName: String
    verifiedAt: String
    rejectReason: String
    auto: Boolean
  }

  type ApprovalRecord {
    approved: Boolean!
    userName: String
    userRole: String
    reason: String
    at: String
  }

  type PendingChangeRecord {
    toModel: String
    reason: String
    requestedByName: String
    requestedAt: String
  }

  type EscrowAccountInfo {
    bankName: String
    accountNumber: String
    accountName: String
  }

  type MoneyFlowInfo {
    receivingAccountOwner: String
    ticketInvoiceIssuer: String
    luminaInvoice: String
    reconciliation: String
  }

  type SalesBalancesInfo {
    ticketsSoldCount: Int
    refundCount: Int
    sales: Float
    refunds: Float
    netSales: Float
    commission: Float
    advances: Float
    finals: Float
    transferred: Float
    held: Float
    reserveBalance: Float
    reserveDeposited: Float
    reserveApplied: Float
    reserveReleased: Float
    receivableBalance: Float
  }

  type PayoutLimitsInfo {
    commissionRate: Float
    commissionTarget: Float
    finalPayoutFrom: String
    finalPayoutAllowed: Boolean
    availableForFinal: Float
    advanceAllowed: Boolean
    advanceCap: Float
    advanceAvailable: Float
    openPayoutTotal: Float
  }

  type SalesLedgerEntryInfo {
    id: ID!
    seq: Int!
    entryType: String!
    amount: Float!
    quantity: Int
    account: String
    sourceType: String
    sourceId: String
    description: String
    createdByName: String
    recordedAt: String!
    hash: String!
    prevHash: String
  }

  type SalesReconciliationInfo {
    id: ID!
    eventId: ID!
    eventTitle: String
    periodNo: Int!
    periodStart: String!
    periodEnd: String!
    ticketsSoldCount: Int
    ticketsSoldAmount: Float
    refundCount: Int
    refundAmount: Float
    commissionAmount: Float
    commissionToBook: Float
    transferredAmount: Float
    cumulativeSales: Float
    cumulativeRefunds: Float
    cumulativeCommission: Float
    cumulativeTransferred: Float
    heldBalance: Float
    reserveBalance: Float
    receivableBalance: Float
    commissionRate: Float
    status: String!
    preparedByName: String
    approvedByName: String
    approvedAt: String
    approvalNote: String
    sentAt: String
    sentByName: String
    notes: String
    createdAt: String
  }

  type SalesPayoutInfo {
    id: ID!
    eventId: ID!
    type: String!
    amount: Float!
    reason: String!
    guaranteeType: String
    guaranteeDescription: String
    guaranteeValue: Float
    guaranteeFileUrl: String
    status: String!
    requestedByName: String
    approvedByName: String
    approvedAt: String
    decisionNote: String
    paidByName: String
    paidAt: String
    bankReference: String
    createdAt: String
  }

  type SalesAuditLogInfo {
    id: ID!
    entityType: String!
    entityId: String
    action: String!
    actorName: String
    actorRole: String
    oldValue: String
    newValue: String
    reason: String
    createdAt: String
  }

  type CancellationInfo {
    cancelled: Boolean!
    reason: String
    at: String
    byName: String
    refundedAmount: Float
    reserveApplied: Float
    receivableFromCustomer: Float
  }

  type SalesModelConfigInfo {
    luminaSelfProductionEnabled: Boolean
    refundReserveRate: Float
    refundReserveMinAmount: Float
    advancePayoutEnabled: Boolean
    advancePayoutMaxRate: Float
    finalPayoutDaysAfterEvent: Int
    defaultCommissionRate: Float
    reconciliationPeriodDays: Int
    updatedByName: String
    updatedAt: String
  }

  type SalesModelDetail {
    eventId: ID!
    eventTitle: String!
    eventCode: String
    eventDate: String
    eventEndDate: String
    lifecycleStatus: String
    model: String
    modelLabel: String
    selectedByName: String
    selectedAt: String
    locked: Boolean!
    lockedAt: String
    lockedByName: String
    lockReason: String
    contractSignedEvidence: String
    pendingChange: PendingChangeRecord
    modelCAvailable: Boolean!
    seller: SellerProfileInfo
    sellerMissing: [String!]
    canSelectA: Boolean!
    canSelectB: Boolean!
    bConditions: [BConditionItem!]
    bConditionsMet: Boolean!
    bMissing: [String!]
    managerApproval: ApprovalRecord
    financeApproval: ApprovalRecord
    expectedGross: Float
    requiredReserve: Float
    commissionRate: Float
    reconciliationPeriodDays: Int
    escrowAccount: EscrowAccountInfo
    moneyFlow: MoneyFlowInfo
    balances: SalesBalancesInfo
    payoutLimits: PayoutLimitsInfo
    ledger: [SalesLedgerEntryInfo!]
    ledgerChainValid: Boolean
    ledgerChainBrokenAt: Int
    reconciliations: [SalesReconciliationInfo!]
    payouts: [SalesPayoutInfo!]
    auditLogs: [SalesAuditLogInfo!]
    cancellation: CancellationInfo
    config: SalesModelConfigInfo
  }

  type SalesModelEventSummary {
    eventId: ID!
    title: String!
    eventCode: String
    date: String
    lifecycleStatus: String
    venueName: String
    customerName: String
    model: String
    locked: Boolean
    hasPendingChange: Boolean
    sellerValid: Boolean
    bProgress: String
    bConditionsSubmittedPending: Int
    cancelled: Boolean
  }

  type LedgerVerificationResult {
    valid: Boolean!
    brokenAtSeq: Int
    count: Int
  }

  input SellerProfileInput {
    companyName: String
    taxCode: String
    address: String
    legalEntityType: String
    legalRepresentative: String
    representativeTitle: String
    businessLicenseUrl: String
    businessLicenseFileName: String
    contactPerson: String
    phone: String
    email: String
  }

  input SalesModelConfigInput {
    luminaSelfProductionEnabled: Boolean
    refundReserveRate: Float
    refundReserveMinAmount: Float
    advancePayoutEnabled: Boolean
    advancePayoutMaxRate: Float
    finalPayoutDaysAfterEvent: Int
    defaultCommissionRate: Float
    reconciliationPeriodDays: Int
  }

  extend type Query {
    getEventSalesModel(eventId: ID!): SalesModelDetail
    listEventSalesModels(search: String): [SalesModelEventSummary!]!
    listSellerCandidates: [SellerCandidate!]!
    getSalesModelConfig: SalesModelConfigInfo!
    getSalesModelConfigLogs: [SalesAuditLogInfo!]!
    verifySalesLedger(eventId: ID!): LedgerVerificationResult!
    getMySalesStatements: [SalesReconciliationInfo!]!
  }

  extend type Mutation {
    selectEventSalesModel(eventId: ID!, model: String!, reason: String): SalesModelDetail
    lockEventSalesModel(eventId: ID!, reason: String!): SalesModelDetail
    requestEventSalesModelChange(eventId: ID!, toModel: String!, reason: String!): SalesModelDetail
    reviewEventSalesModelChange(eventId: ID!, approve: Boolean!, note: String!): SalesModelDetail

    assignEventSeller(eventId: ID!, sellerUserId: ID!, reason: String): SalesModelDetail
    updateSellerProfile(userId: ID!, input: SellerProfileInput!, reason: String): SellerProfileInfo

    submitBCondition(eventId: ID!, key: String!, fileUrl: String, fileName: String, note: String, dataJson: String): SalesModelDetail
    verifyBCondition(eventId: ID!, key: String!, approve: Boolean!, reason: String): SalesModelDetail
    approveEventSalesModelB(eventId: ID!, side: String!, approve: Boolean!, reason: String!): SalesModelDetail

    createSalesReconciliation(eventId: ID!, periodEnd: String, notes: String): SalesModelDetail
    approveSalesReconciliation(reconciliationId: ID!, note: String!): SalesModelDetail
    sendSalesReconciliation(reconciliationId: ID!): SalesModelDetail
    voidSalesReconciliation(reconciliationId: ID!, reason: String!): SalesModelDetail

    requestSalesPayout(
      eventId: ID!
      type: String!
      amount: Float!
      reason: String!
      guaranteeType: String
      guaranteeDescription: String
      guaranteeValue: Float
      guaranteeFileUrl: String
      guaranteeFileName: String
    ): SalesModelDetail
    reviewSalesPayout(payoutId: ID!, approve: Boolean!, note: String!): SalesModelDetail
    markSalesPayoutPaid(payoutId: ID!, bankReference: String!): SalesModelDetail

    settleCustomerReceivable(eventId: ID!, amount: Float!, reference: String!): SalesModelDetail
    releaseRefundReserve(eventId: ID!, amount: Float!, reason: String!): SalesModelDetail
    cancelShowForSalesModel(eventId: ID!, reason: String!, keepCommission: Boolean): SalesModelDetail

    updateSalesModelConfig(input: SalesModelConfigInput!, reason: String!): SalesModelConfigInfo
  }
`;

const salesModelResolvers = {
  Query: {
    getEventSalesModel: (_, { eventId }, context) => salesModelService.buildDetail(eventId, context),
    listEventSalesModels: (_, { search }, context) => salesModelService.listEvents({ search }, context),
    listSellerCandidates: (_, __, context) => salesModelService.listSellerCandidates(context),
    getSalesModelConfig: async () => salesModelService.formatConfig(await salesModelService.getConfig()),
    getSalesModelConfigLogs: (_, __, context) => salesModelService.configLogs(context),
    verifySalesLedger: (_, { eventId }) => salesModelService.verifyLedgerChain(eventId),
    getMySalesStatements: (_, __, context) => salesModelService.mySalesStatements(context)
  },
  Mutation: {
    selectEventSalesModel: (_, args, context) => salesModelService.selectModel(args, context),
    lockEventSalesModel: (_, args, context) => salesModelService.lockModel(args, context),
    requestEventSalesModelChange: (_, args, context) => salesModelService.requestChange(args, context),
    reviewEventSalesModelChange: (_, args, context) => salesModelService.reviewChange(args, context),

    assignEventSeller: (_, args, context) => salesModelService.setSeller(args, context),
    updateSellerProfile: (_, args, context) => salesModelService.upsertSellerProfile(args, context),

    submitBCondition: (_, args, context) => salesModelService.submitCondition(args, context),
    verifyBCondition: (_, args, context) => salesModelService.verifyCondition(args, context),
    approveEventSalesModelB: (_, args, context) => salesModelService.approveB(args, context),

    createSalesReconciliation: (_, args, context) => salesModelService.createReconciliation(args, context),
    approveSalesReconciliation: (_, args, context) => salesModelService.approveReconciliation(args, context),
    sendSalesReconciliation: (_, args, context) => salesModelService.sendReconciliation(args, context),
    voidSalesReconciliation: (_, args, context) => salesModelService.voidReconciliation(args, context),

    requestSalesPayout: (_, args, context) => salesModelService.requestPayout(args, context),
    reviewSalesPayout: (_, args, context) => salesModelService.reviewPayout(args, context),
    markSalesPayoutPaid: (_, args, context) => salesModelService.markPayoutPaid(args, context),

    settleCustomerReceivable: (_, args, context) => salesModelService.settleReceivable(args, context),
    releaseRefundReserve: (_, args, context) => salesModelService.releaseReserve(args, context),
    cancelShowForSalesModel: (_, args, context) => salesModelService.cancelShow(args, context),

    updateSalesModelConfig: (_, args, context) => salesModelService.updateConfig(args, context)
  }
};

module.exports = {
  salesModelTypeDefs,
  salesModelResolvers
};


/**
 * Aggregation stages that expand each subscription into its payments, one
 * document per payment, exposed as `pay: { amount, date }`.
 *
 * Subscriptions without a payments history (created before partial payments
 * existed) count as a single payment of paidAmount ?? amount on created_at.
 * Use this to compute revenue by the date the money was actually received.
 */
const unwindPaymentsStages = () => [
  {
    $project: {
      academyId: 1,
      playerId: 1,
      pay: {
        $cond: [
          { $gt: [{ $size: { $ifNull: ['$payments', []] } }, 0] },
          '$payments',
          [{ amount: { $ifNull: ['$paidAmount', '$amount'] }, date: '$created_at' }],
        ],
      },
    },
  },
  { $unwind: '$pay' },
];

/** Stages that sum payments received within [from, to]. */
const paymentsInRangeStages = (from, to) => [
  ...unwindPaymentsStages(),
  { $match: { 'pay.date': { $gte: from, $lte: to } } },
  { $group: { _id: null, total: { $sum: '$pay.amount' } } },
];

module.exports = { unwindPaymentsStages, paymentsInRangeStages };

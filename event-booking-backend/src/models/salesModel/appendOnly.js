/**
 * Plugin "chỉ thêm, không sửa" cho các sổ tài chính / nhật ký.
 * - Chặn mọi thao tác update/delete ở cấp query.
 * - Chặn save() trên document đã tồn tại.
 * Muốn điều chỉnh thì ghi một bút toán đảo / bút toán mới, không sửa dòng cũ.
 */
const BLOCKED_QUERY_OPS = [
  'updateOne', 'updateMany', 'findOneAndUpdate', 'replaceOne', 'findOneAndReplace',
  'deleteOne', 'deleteMany', 'findOneAndDelete'
];

module.exports = function appendOnlyPlugin(schema, options = {}) {
  const label = options.label || 'Sổ';

  BLOCKED_QUERY_OPS.forEach((op) => {
    schema.pre(op, function () {
      throw new Error(`${label} chỉ cho phép thêm mới, không được sửa/xóa (thao tác ${op} bị chặn).`);
    });
  });

  // deleteOne ở cấp document
  schema.pre('deleteOne', { document: true, query: false }, function () {
    throw new Error(`${label} chỉ cho phép thêm mới, không được xóa.`);
  });

  schema.pre('save', function () {
    if (!this.isNew) {
      throw new Error(`${label} chỉ cho phép thêm mới, không được sửa dòng đã ghi.`);
    }
  });
};

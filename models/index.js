const User = require("./User");
const Student = require("./Student");
const Class = require("./Class");
const Jurusan = require("./Jurusan");
const Item = require("./Item");
const Bill = require("./Bill");
const Payment = require("./Payment");
const StockOpname = require("./StockOpname");
const StockMovement = require("./StockMovement");
const StockOpnameSession = require("./StockOpnameSession");
const StockOpnameItem = require("./StockOpnameItem");
const StockOpnameParticipant = require("./StockOpnameParticipant");
const StockOpnameAuditEvent = require("./StockOpnameAuditEvent");
const GoodsReceipt = require("./GoodsReceipt");
const GoodsIssue = require("./GoodsIssue");
const StudentPromotion = require("./StudentPromotion");
const Session = require("./Session");
const CooperativeProfile = require("./CooperativeProfile");
const UserSecuritySettings = require("./UserSecuritySettings");
const SystemSecuritySettings = require("./SystemSecuritySettings");
const RecoveryCode = require("./RecoveryCode");
const LoginHistory = require("./LoginHistory");

Student.belongsTo(Class, {
  foreignKey: "classId",
});

Class.hasMany(Student, {
  foreignKey: "classId",
});

Class.belongsTo(Jurusan, {
  foreignKey: "jurusanId",
});

Jurusan.hasMany(Class, {
  foreignKey: "jurusanId",
});

Student.belongsTo(Jurusan, {
  foreignKey: "jurusanId",
});

Jurusan.hasMany(Student, {
  foreignKey: "jurusanId",
});

Bill.belongsTo(Student, {
  foreignKey: "studentId",
});

Student.hasMany(Bill, {
  foreignKey: "studentId",
});

Bill.belongsTo(Item, {
  foreignKey: "itemId",
});

Item.hasMany(Bill, {
  foreignKey: "itemId",
});

Payment.belongsTo(Bill, {
  foreignKey: "billId",
});

Bill.hasMany(Payment, {
  foreignKey: "billId",
});

Payment.belongsTo(User, {
  foreignKey: "userId",
});

User.hasMany(Payment, {
  foreignKey: "userId",
});

StockOpname.belongsTo(Item, {
  foreignKey: "itemId",
});

Item.hasMany(StockOpname, {
  foreignKey: "itemId",
});

StockOpname.belongsTo(User, {
  foreignKey: "userId",
});

User.hasMany(StockOpname, {
  foreignKey: "userId",
});

StockMovement.belongsTo(Item, { foreignKey: "itemId" });
Item.hasMany(StockMovement, { foreignKey: "itemId" });
StockMovement.belongsTo(User, { foreignKey: "userId" });
User.hasMany(StockMovement, { foreignKey: "userId" });

StockOpnameSession.belongsTo(User, {
  as: "creator",
  foreignKey: "createdBy",
});
StockOpnameSession.belongsTo(User, {
  as: "finalizer",
  foreignKey: "finalizedBy",
});
StockOpnameSession.belongsTo(User, {
  as: "starter",
  foreignKey: "startedBy",
});
StockOpnameSession.belongsTo(User, {
  as: "submitter",
  foreignKey: "submittedBy",
});
StockOpnameSession.belongsTo(User, {
  as: "reviewer",
  foreignKey: "reviewedBy",
});
StockOpnameSession.belongsTo(User, {
  as: "canceller",
  foreignKey: "cancelledBy",
});
User.hasMany(StockOpnameSession, {
  as: "createdStockOpnameSessions",
  foreignKey: "createdBy",
});
StockOpnameSession.hasMany(StockOpnameItem, {
  as: "items",
  foreignKey: "sessionId",
});
StockOpnameItem.belongsTo(StockOpnameSession, {
  foreignKey: "sessionId",
});
StockOpnameItem.belongsTo(Item, {
  as: "item",
  foreignKey: "itemId",
});
Item.hasMany(StockOpnameItem, {
  foreignKey: "itemId",
});
StockOpnameItem.belongsTo(User, {
  as: "assignedStaff",
  foreignKey: "assignedUserId",
});
StockOpnameItem.belongsTo(User, {
  as: "counter",
  foreignKey: "countedByUserId",
});
StockOpnameItem.belongsTo(User, {
  as: "assignmentActor",
  foreignKey: "assignedByUserId",
});
StockOpnameItem.belongsTo(User, {
  as: "revisionRequester",
  foreignKey: "revisionRequestedBy",
});
StockOpnameSession.hasMany(StockOpnameAuditEvent, {
  as: "auditEvents",
  foreignKey: "sessionId",
});
StockOpnameAuditEvent.belongsTo(StockOpnameSession, {
  foreignKey: "sessionId",
});
StockOpnameItem.hasMany(StockOpnameAuditEvent, {
  as: "auditEvents",
  foreignKey: "stockOpnameItemId",
});
StockOpnameAuditEvent.belongsTo(StockOpnameItem, {
  as: "sessionItem",
  foreignKey: "stockOpnameItemId",
});
StockOpnameAuditEvent.belongsTo(Item, {
  as: "item",
  foreignKey: "itemId",
});
StockOpnameAuditEvent.belongsTo(User, {
  as: "actor",
  foreignKey: "actorUserId",
});
StockOpnameSession.hasMany(StockOpnameParticipant, {
  as: "participants",
  foreignKey: "sessionId",
});
StockOpnameParticipant.belongsTo(StockOpnameSession, {
  foreignKey: "sessionId",
});
StockOpnameParticipant.belongsTo(User, {
  as: "user",
  foreignKey: "userId",
});
User.hasMany(StockOpnameParticipant, {
  foreignKey: "userId",
});

GoodsReceipt.belongsTo(Item, {
  foreignKey: "itemId",
});

Item.hasMany(GoodsReceipt, {
  foreignKey: "itemId",
});

GoodsReceipt.belongsTo(User, {
  foreignKey: "userId",
});

User.hasMany(GoodsReceipt, {
  foreignKey: "userId",
});

GoodsIssue.belongsTo(Item, {
  foreignKey: "itemId",
});

Item.hasMany(GoodsIssue, {
  foreignKey: "itemId",
});

GoodsIssue.belongsTo(User, {
  foreignKey: "userId",
});

User.hasMany(GoodsIssue, {
  foreignKey: "userId",
});

StudentPromotion.belongsTo(Student, {
  foreignKey: "studentId",
});

Student.hasMany(StudentPromotion, {
  foreignKey: "studentId",
});

StudentPromotion.belongsTo(User, {
  foreignKey: "userId",
});

User.hasMany(StudentPromotion, {
  foreignKey: "userId",
});

User.hasMany(Session, { foreignKey: "userId" });
Session.belongsTo(User, { foreignKey: "userId" });
User.hasOne(UserSecuritySettings, { foreignKey: "userId" });
UserSecuritySettings.belongsTo(User, { foreignKey: "userId" });
User.hasMany(RecoveryCode, { foreignKey: "userId" });
RecoveryCode.belongsTo(User, { foreignKey: "userId" });
User.hasMany(LoginHistory, { foreignKey: "userId" });
LoginHistory.belongsTo(User, { foreignKey: "userId" });

module.exports = {
  User,
  Student,
  Class,
  Jurusan,
  Item,
  Bill,
  Payment,
  StockOpname,
  StockMovement,
  StockOpnameSession,
  StockOpnameItem,
  StockOpnameParticipant,
  StockOpnameAuditEvent,
  GoodsReceipt,
  GoodsIssue,
  StudentPromotion,
  Session,
  CooperativeProfile,
  UserSecuritySettings,
  SystemSecuritySettings,
  RecoveryCode,
  LoginHistory,
};
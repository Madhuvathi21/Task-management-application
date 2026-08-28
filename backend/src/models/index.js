const sequelize = require('../config/db');
const User = require('./User');
const Task = require('./Task');
const Comment = require('./Comment');
const Notification = require('./Notification');

// Relationships

// User - Task (Created)
User.hasMany(Task, { foreignKey: 'creatorId', as: 'createdTasks', onDelete: 'CASCADE' });
Task.belongsTo(User, { foreignKey: 'creatorId', as: 'creator' });

// User - Task (Assigned)
User.hasMany(Task, { foreignKey: 'assigneeId', as: 'assignedTasks', onDelete: 'SET NULL' });
Task.belongsTo(User, { foreignKey: 'assigneeId', as: 'assignee' });

// Task - Comment
Task.hasMany(Comment, { foreignKey: 'taskId', as: 'comments', onDelete: 'CASCADE' });
Comment.belongsTo(Task, { foreignKey: 'taskId' });

// User - Comment
User.hasMany(Comment, { foreignKey: 'userId', as: 'comments', onDelete: 'CASCADE' });
Comment.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// User - Notification (Recipient)
User.hasMany(Notification, { foreignKey: 'recipientId', as: 'notifications', onDelete: 'CASCADE' });
Notification.belongsTo(User, { foreignKey: 'recipientId', as: 'recipient' });

// User - Notification (Sender)
User.hasMany(Notification, { foreignKey: 'senderId', as: 'sentNotifications', onDelete: 'SET NULL' });
Notification.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });

// Task - Notification
Task.hasMany(Notification, { foreignKey: 'taskId', as: 'notifications', onDelete: 'SET NULL' });
Notification.belongsTo(Task, { foreignKey: 'taskId', as: 'task' });

module.exports = {
  sequelize,
  User,
  Task,
  Comment,
  Notification
};

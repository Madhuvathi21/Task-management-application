const { Comment, Task, User } = require('../models');
const { createNotification } = require('./taskController');

// @desc    Get comments for a task
// @route   GET /api/tasks/:taskId/comments
// @access  Private
const getComments = async (req, res, next) => {
  try {
    const comments = await Comment.findAll({
      where: { taskId: req.params.taskId },
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'avatarColor', 'email'] }
      ],
      order: [['createdAt', 'ASC']]
    });

    res.json(comments);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a comment on a task
// @route   POST /api/tasks/:taskId/comments
// @access  Private
const createComment = async (req, res, next) => {
  try {
    const { content } = req.body;
    const { taskId } = req.params;

    if (!content) {
      res.status(400);
      throw new Error('Comment content is required');
    }

    const task = await Task.findByPk(taskId);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    const comment = await Comment.create({
      content,
      taskId,
      userId: req.user.id
    });

    const fullComment = await Comment.findByPk(comment.id, {
      include: [
        { model: User, as: 'user', attributes: ['id', 'name', 'avatarColor', 'email'] }
      ]
    });

    // Handle Socket.io broadcast to task room
    if (req.io) {
      req.io.to(`task:${taskId}`).emit('comment_added', fullComment);
    }

    // Handle Notifications: Notify creator and assignee (if not the commenter)
    const commenterName = req.user.name;

    // 1. Notify creator
    if (task.creatorId && task.creatorId !== req.user.id) {
      await createNotification(req, {
        recipientId: task.creatorId,
        senderId: req.user.id,
        type: 'COMMENT',
        message: `${commenterName} commented on your task: "${task.title}"`,
        taskId: task.id
      });
    }

    // 2. Notify assignee
    if (task.assigneeId && task.assigneeId !== req.user.id && task.assigneeId !== task.creatorId) {
      await createNotification(req, {
        recipientId: task.assigneeId,
        senderId: req.user.id,
        type: 'COMMENT',
        message: `${commenterName} commented on your assigned task: "${task.title}"`,
        taskId: task.id
      });
    }

    res.status(201).json(fullComment);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getComments,
  createComment
};

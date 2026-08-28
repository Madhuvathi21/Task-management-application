const { Op } = require('sequelize');
const { Task, User, Notification } = require('../models');

// Helper to create and send notification
const createNotification = async (req, { recipientId, senderId, type, message, taskId }) => {
  try {
    // Don't notify yourself
    if (recipientId === senderId) return null;

    const notification = await Notification.create({
      recipientId,
      senderId,
      type,
      message,
      taskId
    });

    // Fetch full notification details with sender profile
    const fullNotification = await Notification.findByPk(notification.id, {
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name', 'avatarColor'] },
        { model: Task, as: 'task', attributes: ['id', 'title'] }
      ]
    });

    // Emit live via socket
    if (req.io) {
      req.io.to(`user:${recipientId}`).emit('notification', fullNotification);
    }

    return notification;
  } catch (error) {
    console.error('Error creating notification:', error);
  }
};

// @desc    Get all tasks
// @route   GET /api/tasks
// @access  Private
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, assigneeId, search } = req.query;
    const filter = {};

    if (status && status !== 'ALL') filter.status = status;
    if (priority && priority !== 'ALL') filter.priority = priority;
    if (assigneeId && assigneeId !== 'ALL') {
      if (assigneeId === 'UNASSIGNED') {
        filter.assigneeId = null;
      } else {
        filter.assigneeId = assigneeId;
      }
    }

    if (search && search.trim()) {
      filter[Op.or] = [
        { title: { [Op.like]: `%${search.trim()}%` } },
        { description: { [Op.like]: `%${search.trim()}%` } },
      ];
    }

    const tasks = await Task.findAll({
      where: filter,
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ],
      order: [['createdAt', 'DESC']]
    });

    res.json(tasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a task
// @route   POST /api/tasks
// @access  Private
const createTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assigneeId } = req.body;

    if (!title) {
      res.status(400);
      throw new Error('Task title is required');
    }

    const task = await Task.create({
      title,
      description,
      status: status || 'TODO',
      priority: priority || 'MEDIUM',
      dueDate: dueDate || null,
      assigneeId: assigneeId || null,
      creatorId: req.user.id
    });

    // Retrieve task with user relations
    const fullTask = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ]
    });

    // Notify assignee
    if (assigneeId) {
      await createNotification(req, {
        recipientId: assigneeId,
        senderId: req.user.id,
        type: 'ASSIGNED',
        message: `${req.user.name} assigned you a new task: "${title}"`,
        taskId: task.id
      });
    }

    // Broadcast creation to board
    if (req.io) {
      req.io.to('board').emit('task_created', fullTask);
    }

    res.status(201).json(fullTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task details
// @route   GET /api/tasks/:id
// @access  Private
const getTaskById = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ]
    });

    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    res.json(task);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a task
// @route   PUT /api/tasks/:id
// @access  Private
const updateTask = async (req, res, next) => {
  try {
    const { title, description, status, priority, dueDate, assigneeId } = req.body;

    const task = await Task.findByPk(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    const previousAssigneeId = task.assigneeId;
    const previousStatus = task.status;

    // Update fields
    task.title = title !== undefined ? title : task.title;
    task.description = description !== undefined ? description : task.description;
    task.status = status !== undefined ? status : task.status;
    task.priority = priority !== undefined ? priority : task.priority;
    task.dueDate = dueDate !== undefined ? dueDate : task.dueDate;
    task.assigneeId = assigneeId !== undefined ? assigneeId : task.assigneeId;

    await task.save();

    const updatedTask = await Task.findByPk(task.id, {
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ]
    });

    // Handle Notifications

    // 1. Assignment change
    if (assigneeId && assigneeId !== previousAssigneeId) {
      await createNotification(req, {
        recipientId: assigneeId,
        senderId: req.user.id,
        type: 'ASSIGNED',
        message: `${req.user.name} assigned you the task: "${updatedTask.title}"`,
        taskId: task.id
      });
    }

    // 2. Status change
    if (status && status !== previousStatus) {
      // Notify creator (if updated by someone else)
      if (req.user.id !== updatedTask.creatorId) {
        await createNotification(req, {
          recipientId: updatedTask.creatorId,
          senderId: req.user.id,
          type: 'STATUS_CHANGE',
          message: `${req.user.name} changed status of your task "${updatedTask.title}" to ${status}`,
          taskId: task.id
        });
      }

      // Notify assignee (if updated by someone else)
      if (updatedTask.assigneeId && req.user.id !== updatedTask.assigneeId) {
        await createNotification(req, {
          recipientId: updatedTask.assigneeId,
          senderId: req.user.id,
          type: 'STATUS_CHANGE',
          message: `${req.user.name} updated the status of your assigned task "${updatedTask.title}" to ${status}`,
          taskId: task.id
        });
      }
    }

    // Broadcast update to board
    if (req.io) {
      req.io.to('board').emit('task_updated', updatedTask);
      req.io.to(`task:${task.id}`).emit('task_details_updated', updatedTask);
    }

    res.json(updatedTask);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a task
// @route   DELETE /api/tasks/:id
// @access  Private
const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findByPk(req.params.id);
    if (!task) {
      res.status(404);
      throw new Error('Task not found');
    }

    await task.destroy();

    // Broadcast delete to board
    if (req.io) {
      req.io.to('board').emit('task_deleted', req.params.id);
      req.io.to(`task:${req.params.id}`).emit('task_deleted_redirect', req.params.id);
    }

    res.json({ id: req.params.id, message: 'Task deleted successfully' });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk delete tasks
// @route   POST /api/tasks/bulk/delete
// @access  Private
const bulkDeleteTasks = async (req, res, next) => {
  try {
    const { taskIds } = req.body;
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      res.status(400);
      throw new Error('Please provide an array of task IDs');
    }

    await Task.destroy({
      where: {
        id: {
          [Op.in]: taskIds
        }
      }
    });

    if (req.io) {
      req.io.to('board').emit('tasks_bulk_deleted', taskIds);
    }

    res.json({ success: true, count: taskIds.length, message: `${taskIds.length} tasks deleted` });
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk update status
// @route   POST /api/tasks/bulk/status
// @access  Private
const bulkUpdateStatus = async (req, res, next) => {
  try {
    const { taskIds, status } = req.body;
    if (!Array.isArray(taskIds) || taskIds.length === 0 || !status) {
      res.status(400);
      throw new Error('Please provide taskIds array and status');
    }

    await Task.update({ status }, {
      where: {
        id: {
          [Op.in]: taskIds
        }
      }
    });

    const updatedTasks = await Task.findAll({
      where: {
        id: {
          [Op.in]: taskIds
        }
      },
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ]
    });

    if (req.io) {
      req.io.to('board').emit('tasks_bulk_updated', updatedTasks);
    }

    res.json(updatedTasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk update priority
// @route   POST /api/tasks/bulk/priority
// @access  Private
const bulkUpdatePriority = async (req, res, next) => {
  try {
    const { taskIds, priority } = req.body;
    if (!Array.isArray(taskIds) || taskIds.length === 0 || !priority) {
      res.status(400);
      throw new Error('Please provide taskIds array and priority');
    }

    await Task.update({ priority }, {
      where: {
        id: {
          [Op.in]: taskIds
        }
      }
    });

    const updatedTasks = await Task.findAll({
      where: {
        id: {
          [Op.in]: taskIds
        }
      },
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ]
    });

    if (req.io) {
      req.io.to('board').emit('tasks_bulk_updated', updatedTasks);
    }

    res.json(updatedTasks);
  } catch (error) {
    next(error);
  }
};

// @desc    Bulk assign tasks
// @route   POST /api/tasks/bulk/assign
// @access  Private
const bulkAssignTasks = async (req, res, next) => {
  try {
    const { taskIds, assigneeId } = req.body;
    if (!Array.isArray(taskIds) || taskIds.length === 0) {
      res.status(400);
      throw new Error('Please provide taskIds array');
    }

    await Task.update({ assigneeId: assigneeId || null }, {
      where: {
        id: {
          [Op.in]: taskIds
        }
      }
    });

    const updatedTasks = await Task.findAll({
      where: {
        id: {
          [Op.in]: taskIds
        }
      },
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'email', 'avatarColor'] },
        { model: User, as: 'assignee', attributes: ['id', 'name', 'email', 'avatarColor'] }
      ]
    });

    if (req.io) {
      req.io.to('board').emit('tasks_bulk_updated', updatedTasks);
    }

    res.json(updatedTasks);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
  bulkDeleteTasks,
  bulkUpdateStatus,
  bulkUpdatePriority,
  bulkAssignTasks,
  createNotification
};

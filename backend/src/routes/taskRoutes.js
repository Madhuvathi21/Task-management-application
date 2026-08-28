const express = require('express');
const router = express.Router();
const {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
  bulkDeleteTasks,
  bulkUpdateStatus,
  bulkUpdatePriority,
  bulkAssignTasks,
} = require('../controllers/taskController');
const {
  getComments,
  createComment,
} = require('../controllers/commentController');
const { protect } = require('../middleware/authMiddleware');

// Secure all endpoints in this route file
router.use(protect);

router.route('/')
  .get(getTasks)
  .post(createTask);

// Bulk Operations (must be placed before /:id)
router.post('/bulk/delete', bulkDeleteTasks);
router.post('/bulk/status', bulkUpdateStatus);
router.post('/bulk/priority', bulkUpdatePriority);
router.post('/bulk/assign', bulkAssignTasks);

router.route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);

router.route('/:taskId/comments')
  .get(getComments)
  .post(createComment);

module.exports = router;

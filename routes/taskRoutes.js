const express = require('express');
const router = express.Router();
const Task = require('../models/Task');

// 1. جلب جميع المهام
router.get('/', async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// 2. إضافة مهمة جديدة
router.post('/', async (req, res) => {
  try {
    const { title, category, priority, dueDate } = req.body;
    const task = new Task({
      title: title ? title.trim() : '',
      category,
      priority,
      dueDate: dueDate || null
    });
    const saved = await task.save();
    res.status(201).json(saved);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 3. تعديل مهمة موجودة (العنوان، التصنيف، الأولوية، التاريخ، وحالة الإنجاز)
router.put('/:id', async (req, res) => {
  try {
    const { title, category, priority, dueDate, completed } = req.body;
    const updated = await Task.findByIdAndUpdate(
      req.params.id,
      {
        ...(title !== undefined && { title: title.trim() }),
        ...(category !== undefined && { category }),
        ...(priority !== undefined && { priority }),
        ...(dueDate !== undefined && { dueDate: dueDate || null }),
        ...(typeof completed === 'boolean' && { completed })
      },
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Task not found' });
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 4. تبديل حالة المهمة (مكتملة / غير مكتملة)
router.patch('/:id/toggle', async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found' });
    task.completed = !task.completed;
    const updated = await task.save();
    res.json(updated);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// 5. حذف مهمة
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Task.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Task not found' });
    res.json({ message: 'Task deleted', id: deleted._id });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;

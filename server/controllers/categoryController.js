import asyncHandler from '../utils/asyncHandler.js';
import Category from '../models/Category.js';
import Document from '../models/Document.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ familyId: req.user.familyId }).sort('name');
  res.json({ categories });
});

export const createCategory = asyncHandler(async (req, res) => {
  if (!req.body.name) return res.status(400).json({ message: 'Category name is required' });
  const category = await Category.create({ name: req.body.name, description: req.body.description || '', familyId: req.user.familyId, createdBy: req.user._id });
  res.status(201).json({ category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOneAndUpdate({ _id: req.params.id, familyId: req.user.familyId }, req.body, { new: true, runValidators: true });
  if (!category) return res.status(404).json({ message: 'Category not found' });
  res.json({ category });
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findOneAndDelete({ _id: req.params.id, familyId: req.user.familyId });
  if (!category) return res.status(404).json({ message: 'Category not found' });
  await Document.updateMany({ familyId: req.user.familyId, category: category.name }, { category: 'Other Documents' });
  res.json({ message: 'Category deleted' });
});

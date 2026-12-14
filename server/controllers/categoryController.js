import Category from "../models/Category.js";

export const listCategories = async (req, res) => {
    const categories = await Category.find({ isActive: true }).sort("name");
    res.json(categories);
};
export const createCategory = async (req, res) => {
    const category = await Category.create({ name: req.body?.name });
    res.status(201).json(category);
};
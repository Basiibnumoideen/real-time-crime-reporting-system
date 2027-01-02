import Category from "../models/Category.js";

export const listCategories = async (req, res) => {
    const includeInactive = req.query.includeInactive === "true";
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await Category.find(filter).sort("name");
    res.json(categories);
};

export const createCategory = async (req, res) => {
    const { name, icon, color } = req.body ?? {};
    const category = await Category.create({
        name,
        ...(icon ? { icon } : {}),
        ...(color ? { color } : {}),
    });
    res.status(201).json(category);
};

export const updateCategory = async (req, res) => {
    const category = await Category.findById(req.params.id);
    if (!category) {
        return res.status(404).json({ message: "Category not found" });
    }

    const { name, icon, color, isActive } = req.body ?? {};
    if (typeof name === "string" && name.trim()) category.name = name.trim();
    if (typeof icon === "string" && icon.trim()) category.icon = icon.trim();
    if (typeof color === "string" && color.trim()) category.color = color.trim();
    if (typeof isActive === "boolean") category.isActive = isActive;

    await category.save();
    return res.json(category);
};

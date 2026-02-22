const Recipe = require('../models/Recipe');
const Ingredient = require('../models/Ingredient');

// ============ RECIPE CRUD OPERATIONS ============

// Create new recipe
exports.createRecipe = async (req, res) => {
  try {
    const {
      shop,
      productName,
      description,
      ingredients,
      yieldQuantity,
      yieldUnit,
      preparationSteps,
      totalPreparationTime
    } = req.body;

    // Validation
    if (!shop || !productName || !ingredients || !yieldQuantity || !yieldUnit) {
      return res.status(400).json({
        message: 'Shop, product name, ingredients, yield quantity, and yield unit are required'
      });
    }

    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      return res.status(400).json({
        message: 'At least one ingredient is required'
      });
    }

    // Calculate total ingredient cost
    let totalIngredientCost = 0;
    for (let ing of ingredients) {
      const ingredient = await Ingredient.findById(ing.ingredient);
      if (!ingredient) {
        return res.status(404).json({
          message: `Ingredient with ID ${ing.ingredient} not found`
        });
      }
      totalIngredientCost += ingredient.costPrice * ing.quantity;
    }

    const costPerUnit = totalIngredientCost / yieldQuantity;

    const recipe = new Recipe({
      shop,
      productName,
      description,
      ingredients,
      yieldQuantity,
      yieldUnit,
      totalIngredientCost,
      costPerUnit,
      preparationSteps: preparationSteps || [],
      totalPreparationTime,
      isActive: true
    });

    await recipe.save();

    res.status(201).json({
      message: 'Recipe created successfully',
      recipe
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all recipes for a shop
exports.getRecipes = async (req, res) => {
  try {
    const { shop } = req.query;

    if (!shop) {
      return res.status(400).json({ message: 'Shop ID is required' });
    }

    const recipes = await Recipe.find({ shop, isActive: true })
      .populate('ingredients.ingredient', 'name unit costPrice')
      .populate('shop', 'name')
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: recipes.length,
      recipes
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single recipe
exports.getRecipe = async (req, res) => {
  try {
    const { id } = req.params;

    const recipe = await Recipe.findById(id)
      .populate('ingredients.ingredient', 'name unit costPrice stockQuantity')
      .populate('shop', 'name');

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    res.status(200).json({ recipe });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update recipe
exports.updateRecipe = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      productName,
      description,
      ingredients,
      yieldQuantity,
      yieldUnit,
      preparationSteps,
      totalPreparationTime,
      isActive
    } = req.body;

    const recipe = await Recipe.findById(id);
    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    // Recalculate cost if ingredients or yield changed
    if (ingredients || yieldQuantity) {
      const ingrToUse = ingredients || recipe.ingredients;
      const yieldToUse = yieldQuantity || recipe.yieldQuantity;

      let totalIngredientCost = 0;
      for (let ing of ingrToUse) {
        const ingredient = await Ingredient.findById(ing.ingredient);
        if (!ingredient) {
          return res.status(404).json({
            message: `Ingredient with ID ${ing.ingredient} not found`
          });
        }
        totalIngredientCost += ingredient.costPrice * ing.quantity;
      }

      recipe.totalIngredientCost = totalIngredientCost;
      recipe.costPerUnit = totalIngredientCost / yieldToUse;
      recipe.ingredients = ingredients || recipe.ingredients;
      recipe.yieldQuantity = yieldQuantity || recipe.yieldQuantity;
    }

    // Update other fields
    if (productName) recipe.productName = productName;
    if (description !== undefined) recipe.description = description;
    if (yieldUnit) recipe.yieldUnit = yieldUnit;
    if (preparationSteps) recipe.preparationSteps = preparationSteps;
    if (totalPreparationTime) recipe.totalPreparationTime = totalPreparationTime;
    if (isActive !== undefined) recipe.isActive = isActive;

    recipe.version = (recipe.version || 1) + 1;
    await recipe.save();

    res.status(200).json({
      message: 'Recipe updated successfully',
      recipe
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete recipe
exports.deleteRecipe = async (req, res) => {
  try {
    const { id } = req.params;

    const recipe = await Recipe.findByIdAndUpdate(
      id,
      { isActive: false },
      { new: true }
    );

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    res.status(200).json({
      message: 'Recipe deleted successfully',
      recipe
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ============ RECIPE USAGE ============

// Produce product from recipe (deduct ingredients, create product)
exports.produceProduct = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const { quantity } = req.body;

    if (!quantity || quantity <= 0) {
      return res.status(400).json({
        message: 'Quantity must be greater than 0'
      });
    }

    const recipe = await Recipe.findById(recipeId)
      .populate('ingredients.ingredient');

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    // Check if sufficient ingredients are available
    for (let ing of recipe.ingredients) {
      const requiredQuantity = ing.quantity * quantity;
      if (ing.ingredient.stockQuantity < requiredQuantity) {
        return res.status(400).json({
          message: `Insufficient stock for ${ing.ingredient.name}. Required: ${requiredQuantity}, Available: ${ing.ingredient.stockQuantity}`
        });
      }
    }

    // Deduct ingredients from stock
    for (let ing of recipe.ingredients) {
      const ingredient = ing.ingredient;
      const deductQuantity = ing.quantity * quantity;
      ingredient.stockQuantity -= deductQuantity;
      await ingredient.save();
    }

    // Update recipe production metadata
    if (!recipe.productionHistory) {
      recipe.productionHistory = [];
    }

    recipe.productionHistory.push({
      quantityProduced: quantity,
      timestamp: new Date()
    });

    await recipe.save();

    res.status(200).json({
      message: `Successfully produced ${quantity} units of ${recipe.productName}`,
      recipe,
      totalCost: recipe.costPerUnit * quantity
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get recipe details with ingredient check
exports.getRecipeWithIngredientCheck = async (req, res) => {
  try {
    const { recipeId } = req.params;
    const { quantity } = req.query;

    if (!quantity) {
      return res.status(400).json({
        message: 'Quantity is required'
      });
    }

    const recipe = await Recipe.findById(recipeId)
      .populate('ingredients.ingredient', 'name unit costPrice stockQuantity');

    if (!recipe) {
      return res.status(404).json({ message: 'Recipe not found' });
    }

    // Check ingredient availability
    const ingredientCheck = recipe.ingredients.map(ing => ({
      ingredient: ing.ingredient.name,
      required: ing.quantity * quantity,
      unit: ing.unit,
      available: ing.ingredient.stockQuantity,
      sufficient: ing.ingredient.stockQuantity >= ing.quantity * quantity
    }));

    const canProduce = ingredientCheck.every(item => item.sufficient);

    res.status(200).json({
      recipe,
      ingredientCheck,
      canProduce,
      totalProductionCost: recipe.costPerUnit * quantity
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

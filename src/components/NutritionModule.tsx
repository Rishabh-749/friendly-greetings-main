import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  ArrowLeft, Plus, Minus, Clock, Target, Apple, Coffee, Utensils, ChefHat, AlertCircle, Scale,
} from "lucide-react";
import { Link } from "react-router-dom";
import { saveUserData, getUserData } from "@/lib/userDataStorage";
import { useToast } from "@/hooks/use-toast";
import MealPlanDialog from "@/components/MealPlanDialog";

interface NutritionData {
  waterIntake: number;
  waterGoal: number;
  meals: MealLog[];
  dailyTips: string[];
}

interface MealLog {
  id: string;
  name: string;
  calories: number;
  time: string;
  type: "breakfast" | "lunch" | "dinner" | "snack";
}

interface FoodItem {
  name: string;
  calories: number;
  benefits: string;
  category: "recommended" | "moderate" | "avoid";
}

const NutritionModule = () => {
  const { toast } = useToast();
  const [nutritionData, setNutritionData] = useState<NutritionData>({
    waterIntake: 4,
    waterGoal: 8,
    meals: [],
    dailyTips: []
  });

  const [selectedCategory, setSelectedCategory] = useState<"all" | "menstrual" | "energy" | "immunity">("all");
  const [ingredientsInput, setIngredientsInput] = useState<string>("");
  const [generatedRecipes, setGeneratedRecipes] = useState<any[]>([]);
  const [cyclePhase, setCyclePhase] = useState<string>("");
  const [showMealPlan, setShowMealPlan] = useState(false);
  const [selectedHealthProblem, setSelectedHealthProblem] = useState<string>("");

  useEffect(() => {
    const defaultData = {
      waterIntake: 0,
      waterGoal: 8,
      meals: [],
      dailyTips: [
        "Include iron-rich foods like spinach and lentils",
        "Stay hydrated with herbal teas",
        "Eat omega-3 rich foods for hormone balance"
      ]
    };
    
    const stored = getUserData('nutrition', defaultData);
    setNutritionData(stored);

    // Get cycle phase from cycle tracker
    const cycleData = getUserData('cycle', { lastPeriodStart: null, cycleLength: 28, periodLength: 5 });
    if (cycleData.lastPeriodStart) {
      const lastPeriod = new Date(cycleData.lastPeriodStart);
      const today = new Date();
      const daysSinceStart = Math.floor((today.getTime() - lastPeriod.getTime()) / (1000 * 60 * 60 * 24));
      const dayInCycle = (daysSinceStart % cycleData.cycleLength) + 1;
      
      if (dayInCycle <= cycleData.periodLength) {
        setCyclePhase("menstrual");
      } else if (dayInCycle <= 13) {
        setCyclePhase("follicular");
      } else if (dayInCycle <= 15) {
        setCyclePhase("ovulation");
      } else {
        setCyclePhase("luteal");
      }
    }
  }, []);

  useEffect(() => {
    saveUserData('nutrition', nutritionData);
  }, [nutritionData]);

  const foodRecommendations: FoodItem[] = [
    {
      name: "Dark Leafy Greens",
      calories: 25,
      benefits: "High in iron and folate for menstrual health",
      category: "recommended"
    },
    {
      name: "Salmon",
      calories: 180,
      benefits: "Omega-3 fatty acids reduce inflammation",
      category: "recommended"
    },
    {
      name: "Greek Yogurt",
      calories: 130,
      benefits: "Probiotics support digestive health",
      category: "recommended"
    },
    {
      name: "Dark Chocolate",
      calories: 150,
      benefits: "Magnesium helps with cramps (in moderation)",
      category: "moderate"
    },
    {
      name: "Ginger Tea",
      calories: 5,
      benefits: "Reduces nausea and inflammation",
      category: "recommended"
    },
    {
      name: "Processed Foods",
      calories: 300,
      benefits: "May worsen bloating and inflammation",
      category: "avoid"
    }
  ];

  const updateWaterIntake = (change: number) => {
    setNutritionData(prev => ({
      ...prev,
      waterIntake: Math.max(0, Math.min(prev.waterGoal + 5, prev.waterIntake + change))
    }));
  };

  const addQuickMeal = (meal: Omit<MealLog, "id">) => {
    const newMeal = {
      ...meal,
      id: Date.now().toString()
    };
    
    setNutritionData(prev => ({
      ...prev,
      meals: [...prev.meals, newMeal]
    }));
  };

  const getTotalCalories = () => {
    return nutritionData.meals.reduce((total, meal) => total + meal.calories, 0);
  };

  const getWaterPercentage = () => {
    return (nutritionData.waterIntake / nutritionData.waterGoal) * 100;
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "recommended": return "bg-green-100 text-green-800";
      case "moderate": return "bg-yellow-100 text-yellow-800";  
      case "avoid": return "bg-red-100 text-red-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const quickMeals = [
    { name: "Poha", calories: 250, type: "breakfast" as const, qty: "150g" },
    { name: "Idli Sambar", calories: 180, type: "breakfast" as const, qty: "2 pcs + 100ml" },
    { name: "Paneer Paratha", calories: 320, type: "breakfast" as const, qty: "1 pc (120g)" },
    { name: "Dal Chawal", calories: 350, type: "lunch" as const, qty: "200g" },
    { name: "Roti Sabzi", calories: 280, type: "lunch" as const, qty: "2 roti + 150g" },
    { name: "Chole Bhature", calories: 450, type: "lunch" as const, qty: "1 plate (250g)" },
    { name: "Khichdi", calories: 230, type: "dinner" as const, qty: "200g" },
    { name: "Masala Dosa", calories: 300, type: "dinner" as const, qty: "1 pc (180g)" },
    { name: "Fruit Chaat", calories: 120, type: "snack" as const, qty: "150g" },
    { name: "Masala Chai", calories: 60, type: "snack" as const, qty: "200ml" }
  ];

  const recipeDatabase = [
    {
      name: "Simple Dal Tadka",
      ingredients: ["dal", "onion", "tomato", "turmeric", "cumin"],
      instructions: "Pressure cook dal with turmeric. Prepare tadka with cumin, onions, and tomatoes. Mix and serve hot with rice or roti.",
      calories: 180
    },
    {
      name: "Vegetable Pulao",
      ingredients: ["rice", "vegetables", "garam masala", "ghee"],
      instructions: "Sauté mixed vegetables in ghee with spices. Add rice and water. Cook until rice is fluffy and aromatic.",
      calories: 320
    },
    {
      name: "Paneer Bhurji",
      ingredients: ["paneer", "onion", "tomato", "green chili", "spices"],
      instructions: "Crumble paneer. Sauté onions, tomatoes, and chilies. Add paneer and spices. Cook for 5 minutes.",
      calories: 280
    },
    {
      name: "Aloo Gobi",
      ingredients: ["potato", "cauliflower", "turmeric", "cumin", "tomato"],
      instructions: "Cut vegetables. Sauté with cumin seeds, turmeric, and tomatoes. Cook covered until tender.",
      calories: 200
    },
    {
      name: "Masala Oats",
      ingredients: ["oats", "vegetables", "spices"],
      instructions: "Roast oats. Add sautéed vegetables and Indian spices. Cook with water until creamy.",
      calories: 220
    },
    {
      name: "Curd Rice",
      ingredients: ["rice", "curd", "cucumber", "curry leaves"],
      instructions: "Mix cooked rice with fresh curd. Add chopped cucumber and tempering of curry leaves and mustard seeds.",
      calories: 250
    }
  ];

  const getHealthProblemFoodRecommendations = (problem: string) => {
    const recommendations: { [key: string]: { foodsToEat: Array<{ name: string; reason: string; quantity: string }>, foodsToAvoid: Array<{ name: string; reason: string; quantity: string }> } } = {
      "menstrual-cramps": {
        foodsToEat: [
          { name: "Ginger Tea", quantity: "200ml × 2/day", reason: "Anti-inflammatory properties reduce cramping" },
          { name: "Spinach / Kale", quantity: "100g cooked", reason: "High in magnesium to relax muscles" },
          { name: "Bananas", quantity: "1–2 pcs (120g)", reason: "Potassium reduces bloating and cramps" },
          { name: "Salmon", quantity: "150g grilled", reason: "Omega-3 fatty acids reduce inflammation" },
          { name: "Dark Chocolate (70%+)", quantity: "20–30g", reason: "Magnesium relieves muscle tension" },
          { name: "Chamomile Tea", quantity: "200ml before bed", reason: "Natural muscle relaxant" },
          { name: "Turmeric Milk", quantity: "250ml warm", reason: "Curcumin reduces period pain" },
          { name: "Fennel Seeds", quantity: "1 tsp (5g)", reason: "Reduces cramping and bloating" }
        ],
        foodsToAvoid: [
          { name: "Caffeine (Coffee, Cola)", quantity: "< 100ml/day", reason: "Increases tension and worsens cramps" },
          { name: "Fried & Processed Foods", quantity: "Limit to 1 serving", reason: "Causes inflammation and bloating" },
          { name: "Refined Sugar", quantity: "< 25g/day", reason: "Spikes blood sugar causing mood swings" },
          { name: "Excess Salt", quantity: "< 5g/day", reason: "Leads to water retention and bloating" },
          { name: "Red Meat", quantity: "< 100g/week", reason: "Can increase prostaglandins causing pain" }
        ]
      },
      "fatigue-mood": {
        foodsToEat: [
          { name: "Oats / Brown Rice", quantity: "50g dry (1 bowl)", reason: "Sustained energy release throughout the day" },
          { name: "Almonds & Walnuts", quantity: "30g (small handful)", reason: "Rich in B vitamins for energy production" },
          { name: "Leafy Greens", quantity: "100g cooked", reason: "Iron prevents fatigue from anemia" },
          { name: "Eggs", quantity: "2 pcs", reason: "Complete protein boosts energy levels" },
          { name: "Greek Yogurt", quantity: "150g (1 cup)", reason: "Probiotics improve gut health and mood" },
          { name: "Berries", quantity: "100g fresh", reason: "Antioxidants combat stress and fatigue" },
          { name: "Chickpeas / Lentils", quantity: "150g cooked", reason: "Complex carbs stabilize blood sugar" },
          { name: "Dark Chocolate", quantity: "20g", reason: "Boosts serotonin for better mood" }
        ],
        foodsToAvoid: [
          { name: "Sugary Snacks", quantity: "< 25g sugar/day", reason: "Causes energy crashes and mood swings" },
          { name: "White Bread & Pasta", quantity: "Limit 1 serving", reason: "Quick digestion leads to energy dips" },
          { name: "Alcohol", quantity: "Avoid", reason: "Disrupts sleep and worsens mood" },
          { name: "Excess Caffeine", quantity: "< 200ml/day", reason: "Can lead to jitters and anxiety" },
          { name: "Processed Foods", quantity: "Minimize", reason: "Lack nutrients needed for energy" }
        ]
      },
      "pregnancy-nausea": {
        foodsToEat: [
          { name: "Ginger Tea / Candies", quantity: "200ml or 2 pcs", reason: "Natural remedy for morning sickness" },
          { name: "Plain Crackers / Toast", quantity: "2–3 pcs (30g)", reason: "Bland carbs settle the stomach" },
          { name: "Lemon Water", quantity: "250ml", reason: "Citrus aroma reduces nausea" },
          { name: "Fruits & Yogurt (cold)", quantity: "150g", reason: "Less odor reduces nausea triggers" },
          { name: "Small Frequent Meals", quantity: "5–6 × 150g", reason: "Prevents empty stomach nausea" },
          { name: "Bananas", quantity: "1 pc (120g)", reason: "Easy to digest, rich in B6" },
          { name: "Rice / Khichdi", quantity: "150g cooked", reason: "Gentle on stomach, easy to digest" },
          { name: "Mint Tea", quantity: "200ml", reason: "Soothes digestive system" }
        ],
        foodsToAvoid: [
          { name: "Greasy & Fried Foods", quantity: "Avoid", reason: "Difficult to digest, worsens nausea" },
          { name: "Spicy Foods", quantity: "Minimize", reason: "Can trigger acid reflux and nausea" },
          { name: "Strong Smelling Foods", quantity: "Avoid", reason: "Odors can trigger vomiting" },
          { name: "Caffeine", quantity: "< 200mg/day", reason: "Can irritate stomach lining" },
          { name: "Large Meals", quantity: "< 300g per meal", reason: "Overloading stomach increases nausea" }
        ]
      },
      "lower-back-pain": {
        foodsToEat: [
          { name: "Turmeric / Golden Milk", quantity: "250ml + ½ tsp", reason: "Anti-inflammatory reduces pain" },
          { name: "Salmon / Mackerel", quantity: "150g grilled", reason: "Omega-3s reduce inflammation" },
          { name: "Leafy Greens", quantity: "100g cooked", reason: "Calcium strengthens bones" },
          { name: "Mixed Berries", quantity: "100g", reason: "Antioxidants fight inflammation" },
          { name: "Fresh Ginger", quantity: "5–10g", reason: "Natural pain reliever" },
          { name: "Walnuts", quantity: "30g (8 halves)", reason: "Omega-3s reduce back inflammation" },
          { name: "Green Tea", quantity: "200ml × 2/day", reason: "Polyphenols reduce pain" },
          { name: "Milk / Dairy", quantity: "250ml", reason: "Calcium for bone health" }
        ],
        foodsToAvoid: [
          { name: "Processed Sugars", quantity: "< 25g/day", reason: "Increases inflammation" },
          { name: "Trans Fats", quantity: "Avoid", reason: "Promotes inflammation and pain" },
          { name: "Alcohol", quantity: "Avoid", reason: "Dehydrates and weakens muscles" },
          { name: "Excess Salt", quantity: "< 5g/day", reason: "Can cause inflammation" },
          { name: "Refined Carbohydrates", quantity: "Minimize", reason: "Spikes inflammation markers" }
        ]
      },
      "irregular-periods": {
        foodsToEat: [
          { name: "Flaxseeds / Chia Seeds", quantity: "1 tbsp (15g)", reason: "Omega-3s balance hormones" },
          { name: "Cinnamon", quantity: "½ tsp (2g)", reason: "Regulates insulin and periods" },
          { name: "Turmeric", quantity: "½ tsp (2g)", reason: "Anti-inflammatory, hormone balancing" },
          { name: "Leafy Greens", quantity: "100g cooked", reason: "Iron and folate support menstrual health" },
          { name: "Whole Grains", quantity: "50g dry", reason: "Complex carbs regulate blood sugar" },
          { name: "Papaya", quantity: "150g fresh", reason: "Helps regulate menstrual flow" },
          { name: "Sesame Seeds", quantity: "1 tbsp (10g)", reason: "Lignans help hormone regulation" },
          { name: "Ginger Tea", quantity: "200ml", reason: "Stimulates menstrual flow" }
        ],
        foodsToAvoid: [
          { name: "Refined Sugar", quantity: "< 25g/day", reason: "Disrupts hormone balance" },
          { name: "Trans Fats", quantity: "Avoid", reason: "Increases inflammation affecting cycles" },
          { name: "Excessive Soy", quantity: "< 50g/day", reason: "May interfere with hormones" },
          { name: "Alcohol", quantity: "Avoid", reason: "Affects liver's hormone processing" },
          { name: "Processed Foods", quantity: "Minimize", reason: "Chemicals disrupt endocrine system" }
        ]
      }
    };
    
    return recommendations[problem] || { foodsToEat: [], foodsToAvoid: [] };
  };

  const getCycleFoodRecommendations = () => {
    if (cyclePhase === "menstrual") {
      return {
        foodsToEat: [
          { name: "Iron-rich Dal & Spinach", quantity: "150g + 100g", reason: "Replenish iron lost during periods" },
          { name: "Ginger Tea", quantity: "200ml × 2/day", reason: "Reduces menstrual cramps and nausea" },
          { name: "Dark Chocolate", quantity: "20–30g", reason: "Magnesium helps relax muscles" },
          { name: "Bananas", quantity: "1–2 pcs (120g)", reason: "Potassium reduces bloating" },
          { name: "Warm Water", quantity: "2L/day", reason: "Improves blood circulation" }
        ],
        foodsToAvoid: [
          { name: "Fried & Oily Foods", quantity: "Avoid", reason: "Can increase bloating and inflammation" },
          { name: "Excess Salt", quantity: "< 5g/day", reason: "Causes water retention" },
          { name: "Caffeine", quantity: "< 100ml/day", reason: "May worsen cramps" },
          { name: "Refined Sugar", quantity: "< 25g/day", reason: "Can cause mood swings" }
        ]
      };
    } else if (cyclePhase === "follicular") {
      return {
        foodsToEat: [
          { name: "Fresh Fruits", quantity: "200g/day", reason: "High energy for active phase" },
          { name: "Whole Grains", quantity: "50g dry", reason: "Sustained energy release" },
          { name: "Lean Proteins (Chicken/Tofu)", quantity: "150g", reason: "Muscle building and repair" }
        ],
        foodsToAvoid: [
          { name: "Heavy Meals", quantity: "< 400g per meal", reason: "Can cause sluggishness" }
        ]
      };
    } else if (cyclePhase === "ovulation") {
      return {
        foodsToEat: [
          { name: "Fiber-rich Foods", quantity: "25–30g fiber/day", reason: "Helps hormone regulation" },
          { name: "Antioxidant Berries", quantity: "100g", reason: "Supports egg quality" }
        ],
        foodsToAvoid: [
          { name: "Processed Foods", quantity: "Minimize", reason: "May affect hormone balance" }
        ]
      };
    } else if (cyclePhase === "luteal") {
      return {
        foodsToEat: [
          { name: "Complex Carbs (Oats/Quinoa)", quantity: "50g dry", reason: "Manages PMS symptoms" },
          { name: "Calcium-rich Foods (Milk/Yogurt)", quantity: "250ml / 150g", reason: "Reduces mood swings" },
          { name: "Vitamin B6 Foods (Banana/Chickpea)", quantity: "1 pc / 100g", reason: "Helps reduce bloating" }
        ],
        foodsToAvoid: [
          { name: "Excess Sodium", quantity: "< 5g/day", reason: "Can worsen bloating" },
          { name: "Alcohol", quantity: "Avoid", reason: "Can intensify PMS symptoms" }
        ]
      };
    }
    return { foodsToEat: [], foodsToAvoid: [] };
  };

  const generateRecipes = () => {
    if (!ingredientsInput.trim()) {
      toast({
        title: "Please enter ingredients",
        description: "Add some ingredients you have to get recipe suggestions",
        variant: "destructive"
      });
      return;
    }

    const userIngredients = ingredientsInput.toLowerCase().split(",").map(i => i.trim());
    const matchedRecipes = recipeDatabase.filter(recipe => {
      return recipe.ingredients.some(ing => 
        userIngredients.some(userIng => ing.includes(userIng) || userIng.includes(ing))
      );
    });

    if (matchedRecipes.length > 0) {
      setGeneratedRecipes(matchedRecipes);
      toast({
        title: "Recipes Found!",
        description: `Found ${matchedRecipes.length} recipes based on your ingredients`
      });
    } else {
      toast({
        title: "No matching recipes",
        description: "Try adding common ingredients like dal, rice, vegetables, paneer, etc.",
        variant: "destructive"
      });
    }
  };

  const cycleFoodRecs = getCycleFoodRecommendations();
  const healthProblemRecs = selectedHealthProblem ? getHealthProblemFoodRecommendations(selectedHealthProblem) : { foodsToEat: [], foodsToAvoid: [] };

  const mealsByType = {
    breakfast: nutritionData.meals.filter(m => m.type === "breakfast"),
    lunch: nutritionData.meals.filter(m => m.type === "lunch"),
    dinner: nutritionData.meals.filter(m => m.type === "dinner"),
    snack: nutritionData.meals.filter(m => m.type === "snack"),
  };

  const removeMeal = (id: string) => {
    setNutritionData(prev => ({ ...prev, meals: prev.meals.filter(m => m.id !== id) }));
  };

  return (
    <div className="min-h-screen bg-gradient-wellness">
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Link to="/">
            <Button variant="ghost" className="hover:bg-primary-soft/40">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
        </div>

        {/* Hero */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-hero p-8 mb-8 shadow-gentle">
          <div className="absolute -top-12 -right-12 h-48 w-48 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-16 -left-10 h-56 w-56 rounded-full bg-white/10 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-6 text-white">
            <div>
              <Badge variant="secondary" className="mb-3 bg-white/20 text-white border-0 backdrop-blur">
                Nutrition & Wellness
              </Badge>
              <h1 className="text-3xl md:text-4xl font-bold mb-2">Your Personal Diet Studio</h1>
              <p className="opacity-90 max-w-xl">
                Curated nutrition guidance, smart meal logging, and a 30-day diet planner — tailored to your cycle, condition, and goals.
              </p>
            </div>
            <Button
              size="lg"
              variant="secondary"
              onClick={() => setShowMealPlan(true)}
              className="shadow-button"
            >
              <ChefHat className="h-4 w-4 mr-2" />
              Open Diet Planner
            </Button>
          </div>
        </div>

        {/* Stats strip */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Card className="bg-gradient-card shadow-card border-border/50">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary-soft/60 flex items-center justify-center">
                <Utensils className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Calories Today</p>
                <p className="text-2xl font-bold">{getTotalCalories()}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-card shadow-card border-border/50">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary-soft/60 flex items-center justify-center">
                <Apple className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Meals Logged</p>
                <p className="text-2xl font-bold">{nutritionData.meals.length}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-gradient-card shadow-card border-border/50">
            <CardContent className="p-5 flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-primary-soft/60 flex items-center justify-center">
                <Clock className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Cycle Phase</p>
                <p className="text-lg font-semibold capitalize">{cyclePhase || "Not set"}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main column */}
          <div className="lg:col-span-2 space-y-6">
            {/* Today's Meals */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-primary" />
                    Today's Meals
                  </span>
                  <Badge className="bg-primary-soft text-primary border-0">{getTotalCalories()} cal</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {/* Meals grouped by type */}
                <div className="grid sm:grid-cols-2 gap-3">
                  {([
                    { key: "breakfast", label: "Breakfast", icon: <Coffee className="h-4 w-4" /> },
                    { key: "lunch", label: "Lunch", icon: <Utensils className="h-4 w-4" /> },
                    { key: "snack", label: "Snack", icon: <Apple className="h-4 w-4" /> },
                    { key: "dinner", label: "Dinner", icon: <ChefHat className="h-4 w-4" /> },
                  ] as const).map(slot => {
                    const items = mealsByType[slot.key];
                    const cals = items.reduce((s, m) => s + m.calories, 0);
                    return (
                      <div key={slot.key} className="rounded-xl border border-border/60 bg-background/60 p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2 text-sm font-semibold">
                            <span className="h-7 w-7 rounded-lg bg-primary-soft/60 flex items-center justify-center text-primary">
                              {slot.icon}
                            </span>
                            {slot.label}
                          </div>
                          <span className="text-xs text-muted-foreground">{cals} cal</span>
                        </div>
                        {items.length === 0 ? (
                          <p className="text-xs text-muted-foreground italic">Nothing logged</p>
                        ) : (
                          <div className="space-y-1.5">
                            {items.map(m => (
                              <div key={m.id} className="flex items-center justify-between text-sm">
                                <span className="truncate">{m.name}</span>
                                <button
                                  onClick={() => removeMeal(m.id)}
                                  className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                                >
                                  <Minus className="h-3 w-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t">
                  <h4 className="font-medium mb-3 text-sm text-muted-foreground">Quick Add</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {quickMeals.map(meal => (
                      <Button
                        key={meal.name}
                        variant="outline"
                        size="sm"
                        className="justify-between h-auto py-2 hover:bg-primary-soft/40 hover:border-primary/40"
                        onClick={() => addQuickMeal({
                          name: `${meal.name} (${meal.qty})`,
                          calories: meal.calories,
                          type: meal.type,
                          time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })
                        })}
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <Plus className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{meal.name}</span>
                        </span>
                        <Badge variant="secondary" className="ml-2 text-[10px] px-1.5 py-0 font-mono">
                          {meal.qty}
                        </Badge>
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Health Problem Food Suggestions */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-primary" />
                  Health Problem Food Guide
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">Select your health concern</label>
                  <select
                    value={selectedHealthProblem}
                    onChange={(e) => setSelectedHealthProblem(e.target.value)}
                    className="w-full p-2.5 border border-border rounded-lg bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  >
                    <option value="">Choose a problem...</option>
                    <option value="menstrual-cramps">Menstrual Cramps</option>
                    <option value="fatigue-mood">Fatigue and Mood Swings</option>
                    <option value="pregnancy-nausea">Nausea During Pregnancy</option>
                    <option value="lower-back-pain">Lower Back Pain</option>
                    <option value="irregular-periods">Irregular Periods</option>
                  </select>
                </div>

                {selectedHealthProblem && (
                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <h4 className="font-semibold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-2 text-sm">
                        <Apple className="h-4 w-4" /> Foods to Eat
                      </h4>
                      <div className="space-y-2">
                        {healthProblemRecs.foodsToEat.map((food, i) => (
                          <div key={i} className="p-3 rounded-xl border border-emerald-200/60 bg-emerald-50/60 dark:bg-emerald-950/20 dark:border-emerald-900/40">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h5 className="font-medium text-sm leading-tight">{food.name}</h5>
                              <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white border-0 text-[10px] px-2 py-0.5 font-mono flex items-center gap-1 flex-shrink-0">
                                <Scale className="h-2.5 w-2.5" />
                                {food.quantity}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{food.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="font-semibold text-rose-700 dark:text-rose-400 mb-2 flex items-center gap-2 text-sm">
                        <AlertCircle className="h-4 w-4" /> Foods to Avoid
                      </h4>
                      <div className="space-y-2">
                        {healthProblemRecs.foodsToAvoid.map((food, i) => (
                          <div key={i} className="p-3 rounded-xl border border-rose-200/60 bg-rose-50/60 dark:bg-rose-950/20 dark:border-rose-900/40">
                            <div className="flex items-start justify-between gap-2 mb-1">
                              <h5 className="font-medium text-sm leading-tight">{food.name}</h5>
                              <Badge className="bg-rose-600 hover:bg-rose-600 text-white border-0 text-[10px] px-2 py-0.5 font-mono flex items-center gap-1 flex-shrink-0">
                                <Scale className="h-2.5 w-2.5" />
                                {food.quantity}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">{food.reason}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recipe Generator */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ChefHat className="h-5 w-5 text-primary" />
                  Recipe Generator
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">
                    Enter ingredients you have (comma-separated)
                  </label>
                  <div className="flex gap-2">
                    <Input
                      placeholder="e.g., rice, dal, onion, tomato, paneer"
                      value={ingredientsInput}
                      onChange={(e) => setIngredientsInput(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && generateRecipes()}
                    />
                    <Button onClick={generateRecipes} variant="hero">Generate</Button>
                  </div>
                </div>

                {generatedRecipes.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="font-medium text-sm text-muted-foreground">Suggested Recipes</h4>
                    {generatedRecipes.map((recipe, i) => (
                      <div key={i} className="p-4 rounded-xl border border-border/60 bg-background/60 hover:shadow-card transition-shadow">
                        <div className="flex items-center justify-between mb-2">
                          <h5 className="font-semibold text-primary">{recipe.name}</h5>
                          <Badge variant="secondary">{recipe.calories} cal</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{recipe.instructions}</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Cycle-Based Food Recommendations */}
            {cyclePhase && (
              <Card className="bg-gradient-card shadow-card border-border/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Apple className="h-5 w-5 text-primary" />
                    For Your <span className="capitalize">{cyclePhase}</span> Phase
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h4 className="font-semibold text-emerald-700 dark:text-emerald-400 mb-2 flex items-center gap-2 text-sm">
                      <Plus className="h-4 w-4" /> Foods to Eat
                    </h4>
                    <div className="space-y-2">
                      {cycleFoodRecs.foodsToEat.map((food, i) => (
                        <div key={i} className="p-3 rounded-xl border border-emerald-200/60 bg-emerald-50/60 dark:bg-emerald-950/20 dark:border-emerald-900/40">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h5 className="font-medium text-sm leading-tight">{food.name}</h5>
                            <Badge className="bg-emerald-600 hover:bg-emerald-600 text-white border-0 text-[10px] px-2 py-0.5 font-mono flex items-center gap-1 flex-shrink-0">
                              <Scale className="h-2.5 w-2.5" />
                              {food.quantity}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{food.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-rose-700 dark:text-rose-400 mb-2 flex items-center gap-2 text-sm">
                      <AlertCircle className="h-4 w-4" /> Foods to Avoid
                    </h4>
                    <div className="space-y-2">
                      {cycleFoodRecs.foodsToAvoid.map((food, i) => (
                        <div key={i} className="p-3 rounded-xl border border-rose-200/60 bg-rose-50/60 dark:bg-rose-950/20 dark:border-rose-900/40">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <h5 className="font-medium text-sm leading-tight">{food.name}</h5>
                            <Badge className="bg-rose-600 hover:bg-rose-600 text-white border-0 text-[10px] px-2 py-0.5 font-mono flex items-center gap-1 flex-shrink-0">
                              <Scale className="h-2.5 w-2.5" />
                              {food.quantity}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">{food.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Daily Goal */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Today's Progress
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Meals Logged</span>
                    <span className="font-semibold">{nutritionData.meals.length}/4</span>
                  </div>
                  <Progress value={Math.min(100, (nutritionData.meals.length / 4) * 100)} className="h-2" />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Calorie Target</span>
                    <span className="font-semibold">{getTotalCalories()}/2000</span>
                  </div>
                  <Progress value={Math.min(100, (getTotalCalories() / 2000) * 100)} className="h-2" />
                </div>
                <div className="pt-4 border-t">
                  <Button variant="hero" size="sm" className="w-full" onClick={() => setShowMealPlan(true)}>
                    <ChefHat className="h-4 w-4 mr-2" />
                    Open Diet Planner
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Daily Tips */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Coffee className="h-5 w-5 text-primary" />
                  Wellness Tips
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {nutritionData.dailyTips.map((tip, i) => (
                  <div key={i} className="p-3 rounded-xl bg-primary-soft/30 border border-primary/10 text-sm">
                    {tip}
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Premium CTA */}
            <Card className="bg-gradient-hero text-white shadow-gentle border-0 overflow-hidden relative">
              <div className="absolute -top-8 -right-8 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
              <CardContent className="p-6 relative">
                <h3 className="font-semibold mb-2">30-Day Diet Plan</h3>
                <p className="text-sm opacity-90 mb-4">
                  BMI-personalized meals with grocery list and budget — built around your cycle.
                </p>
                <Button variant="secondary" size="sm" className="w-full" onClick={() => setShowMealPlan(true)}>
                  Create My Plan
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <MealPlanDialog
        open={showMealPlan}
        onOpenChange={setShowMealPlan}
        cyclePhase={cyclePhase}
      />
    </div>
  );
};

export default NutritionModule;
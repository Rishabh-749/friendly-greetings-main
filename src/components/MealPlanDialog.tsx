import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Coffee, Sun, Sunset, Moon, ShoppingCart, CheckCircle2,
  UtensilsCrossed, Sparkles, IndianRupee, ChevronLeft, ChevronRight,
  Activity, Flame, Drumstick, Youtube, ChefHat,
} from "lucide-react";
import {
  format, addDays, startOfMonth, endOfMonth, eachDayOfInterval,
  startOfWeek, endOfWeek, isSameDay, isSameMonth, addMonths, subMonths,
} from "date-fns";
import { cn } from "@/lib/utils";
import { getCurrentUser } from "@/lib/userStorage";

interface MealPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cyclePhase?: string;
}

type Condition = "periods" | "pcos" | "pregnancy" | "post_pregnancy" | "menopause" | "anemia";
type Goal = "weight_loss" | "weight_gain" | "maintain";

interface Recipe {
  name: string;
  ingredients: string[];
  steps: string[];
  calories: number;
  protein: number; // grams
}

interface DayMeals {
  breakfast: Recipe;
  lunch: Recipe;
  snack: Recipe;
  dinner: Recipe;
}

const conditionLabels: Record<Condition, string> = {
  periods: "Periods",
  pcos: "PCOS / PCOD",
  pregnancy: "Pregnancy",
  post_pregnancy: "Post Pregnancy",
  menopause: "Menopause",
  anemia: "Anemia",
};

const goalLabels: Record<Goal, string> = {
  weight_loss: "Weight Loss",
  weight_gain: "Weight Gain",
  maintain: "Maintain Weight",
};

// Ingredient -> { qtyPerServing, unit, pricePerUnit (₹) }
const ingredientInfo: Record<string, { qty: number; unit: string; price: number }> = {
  Oats: { qty: 50, unit: "g", price: 0.4 },
  Milk: { qty: 200, unit: "ml", price: 0.06 },
  Banana: { qty: 1, unit: "pc", price: 10 },
  Apple: { qty: 1, unit: "pc", price: 25 },
  Berries: { qty: 50, unit: "g", price: 0.8 },
  "Peanut Butter": { qty: 20, unit: "g", price: 0.6 },
  Rice: { qty: 80, unit: "g", price: 0.08 },
  "Brown Rice": { qty: 80, unit: "g", price: 0.12 },
  Quinoa: { qty: 60, unit: "g", price: 0.5 },
  Dal: { qty: 60, unit: "g", price: 0.18 },
  Lentils: { qty: 60, unit: "g", price: 0.18 },
  Chapati: { qty: 2, unit: "pc", price: 6 },
  Roti: { qty: 2, unit: "pc", price: 6 },
  Paneer: { qty: 50, unit: "g", price: 0.4 },
  Tofu: { qty: 60, unit: "g", price: 0.3 },
  Spinach: { qty: 80, unit: "g", price: 0.05 },
  Methi: { qty: 60, unit: "g", price: 0.06 },
  Beetroot: { qty: 80, unit: "g", price: 0.04 },
  Vegetables: { qty: 100, unit: "g", price: 0.05 },
  Sabzi: { qty: 100, unit: "g", price: 0.06 },
  Salad: { qty: 100, unit: "g", price: 0.05 },
  Cucumber: { qty: 80, unit: "g", price: 0.03 },
  Carrot: { qty: 60, unit: "g", price: 0.04 },
  Almonds: { qty: 15, unit: "g", price: 1.5 },
  Walnuts: { qty: 15, unit: "g", price: 1.8 },
  "Dry Fruits": { qty: 25, unit: "g", price: 1.2 },
  Dates: { qty: 20, unit: "g", price: 0.8 },
  Yogurt: { qty: 100, unit: "g", price: 0.08 },
  Buttermilk: { qty: 200, unit: "ml", price: 0.04 },
  Eggs: { qty: 2, unit: "pc", price: 8 },
  Chicken: { qty: 100, unit: "g", price: 2.5 },
  Fish: { qty: 100, unit: "g", price: 2.8 },
  Soup: { qty: 250, unit: "ml", price: 0.04 },
  Khichdi: { qty: 200, unit: "g", price: 0.06 },
  Poha: { qty: 60, unit: "g", price: 0.1 },
  Idli: { qty: 3, unit: "pc", price: 8 },
  Sambar: { qty: 150, unit: "ml", price: 0.05 },
  Ghee: { qty: 10, unit: "g", price: 1.0 },
  Jaggery: { qty: 15, unit: "g", price: 0.4 },
  Sesame: { qty: 10, unit: "g", price: 0.5 },
  Flaxseed: { qty: 10, unit: "g", price: 0.6 },
  Pomegranate: { qty: 80, unit: "g", price: 0.4 },
  Sprouts: { qty: 80, unit: "g", price: 0.3 },
  Ragi: { qty: 50, unit: "g", price: 0.55 },
  "Coconut Water": { qty: 200, unit: "ml", price: 0.13 },
  "Green Tea": { qty: 1, unit: "pc", price: 5 },
  Cinnamon: { qty: 2, unit: "g", price: 4 },
  Honey: { qty: 10, unit: "g", price: 0.7 },
  Chutney: { qty: 30, unit: "g", price: 0.07 },
};

// Recipe library (compact set, reused based on tags)
const recipes: Record<string, Recipe> = {
  oats_bowl: {
    name: "Berry Oats Bowl",
    ingredients: ["Oats", "Milk", "Berries", "Honey"],
    steps: [
      "Boil milk and add oats, simmer for 4-5 minutes.",
      "Top with fresh berries and a drizzle of honey.",
      "Serve warm.",
    ],
    calories: 320, protein: 12,
  },
  poha: {
    name: "Vegetable Poha",
    ingredients: ["Poha", "Vegetables", "Apple"],
    steps: [
      "Rinse poha and drain.",
      "Sauté mustard seeds, onions, and vegetables.",
      "Mix in poha, salt, lemon. Serve with apple slices.",
    ],
    calories: 280, protein: 7,
  },
  idli_sambar: {
    name: "Idli with Sambar",
    ingredients: ["Idli", "Sambar", "Chutney"],
    steps: [
      "Steam idlis for 10-12 minutes.",
      "Heat sambar with a tempering of mustard seeds and curry leaves.",
      "Serve hot with coconut chutney.",
    ],
    calories: 300, protein: 10,
  },
  ragi_porridge: {
    name: "Ragi Porridge",
    ingredients: ["Ragi", "Milk", "Jaggery"],
    steps: [
      "Mix ragi flour with water to form a paste.",
      "Boil with milk and jaggery, stirring until thick.",
      "Serve warm.",
    ],
    calories: 290, protein: 9,
  },
  spinach_eggs: {
    name: "Spinach Scramble",
    ingredients: ["Eggs", "Spinach", "Chapati"],
    steps: [
      "Sauté spinach until wilted.",
      "Add beaten eggs and scramble until set.",
      "Serve with warm chapati.",
    ],
    calories: 340, protein: 22,
  },
  dal_rice: {
    name: "Dal Chawal with Spinach",
    ingredients: ["Brown Rice", "Dal", "Spinach", "Ghee"],
    steps: [
      "Pressure cook dal with turmeric and salt.",
      "Add a tadka of cumin, garlic, and spinach.",
      "Serve over brown rice with a spoon of ghee.",
    ],
    calories: 480, protein: 18,
  },
  quinoa_bowl: {
    name: "Quinoa Power Bowl",
    ingredients: ["Quinoa", "Tofu", "Spinach", "Beetroot"],
    steps: [
      "Cook quinoa until fluffy.",
      "Pan-sear tofu cubes; sauté spinach and grated beetroot.",
      "Combine and dress with lemon and olive oil.",
    ],
    calories: 450, protein: 22,
  },
  chapati_sabzi: {
    name: "Chapati with Sabzi",
    ingredients: ["Chapati", "Sabzi", "Yogurt"],
    steps: [
      "Cook seasonal vegetables with light spices.",
      "Roast chapatis on tawa.",
      "Serve with a bowl of yogurt.",
    ],
    calories: 420, protein: 14,
  },
  paneer_meal: {
    name: "Paneer Bhurji with Roti",
    ingredients: ["Paneer", "Vegetables", "Roti", "Ghee"],
    steps: [
      "Crumble paneer; sauté with onions, tomatoes, peas.",
      "Season with turmeric, garam masala.",
      "Serve with hot rotis brushed with ghee.",
    ],
    calories: 520, protein: 24,
  },
  chicken_rice: {
    name: "Chicken Curry with Rice",
    ingredients: ["Chicken", "Rice", "Ghee"],
    steps: [
      "Marinate chicken with yogurt and spices.",
      "Cook in a tomato-onion gravy until tender.",
      "Serve with steamed rice.",
    ],
    calories: 600, protein: 35,
  },
  khichdi: {
    name: "Moong Dal Khichdi",
    ingredients: ["Khichdi", "Ghee", "Vegetables"],
    steps: [
      "Pressure cook rice, dal, and vegetables together.",
      "Temper with cumin and ghee.",
      "Serve hot with yogurt.",
    ],
    calories: 380, protein: 14,
  },
  soup_salad: {
    name: "Veg Soup & Salad",
    ingredients: ["Soup", "Salad", "Cucumber"],
    steps: [
      "Simmer mixed vegetables for a hearty soup.",
      "Toss salad with cucumber, carrot, lemon.",
      "Serve together.",
    ],
    calories: 260, protein: 9,
  },
  fish_meal: {
    name: "Grilled Fish & Veggies",
    ingredients: ["Fish", "Vegetables", "Brown Rice"],
    steps: [
      "Marinate fish with turmeric, lemon, ginger-garlic.",
      "Grill until flaky; sauté vegetables.",
      "Serve with brown rice.",
    ],
    calories: 510, protein: 32,
  },
  almond_snack: {
    name: "Nuts & Buttermilk",
    ingredients: ["Almonds", "Buttermilk"],
    steps: ["Have a handful of almonds with a glass of spiced buttermilk."],
    calories: 180, protein: 7,
  },
  fruit_yogurt: {
    name: "Fruit Yogurt Cup",
    ingredients: ["Yogurt", "Apple", "Walnuts"],
    steps: ["Top yogurt with chopped apple and walnuts."],
    calories: 200, protein: 8,
  },
  sprout_chaat: {
    name: "Sprouts Chaat",
    ingredients: ["Sprouts", "Cucumber", "Carrot"],
    steps: ["Mix sprouts with chopped vegetables, lemon, and chaat masala."],
    calories: 170, protein: 11,
  },
  pomegranate_snack: {
    name: "Pomegranate & Dates",
    ingredients: ["Pomegranate", "Dates"],
    steps: ["Enjoy fresh pomegranate seeds with 2-3 dates."],
    calories: 190, protein: 3,
  },
  dry_fruits: {
    name: "Dry Fruit Mix",
    ingredients: ["Dry Fruits", "Milk"],
    steps: ["Soak dry fruits, blend with warm milk for a quick energy drink."],
    calories: 260, protein: 9,
  },
};

type RecipeKey = keyof typeof recipes;

// Day templates: pools per condition+goal
const dayPools: Record<Condition, Record<Goal, RecipeKey[][]>> = {
  periods: {
    weight_loss: [
      ["oats_bowl", "soup_salad", "almond_snack", "khichdi"],
      ["poha", "quinoa_bowl", "fruit_yogurt", "soup_salad"],
      ["idli_sambar", "dal_rice", "pomegranate_snack", "soup_salad"],
      ["ragi_porridge", "chapati_sabzi", "almond_snack", "khichdi"],
    ],
    weight_gain: [
      ["oats_bowl", "paneer_meal", "dry_fruits", "chicken_rice"],
      ["poha", "dal_rice", "dry_fruits", "paneer_meal"],
      ["idli_sambar", "chicken_rice", "dry_fruits", "paneer_meal"],
    ],
    maintain: [
      ["oats_bowl", "dal_rice", "fruit_yogurt", "chapati_sabzi"],
      ["poha", "quinoa_bowl", "almond_snack", "khichdi"],
      ["idli_sambar", "paneer_meal", "pomegranate_snack", "soup_salad"],
    ],
  },
  pcos: {
    weight_loss: [
      ["oats_bowl", "quinoa_bowl", "almond_snack", "soup_salad"],
      ["ragi_porridge", "dal_rice", "sprout_chaat", "khichdi"],
      ["spinach_eggs", "quinoa_bowl", "fruit_yogurt", "soup_salad"],
    ],
    weight_gain: [
      ["oats_bowl", "paneer_meal", "dry_fruits", "chicken_rice"],
      ["spinach_eggs", "dal_rice", "almond_snack", "paneer_meal"],
    ],
    maintain: [
      ["oats_bowl", "quinoa_bowl", "fruit_yogurt", "chapati_sabzi"],
      ["ragi_porridge", "dal_rice", "almond_snack", "khichdi"],
    ],
  },
  pregnancy: {
    weight_loss: [
      ["oats_bowl", "dal_rice", "fruit_yogurt", "chapati_sabzi"],
    ],
    weight_gain: [
      ["oats_bowl", "paneer_meal", "dry_fruits", "chicken_rice"],
      ["spinach_eggs", "dal_rice", "dry_fruits", "paneer_meal"],
      ["idli_sambar", "fish_meal", "dry_fruits", "paneer_meal"],
    ],
    maintain: [
      ["oats_bowl", "dal_rice", "fruit_yogurt", "paneer_meal"],
      ["poha", "fish_meal", "dry_fruits", "khichdi"],
    ],
  },
  post_pregnancy: {
    weight_loss: [
      ["oats_bowl", "dal_rice", "almond_snack", "soup_salad"],
      ["ragi_porridge", "quinoa_bowl", "fruit_yogurt", "khichdi"],
    ],
    weight_gain: [
      ["oats_bowl", "paneer_meal", "dry_fruits", "chicken_rice"],
      ["ragi_porridge", "dal_rice", "dry_fruits", "paneer_meal"],
    ],
    maintain: [
      ["oats_bowl", "dal_rice", "fruit_yogurt", "chapati_sabzi"],
      ["ragi_porridge", "paneer_meal", "almond_snack", "khichdi"],
    ],
  },
  menopause: {
    weight_loss: [
      ["oats_bowl", "quinoa_bowl", "almond_snack", "soup_salad"],
      ["ragi_porridge", "dal_rice", "fruit_yogurt", "khichdi"],
    ],
    weight_gain: [
      ["oats_bowl", "paneer_meal", "dry_fruits", "fish_meal"],
    ],
    maintain: [
      ["oats_bowl", "quinoa_bowl", "fruit_yogurt", "chapati_sabzi"],
      ["ragi_porridge", "dal_rice", "almond_snack", "khichdi"],
    ],
  },
  anemia: {
    weight_loss: [
      ["spinach_eggs", "dal_rice", "pomegranate_snack", "soup_salad"],
      ["ragi_porridge", "quinoa_bowl", "almond_snack", "khichdi"],
    ],
    weight_gain: [
      ["spinach_eggs", "chicken_rice", "dry_fruits", "paneer_meal"],
      ["ragi_porridge", "dal_rice", "dry_fruits", "fish_meal"],
    ],
    maintain: [
      ["spinach_eggs", "dal_rice", "pomegranate_snack", "chapati_sabzi"],
      ["ragi_porridge", "fish_meal", "fruit_yogurt", "khichdi"],
    ],
  },
};

const getBmiCategory = (bmi: number) => {
  if (bmi < 18.5) return { label: "Underweight", color: "text-blue-600", suggested: "weight_gain" as Goal };
  if (bmi < 25) return { label: "Normal", color: "text-green-600", suggested: "maintain" as Goal };
  if (bmi < 30) return { label: "Overweight", color: "text-orange-600", suggested: "weight_loss" as Goal };
  return { label: "Obese", color: "text-red-600", suggested: "weight_loss" as Goal };
};

const youtubeSearch = (q: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(q + " recipe")}`;

const MealPlanDialog = ({ open, onOpenChange }: MealPlanDialogProps) => {
  const user = getCurrentUser();
  const [weight, setWeight] = useState<string>(user?.weight ?? "");
  const [height, setHeight] = useState<string>(user?.height ?? "");
  const [condition, setCondition] = useState<Condition>("periods");
  const [goal, setGoal] = useState<Goal>("maintain");
  const [generated, setGenerated] = useState(false);
  const [activeTab, setActiveTab] = useState<"calendar" | "grocery">("calendar");
  const [planMonth, setPlanMonth] = useState<Date>(new Date());
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [openRecipe, setOpenRecipe] = useState<RecipeKey | null>(null);

  const bmi = useMemo(() => {
    const w = parseFloat(weight);
    const h = parseFloat(height) / 100;
    if (!w || !h) return null;
    return +(w / (h * h)).toFixed(1);
  }, [weight, height]);

  const bmiInfo = bmi ? getBmiCategory(bmi) : null;

  // Auto-suggest goal once BMI is set (only if user hasn't manually changed)
  useEffect(() => {
    if (bmiInfo && !generated) setGoal(bmiInfo.suggested);
  }, [bmi]); // eslint-disable-line

  // 30-day plan starting first day of selected month
  const startDate = useMemo(() => startOfMonth(planMonth), [planMonth]);

  const fullPlan = useMemo<DayMeals[]>(() => {
    const pools = dayPools[condition][goal] ?? dayPools[condition].maintain;
    return Array.from({ length: 30 }, (_, i) => {
      const keys = pools[i % pools.length];
      return {
        breakfast: recipes[keys[0]],
        lunch: recipes[keys[1]],
        snack: recipes[keys[2]],
        dinner: recipes[keys[3]],
      };
    });
  }, [condition, goal]);

  // Aggregate grocery
  const grocery = useMemo(() => {
    const map = new Map<string, number>(); // ingredient -> servings count
    fullPlan.forEach((d) => {
      [d.breakfast, d.lunch, d.snack, d.dinner].forEach((r) => {
        r.ingredients.forEach((ing) => map.set(ing, (map.get(ing) ?? 0) + 1));
      });
    });
    return Array.from(map.entries()).map(([item, servings]) => {
      const info = ingredientInfo[item] ?? { qty: 1, unit: "pc", price: 20 };
      const totalQty = info.qty * servings;
      const cost = Math.round(totalQty * info.price);
      return { item, servings, totalQty, unit: info.unit, cost };
    }).sort((a, b) => b.cost - a.cost);
  }, [fullPlan]);

  const totalCost = useMemo(() => grocery.reduce((s, g) => s + g.cost, 0), [grocery]);

  const dayIndex = useMemo(() => {
    const diff = Math.floor((selectedDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, Math.min(29, diff));
  }, [selectedDate, startDate]);

  const currentMeal = fullPlan[dayIndex];
  const currentDate = addDays(startDate, dayIndex);

  // Daily totals
  const dailyTotals = currentMeal && {
    calories: currentMeal.breakfast.calories + currentMeal.lunch.calories + currentMeal.snack.calories + currentMeal.dinner.calories,
    protein: currentMeal.breakfast.protein + currentMeal.lunch.protein + currentMeal.snack.protein + currentMeal.dinner.protein,
  };

  // Calendar grid for plan month
  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(planMonth);
    const monthEnd = endOfMonth(planMonth);
    const start = startOfWeek(monthStart);
    const end = endOfWeek(monthEnd);
    return eachDayOfInterval({ start, end });
  }, [planMonth]);

  const handleGenerate = () => {
    setGenerated(true);
    setActiveTab("calendar");
    setSelectedDate(startOfMonth(planMonth));
  };

  const mealSections = currentMeal ? [
    { key: "breakfast" as const, label: "Breakfast", icon: <Coffee className="h-4 w-4" />, time: "8:00 - 9:00 AM", recipe: currentMeal.breakfast },
    { key: "lunch" as const, label: "Lunch", icon: <Sun className="h-4 w-4" />, time: "1:00 - 2:00 PM", recipe: currentMeal.lunch },
    { key: "snack" as const, label: "Snack", icon: <Sunset className="h-4 w-4" />, time: "4:00 - 5:00 PM", recipe: currentMeal.snack },
    { key: "dinner" as const, label: "Dinner", icon: <Moon className="h-4 w-4" />, time: "7:30 - 8:30 PM", recipe: currentMeal.dinner },
  ] : [];

  // Find recipe key for opening detail
  const recipeKeyOf = (r: Recipe): RecipeKey | null => {
    const entries = Object.entries(recipes) as [RecipeKey, Recipe][];
    return entries.find(([, v]) => v.name === r.name)?.[0] ?? null;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[92vh] p-0">
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Smart Diet Planner
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="h-[calc(92vh-100px)]">
          <div className="p-6 space-y-4">
            {/* Setup */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" />
                  BMI & Personalization
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-4 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Weight (kg)</Label>
                    <Input type="number" value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="60" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Height (cm)</Label>
                    <Input type="number" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="165" />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Condition</Label>
                    <Select value={condition} onValueChange={(v) => setCondition(v as Condition)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(conditionLabels).map(([k, l]) => (
                          <SelectItem key={k} value={k}>{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Goal</Label>
                    <Select value={goal} onValueChange={(v) => setGoal(v as Goal)}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {Object.entries(goalLabels).map(([k, l]) => (
                          <SelectItem key={k} value={k}>{l}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {bmi && bmiInfo && (
                  <div className="flex flex-wrap items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <div>
                      <p className="text-xs text-muted-foreground">Your BMI</p>
                      <p className="text-2xl font-bold">{bmi}</p>
                    </div>
                    <Separator orientation="vertical" className="h-10" />
                    <div>
                      <p className="text-xs text-muted-foreground">Category</p>
                      <p className={cn("font-semibold", bmiInfo.color)}>{bmiInfo.label}</p>
                    </div>
                    <Separator orientation="vertical" className="h-10" />
                    <p className="text-xs text-muted-foreground flex-1">
                      Suggested goal: <span className="font-medium text-foreground">{goalLabels[bmiInfo.suggested]}</span>
                    </p>
                  </div>
                )}

                <Button onClick={handleGenerate} className="w-full" disabled={!bmi}>
                  <Sparkles className="h-4 w-4 mr-2" />
                  Generate 30-Day Plan
                </Button>
              </CardContent>
            </Card>

            {generated && (
              <>
                {/* Summary banner */}
                <Card className="bg-gradient-hero text-white">
                  <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm">
                      <p className="font-semibold">{conditionLabels[condition]} • {goalLabels[goal]}</p>
                      <p className="opacity-90 text-xs">
                        {format(startDate, "MMM d")} – {format(addDays(startDate, 29), "MMM d, yyyy")}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 bg-white/20 px-3 py-1.5 rounded-full">
                      <IndianRupee className="h-4 w-4" />
                      <span className="font-bold">{totalCost.toLocaleString("en-IN")}</span>
                      <span className="text-xs opacity-90">/ month</span>
                    </div>
                  </CardContent>
                </Card>

                {/* Tabs */}
                <div className="flex gap-2">
                  <Button variant={activeTab === "calendar" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("calendar")}>
                    <UtensilsCrossed className="h-4 w-4 mr-1" /> Calendar & Meals
                  </Button>
                  <Button variant={activeTab === "grocery" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("grocery")}>
                    <ShoppingCart className="h-4 w-4 mr-1" /> Grocery & Budget
                  </Button>
                </div>

                {activeTab === "calendar" ? (
                  <>
                    {/* Month calendar */}
                    <Card>
                      <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
                        <CardTitle className="text-base">{format(planMonth, "MMMM yyyy")}</CardTitle>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setPlanMonth(subMonths(planMonth, 1))}>
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => setPlanMonth(addMonths(planMonth, 1))}>
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground mb-1">
                          {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => <div key={i} className="py-1">{d}</div>)}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                          {calendarDays.map((day) => {
                            const inMonth = isSameMonth(day, planMonth);
                            const inPlan = day >= startDate && day <= addDays(startDate, 29);
                            const isSelected = isSameDay(day, selectedDate);
                            return (
                              <button
                                key={day.toISOString()}
                                onClick={() => inPlan && setSelectedDate(day)}
                                disabled={!inPlan}
                                className={cn(
                                  "aspect-square rounded-md text-sm transition-colors",
                                  !inMonth && "opacity-30",
                                  inPlan && !isSelected && "bg-primary-soft/30 hover:bg-primary-soft/60 cursor-pointer",
                                  isSelected && "bg-primary text-primary-foreground font-bold",
                                  !inPlan && "text-muted-foreground cursor-not-allowed",
                                )}
                              >
                                {format(day, "d")}
                              </button>
                            );
                          })}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Selected day */}
                    <Card>
                      <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold">Day {dayIndex + 1} • {format(currentDate, "EEEE, MMM d")}</p>
                          <p className="text-xs text-muted-foreground">Click any meal to view recipe & video</p>
                        </div>
                        {dailyTotals && (
                          <div className="flex gap-2">
                            <Badge variant="secondary" className="gap-1">
                              <Flame className="h-3 w-3" /> {dailyTotals.calories} kcal
                            </Badge>
                            <Badge variant="secondary" className="gap-1">
                              <Drumstick className="h-3 w-3" /> {dailyTotals.protein}g protein
                            </Badge>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {mealSections.map((meal) => {
                      const key = recipeKeyOf(meal.recipe);
                      return (
                        <Card key={meal.key} className="cursor-pointer hover:shadow-md transition-shadow" onClick={() => key && setOpenRecipe(key)}>
                          <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-base">
                              {meal.icon}
                              {meal.label}
                              <Badge variant="outline" className="ml-auto">{meal.time}</Badge>
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2">
                            <p className="font-semibold">{meal.recipe.name}</p>
                            <div className="flex flex-wrap gap-1.5">
                              {meal.recipe.ingredients.map((i) => (
                                <Badge key={i} variant="secondary" className="text-xs">{i}</Badge>
                              ))}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground">
                              <span className="flex items-center gap-1"><Flame className="h-3 w-3" /> {meal.recipe.calories} kcal</span>
                              <span className="flex items-center gap-1"><Drumstick className="h-3 w-3" /> {meal.recipe.protein}g</span>
                              <span className="ml-auto text-primary font-medium">View recipe →</span>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <ShoppingCart className="h-5 w-5 text-primary" />
                        Monthly Grocery List
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-4">
                        Auto-generated for the entire 30-day plan with quantities and approximate prices.
                      </p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {grocery.map((g) => (
                          <div key={g.item} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-muted/50">
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2 className="h-4 w-4 text-primary flex-shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm truncate font-medium">{g.item}</p>
                                <p className="text-xs text-muted-foreground">{g.totalQty} {g.unit}</p>
                              </div>
                            </div>
                            <span className="font-semibold flex items-center text-sm">
                              <IndianRupee className="h-3 w-3" />{g.cost.toLocaleString("en-IN")}
                            </span>
                          </div>
                        ))}
                      </div>
                      <Separator className="my-4" />
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-lg bg-primary-soft/30">
                          <p className="text-xs text-muted-foreground">Avg. Daily Calories</p>
                          <p className="text-xl font-bold flex items-center gap-1">
                            <Flame className="h-4 w-4 text-orange-500" />
                            {Math.round(fullPlan.reduce((s, d) => s + d.breakfast.calories + d.lunch.calories + d.snack.calories + d.dinner.calories, 0) / 30)} kcal
                          </p>
                        </div>
                        <div className="p-3 rounded-lg bg-primary-soft/30">
                          <p className="text-xs text-muted-foreground">Avg. Daily Protein</p>
                          <p className="text-xl font-bold flex items-center gap-1">
                            <Drumstick className="h-4 w-4 text-primary" />
                            {Math.round(fullPlan.reduce((s, d) => s + d.breakfast.protein + d.lunch.protein + d.snack.protein + d.dinner.protein, 0) / 30)}g
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 flex items-center justify-between p-3 rounded-lg bg-gradient-hero text-white">
                        <span className="font-semibold">
                          Estimated Monthly Budget for {goalLabels[goal]}
                        </span>
                        <span className="font-bold flex items-center text-lg">
                          <IndianRupee className="h-5 w-5" />{totalCost.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </>
            )}
          </div>
        </ScrollArea>

        {/* Recipe detail dialog */}
        <Dialog open={!!openRecipe} onOpenChange={(o) => !o && setOpenRecipe(null)}>
          <DialogContent className="max-w-lg">
            {openRecipe && (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <ChefHat className="h-5 w-5 text-primary" />
                    {recipes[openRecipe].name}
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Badge variant="secondary" className="gap-1">
                      <Flame className="h-3 w-3" /> {recipes[openRecipe].calories} kcal
                    </Badge>
                    <Badge variant="secondary" className="gap-1">
                      <Drumstick className="h-3 w-3" /> {recipes[openRecipe].protein}g protein
                    </Badge>
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-2">Ingredients</p>
                    <div className="flex flex-wrap gap-1.5">
                      {recipes[openRecipe].ingredients.map((i) => (
                        <Badge key={i} variant="outline">{i}</Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-semibold mb-2">Cooking Steps</p>
                    <ol className="space-y-1.5 text-sm list-decimal list-inside text-muted-foreground">
                      {recipes[openRecipe].steps.map((s, i) => <li key={i}>{s}</li>)}
                    </ol>
                  </div>
                  <Button asChild variant="outline" className="w-full">
                    <a href={youtubeSearch(recipes[openRecipe].name)} target="_blank" rel="noopener noreferrer">
                      <Youtube className="h-4 w-4 mr-2 text-red-500" />
                      Watch Recipe Video
                    </a>
                  </Button>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  );
};

export default MealPlanDialog;

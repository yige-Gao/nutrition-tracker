"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { hasSupabase, supabase } from "@/lib/supabase";

type Food = {
  id: string;
  name: string;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  units: FoodUnit[];
};

type FoodUnit = {
  id: string;
  name: string;
  grams: number;
  isDefault: boolean;
};

type Meal = {
  id: string;
  name: string;
  date: string;
  items: MealItem[];
};

type MealItem = {
  id: string;
  foodId: string;
  foodName: string;
  unitName: string;
  amount: number;
  grams: number;
  protein: number;
  fat: number;
  carbs: number;
};

type Sheet = "newMeal" | "addFood" | "targets" | "checkin" | null;

type DbFood = {
  id: string;
  name: string;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
};

type DbFoodUnit = {
  id: string;
  food_id: string;
  name: string;
  grams: number;
  is_default: boolean;
};

type DbTargets = {
  id: string;
  user_id: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  created_at: string;
  effective_from: string;
};

type DbMeal = {
  id: string;
  name: string;
  meal_date: string;
};

type DbMealItem = {
  id: string;
  meal_id: string;
  food_id: string | null;
  food_name: string;
  unit_name: string;
  amount: number;
  grams: number;
  protein: number;
  fat: number;
  carbs: number;
};

type DbCheckin = {
  id: string;
  weight: number | null;
  energy: string | null;
  hunger: string | null;
  notes: string | null;
};

type SupabaseErrorInfo = {
  message: string;
  details: string | null;
  hint: string | null;
  code: string | null;
};

const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

const initialFoods: Food[] = [
  {
    id: "greek-yogurt",
    name: "Greek yogurt",
    proteinPer100g: 10,
    carbsPer100g: 4,
    fatPer100g: 5,
    units: [
      { id: "greek-yogurt-g", name: "g", grams: 1, isDefault: true },
      { id: "greek-yogurt-cup", name: "cup", grams: 245, isDefault: false },
      {
        id: "greek-yogurt-serving",
        name: "serving",
        grams: 170,
        isDefault: false,
      },
    ],
  },
  {
    id: "blueberries",
    name: "Blueberries",
    proteinPer100g: 1,
    carbsPer100g: 14,
    fatPer100g: 0,
    units: [
      { id: "blueberries-g", name: "g", grams: 1, isDefault: true },
      { id: "blueberries-cup", name: "cup", grams: 148, isDefault: false },
    ],
  },
  {
    id: "chicken-breast",
    name: "Chicken breast",
    proteinPer100g: 31,
    carbsPer100g: 0,
    fatPer100g: 4,
    units: [
      { id: "chicken-breast-g", name: "g", grams: 1, isDefault: true },
      { id: "chicken-breast-oz", name: "oz", grams: 28, isDefault: false },
      {
        id: "chicken-breast-serving",
        name: "serving",
        grams: 140,
        isDefault: false,
      },
    ],
  },
  {
    id: "brown-rice",
    name: "Brown rice",
    proteinPer100g: 3,
    carbsPer100g: 26,
    fatPer100g: 1,
    units: [
      { id: "brown-rice-g", name: "g", grams: 1, isDefault: true },
      { id: "brown-rice-cup", name: "cup", grams: 195, isDefault: false },
    ],
  },
  {
    id: "salmon",
    name: "Salmon",
    proteinPer100g: 20,
    carbsPer100g: 0,
    fatPer100g: 13,
    units: [
      { id: "salmon-g", name: "g", grams: 1, isDefault: true },
      { id: "salmon-fillet", name: "fillet", grams: 170, isDefault: false },
    ],
  },
  {
    id: "apple",
    name: "Apple",
    proteinPer100g: 0,
    carbsPer100g: 14,
    fatPer100g: 0,
    units: [
      { id: "apple-g", name: "g", grams: 1, isDefault: true },
      { id: "apple-medium", name: "medium", grams: 180, isDefault: false },
    ],
  },
];

const initialMeals: Meal[] = [
  {
    id: "breakfast",
    name: "Breakfast",
    date: "Today",
    items: [
      createMealItem(initialFoods[0], initialFoods[0].units[2], 1, "breakfast-yogurt"),
      createMealItem(initialFoods[1], initialFoods[1].units[1], 1, "breakfast-blueberries"),
    ],
  },
  {
    id: "lunch",
    name: "Lunch",
    date: "Today",
    items: [
      createMealItem(initialFoods[2], initialFoods[2].units[2], 1, "lunch-chicken"),
      createMealItem(initialFoods[3], initialFoods[3].units[1], 1, "lunch-rice"),
    ],
  },
  {
    id: "dinner",
    name: "Dinner",
    date: "Today",
    items: [createMealItem(initialFoods[4], initialFoods[4].units[1], 1, "dinner-salmon")],
  },
  {
    id: "snack",
    name: "Snack",
    date: "Today",
    items: [createMealItem(initialFoods[5], initialFoods[5].units[1], 1, "snack-apple")],
  },
];

const initialTargets = {
  calories: 2100,
  protein: 150,
  fat: 70,
  carbs: 230,
};

const initialCheckins = [
  {
    id: "morning",
    weight: "79",
    energy: "Good",
    hunger: "Normal",
    notes: "Slept well.",
  },
];

const actions: { label: string; sheet: Sheet }[] = [
  { label: "New meal", sheet: "newMeal" },
  { label: "Add food", sheet: "addFood" },
  { label: "Set targets", sheet: "targets" },
  { label: "Check-in", sheet: "checkin" },
];

function slug(value: string) {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function caloriesFromMacros(item: Pick<MealItem, "protein" | "fat" | "carbs">) {
  return Math.round(item.protein * 4 + item.carbs * 4 + item.fat * 9);
}

function createMealItem(
  food: Food,
  unit: FoodUnit,
  amount: number,
  id = `${food.id}-${Date.now()}`,
): MealItem {
  const grams = amount * unit.grams;
  const multiplier = grams / 100;

  return {
    id,
    foodId: food.id,
    foodName: food.name,
    unitName: unit.name,
    amount,
    grams,
    protein: Math.round(food.proteinPer100g * multiplier),
    fat: Math.round(food.fatPer100g * multiplier),
    carbs: Math.round(food.carbsPer100g * multiplier),
  };
}

function emptyFoodDraft(name = "") {
  return {
    name,
    proteinPer100g: "",
    carbsPer100g: "",
    fatPer100g: "",
    units: [{ id: "draft-g", name: "g", grams: "1", isDefault: true }],
  };
}

function formatSupabaseError(error: unknown): SupabaseErrorInfo {
  if (error && typeof error === "object") {
    const errorRecord = error as Record<string, unknown>;

    return {
      message:
        typeof errorRecord.message === "string"
          ? errorRecord.message
          : "Unknown Supabase error",
      details:
        typeof errorRecord.details === "string" ? errorRecord.details : null,
      hint: typeof errorRecord.hint === "string" ? errorRecord.hint : null,
      code: typeof errorRecord.code === "string" ? errorRecord.code : null,
    };
  }

  return {
    message: error instanceof Error ? error.message : String(error),
    details: null,
    hint: null,
    code: null,
  };
}

function mapDbFoods(dbFoods: DbFood[], dbUnits: DbFoodUnit[]): Food[] {
  return dbFoods.map((food) => ({
    id: food.id,
    name: food.name,
    proteinPer100g: Number(food.protein_per_100g),
    carbsPer100g: Number(food.carbs_per_100g),
    fatPer100g: Number(food.fat_per_100g),
    units: dbUnits
      .filter((unit) => unit.food_id === food.id)
      .map((unit) => ({
        id: unit.id,
        name: unit.name,
        grams: Number(unit.grams),
        isDefault: unit.is_default,
      })),
  }));
}

function mapDbMeals(dbMeals: DbMeal[], dbItems: DbMealItem[]): Meal[] {
  return dbMeals.map((meal) => ({
    id: meal.id,
    name: meal.name,
    date: meal.meal_date,
    items: dbItems
      .filter((item) => item.meal_id === meal.id)
      .map((item) => ({
        id: item.id,
        foodId: item.food_id ?? "",
        foodName: item.food_name,
        unitName: item.unit_name,
        amount: Number(item.amount),
        grams: Number(item.grams),
        protein: Number(item.protein),
        fat: Number(item.fat),
        carbs: Number(item.carbs),
      })),
  }));
}

function getUkDateString(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "Europe/London",
    year: "numeric",
  }).formatToParts(date);

  const year = parts.find((part) => part.type === "year")?.value ?? "1970";
  const month = parts.find((part) => part.type === "month")?.value ?? "01";
  const day = parts.find((part) => part.type === "day")?.value ?? "01";

  return `${year}-${month}-${day}`;
}

function getTimeZoneOffsetMs(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    second: "2-digit",
    timeZone,
    year: "numeric",
  }).formatToParts(date);

  const value = (type: string) =>
    Number(parts.find((part) => part.type === type)?.value ?? 0);

  const zonedTime = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour"),
    value("minute"),
    value("second"),
  );

  return zonedTime - date.getTime();
}

function getUkDayUtcRange(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  const timeZone = "Europe/London";

  function toUtcIso(dayOffset: number) {
    const utcGuess = new Date(Date.UTC(year, month - 1, day + dayOffset, 0, 0, 0));
    const firstPass = new Date(
      utcGuess.getTime() - getTimeZoneOffsetMs(utcGuess, timeZone),
    );
    const secondPass = new Date(
      utcGuess.getTime() - getTimeZoneOffsetMs(firstPass, timeZone),
    );

    return secondPass.toISOString();
  }

  return {
    end: toUtcIso(1),
    start: toUtcIso(0),
  };
}

function toMealDate(value: string, fallbackDate: string) {
  if (!value.trim() || value.trim().toLowerCase() === "today") {
    return fallbackDate;
  }

  return value;
}

export default function Home() {
  const [currentUkDate, setCurrentUkDate] = useState(getUkDateString);
  const [selectedDate, setSelectedDate] = useState(getUkDateString);
  const [foods, setFoods] = useState(hasSupabase ? [] : initialFoods);
  const [meals, setMeals] = useState(hasSupabase ? [] : initialMeals);
  const [targets, setTargets] = useState(initialTargets);
  const [checkins, setCheckins] = useState(hasSupabase ? [] : initialCheckins);
  const [activeSheet, setActiveSheet] = useState<Sheet>(null);
  const [returnToMealAfterFood, setReturnToMealAfterFood] = useState(false);
  const [editingMealId, setEditingMealId] = useState<string | null>(null);
  const [persistenceMessage, setPersistenceMessage] = useState(
    hasSupabase ? "Loading Supabase data..." : "Local demo mode",
  );
  const [loadingStep, setLoadingStep] = useState(
    hasSupabase ? "Loading Supabase data..." : "",
  );

  const [mealName, setMealName] = useState("");
  const [mealDate, setMealDate] = useState("Today");
  const [mealItems, setMealItems] = useState<MealItem[]>([]);
  const [foodQuery, setFoodQuery] = useState("");
  const [selectedFoodId, setSelectedFoodId] = useState(
    hasSupabase ? "" : initialFoods[0].id,
  );
  const [selectedUnitId, setSelectedUnitId] = useState(
    hasSupabase ? "" : initialFoods[0].units[0].id,
  );
  const [amount, setAmount] = useState("100");

  const [foodDraft, setFoodDraft] = useState(emptyFoodDraft());
  const [targetDraft, setTargetDraft] = useState({
    calories: String(initialTargets.calories),
    protein: String(initialTargets.protein),
    fat: String(initialTargets.fat),
    carbs: String(initialTargets.carbs),
  });
  const [checkinDraft, setCheckinDraft] = useState({
    weight: initialCheckins[0].weight,
    energy: initialCheckins[0].energy,
    hunger: initialCheckins[0].hunger,
    notes: "",
  });

  const showSupabaseError = useCallback(
    (action: string, messagePrefix: string, error: unknown) => {
      const errorInfo = formatSupabaseError(error);

      console.error(`Supabase ${action} error:`, errorInfo);
      setPersistenceMessage(`${messagePrefix}: ${errorInfo.message}`);
    },
    [],
  );

  const loadFoodsAndUnits = useCallback(
    async (preferredFoodId?: string) => {
      if (!hasSupabase) {
        return;
      }

      try {
        setLoadingStep("Loading foods...");
        console.log("Loading foods...");
        const foodsResult = await supabase
          .from("foods")
          .select("id,name,protein_per_100g,carbs_per_100g,fat_per_100g")
          .eq("user_id", DEMO_USER_ID)
          .order("created_at", { ascending: true });
        console.log("Foods result", foodsResult);
        if (foodsResult.error) {
          console.error(foodsResult.error);
        }

        setLoadingStep("Loading foods...");
        console.log("Loading foods...");
        const unitsResult = await supabase
          .from("food_units")
          .select("id,food_id,name,grams,is_default")
          .eq("user_id", DEMO_USER_ID)
          .order("created_at", { ascending: true });
        console.log("Food units result", unitsResult);
        if (unitsResult.error) {
          console.error(unitsResult.error);
        }

        if (!foodsResult.error && !unitsResult.error) {
          const nextFoods = mapDbFoods(
            (foodsResult.data ?? []) as DbFood[],
            (unitsResult.data ?? []) as DbFoodUnit[],
          ).filter((food) => food.units.length > 0);

          setFoods(nextFoods);
          setSelectedFoodId((currentFoodId) => {
            const nextFood =
              nextFoods.find((food) => food.id === preferredFoodId) ??
              nextFoods.find((food) => food.id === currentFoodId) ??
              nextFoods[0];

            setSelectedUnitId((currentUnitId) => {
              const nextUnit =
                nextFood?.units.find((unit) => unit.id === currentUnitId) ??
                nextFood?.units.find((unit) => unit.isDefault) ??
                nextFood?.units[0];

              return nextUnit?.id ?? "";
            });

            return nextFood?.id ?? "";
          });
        }
      } catch (error) {
        showSupabaseError("loadFoodsAndUnits", "Supabase foods unavailable", error);
      }
    },
    [showSupabaseError],
  );

  const loadDashboardForDate = useCallback(
    async (dateString: string, message = "Supabase connected") => {
      if (!hasSupabase) {
        return;
      }

      let hadError = false;

      setMeals([]);
      setCheckins([]);

      try {
        setLoadingStep("Loading meals...");
        console.log("Loading meals...");
        const mealsResult = await supabase
          .from("meals")
          .select("id,name,meal_date")
          .eq("user_id", DEMO_USER_ID)
          .eq("meal_date", dateString)
          .order("created_at", { ascending: true });
        console.log("Meals result", mealsResult);
        if (mealsResult.error) {
          console.error(mealsResult.error);
          hadError = true;
        }

        const dbMeals = !mealsResult.error
          ? ((mealsResult.data ?? []) as DbMeal[])
          : [];
        const mealIds = dbMeals.map((meal) => meal.id);

        setLoadingStep("Loading meals...");
        console.log("Loading meals...");
        const itemsResult =
          mealIds.length > 0
            ? await supabase
                .from("meal_items")
                .select(
                  "id,meal_id,food_id,food_name,unit_name,amount,grams,protein,fat,carbs",
                )
                .eq("user_id", DEMO_USER_ID)
                .in("meal_id", mealIds)
                .order("created_at", { ascending: true })
            : { data: [], error: null };
        console.log("Meal items result", itemsResult);
        if (itemsResult.error) {
          console.error(itemsResult.error);
          hadError = true;
        }

        if (!mealsResult.error) {
          setMeals(
            mapDbMeals(
              dbMeals,
              !itemsResult.error ? ((itemsResult.data ?? []) as DbMealItem[]) : [],
            ),
          );
        }

        setLoadingStep("Loading targets...");
        console.log("Loading targets...");
        const targetsResult = await supabase
          .from("nutrition_targets")
          .select("id,user_id,calories,protein,fat,carbs,created_at,effective_from")
          .eq("user_id", DEMO_USER_ID)
          .lte("effective_from", dateString)
          .order("effective_from", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1);
        console.log("Targets result", targetsResult);
        if (targetsResult.error) {
          console.error(targetsResult.error);
          hadError = true;
        }

        const latestTargets = !targetsResult.error
          ? ((targetsResult.data ?? [])[0] as DbTargets | undefined)
          : undefined;

        if (latestTargets) {
          const nextTargets = {
            calories: Number(latestTargets.calories),
            protein: Number(latestTargets.protein),
            fat: Number(latestTargets.fat),
            carbs: Number(latestTargets.carbs),
          };

          setTargets(nextTargets);
          setTargetDraft({
            calories: String(nextTargets.calories),
            protein: String(nextTargets.protein),
            fat: String(nextTargets.fat),
            carbs: String(nextTargets.carbs),
          });
        }

        setLoadingStep("Loading checkins...");
        console.log("Loading checkins...");
        const checkinRange = getUkDayUtcRange(dateString);
        const checkinsResult = await supabase
          .from("checkins")
          .select("*")
          .eq("user_id", DEMO_USER_ID)
          .gte("created_at", checkinRange.start)
          .lt("created_at", checkinRange.end)
          .order("created_at", { ascending: false })
          .limit(1);
        console.log("Checkins result", checkinsResult);
        if (checkinsResult.error) {
          console.error(checkinsResult.error);
          alert(`Checkins load failed: ${checkinsResult.error.message}`);
          hadError = true;
          setCheckins([]);
        }

        if (!checkinsResult.error) {
          setCheckins(
            ((checkinsResult.data ?? []) as DbCheckin[]).map((checkin) => ({
              id: checkin.id,
              weight: checkin.weight ? String(checkin.weight) : "",
              energy: checkin.energy ?? "Good",
              hunger: checkin.hunger ?? "Normal",
              notes: checkin.notes ?? "",
            })),
          );
        }

        setPersistenceMessage(
          hadError ? "Supabase loaded with some errors" : message,
        );
      } catch (error) {
        showSupabaseError("refreshDashboardData", "Supabase unavailable", error);
      } finally {
        setLoadingStep("");
      }
    },
    [showSupabaseError],
  );

  const refreshDashboardData = useCallback(
    async (message = "Supabase connected", preferredFoodId?: string) => {
      await loadFoodsAndUnits(preferredFoodId);
      await loadDashboardForDate(selectedDate, message);
    },
    [loadDashboardForDate, loadFoodsAndUnits, selectedDate],
  );

  useEffect(() => {
    let finished = false;
    const timeout = window.setTimeout(() => {
      if (!finished) {
        setLoadingStep("Initial Supabase loading timeout");
        setPersistenceMessage("Initial Supabase loading timeout");
      }
    }, 8000);

    void Promise.resolve().then(async () => {
      if (hasSupabase) {
        await loadFoodsAndUnits();
        await loadDashboardForDate(selectedDate);
      }
      finished = true;
      window.clearTimeout(timeout);
    });

    return () => {
      finished = true;
      window.clearTimeout(timeout);
    };
  }, [loadDashboardForDate, loadFoodsAndUnits, selectedDate]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      const nextUkDate = getUkDateString();

      setCurrentUkDate((currentDate) => {
        if (currentDate === nextUkDate) {
          return currentDate;
        }

        setSelectedDate(nextUkDate);
        setPersistenceMessage("New day started");
        return nextUkDate;
      });
    }, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  const selectedFood = foods.find((food) => food.id === selectedFoodId) ?? foods[0] ?? null;
  const selectedUnit = selectedFood
    ? selectedFood.units.find((unit) => unit.id === selectedUnitId) ??
      selectedFood.units.find((unit) => unit.isDefault) ??
      selectedFood.units[0]
    : null;

  const filteredFoods = foods
    .filter((food) => food.name.toLowerCase().includes(foodQuery.trim().toLowerCase()))
    .slice(0, 5);
  const hasFoodSearch = foodQuery.trim().length > 0;
  const hasFoodMatches = !hasFoodSearch || filteredFoods.length > 0;

  const previewItem =
    selectedFood && selectedUnit
      ? createMealItem(selectedFood, selectedUnit, Number(amount) || 0, "preview")
      : null;

  const totals = useMemo(
    () =>
      meals.reduce(
        (dayTotal, meal) => {
          const mealTotals = totalMeal(meal.items);
          return {
            protein: dayTotal.protein + mealTotals.protein,
            fat: dayTotal.fat + mealTotals.fat,
            carbs: dayTotal.carbs + mealTotals.carbs,
            calories: dayTotal.calories + mealTotals.calories,
          };
        },
        { calories: 0, protein: 0, fat: 0, carbs: 0 },
      ),
    [meals],
  );

  const caloriesLeft = Math.max(targets.calories - totals.calories, 0);
  const progress = Math.min((totals.calories / targets.calories) * 100, 100);
  const isViewingToday = selectedDate === currentUkDate;
  const dateLabel = isViewingToday ? "Today" : selectedDate;
  const latestCheckin = checkins[checkins.length - 1] ?? {
    id: "empty",
    weight: "--",
    energy: "Not logged",
    hunger: "Not logged",
    notes: "",
  };

  function totalMeal(items: MealItem[]) {
    const macros = items.reduce(
      (total, item) => ({
        protein: total.protein + item.protein,
        fat: total.fat + item.fat,
        carbs: total.carbs + item.carbs,
      }),
      { protein: 0, fat: 0, carbs: 0 },
    );

    return { ...macros, calories: caloriesFromMacros(macros) };
  }

  function openAddFood(fromMeal = false) {
    setReturnToMealAfterFood(fromMeal);
    setFoodDraft(emptyFoodDraft(fromMeal ? foodQuery : ""));
    setActiveSheet("addFood");
  }

  function resetMealDraft() {
    setEditingMealId(null);
    setMealName("");
    setMealDate(selectedDate);
    setMealItems([]);
    setFoodQuery("");
    setAmount("100");
  }

  function openNewMeal() {
    if (!isViewingToday) {
      return;
    }

    resetMealDraft();
    setReturnToMealAfterFood(false);
    setActiveSheet("newMeal");
  }

  function openEditMeal(meal: Meal) {
    if (!isViewingToday) {
      return;
    }

    setEditingMealId(meal.id);
    setMealName(meal.name);
    setMealDate(meal.date);
    setMealItems(meal.items);
    setFoodQuery("");
    setAmount("100");
    setReturnToMealAfterFood(false);
    setActiveSheet("newMeal");
  }

  function selectFood(food: Food) {
    const defaultUnit = food.units.find((unit) => unit.isDefault) ?? food.units[0];
    setSelectedFoodId(food.id);
    setSelectedUnitId(defaultUnit.id);
    setFoodQuery(food.name);
    setAmount(defaultUnit.name === "g" ? "100" : "1");
  }

  function addDraftUnit() {
    setFoodDraft((draft) => ({
      ...draft,
      units: [
        ...draft.units,
        {
          id: `draft-unit-${Date.now()}`,
          name: "",
          grams: "",
          isDefault: false,
        },
      ],
    }));
  }

  async function saveFood() {
    if (!foodDraft.name.trim()) {
      return;
    }

    const baseId = slug(foodDraft.name) || `food-${Date.now()}`;
    const extraUnits = foodDraft.units.filter((unit) => unit.name.trim() !== "g");
    const nextFood: Food = {
      id: `${baseId}-${Date.now()}`,
      name: foodDraft.name.trim(),
      proteinPer100g: Number(foodDraft.proteinPer100g) || 0,
      carbsPer100g: Number(foodDraft.carbsPer100g) || 0,
      fatPer100g: Number(foodDraft.fatPer100g) || 0,
      units: [
        { id: `${baseId}-g`, name: "g", grams: 1, isDefault: true },
        ...extraUnits
          .filter((unit) => unit.name.trim() && Number(unit.grams) > 0)
          .map((unit) => ({
            id: `${baseId}-${slug(unit.name)}-${Date.now()}`,
            name: unit.name.trim(),
            grams: Number(unit.grams),
            isDefault: false,
          })),
      ],
    };

    if (hasSupabase) {
      const foodResult = await supabase
        .from("foods")
        .insert({
          user_id: DEMO_USER_ID,
          name: nextFood.name,
          protein_per_100g: nextFood.proteinPer100g,
          carbs_per_100g: nextFood.carbsPer100g,
          fat_per_100g: nextFood.fatPer100g,
        })
        .select("id,name,protein_per_100g,carbs_per_100g,fat_per_100g")
        .single();

      console.log("foodResult", foodResult);

      if (foodResult.error) {
        console.error(
          "Food insert failed:",
          JSON.stringify(foodResult.error, null, 2),
        );
        alert(`Food insert failed: ${foodResult.error.message}`);
        setPersistenceMessage(
          `Supabase food save failed: ${foodResult.error.message}`,
        );
        return;
      }

      if (!foodResult.data) {
        const message = "No food row returned after insert.";
        console.error("Food insert failed:", message);
        alert(`Food insert failed: ${message}`);
        setPersistenceMessage(`Supabase food save failed: ${message}`);
        return;
      }

      const foodUnitRows = nextFood.units
        .filter((unit) => unit.name !== "g")
        .map((unit) => ({
          food_id: foodResult.data.id,
          user_id: DEMO_USER_ID,
          name: unit.name,
          grams: unit.grams,
          is_default: false,
        }));

      const unitsResult =
        foodUnitRows.length > 0
          ? await supabase.from("food_units").insert(foodUnitRows).select()
          : {
              data: [],
              error: null,
            };

      console.log("unitsResult", unitsResult);

      if (unitsResult.error) {
        console.error(
          "Food units insert failed:",
          JSON.stringify(unitsResult.error, null, 2),
        );
        alert(`Food units insert failed: ${unitsResult.error.message}`);
        setPersistenceMessage(
          `Supabase food units save failed: ${unitsResult.error.message}`,
        );
        return;
      }

      await refreshDashboardData("Food saved to Supabase", foodResult.data.id);
      setPersistenceMessage("Food saved to Supabase");
    } else {
      setFoods((currentFoods) => [...currentFoods, nextFood]);
      setSelectedFoodId(nextFood.id);
      setSelectedUnitId(nextFood.units[0].id);
    }

    setFoodQuery(nextFood.name);
    setAmount("100");
    setFoodDraft(emptyFoodDraft());

    if (returnToMealAfterFood) {
      setReturnToMealAfterFood(false);
      setActiveSheet("newMeal");
      return;
    }

    setActiveSheet(null);
  }

  function addItemToMealDraft() {
    if (!selectedFood || !selectedUnit || Number(amount) <= 0) {
      return;
    }

    setMealItems((currentItems) => [
      ...currentItems,
      createMealItem(selectedFood, selectedUnit, Number(amount)),
    ]);
    setFoodQuery("");
    setAmount("100");
  }

  function removeMealDraftItem(itemId: string) {
    setMealItems((currentItems) =>
      currentItems.filter((item) => item.id !== itemId),
    );
  }

  async function saveMeal() {
    if (!mealName.trim()) {
      return;
    }

    const nextMeal: Meal = {
      id: editingMealId ?? `${slug(mealName)}-${Date.now()}`,
      name: mealName.trim(),
      date: mealDate.trim() || "Today",
      items: mealItems,
    };

    if (hasSupabase) {
      try {
        const mealResult = editingMealId
          ? await supabase
              .from("meals")
              .update({
                name: nextMeal.name,
                meal_date: toMealDate(nextMeal.date, selectedDate),
              })
              .eq("id", editingMealId)
              .eq("user_id", DEMO_USER_ID)
              .select("id,name,meal_date")
              .single()
          : await supabase
              .from("meals")
              .insert({
                user_id: DEMO_USER_ID,
                name: nextMeal.name,
                meal_date: toMealDate(nextMeal.date, selectedDate),
              })
              .select("id,name,meal_date")
              .single();

        if (mealResult.error) {
          showSupabaseError("saveMeal", "Supabase meal save failed", mealResult.error);
          return;
        }

        if (!mealResult.data) {
          showSupabaseError("saveMeal", "Supabase meal save failed", {
            message: "No meal row returned after insert.",
            details: null,
            hint: null,
            code: null,
          });
          return;
        }

        if (editingMealId) {
          const { error: deleteItemsError } = await supabase
            .from("meal_items")
            .delete()
            .eq("meal_id", editingMealId)
            .eq("user_id", DEMO_USER_ID);

          if (deleteItemsError) {
            showSupabaseError(
              "saveMeal",
              "Supabase meal save failed",
              deleteItemsError,
            );
            return;
          }
        }

        if (nextMeal.items.length > 0) {
          const { error: itemsError } = await supabase.from("meal_items").insert(
            nextMeal.items.map((item) => ({
              meal_id: mealResult.data.id,
              user_id: DEMO_USER_ID,
              food_id: item.foodId || null,
              food_name: item.foodName,
              unit_name: item.unitName,
              amount: item.amount,
              grams: item.grams,
              protein: item.protein,
              fat: item.fat,
              carbs: item.carbs,
            })),
          );

          if (itemsError) {
            showSupabaseError("saveMeal", "Supabase meal save failed", itemsError);
            return;
          }
        }

        await refreshDashboardData(
          editingMealId ? "Meal updated in Supabase" : "Meal saved to Supabase",
        );
      } catch (error) {
        showSupabaseError("saveMeal", "Supabase meal save failed", error);
        return;
      }
    } else {
      setMeals((currentMeals) =>
        editingMealId
          ? currentMeals.map((meal) => (meal.id === editingMealId ? nextMeal : meal))
          : [...currentMeals, nextMeal],
      );
    }

    resetMealDraft();
    setActiveSheet(null);
  }

  async function saveTargets() {
    const nextTargets = {
      calories: Number(targetDraft.calories) || targets.calories,
      protein: Number(targetDraft.protein) || targets.protein,
      fat: Number(targetDraft.fat) || targets.fat,
      carbs: Number(targetDraft.carbs) || targets.carbs,
    };

    if (hasSupabase) {
      try {
        const result = await supabase
          .from("nutrition_targets")
          .insert({
            user_id: DEMO_USER_ID,
            calories: nextTargets.calories,
            protein: nextTargets.protein,
            fat: nextTargets.fat,
            carbs: nextTargets.carbs,
            effective_from: currentUkDate,
          })
          .select()
          .single();

        console.log("saveTargets result", result);

        if (result.error) {
          console.error(
            "Target save failed:",
            JSON.stringify(result.error, null, 2),
          );
          alert(`Target save failed: ${result.error.message}`);
          setPersistenceMessage(
            `Supabase targets save failed: ${result.error.message}`,
          );
          return;
        }

        await refreshDashboardData("Targets saved to Supabase");
      } catch (error) {
        const errorInfo = formatSupabaseError(error);

        console.error("Target save failed:", {
          message: errorInfo.message,
          details: errorInfo.details,
          hint: errorInfo.hint,
          code: errorInfo.code,
        });
        alert(`Target save failed: ${errorInfo.message}`);
        setPersistenceMessage(`Supabase targets save failed: ${errorInfo.message}`);
        return;
      }
    } else {
      setTargets(nextTargets);
    }

    setActiveSheet(null);
  }

  async function saveCheckin() {
    const nextCheckin = {
      id: `checkin-${Date.now()}`,
      weight: checkinDraft.weight,
      energy: checkinDraft.energy,
      hunger: checkinDraft.hunger,
      notes: checkinDraft.notes,
    };

    if (hasSupabase) {
      try {
        const checkinInsertPayload = {
          user_id: DEMO_USER_ID,
          weight: Number(checkinDraft.weight) || null,
          energy: checkinDraft.energy,
          hunger: checkinDraft.hunger,
          notes: checkinDraft.notes,
        };
        const checkinUpdatePayload = {
          weight: Number(checkinDraft.weight) || null,
          energy: checkinDraft.energy,
          hunger: checkinDraft.hunger,
          notes: checkinDraft.notes,
        };
        const checkinRange = getUkDayUtcRange(selectedDate);

        const { data: todaysCheckins, error: todaysCheckinsError } = await supabase
          .from("checkins")
          .select("id")
          .eq("user_id", DEMO_USER_ID)
          .gte("created_at", checkinRange.start)
          .lt("created_at", checkinRange.end)
          .order("created_at", { ascending: false })
          .limit(1);

        if (todaysCheckinsError) {
          showSupabaseError(
            "saveCheckin",
            "Supabase check-in save failed",
            todaysCheckinsError,
          );
          return;
        }

        const existingCheckin = todaysCheckins?.[0] as { id: string } | undefined;

        const { error } = existingCheckin
          ? await supabase
              .from("checkins")
              .update(checkinUpdatePayload)
              .eq("id", existingCheckin.id)
          : await supabase.from("checkins").insert(checkinInsertPayload);

        if (error) {
          showSupabaseError("saveCheckin", "Supabase check-in save failed", error);
          return;
        }

        await refreshDashboardData("Check-in saved to Supabase");
      } catch (error) {
        showSupabaseError("saveCheckin", "Supabase check-in save failed", error);
        return;
      }
    } else {
      setCheckins((currentCheckins) => [...currentCheckins, nextCheckin]);
    }

    setCheckinDraft((draft) => ({ ...draft, notes: "" }));
    setActiveSheet(null);
  }

  const nutritionStats = [
    {
      label: "Calories",
      value: totals.calories,
      target: targets.calories,
      unit: "kcal",
      accent: "bg-emerald-500",
    },
    {
      label: "Protein",
      value: totals.protein,
      target: targets.protein,
      unit: "g",
      accent: "bg-sky-500",
    },
    {
      label: "Fat",
      value: totals.fat,
      target: targets.fat,
      unit: "g",
      accent: "bg-amber-500",
    },
    {
      label: "Carbs",
      value: totals.carbs,
      target: targets.carbs,
      unit: "g",
      accent: "bg-rose-500",
    },
  ];

  return (
    <main className="min-h-dvh bg-[#f7f8f2] px-4 pb-28 pt-5 text-zinc-950">
      <div className="mx-auto flex w-full max-w-md flex-col gap-5">
        <header className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-zinc-500">{dateLabel}</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-normal">
              Nutrition
            </h1>
          </div>
          <div className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-emerald-700 shadow-sm ring-1 ring-zinc-200">
            {totals.calories <= targets.calories ? "On track" : "Over target"}
          </div>
        </header>

        <p className="rounded-full bg-white px-3 py-2 text-xs font-medium text-zinc-500 shadow-sm ring-1 ring-zinc-200">
          {persistenceMessage}
        </p>
        {loadingStep ? (
          <p className="rounded-full bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
            {loadingStep}
          </p>
        ) : null}

        <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-normal text-zinc-400">
                Dashboard
              </p>
              <h2 className="mt-1 text-lg font-semibold">{dateLabel}</h2>
            </div>
            <input
              className="rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm font-semibold text-zinc-700 outline-none focus:border-emerald-500"
              max={currentUkDate}
              onChange={(event) => {
                resetMealDraft();
                setSelectedDate(event.target.value || currentUkDate);
              }}
              onInput={(event) => {
                resetMealDraft();
                setSelectedDate(event.currentTarget.value || currentUkDate);
              }}
              type="date"
              value={selectedDate}
            />
          </div>
          <div className="mt-4 h-2 rounded-full bg-zinc-100">
            <div
              className="h-2 rounded-full bg-emerald-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
            {nutritionStats.map((stat) => (
              <div key={stat.label}>
                <div className={`mb-1 h-1.5 w-8 rounded-full ${stat.accent}`} />
                <p className="text-xs font-medium text-zinc-500">{stat.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-zinc-950">
                  {stat.value}/{stat.target} {stat.unit}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-3 text-xs font-medium text-zinc-400">
            {caloriesLeft} kcal left
          </p>
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Meals</h2>
            {isViewingToday ? (
              <button
                className="text-sm font-semibold text-emerald-700"
                onClick={openNewMeal}
                type="button"
              >
                New meal
              </button>
            ) : null}
          </div>

          {meals.map((meal) => {
            const mealTotals = totalMeal(meal.items);
            const itemNames =
              meal.items.length > 0
                ? meal.items.map((item) => item.foodName).join(", ")
                : "No foods added yet";

            return (
              <article
                key={meal.id}
                className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-zinc-200"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-semibold">{meal.name}</h3>
                    <p className="mt-1 text-sm text-zinc-500">{itemNames}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <p className="text-sm font-semibold text-zinc-700">
                      {mealTotals.calories} kcal
                    </p>
                    {isViewingToday ? (
                      <button
                        className="text-xs font-semibold text-emerald-700"
                        onClick={() => openEditMeal(meal)}
                        type="button"
                      >
                        Edit
                      </button>
                    ) : null}
                  </div>
                </div>
                <p className="mt-3 text-xs font-medium text-zinc-400">
                  {meal.date} - P {mealTotals.protein}g - F {mealTotals.fat}g -
                  C {mealTotals.carbs}g
                </p>
              </article>
            );
          })}
        </section>

        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-zinc-200">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Check-in</h2>
              <p className="mt-1 text-sm text-zinc-500">
                Energy: {latestCheckin.energy}. Hunger: {latestCheckin.hunger}.
              </p>
              {latestCheckin.notes ? (
                <p className="mt-1 text-sm text-zinc-400">
                  {latestCheckin.notes}
                </p>
              ) : null}
            </div>
            <div className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-700">
              {latestCheckin.weight} kg
            </div>
          </div>
          {isViewingToday ? (
            <button
              className="mt-5 w-full rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white"
              onClick={() => setActiveSheet("checkin")}
              type="button"
            >
              Add check-in
            </button>
          ) : null}
        </section>
      </div>

      {isViewingToday ? (
      <nav className="fixed inset-x-0 bottom-0 border-t border-zinc-200 bg-white/95 px-3 pb-4 pt-3 backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-4 gap-2">
          {actions.map((action) => (
            <button
              key={action.label}
              className="rounded-xl bg-zinc-100 px-2 py-3 text-xs font-semibold text-zinc-800"
              onClick={() => {
                setReturnToMealAfterFood(false);
                if (action.sheet === "newMeal") {
                  openNewMeal();
                  return;
                }
                setActiveSheet(action.sheet);
              }}
              type="button"
            >
              {action.label}
            </button>
          ))}
        </div>
      </nav>
      ) : null}

      {activeSheet ? (
        <div className="fixed inset-0 z-10 flex items-end bg-black/35 px-3 pb-3">
          <section className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-3xl bg-white p-5 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {activeSheet === "newMeal"
                  ? editingMealId
                    ? "Edit meal"
                    : "New meal"
                  : null}
                {activeSheet === "addFood" ? "Add food" : null}
                {activeSheet === "targets" ? "Set targets" : null}
                {activeSheet === "checkin" ? "Check-in" : null}
              </h2>
              <button
                className="rounded-full bg-zinc-100 px-3 py-1 text-sm font-semibold"
                onClick={() => {
                  if (activeSheet === "newMeal") {
                    resetMealDraft();
                  }
                  setActiveSheet(null);
                }}
                type="button"
              >
                Close
              </button>
            </div>

            {activeSheet === "newMeal" ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-semibold">
                    Meal name
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) => setMealName(event.target.value)}
                      placeholder="Dinner"
                      value={mealName}
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Date
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) => setMealDate(event.target.value)}
                      placeholder="Today"
                      value={mealDate}
                    />
                  </label>
                </div>

                <label className="text-sm font-semibold">
                  Search food library
                  <input
                    className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                    onChange={(event) => setFoodQuery(event.target.value)}
                    placeholder="Chicken, rice, yogurt"
                    value={foodQuery}
                  />
                </label>

                <div className="grid grid-cols-1 gap-2">
                  {(hasFoodSearch ? filteredFoods : foods.slice(0, 4)).map(
                    (food) => (
                      <button
                        key={food.id}
                        className={`rounded-xl border px-3 py-2 text-left text-sm ${
                          food.id === selectedFood?.id
                            ? "border-emerald-500 bg-emerald-50"
                            : "border-zinc-200 bg-white"
                        }`}
                        onClick={() => selectFood(food)}
                        type="button"
                      >
                        <span className="font-semibold">{food.name}</span>
                        <span className="ml-2 text-zinc-500">
                          P {food.proteinPer100g}g - F {food.fatPer100g}g - C{" "}
                          {food.carbsPer100g}g / 100g
                        </span>
                      </button>
                    ),
                  )}
                </div>

                {!hasFoodMatches ? (
                  <button
                    className="rounded-xl border border-dashed border-emerald-400 bg-emerald-50 px-3 py-3 text-sm font-semibold text-emerald-800"
                    onClick={() => openAddFood(true)}
                    type="button"
                  >
                    No food found. Add new food?
                  </button>
                ) : null}

                <div className="grid grid-cols-2 gap-3">
                  <label className="text-sm font-semibold">
                    Unit
                    <select
                      className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      disabled={!selectedFood}
                      onChange={(event) => setSelectedUnitId(event.target.value)}
                      value={selectedUnitId}
                    >
                      {selectedFood?.units.map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-sm font-semibold">
                    Amount
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      min="0"
                      onChange={(event) => setAmount(event.target.value)}
                      type="number"
                      value={amount}
                    />
                  </label>
                </div>

                {previewItem ? (
                  <div className="rounded-xl bg-zinc-100 p-3 text-sm text-zinc-700">
                    <p className="font-semibold">
                      {Math.round(previewItem.grams)}g -{" "}
                      {caloriesFromMacros(previewItem)} kcal
                    </p>
                    <p className="mt-1">
                      P {previewItem.protein}g - F {previewItem.fat}g - C{" "}
                      {previewItem.carbs}g
                    </p>
                  </div>
                ) : null}

                <button
                  className="rounded-xl bg-emerald-700 px-4 py-3 text-sm font-semibold text-white"
                  onClick={addItemToMealDraft}
                  type="button"
                >
                  Add item to meal
                </button>

                {mealItems.length > 0 ? (
                  <div className="rounded-xl bg-zinc-50 p-3">
                    <p className="text-sm font-semibold">Meal items</p>
                    <div className="mt-2 flex flex-col gap-2 text-sm text-zinc-600">
                      {mealItems.map((item) => (
                        <div
                          className="flex items-center justify-between gap-3"
                          key={item.id}
                        >
                          <p>
                            {item.foodName} - {item.amount} {item.unitName} -{" "}
                            {caloriesFromMacros(item)} kcal
                          </p>
                          <button
                            className="shrink-0 text-xs font-semibold text-rose-600"
                            onClick={() => removeMealDraftItem(item.id)}
                            type="button"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <button
                  className="rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white"
                  onClick={saveMeal}
                  type="button"
                >
                  {editingMealId ? "Update meal" : "Save meal"}
                </button>
              </div>
            ) : null}

            {activeSheet === "addFood" ? (
              <div className="flex flex-col gap-4">
                <label className="text-sm font-semibold">
                  Food name
                  <input
                    className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                    onChange={(event) =>
                      setFoodDraft((draft) => ({
                        ...draft,
                        name: event.target.value,
                      }))
                    }
                    placeholder="Peanut butter"
                    value={foodDraft.name}
                  />
                </label>

                <div className="grid grid-cols-3 gap-3">
                  <label className="text-sm font-semibold">
                    Protein
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) =>
                        setFoodDraft((draft) => ({
                          ...draft,
                          proteinPer100g: event.target.value,
                        }))
                      }
                      type="number"
                      value={foodDraft.proteinPer100g}
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Carbs
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) =>
                        setFoodDraft((draft) => ({
                          ...draft,
                          carbsPer100g: event.target.value,
                        }))
                      }
                      type="number"
                      value={foodDraft.carbsPer100g}
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Fat
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) =>
                        setFoodDraft((draft) => ({
                          ...draft,
                          fatPer100g: event.target.value,
                        }))
                      }
                      type="number"
                      value={foodDraft.fatPer100g}
                    />
                  </label>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-semibold">Units</p>
                    <button
                      className="text-sm font-semibold text-emerald-700"
                      onClick={addDraftUnit}
                      type="button"
                    >
                      Add unit
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {foodDraft.units.map((unit, index) => (
                      <div className="grid grid-cols-2 gap-2" key={unit.id}>
                        <input
                          className="rounded-xl border border-zinc-200 px-3 py-3 text-base outline-none disabled:bg-zinc-100"
                          disabled={unit.name === "g"}
                          onChange={(event) =>
                            setFoodDraft((draft) => ({
                              ...draft,
                              units: draft.units.map((draftUnit, unitIndex) =>
                                unitIndex === index
                                  ? { ...draftUnit, name: event.target.value }
                                  : draftUnit,
                              ),
                            }))
                          }
                          placeholder="spoon"
                          value={unit.name}
                        />
                        <input
                          className="rounded-xl border border-zinc-200 px-3 py-3 text-base outline-none disabled:bg-zinc-100"
                          disabled={unit.name === "g"}
                          onChange={(event) =>
                            setFoodDraft((draft) => ({
                              ...draft,
                              units: draft.units.map((draftUnit, unitIndex) =>
                                unitIndex === index
                                  ? { ...draftUnit, grams: event.target.value }
                                  : draftUnit,
                              ),
                            }))
                          }
                          placeholder="45"
                          type="number"
                          value={unit.grams}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  className="rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white"
                  onClick={saveFood}
                  type="button"
                >
                  Save food
                </button>
              </div>
            ) : null}

            {activeSheet === "targets" ? (
              <div className="grid grid-cols-2 gap-3">
                {(["calories", "protein", "fat", "carbs"] as const).map(
                  (field) => (
                    <label className="text-sm font-semibold" key={field}>
                      {field[0].toUpperCase() + field.slice(1)}
                      <input
                        className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                        onChange={(event) =>
                          setTargetDraft((draft) => ({
                            ...draft,
                            [field]: event.target.value,
                          }))
                        }
                        type="number"
                        value={targetDraft[field]}
                      />
                    </label>
                  ),
                )}
                <button
                  className="col-span-2 mt-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white"
                  onClick={saveTargets}
                  type="button"
                >
                  Save targets
                </button>
              </div>
            ) : null}

            {activeSheet === "checkin" ? (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-3 gap-3">
                  <label className="text-sm font-semibold">
                    Weight (kg)
                    <input
                      className="mt-2 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) =>
                        setCheckinDraft((draft) => ({
                          ...draft,
                          weight: event.target.value,
                        }))
                      }
                      value={checkinDraft.weight}
                    />
                  </label>
                  <label className="text-sm font-semibold">
                    Energy
                    <select
                      className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) =>
                        setCheckinDraft((draft) => ({
                          ...draft,
                          energy: event.target.value,
                        }))
                      }
                      value={checkinDraft.energy}
                    >
                      <option>Low</option>
                      <option>Good</option>
                      <option>High</option>
                    </select>
                  </label>
                  <label className="text-sm font-semibold">
                    Hunger
                    <select
                      className="mt-2 w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                      onChange={(event) =>
                        setCheckinDraft((draft) => ({
                          ...draft,
                          hunger: event.target.value,
                        }))
                      }
                      value={checkinDraft.hunger}
                    >
                      <option>Low</option>
                      <option>Normal</option>
                      <option>High</option>
                    </select>
                  </label>
                </div>
                <label className="text-sm font-semibold">
                  Notes
                  <textarea
                    className="mt-2 min-h-24 w-full rounded-xl border border-zinc-200 px-3 py-3 text-base font-normal outline-none focus:border-emerald-500"
                    onChange={(event) =>
                      setCheckinDraft((draft) => ({
                        ...draft,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Anything useful from today"
                    value={checkinDraft.notes}
                  />
                </label>
                <button
                  className="rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white"
                  onClick={saveCheckin}
                  type="button"
                >
                  Save check-in
                </button>
              </div>
            ) : null}
          </section>
        </div>
      ) : null}
    </main>
  );
}

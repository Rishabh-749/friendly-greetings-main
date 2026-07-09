import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { 
  ArrowLeft,
  Calendar as CalendarIcon,
  Heart,
  Droplets,
  Flower2,
  Sun,
  Moon,
  Plus,
  X,
  CheckCircle
} from "lucide-react";
import { Link } from "react-router-dom";
import { saveUserData, getUserData } from "@/lib/userDataStorage";
import { getCurrentUser } from "@/lib/userStorage";
import acupressureCramps from "@/assets/acupressure-cramps.jpg";
import acupressureHeadache from "@/assets/acupressure-headache.jpg";
import acupressureBackpain from "@/assets/acupressure-backpain.jpg";
import acupressureNausea from "@/assets/acupressure-nausea.jpg";
import acupressureBloating from "@/assets/acupressure-bloating.jpg";
import acupressureFatigue from "@/assets/acupressure-fatigue.jpg";

interface CycleData {
  lastPeriodStart: string | null;
  periodDates: string[]; // all dates marked as period
  cycleLength: number;
  periodLength: number;
  symptoms: SymptomLog[];
  cycleHistory: Array<{ startDate: string; endDate?: string }>;
}

interface SymptomLog {
  date: string;
  symptoms: string[];
  mood: string;
  flow: string;
  pain: number;
}

const CycleTracker = () => {
  const user = getCurrentUser();
  const [cycleData, setCycleData] = useState<CycleData>({
    lastPeriodStart: null,
    periodDates: [],
    cycleLength: parseInt(user?.cycleLength || "28") || 28,
    periodLength: 5,
    symptoms: [],
    cycleHistory: []
  });

  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [todaySymptoms, setTodaySymptoms] = useState<string[]>([]);
  const [todayMood, setTodayMood] = useState<string>("");
  const [todayFlow, setTodayFlow] = useState<string>("");
  const [todayPain, setTodayPain] = useState<number>(0);
  const [showAcupressure, setShowAcupressure] = useState(false);
  const [acupressureSolutions, setAcupressureSolutions] = useState<Array<{symptom: string, image: string, instructions: string}>>([]);

  useEffect(() => {
    const defaultData: CycleData = {
      lastPeriodStart: null,
      periodDates: [],
      cycleLength: parseInt(user?.cycleLength || "28") || 28,
      periodLength: 5,
      symptoms: [],
      cycleHistory: []
    };
    
    const stored = getUserData('cycle', defaultData);
    setCycleData({
      ...defaultData,
      ...stored,
    });
  }, []);

  useEffect(() => {
    saveUserData('cycle', cycleData);
  }, [cycleData]);

  const toDateStr = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const markPeriodDate = (date: Date) => {
    const dateStr = toDateStr(date);
    setCycleData(prev => {
      const alreadyMarked = prev.periodDates.includes(dateStr);
      let newPeriodDates: string[];
      
      if (alreadyMarked) {
        newPeriodDates = prev.periodDates.filter(d => d !== dateStr);
      } else {
        newPeriodDates = [...prev.periodDates, dateStr].sort();
      }

      // Find the most recent period start (first date in the latest consecutive group)
      let lastPeriodStart = prev.lastPeriodStart;
      if (newPeriodDates.length > 0) {
        const sorted = [...newPeriodDates].sort();
        // Find groups of consecutive dates
        const groups: string[][] = [];
        let currentGroup: string[] = [sorted[0]];
        for (let i = 1; i < sorted.length; i++) {
          const prevDate = new Date(sorted[i - 1]);
          const currDate = new Date(sorted[i]);
          const diffDays = (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
          if (diffDays <= 2) {
            currentGroup.push(sorted[i]);
          } else {
            groups.push(currentGroup);
            currentGroup = [sorted[i]];
          }
        }
        groups.push(currentGroup);
        
        // Last group's first date = last period start
        const lastGroup = groups[groups.length - 1];
        lastPeriodStart = lastGroup[0];
      } else {
        lastPeriodStart = null;
      }

      // Calculate period length from the latest group
      let periodLength = prev.periodLength;
      if (newPeriodDates.length > 0) {
        const sorted = [...newPeriodDates].sort();
        const groups: string[][] = [];
        let currentGroup: string[] = [sorted[0]];
        for (let i = 1; i < sorted.length; i++) {
          const prevDate = new Date(sorted[i - 1]);
          const currDate = new Date(sorted[i]);
          const diffDays = (currDate.getTime() - prevDate.getTime()) / (1000 * 60 * 60 * 24);
          if (diffDays <= 2) {
            currentGroup.push(sorted[i]);
          } else {
            groups.push(currentGroup);
            currentGroup = [sorted[i]];
          }
        }
        groups.push(currentGroup);
        const lastGroup = groups[groups.length - 1];
        periodLength = lastGroup.length;
      }

      return {
        ...prev,
        periodDates: newPeriodDates,
        lastPeriodStart,
        periodLength
      };
    });
  };

  const calculateCycleInfo = useMemo(() => {
    if (!cycleData.lastPeriodStart) return { phase: "unknown", dayInCycle: 0, nextPeriod: null, ovulationDay: null, fertileStart: null, fertileEnd: null };

    const lastStart = new Date(cycleData.lastPeriodStart);
    const today = new Date();
    const daysSinceStart = Math.floor((today.getTime() - lastStart.getTime()) / (1000 * 60 * 60 * 24));
    const dayInCycle = (daysSinceStart % cycleData.cycleLength) + 1;

    const ovulationDay = cycleData.cycleLength - 14;
    const fertileStart = ovulationDay - 3;
    const fertileEnd = ovulationDay + 1;

    let phase = "";
    if (dayInCycle <= cycleData.periodLength) {
      phase = "menstrual";
    } else if (dayInCycle <= fertileStart) {
      phase = "follicular";
    } else if (dayInCycle >= fertileStart && dayInCycle <= fertileEnd) {
      phase = "ovulation";
    } else {
      phase = "luteal";
    }

    const nextPeriod = new Date(lastStart);
    // Calculate next period from last start
    let cyclesAhead = Math.ceil(daysSinceStart / cycleData.cycleLength);
    if (cyclesAhead * cycleData.cycleLength === daysSinceStart) cyclesAhead += 1;
    nextPeriod.setDate(nextPeriod.getDate() + cyclesAhead * cycleData.cycleLength);

    return { phase, dayInCycle, nextPeriod, ovulationDay, fertileStart, fertileEnd };
  }, [cycleData.lastPeriodStart, cycleData.cycleLength, cycleData.periodLength]);

  // Generate calendar modifiers for visual highlighting
  const calendarModifiers = useMemo(() => {
    const periodDays: Date[] = cycleData.periodDates.map(d => new Date(d + 'T00:00:00'));
    
    const predictedPeriodDays: Date[] = [];
    const ovulationDays: Date[] = [];
    const fertileDays: Date[] = [];

    if (cycleData.lastPeriodStart) {
      const lastStart = new Date(cycleData.lastPeriodStart);
      // Predict next 3 cycles
      for (let cycle = 1; cycle <= 3; cycle++) {
        const cycleStart = new Date(lastStart);
        cycleStart.setDate(cycleStart.getDate() + cycle * cycleData.cycleLength);
        
        for (let d = 0; d < cycleData.periodLength; d++) {
          const pDay = new Date(cycleStart);
          pDay.setDate(pDay.getDate() + d);
          if (!cycleData.periodDates.includes(toDateStr(pDay))) {
            predictedPeriodDays.push(pDay);
          }
        }

        const ovDay = new Date(cycleStart);
        ovDay.setDate(ovDay.getDate() + cycleData.cycleLength - 14);
        ovulationDays.push(ovDay);

        for (let d = -3; d <= 1; d++) {
          const fDay = new Date(ovDay);
          fDay.setDate(fDay.getDate() + d);
          fertileDays.push(fDay);
        }
      }
    }

    return { period: periodDays, predicted: predictedPeriodDays, ovulation: ovulationDays, fertile: fertileDays };
  }, [cycleData.periodDates, cycleData.lastPeriodStart, cycleData.cycleLength, cycleData.periodLength]);

  const getPhaseInfo = (phase: string) => {
    const phaseData: Record<string, { icon: React.ReactNode; color: string; description: string; tips: string[] }> = {
      menstrual: {
        icon: <Droplets className="h-5 w-5 text-red-500" />,
        color: "bg-red-100 text-red-800",
        description: "Menstrual phase — Rest and self-care time",
        tips: ["Stay hydrated", "Use heat therapy for cramps", "Get extra rest", "Eat iron-rich foods"]
      },
      follicular: {
        icon: <Flower2 className="h-5 w-5 text-green-500" />,
        color: "bg-green-100 text-green-800",
        description: "Follicular phase — Energy is building",
        tips: ["Try new activities", "Increase protein intake", "Light to moderate exercise"]
      },
      ovulation: {
        icon: <Sun className="h-5 w-5 text-yellow-500" />,
        color: "bg-yellow-100 text-yellow-800",
        description: "Ovulation phase — Peak fertility window",
        tips: ["Track symptoms closely", "Stay active", "Maintain balanced nutrition"]
      },
      luteal: {
        icon: <Moon className="h-5 w-5 text-purple-500" />,
        color: "bg-purple-100 text-purple-800",
        description: "Luteal phase — Preparing for next cycle",
        tips: ["Manage cravings mindfully", "Practice relaxation", "Monitor mood changes"]
      },
      unknown: {
        icon: <Heart className="h-5 w-5 text-muted-foreground" />,
        color: "bg-muted text-muted-foreground",
        description: "Mark your period dates on the calendar to get started",
        tips: ["Tap dates on the calendar to mark period days", "Your cycle info will be calculated automatically"]
      }
    };
    return phaseData[phase] || phaseData.unknown;
  };

  const addSymptomLog = () => {
    const newLog: SymptomLog = {
      date: toDateStr(selectedDate),
      symptoms: todaySymptoms,
      mood: todayMood,
      flow: todayFlow,
      pain: todayPain
    };

    setCycleData(prev => ({
      ...prev,
      symptoms: [...prev.symptoms.filter(s => s.date !== newLog.date), newLog]
    }));

    const solutions = getAcupressureSolutions(todaySymptoms, todayPain);
    if (solutions.length > 0) {
      setAcupressureSolutions(solutions);
      setShowAcupressure(true);
    }

    setTodaySymptoms([]);
    setTodayMood("");
    setTodayFlow("");
    setTodayPain(0);
  };

  const getAcupressureSolutions = (symptoms: string[], painLevel: number) => {
    const solutions: Array<{symptom: string, image: string, instructions: string}> = [];
    const acupressureMap: Record<string, {image: string, instructions: string}> = {
      "Cramps": { image: acupressureCramps, instructions: "Apply firm pressure to the LI4 point (between thumb and index finger) for 2-3 minutes." },
      "Headache": { image: acupressureHeadache, instructions: "Press the points on your fingertips and base of thumb for 1-2 minutes each." },
      "Back pain": { image: acupressureBackpain, instructions: "Massage the points on the back of your hand between the knuckles for 2 minutes." },
      "Nausea": { image: acupressureNausea, instructions: "Press the P6 point on your inner wrist for 2-3 minutes." },
      "Bloating": { image: acupressureBloating, instructions: "Gently massage the points on your palm center and base of fingers for 2 minutes." },
      "Fatigue": { image: acupressureFatigue, instructions: "Press the points on your fingertips and palm center for 1-2 minutes." }
    };
    symptoms.forEach(symptom => {
      if (acupressureMap[symptom]) solutions.push({ symptom, ...acupressureMap[symptom] });
    });
    if (painLevel >= 3 && !symptoms.includes("Cramps")) {
      solutions.push({ symptom: "Pain Relief", image: acupressureCramps, instructions: "Apply pressure to the LI4 point for general pain relief. Hold for 2-3 minutes on each hand." });
    }
    return solutions;
  };

  const toggleSymptom = (symptom: string) => {
    setTodaySymptoms(prev => prev.includes(symptom) ? prev.filter(s => s !== symptom) : [...prev, symptom]);
  };

  const commonSymptoms = ["Cramps", "Bloating", "Headache", "Fatigue", "Breast tenderness", "Mood swings", "Acne", "Back pain", "Nausea", "Food cravings"];
  const moods = ["Great", "Good", "Okay", "Low", "Irritable", "Anxious"];
  const flowLevels = ["None", "Light", "Medium", "Heavy"];

  const { phase, dayInCycle, nextPeriod } = calculateCycleInfo;
  const phaseInfo = getPhaseInfo(phase);

  // Load symptom data for selected date
  const selectedDateLog = cycleData.symptoms.find(s => s.date === toDateStr(selectedDate));

  // Check if selected date is a period date
  const isSelectedDatePeriod = cycleData.periodDates.includes(toDateStr(selectedDate));

  const daysUntilNextPeriod = nextPeriod ? Math.ceil((nextPeriod.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : null;

  return (
    <div className="min-h-screen bg-gradient-wellness">
      <div className="container mx-auto px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <Link to="/">
            <Button variant="ghost">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">Cycle Tracker</h1>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Acupressure Solutions */}
            {showAcupressure && acupressureSolutions.length > 0 && (
              <Card className="bg-gradient-card shadow-gentle border-primary/30 border-2">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-primary">
                      <Heart className="h-5 w-5" />
                      Acupressure Relief
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => setShowAcupressure(false)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-6">
                    {acupressureSolutions.map((solution, index) => (
                      <div key={index} className="bg-muted/50 p-4 rounded-lg space-y-3">
                        <h4 className="font-semibold text-primary">Relief for: {solution.symptom}</h4>
                        <img src={solution.image} alt={`Acupressure for ${solution.symptom}`} className="w-full max-w-md mx-auto rounded-lg shadow-md" />
                        <p className="text-sm leading-relaxed">{solution.instructions}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Current Cycle Phase */}
            <Card className="bg-gradient-card shadow-gentle border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {phaseInfo.icon}
                  Current Cycle Phase
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge className={phaseInfo.color}>
                      {phase.charAt(0).toUpperCase() + phase.slice(1)} Phase
                    </Badge>
                    {dayInCycle > 0 && (
                      <span className="text-sm text-muted-foreground">Day {dayInCycle} of {cycleData.cycleLength}</span>
                    )}
                  </div>

                  {/* Cycle progress bar */}
                  {dayInCycle > 0 && (
                    <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-500"
                        style={{ 
                          width: `${(dayInCycle / cycleData.cycleLength) * 100}%`,
                          background: phase === 'menstrual' ? '#ef4444' : phase === 'follicular' ? '#22c55e' : phase === 'ovulation' ? '#eab308' : '#a855f7'
                        }}
                      />
                    </div>
                  )}

                  <p className="text-sm">{phaseInfo.description}</p>

                  <div className="bg-primary-soft/20 p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Phase tips:</h4>
                    <ul className="space-y-1">
                      {phaseInfo.tips.map((tip, index) => (
                        <li key={index} className="text-sm flex items-center gap-2">
                          <div className="w-1 h-1 bg-primary rounded-full" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {nextPeriod && daysUntilNextPeriod !== null && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div className="p-3 bg-red-50 dark:bg-red-900/20 rounded-lg text-center">
                        <div className="text-xl font-bold text-red-600">{daysUntilNextPeriod}</div>
                        <div className="text-xs text-muted-foreground">Days until next period</div>
                      </div>
                      <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg text-center">
                        <div className="text-sm font-semibold text-blue-600">{nextPeriod.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                        <div className="text-xs text-muted-foreground">Expected date</div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Daily Logging */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" />
                  Log Data for {selectedDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {selectedDateLog && (
                  <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-lg flex items-center gap-2 text-sm text-green-700 dark:text-green-400">
                    <CheckCircle className="h-4 w-4" />
                    Data already logged for this date. Saving will update it.
                  </div>
                )}

                <div>
                  <h4 className="font-medium mb-3">Symptoms</h4>
                  <div className="grid grid-cols-2 gap-2">
                    {commonSymptoms.map(symptom => (
                      <Button key={symptom} variant={todaySymptoms.includes(symptom) ? "soft" : "outline"} size="sm" onClick={() => toggleSymptom(symptom)}>
                        {symptom}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Mood</h4>
                  <div className="flex flex-wrap gap-2">
                    {moods.map(mood => (
                      <Button key={mood} variant={todayMood === mood ? "soft" : "outline"} size="sm" onClick={() => setTodayMood(mood)}>
                        {mood}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Flow Level</h4>
                  <div className="flex gap-2">
                    {flowLevels.map(flow => (
                      <Button key={flow} variant={todayFlow === flow ? "soft" : "outline"} size="sm" onClick={() => setTodayFlow(flow)}>
                        {flow}
                      </Button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-3">Pain Level (0-5)</h4>
                  <div className="flex gap-2">
                    {[0, 1, 2, 3, 4, 5].map(level => (
                      <Button key={level} variant={todayPain === level ? "soft" : "outline"} size="sm" onClick={() => setTodayPain(level)}>
                        {level}
                      </Button>
                    ))}
                  </div>
                </div>

                <Button onClick={addSymptomLog} variant="hero" className="w-full" disabled={!todaySymptoms.length && !todayMood && !todayFlow && !todayPain}>
                  Save Data
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Cycle Calendar */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-primary" />
                  Cycle Calendar
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground mb-3">Tap a date to select it. Use the button below to mark/unmark period days.</p>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  className="rounded-md border pointer-events-auto"
                  modifiers={{
                    period: calendarModifiers.period,
                    predicted: calendarModifiers.predicted,
                    ovulation: calendarModifiers.ovulation,
                    fertile: calendarModifiers.fertile,
                  }}
                  modifiersStyles={{
                    period: { backgroundColor: 'hsl(0, 80%, 60%)', color: 'white', borderRadius: '50%' },
                    predicted: { backgroundColor: 'hsl(0, 70%, 85%)', color: 'hsl(0, 60%, 30%)', borderRadius: '50%' },
                    ovulation: { backgroundColor: 'hsl(45, 90%, 55%)', color: 'white', borderRadius: '50%' },
                    fertile: { backgroundColor: 'hsl(120, 50%, 85%)', color: 'hsl(120, 50%, 25%)', borderRadius: '50%' },
                  }}
                />
                <div className="mt-3 space-y-2">
                  <Button
                    variant={isSelectedDatePeriod ? "destructive" : "hero"}
                    size="sm"
                    className="w-full"
                    onClick={() => markPeriodDate(selectedDate)}
                  >
                    <Droplets className="h-4 w-4 mr-2" />
                    {isSelectedDatePeriod ? "Unmark Period Day" : "Mark as Period Day"}
                  </Button>
                </div>
                {/* Legend */}
                <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'hsl(0, 80%, 60%)' }} />
                    <span>Period</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'hsl(0, 70%, 85%)' }} />
                    <span>Predicted</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'hsl(45, 90%, 55%)' }} />
                    <span>Ovulation</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: 'hsl(120, 50%, 85%)' }} />
                    <span>Fertile</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Cycle Overview */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle>Cycle Overview</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-primary">{cycleData.cycleLength}</div>
                    <div className="text-xs text-muted-foreground">Cycle Length</div>
                  </div>
                  <div className="text-center p-3 bg-muted/50 rounded-lg">
                    <div className="text-2xl font-bold text-primary">{cycleData.periodLength}</div>
                    <div className="text-xs text-muted-foreground">Period Length</div>
                  </div>
                </div>
                
                {cycleData.lastPeriodStart && (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between py-1.5 border-b border-border/50">
                      <span className="text-muted-foreground">Last period</span>
                      <span className="font-medium">{new Date(cycleData.lastPeriodStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                    </div>
                    <div className="flex justify-between py-1.5 border-b border-border/50">
                      <span className="text-muted-foreground">Period days logged</span>
                      <span className="font-medium">{cycleData.periodDates.length}</span>
                    </div>
                    {nextPeriod && (
                      <div className="flex justify-between py-1.5">
                        <span className="text-muted-foreground">Next period</span>
                        <span className="font-medium text-red-600">{nextPeriod.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                      </div>
                    )}
                  </div>
                )}

                {!cycleData.lastPeriodStart && (
                  <p className="text-xs text-muted-foreground text-center">Mark period days on the calendar to get started</p>
                )}

                {/* Cycle length adjuster */}
                <div className="pt-2 border-t border-border/50">
                  <label className="text-xs text-muted-foreground mb-1 block">Adjust cycle length</label>
                  <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setCycleData(prev => ({ ...prev, cycleLength: Math.max(21, prev.cycleLength - 1) }))}>-</Button>
                    <span className="flex-1 text-center font-medium">{cycleData.cycleLength} days</span>
                    <Button variant="outline" size="sm" onClick={() => setCycleData(prev => ({ ...prev, cycleLength: Math.min(40, prev.cycleLength + 1) }))}>+</Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Recent Logs */}
            <Card className="bg-gradient-card shadow-card border-border/50">
              <CardHeader>
                <CardTitle>Recent Logs</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {cycleData.symptoms.slice(-5).reverse().map((log, index) => (
                    <div key={index} className="p-3 bg-muted rounded-lg">
                      <div className="text-sm font-medium">{new Date(log.date + 'T00:00:00').toLocaleDateString()}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {log.symptoms.length > 0 && `${log.symptoms.join(", ")}`}
                        {log.mood && ` • ${log.mood}`}
                        {log.flow && log.flow !== 'None' && ` • Flow: ${log.flow}`}
                      </div>
                    </div>
                  ))}
                  {cycleData.symptoms.length === 0 && (
                    <p className="text-sm text-muted-foreground text-center py-4">No logs yet</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CycleTracker;

'use client'

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { listSchedules, getSchedule, getScheduleLogs, pauseSchedule, resumeSchedule, triggerScheduleNow, cronToHuman, useScheduler } from '@/lib/scheduler'
import type { Schedule, ExecutionLog } from '@/lib/scheduler'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { FiBook, FiCalendar, FiCheckCircle, FiClock, FiMenu, FiX, FiChevronLeft, FiChevronRight, FiRefreshCw, FiSettings, FiTarget, FiTrendingUp, FiAlertTriangle, FiPlay, FiPause, FiZap, FiStar, FiCoffee, FiSun, FiPlus, FiTrash2, FiAward, FiBarChart2, FiHome, FiList, FiActivity } from 'react-icons/fi'
import { HiOutlineAcademicCap, HiOutlineLightBulb, HiOutlineSparkles, HiOutlineBell } from 'react-icons/hi'
import { BiBookOpen, BiBrain } from 'react-icons/bi'

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const STUDY_PLANNER_AGENT_ID = '699a9dcc67b05aafe128484d'
const DAILY_COACH_AGENT_ID = '699a9dccdd556abc9a926da9'
const SCHEDULE_ID = '699a9dd4399dfadeac3821f1'

const SUBJECT_COLORS = [
  'bg-[hsl(262,83%,58%)]',
  'bg-[hsl(280,70%,50%)]',
  'bg-[hsl(250,65%,55%)]',
  'bg-[hsl(290,60%,55%)]',
  'bg-[hsl(240,55%,60%)]',
  'bg-[hsl(320,60%,50%)]',
  'bg-[hsl(200,70%,50%)]',
  'bg-[hsl(170,60%,45%)]',
]

const SUBJECT_TEXT_COLORS = [
  'text-[hsl(262,83%,58%)]',
  'text-[hsl(280,70%,50%)]',
  'text-[hsl(250,65%,55%)]',
  'text-[hsl(290,60%,55%)]',
  'text-[hsl(240,55%,60%)]',
  'text-[hsl(320,60%,50%)]',
  'text-[hsl(200,70%,50%)]',
  'text-[hsl(170,60%,45%)]',
]

const SUBJECT_BG_LIGHT = [
  'bg-[hsl(262,83%,95%)]',
  'bg-[hsl(280,70%,95%)]',
  'bg-[hsl(250,65%,95%)]',
  'bg-[hsl(290,60%,95%)]',
  'bg-[hsl(240,55%,95%)]',
  'bg-[hsl(320,60%,95%)]',
  'bg-[hsl(200,70%,95%)]',
  'bg-[hsl(170,60%,95%)]',
]

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------
interface StudentProfile {
  name: string
  subjects: string[]
  examDate: string
  dailyHours: number
  weakSubjects: string[]
}

interface StudyBlock {
  subject: string
  topic: string
  startTime: string
  endTime: string
  duration: number
  isWeakSubject: boolean
  breakAfter: boolean
}

interface WeeklyPlanDay {
  day: string
  date: string
  blocks: StudyBlock[]
}

interface DailyTask {
  id: string
  subject: string
  topic: string
  duration: number
  completed: boolean
  breakRecommendation: string
}

interface SubjectProgress {
  subject: string
  progress: number
  hoursCompleted: number
  hoursRemaining: number
  isWeak: boolean
}

interface StudyPlan {
  weeklyPlan: WeeklyPlanDay[]
  dailyTasks: DailyTask[]
  overallProgress: number
  subjectProgress: SubjectProgress[]
  improvementSuggestions: string[]
  behindSchedule: boolean
  catchUpRecommendations: string[]
  totalStudyDays: number
  examCountdown: number
  dailyHoursRecommended: number
}

interface CoachBriefing {
  motivationalTip: string
  revisionReminders: string[]
  behindScheduleAlert: { isBehind: boolean; message: string; extraHoursNeeded: number }
  breakRecommendations: string[]
  dailySummary: string
  prioritySubjects: string[]
  studyTechnique: string
  encouragement: string
}

type ViewType = 'onboarding' | 'dashboard' | 'weekly' | 'tasks' | 'progress' | 'settings'

// ---------------------------------------------------------------------------
// Sample Data
// ---------------------------------------------------------------------------
const SAMPLE_PROFILE: StudentProfile = {
  name: 'Alex Thompson',
  subjects: ['Mathematics', 'Physics', 'Chemistry', 'English Literature', 'Computer Science'],
  examDate: '2026-05-15',
  dailyHours: 6,
  weakSubjects: ['Physics', 'Chemistry'],
}

const SAMPLE_PLAN: StudyPlan = {
  weeklyPlan: [
    { day: 'Monday', date: '2026-02-23', blocks: [
      { subject: 'Mathematics', topic: 'Calculus - Integration', startTime: '09:00', endTime: '10:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Physics', topic: 'Electromagnetism', startTime: '11:00', endTime: '12:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'Chemistry', topic: 'Organic Chemistry', startTime: '14:00', endTime: '15:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'English Literature', topic: 'Shakespeare Analysis', startTime: '16:00', endTime: '17:00', duration: 60, isWeakSubject: false, breakAfter: false },
    ]},
    { day: 'Tuesday', date: '2026-02-24', blocks: [
      { subject: 'Computer Science', topic: 'Data Structures', startTime: '09:00', endTime: '10:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Physics', topic: 'Thermodynamics', startTime: '11:00', endTime: '12:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'Mathematics', topic: 'Linear Algebra', startTime: '14:00', endTime: '15:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Chemistry', topic: 'Chemical Bonding', startTime: '16:00', endTime: '17:00', duration: 60, isWeakSubject: true, breakAfter: false },
    ]},
    { day: 'Wednesday', date: '2026-02-25', blocks: [
      { subject: 'Physics', topic: 'Wave Optics', startTime: '09:00', endTime: '10:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'English Literature', topic: 'Poetry Analysis', startTime: '11:00', endTime: '12:00', duration: 60, isWeakSubject: false, breakAfter: true },
      { subject: 'Mathematics', topic: 'Probability', startTime: '13:00', endTime: '14:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Computer Science', topic: 'Algorithms', startTime: '15:00', endTime: '16:30', duration: 90, isWeakSubject: false, breakAfter: false },
    ]},
    { day: 'Thursday', date: '2026-02-26', blocks: [
      { subject: 'Chemistry', topic: 'Thermochemistry', startTime: '09:00', endTime: '10:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'Mathematics', topic: 'Differential Equations', startTime: '11:00', endTime: '12:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Physics', topic: 'Mechanics Review', startTime: '14:00', endTime: '15:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'English Literature', topic: 'Essay Writing', startTime: '16:00', endTime: '17:00', duration: 60, isWeakSubject: false, breakAfter: false },
    ]},
    { day: 'Friday', date: '2026-02-27', blocks: [
      { subject: 'Computer Science', topic: 'Database Systems', startTime: '09:00', endTime: '10:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Chemistry', topic: 'Electrochemistry', startTime: '11:00', endTime: '12:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'Mathematics', topic: 'Trigonometry', startTime: '14:00', endTime: '15:00', duration: 60, isWeakSubject: false, breakAfter: true },
      { subject: 'Physics', topic: 'Nuclear Physics', startTime: '15:30', endTime: '17:00', duration: 90, isWeakSubject: true, breakAfter: false },
    ]},
    { day: 'Saturday', date: '2026-02-28', blocks: [
      { subject: 'Mathematics', topic: 'Practice Problems', startTime: '10:00', endTime: '11:30', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Physics', topic: 'Problem Solving', startTime: '12:00', endTime: '13:30', duration: 90, isWeakSubject: true, breakAfter: true },
      { subject: 'Chemistry', topic: 'Lab Review', startTime: '14:30', endTime: '16:00', duration: 90, isWeakSubject: true, breakAfter: false },
    ]},
    { day: 'Sunday', date: '2026-03-01', blocks: [
      { subject: 'English Literature', topic: 'Revision', startTime: '10:00', endTime: '11:00', duration: 60, isWeakSubject: false, breakAfter: true },
      { subject: 'Computer Science', topic: 'Project Work', startTime: '11:30', endTime: '13:00', duration: 90, isWeakSubject: false, breakAfter: true },
      { subject: 'Physics', topic: 'Weak Area Review', startTime: '14:00', endTime: '15:30', duration: 90, isWeakSubject: true, breakAfter: false },
    ]},
  ],
  dailyTasks: [
    { id: 't1', subject: 'Mathematics', topic: 'Calculus - Integration', duration: 90, completed: false, breakRecommendation: 'Take a 15-min walk after this session' },
    { id: 't2', subject: 'Physics', topic: 'Electromagnetism', duration: 90, completed: false, breakRecommendation: 'Stretch and hydrate for 10 minutes' },
    { id: 't3', subject: 'Chemistry', topic: 'Organic Chemistry', duration: 90, completed: false, breakRecommendation: 'Listen to music for 15 minutes' },
    { id: 't4', subject: 'English Literature', topic: 'Shakespeare Analysis', duration: 60, completed: false, breakRecommendation: 'Light snack break' },
  ],
  overallProgress: 35,
  subjectProgress: [
    { subject: 'Mathematics', progress: 45, hoursCompleted: 24, hoursRemaining: 30, isWeak: false },
    { subject: 'Physics', progress: 22, hoursCompleted: 12, hoursRemaining: 42, isWeak: true },
    { subject: 'Chemistry', progress: 28, hoursCompleted: 15, hoursRemaining: 38, isWeak: true },
    { subject: 'English Literature', progress: 55, hoursCompleted: 18, hoursRemaining: 15, isWeak: false },
    { subject: 'Computer Science', progress: 40, hoursCompleted: 20, hoursRemaining: 30, isWeak: false },
  ],
  improvementSuggestions: [
    'Focus more on Physics - allocate extra 30 minutes daily',
    'Use spaced repetition for Chemistry formulas',
    'Review Mathematics practice problems every evening',
    'Start mock tests for English Literature next week',
  ],
  behindSchedule: true,
  catchUpRecommendations: [
    'Add 1 extra hour of Physics on weekends',
    'Use Pomodoro technique for Chemistry sessions',
    'Combine review with practice problems for efficiency',
  ],
  totalStudyDays: 82,
  examCountdown: 82,
  dailyHoursRecommended: 6,
}

const SAMPLE_BRIEFING: CoachBriefing = {
  motivationalTip: 'Remember, consistency beats intensity. Showing up every day, even for short sessions, builds stronger neural pathways than cramming.',
  revisionReminders: [
    'Review Calculus integration techniques from yesterday',
    'Revisit Physics electromagnetism formulas',
    'Quick flashcard session for Chemistry nomenclature',
  ],
  behindScheduleAlert: { isBehind: true, message: 'You are 2 days behind on Physics. Consider adding an extra study block this weekend.', extraHoursNeeded: 3 },
  breakRecommendations: [
    'Take a 15-minute walk after every 90-minute session',
    'Practice deep breathing between subject switches',
    'Stay hydrated - keep water at your desk',
  ],
  dailySummary: 'Today you have 4 study sessions planned across Mathematics, Physics, Chemistry, and English Literature. Your focus should be on Physics weak areas.',
  prioritySubjects: ['Physics', 'Chemistry'],
  studyTechnique: 'Active Recall - After reading a topic, close your book and write down everything you remember. This strengthens memory retention by 40%.',
  encouragement: 'You have completed 35% of your study plan with 82 days remaining. You are building great momentum!',
}

// ---------------------------------------------------------------------------
// Helper: Subject color index
// ---------------------------------------------------------------------------
function getSubjectColorIndex(subject: string, subjects: string[]): number {
  const idx = subjects.indexOf(subject)
  return idx >= 0 ? idx % SUBJECT_COLORS.length : 0
}

// ---------------------------------------------------------------------------
// Markdown renderer
// ---------------------------------------------------------------------------
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ---------------------------------------------------------------------------
// ErrorBoundary
// ---------------------------------------------------------------------------
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ---------------------------------------------------------------------------
// Onboarding Screen
// ---------------------------------------------------------------------------
function OnboardingScreen({
  profile,
  setProfile,
  onGenerate,
  isLoading,
  errorMsg,
}: {
  profile: StudentProfile
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile>>
  onGenerate: () => void
  isLoading: boolean
  errorMsg: string
}) {
  const [subjectInput, setSubjectInput] = useState('')
  const [weakSubjectInput, setWeakSubjectInput] = useState('')

  const addSubject = () => {
    const trimmed = subjectInput.trim()
    if (trimmed && !profile.subjects.includes(trimmed)) {
      setProfile(prev => ({ ...prev, subjects: [...prev.subjects, trimmed] }))
      setSubjectInput('')
    }
  }

  const removeSubject = (s: string) => {
    setProfile(prev => ({
      ...prev,
      subjects: prev.subjects.filter(x => x !== s),
      weakSubjects: prev.weakSubjects.filter(x => x !== s),
    }))
  }

  const toggleWeakSubject = (s: string) => {
    setProfile(prev => ({
      ...prev,
      weakSubjects: prev.weakSubjects.includes(s)
        ? prev.weakSubjects.filter(x => x !== s)
        : [...prev.weakSubjects, s],
    }))
  }

  const todayStr = useMemo(() => {
    const d = new Date()
    return d.toISOString().split('T')[0]
  }, [])

  const canGenerate = profile.name.trim() && profile.subjects.length > 0 && profile.examDate && profile.dailyHours > 0

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-lg shadow-lg border border-border">
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-3 w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
            <HiOutlineAcademicCap className="w-7 h-7 text-primary" />
          </div>
          <CardTitle className="text-2xl font-bold">SmartStudy</CardTitle>
          <CardDescription className="text-muted-foreground">AI-Powered Study Planner</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="name">Your Name</Label>
            <Input id="name" placeholder="Enter your name" value={profile.name} onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))} />
          </div>

          <div className="space-y-2">
            <Label>Subjects</Label>
            <div className="flex gap-2">
              <Input placeholder="Type a subject and press Enter" value={subjectInput} onChange={(e) => setSubjectInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSubject() } }} />
              <Button variant="outline" size="sm" onClick={addSubject} className="shrink-0"><FiPlus className="w-4 h-4" /></Button>
            </div>
            {profile.subjects.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-2">
                {profile.subjects.map(s => (
                  <Badge key={s} variant="secondary" className="gap-1 pl-3 pr-1 py-1">
                    {s}
                    <button onClick={() => removeSubject(s)} className="ml-1 hover:bg-muted rounded-full p-0.5"><FiX className="w-3 h-3" /></button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="examDate">Exam Date</Label>
            <Input id="examDate" type="date" min={todayStr} value={profile.examDate} onChange={(e) => setProfile(prev => ({ ...prev, examDate: e.target.value }))} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="hours">Daily Study Hours</Label>
            <Input id="hours" type="number" min={1} max={16} value={profile.dailyHours} onChange={(e) => setProfile(prev => ({ ...prev, dailyHours: Math.max(1, Math.min(16, parseInt(e.target.value) || 1)) }))} />
          </div>

          {profile.subjects.length > 0 && (
            <div className="space-y-2">
              <Label>Weak Subjects (optional)</Label>
              <p className="text-xs text-muted-foreground">Click to mark subjects you find challenging</p>
              <div className="flex flex-wrap gap-2">
                {profile.subjects.map(s => (
                  <Badge key={s} variant={profile.weakSubjects.includes(s) ? 'default' : 'outline'} className={cn('cursor-pointer transition-colors', profile.weakSubjects.includes(s) ? 'bg-accent text-accent-foreground' : '')} onClick={() => toggleWeakSubject(s)}>
                    {profile.weakSubjects.includes(s) && <FiAlertTriangle className="w-3 h-3 mr-1" />}
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-start gap-2">
              <FiAlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button className="w-full" size="lg" disabled={!canGenerate || isLoading} onClick={onGenerate}>
            {isLoading ? (
              <><FiRefreshCw className="w-4 h-4 mr-2 animate-spin" /> Generating Study Plan...</>
            ) : (
              <><HiOutlineSparkles className="w-4 h-4 mr-2" /> Generate Study Plan</>
            )}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Sidebar Navigation
// ---------------------------------------------------------------------------
function Sidebar({
  currentView,
  setCurrentView,
  collapsed,
  setCollapsed,
  studentName,
}: {
  currentView: ViewType
  setCurrentView: (v: ViewType) => void
  collapsed: boolean
  setCollapsed: (v: boolean) => void
  studentName: string
}) {
  const navItems: { view: ViewType; label: string; icon: React.ReactNode }[] = [
    { view: 'dashboard', label: 'Dashboard', icon: <FiHome className="w-5 h-5" /> },
    { view: 'weekly', label: 'Weekly Plan', icon: <FiCalendar className="w-5 h-5" /> },
    { view: 'tasks', label: 'Daily Tasks', icon: <FiList className="w-5 h-5" /> },
    { view: 'progress', label: 'Progress', icon: <FiBarChart2 className="w-5 h-5" /> },
    { view: 'settings', label: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
  ]

  return (
    <div className={cn('h-screen bg-card border-r border-border flex flex-col transition-all duration-300 shrink-0', collapsed ? 'w-16' : 'w-60')}>
      <div className="p-4 flex items-center gap-3 border-b border-border">
        {!collapsed && (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <HiOutlineAcademicCap className="w-5 h-5 text-primary" />
            </div>
            <span className="font-bold text-sm truncate">SmartStudy</span>
          </div>
        )}
        <button onClick={() => setCollapsed(!collapsed)} className="p-1.5 rounded-lg hover:bg-muted transition-colors shrink-0">
          {collapsed ? <FiMenu className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
        </button>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map(item => (
          <TooltipProvider key={item.view}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button onClick={() => setCurrentView(item.view)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors', currentView === item.view ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground', collapsed && 'justify-center px-0')}>
                  {item.icon}
                  {!collapsed && <span>{item.label}</span>}
                </button>
              </TooltipTrigger>
              {collapsed && <TooltipContent side="right"><p>{item.label}</p></TooltipContent>}
            </Tooltip>
          </TooltipProvider>
        ))}
      </nav>
      {!collapsed && (
        <div className="p-4 border-t border-border">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary font-semibold text-xs">
              {studentName ? studentName.charAt(0).toUpperCase() : 'S'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{studentName || 'Student'}</p>
              <p className="text-xs text-muted-foreground">Student</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Mobile Bottom Nav
// ---------------------------------------------------------------------------
function MobileNav({ currentView, setCurrentView }: { currentView: ViewType; setCurrentView: (v: ViewType) => void }) {
  const items: { view: ViewType; label: string; icon: React.ReactNode }[] = [
    { view: 'dashboard', label: 'Home', icon: <FiHome className="w-5 h-5" /> },
    { view: 'weekly', label: 'Plan', icon: <FiCalendar className="w-5 h-5" /> },
    { view: 'tasks', label: 'Tasks', icon: <FiList className="w-5 h-5" /> },
    { view: 'progress', label: 'Progress', icon: <FiBarChart2 className="w-5 h-5" /> },
    { view: 'settings', label: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
  ]
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border flex md:hidden z-50">
      {items.map(item => (
        <button key={item.view} onClick={() => setCurrentView(item.view)} className={cn('flex-1 flex flex-col items-center py-2 gap-0.5 text-xs transition-colors', currentView === item.view ? 'text-primary' : 'text-muted-foreground')}>
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Dashboard Screen
// ---------------------------------------------------------------------------
function DashboardScreen({
  studyPlan,
  dailyTasks,
  setDailyTasks,
  coachBriefing,
  coachLoading,
  onGetBriefing,
  onNavigate,
  studentName,
  subjects,
  activeAgentId,
}: {
  studyPlan: StudyPlan | null
  dailyTasks: DailyTask[]
  setDailyTasks: React.Dispatch<React.SetStateAction<DailyTask[]>>
  coachBriefing: CoachBriefing | null
  coachLoading: boolean
  onGetBriefing: () => void
  onNavigate: (v: ViewType) => void
  studentName: string
  subjects: string[]
  activeAgentId: string | null
}) {
  const completedCount = dailyTasks.filter(t => t.completed).length
  const totalCount = dailyTasks.length
  const todayHours = dailyTasks.reduce((acc, t) => acc + t.duration, 0) / 60

  const toggleTask = (id: string) => {
    setDailyTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Welcome back, {studentName}</h1>
          <p className="text-muted-foreground text-sm">Here is your study overview for today</p>
        </div>
        <div className="flex items-center gap-3">
          {(studyPlan?.examCountdown ?? 0) > 0 && (
            <Badge variant="outline" className="gap-1.5 py-1 px-3 border-primary/30 text-primary">
              <FiCalendar className="w-3.5 h-3.5" />
              {studyPlan?.examCountdown} days to exam
            </Badge>
          )}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Exam Countdown</span>
              <FiCalendar className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold">{studyPlan?.examCountdown ?? 0}</p>
            <p className="text-xs text-muted-foreground">days remaining</p>
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Overall Progress</span>
              <FiTrendingUp className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold">{studyPlan?.overallProgress ?? 0}%</p>
            <Progress value={studyPlan?.overallProgress ?? 0} className="h-1.5 mt-1" />
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Today&apos;s Hours</span>
              <FiClock className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold">{todayHours.toFixed(1)}</p>
            <p className="text-xs text-muted-foreground">hours planned</p>
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Subjects</span>
              <FiBook className="w-4 h-4 text-primary" />
            </div>
            <p className="text-2xl font-bold">{subjects.length}</p>
            <p className="text-xs text-muted-foreground">in your plan</p>
          </CardContent>
        </Card>
      </div>

      {/* Behind Schedule Alert */}
      {studyPlan?.behindSchedule && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
          <FiAlertTriangle className="w-5 h-5 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-destructive">Behind Schedule</p>
            <p className="text-xs text-destructive/80 mt-1">You need to catch up. Check the Progress tab for recommendations.</p>
          </div>
        </div>
      )}

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Today's Tasks */}
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <FiCheckCircle className="w-4 h-4 text-primary" />
                Today&apos;s Tasks
              </CardTitle>
              <Badge variant="secondary" className="text-xs">{completedCount}/{totalCount}</Badge>
            </div>
          </CardHeader>
          <CardContent className="pb-3">
            <ScrollArea className="max-h-[320px]">
              {dailyTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No tasks for today</p>
              ) : (
                <div className="space-y-2">
                  {dailyTasks.map(task => {
                    const colorIdx = getSubjectColorIndex(task.subject, subjects)
                    return (
                      <div key={task.id} className={cn('flex items-center gap-3 p-3 rounded-lg border border-border transition-colors', task.completed ? 'bg-muted/50 opacity-60' : 'bg-card')}>
                        <Checkbox checked={task.completed} onCheckedChange={() => toggleTask(task.id)} />
                        <div className={cn('w-1 h-8 rounded-full shrink-0', SUBJECT_COLORS[colorIdx])} />
                        <div className="flex-1 min-w-0">
                          <p className={cn('text-sm font-medium', task.completed && 'line-through')}>{task.topic}</p>
                          <p className="text-xs text-muted-foreground">{task.subject} - {task.duration} min</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </CardContent>
          <CardFooter className="pt-0">
            <Button variant="outline" size="sm" className="w-full" onClick={() => onNavigate('tasks')}>
              <FiList className="w-3.5 h-3.5 mr-2" /> View All Tasks
            </Button>
          </CardFooter>
        </Card>

        {/* Daily Coach Briefing */}
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base flex items-center gap-2">
                <HiOutlineLightBulb className="w-4 h-4 text-primary" />
                Today&apos;s Briefing
              </CardTitle>
              <Button variant="ghost" size="sm" onClick={onGetBriefing} disabled={coachLoading}>
                {coachLoading ? <FiRefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FiRefreshCw className="w-3.5 h-3.5" />}
              </Button>
            </div>
            {activeAgentId === DAILY_COACH_AGENT_ID && (
              <p className="text-xs text-primary flex items-center gap-1"><FiActivity className="w-3 h-3 animate-pulse" /> Daily Coach is generating...</p>
            )}
          </CardHeader>
          <CardContent>
            {coachLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : coachBriefing ? (
              <ScrollArea className="max-h-[320px]">
                <div className="space-y-4">
                  {coachBriefing.motivationalTip && (
                    <div className="p-3 rounded-lg bg-primary/5 border border-primary/10">
                      <div className="flex items-center gap-2 mb-1.5">
                        <FiStar className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs font-semibold uppercase tracking-wide text-primary">Tip of the Day</span>
                      </div>
                      <p className="text-sm">{coachBriefing.motivationalTip}</p>
                    </div>
                  )}
                  {coachBriefing.dailySummary && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wide">Daily Summary</p>
                      <p className="text-sm">{coachBriefing.dailySummary}</p>
                    </div>
                  )}
                  {coachBriefing.behindScheduleAlert?.isBehind && (
                    <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                      <div className="flex items-center gap-2 mb-1">
                        <FiAlertTriangle className="w-3.5 h-3.5 text-destructive" />
                        <span className="text-xs font-semibold text-destructive">Behind Schedule Alert</span>
                      </div>
                      <p className="text-sm text-destructive/90">{coachBriefing.behindScheduleAlert.message}</p>
                      {(coachBriefing.behindScheduleAlert.extraHoursNeeded ?? 0) > 0 && (
                        <p className="text-xs text-destructive/70 mt-1">Extra hours needed: {coachBriefing.behindScheduleAlert.extraHoursNeeded}h</p>
                      )}
                    </div>
                  )}
                  {coachBriefing.studyTechnique && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1 uppercase tracking-wide">Study Technique</p>
                      <p className="text-sm">{coachBriefing.studyTechnique}</p>
                    </div>
                  )}
                  {(coachBriefing.prioritySubjects?.length ?? 0) > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">Priority Subjects</p>
                      <div className="flex flex-wrap gap-1.5">
                        {coachBriefing.prioritySubjects.map((s, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">{s}</Badge>
                        ))}
                      </div>
                    </div>
                  )}
                  {coachBriefing.encouragement && (
                    <div className="p-3 rounded-lg bg-secondary">
                      <p className="text-sm italic">{coachBriefing.encouragement}</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-8">
                <HiOutlineLightBulb className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No briefing yet</p>
                <Button variant="outline" size="sm" className="mt-3" onClick={onGetBriefing}>
                  <FiZap className="w-3.5 h-3.5 mr-2" /> Get Today&apos;s Briefing
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* CTA */}
      <div className="flex gap-3 flex-wrap">
        <Button onClick={() => onNavigate('weekly')} className="gap-2">
          <FiCalendar className="w-4 h-4" /> View Full Plan
        </Button>
        <Button variant="outline" onClick={onGetBriefing} disabled={coachLoading} className="gap-2">
          {coachLoading ? <FiRefreshCw className="w-4 h-4 animate-spin" /> : <FiZap className="w-4 h-4" />}
          Get Today&apos;s Briefing
        </Button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Weekly Plan Screen
// ---------------------------------------------------------------------------
function WeeklyPlanScreen({
  studyPlan,
  subjects,
  onRefresh,
  isLoading,
  activeAgentId,
}: {
  studyPlan: StudyPlan | null
  subjects: string[]
  onRefresh: () => void
  isLoading: boolean
  activeAgentId: string | null
}) {
  const [weekOffset, setWeekOffset] = useState(0)
  const weeklyPlan = Array.isArray(studyPlan?.weeklyPlan) ? studyPlan.weeklyPlan : []

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Weekly Plan</h1>
          <p className="text-muted-foreground text-sm">Your study schedule at a glance</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
            <Button variant="ghost" size="sm" onClick={() => setWeekOffset(prev => prev - 1)} className="h-7 w-7 p-0">
              <FiChevronLeft className="w-4 h-4" />
            </Button>
            <span className="text-sm font-medium px-2">Week {weekOffset === 0 ? 'Current' : weekOffset > 0 ? `+${weekOffset}` : weekOffset}</span>
            <Button variant="ghost" size="sm" onClick={() => setWeekOffset(prev => prev + 1)} className="h-7 w-7 p-0">
              <FiChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={onRefresh} disabled={isLoading} className="gap-2">
            {isLoading ? <FiRefreshCw className="w-3.5 h-3.5 animate-spin" /> : <FiRefreshCw className="w-3.5 h-3.5" />}
            Refresh Plan
          </Button>
        </div>
      </div>

      {activeAgentId === STUDY_PLANNER_AGENT_ID && (
        <div className="p-3 rounded-lg bg-primary/5 border border-primary/10 flex items-center gap-2">
          <FiActivity className="w-4 h-4 text-primary animate-pulse" />
          <p className="text-sm text-primary">Study Planner Agent is generating your updated plan...</p>
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3">
          {daysOfWeek.map(d => (
            <Card key={d} className="shadow-sm">
              <CardHeader className="p-3 pb-2"><Skeleton className="h-4 w-16" /></CardHeader>
              <CardContent className="p-3 pt-0 space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-12 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : weeklyPlan.length === 0 ? (
        <Card className="shadow-md">
          <CardContent className="py-12 text-center">
            <FiCalendar className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-muted-foreground">No weekly plan data available</p>
            <Button variant="outline" size="sm" className="mt-4" onClick={onRefresh}>Generate Plan</Button>
          </CardContent>
        </Card>
      ) : (
        <ScrollArea className="w-full">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-3 min-w-[700px]">
            {daysOfWeek.map(dayName => {
              const dayData = weeklyPlan.find(d => d.day?.toLowerCase() === dayName.toLowerCase())
              const blocks = Array.isArray(dayData?.blocks) ? dayData.blocks : []
              return (
                <Card key={dayName} className="shadow-sm">
                  <CardHeader className="p-3 pb-2">
                    <CardTitle className="text-xs font-semibold uppercase tracking-wide">{dayName}</CardTitle>
                    {dayData?.date && <p className="text-[10px] text-muted-foreground">{dayData.date}</p>}
                  </CardHeader>
                  <CardContent className="p-3 pt-0 space-y-2">
                    {blocks.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-4">Rest Day</p>
                    ) : (
                      blocks.map((block, bi) => {
                        const colorIdx = getSubjectColorIndex(block.subject, subjects)
                        return (
                          <div key={bi} className={cn('p-2 rounded-lg border border-border', SUBJECT_BG_LIGHT[colorIdx])}>
                            <div className="flex items-center gap-1.5 mb-1">
                              <div className={cn('w-2 h-2 rounded-full shrink-0', SUBJECT_COLORS[colorIdx])} />
                              <span className={cn('text-xs font-semibold truncate', SUBJECT_TEXT_COLORS[colorIdx])}>{block.subject}</span>
                            </div>
                            <p className="text-xs text-foreground/80 truncate">{block.topic}</p>
                            <p className="text-[10px] text-muted-foreground mt-1">{block.startTime} - {block.endTime}</p>
                            <div className="flex items-center gap-1 mt-1">
                              {block.isWeakSubject && <Badge variant="destructive" className="text-[9px] px-1 py-0 h-4">Weak</Badge>}
                              {block.breakAfter && (
                                <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 gap-0.5">
                                  <FiCoffee className="w-2.5 h-2.5" /> Break
                                </Badge>
                              )}
                            </div>
                          </div>
                        )
                      })
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </ScrollArea>
      )}

      {/* Subject Legend */}
      {subjects.length > 0 && (
        <Card className="shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Subject Legend</p>
            <div className="flex flex-wrap gap-3">
              {subjects.map((s, i) => (
                <div key={s} className="flex items-center gap-2">
                  <div className={cn('w-3 h-3 rounded-full', SUBJECT_COLORS[i % SUBJECT_COLORS.length])} />
                  <span className="text-xs">{s}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Daily Tasks Screen
// ---------------------------------------------------------------------------
function DailyTasksScreen({
  dailyTasks,
  setDailyTasks,
  subjects,
  coachBriefing,
}: {
  dailyTasks: DailyTask[]
  setDailyTasks: React.Dispatch<React.SetStateAction<DailyTask[]>>
  subjects: string[]
  coachBriefing: CoachBriefing | null
}) {
  const toggleTask = (id: string) => {
    setDailyTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t))
  }

  const completedCount = dailyTasks.filter(t => t.completed).length
  const totalCount = dailyTasks.length
  const allDone = totalCount > 0 && completedCount === totalCount
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  // Group by subject
  const grouped = useMemo(() => {
    const map: Record<string, DailyTask[]> = {}
    dailyTasks.forEach(t => {
      if (!map[t.subject]) map[t.subject] = []
      map[t.subject].push(t)
    })
    return map
  }, [dailyTasks])

  const breakRecs = Array.isArray(coachBriefing?.breakRecommendations) ? coachBriefing.breakRecommendations : []

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Daily Tasks</h1>
          <p className="text-muted-foreground text-sm">Your study checklist for today</p>
        </div>
        <Badge variant="secondary" className="text-sm py-1 px-3 gap-1.5">
          <FiCheckCircle className="w-3.5 h-3.5" />
          {completedCount}/{totalCount} completed
        </Badge>
      </div>

      {/* Progress bar */}
      <Card className="shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Today&apos;s Progress</span>
            <span className="text-sm font-bold text-primary">{progressPct}%</span>
          </div>
          <Progress value={progressPct} className="h-2.5" />
        </CardContent>
      </Card>

      {/* All done celebration */}
      {allDone && (
        <Card className="shadow-md border-primary/30 bg-primary/5">
          <CardContent className="p-6 text-center">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
              <FiAward className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-primary mb-1">All Tasks Completed!</h3>
            <p className="text-sm text-muted-foreground">Outstanding work today! You have completed all your study tasks. Take a well-deserved break.</p>
          </CardContent>
        </Card>
      )}

      {/* Task groups */}
      {totalCount === 0 ? (
        <Card className="shadow-md">
          <CardContent className="py-12 text-center">
            <FiList className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
            <p className="text-muted-foreground">No tasks for today</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {Object.entries(grouped).map(([subject, tasks]) => {
            const colorIdx = getSubjectColorIndex(subject, subjects)
            const subjectComplete = tasks.every(t => t.completed)
            return (
              <Card key={subject} className={cn('shadow-sm', subjectComplete && 'opacity-70')}>
                <CardHeader className="p-4 pb-2">
                  <div className="flex items-center gap-2">
                    <div className={cn('w-3 h-3 rounded-full', SUBJECT_COLORS[colorIdx])} />
                    <CardTitle className="text-sm font-semibold">{subject}</CardTitle>
                    <Badge variant="secondary" className="text-xs ml-auto">{tasks.filter(t => t.completed).length}/{tasks.length}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-2">
                  {tasks.map(task => (
                    <div key={task.id} className={cn('flex items-start gap-3 p-3 rounded-lg border border-border transition-colors', task.completed ? 'bg-muted/50' : 'bg-background hover:bg-muted/30')}>
                      <Checkbox checked={task.completed} onCheckedChange={() => toggleTask(task.id)} className="mt-0.5" />
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-medium', task.completed && 'line-through text-muted-foreground')}>{task.topic}</p>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <FiClock className="w-3 h-3" /> {task.duration} min
                          </span>
                          {task.breakRecommendation && (
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <FiCoffee className="w-3 h-3" /> {task.breakRecommendation}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Break Recommendations */}
      {breakRecs.length > 0 && (
        <Card className="shadow-sm">
          <CardHeader className="p-4 pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <FiCoffee className="w-4 h-4 text-primary" /> Break Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            <ul className="space-y-2">
              {breakRecs.map((r, i) => (
                <li key={i} className="text-sm flex items-start gap-2">
                  <FiSun className="w-3.5 h-3.5 text-muted-foreground mt-0.5 shrink-0" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Progress Screen
// ---------------------------------------------------------------------------
function ProgressScreen({
  studyPlan,
  subjects,
}: {
  studyPlan: StudyPlan | null
  subjects: string[]
}) {
  const subjectProgress = Array.isArray(studyPlan?.subjectProgress) ? studyPlan.subjectProgress : []
  const suggestions = Array.isArray(studyPlan?.improvementSuggestions) ? studyPlan.improvementSuggestions : []
  const catchUp = Array.isArray(studyPlan?.catchUpRecommendations) ? studyPlan.catchUpRecommendations : []
  const totalHoursCompleted = subjectProgress.reduce((a, s) => a + (s.hoursCompleted ?? 0), 0)
  const totalHoursRemaining = subjectProgress.reduce((a, s) => a + (s.hoursRemaining ?? 0), 0)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Progress Dashboard</h1>
        <p className="text-muted-foreground text-sm">Track your study progress across all subjects</p>
      </div>

      {/* Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="shadow-md">
          <CardContent className="p-4 text-center">
            <FiTarget className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold">{studyPlan?.overallProgress ?? 0}%</p>
            <p className="text-xs text-muted-foreground">Overall Progress</p>
            <Progress value={studyPlan?.overallProgress ?? 0} className="h-2 mt-2" />
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardContent className="p-4 text-center">
            <FiCalendar className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold">{studyPlan?.examCountdown ?? 0}</p>
            <p className="text-xs text-muted-foreground">Days Remaining</p>
          </CardContent>
        </Card>
        <Card className="shadow-md">
          <CardContent className="p-4 text-center">
            <FiClock className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold">{totalHoursCompleted.toFixed(0)}h</p>
            <p className="text-xs text-muted-foreground">{totalHoursRemaining.toFixed(0)}h remaining</p>
          </CardContent>
        </Card>
      </div>

      {/* Behind Schedule Alert */}
      {studyPlan?.behindSchedule && (
        <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-3">
          <FiAlertTriangle className="w-5 h-5 text-destructive mt-0.5 shrink-0" />
          <div>
            <p className="text-sm font-semibold text-destructive">Behind Schedule</p>
            <p className="text-xs text-destructive/80 mt-1">Your progress is behind the expected pace. Follow the catch-up recommendations below.</p>
          </div>
        </div>
      )}

      {/* Per-Subject Progress */}
      <Card className="shadow-md">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <FiBarChart2 className="w-4 h-4 text-primary" /> Subject Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {subjectProgress.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">No progress data available</p>
          ) : (
            subjectProgress.map((sp, i) => {
              const colorIdx = getSubjectColorIndex(sp.subject, subjects)
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className={cn('w-3 h-3 rounded-full', SUBJECT_COLORS[colorIdx])} />
                      <span className="text-sm font-medium">{sp.subject}</span>
                      {sp.isWeak && (
                        <Badge variant="destructive" className="text-[10px] px-1.5 py-0 h-4">Weak</Badge>
                      )}
                    </div>
                    <span className="text-sm font-semibold">{sp.progress ?? 0}%</span>
                  </div>
                  <Progress value={sp.progress ?? 0} className="h-2" />
                  <div className="flex justify-between mt-1">
                    <span className="text-[10px] text-muted-foreground">{sp.hoursCompleted ?? 0}h done</span>
                    <span className="text-[10px] text-muted-foreground">{sp.hoursRemaining ?? 0}h left</span>
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* Two Column: Suggestions + Catch-up */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {suggestions.length > 0 && (
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <HiOutlineLightBulb className="w-4 h-4 text-primary" /> Improvement Suggestions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {suggestions.map((s, i) => (
                  <li key={i} className="text-sm flex items-start gap-2 p-2 rounded-lg bg-muted/50">
                    <FiStar className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}

        {catchUp.length > 0 && (
          <Card className="shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <FiTrendingUp className="w-4 h-4 text-destructive" /> Catch-up Recommendations
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2">
                {catchUp.map((c, i) => (
                  <li key={i} className="text-sm flex items-start gap-2 p-2 rounded-lg bg-destructive/5">
                    <FiZap className="w-3.5 h-3.5 text-destructive mt-0.5 shrink-0" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Settings Screen
// ---------------------------------------------------------------------------
function SettingsScreen({
  profile,
  setProfile,
  onSaveProfile,
  onRegenerate,
  isLoading,
  statusMsg,
}: {
  profile: StudentProfile
  setProfile: React.Dispatch<React.SetStateAction<StudentProfile>>
  onSaveProfile: () => void
  onRegenerate: () => void
  isLoading: boolean
  statusMsg: string
}) {
  const [subjectInput, setSubjectInput] = useState('')
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [scheduleLogs, setScheduleLogs] = useState<ExecutionLog[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleError, setScheduleError] = useState('')
  const [scheduleStatus, setScheduleStatus] = useState('')

  const loadSchedule = useCallback(async () => {
    setScheduleLoading(true)
    setScheduleError('')
    try {
      const res = await listSchedules()
      if (res.success && Array.isArray(res.schedules)) {
        const found = res.schedules.find(s => s.id === SCHEDULE_ID)
        if (found) {
          setScheduleData(found)
        } else if (res.schedules.length > 0) {
          setScheduleData(res.schedules[0])
        }
      }
      const logsRes = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (logsRes.success && Array.isArray(logsRes.executions)) {
        setScheduleLogs(logsRes.executions)
      }
    } catch (err) {
      setScheduleError('Failed to load schedule data')
    }
    setScheduleLoading(false)
  }, [])

  useEffect(() => {
    loadSchedule()
  }, [loadSchedule])

  const handleToggleSchedule = async () => {
    if (!scheduleData) return
    setScheduleLoading(true)
    setScheduleStatus('')
    try {
      if (scheduleData.is_active) {
        const res = await pauseSchedule(scheduleData.id)
        if (res.success) {
          setScheduleStatus('Schedule paused successfully')
        } else {
          setScheduleStatus('Failed to pause schedule')
        }
      } else {
        const res = await resumeSchedule(scheduleData.id)
        if (res.success) {
          setScheduleStatus('Schedule resumed successfully')
        } else {
          setScheduleStatus('Failed to resume schedule')
        }
      }
      await loadSchedule()
    } catch {
      setScheduleStatus('Error toggling schedule')
    }
    setScheduleLoading(false)
  }

  const handleTriggerNow = async () => {
    if (!scheduleData) return
    setScheduleLoading(true)
    setScheduleStatus('')
    const res = await triggerScheduleNow(scheduleData.id)
    if (res.success) {
      setScheduleStatus('Schedule triggered manually')
    } else {
      setScheduleStatus('Failed to trigger schedule')
    }
    setScheduleLoading(false)
  }

  const addSubject = () => {
    const trimmed = subjectInput.trim()
    if (trimmed && !profile.subjects.includes(trimmed)) {
      setProfile(prev => ({ ...prev, subjects: [...prev.subjects, trimmed] }))
      setSubjectInput('')
    }
  }

  const removeSubject = (s: string) => {
    setProfile(prev => ({
      ...prev,
      subjects: prev.subjects.filter(x => x !== s),
      weakSubjects: prev.weakSubjects.filter(x => x !== s),
    }))
  }

  const toggleWeakSubject = (s: string) => {
    setProfile(prev => ({
      ...prev,
      weakSubjects: prev.weakSubjects.includes(s) ? prev.weakSubjects.filter(x => x !== s) : [...prev.weakSubjects, s],
    }))
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground text-sm">Manage your profile and schedule</p>
      </div>

      {/* Profile Section */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <HiOutlineAcademicCap className="w-4 h-4 text-primary" /> Profile Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="sName">Name</Label>
            <Input id="sName" value={profile.name} onChange={(e) => setProfile(prev => ({ ...prev, name: e.target.value }))} />
          </div>

          <div className="space-y-2">
            <Label>Subjects</Label>
            <div className="flex gap-2">
              <Input placeholder="Add a subject" value={subjectInput} onChange={(e) => setSubjectInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addSubject() } }} />
              <Button variant="outline" size="sm" onClick={addSubject} className="shrink-0"><FiPlus className="w-4 h-4" /></Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {profile.subjects.map(s => (
                <Badge key={s} variant="secondary" className="gap-1 pl-3 pr-1 py-1">
                  {s}
                  <button onClick={() => removeSubject(s)} className="ml-1 hover:bg-muted rounded-full p-0.5"><FiX className="w-3 h-3" /></button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sExam">Exam Date</Label>
            <Input id="sExam" type="date" value={profile.examDate} onChange={(e) => setProfile(prev => ({ ...prev, examDate: e.target.value }))} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="sHours">Daily Study Hours</Label>
            <Input id="sHours" type="number" min={1} max={16} value={profile.dailyHours} onChange={(e) => setProfile(prev => ({ ...prev, dailyHours: Math.max(1, Math.min(16, parseInt(e.target.value) || 1)) }))} />
          </div>

          {profile.subjects.length > 0 && (
            <div className="space-y-2">
              <Label>Weak Subjects</Label>
              <div className="flex flex-wrap gap-2">
                {profile.subjects.map(s => (
                  <Badge key={s} variant={profile.weakSubjects.includes(s) ? 'default' : 'outline'} className={cn('cursor-pointer transition-colors', profile.weakSubjects.includes(s) ? 'bg-accent text-accent-foreground' : '')} onClick={() => toggleWeakSubject(s)}>
                    {profile.weakSubjects.includes(s) && <FiAlertTriangle className="w-3 h-3 mr-1" />}
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {statusMsg && (
            <div className={cn('p-3 rounded-lg text-sm flex items-center gap-2', statusMsg.includes('Error') || statusMsg.includes('Failed') ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary')}>
              {statusMsg.includes('Error') || statusMsg.includes('Failed') ? <FiAlertTriangle className="w-4 h-4" /> : <FiCheckCircle className="w-4 h-4" />}
              {statusMsg}
            </div>
          )}

          <div className="flex gap-3">
            <Button onClick={onSaveProfile} disabled={isLoading}>
              <FiCheckCircle className="w-4 h-4 mr-2" /> Save Profile
            </Button>
            <Button variant="outline" onClick={onRegenerate} disabled={isLoading}>
              {isLoading ? <FiRefreshCw className="w-4 h-4 mr-2 animate-spin" /> : <FiRefreshCw className="w-4 h-4 mr-2" />}
              Regenerate Plan
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Schedule Management */}
      <Card className="shadow-md">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FiClock className="w-4 h-4 text-primary" /> Daily Coach Schedule
          </CardTitle>
          <CardDescription>Automated daily briefing from your AI coach</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {scheduleLoading && !scheduleData ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-8 w-32" />
            </div>
          ) : scheduleError ? (
            <div className="p-3 rounded-lg bg-destructive/10 text-destructive text-sm flex items-center gap-2">
              <FiAlertTriangle className="w-4 h-4" /> {scheduleError}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Status</p>
                  <div className="flex items-center gap-2">
                    <div className={cn('w-2.5 h-2.5 rounded-full', scheduleData?.is_active ? 'bg-green-500' : 'bg-muted-foreground')} />
                    <span className="text-sm font-medium">{scheduleData?.is_active ? 'Active' : 'Paused'}</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Frequency</p>
                  <p className="text-sm">{scheduleData?.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'Daily at 8:00 AM'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Timezone</p>
                  <p className="text-sm">{scheduleData?.timezone ?? 'America/New_York'}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-semibold">Next Run</p>
                  <p className="text-sm">{scheduleData?.next_run_time ? new Date(scheduleData.next_run_time).toLocaleString() : 'Not scheduled'}</p>
                </div>
              </div>

              {scheduleStatus && (
                <div className={cn('p-3 rounded-lg text-sm flex items-center gap-2', scheduleStatus.includes('Failed') || scheduleStatus.includes('Error') ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary')}>
                  {scheduleStatus.includes('Failed') || scheduleStatus.includes('Error') ? <FiAlertTriangle className="w-4 h-4" /> : <FiCheckCircle className="w-4 h-4" />}
                  {scheduleStatus}
                </div>
              )}

              <div className="flex gap-3">
                <Button variant={scheduleData?.is_active ? 'destructive' : 'default'} size="sm" onClick={handleToggleSchedule} disabled={scheduleLoading}>
                  {scheduleLoading ? (
                    <FiRefreshCw className="w-3.5 h-3.5 mr-2 animate-spin" />
                  ) : scheduleData?.is_active ? (
                    <FiPause className="w-3.5 h-3.5 mr-2" />
                  ) : (
                    <FiPlay className="w-3.5 h-3.5 mr-2" />
                  )}
                  {scheduleData?.is_active ? 'Pause Schedule' : 'Resume Schedule'}
                </Button>
                <Button variant="outline" size="sm" onClick={handleTriggerNow} disabled={scheduleLoading}>
                  <FiZap className="w-3.5 h-3.5 mr-2" /> Run Now
                </Button>
              </div>

              {/* Execution logs */}
              {scheduleLogs.length > 0 && (
                <div className="mt-4">
                  <p className="text-xs font-semibold text-muted-foreground mb-2 uppercase tracking-wide">Recent Run History</p>
                  <div className="space-y-2">
                    {scheduleLogs.map((log, i) => (
                      <div key={log.id || i} className="flex items-center justify-between p-2 rounded-lg bg-muted/50 text-sm">
                        <div className="flex items-center gap-2">
                          <div className={cn('w-2 h-2 rounded-full', log.success ? 'bg-green-500' : 'bg-destructive')} />
                          <span className="text-xs">{log.executed_at ? new Date(log.executed_at).toLocaleString() : 'Unknown'}</span>
                        </div>
                        <Badge variant={log.success ? 'secondary' : 'destructive'} className="text-[10px]">
                          {log.success ? 'Success' : 'Failed'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Agent Info */}
      <Card className="shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <FiActivity className="w-4 h-4 text-primary" /> AI Agents
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <BiBrain className="w-4 h-4 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">Study Planner Agent</p>
              <p className="text-xs text-muted-foreground truncate">Generates personalized study timetables and tracks progress</p>
            </div>
            <Badge variant="outline" className="text-[10px] shrink-0">Planner</Badge>
          </div>
          <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
            <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center">
              <HiOutlineLightBulb className="w-4 h-4 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">Daily Coach Agent</p>
              <p className="text-xs text-muted-foreground truncate">Provides daily motivation, tips, and schedule alerts</p>
            </div>
            <Badge variant="outline" className="text-[10px] shrink-0">Coach</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Main Page Component
// ---------------------------------------------------------------------------
export default function Page() {
  // ---- State ----
  const [currentView, setCurrentView] = useState<ViewType>('onboarding')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)

  const [studentProfile, setStudentProfile] = useState<StudentProfile>({
    name: '',
    subjects: [],
    examDate: '',
    dailyHours: 4,
    weakSubjects: [],
  })

  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null)
  const [dailyTasks, setDailyTasks] = useState<DailyTask[]>([])
  const [coachBriefing, setCoachBriefing] = useState<CoachBriefing | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [coachLoading, setCoachLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [statusMsg, setStatusMsg] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // ---- Load from localStorage ----
  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem('smartstudy_profile')
      const savedPlan = localStorage.getItem('smartstudy_plan')
      const savedBriefing = localStorage.getItem('smartstudy_briefing')
      const savedTasks = localStorage.getItem('smartstudy_tasks')

      if (savedProfile) {
        const p = JSON.parse(savedProfile)
        setStudentProfile(p)
      }
      if (savedPlan) {
        const plan = JSON.parse(savedPlan)
        setStudyPlan(plan)
        if (savedTasks) {
          setDailyTasks(JSON.parse(savedTasks))
        } else if (Array.isArray(plan?.dailyTasks)) {
          setDailyTasks(plan.dailyTasks)
        }
        if (savedProfile) {
          setCurrentView('dashboard')
        }
      }
      if (savedBriefing) {
        setCoachBriefing(JSON.parse(savedBriefing))
      }
    } catch {
      // ignore parse errors
    }
  }, [])

  // ---- Save to localStorage ----
  useEffect(() => {
    if (studentProfile.name) {
      localStorage.setItem('smartstudy_profile', JSON.stringify(studentProfile))
    }
  }, [studentProfile])

  useEffect(() => {
    if (studyPlan) {
      localStorage.setItem('smartstudy_plan', JSON.stringify(studyPlan))
    }
  }, [studyPlan])

  useEffect(() => {
    if (dailyTasks.length > 0) {
      localStorage.setItem('smartstudy_tasks', JSON.stringify(dailyTasks))
    }
  }, [dailyTasks])

  useEffect(() => {
    if (coachBriefing) {
      localStorage.setItem('smartstudy_briefing', JSON.stringify(coachBriefing))
    }
  }, [coachBriefing])

  // ---- Sample Data Toggle ----
  useEffect(() => {
    if (showSampleData && !studyPlan) {
      setStudentProfile(SAMPLE_PROFILE)
      setStudyPlan(SAMPLE_PLAN)
      setDailyTasks(SAMPLE_PLAN.dailyTasks)
      setCoachBriefing(SAMPLE_BRIEFING)
      if (currentView === 'onboarding') setCurrentView('dashboard')
    }
  }, [showSampleData, studyPlan, currentView])

  // ---- Calculate expected progress helper ----
  const calculateExpectedProgress = useCallback(() => {
    if (!studyPlan || !studentProfile.examDate) return 0
    const now = new Date()
    const exam = new Date(studentProfile.examDate)
    const totalDays = studyPlan.totalStudyDays || 1
    const elapsed = Math.max(0, totalDays - Math.ceil((exam.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)))
    return Math.round((elapsed / totalDays) * 100)
  }, [studyPlan, studentProfile.examDate])

  // ---- Agent Calls ----
  const generateStudyPlan = useCallback(async () => {
    setIsLoading(true)
    setErrorMsg('')
    setActiveAgentId(STUDY_PLANNER_AGENT_ID)

    const completedTaskIds = dailyTasks.filter(t => t.completed).map(t => t.id)
    const message = JSON.stringify({
      name: studentProfile.name,
      subjects: studentProfile.subjects,
      examDate: studentProfile.examDate,
      dailyHours: studentProfile.dailyHours,
      weakSubjects: studentProfile.weakSubjects,
      completedTopics: completedTaskIds,
      currentProgress: {},
    })

    try {
      const result = await callAIAgent(message, STUDY_PLANNER_AGENT_ID)
      if (result.success) {
        const data = result.response?.result
        const plan: StudyPlan = {
          weeklyPlan: Array.isArray(data?.weeklyPlan) ? data.weeklyPlan : [],
          dailyTasks: Array.isArray(data?.dailyTasks) ? data.dailyTasks : [],
          overallProgress: typeof data?.overallProgress === 'number' ? data.overallProgress : 0,
          subjectProgress: Array.isArray(data?.subjectProgress) ? data.subjectProgress : [],
          improvementSuggestions: Array.isArray(data?.improvementSuggestions) ? data.improvementSuggestions : [],
          behindSchedule: Boolean(data?.behindSchedule),
          catchUpRecommendations: Array.isArray(data?.catchUpRecommendations) ? data.catchUpRecommendations : [],
          totalStudyDays: typeof data?.totalStudyDays === 'number' ? data.totalStudyDays : 0,
          examCountdown: typeof data?.examCountdown === 'number' ? data.examCountdown : 0,
          dailyHoursRecommended: typeof data?.dailyHoursRecommended === 'number' ? data.dailyHoursRecommended : 0,
        }
        setStudyPlan(plan)
        setDailyTasks(plan.dailyTasks)
        setCurrentView('dashboard')
      } else {
        setErrorMsg(result.error || 'Failed to generate study plan. Please try again.')
      }
    } catch (err) {
      setErrorMsg('An error occurred while generating your study plan.')
    }

    setActiveAgentId(null)
    setIsLoading(false)
  }, [studentProfile, dailyTasks])

  const getDailyBriefing = useCallback(async () => {
    setCoachLoading(true)
    setActiveAgentId(DAILY_COACH_AGENT_ID)

    const message = JSON.stringify({
      name: studentProfile.name,
      subjects: studentProfile.subjects,
      examDate: studentProfile.examDate,
      overallProgress: studyPlan?.overallProgress || 0,
      subjectProgress: studyPlan?.subjectProgress || [],
      completedTopicsToday: dailyTasks.filter(t => t.completed).length,
      totalTopicsToday: dailyTasks.length,
      daysUntilExam: studyPlan?.examCountdown || 0,
      expectedProgress: calculateExpectedProgress(),
      weakSubjects: studentProfile.weakSubjects,
    })

    try {
      const result = await callAIAgent(message, DAILY_COACH_AGENT_ID)
      if (result.success) {
        const data = result.response?.result
        const briefing: CoachBriefing = {
          motivationalTip: data?.motivationalTip || '',
          revisionReminders: Array.isArray(data?.revisionReminders) ? data.revisionReminders : [],
          behindScheduleAlert: data?.behindScheduleAlert || { isBehind: false, message: '', extraHoursNeeded: 0 },
          breakRecommendations: Array.isArray(data?.breakRecommendations) ? data.breakRecommendations : [],
          dailySummary: data?.dailySummary || '',
          prioritySubjects: Array.isArray(data?.prioritySubjects) ? data.prioritySubjects : [],
          studyTechnique: data?.studyTechnique || '',
          encouragement: data?.encouragement || '',
        }
        setCoachBriefing(briefing)
      }
    } catch {
      // silent
    }

    setActiveAgentId(null)
    setCoachLoading(false)
  }, [studentProfile, studyPlan, dailyTasks, calculateExpectedProgress])

  // ---- Profile Save ----
  const saveProfile = useCallback(() => {
    localStorage.setItem('smartstudy_profile', JSON.stringify(studentProfile))
    setStatusMsg('Profile saved successfully')
    setTimeout(() => setStatusMsg(''), 3000)
  }, [studentProfile])

  // ---- Render ----
  const isOnboarding = currentView === 'onboarding'

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans">
        {isOnboarding ? (
          <div>
            {/* Sample data toggle on onboarding */}
            <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
              <Label htmlFor="sampleToggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
              <Switch id="sampleToggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
            <OnboardingScreen profile={studentProfile} setProfile={setStudentProfile} onGenerate={generateStudyPlan} isLoading={isLoading} errorMsg={errorMsg} />
          </div>
        ) : (
          <div className="flex h-screen overflow-hidden">
            {/* Desktop Sidebar */}
            <div className="hidden md:block">
              <Sidebar currentView={currentView} setCurrentView={setCurrentView} collapsed={sidebarCollapsed} setCollapsed={setSidebarCollapsed} studentName={studentProfile.name} />
            </div>

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 h-screen">
              {/* Top Bar */}
              <div className="h-14 border-b border-border bg-card flex items-center justify-between px-4 shrink-0">
                <div className="flex items-center gap-3">
                  <button className="md:hidden p-1.5 rounded-lg hover:bg-muted" onClick={() => setSidebarCollapsed(!sidebarCollapsed)}>
                    <FiMenu className="w-5 h-5" />
                  </button>
                  <h2 className="text-sm font-semibold capitalize">{currentView === 'weekly' ? 'Weekly Plan' : currentView === 'tasks' ? 'Daily Tasks' : currentView}</h2>
                </div>
                <div className="flex items-center gap-3">
                  {activeAgentId && (
                    <Badge variant="outline" className="text-xs gap-1.5 animate-pulse border-primary/30 text-primary">
                      <FiActivity className="w-3 h-3" />
                      AI Working
                    </Badge>
                  )}
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sampleMain" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                    <Switch id="sampleMain" checked={showSampleData} onCheckedChange={(checked) => {
                      setShowSampleData(checked)
                      if (checked && !studyPlan) {
                        setStudentProfile(SAMPLE_PROFILE)
                        setStudyPlan(SAMPLE_PLAN)
                        setDailyTasks(SAMPLE_PLAN.dailyTasks)
                        setCoachBriefing(SAMPLE_BRIEFING)
                      }
                    }} />
                  </div>
                </div>
              </div>

              {/* Content Area */}
              <ScrollArea className="flex-1">
                <div className="p-4 md:p-6 pb-20 md:pb-6">
                  {currentView === 'dashboard' && (
                    <DashboardScreen
                      studyPlan={studyPlan}
                      dailyTasks={dailyTasks}
                      setDailyTasks={setDailyTasks}
                      coachBriefing={coachBriefing}
                      coachLoading={coachLoading}
                      onGetBriefing={getDailyBriefing}
                      onNavigate={setCurrentView}
                      studentName={studentProfile.name}
                      subjects={studentProfile.subjects}
                      activeAgentId={activeAgentId}
                    />
                  )}
                  {currentView === 'weekly' && (
                    <WeeklyPlanScreen
                      studyPlan={studyPlan}
                      subjects={studentProfile.subjects}
                      onRefresh={generateStudyPlan}
                      isLoading={isLoading}
                      activeAgentId={activeAgentId}
                    />
                  )}
                  {currentView === 'tasks' && (
                    <DailyTasksScreen
                      dailyTasks={dailyTasks}
                      setDailyTasks={setDailyTasks}
                      subjects={studentProfile.subjects}
                      coachBriefing={coachBriefing}
                    />
                  )}
                  {currentView === 'progress' && (
                    <ProgressScreen
                      studyPlan={studyPlan}
                      subjects={studentProfile.subjects}
                    />
                  )}
                  {currentView === 'settings' && (
                    <SettingsScreen
                      profile={studentProfile}
                      setProfile={setStudentProfile}
                      onSaveProfile={saveProfile}
                      onRegenerate={generateStudyPlan}
                      isLoading={isLoading}
                      statusMsg={statusMsg}
                    />
                  )}
                </div>
              </ScrollArea>
            </div>

            {/* Mobile Bottom Nav */}
            <MobileNav currentView={currentView} setCurrentView={setCurrentView} />
          </div>
        )}
      </div>
    </ErrorBoundary>
  )
}

// Базовi типи

// Дні тижня (пн-пт)
export type DayOfWeek = "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";

// Часові слоти
export type TimeSlot =
  | "8:30-10:00"
  | "10:15-11:45"
  | "12:15-13:45"
  | "14:00-15:30"
  | "15:45-17:15";

// Тип заняття
export type CourseType = "Lecture" | "Seminar" | "Lab" | "Practice";

// Основнi структури

export type Professor = {
  id: number;
  name: string;
  department: string;
};

export type Classroom = {
  number: string;
  capacity: number;
  hasProjector: boolean;
};

export type Course = {
  id: number;
  name: string;
  type: CourseType;
};

// Lesson з явним id; groupSize - додаткове поле для здійснення контролю місткості.
export type Lesson = {
  id: number;
  courseId: number;
  professorId: number;
  classroomNumber: string;
  dayOfWeek: DayOfWeek;
  timeSlot: TimeSlot;
  groupSize?: number; // додатково написано
};

// Зручний тип для створення заняття без id
export type NewLesson = Omit<Lesson, "id">;

// Данi(масиви)

export const professors: Professor[] = [];
export const classrooms: Classroom[] = [];
export const courses: Course[] = [];
export const schedule: Lesson[] = [];

// Генератор id для Lesson
let nextLessonId = 1;

// Довідкові константи
const DAYS: DayOfWeek[] = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const TIMES: TimeSlot[] = [
  "8:30-10:00",
  "10:15-11:45",
  "12:15-13:45",
  "14:00-15:30",
  "15:45-17:15",
];

// Допомiжнi функції для пошукової системи

// Пошук курсу за id
const findCourseById = (id: number): Course | undefined =>
  courses.find((c) => c.id === id);

// Пошук викладача за id
const findProfessorById = (id: number): Professor | undefined =>
  professors.find((p) => p.id === id);

// Пошук аудиторії за номером
const findClassroomByNumber = (num: string): Classroom | undefined =>
  classrooms.find((c) => c.number === num);

// Індекс заняття в розкладі по lessonId
const getLessonIndexById = (lessonId: number): number =>
  schedule.findIndex((l) => l.id === lessonId);

// Перевірка конфліктів ресурсу/персона у слоті
const hasProfessorConflict = (lesson: Lesson): boolean =>
  schedule.some(
    (l) =>
      l.professorId === lesson.professorId &&
      l.dayOfWeek === lesson.dayOfWeek &&
      l.timeSlot === lesson.timeSlot &&
      l.id !== lesson.id
  );

const hasClassroomConflict = (lesson: Lesson): boolean =>
  schedule.some(
    (l) =>
      l.classroomNumber === lesson.classroomNumber &&
      l.dayOfWeek === lesson.dayOfWeek &&
      l.timeSlot === lesson.timeSlot &&
      l.id !== lesson.id
  );

// Спрощене правило для перевiрки "Чи потрібен проектор для типу заняття?"
const projectorRequired = (t: CourseType): boolean =>
  t === "Lab" || t === "Practice";

// Обробка конфлiктiв та валiдацiї

export type ScheduleConflictType =
  | "ProfessorConflict"
  | "ClassroomConflict"
  | "CapacityConflict"
  | "EquipmentConflict";

export type ScheduleConflict = {
  type: ScheduleConflictType;
  lessonDetails: Lesson;
  message?: string;
};

// Перевірка заняття на конфлікти, та бізнес-правила
export const validateLesson = (lesson: Lesson): ScheduleConflict | null => {
  const course = findCourseById(lesson.courseId);
  if (!course) throw new Error("Course does not exist");
  const prof = findProfessorById(lesson.professorId);
  if (!prof) throw new Error("Professor does not exist");
  const room = findClassroomByNumber(lesson.classroomNumber);
  if (!room) throw new Error("Classroom does not exist");

  if (hasProfessorConflict(lesson)) {
    return { type: "ProfessorConflict", lessonDetails: lesson, message: "Професор зайнятий у цей слот" };
  }
  if (hasClassroomConflict(lesson)) {
    return { type: "ClassroomConflict", lessonDetails: lesson, message: "Аудиторія зайнята у цей слот" };
  }

  // Перевірка місткості, якщо задано groupSize
  if (lesson.groupSize !== undefined && lesson.groupSize > room.capacity) {
    return { type: "CapacityConflict", lessonDetails: lesson, message: "Група більша за місткість аудиторії" };
  }

  // Перевірка проектора за типом заняття
  if (projectorRequired(course.type) && !room.hasProjector) {
    return { type: "EquipmentConflict", lessonDetails: lesson, message: "Потрібен проектор" };
  }

  return null;
};

// Додавання даних

export const addProfessor = (professor: Professor): void => {
  if (professors.some((p) => p.id === professor.id)) {
    throw new Error("Professor with this id already exists");
  }
  professors.push(professor);
};

// Результат додавання заняття
export type AddLessonResult =
  | { ok: true; lesson: Lesson }
  | { ok: false; conflict: ScheduleConflict };

// Додавання заняття з автогенерацією id і причиною відмови
export const addLesson = (input: NewLesson): AddLessonResult => {
  const lesson: Lesson = { id: nextLessonId++, ...input };
  const conflict = validateLesson(lesson);
  if (conflict) return { ok: false, conflict };
  schedule.push(lesson);
  return { ok: true, lesson };
};

// Пошук та фiльтрацiя

export const findAvailableClassrooms = (
  timeSlot: TimeSlot,
  dayOfWeek: DayOfWeek
): string[] => {
  const busy = new Set(
    schedule
      .filter((l) => l.dayOfWeek === dayOfWeek && l.timeSlot === timeSlot)
      .map((l) => l.classroomNumber)
  );
  return classrooms.filter((c) => !busy.has(c.number)).map((c) => c.number);
};

export const getProfessorSchedule = (professorId: number): Lesson[] =>
  schedule.filter((l) => l.professorId === professorId);

// Аналiтика

// Динамічний максимум = кількість унікальних (день, слот) у всьому розкладі
export const getClassroomUtilization = (classroomNumber: string): number => {
  const used = schedule.filter((l) => l.classroomNumber === classroomNumber).length;

  const uniquePairs = new Set<string>();
  for (const l of schedule) uniquePairs.add(`${l.dayOfWeek}|${l.timeSlot}`);

  // fallback: Якщо розклад порожній - використовуємо 5x5
  const totalPossible =
    uniquePairs.size > 0 ? uniquePairs.size : DAYS.length * TIMES.length;

  return totalPossible === 0 ? 0 : Math.round((used / totalPossible) * 100);
};

// Найпопулярніший тип занять
export const getMostPopularCourseType = (): CourseType => {
  const counts: Record<CourseType, number> = {
    Lecture: 0,
    Seminar: 0,
    Lab: 0,
    Practice: 0,
  };
  for (const l of schedule) {
    const course = findCourseById(l.courseId);
    if (course) counts[course.type] += 1;
  }
  let maxType: CourseType = "Lecture";
  let maxVal = -1;
  (Object.keys(counts) as CourseType[]).forEach((t) => {
    if (counts[t] > maxVal) {
      maxVal = counts[t];
      maxType = t;
    }
  });
  return maxType;
};

// Модифiкацiї

// Перепризначення аудиторію за lessonId
export const reassignClassroom = (
  lessonId: number,
  newClassroomNumber: string
): boolean => {
  const idx = getLessonIndexById(lessonId);
  if (idx === -1) return false;

  const cls = findClassroomByNumber(newClassroomNumber);
  if (!cls) return false;

  const current = schedule[idx];
  const candidate = { ...current, classroomNumber: newClassroomNumber } as Lesson;


  // Перевірка конфліктів тільки по аудиторії/устаткуванню/місткості
  const course = findCourseById(candidate.courseId);
  if (!course) return false;

  if (hasClassroomConflict(candidate)) return false;
  if (candidate.groupSize !== undefined && candidate.groupSize > cls.capacity) return false;
  if (projectorRequired(course.type) && !cls.hasProjector) return false;

  schedule[idx] = candidate;
  return true;
};

// Скасування заняття за lessonId
export const cancelLesson = (lessonId: number): void => {
  const idx = getLessonIndexById(lessonId);
  if (idx === -1) return;
  schedule.splice(idx, 1);
};

// Приклад демонстрацiї

function seed() {
  addProfessor({ id: 1, name: "Dr. Smith", department: "CS" });
  addProfessor({ id: 2, name: "Dr. Brown", department: "Math" });

  classrooms.push(
    { number: "A101", capacity: 40, hasProjector: true },
    { number: "B202", capacity: 30, hasProjector: false },
    { number: "C303", capacity: 50, hasProjector: true }
  );

  courses.push(
    { id: 10, name: "Algorithms", type: "Lecture" },
    { id: 11, name: "Discrete Math", type: "Seminar" },
    { id: 12, name: "Databases Lab", type: "Lab" }
  );
}

function demo() {
  seed();

  // Додавання заняття 
  const r1 = addLesson({
    courseId: 10,
    professorId: 1,
    classroomNumber: "A101",
    dayOfWeek: "Monday",
    timeSlot: "8:30-10:00",
    groupSize: 35,
  });
  console.log("Add lesson 1:", r1);

  const r2 = addLesson({
    courseId: 11,
    professorId: 2,
    classroomNumber: "A101",
    dayOfWeek: "Monday",
    timeSlot: "8:30-10:00",
    groupSize: 28,
  });
  console.log("Add lesson 2 (expect conflict):", r2);

  console.log(
    "Available classrooms:",
    findAvailableClassrooms("8:30-10:00", "Monday")
  );

  console.log("Professor 1 schedule:", getProfessorSchedule(1));

  // Lab → потребує проектор; B202 без проектора → буде відмова
  const r3 = addLesson({
    courseId: 12,
    professorId: 1,
    classroomNumber: "B202",
    dayOfWeek: "Monday",
    timeSlot: "10:15-11:45",
    groupSize: 20,
  });
  console.log("Add lesson 3 (expect projector conflict):", r3);

  // Додав lab у зал з проектором
  const r4 = addLesson({
    courseId: 12,
    professorId: 1,
    classroomNumber: "C303",
    dayOfWeek: "Monday",
    timeSlot: "10:15-11:45",
    groupSize: 20,
  });
  console.log("Add lesson 4 (ok):", r4);

  console.log("Most popular course type:", getMostPopularCourseType());

  console.log("A101 utilization (%):", getClassroomUtilization("A101"));

  // Перепризначення аудиторії за id (замість індексу)
  if (r1.ok) {
    console.log(
      "Reassign classroom to C303:",
      reassignClassroom(r1.lesson.id, "C303")
    );
  }

  // Скасування за id
  if (r4.ok) {
    cancelLesson(r4.lesson.id);
  }
  console.log("Schedule after cancel:", schedule);
}

if (typeof require !== "undefined" && require.main === module) {
  demo();
}

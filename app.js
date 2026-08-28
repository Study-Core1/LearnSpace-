"use strict";

/*
  البيانات كتتحفظ محلياً فقط داخل المتصفح (localStorage).
  ما كاين حتى إرسال لخادم خارجي.
*/


/* =========================
   STORAGE
========================= */

const STORAGE_KEY = "study_dashboard_mona_v1";
const THEME_KEY = "study_dashboard_theme";

function getDefaultData() {
  return {
    goals: [],
    lessons: [],
    errors: [],
    notes: "",
    points: 0,
    sessions: 0,
    timerSettings: {
      study: 20,
      break: 10
    }
  };
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (!saved) {
      return getDefaultData();
    }

    const parsed = JSON.parse(saved);

    return {
      ...getDefaultData(),
      ...parsed,
      timerSettings: {
        ...getDefaultData().timerSettings,
        ...(parsed && parsed.timerSettings ? parsed.timerSettings : {})
      }
    };
  } catch (error) {
    console.error("خطأ في قراءة البيانات:", error);
    return getDefaultData();
  }
}

let data = loadData();

function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (error) {
    console.error("خطأ في حفظ البيانات:", error);
  }
}


/* =========================
   SECURITY / CLEANING INPUT
========================= */

function cleanText(value, maxLength = 1000) {
  if (typeof value !== "string") {
    return "";
  }

  return value
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLength);
}


/* =========================
   SAFE DOM CREATION (no innerHTML with user data)
========================= */

function createElement(tag, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function createButton(text, className = "") {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = text;

  if (className) {
    button.className = className;
  }

  return button;
}

function clearElement(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}


/* =========================
   ELEMENTS
========================= */

const studySessionsEl = document.getElementById("studySessions");
const rewardPointsEl = document.getElementById("rewardPoints");

const goalInput = document.getElementById("goalInput");
const addGoalBtn = document.getElementById("addGoal");
const goalsList = document.getElementById("goalsList");

const subjectInput = document.getElementById("subjectInput");
const lessonInput = document.getElementById("lessonInput");
const addLessonBtn = document.getElementById("addLesson");
const lessonsList = document.getElementById("lessonsList");

const errorSubject = document.getElementById("errorSubject");
const errorQuestion = document.getElementById("errorQuestion");
const errorReason = document.getElementById("errorReason");
const errorSolution = document.getElementById("errorSolution");
const addErrorBtn = document.getElementById("addError");
const errorsList = document.getElementById("errorsList");

const quickNotes = document.getElementById("quickNotes");
const saveNotesBtn = document.getElementById("saveNotes");

const completedLessonsEl = document.getElementById("completedLessons");
const totalLessonsEl = document.getElementById("totalLessons");
const totalErrorsEl = document.getElementById("totalErrors");
const progressPercentageEl = document.getElementById("progressPercentage");
const progressCircle = document.querySelector(".progress-circle");

const themeToggleBtn = document.getElementById("themeToggle");


/* =========================
   DARK MODE
========================= */

function applyTheme(theme) {
  const isDark = theme === "dark";

  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");

  if (themeToggleBtn) {
    themeToggleBtn.textContent = isDark ? "☀️" : "🌙";
  }
}

function initTheme() {
  let saved = null;

  try {
    saved = localStorage.getItem(THEME_KEY);
  } catch (error) {
    saved = null;
  }

  if (saved !== "dark" && saved !== "light") {
    const prefersDark =
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;

    saved = prefersDark ? "dark" : "light";
  }

  applyTheme(saved);
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener("click", () => {
    const next =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";

    applyTheme(next);

    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      console.error("خطأ في حفظ الوضع:", error);
    }

    renderProgress();
  });
}


/* =========================
   HEADER STATS
========================= */

function renderStats() {
  studySessionsEl.textContent = data.sessions;
  rewardPointsEl.textContent = data.points;
}


/* =========================
   GOALS
========================= */

function renderGoals() {
  clearElement(goalsList);

  data.goals.forEach((goal, index) => {
    const li = document.createElement("li");
    li.className = "goal-item";

    if (goal.done) {
      li.classList.add("done");
    }

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = goal.done;

    checkbox.addEventListener("change", () => {
      data.goals[index].done = checkbox.checked;

      if (checkbox.checked) {
        data.points += 2;
      }

      saveData();
      renderGoals();
      renderStats();
    });

    const text = createElement("span", goal.text);

    const deleteBtn = createButton("🗑", "delete-btn");

    deleteBtn.addEventListener("click", () => {
      data.goals.splice(index, 1);
      saveData();
      renderGoals();
    });

    li.append(checkbox, text, deleteBtn);
    goalsList.appendChild(li);
  });
}

addGoalBtn.addEventListener("click", () => {
  const text = cleanText(goalInput.value, 120);

  if (!text) {
    return;
  }

  data.goals.push({
    text,
    done: false
  });

  goalInput.value = "";

  saveData();
  renderGoals();
});

goalInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    addGoalBtn.click();
  }
});


/* =========================
   LESSONS
========================= */

const STUDY_STEPS = [
  "فهم الدرس",
  "تدوين الملاحظات",
  "اختبار تجريبي",
  "تحليل الأخطاء",
  "مراجعة النواقص"
];

function renderLessons() {
  clearElement(lessonsList);

  data.lessons.forEach((lesson, lessonIndex) => {
    const card = document.createElement("article");
    card.className = "lesson-card";

    const subjectTitle = createElement("h3", lesson.subject);
    const lessonTitle = createElement("p", lesson.lesson);

    const stepsContainer = document.createElement("div");
    stepsContainer.className = "lesson-steps";

    STUDY_STEPS.forEach((step, stepIndex) => {
      const label = document.createElement("label");
      label.className = "step-check";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = lesson.steps[stepIndex] || false;

      checkbox.addEventListener("change", () => {
        data.lessons[lessonIndex].steps[stepIndex] = checkbox.checked;

        const allDone = data.lessons[lessonIndex].steps.every(
          value => value === true
        );

        if (allDone && !data.lessons[lessonIndex].completed) {
          data.lessons[lessonIndex].completed = true;
          data.points += 10;
        }

        if (!allDone) {
          data.lessons[lessonIndex].completed = false;
        }

        saveData();
        renderLessons();
        renderProgress();
        renderStats();
      });

      const stepText = createElement("span", `${stepIndex + 1}. ${step}`);

      label.append(checkbox, stepText);
      stepsContainer.appendChild(label);
    });

    const actions = document.createElement("div");
    actions.className = "lesson-actions";

    const status = createElement(
      "span",
      lesson.completed ? "🏆 متقن" : "⏳ قيد الدراسة"
    );

    if (lesson.completed) {
      status.className = "complete-badge";
    }

    const deleteBtn = createButton("حذف", "delete-btn");

    deleteBtn.addEventListener("click", () => {
      data.lessons.splice(lessonIndex, 1);
      saveData();
      renderLessons();
      renderProgress();
    });

    actions.append(status, deleteBtn);

    card.append(subjectTitle, lessonTitle, stepsContainer, actions);

    lessonsList.appendChild(card);
  });
}

addLessonBtn.addEventListener("click", () => {
  const subject = cleanText(subjectInput.value, 60);
  const lesson = cleanText(lessonInput.value, 100);

  if (!subject || !lesson) {
    return;
  }

  data.lessons.push({
    subject,
    lesson,
    steps: [false, false, false, false, false],
    completed: false
  });

  subjectInput.value = "";
  lessonInput.value = "";

  saveData();
  renderLessons();
  renderProgress();
});


/* =========================
   ERROR BANK
========================= */

function renderErrors() {
  clearElement(errorsList);

  data.errors.forEach((errorItem, index) => {
    const card = document.createElement("article");
    card.className = "error-card";

    const title = createElement("h3", `📚 ${errorItem.subject}`);

    const question = document.createElement("p");
    const questionLabel = createElement("strong", "السؤال أو الخطأ: ");
    const questionText = document.createTextNode(errorItem.question);
    question.append(questionLabel, questionText);

    const reason = document.createElement("p");
    const reasonLabel = createElement("strong", "سبب الخطأ: ");
    const reasonText = document.createTextNode(errorItem.reason);
    reason.append(reasonLabel, reasonText);

    const solution = document.createElement("p");
    const solutionLabel = createElement("strong", "الصحيح: ");
    const solutionText = document.createTextNode(errorItem.solution);
    solution.append(solutionLabel, solutionText);

    const deleteBtn = createButton("🗑 حذف الخطأ", "btn danger");

    deleteBtn.addEventListener("click", () => {
      data.errors.splice(index, 1);
      saveData();
      renderErrors();
      renderProgress();
    });

    card.append(title, question, reason, solution, deleteBtn);

    errorsList.appendChild(card);
  });
}

addErrorBtn.addEventListener("click", () => {
  const subject = cleanText(errorSubject.value, 60);
  const question = cleanText(errorQuestion.value, 1000);
  const reason = cleanText(errorReason.value, 1000);
  const solution = cleanText(errorSolution.value, 1000);

  if (!subject || !question) {
    return;
  }

  data.errors.unshift({
    subject,
    question,
    reason,
    solution,
    createdAt: Date.now()
  });

  errorSubject.value = "";
  errorQuestion.value = "";
  errorReason.value = "";
  errorSolution.value = "";

  saveData();
  renderErrors();
  renderProgress();
});


/* =========================
   PROGRESS
========================= */

function renderProgress() {
  const total = data.lessons.length;

  const completed = data.lessons.filter(lesson => lesson.completed).length;

  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  completedLessonsEl.textContent = completed;
  totalLessonsEl.textContent = total;
  totalErrorsEl.textContent = data.errors.length;
  progressPercentageEl.textContent = `${percentage}%`;

  const degrees = percentage * 3.6;

  const styles = getComputedStyle(document.documentElement);
  const primaryColor = styles.getPropertyValue("--primary").trim() || "#4f6ed6";
  const borderColor = styles.getPropertyValue("--border").trim() || "#e2e8f0";

  progressCircle.style.background =
    `conic-gradient(${primaryColor} ${degrees}deg, ${borderColor} ${degrees}deg)`;
}


/* =========================
   NOTES
========================= */

quickNotes.value = data.notes || "";

saveNotesBtn.addEventListener("click", () => {
  data.notes = cleanText(quickNotes.value, 5000);

  quickNotes.value = data.notes;

  saveData();

  saveNotesBtn.textContent = "✅ تم الحفظ";

  setTimeout(() => {
    saveNotesBtn.textContent = "💾 حفظ الملاحظات";
  }, 1500);
});


/* =========================
   TIMER (20 دقيقة دراسة / 10 دقائق راحة)
========================= */

const timerDisplay = document.getElementById("timerDisplay");
const timerMode = document.getElementById("timerMode");

const startTimerBtn = document.getElementById("startTimer");
const pauseTimerBtn = document.getElementById("pauseTimer");
const resetTimerBtn = document.getElementById("resetTimer");

const studyMinutesInput = document.getElementById("studyMinutes");
const breakMinutesInput = document.getElementById("breakMinutes");
const saveTimerSettingsBtn = document.getElementById("saveTimerSettings");

let timerInterval = null;
let isStudyMode = true;

studyMinutesInput.value = data.timerSettings.study;
breakMinutesInput.value = data.timerSettings.break;

let timeLeft = data.timerSettings.study * 60;

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return (
    String(minutes).padStart(2, "0") + ":" + String(secs).padStart(2, "0")
  );
}

function updateTimerDisplay() {
  timerDisplay.textContent = formatTime(timeLeft);

  timerMode.textContent = isStudyMode ? "📚 وقت الدراسة" : "☕ وقت الراحة";

  document.title = `${formatTime(timeLeft)} | مركز الدراسة`;
}

function startTimer() {
  if (timerInterval) {
    return;
  }

  timerDisplay.classList.add("running");

  timerInterval = setInterval(() => {
    timeLeft--;

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      timerInterval = null;
      timerDisplay.classList.remove("running");

      if (isStudyMode) {
        data.sessions += 1;
        data.points += 3;

        isStudyMode = false;
        timeLeft = data.timerSettings.break * 60;

        saveData();
        renderStats();
        updateTimerDisplay();

        alert(
          `انتهت جلسة الدراسة! خذي ${data.timerSettings.break} دقائق راحة 🥰`
        );
        return;
      }

      isStudyMode = true;
      timeLeft = data.timerSettings.study * 60;

      updateTimerDisplay();

      alert("انتهت الراحة! رجعي للدراسة 💪");
      return;
    }

    updateTimerDisplay();
  }, 1000);
}

function pauseTimer() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }

  timerDisplay.classList.remove("running");
}

function resetTimer() {
  pauseTimer();

  isStudyMode = true;
  timeLeft = data.timerSettings.study * 60;

  updateTimerDisplay();
}

startTimerBtn.addEventListener("click", startTimer);
pauseTimerBtn.addEventListener("click", pauseTimer);
resetTimerBtn.addEventListener("click", resetTimer);

saveTimerSettingsBtn.addEventListener("click", () => {
  const study = Number(studyMinutesInput.value);
  const breakTime = Number(breakMinutesInput.value);

  if (
    !Number.isInteger(study) ||
    !Number.isInteger(breakTime) ||
    study < 1 ||
    study > 180 ||
    breakTime < 1 ||
    breakTime > 60
  ) {
    alert("دخلي أوقات صحيحة.");
    return;
  }

  data.timerSettings.study = study;
  data.timerSettings.break = breakTime;

  saveData();

  resetTimer();

  saveTimerSettingsBtn.textContent = "✅ تم الحفظ";

  setTimeout(() => {
    saveTimerSettingsBtn.textContent = "حفظ الوقت";
  }, 1500);
});


/* =========================
   REWARDS
========================= */

document.querySelectorAll(".reward-btn").forEach(button => {
  button.addEventListener("click", () => {
    const cost = Number(button.dataset.cost);

    if (!Number.isFinite(cost) || cost <= 0) {
      return;
    }

    if (data.points < cost) {
      alert(
        `خاصك ${cost - data.points} نقطة إضافية باش تاخذي هاد المكافأة 💪`
      );
      return;
    }

    data.points -= cost;

    saveData();
    renderStats();

    alert("🏆 تستحقي المكافأة! استمتعي بوقتك.");
  });
});


/* =========================
   INITIAL RENDER
========================= */

initTheme();
updateTimerDisplay();
renderStats();
renderGoals();
renderLessons();
renderErrors();
renderProgress();

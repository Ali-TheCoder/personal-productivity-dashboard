document.addEventListener("DOMContentLoaded", () => {
  // 1. POMODORO TIMER SYSTEM
  let timerInterval = null;
  let currentMode = "pomodoro";
  let totalSeconds = 1500; // 25 mins initial
  let secondsLeft = 1500;

  const timerDisplay = document.getElementById("timer-display");
  const timerProgress = document.getElementById("timer-progress");
  const startBtn = document.getElementById("timer-start");
  const resetBtn = document.getElementById("timer-reset");
  const modeButtons = document.querySelectorAll(".mode-btn");

  const circleRadius = timerProgress.r.baseVal.value;
  const circleCircumference = 2 * Math.PI * circleRadius;

  timerProgress.style.strokeDasharray = `${circleCircumference} ${circleCircumference}`;
  timerProgress.style.strokeDashoffset = 0;

  function updateTimerDisplay() {
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;
    const formattedTime = `${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;

    timerDisplay.textContent = formattedTime;
    document.title = `(${formattedTime}) Productivity Dashboard`;

    // Calculate Progress Circle Ring
    const progress = (totalSeconds - secondsLeft) / totalSeconds;
    const offset = circleCircumference * progress;
    timerProgress.style.strokeDashoffset = offset;
  }

  function setTimerColor(mode) {
    if (mode === "pomodoro")
      timerProgress.style.stroke = "var(--accent-pomodoro)";
    else timerProgress.style.stroke = "var(--accent-break)";
  }

  function startTimer() {
    if (timerInterval) {
      // Pause state
      clearInterval(timerInterval);
      timerInterval = null;
      startBtn.textContent = "Start";
      startBtn.style.background = "var(--accent-primary)";
    } else {
      // Run state
      startBtn.textContent = "Pause";
      startBtn.style.background = "var(--accent-pomodoro)";
      timerInterval = setInterval(() => {
        if (secondsLeft > 0) {
          secondsLeft--;
          updateTimerDisplay();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          startBtn.textContent = "Start";
          startBtn.style.background = "var(--accent-primary)";
          alert(
            `${currentMode === "pomodoro" ? "Focus time over!" : "Break over!"} Time to switch states.`,
          );
          resetTimer();
        }
      }, 1000);
    }
  }

  function resetTimer() {
    clearInterval(timerInterval);
    timerInterval = null;
    secondsLeft = totalSeconds;
    startBtn.textContent = "Start";
    startBtn.style.background = "var(--accent-primary)";
    updateTimerDisplay();
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      modeButtons.forEach((b) => b.classList.remove("active"));
      e.target.classList.add("active");

      currentMode = e.target.dataset.mode;
      totalSeconds = parseInt(e.target.dataset.time);
      setTimerColor(currentMode);
      resetTimer();
    });
  });

  startBtn.addEventListener("click", startTimer);
  resetBtn.addEventListener("click", resetTimer);
  updateTimerDisplay(); // Initial load run

  // 2. KANBAN BOARD (DRAG & DROP)
  let tasks = JSON.parse(localStorage.getItem("kanban-tasks")) || [];

  function saveTasks() {
    localStorage.setItem("kanban-tasks", JSON.stringify(tasks));
    updateTaskUI();
  }

  function addTask(content, status) {
    if (!content.trim()) return;
    const newTask = {
      id: "task_" + Date.now(),
      content: content,
      status: status,
    };
    tasks.push(newTask);
    saveTasks();
  }

  function deleteTask(id) {
    tasks = tasks.filter((t) => t.id !== id);
    saveTasks();
  }

  function updateTaskUI() {
    const statuses = ["todo", "inprogress", "done"];

    statuses.forEach((status) => {
      const listEl = document.getElementById(`list-${status}`);
      const countEl = document.getElementById(`count-${status}`);
      const filtered = tasks.filter((t) => t.status === status);

      countEl.textContent = filtered.length;
      listEl.innerHTML = "";

      filtered.forEach((task) => {
        const card = document.createElement("div");
        card.classList.add("task-card");
        card.setAttribute("draggable", "true");
        card.setAttribute("data-id", task.id);

        card.innerHTML = `
                            <p>${escapeHTML(task.content)}</p>
                            <button class="btn-delete-task">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                            </button>
                        `;

        // Drag Events on Card
        card.addEventListener("dragstart", () =>
          card.classList.add("dragging"),
        );
        card.addEventListener("dragend", () =>
          card.classList.remove("dragging"),
        );

        card
          .querySelector(".btn-delete-task")
          .addEventListener("click", () => deleteTask(task.id));

        listEl.appendChild(card);
      });
    });
  }

  // Bind inputs & add buttons
  document.querySelectorAll(".btn-add-task").forEach((btn) => {
    btn.addEventListener("click", () => {
      const status = btn.dataset.target;
      const input = document.getElementById(`input-${status}`);
      addTask(input.value, status);
      input.value = "";
    });
  });

  document.querySelectorAll(".kanban-input").forEach((input) => {
    input.addEventListener("keypress", (e) => {
      if (e.key === "Enter") {
        const status = input.id.replace("input-", "");
        addTask(input.value, status);
        input.value = "";
      }
    });
  });

  // Column Drag Over Handling
  document.querySelectorAll(".kanban-column").forEach((column) => {
    column.addEventListener("dragover", (e) => {
      e.preventDefault(); // Required to allow dropping
    });

    column.addEventListener("drop", (e) => {
      const draggedCard = document.querySelector(".task-card.dragging");
      if (!draggedCard) return;

      const taskId = draggedCard.dataset.id;
      const nextStatus = column.dataset.status;

      const targetTask = tasks.find((t) => t.id === taskId);
      if (targetTask) {
        targetTask.status = nextStatus;
        saveTasks();
      }
    });
  });

  updateTaskUI(); // Initial load data mapping

  // 3. HABIT TRACKER SYSTEM
  let habits = JSON.parse(localStorage.getItem("habit-tracker-data")) || [];
  const daysOfWeek = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  function saveHabits() {
    localStorage.setItem("habit-tracker-data", JSON.stringify(habits));
    renderHabits();
  }

  function renderHabits() {
    const wrapper = document.getElementById("habits-wrapper");
    wrapper.innerHTML = "";

    if (habits.length === 0) {
      wrapper.innerHTML = `<p style="color: var(--text-muted); font-size: 0.9rem; text-align: center; padding: 1rem;">No habits added yet. Type one above!</p>`;
      updateHabitProgress();
      return;
    }

    habits.forEach((habit) => {
      const row = document.createElement("div");
      row.classList.add("habit-row");

      let daysHTML = "";
      daysOfWeek.forEach((day, index) => {
        const isChecked = habit.history[index] ? "checked" : "";
        daysHTML += `
                            <div class="day-box">
                                <span class="day-label">${day}</span>
                                <input type="checkbox" class="day-checkbox" data-habit-id="${habit.id}" data-day-idx="${index}" ${isChecked}>
                            </div>
                        `;
      });

      row.innerHTML = `
                        <div class="habit-info">
                            <span class="habit-title">${escapeHTML(habit.title)}</span>
                        </div>
                        <div class="habit-days-grid">${daysHTML}</div>
                        <button class="btn-delete-task btn-delete-habit" data-id="${habit.id}">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                        </button>
                    `;

      // Handle Checkbox Toggles
      row.querySelectorAll(".day-checkbox").forEach((cb) => {
        cb.addEventListener("change", (e) => {
          const hId = e.target.dataset.habitId;
          const dIdx = parseInt(e.target.dataset.dayIdx);
          const targetHabit = habits.find((h) => h.id === hId);
          if (targetHabit) {
            targetHabit.history[dIdx] = e.target.checked;
            saveHabits();
          }
        });
      });

      // Handle Delete
      row.querySelector(".btn-delete-habit").addEventListener("click", () => {
        habits = habits.filter((h) => h.id !== habit.id);
        saveHabits();
      });

      wrapper.appendChild(row);
    });

    updateHabitProgress();
  }

  function updateHabitProgress() {
    if (habits.length === 0) {
      document.getElementById("habit-progress-fill").style.width = "0%";
      document.getElementById("habit-progress-text").textContent = "Today: 0%";
      return;
    }

    // Get current day index (0 = Sun, 1 = Mon ... 6 = Sat)
    const todayIndex = new Date().getDay();

    let completedToday = 0;
    habits.forEach((h) => {
      if (h.history[todayIndex]) completedToday++;
    });

    const totalPercentage = Math.round((completedToday / habits.length) * 100);

    document.getElementById("habit-progress-fill").style.width =
      `${totalPercentage}%`;
    document.getElementById("habit-progress-text").textContent =
      `Today: ${totalPercentage}%`;
  }

  document.getElementById("btn-add-habit").addEventListener("click", () => {
    const input = document.getElementById("input-habit");
    const title = input.value.trim();
    if (!title) return;

    habits.push({
      id: "habit_" + Date.now(),
      title: title,
      history: [false, false, false, false, false, false, false], // Sun - Sat initialization
    });

    input.value = "";
    saveHabits();
  });

  document.getElementById("input-habit").addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      document.getElementById("btn-add-habit").click();
    }
  });

  renderHabits(); // Initial load run

  function escapeHTML(str) {
    return str.replace(
      /[&<>'"]/g,
      (tag) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          "'": "&#39;",
          '"': "&quot;",
        })[tag] || tag,
    );
  }
});

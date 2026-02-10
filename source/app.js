/* ================================================
   ChoreChart — Application Logic
   ================================================ */
(() => {
	"use strict";

	// ────────────────────────────────────────────────
	// Utility helpers
	// ────────────────────────────────────────────────
	const $ = (sel, root = document) => root.querySelector(sel);
	const uuid = () => crypto.randomUUID();

	const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
	const MONTH_NAMES = [
		"Jan",
		"Feb",
		"Mar",
		"Apr",
		"May",
		"Jun",
		"Jul",
		"Aug",
		"Sep",
		"Oct",
		"Nov",
		"Dec",
	];

	/** Return ISO date string (YYYY-MM-DD) for a Date */
	const toISO = (d) => {
		const y = d.getFullYear();
		const m = String(d.getMonth() + 1).padStart(2, "0");
		const day = String(d.getDate()).padStart(2, "0");
		return `${y}-${m}-${day}`;
	};

	/** Get the Monday of the week containing `date` */
	const getMonday = (date) => {
		const d = new Date(date);
		d.setHours(0, 0, 0, 0);
		const day = d.getDay(); // 0=Sun
		const diff = d.getDate() - day + (day === 0 ? -6 : 1);
		d.setDate(diff);
		return d;
	};

	const formatMoney = (v) => `$${Number(v).toFixed(2)}`;

	// ────────────────────────────────────────────────
	// Morning Routine (Mon–Fri)
	// ────────────────────────────────────────────────
	const MORNING_SCHEDULE = [
		{
			id: "routine-0600",
			time: "6:00 AM",
			task: "Let Loki out, get dressed and do hair",
		},
		{ id: "routine-0615", time: "6:15 AM", task: "Eat and take medicine" },
		{
			id: "routine-0645",
			time: "6:45 AM",
			task: "Brush teeth, shoes, backpack",
		},
		{ id: "routine-0650", time: "6:50 AM", task: "Leave" },
	];

	// ────────────────────────────────────────────────
	// Afternoon / Evening Schedules (per weekday)
	// ────────────────────────────────────────────────
	const AFTERNOON_SCHEDULES = {
		// Monday
		1: [
			{ id: "mon-hw", time: "4:45–5:15", task: "Homework" },
			{ id: "mon-math", time: "5:15–5:45", task: "Math Practice" },
			{ id: "mon-read", time: "5:45–6:00", task: "Read" },
		],
		// Tuesday
		2: [
			{ id: "tt-hw", time: "3:45–4:15", task: "Homework" },
			{ id: "tt-math", time: "4:15–4:45", task: "Math Practice" },
			{ id: "tt-read", time: "4:45–5:05", task: "Read" },
			{ id: "tt-dinner", time: "5:05–5:50", task: "Dinner" },
			{ id: "tt-bjj", time: "5:50–7:15", task: "BJJ" },
			{ id: "tt-bed", time: "7:25", task: "Shower, teeth, bed" },
		],
		// Wednesday
		3: [
			{ id: "wed-hw", time: "3:45–4:15", task: "Homework" },
			{ id: "wed-math", time: "4:15–4:45", task: "Math Practice" },
			{ id: "wed-inst", time: "4:45–5:15", task: "Practice Instrument" },
			{ id: "wed-read", time: "5:15–5:45", task: "Read" },
			{ id: "wed-free", time: "5:45–6:15", task: "Free Time" },
			{ id: "wed-dinner", time: "6:15", task: "Dinner" },
		],
		// Thursday (same as Tuesday)
		4: [
			{ id: "tt-hw", time: "3:45–4:15", task: "Homework" },
			{ id: "tt-math", time: "4:15–4:45", task: "Math Practice" },
			{ id: "tt-read", time: "4:45–5:05", task: "Read" },
			{ id: "tt-dinner", time: "5:05–5:50", task: "Dinner" },
			{ id: "tt-bjj", time: "5:50–7:15", task: "BJJ" },
			{ id: "tt-bed", time: "7:25", task: "Shower, teeth, bed" },
		],
		// Friday
		5: [
			{ id: "fri-math", time: "3:45–4:15", task: "Math Practice" },
			{ id: "fri-read", time: "4:15–4:45", task: "Read" },
			{ id: "fri-free", time: "4:45", task: "Free Time" },
		],
	};
	// ────────────────────────────────────────────────
	// Default Chores (every day)
	// ────────────────────────────────────────────────
	const DEFAULT_CHORES = [
		{ id: "default-feed-dogs", name: "Feed dogs at night", value: 2 },
		{ id: "default-trash", name: "Trash if full", value: 3 },
		{ id: "default-dishwasher", name: "Empty dishwasher", value: 3 },
		{ id: "default-vacuum", name: "Vacuum hallway if needed", value: 3 },
	];

	// ────────────────────────────────────────────────
	// Bonus Chores (selectable per day)
	// ────────────────────────────────────────────────
	const BONUS_CHORES = [
		{ id: "bonus-vacuum-couches", name: "Vacuum couches", value: 3 },
		{ id: "bonus-clean-car", name: "Clean out car/truck", value: 3 },
		{ id: "bonus-vacuum-1st", name: "Vacuum 1st floor", value: 3 },
		{ id: "bonus-vacuum-2nd", name: "Vacuum 2nd floor", value: 3 },
		{
			id: "bonus-vacuum-steam",
			name: "Vacuum and steam either floor",
			value: 6,
		},
		{ id: "bonus-baseboards", name: "Clean baseboards", value: 5 },
		{ id: "bonus-fire-ring", name: "Fill fire ring", value: 5 },
		{ id: "bonus-fireplace", name: "Clean fireplace", value: 5 },
		{ id: "bonus-dog-poop", name: "Clean dog poop", value: 3 },
		{ id: "bonus-super-kitchen", name: "Super clean kitchen", value: 10 },
	];

	// ────────────────────────────────────────────────
	// Penalties
	// ────────────────────────────────────────────────
	const PENALTIES = {
		"grade-d": {
			label: "D Grade",
			emoji: "📉",
			consequence: "3 suicides",
			money: 0,
		},
		"grade-f": {
			label: "F Grade",
			emoji: "📉",
			consequence: "5 suicides",
			money: 0,
		},
		"loki-mess": {
			label: "Loki mess",
			emoji: "🐶",
			consequence: "−$3.00",
			money: -3,
		},
	};

	// ────────────────────────────────────────────────
	// State
	// ────────────────────────────────────────────────
	const STORAGE_KEY = "chorechart_data";

	let state = {
		children: [], // { id, name, avatar }
		chores: [], // { id, name, value }
		assignments: [], // { id, childId, choreId, date }
		completions: [], // { childId, choreId, date }
		routineCompletions: [], // { childId, routineId, date }
		penalties: [], // { id, childId, penaltyId, date }
		activeChildId: null,
	};

	let currentWeekStart = getMonday(new Date());

	// ────────────────────────────────────────────────
	// Persistence
	// ────────────────────────────────────────────────
	const saveState = () => {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
	};

	const loadState = () => {
		try {
			const raw = localStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				state = { ...state, ...parsed };
			}
		} catch {
			/* ignore corrupt data */
		}
	};

	// ────────────────────────────────────────────────
	// DOM references
	// ────────────────────────────────────────────────
	const elChildSelect = $("#child-select");
	const elBtnManage = $("#btn-manage-children");
	const elBtnPrev = $("#btn-prev-week");
	const elBtnNext = $("#btn-next-week");
	const elBtnToday = $("#btn-today");
	const elWeekLabel = $("#week-label");
	const elCalendarGrid = $("#calendar-grid");
	const elAllowance = $("#allowance-amount");
	const elSuicides = $("#suicides-amount");

	// Sidebar
	const elBonusChoreList = $("#bonus-chore-list");

	// Custom chore form
	const elCustomForm = $("#custom-chore-form");
	const elCustomName = $("#custom-chore-name");
	const elCustomValue = $("#custom-chore-value");
	const elCustomDay = $("#custom-chore-day");

	// Penalty panel
	const elPenaltyDay = $("#penalty-day");

	// Assign modal
	const elModalAssign = $("#modal-assign");
	const elModalAssignClose = $("#modal-assign-close");
	const elAssignDateLabel = $("#assign-date-label");
	const elAssignChoreList = $("#assign-chore-list");

	// Modals
	const elModalChildren = $("#modal-children");
	const elModalChildrenClose = $("#modal-children-close");
	const elChildForm = $("#child-form");
	const elChildName = $("#child-name");
	const elChildAvatar = $("#child-avatar");
	const elChildrenList = $("#children-list");

	// ────────────────────────────────────────────────
	// Render: Week Label
	// ────────────────────────────────────────────────
	const renderWeekLabel = () => {
		const start = currentWeekStart;
		const end = new Date(start);
		end.setDate(end.getDate() + 6);
		const sMonth = MONTH_NAMES[start.getMonth()];
		const eMonth = MONTH_NAMES[end.getMonth()];
		const sDay = start.getDate();
		const eDay = end.getDate();
		const year = end.getFullYear();
		if (sMonth === eMonth) {
			elWeekLabel.textContent = `${sMonth} ${sDay} – ${eDay}, ${year}`;
		} else {
			elWeekLabel.textContent = `${sMonth} ${sDay} – ${eMonth} ${eDay}, ${year}`;
		}
	};

	// ────────────────────────────────────────────────
	// Render: Child Selector
	// ────────────────────────────────────────────────
	const renderChildSelector = () => {
		elChildSelect.innerHTML = '<option value="">— Select Child —</option>';
		state.children.forEach((c) => {
			const opt = document.createElement("option");
			opt.value = c.id;
			opt.textContent = `${c.avatar} ${c.name}`;
			elChildSelect.appendChild(opt);
		});
		// Restore or pick first
		if (
			state.activeChildId &&
			state.children.find((c) => c.id === state.activeChildId)
		) {
			elChildSelect.value = state.activeChildId;
		} else if (state.children.length) {
			state.activeChildId = state.children[0].id;
			elChildSelect.value = state.activeChildId;
		} else {
			state.activeChildId = null;
			elChildSelect.value = "";
		}
	};

	// ────────────────────────────────────────────────
	// Render: Bonus Chore List (sidebar)
	// ────────────────────────────────────────────────
	const renderBonusChoreList = () => {
		elBonusChoreList.innerHTML = "";
		BONUS_CHORES.forEach((ch) => {
			const li = document.createElement("li");
			li.innerHTML = `
        <div class="chore-info">
          <span class="chore-name">${escHTML(ch.name)}</span>
          <span class="chore-value">${formatMoney(ch.value)}</span>
        </div>`;
			elBonusChoreList.appendChild(li);
		});
	};

	// ────────────────────────────────────────────────
	// Render: Calendar
	// ────────────────────────────────────────────────
	const renderCalendar = () => {
		elCalendarGrid.innerHTML = "";
		const todayISO = toISO(new Date());

		if (!state.activeChildId) {
			const div = document.createElement("div");
			div.className = "empty-state";
			div.innerHTML = `
        <span class="empty-icon">👋</span>
        <span class="empty-title">Welcome to ChoreChart!</span>
        <span class="empty-desc">Add a child using the <strong>Manage Kids</strong> button in the header, then create chores in the sidebar to get started.</span>`;
			elCalendarGrid.appendChild(div);
			return;
		}

		for (let i = 0; i < 7; i++) {
			const dayDate = new Date(currentWeekStart);
			dayDate.setDate(dayDate.getDate() + i);
			const isoDate = toISO(dayDate);
			const isToday = isoDate === todayISO;

			const col = document.createElement("div");
			col.className = `day-column${isToday ? " is-today" : ""}`;

			// Header
			const header = document.createElement("div");
			header.className = "day-header";
			header.innerHTML = `
        <div class="day-name">${DAY_NAMES[dayDate.getDay()]}</div>
        <div class="day-date">${dayDate.getDate()}</div>`;
			col.appendChild(header);

			// Body
			const body = document.createElement("div");
			body.className = "day-body";

			// --- Morning Routine (Mon–Fri only) ---
			const dayOfWeek = dayDate.getDay(); // 0=Sun … 6=Sat
			if (dayOfWeek >= 1 && dayOfWeek <= 5) {
				const routineSection = document.createElement("div");
				routineSection.className = "routine-section";

				const routineTitle = document.createElement("div");
				routineTitle.className = "routine-title";
				routineTitle.textContent = "🌅 Morning Routine";
				routineSection.appendChild(routineTitle);

				MORNING_SCHEDULE.forEach((entry) => {
					const isDone = state.routineCompletions.some(
						(r) =>
							r.childId === state.activeChildId &&
							r.routineId === entry.id &&
							r.date === isoDate,
					);

					const row = document.createElement("div");
					row.className = `routine-item${isDone ? " completed" : ""}`;
					row.innerHTML = `
            <input type="checkbox" ${isDone ? "checked" : ""} data-routine="${entry.id}" data-date="${isoDate}">
            <span class="routine-time">${entry.time}</span>
            <span class="routine-task">${escHTML(entry.task)}</span>`;
					routineSection.appendChild(row);
				});

				body.appendChild(routineSection);
			}

			// --- Afternoon / Evening Schedule (per weekday) ---
			const afternoonItems = AFTERNOON_SCHEDULES[dayOfWeek];
			if (afternoonItems) {
				const aftSection = document.createElement("div");
				aftSection.className = "routine-section afternoon-section";

				const aftTitle = document.createElement("div");
				aftTitle.className = "routine-title afternoon-title";
				aftTitle.textContent = "🌟 Afternoon";
				aftSection.appendChild(aftTitle);

				afternoonItems.forEach((entry) => {
					const isDone = state.routineCompletions.some(
						(r) =>
							r.childId === state.activeChildId &&
							r.routineId === entry.id &&
							r.date === isoDate,
					);

					const row = document.createElement("div");
					row.className = `routine-item afternoon-item${isDone ? " completed" : ""}`;
					row.innerHTML = `
            <input type="checkbox" ${isDone ? "checked" : ""} data-routine="${entry.id}" data-date="${isoDate}">
            <span class="routine-time">${entry.time}</span>
            <span class="routine-task">${escHTML(entry.task)}</span>`;
					aftSection.appendChild(row);
				});

				body.appendChild(aftSection);
			}
			// --- Chores (default + sidebar) ---
			const allChores = [...DEFAULT_CHORES, ...state.chores];
			if (allChores.length) {
				const choreTitle = document.createElement("div");
				choreTitle.className = "routine-title chores-title";
				choreTitle.textContent = "💰 Chores";
				body.appendChild(choreTitle);
			}

			allChores.forEach((chore) => {
				const isComplete = state.completions.some(
					(c) =>
						c.childId === state.activeChildId &&
						c.choreId === chore.id &&
						c.date === isoDate,
				);

				const item = document.createElement("div");
				item.className = `chore-item${isComplete ? " completed" : ""}`;
				item.innerHTML = `
          <input type="checkbox" ${isComplete ? "checked" : ""} data-chore="${chore.id}" data-date="${isoDate}">
          <div class="chore-item-info">
            <span class="chore-item-name">${escHTML(chore.name)}</span>
            <span class="chore-item-value">${formatMoney(chore.value)}</span>
          </div>`;
				body.appendChild(item);
			});

			// --- Assigned bonus chores for this day ---
			const dayBonuses = state.assignments.filter(
				(a) => a.childId === state.activeChildId && a.date === isoDate,
			);
			if (dayBonuses.length) {
				const bonusTitle = document.createElement("div");
				bonusTitle.className = "routine-title bonus-title";
				bonusTitle.textContent = "⭐ Bonus";
				body.appendChild(bonusTitle);

				dayBonuses.forEach((asgn) => {
					const bonus =
						BONUS_CHORES.find((b) => b.id === asgn.choreId) ||
						state.chores.find((c) => c.id === asgn.choreId);
					if (!bonus) return;

					const isComplete = state.completions.some(
						(c) =>
							c.childId === state.activeChildId &&
							c.choreId === bonus.id &&
							c.date === isoDate,
					);

					const item = document.createElement("div");
					item.className = `chore-item bonus-chore-item${isComplete ? " completed" : ""}`;
					item.innerHTML = `
          <input type="checkbox" ${isComplete ? "checked" : ""} data-chore="${bonus.id}" data-date="${isoDate}">
          <div class="chore-item-info">
            <span class="chore-item-name">${escHTML(bonus.name)}</span>
            <span class="chore-item-value">${formatMoney(bonus.value)}</span>
          </div>
          <button class="icon-btn delete remove-assignment" data-asgn="${asgn.id}" title="Remove">✕</button>`;
					body.appendChild(item);
				});
			}

			// + Bonus button
			const addBtn = document.createElement("button");
			addBtn.className = "add-chore-btn";
			addBtn.textContent = "+ Bonus";
			addBtn.dataset.date = isoDate;
			body.appendChild(addBtn);

			// --- Penalties logged on this day ---
			const dayPenalties = state.penalties.filter(
				(p) => p.childId === state.activeChildId && p.date === isoDate,
			);
			if (dayPenalties.length) {
				const penTitle = document.createElement("div");
				penTitle.className = "routine-title penalty-title";
				penTitle.textContent = "🚨 Penalties";
				body.appendChild(penTitle);

				dayPenalties.forEach((p) => {
					const info = PENALTIES[p.penaltyId];
					if (!info) return;
					const row = document.createElement("div");
					row.className = "penalty-item";
					row.innerHTML = `
            <span class="penalty-item-label">${info.emoji} ${escHTML(info.label)}</span>
            <span class="penalty-item-consequence${info.money < 0 ? " penalty-money" : ""}">${info.consequence}</span>
            <button class="icon-btn delete remove-penalty" data-pen-id="${p.id}" title="Remove">✕</button>`;
					body.appendChild(row);
				});
			}

			col.appendChild(body);
			elCalendarGrid.appendChild(col);
		}
	};

	// ────────────────────────────────────────────────
	// Render: Allowance
	// ────────────────────────────────────────────────
	const renderAllowance = () => {
		if (!state.activeChildId) {
			elAllowance.textContent = "$0.00";
			return;
		}

		// Get all dates in the current week
		const weekDates = [];
		for (let i = 0; i < 7; i++) {
			const d = new Date(currentWeekStart);
			d.setDate(d.getDate() + i);
			weekDates.push(toISO(d));
		}

		let total = 0;
		const allKnownChores = [
			...DEFAULT_CHORES,
			...BONUS_CHORES,
			...state.chores,
		];
		state.completions.forEach((comp) => {
			if (comp.childId !== state.activeChildId) return;
			if (!weekDates.includes(comp.date)) return;
			const chore = allKnownChores.find((c) => c.id === comp.choreId);
			if (chore) total += Number(chore.value);
		});

		// Deduct penalties with money impact & count suicides
		const SUICIDE_MAP = { "grade-d": 3, "grade-f": 5 };
		let suicides = 0;
		state.penalties.forEach((p) => {
			if (p.childId !== state.activeChildId) return;
			if (!weekDates.includes(p.date)) return;
			const info = PENALTIES[p.penaltyId];
			if (info && info.money) total += info.money;
			if (SUICIDE_MAP[p.penaltyId]) suicides += SUICIDE_MAP[p.penaltyId];
		});

		const formatted = formatMoney(total);
		if (elAllowance.textContent !== formatted) {
			elAllowance.textContent = formatted;
			elAllowance.classList.remove("bump");
			// Force reflow to restart animation
			void elAllowance.offsetWidth;
			elAllowance.classList.add("bump");
		}

		const suicideStr = String(suicides);
		if (elSuicides.textContent !== suicideStr) {
			elSuicides.textContent = suicideStr;
			elSuicides.classList.remove("bump");
			void elSuicides.offsetWidth;
			elSuicides.classList.add("bump");
		}
	};

	// ────────────────────────────────────────────────
	// Render: Children list (modal)
	// ────────────────────────────────────────────────
	const renderChildrenList = () => {
		elChildrenList.innerHTML = "";
		if (!state.children.length) {
			const li = document.createElement("li");
			li.style.cssText =
				"color:var(--text-muted);font-size:0.85rem;text-align:center;border:none;background:none;";
			li.textContent = "No children added yet.";
			elChildrenList.appendChild(li);
			return;
		}
		state.children.forEach((child) => {
			const li = document.createElement("li");
			li.innerHTML = `
        <span class="child-info">
          <span class="child-avatar">${child.avatar}</span>
          <span>${escHTML(child.name)}</span>
        </span>
        <button class="icon-btn delete" data-child-id="${child.id}" title="Remove child">🗑</button>`;
			elChildrenList.appendChild(li);
		});
	};

	// ────────────────────────────────────────────────
	// Render: Assign Bonus Modal
	// ────────────────────────────────────────────────
	let assigningDate = null;

	const renderAssignModal = (dateISO) => {
		assigningDate = dateISO;
		const d = new Date(dateISO + "T12:00:00");
		elAssignDateLabel.textContent = `${DAY_NAMES[d.getDay()]}, ${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`;
		elAssignChoreList.innerHTML = "";

		const alreadyAssigned = state.assignments
			.filter((a) => a.childId === state.activeChildId && a.date === dateISO)
			.map((a) => a.choreId);

		BONUS_CHORES.forEach((ch) => {
			const taken = alreadyAssigned.includes(ch.id);
			const li = document.createElement("li");
			li.className = taken ? "already-assigned" : "";
			li.dataset.choreId = ch.id;
			li.innerHTML = `
        <span class="assign-chore-name">${escHTML(ch.name)}</span>
        <span class="assign-chore-value">${formatMoney(ch.value)}</span>`;
			elAssignChoreList.appendChild(li);
		});

		elModalAssign.hidden = false;
	};

	// ────────────────────────────────────────────────
	// Full re-render
	// ────────────────────────────────────────────────
	const render = () => {
		renderWeekLabel();
		renderChildSelector();
		renderBonusChoreList();
		renderCalendar();
		renderAllowance();
	};

	// ────────────────────────────────────────────────
	// HTML escaping
	// ────────────────────────────────────────────────
	const escHTML = (str) =>
		str
			.replace(/&/g, "&amp;")
			.replace(/</g, "&lt;")
			.replace(/>/g, "&gt;")
			.replace(/"/g, "&quot;");

	// ────────────────────────────────────────────────
	// Event Handlers
	// ────────────────────────────────────────────────

	// --- Week navigation ---
	elBtnPrev.addEventListener("click", () => {
		currentWeekStart.setDate(currentWeekStart.getDate() - 7);
		render();
	});
	elBtnNext.addEventListener("click", () => {
		currentWeekStart.setDate(currentWeekStart.getDate() + 7);
		render();
	});
	elBtnToday.addEventListener("click", () => {
		currentWeekStart = getMonday(new Date());
		render();
	});

	// --- Child selector ---
	elChildSelect.addEventListener("change", () => {
		state.activeChildId = elChildSelect.value || null;
		saveState();
		renderCalendar();
		renderAllowance();
	});

	// --- Penalty buttons ---
	document.querySelector(".penalty-panel").addEventListener("click", (e) => {
		const btn = e.target.closest(".penalty-btn");
		if (!btn || !state.activeChildId) return;

		const penaltyId = btn.dataset.penalty;
		const selectedDay = parseInt(elPenaltyDay.value, 10);
		const offset = selectedDay === 0 ? 6 : selectedDay - 1;
		const targetDate = new Date(currentWeekStart);
		targetDate.setDate(targetDate.getDate() + offset);

		state.penalties.push({
			id: uuid(),
			childId: state.activeChildId,
			penaltyId,
			date: toISO(targetDate),
		});

		saveState();
		renderCalendar();
		renderAllowance();
	});

	// --- Custom chore form ---
	elCustomForm.addEventListener("submit", (e) => {
		e.preventDefault();
		const name = elCustomName.value.trim();
		const value = parseFloat(elCustomValue.value);
		if (!name || Number.isNaN(value) || value < 0 || !state.activeChildId)
			return;

		// Create the chore
		const choreId = uuid();
		state.chores.push({ id: choreId, name, value });

		// Calculate the date for the selected day in the current week
		const selectedDay = parseInt(elCustomDay.value, 10); // 0=Sun … 6=Sat
		// currentWeekStart is Monday (day 1)
		const offset = selectedDay === 0 ? 6 : selectedDay - 1;
		const targetDate = new Date(currentWeekStart);
		targetDate.setDate(targetDate.getDate() + offset);

		// Assign it to that day
		state.assignments.push({
			id: uuid(),
			childId: state.activeChildId,
			choreId,
			date: toISO(targetDate),
		});

		saveState();
		elCustomName.value = "";
		elCustomValue.value = "";
		renderCalendar();
		renderAllowance();
	});

	// --- Calendar: checkbox toggle, remove bonus, add bonus ---
	elCalendarGrid.addEventListener("click", (e) => {
		// Checkbox toggle
		const checkbox = e.target.closest('input[type="checkbox"]');
		if (checkbox) {
			const date = checkbox.dataset.date;
			if (checkbox.dataset.routine) {
				toggleRoutine(checkbox.dataset.routine, date);
			} else if (checkbox.dataset.chore) {
				toggleCompletion(checkbox.dataset.chore, date);
			}
			return;
		}

		// Remove bonus assignment
		const removeBtn = e.target.closest(".remove-assignment");
		if (removeBtn) {
			const asgnId = removeBtn.dataset.asgn;
			const asgn = state.assignments.find((a) => a.id === asgnId);
			if (asgn) {
				state.completions = state.completions.filter(
					(c) =>
						!(
							c.childId === asgn.childId &&
							c.choreId === asgn.choreId &&
							c.date === asgn.date
						),
				);
				state.assignments = state.assignments.filter((a) => a.id !== asgnId);
				saveState();
				renderCalendar();
				renderAllowance();
			}
			return;
		}

		// + Bonus button
		const addBtn = e.target.closest(".add-chore-btn");
		if (addBtn) {
			renderAssignModal(addBtn.dataset.date);
			return;
		}

		// Remove penalty
		const removePen = e.target.closest(".remove-penalty");
		if (removePen) {
			const penId = removePen.dataset.penId;
			state.penalties = state.penalties.filter((p) => p.id !== penId);
			saveState();
			renderCalendar();
			renderAllowance();
		}
	});

	// --- Toggle routine completion ---
	const toggleRoutine = (routineId, date) => {
		const idx = state.routineCompletions.findIndex(
			(r) =>
				r.childId === state.activeChildId &&
				r.routineId === routineId &&
				r.date === date,
		);
		if (idx >= 0) {
			state.routineCompletions.splice(idx, 1);
		} else {
			state.routineCompletions.push({
				childId: state.activeChildId,
				routineId,
				date,
			});
		}
		saveState();
		renderCalendar();
	};

	// --- Toggle completion ---
	const toggleCompletion = (choreId, date) => {
		const idx = state.completions.findIndex(
			(c) =>
				c.childId === state.activeChildId &&
				c.choreId === choreId &&
				c.date === date,
		);
		if (idx >= 0) {
			state.completions.splice(idx, 1);
		} else {
			state.completions.push({ childId: state.activeChildId, choreId, date });
		}
		saveState();
		renderCalendar();
		renderAllowance();
	};

	// --- Manage Children modal ---
	elBtnManage.addEventListener("click", () => {
		renderChildrenList();
		elModalChildren.hidden = false;
	});
	elModalChildrenClose.addEventListener("click", () => {
		elModalChildren.hidden = true;
	});

	// Add child
	elChildForm.addEventListener("submit", (e) => {
		e.preventDefault();
		const name = elChildName.value.trim();
		const avatar = elChildAvatar.value;
		if (!name) return;
		state.children.push({ id: uuid(), name, avatar });
		if (!state.activeChildId) {
			state.activeChildId = state.children[0].id;
		}
		saveState();
		elChildName.value = "";
		renderChildrenList();
		renderChildSelector();
		renderCalendar();
		renderAllowance();
	});

	// Remove child
	elChildrenList.addEventListener("click", (e) => {
		const btn = e.target.closest("[data-child-id]");
		if (!btn) return;
		const id = btn.dataset.childId;
		state.children = state.children.filter((c) => c.id !== id);
		state.assignments = state.assignments.filter((a) => a.childId !== id);
		state.completions = state.completions.filter((c) => c.childId !== id);
		if (state.activeChildId === id) {
			state.activeChildId = state.children.length ? state.children[0].id : null;
		}
		saveState();
		renderChildrenList();
		renderChildSelector();
		renderCalendar();
		renderAllowance();
	});

	// Close modals on overlay click
	[elModalChildren, elModalAssign].forEach((overlay) => {
		overlay.addEventListener("click", (e) => {
			if (e.target === overlay) overlay.hidden = true;
		});
	});

	// --- Assign bonus chore modal ---
	elModalAssignClose.addEventListener("click", () => {
		elModalAssign.hidden = true;
	});

	elAssignChoreList.addEventListener("click", (e) => {
		const li = e.target.closest("li[data-chore-id]");
		if (!li || li.classList.contains("already-assigned")) return;
		const choreId = li.dataset.choreId;
		state.assignments.push({
			id: uuid(),
			childId: state.activeChildId,
			choreId,
			date: assigningDate,
		});
		saveState();
		elModalAssign.hidden = true;
		renderCalendar();
		renderAllowance();
	});

	// ────────────────────────────────────────────────
	// Init
	// ────────────────────────────────────────────────
	loadState();
	render();
})();

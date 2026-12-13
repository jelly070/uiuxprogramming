const tabs = document.querySelectorAll(".tab");
const panels = document.querySelectorAll(".panel");

function resetTabsAndPanels() {
    tabs.forEach(function (tab) {
        tab.classList.remove("is-active");
        tab.setAttribute("aria-selected", "false");
    });
    panels.forEach(function (panel){
        panel.classList.remove("is-active");
        panel.hidden = true;
    });
}

function activateTab(clickedTab) {
    const targetSelector = clickedTab.dataset.target;
    const targetPanel = document.querySelector(targetSelector);

    clickedTab.classList.add("is-active");
    clickedTab.setAttribute("aria-selected", "true");

    targetPanel.classList.add("is-active");
    targetPanel.hidden = false;
}

function handleTabClick(event){
    resetTabsAndPanels();
    activateTab(event.currentTarget);
}

tabs.forEach(function (tab) { tab.addEventListener("click", handleTabClick); });


// 학습 계획 만들기
const storageKey = "memoryup-training-plans-v1";
const form = document.querySelector("#plan-form");
const steps = [...document.querySelectorAll(".flow-step")];
const progressItems = [...document.querySelectorAll(".progress-item")];
const titleInput = document.querySelector("#training-title");
const titleError = document.querySelector("#title-error");
const titleField = document.querySelector("#title-field");
const titleHelp = document.querySelector("#title-help");
const titleCount = document.querySelector("#title-count");
const subjectInput = document.querySelector("#subject");
const subjectCount = document.querySelector("#subject-count");
const goalList = document.querySelector("#goal-list");
const addGoalButton = document.querySelector("#add-goal");
const timeOption = document.querySelector("#time-option");
const timeOptions = document.querySelector("#time-options");
const timeInputs = document.querySelectorAll('input[name="training-time"]');
const planList = document.querySelector("#plan-list");
const emptyState = document.querySelector("#empty-state");
const planCount = document.querySelector("#plan-count");
const archiveStatus = document.querySelector("#archive-status");
const planDialog = document.querySelector("#plan-dialog");
const deleteDialog = document.querySelector("#delete-dialog");
let selectedDeletePlan = null;
const navLinks = document.querySelectorAll(".main-nav a");
const menuToggle = document.querySelector("#menu-toggle");
const mainNav = document.querySelector("#main-nav");
const filterButtons = document.querySelectorAll(".filter-button");
let currentFilter = "all";
const saveButton = document.querySelector("#save-plan");
const submitStatus = document.querySelector("#submit-status");
const completeMessage = document.querySelector("#complete-message");
let isSubmitting = false;

function readPlans() {
    try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");

        if (!Array.isArray(stored)) return [];

        return stored
            .filter((plan) =>
                plan &&
                typeof plan.id === "string" &&
                typeof plan.title === "string"
            )
            .map((plan) => ({
                id: plan.id,
                title: plan.title.slice(0, 60),
                subject: typeof plan.subject === "string"
                    ? plan.subject.slice(0, 20) : "",
                goals: Array.isArray(plan.goals)
                    ? plan.goals : [],
                completedGoals: Array.isArray(plan.completedGoals)
                    ? plan.completedGoals : [],
                timeIncluded: plan.timeIncluded === true,
                trainingTime: ["10", "20", "30", "5", "15"].includes(plan.trainingTime)
                    ? plan.trainingTime : "20",
                cancelled: plan.cancelled === true,
                createdAt: plan.createdAt
            }));
    } catch {
        return [];
    }
}

let plans = readPlans();
let currentStep = 1;

// 계획 저장
function savePlans() {
    try {
        localStorage.setItem(storageKey, JSON.stringify(plans));
        return true;
    } catch {
        return false;
    }
}

function showStep(number) {
    currentStep = number;

    steps.forEach((step) => {
        step.hidden = Number(step.dataset.step) !== number;
    });

    progressItems.forEach((item, index) => {
        const isCurrent = index === number - 1;

        item.classList.toggle("is-current", isCurrent);
        item.classList.toggle("is-done", index < number - 1);

        if (isCurrent && number <= 3) {
            item.setAttribute("aria-current", "step");
        } else {
            item.removeAttribute("aria-current");
        }
    });

    const heading = steps[number - 1].querySelector("h3");
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });

    document.querySelector("#planner").scrollIntoView({
        block: "start",
        behavior: "smooth"
    });
    if(number <= 3) saveDraft();
}

function updateTitleExperience(){
    const length = titleInput.value.length;
    const valid = titleInput.value.trim().length >= 2;
    const hasError = titleInput.getAttribute("aria-invalid") === "true";

    titleCount.textContent = length + " / 60자";
    titleField.classList.toggle("has-error", hasError);
    titleField.classList.toggle("is-valid", valid && !hasError);
    titleHelp.textContent = hasError
        ? "제목 입력 조건을 다시 확인해 주세요."
        : valid
            ? "입력 조건을 충족했습니다."
    : "2자 이상 60자 이하로 입력해 주세요."
}

// 학습 제목 입력
function validateTitle() {
    const title = titleInput.value.trim();
    if (!title) {
        titleError.textContent =
            "학습 제목을 입력해 주세요.";
        titleInput.setAttribute("aria-invalid", "true");
        updateTitleExperience();
        titleInput.focus();
        return false;
    }
    if (title.length < 2) {
        titleError.textContent ="학습 제목은 최소 2자 이상이어야 합니다.";
        titleInput.setAttribute("aria-invalid", "true");
        updateTitleExperience();
        titleInput.focus();
        return false;
    }
    titleError.textContent = "";
    titleInput.removeAttribute("aria-invalid");
    updateTitleExperience();
    return true;
}

// 입력한 내용 가져오기
function getFormValues() {
    return {
        title: titleInput.value.trim(),
        subject: subjectInput.value.trim(),
        goals: [...goalList.querySelectorAll("input")]
            .map((input) => input.value.trim())
            .filter((goal) => goal !== ""),
        timeIncluded: timeOption.checked,
        trainingTime: form.querySelector(
            'input[name="training-time"]:checked'
        ).value
    };
}

const draftKey = "memoryup-training-draft-v1";
const draftStatus = document.querySelector("#draft-status");
const draftDiscard = document.querySelector("#draft-discard");

function getDraftValues() {
    return{
        ...getFormValues(),
        goals: [...goalList.querySelectorAll("input")]
            .map((input) => input.value),
        step: currentStep
    };
}

function hasDraftInput(draft){
    return Boolean(
        draft.title ||
        draft.subject ||
        draft.goals.some((goal) => goal.trim() !== "") ||
        draft.timeIncluded ||
        draft.step > 1
    );
}

function saveDraft() {
    const draft = getDraftValues();
    if(!hasDraftInput(draft)){
        clearDraft();
        return;
    }
    try{
        sessionStorage.setItem(draftKey, JSON.stringify(draft));
        const savedMessage = "작성 내용을 임시 보관했어요.";
        if(draftStatus.textContent !== savedMessage){
            draftStatus.textContent = savedMessage;
        }
    } catch{
        draftStatus.textContent = "작성 내용을 임시 보관하지 못했어요. 새로고침 시 작성 내용이 사라질 수 있어요.";
    }
}

form.addEventListener("input", saveDraft);
form.addEventListener("change", saveDraft);

function readDraft() {
    try{
        const draft = JSON.parse(sessionStorage.getItem(draftKey));
        if(!draft || typeof draft.title !== "string") {
            return null;
        }
        return draft;
    } catch{
        return null;
    }
}

// 학습 목표 입력란 추가
function addGoalInput() {
    const count = goalList.querySelectorAll("input").length;

    if (count >= 5) return;

    const input = document.createElement("input");

    input.id = `goal-${count + 1}`;
    input.name = "goal";
    input.type = "text";
    input.maxLength = 60;

    const goalName = count === 3 ? "네 번째" : "다섯 번째";

    input.placeholder = `${goalName} 학습 목표`;
    input.setAttribute("aria-label", `${goalName} 학습 목표`);

    goalList.append(input);
    addGoalButton.disabled = count + 1 >= 5;
}

addGoalButton.addEventListener("click", () => {
    addGoalInput();
    saveDraft();
});

function restoreDraft(){
    const draft = readDraft();
    if(!draft) return;

    titleInput.value = draft.title.slice(0, 60);
    subjectInput.value = String(draft.subject || "").slice(0, 20);
    updateTitleExperience();
    subjectCount.textContent = subjectInput.value.length + " / 20자";

    // 학습 목표 복구
    const goals = Array.isArray(draft.goals)
        ? draft.goals.slice(0, 5) : [];
    while(goalList.querySelectorAll("input").length < goals.length){
        addGoalInput();
    }
    goalList.querySelectorAll("input").forEach((input, index) => {
        input.value = String(goals[index] || "").slice(0, 60);
    });

    const duration = ["10", "20", "30"]
        .includes(draft.trainingTime)
        ? draft.trainingTime : "20";

    form.elements.namedItem("training-time").value = duration;
    timeOption.checked = draft.timeIncluded === true;

    syncTimeOptions();

    const validStep = Number.isInteger(draft.step)
        && draft.step >= 1 && draft.step <= 3;
    const step = validStep && titleInput.value.trim().length >= 2
        ? draft.step : 1;

    if(step === 3) updateSummary();

    showStep(step);
    draftStatus.textContent = `작성 내용을 불러왔어요. ${step}단계부터 이어서 작성할 수 있어요.`;
    draftDiscard.hidden = false;
}

restoreDraft();

function clearDraft(){
    try{sessionStorage.removeItem(draftKey);}
    catch{ }
    draftDiscard.hidden = true;
    draftStatus.textContent = "";
}

// 학습 목표 입력란 초기화
function resetGoalInputs() {
    const inputs = goalList.querySelectorAll("input");

    inputs.forEach((input, index) => {
        if(index >= 3){
            input.remove();
        } else {
            input.value = "";
        }
    });
    addGoalButton.disabled = false;
}

draftDiscard.addEventListener("click", () => {
    if(isSubmitting) return;
    clearDraft();
    form.reset();
    resetGoalInputs();
    syncTimeOptions();

    titleError.textContent = "";
    titleInput.removeAttribute("aria-invalid");
    updateTitleExperience();
    subjectCount.textContent = "0 / 20자";
    showStep(1);
    draftStatus.textContent = "처음부터 입력할 수 있어요.";
    titleInput.focus();
});

// 학습 시간
function timeText(plan) {
    return plan.timeIncluded
        ? `${plan.trainingTime}분`
        : "설정 안 함";
}

// 입력 내용 확인 화면
function updateSummary() {
    const values = getFormValues();

    document.querySelector("#summary-title").textContent =
        values.title;
    document.querySelector("#summary-subject").textContent =
        values.subject || "입력 안 함";
    document.querySelector("#summary-goals").textContent =
        values.goals.join("\n") || "입력 안 함";
    document.querySelector("#summary-time").textContent =
        timeText(values);
}

function setSubmitState(state, message){
    isSubmitting = state === "loading";
    form.setAttribute("aria-busy", String(isSubmitting));
    saveButton.disabled = isSubmitting;
    draftDiscard.disabled = isSubmitting;
    saveButton.textContent = isSubmitting ? "저장하는 중..." : "계획 저장하기";
    submitStatus.textContent = message;
    submitStatus.classList.toggle("is-success", state === "success");
    submitStatus.classList.toggle("has-error", state === "error");
}

// 제목 입력 시 오류 상태 다시 검사
titleInput.addEventListener("input", () => {
    if (titleInput.getAttribute("aria-invalid") === "true") {
        validateTitle();
    } else{
        updateTitleExperience();
    }
});

// 과목 이름 글자 수 표시
subjectInput.addEventListener("input", () => {
    subjectCount.textContent =
        `${subjectInput.value.length} / 20자`;
});

function syncTimeOptions(){
    const open = timeOption.checked;
    timeOption.setAttribute("aria-expanded", String(open));
    timeOptions.hidden = !open;
    timeInputs.forEach((input) => {
        input.disabled = !open;
    });
}

// 학습 시간 설정 여부
timeOption.addEventListener("change", syncTimeOptions);
syncTimeOptions();

// 폼 제출
form.addEventListener("submit", (event) => {
    event.preventDefault();

    if (currentStep === 1) {
        if(validateTitle()) showStep(2);
        return;
    }
        if(currentStep !== 3 || isSubmitting) return;

        if(!validateTitle()) {
            showStep(1);
            titleInput.focus();
            return;
        }

        setSubmitState("loading", "입력한 계획을 저장하고 있습니다.");
        window.setTimeout(() => {
            if(!saveCurrentPlan()) {
                setSubmitState("error", "계획을 저장하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.");
                return;
            }
            setSubmitState("success", "계획 저장이 완료되었습니다.");
            showStep(4);
        }, 600); 
});

// 1단계 -> 2단계
document.querySelector("#info-next").addEventListener("click", () => {
if (validateTitle()) showStep(2);
});
// 2단계 -> 1단계
document.querySelector("#option-prev").addEventListener("click", () => {
    showStep(1);
});
// 2단계 -> 3단계
document.querySelector("#option-next").addEventListener("click", () => {
    updateSummary();
    showStep(3);
});

// 정보 수정
document.querySelector("#edit-info").addEventListener("click", () => {
    showStep(1);
});

// 학습 목표 및 시간 수정
document.querySelector("#edit-options").addEventListener("click", () => {
    showStep(2);
});

function saveCurrentPlan() {
    const plan = {
        id: typeof crypto.randomUUID === "function"
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,
        ...getFormValues(),
        completedGoals: [],
        cancelled: false,
        createdAt: new Date().toISOString()
    };

    plans.unshift(plan);
    if(!savePlans()) {
        plans.shift();
        return false;
    }
    clearDraft();
    currentFilter = "all";
    filterButtons.forEach((button) => {
        const selected = button.dataset.filter === "all";
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
    renderPlans();
    archiveStatus.textContent = `‘${plan.title}’ 계획을 저장했습니다.`;
    completeMessage.textContent = `‘${plan.title}’ 계획을 내 학습 계획에서 다시 확인할 수 있습니다.`;
    return true;
}

// 새 계획 만들기
document.querySelector("#restart-button").addEventListener("click", () => {
    clearDraft();
    form.reset();
    resetGoalInputs();
    syncTimeOptions();
    subjectCount.textContent = "0 / 20자";
    titleError.textContent = "";
    titleInput.removeAttribute("aria-invalid");
    titleField.classList.remove("is-valid", "has-error");
    updateTitleExperience();
    setSubmitState("idle", "");

    showStep(1);
    titleInput.focus();
});

function createText(tag, className, content) {
    const element = document.createElement(tag);
    element.className = className;
    element.textContent = content;
    return element;
}

function updateCurrentNav() {
    const currentHash = window.location.hash;

    navLinks.forEach((link) => {
        const current = currentHash
        ? link.getAttribute("href") === currentHash
        : link === navLinks[0];

        link.classList.toggle("is-current", current);

        if(current){
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    const currentLink = document.querySelector('.main-nav a[aria-current="page"]');
    const pageName = currentLink ? currentLink.textContent.trim() : "홈";
    document.title = pageName + " | Memory:Up";
}

window.addEventListener("hashchange", updateCurrentNav);
updateCurrentNav();

menuToggle.addEventListener("click", () => {
    const isOpen = mainNav.classList.toggle("is-open");

    menuToggle.textContent = isOpen ? "메뉴 닫기" : "메뉴 열기"
    menuToggle.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("keydown", (event) => {
    if(event.key !== "Escape" || !mainNav.classList.contains("is-open")) return;

    mainNav.classList.remove("is-open");
    menuToggle.textContent = "메뉴 열기";
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.focus();
});

navLinks.forEach((link) => {
    link.addEventListener(("click"), () => {
        mainNav.classList.remove("is-open");
        menuToggle.textContent = "메뉴 열기";
        menuToggle.setAttribute("aria-expanded", "false");
    });
});

// 학습 계획 상태 확인
function getPlanState(plan) {
    if (plan.cancelled) return "canceled";
    if (plan.goals.length > 0 &&
        plan.completedGoals.length === plan.goals.length) {
            return "completed";
    }
    if (plan.completedGoals.length > 0) { 
        return "progress";
    }
    return "active";
}

// 학습 계획 상태 문구
function planStateText(plan) {
    const state = getPlanState(plan);

    if (state === "canceled") return "취소됨";
    if (state === "completed") return "완료됨";
    if (state === "progress") return "진행 중";

    return "저장됨";
}

function getVisiblePlans(){
    return plans.filter((plan) => {
        if(currentFilter === "all") return true;
        return getPlanState(plan) === currentFilter;
    });
}

function createPlanCard(plan) {
    const card = document.createElement("li");
    card.className = plan.cancelled
        ? "plan-card is-cancelled"
        : "plan-card";

    const top = document.createElement("div");
    top.className = "plan-card-top";

    const state = createText(
        "span",
        "plan-state",
        planStateText(plan)
    );
    top.append(state);

    const date = new Date(plan.createdAt);

    if (!Number.isNaN(date.getTime())) {
        const dateText = new Intl.DateTimeFormat("ko-KR", {
            year: "numeric",
            month: "long",
            day: "numeric"
        }).format(date);

        top.append(createText("time", "plan-date", dateText));
    }

    const icon = createText("span", "plan-card-icon", "↗");
    icon.setAttribute("aria-hidden", "true");

    card.append(top, icon);
    card.append(createText("h3", "plan-title", plan.title));

    card.append(
        createText(
            "p",
            "plan-meta",
            `${plan.subject || "과목 미설정"} · ${timeText(plan)}`
        )
    );

        // 학습 목표 체크리스트
    const checklist = document.createElement("div");
    checklist.className = "plan-checklist";

    const checklistHeading = document.createElement("div");
    checklistHeading.className = "checklist-heading";

    checklistHeading.append(
        createText("span", "", "세부 학습 목표"),
        createText(
            "span",
            "checklist-count",
            `${plan.completedGoals.length} / ${plan.goals.length}`
        )
    );

    checklist.append(checklistHeading);

    plan.goals.forEach((goal, index) => {
        const label = document.createElement("label");
        label.className = "checklist-item";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = plan.completedGoals.includes(index);
        checkbox.disabled = plan.cancelled;
        checkbox.dataset.id = plan.id;
        checkbox.dataset.goalIndex = index;

        label.append(
            checkbox,
            createText("span", "", goal)
        );
        checklist.append(label);
    });
    card.append(checklist);

    const actions = document.createElement("div");
    actions.className = "plan-actions";

    const openButton = createText(
        "button",
        "button button-secondary",
        "내용 보기"
    );
    openButton.type = "button";
    openButton.dataset.action = "open";
    openButton.dataset.id = plan.id;

    const toggleButton = createText(
        "button",
        "button button-text",
        plan.cancelled ? "취소 되돌리기" : "계획 취소하기"
    );
    toggleButton.type = "button";
    toggleButton.dataset.action = "toggle";
    toggleButton.dataset.id = plan.id;

    actions.append(openButton, toggleButton);

    // 학습 계획 삭제 버튼
    const deleteButton = createText(
        "button",
        "button button-text button-delete",
        "삭제하기"
    );
    deleteButton.type = "button";
    deleteButton.dataset.action = "delete";
    deleteButton.dataset.id = plan.id;

    actions.append(deleteButton);
    card.append(actions);

    return card;
}


// 저장된 계획 목록 표시
function renderPlans() {
    const visiblePlans = getVisiblePlans();

    planList.replaceChildren();
    emptyState.hidden = visiblePlans.length !== 0;
    planList.hidden = visiblePlans.length === 0;
    
    const emptyTitle = emptyState.querySelector("h3");
    const emptyDescription = emptyState.querySelector("p");
    const emptyAction = emptyState.querySelector("a");

    if(visiblePlans.length === 0){
        const filtered = currentFilter !== "all";
        emptyTitle.textContent = filtered
            ? "선택한 상태의 계획이 없어요."
            : "아직 저장한 계획이 없어요.";
        emptyDescription.textContent = filtered
            ? "다른 상태를 선택해 보세요."
            : "나만의 첫 번째 학습 계획을 만들어 보세요.";
        emptyAction.hidden = false;
        emptyAction.textContent = filtered ? "전체 보기" : "계획 만들러 가기";
        emptyAction.href = filtered ? "#archive":"#planner";
    }

    planCount.textContent = String(visiblePlans.length);
    planCount.setAttribute(
        "aria-label",
        `현재 표시 중인 계획 ${visiblePlans.length}개`
    );

    visiblePlans.forEach((plan) => {
        planList.append(createPlanCard(plan));
    });
}

filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
        currentFilter = button.dataset.filter;

        filterButtons.forEach((item) => {
            const selected = item === button;
            item.classList.toggle("is-active", selected);
            item.setAttribute("aria-pressed", String(selected));
        });

        renderPlans();

        const count = getVisiblePlans().length;
        const filterName = button.textContent.trim();
        archiveStatus.textContent = count > 0
        ? `${filterName} 계획 ${count}개가 표시됩니다.`
        : `${filterName} 계획이 없습니다. 다른 조건을 선택해 보세요.`;
    });
});

emptyState.querySelector("a").addEventListener("click", (event) => {
    if(currentFilter === "all") return;
    event.preventDefault();
    const allButton = document.querySelector('[data-filter="all"]');
    allButton.click();
    allButton.focus();
})

planList.addEventListener("change", (event) => {
    const checkbox = event.target;
    if(!checkbox.matches('input[type="checkbox"][data-goal-index]')) 
        return;
    const plan = plans.find(
        (item) => item.id === checkbox.dataset.id
    );
    if(!plan || plan.cancelled) 
        return;
    const index = Number(checkbox.dataset.goalIndex);
    if(checkbox.checked){
        if(!plan.completedGoals.includes(index)){
            plan.completedGoals.push(index);
        }
    } else {
        plan.completedGoals = plan.completedGoals.filter(
            (item) => item !== index
        );
    }

    const persisted = savePlans();
    renderPlans();

    archiveStatus.textContent = persisted
        ? `‘${plan.title}’ 학습 목표 ${plan.completedGoals.length} / ${plan.goals.length}개 완료`
        : "완료 상태를 저장하지 못했어요.";
    const nextCheckbox = [...planList.querySelectorAll("input[data-goal-index]")]
        .find((input) =>
            input.dataset.id === plan.id &&
            Number(input.dataset.goalIndex) === index
        );
    const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');
    (nextCheckbox || selectedFilter)?.focus();
});

// 저장한 계획 보기 및 취소
planList.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const plan = plans.find(
        (item) => item.id === button.dataset.id
    );

    if (!plan) return;

    // 계획 상세 보기
    if (button.dataset.action === "open") {
        document.querySelector("#dialog-title").textContent =
            plan.title;
        document.querySelector("#dialog-status").textContent =
            planStateText(plan);
        document.querySelector("#dialog-subject").textContent =
            plan.subject || "입력 안 함";
        document.querySelector("#dialog-goals").textContent =
            plan.goals.join("\n") || "입력 안 함";
        document.querySelector("#dialog-time").textContent =
            timeText(plan);
        planDialog.showModal();
        return;
    }

    // 학습 계획 삭제 확인
    if (button.dataset.action === "delete") {
        selectedDeletePlan = plan;
        document.querySelector("#delete-plan-name").textContent =
            plan.title;
        document.querySelector("#delete-dialog").showModal();
        return;
    }

    if(button.dataset.action !== "toggle") return;
    const wasCancelled = plan.cancelled;
    plan.cancelled = !wasCancelled;

    const persisted = savePlans();
    renderPlans();
    archiveStatus.textContent = persisted
        ? `‘${plan.title}’ 계획을 ${wasCancelled
            ? "다시 사용할 수 있습니다"
            : "취소했습니다"}.`
        : "상태를 변경했지만, 브라우저 저장 공간을 사용할 수 없어 새로고침하면 사라질 수 있습니다.";

    const nextButton = [
        ...planList.querySelectorAll('button[data-action="toggle"]')
    ].find((item) => item.dataset.id === plan.id);

    const selectedFilter = document.querySelector('.filter-button[aria-pressed="true"]');

    (nextButton || selectedFilter)?.focus();
});

// 팝업 닫기
document.querySelector("#dialog-close").addEventListener("click", () => {
    planDialog.close();
});
document.querySelector("#dialog-done").addEventListener("click", () => {
    planDialog.close();
});

// 삭제 확인 팝업 닫기
document.querySelector("#delete-close").addEventListener("click", () => {
    deleteDialog.close();
});
document.querySelector("#delete-cancel").addEventListener("click", () => {
    deleteDialog.close();
});
deleteDialog.addEventListener("close", () => {
    selectedDeletePlan = null;
});

// 학습 계획 삭제 실행
document.querySelector("#delete-confirm").addEventListener("click", () => {
    if (!selectedDeletePlan) return;
    const plan = selectedDeletePlan;
    const previousPlans = [...plans];

    plans = plans.filter((item) => item.id !== plan.id);

    if (!savePlans()) {
        plans = previousPlans;
        deleteDialog.close();
        archiveStatus.textContent =
            "계획을 삭제하지 못했어요. 다시 시도해 주세요.";
        return;
    }
    deleteDialog.close();
    renderPlans();

    archiveStatus.textContent =
        `‘${plan.title}’ 계획을 삭제했습니다.`;

    const selectedFilter = document.querySelector(
        '.filter-button[aria-pressed="true"]'
    );

    selectedFilter?.focus();
});

// 학습 타이머
const timerInputs = document.querySelectorAll('input[name="timer-time"]');
const timerDisplay = document.querySelector("#timer-display");
const timerStart = document.querySelector("#timer-start");
const timerPause = document.querySelector("#timer-pause");
const timerReset = document.querySelector("#timer-reset");
const timerStatus = document.querySelector("#timer-status");

let remainingTime = 20 * 60;
let timerId = null;

// 남은 학습 시간 표시
function updateTimerDisplay() {
    const minutes = Math.floor(remainingTime / 60);
    const seconds = remainingTime % 60;

    timerDisplay.textContent =
        `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

// 학습 시간 선택
timerInputs.forEach((input) => {
    input.addEventListener("change", () => {
        remainingTime = Number(input.value) * 60;
        updateTimerDisplay();
        timerStart.disabled = false;
        timerPause.disabled = true;
        timerStart.textContent = "시작하기";
        timerStatus.textContent = "";
    });
});

// 타이머 시작
timerStart.addEventListener("click", () => {
    if(timerId !== null || remainingTime <= 0) 
        return;

    timerStart.disabled = true;
    timerPause.disabled = false;
    timerStatus.textContent = "학습을 진행하고 있어요.";

    timerInputs.forEach((input) => {
        input.disabled = true;
    });

    timerId = setInterval(() => {
        remainingTime--;
        updateTimerDisplay();

        if(remainingTime <= 0){
            clearInterval(timerId);
            timerId = null;

            timerStart.disabled = true;
            timerPause.disabled = true;
            timerStatus.textContent = "학습 시간이 끝났어요. 수고했어요!";

            timerInputs.forEach((input) => {
                input.disabled = false;
            });
        }
    }, 1000);
});

// 타이머 일시 정지
timerPause.addEventListener("click", () => {
    clearInterval(timerId);
    timerId = null;

    timerStart.disabled = false;
    timerPause.disabled = true;
    timerStart.textContent = "다시 시작하기";
    timerStatus.textContent = "학습을 일시 정지했어요.";
});

// 타이머 초기화
timerReset.addEventListener("click", () => {
    clearInterval(timerId);
    timerId = null;

    const selectedTime = document.querySelector(
        'input[name="timer-time"]:checked'
    ).value;

    remainingTime = Number(selectedTime) * 60;

    updateTimerDisplay();

    timerStart.disabled = false;
    timerPause.disabled = true;
    timerStart.textContent = "시작하기";
    timerStatus.textContent = "";

    timerInputs.forEach((input) => {
        input.disabled = false;
    });
});

// 다크 모드
const themeButton = document.querySelector("#theme-button");

if (themeButton) {
    const savedTheme = localStorage.getItem("theme");
    const isDark = savedTheme === "dark";

    document.body.classList.toggle("dark", isDark);
    themeButton.textContent = isDark ? "라이트 모드" : "다크 모드";
    themeButton.setAttribute("aria-pressed", String(isDark));

    themeButton.addEventListener("click", () => {
        const dark = document.body.classList.toggle("dark");

        themeButton.textContent =
            dark ? "라이트 모드" : "다크 모드";

        themeButton.setAttribute("aria-pressed", String(dark));

        localStorage.setItem("theme", dark ? "dark" : "light");
    });
}

// 저장된 계획 초기 표시
renderPlans();

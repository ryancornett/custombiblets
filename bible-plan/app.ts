import { createQuickPlan, quickPlans } from "./public/domain/QuickPlans";
import { oldWritingOrder, newWritingOrder } from "./public/domain/WritingOrder";
import { passages } from "./public/domain/Passages";
import { SelectedDates } from "./public/domain/SelectedDates";
import { Plan } from "./public/domain/Plan";
import { Options } from "./public/domain/Options";
import { Books } from "./public/domain/Books";
import { CommaSeparated } from "./public/factories/CommaSeparated";
import { CalFile } from "./public/factories/CalFile";
import { TextFile } from "./public/factories/TextFile";
let plan = new Plan();
let today = new Date();

const planName = <HTMLInputElement> document.getElementById('plan-name');
planName.addEventListener('input', () => {
    document.title = `Your Plan: ${planName.value}`;
});
const startDate = <HTMLInputElement> document.getElementById('start-date');
const minDate = today;
startDate.min = formatDate(minDate);
const endDate = <HTMLInputElement> document.getElementById('end-date');

endDate.min = formatDate(minDate);
const maxDate = new Date(today);
maxDate.setDate(maxDate.getDate() + 730);
startDate.max = formatDate(maxDate);
endDate.max = formatDate(maxDate);

function formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function parseDate(input: string): Date {
    const [year, month, day] = input.split('-').map(Number);
    return new Date(year, month - 1, day);
}

const timeSelector = <HTMLSelectElement> document.getElementById('time');
for (let i = 0; i < Options.Times.length; i++){
    let opt = document.createElement('option');
    opt.value = Options.Times[i];
    opt.textContent = Options.Times[i];
    timeSelector.appendChild(opt);
}
for (const prefix of ['ot', 'nt']) {
    const toggle = document.querySelector<HTMLButtonElement>(`.expand-${prefix}`)!;
    const list = document.getElementById(`${prefix}-books`)!;
    toggle.addEventListener('click', () => {
        const expanded = list.classList.toggle('expanded');
        toggle.setAttribute('aria-expanded', String(expanded));
        toggle.querySelector('span')!.textContent = expanded ? '−' : '+';
        toggle.querySelector('small')!.textContent = expanded ? 'collapse' : 'expand';
    });
}

const daysCheckboxes = <HTMLDivElement> document.querySelector('.days-checkboxes');
generateCheckboxes(daysCheckboxes, Options.Days, true);
daysCheckboxes.addEventListener('change', (event: Event) => {
    const target = <HTMLInputElement> event.target;
    if (target && target.type === 'checkbox') {
        const value = target.value;
        if (target.checked) {
            if (!plan.ReadingDays.includes(value)) {
                plan.ReadingDays.push(value);
            }
        } else {
            plan.ReadingDays = plan.ReadingDays.filter(option => option !== value);
        }
    }
});

const splitLong = document.querySelector<HTMLInputElement>('#split-long')!;
const preview = document.querySelector<HTMLDetailsElement>('#preview')!;

function showSelection() {
    preview.hidden = !plan.Books.length;
    preview.querySelector('summary')!.textContent = `Reading order (${plan.Books.length} books)`;
    preview.querySelector('p')!.textContent = plan.Books.join(' → ');
    for (const prefix of ['ot', 'nt']) {
        const inputs = document.querySelectorAll<HTMLInputElement>(`.${prefix}-checkboxes input`);
        const master = document.querySelector<HTMLInputElement>(`#${prefix}-master-checkbox`)!;
        inputs.forEach(input => input.checked = plan.Books.includes(input.value));
        master.checked = Array.from(inputs).every(input => input.checked);
    }
}

function setupTestament(prefix: string, canonical: string[], writing: string[]) {
    const container = document.querySelector<HTMLDivElement>(`.${prefix}-checkboxes`)!;
    const master = document.querySelector<HTMLInputElement>(`#${prefix}-master-checkbox`)!;
    generateCheckboxes(container, canonical, false);
    container.addEventListener('change', event => {
        const input = event.target as HTMLInputElement;
        if (input.checked) plan.Books.push(input.value);
        else plan.Books = plan.Books.filter(book => book !== input.value);
        showSelection();
    });
    master.addEventListener('change', () => {
        if (master.checked) plan.Books.push(...canonical.filter(book => !plan.Books.includes(book)));
        else plan.Books = plan.Books.filter(book => !canonical.includes(book));
        showSelection();
    });
    document.getElementById(prefix + '-writing')!.addEventListener('click', () => {
        invalidateUndo();
        plan.Books = plan.Books.filter(book => !canonical.includes(book)).concat(writing);
        showSelection();
    });
}

setupTestament('ot', Books.OldTestament, oldWritingOrder);
setupTestament('nt', Books.NewTestament, newWritingOrder);


function generateCheckboxes(container: HTMLDivElement, arr: string[], selected: boolean) {
    for (let i = 0; i < arr.length; i++) {
        let wrapper = <HTMLDivElement> document.createElement('div');
        wrapper.classList.add('checkbox-wrapper');
        let label = document.createElement('label');
        label.htmlFor = arr[i];
        label.appendChild(document.createTextNode(arr[i]));
        let box = document.createElement('input');
        box.type = "checkbox";
        box.name = arr[i];
        box.id = arr[i];
        box.value = arr[i];
        if (selected) { box.checked = true; };
        wrapper.appendChild(box);
        wrapper.appendChild(label);
        container.appendChild(wrapper);
    }
}

const csvBtn = <HTMLButtonElement> document.getElementById('csv');
csvBtn.addEventListener('click', async function () {
    setPlanInfo();
    let csvFactory = new CommaSeparated();
    if (await checkForValidPlan()) {
        try {
            let data = await csvFactory.generateCalendar(plan);
            const blob = new Blob([data], { type: 'text/csv' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.href = url;
            link.download = `${plan.Name}.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch {
            await setAlert("error", "An error occurred. Please try again.");
        }
    }
})

const icalBtn = <HTMLButtonElement> document.getElementById('ical');
icalBtn.addEventListener('click', async function () {
    setPlanInfo();
    let icalFactory = new CalFile;
    if (await checkForValidPlan()) {
        try {
            let data = await icalFactory.generateCalendar(plan);
            let icalContent = `BEGIN:VCALENDAR\nVERSION:2.0\n${data}\nEND:VCALENDAR`;
            const blob = new Blob([icalContent], { type: 'text/calendar' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            link.href = url;
            link.download = `${plan.Name}.ics`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch {
            await setAlert("error", "An error occurred. Please try again.");
        }
    }
})

const printBtn = <HTMLButtonElement> document.getElementById('print');
printBtn.addEventListener('click', async function () {
    setPlanInfo();
    let textFactory = new TextFile();
    if (await checkForValidPlan()) {
        try {
            let data = await textFactory.generateCalendar(plan);
            sessionStorage.setItem('calendarData', JSON.stringify(data));
            window.open('print.html', '_blank');
        } catch {
            await setAlert("error", "An error occurred. Please try again.");
        }
    }
});

const clearBtn = <HTMLButtonElement> document.getElementById('clear');
const summary = document.getElementById('quick-summary')!;
const quickButtons = document.getElementById('quick-buttons')!;
let saved: { plan: Plan; previewOpen: boolean; summary: string } | undefined;

function invalidateUndo() {
    saved = undefined;
    clearBtn.children[0].textContent = 'free_cancellation';
    clearBtn.children[1].textContent = 'Clear';
    summary.textContent = '';
}

function renderPlan(next: Plan) {
    plan = next;
    planName.value = plan.Name;
    document.title = `Your Plan: ${plan.Name}`;
    startDate.value = formatDate(plan.StartDate);
    endDate.value = formatDate(plan.EndDate);
    timeSelector.value = plan.ReadingTime;
    for (const input of daysCheckboxes.querySelectorAll('input')) {
        input.checked = plan.ReadingDays.includes(input.value);
    }
    splitLong.checked = plan.SplitLongChapters;
    preview.open = false;
    showSelection();
}

clearBtn.addEventListener('click', () => {
    if (saved) {
        const previous = saved;
        invalidateUndo();
        renderPlan(previous.plan);
        preview.open = previous.previewOpen;
        summary.textContent = previous.summary;
        return;
    }
    setPlanInfo();
    saved = { plan, previewOpen: preview.open, summary: summary.textContent ?? '' };
    renderPlan(new Plan());
    summary.textContent = '';
    clearBtn.children[0].textContent = 'undo';
    clearBtn.children[1].textContent = 'Undo';
});

const editor = document.querySelector('article')!;
editor.addEventListener('input', invalidateUndo);
editor.addEventListener('change', invalidateUndo);

function populateQuickPlans() {
    const choices = quickPlans(new Date());
    quickButtons.replaceChildren();
    choices.forEach((choice, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = choice.name;
        button.addEventListener('click', () => {
            const now = new Date();
            invalidateUndo();
            const current = quickPlans(now)[index];
            button.textContent = current.name;
            renderPlan(createQuickPlan(current, now, timeSelector.value));
            const days = new SelectedDates(plan).getDates().length;
            const chapters = passages(plan).length;
            const pace = days === 1 ? `All ${chapters.toLocaleString('en-US')} chapters today`
                : `About ${(chapters / days).toFixed(1)} chapters per day`;
            summary.textContent = `${plan.Name} · ${pace}. Choose CSV, iCal, or Print.`;
        });
        quickButtons.append(button);
    });
}

renderPlan(plan);
populateQuickPlans();
window.addEventListener('focus', () => {
    if (quickButtons.lastElementChild?.textContent !== `Finish in ${new Date().getFullYear()}`) populateQuickPlans();
});

function setPlanInfo() {
    plan.SplitLongChapters = splitLong.checked;
    plan.ReadingTime = timeSelector.value;
    plan.Name = planName.value;
    plan.StartDate = parseDate(startDate.value);
    plan.EndDate = parseDate(endDate.value);
}

async function checkForValidPlan(): Promise<boolean> {
    if (plan.Name == "") {
        await setAlert("alert", "Please provide a Bible reading plan name.");
        return false;
    }
    else if (plan.ReadingDays.length == 0) {
        await setAlert("alert", "You selected no days of the week to read. Are you trying to get me to divide by zero?");
        return false;
    }
    else if (plan.Books.length == 0) {
        await setAlert("alert", "Don't you think you should add some books?");
        return false;
    }
    const days = new SelectedDates(plan).getDates().length;
    const units = passages(plan);
    const minimum = 1 + units.filter(unit => unit.continuation).length;
    if (!days) {
        await setAlert("alert", "Choose a date range that includes a selected reading day.");
        return false;
    }
    if (days < minimum) {
        await setAlert("alert", `Use at least ${minimum} reading days or turn off chapter splitting.`);
        return false;
    }
    if (days > units.length) {
        await setAlert("alert", `You have ${days} reading days and ${units.length} readings. Add books or shorten the plan.`);
        return false;
    }
    return true;
}

let alertBox = <HTMLElement> document.querySelector('aside');
async function setAlert(level: string, message: string) {
    alertBox.classList.toggle(level);
    alertBox.textContent = message;
    setTimeout(function() {
        alertBox.classList.toggle(level);
        alertBox.textContent = "";
    }, 3500);
}
